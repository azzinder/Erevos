// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! Files in a folder on a server over SSH (SFTP), for backups sent to the owner's own server
//! (app/lib/backup-sftp.ts): whether the folder is there, what is in it, and one file put, taken
//! or deleted. Straight, or through Tor on circuits of the server's own.
//!
//! The server is known by its key: the first time, the app is told the key's fingerprint and
//! keeps it; from then on a server with another key is not spoken to at all, before any password
//! or file goes (`pin`). The phone signs in with a password, with a key of its own made here
//! (`new_key`, Ed25519), or both, the key first.
//!
//! One connection is kept between requests, as a backup sends thousands of files one after the
//! other; it closes by itself after a while with nothing to do, and a request that finds it
//! broken opens another once.

use std::sync::{Arc, Mutex};
use std::time::Duration;

use arti_client::StreamPrefs;
use russh::client::{self, Handle};
use russh::keys::{HashAlg, PrivateKey, PrivateKeyWithHashAlg};
use russh_sftp::client::error::Error as SftpError;
use russh_sftp::client::SftpSession;
use russh_sftp::protocol::StatusCode;
use tokio::io::AsyncWriteExt;

use crate::{client as tor_client, nostr_way, nostr_way_failed, runtime, Io, Result, WAIT};

/// A folder on a server, and how the phone signs in there.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Server {
    pub host: String,
    pub port: u16,
    pub user: String,
    /// '' for none.
    pub password: String,
    /// The phone's own key, as OpenSSH writes a private key; '' for none.
    pub key: String,
    /// The fingerprint the server's key must have (SHA256:…); '' the first time, when any is taken
    /// and told back.
    pub pin: String,
    /// The folder, as the server names it: from its root (/srv/backups) or from the user's home (backups).
    pub folder: String,
    pub tor: bool,
}

/// What the server said: a status as a web server would say it (200 done, 401 the sign-in was
/// not taken, 403 not allowed, 404 not there, 413 larger than asked for, 495 the server's key is
/// not the one kept, 500 the server failed), the fingerprint of the server's key, and what came.
#[derive(Debug, PartialEq, Eq)]
pub struct Answer {
    pub status: u16,
    pub fingerprint: String,
    pub body: Vec<u8>,
}

/// How long one request may take in all: a part of a backup on a slow connection.
const REQUEST_WAIT: Duration = Duration::from_secs(600);

/// The connection closes by itself after this long with nothing to do.
const IDLE: Duration = Duration::from_secs(120);

/// What a file being sent is named until it is whole: then it takes its name at once, so a
/// backup is never listed cut short.
const PART: &str = ".part";

/// A file still named so after this long was left by a sending cut short, and a listing deletes it.
const STALE: Duration = Duration::from_secs(24 * 60 * 60);

struct Seen {
    pin: String,
    fingerprint: Arc<Mutex<String>>,
}

impl client::Handler for Seen {
    type Error = russh::Error;

    async fn check_server_key(&mut self, key: &russh::keys::PublicKeyOrCertificate) -> std::result::Result<bool, Self::Error> {
        // A certificate would need an authority the phone trusts; the phone keeps the key itself.
        let russh::keys::PublicKeyOrCertificate::PublicKey { key, .. } = key else {
            return Ok(false);
        };
        let fingerprint = key.fingerprint(HashAlg::Sha256).to_string();
        let same = self.pin.is_empty() || self.pin == fingerprint;
        *self.fingerprint.lock().unwrap_or_else(|e| e.into_inner()) = fingerprint;
        Ok(same)
    }
}

struct Open {
    server: Server,
    fingerprint: String,
    handle: Handle<Seen>,
    sftp: SftpSession,
}

static OPEN: tokio::sync::Mutex<Option<Open>> = tokio::sync::Mutex::const_new(None);

/// Why a connection did not open: a status of its own, or the server could not be reached.
enum Refused {
    Status(u16, String),
    Unreached(String),
}

