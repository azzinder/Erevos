// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! A small file of numbers about the relay, for the operator's own panel.
//!
//! Once a minute the relay writes `<journal>.status` (or the file
//! `EREVOS_RELAY_STATUS` names; `off` writes none): when it wrote it, when the
//! relay started, how many queues it holds, how many messages wait in them
//! and how many bytes they take, the connections open now, the messages held
//! for later, and how many other relays it sent something to in the last 24
//! hours. Only totals: no queue ids, no tokens, no addresses, nothing about a
//! phone or a contact. Another program on the machine (`deploy/relay/
//! erevos-status`) reads it, so the panel never talks to the relay.
//!
//! The other relays are counted in memory only, each as a SHA-256 of its host
//! name under a key drawn at start, so the names are not in the relay's
//! memory as text, are never written anywhere, and a count from one run
//! cannot be matched with one from another. Each is forgotten 24 hours after
//! the relay last sent to it, and all of them when the relay stops.
//!
//! The file is written beside itself and renamed over the old one, so a
//! reader never finds half of it. A file that cannot be written is said once
//! in the log, and the relay goes on as before.
//!
//! Not audited.

use std::collections::HashMap;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::Duration;

use rand::RngCore;
use sha2::{Digest, Sha256};

use crate::queue::system_now;
use crate::server::Shared;

/// How often the file is written.
pub const EVERY: Duration = Duration::from_secs(60);

/// How long a relay sent to counts as one of the last day's.
const DAY: u64 = 24 * 60 * 60;

/// The other relays sent to in the last day, never more than this many
/// kept: past it the count says "at least".
const MAX_OTHERS: usize = 10_000;

pub struct Status {
    started: u64,
    key: [u8; 32],
    /// For each other relay sent to, by its keyed hash, when last.
    others: Mutex<HashMap<[u8; 32], u64>>,
}

impl Default for Status {
    fn default() -> Self {
        let mut key = [0u8; 32];
        rand::rngs::OsRng.fill_bytes(&mut key);
        Status {
            started: system_now(),
            key,
            others: Mutex::new(HashMap::new()),
        }
    }
}

impl Status {
    /// Notes that the relay sent something to the relay at `host`.
    pub fn sent_to(&self, host: &str, now: u64) {
        let mut hash = Sha256::new();
        hash.update(self.key);
        hash.update(host.to_ascii_lowercase().as_bytes());
        let id: [u8; 32] = hash.finalize().into();
        let mut others = self.others.lock().unwrap_or_else(|e| e.into_inner());
        if others.len() >= MAX_OTHERS && !others.contains_key(&id) {
            forget_old(&mut others, now);
            if others.len() >= MAX_OTHERS {
                return;
            }
        }
        others.insert(id, now);
    }

    /// How many other relays it sent to in the last day.
    pub fn others(&self, now: u64) -> usize {
        let mut others = self.others.lock().unwrap_or_else(|e| e.into_inner());
        forget_old(&mut others, now);
        others.len()
    }
}

fn forget_old(others: &mut HashMap<[u8; 32], u64>, now: u64) {
    others.retain(|_, at| at.saturating_add(DAY) > now);
}

/// The numbers, as the file holds them.
pub struct Numbers {
    pub at: u64,
    pub started: u64,
    pub queues: usize,
    pub waiting: usize,
    pub waiting_bytes: usize,
    pub connections: usize,
    pub later: usize,
    pub other_relays: usize,
}

impl Numbers {
    pub fn json(&self) -> String {
        serde_json::json!({
            "v": 1,
            "at": self.at,
            "started": self.started,
            "queues": self.queues,
            "waiting": self.waiting,
            "waiting_bytes": self.waiting_bytes,
            "connections": self.connections,
            "later": self.later,
            "other_relays_24h": self.other_relays,
        })
        .to_string()
    }
}

/// The numbers now. Takes each lock on its own, briefly.
pub fn numbers(shared: &Shared) -> Numbers {
    let now = system_now();
    let (queues, waiting, waiting_bytes) = shared.store().totals();
    let later = shared.held().len();
    Numbers {
        at: now,
        started: shared.status.started,
        queues,
        waiting,
        waiting_bytes,
        connections: shared.open_connections(),
        later,
        other_relays: shared.status.others(now),
    }
}

