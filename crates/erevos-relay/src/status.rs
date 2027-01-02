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
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::Duration;

use rand::RngCore;
use serde_json::{json, Value};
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

/// Things the relay counts through the day, for the panel: totals only, in
/// memory, started again at each UTC day and at each start. At the end of a
/// day they go into one line of `<status>.days` (see `run`).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    /// A message put into a queue.
    Message,
    /// A connection refused because the relay had taken all it takes at once.
    Refused,
    /// A message or file's chunk handed to another relay, which answered.
    ForwardOk,
    /// One that could not be handed over.
    ForwardFailed,
    /// A push to a web app that its push service took.
    PushOk,
    /// One it did not take, or that could not be sent.
    PushFailed,
    /// A Matrix homeserver's notice for a queue.
    MatrixPush,
    /// An XMPP server's notice for a queue.
    XmppPush,
    /// A coupon signed here for a phone of this relay.
    CouponSigned,
    /// A coupon from another relay taken here.
    CouponTaken,
    /// A message its phone took from its queue within 10 seconds of coming,
    /// within a minute, 5 minutes, an hour, later, or whose second the relay
    /// did not know (it came before the relay last started).
    Took10s,
    Took1m,
    Took5m,
    Took1h,
    TookLater,
    TookUnknown,
}

const EVENTS: [(Event, &str); 16] = [
    (Event::Message, "messages"),
    (Event::Refused, "refused"),
    (Event::ForwardOk, "forwards_ok"),
    (Event::ForwardFailed, "forwards_failed"),
    (Event::PushOk, "push_ok"),
    (Event::PushFailed, "push_failed"),
    (Event::MatrixPush, "matrix_push"),
    (Event::XmppPush, "xmpp_push"),
    (Event::CouponSigned, "coupons_signed"),
    (Event::CouponTaken, "coupons_taken"),
    (Event::Took10s, "took_10s"),
    (Event::Took1m, "took_1m"),
    (Event::Took5m, "took_5m"),
    (Event::Took1h, "took_1h"),
    (Event::TookLater, "took_later"),
    (Event::TookUnknown, "took_unknown"),
];

static COUNTS: [AtomicU64; 16] = [const { AtomicU64::new(0) }; 16];
/// The most connections open at once today.
static PEAK: AtomicU64 = AtomicU64::new(0);

/// Counts one `event` today.
pub fn count(event: Event) {
    let i = EVENTS.iter().position(|(e, _)| *e == event).expect("every event is listed");
    COUNTS[i].fetch_add(1, Ordering::Relaxed);
}

/// Counts a message its phone took, which came at the second `came` (0: not
/// known), by how long it waited.
pub fn delivered(came: u64, now: u64) {
    count(if came == 0 {
        Event::TookUnknown
    } else {
        match now.saturating_sub(came) {
            0..10 => Event::Took10s,
            10..60 => Event::Took1m,
            60..300 => Event::Took5m,
            300..3600 => Event::Took1h,
            _ => Event::TookLater,
        }
    });
}

/// Notes that `now` connections are open, for today's most at once.
pub fn connections(now: usize) {
    PEAK.fetch_max(now as u64, Ordering::Relaxed);
}

/// Today's counts, by name.
fn today() -> serde_json::Map<String, Value> {
    let mut out = serde_json::Map::new();
    for (i, (_, name)) in EVENTS.iter().enumerate() {
        out.insert((*name).into(), COUNTS[i].load(Ordering::Relaxed).into());
    }
    out.insert("peak_connections".into(), PEAK.load(Ordering::Relaxed).into());
    out
}

/// Today's counts, by name, set back to zero for the next day; the most
/// connections at once starts again from those open now.
fn take_today(open_now: usize) -> serde_json::Map<String, Value> {
    let mut out = serde_json::Map::new();
    for (i, (_, name)) in EVENTS.iter().enumerate() {
        out.insert((*name).into(), COUNTS[i].swap(0, Ordering::Relaxed).into());
    }
    out.insert("peak_connections".into(), PEAK.swap(open_now as u64, Ordering::Relaxed).into());
    out
}