fn way_name(server: &Server) -> String {
    format!("sftp {}", server.host)
}

/// The server reached and its key seen, as `pin` lets it, before anything is signed in.
async fn reach(server: &Server) -> std::result::Result<(Handle<Seen>, String), Refused> {
    let unreached = |e: String| Refused::Unreached(e);
    let io: Box<dyn Io> = if server.tor {
        let tor = tor_client().map_err(unreached)?;
        let mut prefs = StreamPrefs::new();
        prefs.set_isolation(nostr_way(&way_name(server)));
        let stream = tor
            .connect_with_prefs((server.host.as_str(), server.port), &prefs)
            .await
            .map_err(|e| Refused::Unreached(format!("cannot reach {} through Tor: {e}", server.host)))?;
        Box::new(stream)
    } else {
        // Straight, or through the app's own VPN when it runs (erevos-vpn).
        let stream = erevos_vpn::dial(server.host.as_str(), server.port)
            .await
            .map_err(|e| Refused::Unreached(format!("cannot reach {}: {e}", server.host)))?;
        Box::new(stream)
    };
    let config = Arc::new(client::Config { inactivity_timeout: Some(IDLE), ..Default::default() });
    let fingerprint = Arc::new(Mutex::new(String::new()));
    let seen = Seen { pin: server.pin.clone(), fingerprint: fingerprint.clone() };
    let told = || fingerprint.lock().unwrap_or_else(|e| e.into_inner()).clone();
    let handle = match client::connect_stream(config, io, seen).await {
        Ok(handle) => handle,
        Err(error) => {
            let now = told();
            // Its key was seen and is not the one kept: nothing more was said to it.
            if !server.pin.is_empty() && !now.is_empty() && now != server.pin {
                return Err(Refused::Status(495, now));
            }
            return Err(Refused::Unreached(format!("{} did not answer as an SSH server: {error}", server.host)));
        }
    };
    Ok((handle, told()))
}

async fn connect(server: &Server) -> std::result::Result<Open, Refused> {
    let (mut handle, now) = reach(server).await?;
    let mut signed = false;
    if !server.key.is_empty() {
        let key = PrivateKey::from_openssh(server.key.as_bytes()).map_err(|e| Refused::Unreached(format!("the phone's key cannot be read: {e}")))?;
        let with = PrivateKeyWithHashAlg::new(Arc::new(key), None);
        signed = handle.authenticate_publickey(server.user.as_str(), with).await.map_err(|e| Refused::Unreached(e.to_string()))?.success();
    }
    if !signed && !server.password.is_empty() {
        signed = handle.authenticate_password(server.user.as_str(), server.password.as_str()).await.map_err(|e| Refused::Unreached(e.to_string()))?.success();
    }
    if !signed {
        return Err(Refused::Status(401, now));
    }
    let channel = handle.channel_open_session().await.map_err(|e| Refused::Unreached(e.to_string()))?;
    channel.request_subsystem(true, "sftp").await.map_err(|e| Refused::Unreached(format!("{} gives no SFTP: {e}", server.host)))?;
    let sftp = SftpSession::new(channel.into_stream()).await.map_err(|e| Refused::Unreached(format!("{} gives no SFTP: {e}", server.host)))?;
    Ok(Open { server: server.clone(), fingerprint: now, handle, sftp })
}

/// The status of what SFTP said went wrong; None when the connection itself failed.
fn status_of(error: &SftpError) -> Option<u16> {
    match error {
        SftpError::Status(status) => Some(match status.status_code {
            StatusCode::NoSuchFile => 404,
            StatusCode::PermissionDenied => 403,
            _ => 500,
        }),
        _ => None,
    }
}

