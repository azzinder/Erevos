// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! A way through the VPN for what can use no proxy at all: a call. WebRTC reaches its call server
//! (TURN) by an address and a port and nothing else, so the VPN lends it one on `127.0.0.1` that
//! leads to one server only: every connection made to it goes to that server the VPN's way, by the
//! same rules as the door ([`crate::Core::dial`]), "never without the VPN" among them.
//!
//! A call server that is reached over TLS (`turns:`) checks a name, and `127.0.0.1` is not it. So
//! the VPN speaks the TLS itself, to the server's own name and checking its certificate, and the
//! caller speaks TURN in the clear to the port beside it, which never leaves the device.
//!
//! The port asks for no secret, as a call cannot give one: another app on the phone that finds it
//! reaches that one call server through the VPN, which asks for its own credentials, and nothing
//! else; and only while a call uses the port, or just did (`IDLE`).

use std::collections::HashMap;
use std::io;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use tokio::io::AsyncWriteExt;
use tokio::net::{TcpListener, TcpStream};
use tokio::task::{JoinHandle, JoinSet};
use tokio_rustls::rustls::pki_types::ServerName;
use tokio_rustls::rustls::{ClientConfig, RootCertStore};
use tokio_rustls::TlsConnector;

use crate::{Core, Line};

/// The most ways lent at once: a call has one or two servers, and a few apps beside it theirs.
const MOST: usize = 12;

/// How long the far end may take to answer, the TLS greeting with it.
const REACH: Duration = Duration::from_secs(20);

/// How long a way lent stays with no connection through it: a call sets its own up in seconds.
const IDLE: Duration = Duration::from_secs(180);

type Key = (String, u16, bool);

/// The ways lent, each a port on 127.0.0.1 and the task that serves it. They end with the VPN.
#[derive(Default)]
pub(crate) struct Forwards {
    lent: Mutex<HashMap<Key, (u16, JoinHandle<()>)>>,
}

/// The authorities a call server's certificate is checked against.
pub(crate) fn trusted() -> Arc<ClientConfig> {
    let mut roots = RootCertStore::empty();
    roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
    Arc::new(erevos_tls::client_config(roots))
}

fn fine(host: &str) -> bool {
    let host = host.trim_start_matches('[').trim_end_matches(']');
    !host.is_empty() && host.len() <= 253 && host.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | ':' | '_'))
}

impl Forwards {
    /// The port on 127.0.0.1 that leads to `host:port`: the one lent before, or a new one.
    pub(crate) async fn lend(&self, core: &Arc<Core>, host: &str, port: u16, tls: Option<Arc<ClientConfig>>) -> io::Result<u16> {
        // A call server is named by whoever runs the account (a Matrix or XMPP server): never this
        // device itself, where the port would lead past the VPN to whatever listens here.
        if !fine(host) || port == 0 || crate::is_self(host) {
            return Err(io::Error::new(io::ErrorKind::InvalidInput, "bad-host"));
        }
        let key: Key = (host.to_ascii_lowercase(), port, tls.is_some());
        if let Some((lent, task)) = self.lent.lock().map_err(|_| io::Error::other("poisoned"))?.get(&key) {
            if !task.is_finished() {
                return Ok(*lent);
            }
        }
        let name = match &tls {
            Some(_) => Some(ServerName::try_from(key.0.trim_start_matches('[').trim_end_matches(']').to_string()).map_err(|_| io::Error::new(io::ErrorKind::InvalidInput, "bad-host"))?),
            None => None,
        };
        let listener = TcpListener::bind(("127.0.0.1", 0)).await?;
        let lent = listener.local_addr()?.port();
        let task = tokio::spawn(serve(listener, core.clone(), key.0.clone(), port, tls.zip(name)));
        let mut all = self.lent.lock().map_err(|_| io::Error::other("poisoned"))?;
        all.retain(|_, (_, task)| !task.is_finished());
        if let Some((before, running)) = all.get(&key) {
            // Asked twice at once: the first stays, as its port may already be in a call's hands.
            task.abort();
            let _ = running;
            return Ok(*before);
        }
        if all.len() >= MOST {
            task.abort();
            return Err(io::Error::other("too-many"));
        }
        all.insert(key, (lent, task));
        Ok(lent)
    }
}

impl Drop for Forwards {
    fn drop(&mut self) {
        if let Ok(all) = self.lent.lock() {
            for (_, task) in all.values() {
                task.abort();
            }
        }
    }
}

async fn serve(listener: TcpListener, core: Arc<Core>, host: String, port: u16, tls: Option<(Arc<ClientConfig>, ServerName<'static>)>) {
    // The connections end with the way lent: stopping the VPN leaves none of them open.
    let mut open = JoinSet::new();
    loop {
        tokio::select! {
            came = listener.accept() => {
                let Ok((stream, _)) = came else { continue };
                let _ = stream.set_nodelay(true);
                open.spawn(one(stream, core.clone(), host.clone(), port, tls.clone()));
            }
            Some(_) = open.join_next(), if !open.is_empty() => {}
            // Lent for a call, not for good: with no connection through it for IDLE the port
            // closes, so it is not left open to the phone's other apps after the call. The next
            // call is lent a new one ([`Forwards::lend`] sees this task finished).
            () = tokio::time::sleep(IDLE), if open.is_empty() => return,
        }
    }
}

async fn one(mut stream: TcpStream, core: Arc<Core>, host: String, port: u16, tls: Option<(Arc<ClientConfig>, ServerName<'static>)>) {
    let reached = tokio::time::timeout(REACH, async {
        let line = core.dial(&host, port).await?;
        match tls {
            Some((config, name)) => {
                let line: Line = Box::new(TlsConnector::from(config).connect(name, line).await?);
                io::Result::Ok(line)
            }
            None => Ok(line),
        }
    })
    .await;
    // Down, refused, a certificate that is not the server's: the caller sees a closed connection,
    // and its call does not connect. Nothing was sent another way.
    let Ok(Ok(mut line)) = reached else {
        let _ = stream.shutdown().await;
        return;
    };
    let _ = tokio::io::copy_bidirectional(&mut stream, &mut line).await;
}