/// The waiting messages' totals as the file holds them.
fn delivery_json(d: &crate::queue::Delivery) -> Value {
    json!({
        "ages": ages_json(&d.ages),
        "late_s": crate::queue::LATE,
        "late_while_phone_waits": d.while_phone_waits,
        "late_though_looked": d.though_looked,
        "phones_waiting": d.phones_waiting,
        "queues_looked_hour": d.looked_hour,
    })
}

fn ages_json(ages: &[usize; crate::queue::AGES]) -> Value {
    json!({
        "under_5m": ages[0],
        "under_1h": ages[1],
        "under_1d": ages[2],
        "more": ages[3],
    })
}

/// Where the panel asks of one queue by its check code, and where the
/// answer goes: beside the file of numbers.
pub fn ask_path(path: &Path) -> PathBuf {
    let mut p = path.as_os_str().to_owned();
    p.push(".ask");
    PathBuf::from(p)
}

pub fn answer_path(path: &Path) -> PathBuf {
    let mut p = path.as_os_str().to_owned();
    p.push(".answer");
    PathBuf::from(p)
}

/// Most bytes of a question read.
const ASK_MOST: u64 = 64;

/// The panel's question, if it asked one: its code and the word it gave to
/// know its answer by (16 hex digits). The file is removed once read,
/// whatever it held.
fn take_ask(path: &Path) -> Option<(String, String)> {
    use std::io::Read;
    let ask = ask_path(path);
    let mut text = String::new();
    let read = fs::File::open(&ask).and_then(|f| f.take(ASK_MOST).read_to_string(&mut text));
    if read.is_err() {
        return None;
    }
    let _ = fs::remove_file(&ask);
    let mut words = text.split_whitespace();
    let code = crate::queue::read_check_code(words.next()?)?;
    let nonce = words.next()?;
    if nonce.len() != 16 || !nonce.bytes().all(|b| b.is_ascii_hexdigit()) || words.next().is_some() {
        return None;
    }
    Some((code, nonce.to_ascii_lowercase()))
}

/// The answer about the queue `code` names, for the panel only.
pub fn check(shared: &Shared, code: &str, nonce: &str) -> Value {
    let checked = shared.store().check(code);
    let mut out = json!({
        "v": 1,
        "nonce": nonce,
        "code": code,
        "at": system_now(),
        "started": shared.status.started,
        "found": checked.is_some(),
    });
    if let Some(c) = checked {
        let push = shared.push.get().and_then(|p| p.kind(&c.recipient_id));
        let more = json!({
            "waiting": c.waiting,
            "ages": ages_json(&c.ages),
            "oldest_s": c.oldest,
            "looked_s": c.looked,
            "waiting_now": c.waiting_now,
            "used_days": c.used_days,
            "push": push,
        });
        if let (Some(out), Value::Object(more)) = (out.as_object_mut(), more) {
            out.extend(more);
        }
    }
    out
}

/// Writes `text` to `path` whole, readable by the relay's user only.
fn write_private(path: &Path, text: &str) -> std::io::Result<()> {
    write_mode(path, text, 0o600)
}

/// The relay's commit, if the build was told it (`EREVOS_RELAY_COMMIT` when
/// it was built), else the crate's version.
pub fn version() -> &'static str {
    option_env!("EREVOS_RELAY_COMMIT").unwrap_or(env!("CARGO_PKG_VERSION"))
}