fn path_of(server: &Server, name: &str) -> String {
    let folder = server.folder.trim_end_matches('/');
    if name.is_empty() {
        if folder.is_empty() && server.folder.starts_with('/') { "/".to_string() } else if folder.is_empty() { ".".to_string() } else { folder.to_string() }
    } else if folder.is_empty() && !server.folder.starts_with('/') {
        name.to_string()
    } else {
        format!("{folder}/{name}")
    }
}

/// Whether `name` is a plain file name the phone may ask for: letters, digits, `.`, `-` and `_`, not hidden.
fn plain(name: &str) -> bool {
    !name.is_empty() && name.len() <= 128 && !name.starts_with('.') && name.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'-' | b'_'))
}

/// Whether `name` is one Erevos gives a backup or a part of one: 24 or 16 letters of 0-9 and a-f.
fn own(name: &str) -> bool {
    matches!(name.len(), 16 | 24) && name.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

/// One thing asked of the open connection: Err(None) when the connection failed, to open another.
async fn ask(open: &Open, op: &str, name: &str, body: &[u8], most: usize) -> std::result::Result<(u16, Vec<u8>), Option<String>> {
    let sftp = &open.sftp;
    let said = |error: SftpError| match status_of(&error) {
        Some(status) => Ok((status, error.to_string().into_bytes())),
        None => Err(Some(error.to_string())),
    };
    match op {
        "check" => match sftp.metadata(path_of(&open.server, "")).await {
            Ok(found) => Ok((if found.is_dir() { 200 } else { 404 }, Vec::new())),
            Err(error) => said(error),
        },
        "list" => match sftp.read_dir(path_of(&open.server, "")).await {
            Ok(entries) => {
                let entries: Vec<_> = entries.collect();
                // What a sending cut short left behind, a day old or more: it would only take room.
                let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
                for entry in &entries {
                    let name = entry.file_name();
                    let old = entry.metadata().mtime.is_some_and(|when| u64::from(when) + STALE.as_secs() < now);
                    if old && !entry.file_type().is_dir() && name.strip_suffix(PART).is_some_and(own) {
                        let _ = sftp.remove_file(path_of(&open.server, &name)).await;
                    }
                }
                let files: Vec<serde_json::Value> = entries
                    .into_iter()
                    .filter(|entry| !entry.file_type().is_dir() && plain(&entry.file_name()) && !entry.file_name().ends_with(PART))
                    .map(|entry| {
                        let found = entry.metadata();
                        serde_json::json!({ "name": entry.file_name(), "size": found.size.unwrap_or(0), "when": u64::from(found.mtime.unwrap_or(0)) * 1000 })
                    })
                    .collect();
                Ok((200, serde_json::Value::Array(files).to_string().into_bytes()))
            }
            Err(error) => said(error),
        },
        "put" => {
            let at = path_of(&open.server, name);
            let part = format!("{at}{PART}");
            let written = async {
                let mut file = sftp.create(part.clone()).await?;
                file.write_all(body).await.map_err(|e| SftpError::IO(e.to_string()))?;
                file.shutdown().await.map_err(|e| SftpError::IO(e.to_string()))?;
                // SFTP's own rename does not take the place of a file already there.
                if sftp.rename(part.clone(), at.clone()).await.is_err() {
                    let _ = sftp.remove_file(at.clone()).await;
                    sftp.rename(part.clone(), at.clone()).await?;
                }
                Ok::<(), SftpError>(())
            }
            .await;
            match written {
                Ok(()) => Ok((200, Vec::new())),
                Err(error) => {
                    let answer = said(error);
                    if answer.is_ok() {
                        let _ = sftp.remove_file(part).await;
                    }
                    answer
                }
            }
        }
        "get" => {
            let at = path_of(&open.server, name);
            match sftp.metadata(at.clone()).await {
                Ok(found) if found.size.unwrap_or(0) > most as u64 => Ok((413, Vec::new())),
                Ok(_) => match sftp.read(at).await {
                    Ok(bytes) if bytes.len() > most => Ok((413, Vec::new())),
                    Ok(bytes) => Ok((200, bytes)),
                    Err(error) => said(error),
                },
                Err(error) => said(error),
            }
        }
        "delete" => match sftp.remove_file(path_of(&open.server, name)).await {
            Ok(()) => Ok((200, Vec::new())),
            Err(error) => said(error),
        },
        _ => Ok((400, Vec::new())),
    }
}

/// Asks one thing of the folder: `op` is key (the server's key alone, nothing signed in), check (is the folder there), list (its files, as JSON:
/// name, size, when in milliseconds), put (`body` as `name`), get (`name`, `most` bytes at most)
/// or delete (`name`). Err only when the server could not be reached or did not speak SFTP.
pub fn request(server: &Server, op: &str, name: &str, body: &[u8], most: usize) -> Result<Answer> {
    if server.host.is_empty() || server.host.bytes().any(|b| b <= b' ' || b == b'/') || server.user.is_empty() {
        return Err("not a server that can be asked".to_string());
    }
    if server.folder.bytes().any(|b| b < b' ') || (matches!(op, "put" | "get" | "delete") && !plain(name)) {
        return Err("not a file that can be asked for".to_string());
    }
    // Only the server's key itself is asked of a server whose key is not kept: nothing signs in there.
    if op != "key" && server.pin.is_empty() {
        return Err("the server's key is not kept: nothing is sent to it".to_string());
    }
    let (server, op, name, body) = (server.clone(), op.to_string(), name.to_string(), body.to_vec());
    runtime()?.block_on(async move {
        tokio::time::timeout(REQUEST_WAIT, async move {
            // The server's key alone, before any sign-in: on a connection of its own, let go at once.
            if op == "key" {
                return match tokio::time::timeout(WAIT, reach(&server)).await {
                    Ok(Ok((handle, fingerprint))) => {
                        let _ = handle.disconnect(russh::Disconnect::ByApplication, "", "en").await;
                        Ok(Answer { status: 200, fingerprint, body: Vec::new() })
                    }
                    Ok(Err(Refused::Status(status, fingerprint))) => Ok(Answer { status, fingerprint, body: Vec::new() }),
                    Ok(Err(Refused::Unreached(why))) => Err(why),
                    Err(_) => Err(format!("{} took too long to answer", server.host)),
                };
            }
            let mut kept = OPEN.lock().await;
            // Twice at most: once on the connection kept, when it turns out broken, once on a new one.
            for attempt in 0..2 {
                let usable = matches!(&*kept, Some(open) if open.server == server && !open.handle.is_closed());
                if !usable {
                    *kept = None;
                    match tokio::time::timeout(WAIT, connect(&server)).await {
                        Ok(Ok(open)) => *kept = Some(open),
                        Ok(Err(Refused::Status(status, fingerprint))) => return Ok(Answer { status, fingerprint, body: Vec::new() }),
                        Ok(Err(Refused::Unreached(why))) => {
                            if server.tor {
                                let name = way_name(&server);
                                nostr_way_failed(&name, nostr_way(&name));
                            }
                            return Err(why);
                        }
                        Err(_) => return Err(format!("{} took too long to answer", server.host)),
                    }
                }
                let Some(open) = kept.as_ref() else { continue };
                match ask(open, &op, &name, &body, most).await {
                    Ok((status, body)) => return Ok(Answer { status, fingerprint: open.fingerprint.clone(), body }),
                    Err(why) => {
                        *kept = None;
                        if attempt == 1 {
                            return Err(why.unwrap_or_else(|| "the connection to the server broke".to_string()));
                        }
                    }
                }
            }
            Err("the connection to the server broke".to_string())
        })
        .await
        .map_err(|_| "the server took too long".to_string())?
    })
}

/// Closes the connection kept, if any: as when backups to the server are turned off.
pub fn close() {
    if let Ok(runtime) = runtime() {
        runtime.block_on(async {
            *OPEN.lock().await = None;
        });
    }
}

/// A new key for the phone (Ed25519): as OpenSSH writes a private key, and the line of its public
/// half that the server's `authorized_keys` takes.
pub fn new_key() -> Result<(String, String)> {
    let key = PrivateKey::random(&mut rand::rng(), russh::keys::Algorithm::Ed25519).map_err(|e| e.to_string())?;
    let private = key.to_openssh(russh::keys::ssh_key::LineEnding::LF).map_err(|e| e.to_string())?.to_string();
    let public = key.public_key().to_openssh().map_err(|e| e.to_string())?;
    Ok((private, public))
}

#[cfg(test)]
mod tests {
    use super::*;

    // With a real OpenSSH server, when one is given: EREVOS_SFTP_TEST=host:port:user:password:folder,
    // EREVOS_SFTP_KEYS the authorized_keys file the phone's key is written to, and EREVOS_SFTP_FOLDER
    // the folder itself where this check can write into it.
    #[test]
    fn a_folder_over_sftp_with_a_real_server() {
        let Ok(given) = std::env::var("EREVOS_SFTP_TEST") else {
            eprintln!("Skipping the SFTP check with a real server: EREVOS_SFTP_TEST is not set");
            return;
        };
        let parts: Vec<&str> = given.split(':').collect();
        let base = Server { host: parts[0].into(), port: parts[1].parse().unwrap(), user: parts[2].into(), password: parts[3].into(), key: String::new(), pin: String::new(), folder: parts[4].into(), tor: false };

        // The server's key alone, with no sign-in: a user and password that are not its own still see it.
        let asked = request(&Server { user: "nobody-here".into(), password: String::new(), ..base.clone() }, "key", "", &[], 0).unwrap();
        assert_eq!(asked.status, 200);

        // With no key kept nothing but the key is asked: no sign-in goes to a server not known.
        assert!(request(&base, "check", "", &[], 0).is_err());
        assert!(request(&base, "put", "0123456789abcdef01234567", b"x", 0).is_err());
        let first = request(&Server { pin: asked.fingerprint.clone(), ..base.clone() }, "check", "", &[], 0).unwrap();
        assert_eq!(asked.fingerprint, first.fingerprint);
        assert_eq!(first.status, 200);
        assert!(first.fingerprint.starts_with("SHA256:"), "{}", first.fingerprint);
        let pinned = Server { pin: first.fingerprint.clone(), ..base.clone() };

        // Another key than the one kept: nothing is said to the server, before any password.
        let other = Server { pin: "SHA256:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA".into(), ..base.clone() };
        let refused = request(&other, "check", "", &[], 0).unwrap();
        assert_eq!(refused.status, 495);
        assert_eq!(refused.fingerprint, first.fingerprint);

        // A wrong password, and a folder that is not there.
        assert_eq!(request(&Server { password: "not it".into(), ..pinned.clone() }, "check", "", &[], 0).unwrap().status, 401);
        assert_eq!(request(&Server { folder: format!("{}/none", base.folder), ..pinned.clone() }, "check", "", &[], 0).unwrap().status, 404);

        // A file put, listed, taken, put again over itself, and deleted; one kept across requests.
        let bytes: Vec<u8> = (0..300_000u32).map(|n| (n % 251) as u8).collect();
        assert_eq!(request(&pinned, "put", "0123456789abcdef01234567", &bytes, 0).unwrap().status, 200);
        let listed = String::from_utf8(request(&pinned, "list", "", &[], 0).unwrap().body).unwrap();
        assert!(listed.contains("\"name\":\"0123456789abcdef01234567\"") && listed.contains("\"size\":300000"), "{listed}");
        assert!(!listed.contains(".part"));
        assert_eq!(request(&pinned, "get", "0123456789abcdef01234567", &[], 1 << 20).unwrap().body, bytes);
        assert_eq!(request(&pinned, "get", "0123456789abcdef01234567", &[], 1000).unwrap().status, 413);
        assert_eq!(request(&pinned, "put", "0123456789abcdef01234567", b"again", 0).unwrap().status, 200);
        assert_eq!(request(&pinned, "get", "0123456789abcdef01234567", &[], 1 << 20).unwrap().body, b"again");
        assert_eq!(request(&pinned, "delete", "0123456789abcdef01234567", &[], 0).unwrap().status, 200);
        assert_eq!(request(&pinned, "delete", "0123456789abcdef01234567", &[], 0).unwrap().status, 404);
        assert_eq!(request(&pinned, "get", "0123456789abcdef01234567", &[], 1 << 20).unwrap().status, 404);

        // What a sending cut short left: not listed, deleted once it is a day old, kept while it may still be going.
        let folder = std::env::var("EREVOS_SFTP_FOLDER").ok();
        if let Some(folder) = &folder {
            // Another program's old file of that ending stays: only Erevos's own names are deleted.
            let (old, new, other) = (format!("{folder}/aaaaaaaaaaaaaaaaaaaaaaaa.part"), format!("{folder}/bbbbbbbbbbbbbbbbbbbbbbbb.part"), format!("{folder}/movie.part"));
            std::fs::write(&old, b"cut").unwrap();
            std::fs::write(&new, b"going").unwrap();
            std::fs::write(&other, b"not ours").unwrap();
            let then = std::time::SystemTime::now() - Duration::from_secs(2 * 24 * 60 * 60);
            std::fs::File::options().write(true).open(&old).unwrap().set_modified(then).unwrap();
            std::fs::File::options().write(true).open(&other).unwrap().set_modified(then).unwrap();
            let listed = String::from_utf8(request(&pinned, "list", "", &[], 0).unwrap().body).unwrap();
            assert!(!listed.contains(".part"), "{listed}");
            assert!(!std::path::Path::new(&old).exists() && std::path::Path::new(&new).exists() && std::path::Path::new(&other).exists());
            std::fs::remove_file(&new).unwrap();
            std::fs::remove_file(&other).unwrap();
        }

        // No name leaves the folder.
        assert!(request(&pinned, "get", "../passwd", &[], 1000).is_err());
        assert!(request(&pinned, "put", ".hidden", b"x", 0).is_err());

        // The phone's own key, with no password.
        if let Ok(keys) = std::env::var("EREVOS_SFTP_KEYS") {
            let (private, public) = new_key().unwrap();
            assert!(public.starts_with("ssh-ed25519 "));
            let with_key = Server { password: String::new(), key: private, ..pinned.clone() };
            assert_eq!(request(&with_key, "check", "", &[], 0).unwrap().status, 401);
            std::fs::write(&keys, format!("{public}\n")).unwrap();
            assert_eq!(request(&with_key, "check", "", &[], 0).unwrap().status, 200);
        }
        close();
    }

    #[test]
    fn names_and_paths() {
        assert!(own("0123456789abcdef01234567") && own("0123456789abcdef") && !own("movie") && !own("0123456789ABCDEF") && !own("0123456789abcdef0"));
        assert!(plain("0123456789abcdef01234567") && !plain("") && !plain("a/b") && !plain("..") && !plain(".part") && !plain("a b"));
        let server = |folder: &str| Server { host: "h".into(), port: 22, user: "u".into(), password: String::new(), key: String::new(), pin: String::new(), folder: folder.into(), tor: false };
        assert_eq!(path_of(&server("/srv/backups/"), "a"), "/srv/backups/a");
        assert_eq!(path_of(&server("backups"), ""), "backups");
        assert_eq!(path_of(&server(""), ""), ".");
        assert_eq!(path_of(&server(""), "a"), "a");
        assert_eq!(path_of(&server("/"), "a"), "/a");
        assert_eq!(path_of(&server("/"), ""), "/");
    }
}