/// Where the file goes: `EREVOS_RELAY_STATUS` if set (`off` for none), else
/// beside the journal, else nowhere.
pub fn path(status: Option<&str>, journal: Option<&str>) -> Option<PathBuf> {
    match status.filter(|s| !s.is_empty()) {
        Some("off") => None,
        Some(path) => Some(PathBuf::from(path)),
        None => journal
            .filter(|j| !j.is_empty())
            .map(|j| PathBuf::from(format!("{j}.status"))),
    }
}

/// Writes `text` to `path` whole: beside it first, then renamed over it.
/// Readable by all (0644): it holds only totals.
pub fn write(path: &Path, text: &str) -> std::io::Result<()> {
    let mut tmp = path.as_os_str().to_owned();
    tmp.push(".new");
    let tmp = PathBuf::from(tmp);
    {
        let mut opts = fs::OpenOptions::new();
        opts.write(true).create(true).truncate(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            opts.mode(0o644);
        }
        let mut file = opts.open(&tmp)?;
        file.write_all(text.as_bytes())?;
        file.write_all(b"\n")?;
        file.sync_all()?;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&tmp, fs::Permissions::from_mode(0o644))?;
    }
    fs::rename(&tmp, path)
}

/// Writes the file now and then once every `EVERY`, until the relay stops.
pub fn run(shared: crate::server::SharedStore, path: PathBuf) {
    let mut failed = false;
    loop {
        match write(&path, &numbers(&shared).json()) {
            Ok(()) => failed = false,
            Err(e) if !failed => {
                failed = true;
                elog!(
                    "erevos-relay: cannot write the numbers for the panel to {}: {e}",
                    path.display()
                );
            }
            Err(_) => {}
        }
        std::thread::sleep(EVERY);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_each_relay_once_for_a_day() {
        let s = Status::default();
        s.sent_to("relay.example.org", 1000);
        s.sent_to("RELAY.example.org", 2000);
        s.sent_to("other.example.org", 3000);
        assert_eq!(s.others(3000), 2);
        // The first was last sent to at 2000: gone a day after that.
        assert_eq!(s.others(2000 + DAY - 1), 2);
        assert_eq!(s.others(2000 + DAY), 1);
        assert_eq!(s.others(3000 + DAY), 0);
    }

    #[test]
    fn keeps_no_names() {
        let s = Status::default();
        s.sent_to("relay.example.org", 1);
        let others = s.others.lock().unwrap();
        let id = others.keys().next().unwrap();
        let plain: [u8; 32] = Sha256::digest(b"relay.example.org").into();
        assert_ne!(*id, plain);
        assert!(!id.windows(5).any(|w| w == b"relay"));
    }

    #[test]
    fn path_beside_the_journal_or_set_or_off() {
        assert_eq!(path(None, None), None);
        assert_eq!(
            path(None, Some("/var/lib/erevos-relay/queues.journal")),
            Some(PathBuf::from("/var/lib/erevos-relay/queues.journal.status"))
        );
        assert_eq!(path(Some("off"), Some("/j")), None);
        assert_eq!(
            path(Some("/run/s.json"), Some("/j")),
            Some(PathBuf::from("/run/s.json"))
        );
        assert_eq!(path(Some(""), Some("/j")), Some(PathBuf::from("/j.status")));
    }

    #[test]
    fn writes_whole_json_with_totals_only() {
        let dir = std::env::temp_dir().join(format!("erevos-status-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let file = dir.join("queues.journal.status");
        let n = Numbers {
            at: 10,
            started: 5,
            queues: 3,
            waiting: 7,
            waiting_bytes: 4096,
            connections: 2,
            later: 1,
            other_relays: 4,
        };
        write(&file, &n.json()).unwrap();
        let v: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&file).unwrap()).unwrap();
        assert_eq!(v["queues"], 3);
        assert_eq!(v["waiting"], 7);
        assert_eq!(v["other_relays_24h"], 4);
        assert_eq!(v.as_object().unwrap().len(), 9);
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            assert_eq!(
                fs::metadata(&file).unwrap().permissions().mode() & 0o777,
                0o644
            );
        }
        assert!(!dir.join("queues.journal.status.new").exists());
        fs::remove_dir_all(&dir).unwrap();
    }
}