/// The numbers now, as the file holds them. Takes each lock on its own,
/// briefly, and reads the file of tokens for the open places' counts.
pub fn numbers(shared: &Shared) -> Value {
    let now = system_now();
    let (queues, waiting, waiting_bytes, max_queues, max_bytes, delivery) = {
        let store = shared.store();
        let (queues, waiting, waiting_bytes, max_queues, max_bytes) = store.totals();
        (queues, waiting, waiting_bytes, max_queues, max_bytes, store.delivery())
    };
    let (files_bytes, files_max) = {
        let files = shared.files();
        (files.used(), files.cap())
    };
    let later = shared.held().len();
    let open_now = shared.open_connections();
    connections(open_now);
    let limits = shared.limits;
    let tokens = shared.tokens.get();
    let invited = match (shared.invites.get(), tokens) {
        (Some(invites), Some(tokens)) => {
            let (n, most) = invites.invited(tokens, now);
            json!({ "on": invites.on(), "count": n, "max": most })
        }
        _ => Value::Null,
    };
    let open = shared.open.get().map(|open| {
        let (on, l) = open.settings();
        let tally = tokens.and_then(|t| open_tally(t.path(), now));
        json!({
            "on": on,
            "places": tally.as_ref().map(|t| t.places),
            "places_max": l.places,
            "made_today": tally.as_ref().map(|t| t.made_today),
            "made_week": tally.as_ref().map(|t| t.made_week),
            "day_max": l.day,
            "per_address": l.per_address,
            "used_today": tally.as_ref().map(|t| t.used_today),
            "used_week": tally.as_ref().map(|t| t.used_week),
            "used_month": tally.as_ref().map(|t| t.used_month),
            "unused_days": l.unused_days,
            "first_days": l.first_days,
            "each": {
                "queues": l.queues,
                "file_mb": l.file_bytes >> 20,
                "calls": l.calls,
                "forwards": l.forwards,
                "queued_mb": l.queued >> 20,
                "later": l.later,
            },
        })
    });
    let push = shared.push.get().map(|push| {
        json!({ "addresses": push.addresses(), "queues": push.len() })
    });
    json!({
        "v": 2,
        "at": now,
        "started": shared.status.started,
        "version": version(),
        "queues": { "count": queues, "max": max_queues },
        "waiting": { "messages": waiting, "bytes": waiting_bytes, "max_bytes": max_bytes },
        "files": { "bytes": files_bytes, "max_bytes": files_max },
        "later": later,
        "connections": {
            "now": open_now,
            "max": limits.connections,
            "tokenless": shared.tokenless_connections(),
            "tokenless_max": limits.tokenless,
            "reading": shared.reading_connections(),
            "reading_max": limits.reading,
        },
        "phones": {
            "tokens": tokens.map(|t| t.count()),
            "invited": invited,
            "signed_in": shared.signin.get().map(|s| s.len()),
        },
        "open": open,
        "push": push,
        "channels": shared.channels.get().map(|c| {
            let (count, reported) = c.totals();
            json!({ "on": c.on(), "count": count, "reported": reported })
        }),
        "other_relays_24h": shared.status.others(now),
        "pair": shared.pair.get().map(|p| p.len()),
        "delivery": delivery_json(&delivery),
        "today": today(),
    })
}

/// What `erevos-relay open-places` says, from the file of tokens at `path`
/// and its file of counts, if both can be read.
fn open_tally(path: &Path, now: u64) -> Option<crate::open::Tally> {
    let text = fs::read_to_string(path).ok()?;
    let mut counts = path.as_os_str().to_owned();
    counts.push(".open");
    let kept = fs::read(PathBuf::from(counts)).ok();
    crate::open::tally(&text, kept.as_deref(), now)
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
    write_mode(path, text, 0o644)
}

fn write_mode(path: &Path, text: &str, mode: u32) -> std::io::Result<()> {
    let mut tmp = path.as_os_str().to_owned();
    tmp.push(".new");
    let tmp = PathBuf::from(tmp);
    {
        let mut opts = fs::OpenOptions::new();
        opts.write(true).create(true).truncate(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            opts.mode(mode);
        }
        let mut file = opts.open(&tmp)?;
        file.write_all(text.as_bytes())?;
        file.write_all(b"\n")?;
        file.sync_all()?;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&tmp, fs::Permissions::from_mode(mode))?;
    }
    fs::rename(&tmp, path)
}

/// Days kept in `<status>.days`.
const DAYS_KEPT: usize = 90;

/// Where the day's lines go: beside the file of numbers.
pub fn days_path(path: &Path) -> PathBuf {
    let mut days = path.as_os_str().to_owned();
    days.push(".days");
    PathBuf::from(days)
}

/// Adds `line` to the file of days at `path`, keeping the last `DAYS_KEPT`.
pub fn add_day(path: &Path, line: &str) -> std::io::Result<()> {
    let old = match fs::read_to_string(path) {
        Ok(text) => text,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
        Err(e) => return Err(e),
    };
    let mut lines: Vec<&str> = old.lines().filter(|l| !l.trim().is_empty()).collect();
    lines.push(line);
    let from = lines.len().saturating_sub(DAYS_KEPT);
    write(path, &lines[from..].join("\n"))
}

/// How often the relay looks whether the panel asked of a queue.
const ASK_EVERY: Duration = Duration::from_secs(1);

/// Writes the file now and then once every `EVERY`, until the relay stops.
/// Every `ASK_EVERY` it answers the panel's question about one queue, if it
/// asked one (see `take_ask`).
/// When a UTC day ends, adds that day's counts to `<status>.days` first.
/// Each minute it also takes the open places' settings again from their
/// file, if they changed there (see `open.rs`).
pub fn run(shared: crate::server::SharedStore, path: PathBuf) {
    let mut failed = false;
    let mut day = system_now() / DAY;
    loop {
        let now = system_now();
        if now / DAY != day {
            let mut counts = take_today(shared.open_connections());
            counts.insert("day".into(), crate::invites::date(day * DAY).into());
            if let Err(e) = add_day(&days_path(&path), &Value::Object(counts).to_string()) {
                elog!("erevos-relay: cannot add the day's counts for the panel: {e}");
            }
            day = now / DAY;
        }
        if let Some(open) = shared.open.get() {
            open.reload();
        }
        if let Some(channels) = shared.channels.get() {
            channels.reload();
        }
        match write(&path, &numbers(&shared).to_string()) {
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
        // Until the next write, the panel's questions.
        let next = std::time::Instant::now() + EVERY;
        while std::time::Instant::now() < next {
            std::thread::sleep(ASK_EVERY);
            answer_now(&shared, &path);
        }
    }
}

/// Answers the panel's question about one queue, if it asked one.
pub fn answer_now(shared: &Shared, path: &Path) {
    if let Some((code, nonce)) = take_ask(path) {
        let answer = check(shared, &code, &nonce).to_string();
        if let Err(e) = write_private(&answer_path(path), &answer) {
            elog!("erevos-relay: cannot write the answer for the panel: {e}");
        }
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
    fn writes_whole_files_readable_by_all_and_keeps_90_days() {
        let dir = std::env::temp_dir().join(format!("erevos-status-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let file = dir.join("queues.journal.status");
        write(&file, r#"{"v":2}"#).unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "{\"v\":2}\n");
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            assert_eq!(fs::metadata(&file).unwrap().permissions().mode() & 0o777, 0o644);
        }
        assert!(!dir.join("queues.journal.status.new").exists());
        let days = days_path(&file);
        for d in 0..100 {
            add_day(&days, &format!(r#"{{"day":{d}}}"#)).unwrap();
        }
        let text = fs::read_to_string(&days).unwrap();
        let lines: Vec<&str> = text.lines().collect();
        assert_eq!(lines.len(), DAYS_KEPT);
        assert_eq!(lines[0], r#"{"day":10}"#);
        assert_eq!(lines[89], r#"{"day":99}"#);
        fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn counts_the_day_and_starts_again() {
        // Other tests may count too, as the counts are shared: compare before and after.
        let before = today()["coupons_taken"].as_u64().unwrap();
        count(Event::CouponTaken);
        count(Event::CouponTaken);
        assert!(today()["coupons_taken"].as_u64().unwrap() >= before + 2);
        connections(7);
        assert!(today()["peak_connections"].as_u64().unwrap() >= 7);
        let taken = take_today(3);
        assert!(taken["coupons_taken"].as_u64().unwrap() >= before + 2);
        assert_eq!(taken.len(), EVENTS.len() + 1);
    }

    #[test]
    fn a_taken_message_counts_by_how_long_it_waited() {
        let at = |e: Event| COUNTS[EVENTS.iter().position(|(x, _)| *x == e).unwrap()].load(Ordering::Relaxed);
        let before: Vec<u64> = [Event::Took10s, Event::Took1m, Event::Took5m, Event::Took1h, Event::TookLater, Event::TookUnknown]
            .into_iter()
            .map(at)
            .collect();
        delivered(1000, 1009);
        delivered(1000, 1059);
        delivered(1000, 1299);
        delivered(1000, 4599);
        delivered(1000, 4600);
        delivered(0, 4600);
        let after: Vec<u64> = [Event::Took10s, Event::Took1m, Event::Took5m, Event::Took1h, Event::TookLater, Event::TookUnknown]
            .into_iter()
            .map(at)
            .collect();
        // Other tests may count too, at the same time: at least one each.
        for (b, a) in before.iter().zip(&after) {
            assert!(a > b);
        }
    }
}
