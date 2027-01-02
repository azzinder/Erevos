// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! Public channels (docs/channels.md): what someone writes for everyone, and
//! a catalogue of them, so that people find one without being given a link.
//!
//! Unlike everything else the relay holds, these are not encrypted: they are
//! written to be read by anyone, the relay too, and the app says so before it
//! makes one. What the relay cannot do is change or make up anything: a
//! channel is a pair of keys, Ed25519 and ML-DSA-65, its id is their SHA-256,
//! and what it says of itself (its head) and each of its posts are signed with
//! both. The relay checks them as they come, and each reader again.
//!
//! Each head and post says when it was signed (`rev`, Unix milliseconds). Only
//! a later one takes the place of an earlier, and one signed too long ago is
//! not taken at all, so what was changed or deleted cannot be brought back by
//! someone who kept it: what says that a post or a channel is gone is kept
//! longer than that.
//!
//! Off until the operator turns it on: `erevos-relay channels set on=1`. Its
//! settings and the operator's orders (take a channel off, take a post off,
//! let go of its reports) go to the running relay as files in its folder,
//! taken within a minute (`reload`), so no one but the operator of the machine
//! can give them.
//!
//! Who reads what is not kept. A reader says with each look a number it drew
//! for that channel and that day; the relay counts different ones, in memory,
//! so that a channel's writer hears roughly how many read it. Which phone made
//! a channel is known in memory only, for how many one may make: after a
//! restart each may make as many again, within what the relay takes in all.
//!
//! In the folder, each channel is a folder named by its id in hex: `head`, and
//! each post as `<number>-<post id>`, the number being its place in the order
//! they came, which readers ask by. `reports` holds how many reported it and
//! why, `dropped` which of its posts the operator took off, `end` that its
//! writer deleted it. Each file is written whole and
//! renamed.
//!
//! Not audited.

use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs;
use std::io::{self, ErrorKind};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use serde_json::{json, Value};
use sha2::{Digest, Sha256};

use erevos_core::pqsign::{self, PQ_SIGNATURE_LEN, PQ_VERIFY_LEN};
use erevos_core::pqxdh::signed_statement;

use crate::journal;
use crate::lock::lock;
use crate::tokens::to_hex;

pub type ChannelId = [u8; 32];
pub type PostId = [u8; 16];
/// Posts, each with its number, as they are given, and whether more follow.
pub type Given = (Vec<(u64, Vec<u8>)>, bool);

/// A channel's keys: Ed25519, then ML-DSA-65.
pub const KEYS_LEN: usize = 32 + PQ_VERIFY_LEN;
/// Both signatures, in the same order.
pub const SIGNATURES_LEN: usize = 64 + PQ_SIGNATURE_LEN;
/// Largest head and post, without their signatures: JSON.
pub const MAX_HEAD: usize = 12_000;
pub const MAX_POST: usize = 16_000;
/// Largest word that a post was deleted: an id and two numbers.
const MAX_GONE: u64 = 400;
/// Most posts one reply gives, and most channels one page of the catalogue.
pub const MAX_GIVEN: usize = 20;
pub const PAGE: usize = 100;
/// Most channels one look asks of.
pub const MAX_LOOK: usize = 64;
/// Longest words a report may have, in bytes.
pub const MAX_WORDS: usize = 400;

const ID_LABEL: &[u8] = b"erevos public channel v1\0";
const HEAD_CONTEXT: &[u8] = b"public channel head";
const POST_CONTEXT: &[u8] = b"public channel post";
const LOCK: &str = "public channels lock";
const DAY: u64 = 24 * 60 * 60;
const DAY_MS: u64 = DAY * 1000;
/// A head signed longer ago than this is not taken, and that a channel ended
/// is kept as long and a little more.
const HEAD_LASTS: u64 = 30 * DAY_MS;
/// A channel whose writer's app said nothing for this long goes: the app
/// signs its head again every few days.
const UNUSED: u64 = 180 * DAY_MS;
/// Most different readers counted for one channel a day.
const MOST_READERS: usize = 100_000;
/// And for all of them: 8 bytes each in memory, asked for with no token.
const MOST_MARKS: usize = 1_000_000;
/// Most reports of one channel taken a day, and how many of their words kept.
const REPORTS_DAY: u32 = 50;
const WORDS_KEPT: usize = 10;

#[derive(Debug, PartialEq, Eq)]
pub enum ChannelError {
    /// No such channel, or none are taken here.
    NotFound,
    /// The relay, or this phone, has all the channels it may, or the room is taken.
    Full,
    /// So many a day, and that is done for today.
    DayFull,
    /// Not signed by the channel, older than what is here, or not what a head or post is.
    Wrong,
    /// The operator took it off.
    Removed,
    Storage,
}

/// What the operator may set while the relay runs.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Settings {
    pub on: bool,
    /// Channels in all.
    pub channels: u64,
    /// New ones a day, in all.
    pub day: u64,
    /// Channels one phone may make, and one open place.
    pub per_phone: u64,
    pub per_open: u64,
    /// Posts one channel may write a day, changes counted too.
    pub posts: u64,
    /// Days a post stays.
    pub days: u64,
    /// Megabytes all of them may take.
    pub mb: u64,
}

impl Default for Settings {
    fn default() -> Self {
        Settings { on: false, channels: 1000, day: 30, per_phone: 5, per_open: 1, posts: 30, days: 90, mb: 512 }
    }
}

const NAMES: [(&str, u64, u64); 8] =
    [("on", 0, 1), ("channels", 0, 20_000), ("day", 0, 10_000), ("per_phone", 0, 1000), ("per_open", 0, 1000), ("posts", 1, 1000), ("days", 1, 365), ("mb", 1, 1_000_000)];

impl Settings {
    fn field(&mut self, name: &str) -> Option<&mut u64> {
        Some(match name {
            "channels" => &mut self.channels,
            "day" => &mut self.day,
            "per_phone" => &mut self.per_phone,
            "per_open" => &mut self.per_open,
            "posts" => &mut self.posts,
            "days" => &mut self.days,
            "mb" => &mut self.mb,
            _ => return None,
        })
    }

    /// The settings `text` gives, one `name=value` a line, over those unless set.
    pub fn read(text: &str) -> Result<Settings, String> {
        let mut out = Settings::default();
        for line in text.lines().map(str::trim).filter(|l| !l.is_empty() && !l.starts_with('#')) {
            let (name, value) = line.split_once('=').map(|(n, v)| (n.trim(), v.trim())).ok_or_else(|| format!("{line:?} is not name=value"))?;
            let (_, least, most) = NAMES.iter().find(|(n, ..)| *n == name).ok_or_else(|| format!("there is no setting {name:?}"))?;
            let value = match value {
                "on" if name == "on" => 1,
                "off" if name == "on" => 0,
                _ => value.parse::<u64>().ok().filter(|v| (*least..=*most).contains(v)).ok_or_else(|| format!("{name} is a number from {least} to {most}"))?,
            };
            match out.field(name) {
                Some(field) => *field = value,
                None => out.on = value == 1,
            }
        }
        Ok(out)
    }

    pub fn text(&self) -> String {
        let mut it = *self;
        let mut out = String::from("# Public channels, as erevos-relay channels writes them. The relay takes them within a minute.\n");
        for (name, ..) in NAMES {
            let value = it.field(name).map_or(u64::from(self.on), |v| *v);
            out.push_str(&format!("{name}={value}\n"));
        }
        out
    }
}

/// A head, or a post, as it came: what was signed, and the signatures.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Signed {
    pub body: Vec<u8>,
    pub signatures: Vec<u8>,
}

impl Signed {
    fn bytes(&self) -> Vec<u8> {
        [&self.signatures[..], &self.body[..]].concat()
    }

    fn of(bytes: &[u8]) -> Option<Signed> {
        (bytes.len() > SIGNATURES_LEN).then(|| Signed { signatures: bytes[..SIGNATURES_LEN].to_vec(), body: bytes[SIGNATURES_LEN..].to_vec() })
    }

    fn good(&self, keys: &[u8], context: &[u8]) -> bool {
        keys.len() == KEYS_LEN
            && self.signatures.len() == SIGNATURES_LEN
            && signed_statement(context, &self.body).is_ok_and(|said| erevos_core::verify_signature(&keys[..32], &said, &self.signatures[..64]).is_ok())
            && pqsign::verify(&keys[32..], context, &self.body, &self.signatures[64..]).is_ok()
    }
}

pub fn id_of(keys: &[u8]) -> ChannelId {
    let mut hash = Sha256::new();
    hash.update(ID_LABEL);
    hash.update(keys);
    hash.finalize().into()
}

/// What the catalogue says of a channel, out of its head.
#[derive(Clone, Debug, PartialEq, Eq)]
struct About {
    rev: u64,
    name: String,
    about: String,
    topic: String,
    lang: String,
    picture: bool,
}

fn hex_of<const N: usize>(text: &str) -> Option<[u8; N]> {
    if text.len() != N * 2 || !text.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b)) {
        return None;
    }
    let mut out = [0u8; N];
    for (i, byte) in out.iter_mut().enumerate() {
        *byte = u8::from_str_radix(&text[i * 2..i * 2 + 2], 16).ok()?;
    }
    Some(out)
}

pub fn channel_id(text: &str) -> Option<ChannelId> {
    hex_of(text)
}

pub fn post_id(text: &str) -> Option<PostId> {
    hex_of(text)
}

fn word(v: &Value, name: &str, most: usize) -> Option<String> {
    let text = v.get(name)?.as_str()?;
    (text.chars().count() <= most && !text.chars().any(|c| c.is_control() && c != '\n')).then(|| text.to_string())
}

fn code(v: &Value, name: &str) -> Option<String> {
    word(v, name, 12).filter(|w| w.bytes().all(|b| b.is_ascii_lowercase()))
}

/// Reads a head of the channel `id`.
fn about_of(id: &ChannelId, body: &[u8]) -> Option<About> {
    let v: Value = serde_json::from_slice(body).ok()?;
    if v.get("v")?.as_u64()? != 1 || v.get("c")?.as_str()? != to_hex(id) {
        return None;
    }
    let name = word(&v, "name", 64).filter(|n| !n.trim().is_empty())?;
    Some(About {
        rev: v.get("rev")?.as_u64()?,
        name,
        about: word(&v, "about", 300)?,
        topic: code(&v, "topic")?,
        lang: code(&v, "lang")?,
        picture: v.get("picture").and_then(Value::as_str).is_some_and(|p| !p.is_empty()),
    })
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Post {
    id: PostId,
    rev: u64,
    size: u64,
    /// It says that the post was deleted.
    gone: bool,
}

/// Reads a post of the channel `id`.
fn post_of(id: &ChannelId, body: &[u8]) -> Option<Post> {
    let v: Value = serde_json::from_slice(body).ok()?;
    if v.get("v")?.as_u64()? != 1 || v.get("c")?.as_str()? != to_hex(id) {
        return None;
    }
    Some(Post { id: hex_of(v.get("id")?.as_str()?)?, rev: v.get("rev")?.as_u64()?, size: body.len() as u64, gone: v.get("gone").and_then(Value::as_bool) == Some(true) })
}

#[derive(Default)]
struct Readers {
    day: u64,
    now: HashSet<u64>,
    /// How many the day before.
    before: u64,
}

impl Readers {
    /// Starts the day anew when it is another. Gives how many marks it let go of.
    fn roll(&mut self, day: u64) -> usize {
        if self.day == day {
            return 0;
        }
        let had = self.now.len();
        self.before = if self.day + 1 == day { had as u64 } else { 0 };
        self.now = HashSet::new();
        self.day = day;
        had
    }
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
struct Reports {
    /// How many, for each reason a report may give.
    why: BTreeMap<u8, u32>,
    /// The last words given, and of which post.
    words: Vec<(String, String)>,
    day: u64,
    today: u32,
}

impl Reports {
    fn count(&self) -> u32 {
        self.why.values().sum()
    }

    fn json(&self) -> Value {
        json!({
            "why": self.why.iter().map(|(w, n)| (w.to_string(), json!(n))).collect::<serde_json::Map<_, _>>(),
            "words": self.words.iter().map(|(post, words)| json!({"post": post, "words": words})).collect::<Vec<_>>(),
        })
    }

    fn of(v: &Value) -> Reports {
        let mut out = Reports::default();
        for (why, n) in v.get("why").and_then(Value::as_object).into_iter().flatten() {
            if let (Ok(why), Some(n)) = (why.parse(), n.as_u64()) {
                out.why.insert(why, n as u32);
            }
        }
        for w in v.get("words").and_then(Value::as_array).into_iter().flatten() {
            let text = |name: &str| w.get(name).and_then(Value::as_str).unwrap_or_default().to_string();
            out.words.push((text("post"), text("words")));
        }
        out
    }
}

struct Channel {
    about: About,
    /// Kept with the head, as it is given with it.
    size: u64,
    posts: BTreeMap<u64, Post>,
    readers: Readers,
    reports: Reports,
    /// Posts and changes written today.
    day: u64,
    today: u64,
    /// Posts the operator took off, and when: not taken again, whoever kept one.
    dropped: HashMap<PostId, u64>,
}

impl Channel {
    fn last(&self) -> u64 {
        self.posts.values().filter(|p| !p.gone).map(|p| p.rev).max().unwrap_or(0)
    }
}

#[derive(Default)]
struct Inner {
    settings: Settings,
    channels: HashMap<ChannelId, Channel>,
    /// Those their writer deleted, and when.
    ended: HashMap<ChannelId, u64>,
    removed: HashSet<ChannelId>,
    /// The number the next post gets, in all channels.
    next: u64,
    used: u64,
    /// Readers' numbers in memory, in all channels.
    marks: usize,
    /// Goes up with every change of the catalogue.
    version: u64,
    /// Which phone made which, in memory only.
    made_by: HashMap<[u8; 32], HashSet<ChannelId>>,
    made_day: u64,
    made_today: u64,
    seen: Option<std::time::SystemTime>,
}

/// Who asks to write, for how many channels they may make.
#[derive(Clone, Copy)]
pub enum Writer {
    /// The relay's own token, or none needed: not counted.
    Any,
    Phone([u8; 32]),
    Open([u8; 32]),
}

pub struct Channels {
    dir: PathBuf,
    inner: Mutex<Inner>,
    clock: fn() -> u64,
}

fn now_ms() -> u64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

fn storage(e: io::Error) -> ChannelError {
    elog!("erevos-relay: cannot use the folder of public channels: {e}");
    ChannelError::Storage
}

fn make_dir(dir: &Path) -> io::Result<()> {
    let mut builder = fs::DirBuilder::new();
    builder.recursive(true);
    #[cfg(unix)]
    std::os::unix::fs::DirBuilderExt::mode(&mut builder, 0o700);
    builder.create(dir)
}

fn remove(path: &Path) -> io::Result<()> {
    match fs::remove_file(path) {
        Err(e) if e.kind() != ErrorKind::NotFound => Err(e),
        _ => Ok(()),
    }
}

fn lines(path: &Path) -> HashSet<ChannelId> {
    fs::read_to_string(path).map(|text| text.lines().filter_map(|l| hex_of(l.trim())).collect()).unwrap_or_default()
}

fn read_json(path: &Path) -> Option<Value> {
    serde_json::from_slice(&fs::read(path).ok()?).ok()
}

impl Inner {
    fn read_channel(&mut self, id: ChannelId, dir: &Path, now: u64) -> io::Result<()> {
        if let Some(at) = fs::read_to_string(dir.join("end")).ok().and_then(|t| t.trim().parse().ok()) {
            self.ended.insert(id, at);
            return Ok(());
        }
        let Some((about, size)) = fs::read(dir.join("head")).ok().and_then(|bytes| {
            let head = Signed::of(bytes.get(KEYS_LEN..)?)?;
            Some((about_of(&id, &head.body)?, bytes.len() as u64))
        }) else {
            return Ok(());
        };
        let mut posts = BTreeMap::new();
        for item in fs::read_dir(dir)? {
            let item = item?;
            let name = item.file_name().to_string_lossy().into_owned();
            let Some((number, post)) = name.split_once('-').and_then(|(n, p)| Some((n.parse::<u64>().ok()?, hex_of::<16>(p)?))) else {
                continue;
            };
            let Some(read) = fs::read(item.path()).ok().and_then(|b| post_of(&id, &Signed::of(&b)?.body)).filter(|p| p.id == post) else {
                continue;
            };
            self.next = self.next.max(number + 1);
            posts.insert(number, read);
        }
        // Stopped between writing a post anew and removing the one before: the later one stays.
        let mut latest: HashMap<PostId, u64> = HashMap::new();
        for (number, post) in &posts {
            latest.insert(post.id, *number);
        }
        let twice: Vec<(u64, PostId)> = posts.iter().filter(|(n, p)| latest[&p.id] != **n).map(|(n, p)| (*n, p.id)).collect();
        for (number, post) in twice {
            remove(&dir.join(format!("{number}-{}", to_hex(&post))))?;
            posts.remove(&number);
        }
        let reports = read_json(&dir.join("reports")).map(|v| Reports::of(&v)).unwrap_or_default();
        let before = fs::read_to_string(dir.join("readers")).ok().and_then(|t| t.trim().parse().ok()).unwrap_or(0);
        self.used += size + posts.values().map(|p| p.size + SIGNATURES_LEN as u64).sum::<u64>();
        self.channels.insert(id, Channel { about, size, posts, readers: Readers { day: now / DAY_MS, now: HashSet::new(), before }, reports, day: 0, today: 0, dropped: dropped_in(dir) });
        Ok(())
    }

    fn open_to(&self, id: &ChannelId) -> Result<&Channel, ChannelError> {
        if !self.settings.on {
            return Err(ChannelError::NotFound);
        }
        if self.removed.contains(id) {
            return Err(ChannelError::Removed);
        }
        self.channels.get(id).ok_or(ChannelError::NotFound)
    }

    fn forget(&mut self, id: &ChannelId) {
        if let Some(channel) = self.channels.remove(id) {
            self.marks -= channel.readers.now.len();
            self.used -= channel.size + channel.posts.values().map(|p| p.size + SIGNATURES_LEN as u64).sum::<u64>();
            self.version += 1;
        }
        for made in self.made_by.values_mut() {
            made.remove(id);
        }
    }
}

impl Channels {
    /// Opens the folder `dir`, made if it is not there.
    pub fn open(dir: &Path) -> io::Result<Channels> {
        Channels::open_clocked(dir, now_ms)
    }

    fn open_clocked(dir: &Path, clock: fn() -> u64) -> io::Result<Channels> {
        make_dir(dir)?;
        // The relay's own, so that it can let go of orders another user left.
        make_dir(&dir.join("orders"))?;
        let now = clock();
        // A version no phone has from before the relay started; and numbers past any given before,
        // also to a last post that went since, or whoever read that one would miss the next.
        let mut inner = Inner { removed: lines(&dir.join("removed")), next: now.max(1), version: now, ..Inner::default() };
        for item in fs::read_dir(dir)? {
            let item = item?;
            if let Some(id) = item.file_name().to_str().and_then(hex_of) {
                inner.read_channel(id, &item.path(), now)?;
            }
        }
        let it = Channels { dir: dir.to_path_buf(), inner: Mutex::new(inner), clock };
        it.reload();
        Ok(it)
    }

    fn inner(&self) -> std::sync::MutexGuard<'_, Inner> {
        lock(&self.inner, LOCK)
    }

    fn folder(&self, id: &ChannelId) -> PathBuf {
        self.dir.join(to_hex(id))
    }

    pub fn on(&self) -> bool {
        self.inner().settings.on
    }

    /// How many there are, and how many of them were reported.
    pub fn totals(&self) -> (usize, usize) {
        let inner = self.inner();
        (inner.channels.len(), inner.channels.values().filter(|c| c.reports.count() > 0).count())
    }

    /// Takes the settings and the orders the operator left in the folder.
    pub fn reload(&self) {
        let mut inner = self.inner();
        let path = self.dir.join("settings");
        let stamp = fs::metadata(&path).and_then(|m| m.modified()).ok();
        if stamp != inner.seen {
            inner.seen = stamp;
            match fs::read_to_string(&path) {
                Ok(text) => match Settings::read(&text) {
                    Ok(settings) => inner.settings = settings,
                    Err(why) => elog!("erevos-relay: {} is not taken, public channels stay as they were: {why}", path.display()),
                },
                Err(e) if e.kind() == ErrorKind::NotFound => inner.settings = Settings::default(),
                Err(e) => elog!("erevos-relay: cannot read {}: {e}", path.display()),
            }
        }
        let Ok(orders) = fs::read_dir(self.dir.join("orders")) else {
            return;
        };
        for order in orders.flatten() {
            let name = order.file_name().to_string_lossy().into_owned();
            let done = match name.split('.').collect::<Vec<_>>()[..] {
                [id, "remove"] => hex_of(id).is_none_or(|id| self.take_off(&mut inner, &id)),
                [id, "allow"] => hex_of(id).is_none_or(|id| {
                    inner.removed.remove(&id);
                    self.save_removed(&inner)
                }),
                [id, "clear"] => hex_of(id).is_none_or(|id| {
                    if let Some(channel) = inner.channels.get_mut(&id) {
                        channel.reports = Reports::default();
                    }
                    remove(&self.folder(&id).join("reports")).is_ok()
                }),
                [id, post, "drop"] => match (hex_of(id), hex_of(post)) {
                    (Some(id), Some(post)) => self.take_post_off(&mut inner, &id, &post),
                    _ => true,
                },
                // Being written still, or not an order.
                _ => false,
            };
            if done {
                let _ = fs::remove_file(order.path());
            }
        }
    }

    fn save_removed(&self, inner: &Inner) -> bool {
        let text: String = inner.removed.iter().map(|id| to_hex(id) + "\n").collect();
        journal::write_whole(&self.dir.join("removed"), text.as_bytes()).map_err(storage).is_ok()
    }

    fn take_off(&self, inner: &mut Inner, id: &ChannelId) -> bool {
        inner.removed.insert(*id);
        // That it is off is kept first: cut off after it, the folder goes at the next look.
        if !self.save_removed(inner) {
            return false;
        }
        inner.forget(id);
        inner.ended.remove(id);
        match fs::remove_dir_all(self.folder(id)) {
            Err(e) if e.kind() != ErrorKind::NotFound => {
                storage(e);
                false
            }
            _ => true,
        }
    }

    fn take_post_off(&self, inner: &mut Inner, id: &ChannelId, post: &PostId) -> bool {
        let Some(channel) = inner.channels.get_mut(id) else {
            return true;
        };
        // That it is off is kept first, so that no one who kept it puts it back.
        channel.dropped.insert(*post, (self.clock)());
        if save_dropped(&self.folder(id), &channel.dropped).map_err(storage).is_err() {
            return false;
        }
        let Some((number, found)) = inner.channels.get(id).and_then(|c| c.posts.iter().find(|(_, p)| p.id == *post)).map(|(n, p)| (*n, *p)) else {
            return true;
        };
        if remove(&self.folder(id).join(format!("{number}-{}", to_hex(post)))).map_err(storage).is_err() {
            return false;
        }
        inner.used -= found.size + SIGNATURES_LEN as u64;
        if let Some(channel) = inner.channels.get_mut(id) {
            channel.posts.remove(&number);
        }
        inner.version += 1;
        true
    }

    /// Makes a channel, or changes what it says of itself. Gives roughly how
    /// many read it in a day. The same head again changes nothing.
    pub fn set(&self, by: Writer, keys: &[u8], head: &Signed) -> Result<u64, ChannelError> {
        let id = id_of(keys);
        let about = about_of(&id, &head.body).ok_or(ChannelError::Wrong)?;
        if !head.good(keys, HEAD_CONTEXT) {
            return Err(ChannelError::Wrong);
        }
        let now = (self.clock)();
        let mut guard = self.inner();
        let inner = &mut *guard;
        if !inner.settings.on {
            return Err(ChannelError::NotFound);
        }
        if inner.removed.contains(&id) {
            return Err(ChannelError::Removed);
        }
        let bytes = [keys, &head.bytes()].concat();
        let size = bytes.len() as u64;
        let (was, had) = match inner.channels.get(&id) {
            Some(had) if had.about.rev == about.rev && had.about == about => {
                let day = now / DAY_MS;
                // Known again after a restart, as its writer's app says its head.
                if let Writer::Phone(line) | Writer::Open(line) = by {
                    inner.made_by.entry(line).or_default().insert(id);
                }
                let readers = &mut inner.channels.get_mut(&id).expect("just found").readers;
                inner.marks -= readers.roll(day);
                return Ok(readers.before.max(readers.now.len() as u64));
            }
            Some(had) if had.about.rev >= about.rev => return Err(ChannelError::Wrong),
            Some(had) => (had.size, true),
            None => (0, false),
        };
        if about.rev > now + DAY_MS || about.rev + HEAD_LASTS < now || inner.ended.get(&id).is_some_and(|at| *at >= about.rev) {
            return Err(ChannelError::Wrong);
        }
        if inner.used - was + size > inner.settings.mb << 20 {
            return Err(ChannelError::Full);
        }
        let day = now / DAY_MS;
        if inner.made_day != day {
            (inner.made_day, inner.made_today) = (day, 0);
        }
        if !had {
            let (line, most) = match by {
                Writer::Any => (None, u64::MAX),
                Writer::Phone(line) => (Some(line), inner.settings.per_phone),
                Writer::Open(line) => (Some(line), inner.settings.per_open),
            };
            let mine = line.and_then(|l| inner.made_by.get(&l)).map_or(0, |made| made.len() as u64);
            if inner.channels.len() as u64 >= inner.settings.channels || mine >= most {
                return Err(ChannelError::Full);
            }
            if inner.made_today >= inner.settings.day {
                return Err(ChannelError::DayFull);
            }
        }
        let dir = self.folder(&id);
        make_dir(&dir).map_err(storage)?;
        journal::write_whole(&dir.join("head"), &bytes).map_err(storage)?;
        if inner.ended.contains_key(&id) {
            remove(&dir.join("end")).map_err(storage)?;
            inner.ended.remove(&id);
        }
        inner.used = inner.used - was + size;
        inner.version += 1;
        if let Some(channel) = inner.channels.get_mut(&id) {
            (channel.about, channel.size) = (about, size);
            inner.marks -= channel.readers.roll(day);
            return Ok(channel.readers.before.max(channel.readers.now.len() as u64));
        }
        inner.made_today += 1;
        if let Writer::Phone(line) | Writer::Open(line) = by {
            inner.made_by.entry(line).or_default().insert(id);
        }
        inner.channels.insert(id, Channel { about, size, posts: BTreeMap::new(), readers: Readers { day, ..Readers::default() }, reports: Reports::default(), day, today: 0, dropped: HashMap::new() });
        Ok(0)
    }

    fn keys(&self, id: &ChannelId) -> Result<Vec<u8>, ChannelError> {
        let mut bytes = fs::read(self.folder(id).join("head")).map_err(storage)?;
        bytes.truncate(KEYS_LEN);
        Ok(bytes)
    }

    /// Takes a post of the channel `id`, a change of one, or that one was deleted.
    pub fn post(&self, id: &ChannelId, post: &Signed) -> Result<(), ChannelError> {
        let new = post_of(id, &post.body).ok_or(ChannelError::Wrong)?;
        let keys = {
            let inner = self.inner();
            inner.open_to(id)?;
            self.keys(id)?
        };
        // Outside the lock: the check takes longest.
        if !post.good(&keys, POST_CONTEXT) {
            return Err(ChannelError::Wrong);
        }
        let now = (self.clock)();
        let mut guard = self.inner();
        let inner = &mut *guard;
        inner.open_to(id)?;
        let channel = inner.channels.get_mut(id).ok_or(ChannelError::NotFound)?;
        let was = channel.posts.iter().find(|(_, p)| p.id == new.id).map(|(n, p)| (*n, *p));
        if let Some((_, had)) = was {
            // Said again, as by a phone that did not hear the answer.
            if had.rev == new.rev && had.size == new.size {
                return Ok(());
            }
            if had.rev >= new.rev || had.gone {
                return Err(ChannelError::Wrong);
            }
        } else if new.gone {
            // Nothing of it is here to delete, and nothing is kept of its having been said.
            return Ok(());
        }
        if channel.dropped.contains_key(&new.id) || (new.gone && new.size > MAX_GONE) {
            return Err(ChannelError::Wrong);
        }
        if new.rev > now + DAY_MS || new.rev + inner.settings.days * DAY_MS < now {
            return Err(ChannelError::Wrong);
        }
        let day = now / DAY_MS;
        if channel.day != day {
            (channel.day, channel.today) = (day, 0);
        }
        // Deleting is always taken: once for each post there is, and it is small.
        if !new.gone && channel.today >= inner.settings.posts {
            return Err(ChannelError::DayFull);
        }
        let extra = new.size + SIGNATURES_LEN as u64;
        let freed = was.map_or(0, |(_, p)| p.size + SIGNATURES_LEN as u64);
        if !new.gone && inner.used - freed + extra > inner.settings.mb << 20 {
            return Err(ChannelError::Full);
        }
        let number = inner.next;
        let dir = self.folder(id);
        journal::write_whole(&dir.join(format!("{number}-{}", to_hex(&new.id))), &post.bytes()).map_err(storage)?;
        inner.next += 1;
        if let Some((before, _)) = was {
            // Left behind, it is found and removed at the next start.
            let _ = remove(&dir.join(format!("{before}-{}", to_hex(&new.id)))).map_err(storage);
            channel.posts.remove(&before);
        }
        channel.posts.insert(number, new);
        channel.today += u64::from(!new.gone);
        inner.used = inner.used - freed + extra;
        inner.version += 1;
        Ok(())
    }

    /// Its writer deleted the channel `id`: `end` is a head of it that says so.
    pub fn end(&self, id: &ChannelId, end: &Signed) -> Result<(), ChannelError> {
        let mut guard = self.inner();
        if guard.ended.contains_key(id) {
            return Ok(());
        }
        // Also while public channels are off: what is deleted goes.
        let rev = guard.channels.get(id).ok_or(ChannelError::NotFound)?.about.rev;
        let v: Value = serde_json::from_slice(&end.body).map_err(|_| ChannelError::Wrong)?;
        let said = v.get("rev").and_then(Value::as_u64).unwrap_or(0);
        let now = (self.clock)();
        let whole = v.get("v").and_then(Value::as_u64) == Some(1) && v.get("c").and_then(Value::as_str) == Some(&to_hex(id)) && v.get("end").and_then(Value::as_bool) == Some(true);
        if !whole || said <= rev || said > now + DAY_MS || !end.good(&self.keys(id)?, HEAD_CONTEXT) {
            return Err(ChannelError::Wrong);
        }
        let dir = self.folder(id);
        journal::write_whole(&dir.join("end"), said.to_string().as_bytes()).map_err(storage)?;
        guard.forget(id);
        guard.ended.insert(*id, said);
        clear(&dir);
        Ok(())
    }

    /// The channel's keys and its head, signed.
    pub fn head(&self, id: &ChannelId) -> Result<Vec<u8>, ChannelError> {
        let inner = self.inner();
        inner.open_to(id)?;
        fs::read(self.folder(id).join("head")).map_err(storage)
    }

    /// Posts of the channel `id`, at most `MAX_GIVEN`, the oldest first, each
    /// with its number: those that came after `after`, or, when it is 0, the
    /// last ones, before `before` unless that is 0. Then whether more follow
    /// in the way asked.
    pub fn posts(&self, id: &ChannelId, after: u64, before: u64, mark: u64) -> Result<Given, ChannelError> {
        let mut guard = self.inner();
        guard.open_to(id)?;
        let day = (self.clock)() / DAY_MS;
        let Inner { channels, marks, .. } = &mut *guard;
        let channel = channels.get_mut(id).ok_or(ChannelError::NotFound)?;
        seen_by(channel, marks, day, mark);
        let (numbers, more): (Vec<(u64, PostId)>, bool) = if after > 0 {
            let all = || channel.posts.range(after + 1..).map(|(n, p)| (*n, p.id));
            (all().take(MAX_GIVEN).collect(), all().nth(MAX_GIVEN).is_some())
        } else {
            let end = if before > 0 { before } else { u64::MAX };
            // One deleted says nothing to whoever never had it.
            let all = || channel.posts.range(..end).rev().filter(|(_, p)| !p.gone).map(|(n, p)| (*n, p.id));
            let mut last: Vec<_> = all().take(MAX_GIVEN).collect();
            last.reverse();
            (last, all().nth(MAX_GIVEN).is_some())
        };
        let dir = self.folder(id);
        let mut out = Vec::with_capacity(numbers.len());
        for (number, post) in numbers {
            match fs::read(dir.join(format!("{number}-{}", to_hex(&post)))) {
                Ok(bytes) => out.push((number, bytes)),
                Err(e) if e.kind() == ErrorKind::NotFound => {}
                Err(e) => return Err(storage(e)),
            }
        }
        Ok((out, more))
    }

    /// For each channel, and the number of the last post its reader has: 0
    /// when nothing came after it, 1 when something did, 2 when there is no
    /// such channel here.
    pub fn look(&self, asked: &[(ChannelId, u64, u64)]) -> Result<Vec<u8>, ChannelError> {
        let mut guard = self.inner();
        if !guard.settings.on {
            return Err(ChannelError::NotFound);
        }
        let day = (self.clock)() / DAY_MS;
        let Inner { channels, marks, .. } = &mut *guard;
        Ok(asked
            .iter()
            .map(|(id, after, mark)| match channels.get_mut(id) {
                Some(channel) => {
                    seen_by(channel, marks, day, *mark);
                    u8::from(channel.posts.last_key_value().is_some_and(|(n, _)| n > after))
                }
                None => 2,
            })
            .collect())
    }

    /// The catalogue from the channel in place `from` on, those that wrote
    /// last first: its version, how many there are, and a page of them as
    /// JSON. A phone that has `version` already gets no page.
    pub fn catalogue(&self, version: u64, from: usize) -> Result<(u64, usize, Vec<u8>), ChannelError> {
        let inner = self.inner();
        if !inner.settings.on {
            return Err(ChannelError::NotFound);
        }
        if version == inner.version {
            return Ok((inner.version, inner.channels.len(), Vec::new()));
        }
        // One with no post yet has nothing to read.
        let mut all: Vec<(u64, &ChannelId, &Channel)> = inner.channels.iter().map(|(id, c)| (c.last(), id, c)).filter(|(last, ..)| *last > 0).collect();
        all.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(b.1)));
        let page: Vec<Value> = all
            .iter()
            .skip(from)
            .take(PAGE)
            .map(|(last, id, c)| json!({"id": to_hex(*id), "name": c.about.name, "about": c.about.about, "topic": c.about.topic, "lang": c.about.lang, "picture": c.about.picture, "rev": c.about.rev, "last": last}))
            .collect();
        Ok((inner.version, all.len(), Value::from(page).to_string().into_bytes()))
    }

    /// Someone says that a channel, or one of its posts, should not be here.
    pub fn report(&self, id: &ChannelId, post: &PostId, why: u8, words: &str) -> Result<(), ChannelError> {
        let day = (self.clock)() / DAY_MS;
        let mut guard = self.inner();
        guard.open_to(id)?;
        let channel = guard.channels.get_mut(id).ok_or(ChannelError::NotFound)?;
        let mut reports = channel.reports.clone();
        if reports.day != day {
            (reports.day, reports.today) = (day, 0);
        }
        if reports.today >= REPORTS_DAY {
            // Enough said for today: the operator sees it as it is.
            return Ok(());
        }
        reports.today += 1;
        *reports.why.entry(why.min(9)).or_default() += 1;
        let words: String = words.chars().map(|c| if c.is_control() { ' ' } else { c }).collect();
        let of = if post.iter().all(|b| *b == 0) { String::new() } else { to_hex(post) };
        if !words.trim().is_empty() || !of.is_empty() {
            reports.words.push((of, words.trim().to_string()));
            let over = reports.words.len().saturating_sub(WORDS_KEPT);
            reports.words.drain(..over);
        }
        journal::write_whole(&self.folder(id).join("reports"), reports.json().to_string().as_bytes()).map_err(storage)?;
        channel.reports = reports;
        Ok(())
    }

    /// Lets go of posts past their days, of channels unused for long, and of
    /// what says that one ended once no head of it can come back. Writes down
    /// how many read each.
    pub fn sweep(&self) {
        let now = (self.clock)();
        let day = now / DAY_MS;
        let mut guard = self.inner();
        let inner = &mut *guard;
        let days = inner.settings.days * DAY_MS;
        let mut unused = Vec::new();
        for (id, channel) in &mut inner.channels {
            let dir = self.dir.join(to_hex(id));
            if channel.readers.day != day {
                inner.marks -= channel.readers.roll(day);
                let _ = journal::write_whole(&dir.join("readers"), channel.readers.before.to_string().as_bytes()).map_err(storage);
            }
            if channel.about.rev.max(channel.last()) + UNUSED < now {
                unused.push(*id);
                continue;
            }
            let old: Vec<(u64, Post)> = channel.posts.iter().filter(|(_, p)| p.rev + days < now).map(|(n, p)| (*n, *p)).collect();
            let many = channel.dropped.len();
            channel.dropped.retain(|_, at| *at + days + 2 * DAY_MS >= now);
            if channel.dropped.len() != many {
                let _ = save_dropped(&dir, &channel.dropped).map_err(storage);
            }
            for (number, post) in old {
                if remove(&dir.join(format!("{number}-{}", to_hex(&post.id)))).map_err(storage).is_ok() {
                    channel.posts.remove(&number);
                    inner.used -= post.size + SIGNATURES_LEN as u64;
                    inner.version += 1;
                }
            }
        }
        for id in unused {
            inner.forget(&id);
            let _ = fs::remove_dir_all(self.folder(&id)).map_err(storage);
        }
        let over: Vec<ChannelId> = inner.ended.iter().filter(|(_, at)| **at + HEAD_LASTS + DAY_MS < now).map(|(id, _)| *id).collect();
        for id in over {
            if fs::remove_dir_all(self.folder(&id)).map_err(storage).is_ok() {
                inner.ended.remove(&id);
            }
        }
    }
}

// A mark of 0 is one who would not be counted.
fn seen_by(channel: &mut Channel, marks: &mut usize, day: u64, mark: u64) {
    *marks -= channel.readers.roll(day);
    if mark != 0 && *marks < MOST_MARKS && channel.readers.now.len() < MOST_READERS && channel.readers.now.insert(mark) {
        *marks += 1;
    }
}

// The posts of a channel the operator took off, one a line: its id, and when.
fn dropped_in(dir: &Path) -> HashMap<PostId, u64> {
    let text = fs::read_to_string(dir.join("dropped")).unwrap_or_default();
    text.lines().filter_map(|l| l.split_once(' ').and_then(|(id, at)| Some((hex_of(id)?, at.parse().ok()?)))).collect()
}

fn save_dropped(dir: &Path, dropped: &HashMap<PostId, u64>) -> io::Result<()> {
    let text: String = dropped.iter().map(|(id, at)| format!("{} {at}\n", to_hex(id))).collect();
    journal::write_whole(&dir.join("dropped"), text.as_bytes())
}

// All of a channel's folder but what says that it ended.
fn clear(dir: &Path) {
    for item in fs::read_dir(dir).into_iter().flatten().flatten() {
        if item.file_name() != "end" {
            let _ = fs::remove_file(item.path());
        }
    }
}

// The operator's side: `erevos-relay channels …`, beside the running relay.

/// What `erevos-relay channels` says of each channel in the folder, one JSON a
/// line, those reported most first.
pub fn listed(dir: &Path) -> io::Result<Vec<String>> {
    let mut out: Vec<(u32, u64, Value)> = Vec::new();
    for item in fs::read_dir(dir)? {
        let item = item?;
        let Some(id) = item.file_name().to_str().and_then(hex_of::<32>) else {
            continue;
        };
        let mut read = Inner { next: 1, ..Inner::default() };
        read.look_at(id, &item.path());
        let Some(channel) = read.channels.get(&id) else {
            continue;
        };
        let count = channel.reports.count();
        out.push((
            count,
            channel.last(),
            json!({
                "id": to_hex(&id), "name": channel.about.name, "about": channel.about.about, "topic": channel.about.topic, "lang": channel.about.lang,
                "posts": channel.posts.values().filter(|p| !p.gone).count(), "last": channel.last(), "readers": channel.readers.before,
                "reports": count, "why": channel.reports.json()["why"], "words": channel.reports.json()["words"],
            }),
        ));
    }
    out.sort_by(|a, b| b.0.cmp(&a.0).then(b.1.cmp(&a.1)));
    Ok(out.into_iter().map(|(.., v)| v.to_string()).collect())
}

/// The last posts of the channel `id`, as JSON, for the operator to see what was reported.
pub fn posts_of(dir: &Path, id: &ChannelId) -> io::Result<Vec<String>> {
    let folder = dir.join(to_hex(id));
    let mut found: Vec<(u64, PathBuf)> = fs::read_dir(&folder)?
        .flatten()
        .filter_map(|item| Some((item.file_name().to_str()?.split_once('-')?.0.parse().ok()?, item.path())))
        .collect();
    found.sort();
    Ok(found
        .into_iter()
        .rev()
        .filter_map(|(_, path)| {
            let v: Value = serde_json::from_slice(&Signed::of(&fs::read(path).ok()?)?.body).ok()?;
            (v.get("gone").is_none()).then(|| json!({"id": v["id"], "at": v["at"], "text": v["text"], "files": v["files"].as_array().map_or(0, Vec::len)}).to_string())
        })
        .take(50)
        .collect())
}

/// Leaves an order for the running relay: `name` as `reload` reads it.
pub fn order(dir: &Path, name: &str) -> io::Result<()> {
    let orders = dir.join("orders");
    make_dir(&orders)?;
    journal::write_whole(&orders.join(name), b"")
}

impl Inner {
    /// As `read_channel`, changing nothing in the folder: the relay runs beside.
    fn look_at(&mut self, id: ChannelId, dir: &Path) {
        if dir.join("end").exists() {
            return;
        }
        let Some(about) = fs::read(dir.join("head")).ok().and_then(|b| about_of(&id, &Signed::of(b.get(KEYS_LEN..)?)?.body)) else {
            return;
        };
        let mut posts = BTreeMap::new();
        for item in fs::read_dir(dir).into_iter().flatten().flatten() {
            let name = item.file_name().to_string_lossy().into_owned();
            let number = name.split_once('-').and_then(|(n, _)| n.parse::<u64>().ok());
            if let Some((number, post)) = number.zip(fs::read(item.path()).ok().and_then(|b| post_of(&id, &Signed::of(&b)?.body))) {
                posts.insert(number, post);
            }
        }
        let reports = read_json(&dir.join("reports")).map(|v| Reports::of(&v)).unwrap_or_default();
        let before = fs::read_to_string(dir.join("readers")).ok().and_then(|t| t.trim().parse().ok()).unwrap_or(0);
        self.channels.insert(id, Channel { about, size: 0, posts, readers: Readers { before, ..Readers::default() }, reports, day: 0, today: 0, dropped: HashMap::new() });
    }
}

#[cfg(test)]
pub mod tests {
    use super::*;
    use erevos_core::conversation::Account;
    use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};

    struct TempDir(PathBuf);

    impl TempDir {
        fn new() -> TempDir {
            static NEXT: AtomicUsize = AtomicUsize::new(0);
            let path = std::env::temp_dir().join(format!("erevos-channels-test-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::Relaxed)));
            let _ = fs::remove_dir_all(&path);
            TempDir(path)
        }

        fn set(&self, settings: &str) {
            make_dir(&self.0).unwrap();
            fs::write(self.0.join("settings"), settings).unwrap();
        }
    }

    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    const START: u64 = 1_800_000_000_000;

    /// A writer with a channel of its own.
    pub struct Author {
        account: Account,
        pub keys: Vec<u8>,
        pub id: ChannelId,
    }

    impl Author {
        pub fn new() -> Author {
            let account = Account::generate();
            let bundle = account.bundle();
            let statement = account.pq_key_statement().unwrap();
            let keys = [&bundle.identity_verify[..], &statement[..PQ_VERIFY_LEN]].concat();
            Author { id: id_of(&keys), account, keys }
        }

        fn sign(&self, context: &[u8], body: Value) -> Signed {
            let body = body.to_string().into_bytes();
            let signatures = [&self.account.sign(context, &body).unwrap()[..], &self.account.sign_pq(context, &body).unwrap()].concat();
            Signed { body, signatures }
        }

        pub fn head(&self, rev: u64, name: &str) -> Signed {
            self.sign(HEAD_CONTEXT, json!({"v": 1, "c": to_hex(&self.id), "rev": rev, "name": name, "about": "Bread", "topic": "local", "lang": "el", "picture": ""}))
        }

        pub fn end(&self, rev: u64) -> Signed {
            self.sign(HEAD_CONTEXT, json!({"v": 1, "c": to_hex(&self.id), "rev": rev, "end": true}))
        }

        pub fn post(&self, post: u8, rev: u64, text: &str) -> Signed {
            self.sign(POST_CONTEXT, json!({"v": 1, "c": to_hex(&self.id), "id": to_hex(&[post; 16]), "rev": rev, "at": rev, "text": text, "files": []}))
        }

        pub fn gone(&self, post: u8, rev: u64) -> Signed {
            self.sign(POST_CONTEXT, json!({"v": 1, "c": to_hex(&self.id), "id": to_hex(&[post; 16]), "rev": rev, "gone": true}))
        }
    }

    fn start() -> u64 {
        START
    }

    fn open(dir: &TempDir) -> Channels {
        Channels::open_clocked(&dir.0, start).unwrap()
    }

    fn said(posts: &[(u64, Vec<u8>)]) -> Vec<String> {
        posts
            .iter()
            .map(|(_, bytes)| {
                let v: Value = serde_json::from_slice(&Signed::of(bytes).unwrap().body).unwrap();
                v["text"].as_str().unwrap_or("-").to_string()
            })
            .collect()
    }

    #[test]
    fn nothing_is_taken_or_given_until_the_operator_turns_them_on() {
        let dir = TempDir::new();
        let it = open(&dir);
        let a = Author::new();
        assert_eq!(it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")), Err(ChannelError::NotFound));
        assert_eq!(it.catalogue(0, 0), Err(ChannelError::NotFound));
        assert_eq!(it.look(&[(a.id, 0, 1)]), Err(ChannelError::NotFound));
        dir.set("on=1");
        it.reload();
        assert_eq!(it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")), Ok(0));
        // Turned off again, it gives nothing, and keeps what there is.
        fs::write(dir.0.join("settings"), "on=0\n\n").unwrap();
        fs::File::open(dir.0.join("settings")).unwrap().set_modified(std::time::SystemTime::now() + std::time::Duration::from_secs(5)).unwrap();
        it.reload();
        assert_eq!(it.head(&a.id), Err(ChannelError::NotFound));
        // But a writer may always delete theirs.
        assert_eq!(it.end(&a.id, &a.end(START + 1)), Ok(()));
        assert_eq!(it.end(&a.id, &a.end(START + 1)), Ok(()));
    }

    #[test]
    fn a_channel_is_written_by_its_keys_alone_and_read_by_anyone_also_after_a_restart() {
        let dir = TempDir::new();
        dir.set("on=1");
        let it = open(&dir);
        let (a, b) = (Author::new(), Author::new());
        it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")).unwrap();
        // Another's keys, another's signature, or words changed on the way.
        assert_eq!(it.set(Writer::Any, &b.keys, &a.head(START + 5, "Mine")), Err(ChannelError::Wrong));
        let mut forged = b.head(START + 5, "Mine");
        forged.body = a.head(START + 5, "Mine").body;
        assert_eq!(it.set(Writer::Any, &a.keys, &forged), Err(ChannelError::Wrong));
        let mut changed = a.post(1, START, "Hello");
        *changed.body.iter_mut().find(|c| **c == b'H').unwrap() = b'J';
        assert_eq!(it.post(&a.id, &changed), Err(ChannelError::Wrong));
        let mut half = a.post(1, START, "Hello");
        half.signatures[70] ^= 1;
        assert_eq!(it.post(&a.id, &half), Err(ChannelError::Wrong));
        // A channel with nothing written is not in the catalogue.
        assert_eq!(it.catalogue(0, 0).unwrap().1, 0);
        it.post(&a.id, &a.post(1, START, "Hello")).unwrap();
        it.post(&a.id, &a.post(2, START + 1, "Two")).unwrap();
        // Said twice, it is there once.
        it.post(&a.id, &a.post(2, START + 1, "Two")).unwrap();
        drop(it);
        let it = open(&dir);
        let (posts, more) = it.posts(&a.id, 0, 0, 7).unwrap();
        assert_eq!((said(&posts), more), (vec!["Hello".into(), "Two".into()], false));
        let head = it.head(&a.id).unwrap();
        assert!(Signed::of(&head[KEYS_LEN..]).unwrap().good(&head[..KEYS_LEN], HEAD_CONTEXT));
        let (version, count, page) = it.catalogue(0, 0).unwrap();
        let page: Value = serde_json::from_slice(&page).unwrap();
        assert_eq!((count, page[0]["name"].as_str(), page[0]["last"].as_u64()), (1, Some("Bakery"), Some(START + 1)));
        // A phone that has it gets no page again, until something changes.
        assert_eq!(it.catalogue(version, 0).unwrap().2, Vec::<u8>::new());
        it.post(&a.id, &a.post(3, START + 2, "Three")).unwrap();
        assert!(!it.catalogue(version, 0).unwrap().2.is_empty());
    }

    #[test]
    fn what_was_changed_or_deleted_cannot_be_brought_back() {
        let dir = TempDir::new();
        dir.set("on=1");
        let it = open(&dir);
        let a = Author::new();
        let (head, first) = (a.head(START, "Bakery"), a.post(1, START, "Hello"));
        it.set(Writer::Any, &a.keys, &head).unwrap();
        it.set(Writer::Any, &a.keys, &a.head(START + 1, "The bakery")).unwrap();
        assert_eq!(it.set(Writer::Any, &a.keys, &head), Err(ChannelError::Wrong));
        it.post(&a.id, &first).unwrap();
        let last = it.posts(&a.id, 0, 0, 0).unwrap().0[0].0;
        it.post(&a.id, &a.post(1, START + 1, "Hello there")).unwrap();
        // Who has the first one hears of the change.
        assert_eq!(it.look(&[(a.id, last, 0), (Author::new().id, 0, 0)]).unwrap(), vec![1, 2]);
        assert_eq!(said(&it.posts(&a.id, last, 0, 0).unwrap().0), ["Hello there"]);
        assert_eq!(it.post(&a.id, &first), Err(ChannelError::Wrong));
        it.post(&a.id, &a.gone(1, START + 2)).unwrap();
        assert_eq!(said(&it.posts(&a.id, last, 0, 0).unwrap().0), ["-"]);
        assert!(it.posts(&a.id, 0, 0, 0).unwrap().0.is_empty());
        drop(it);
        let it = open(&dir);
        assert_eq!(it.post(&a.id, &first), Err(ChannelError::Wrong));
        assert_eq!(it.post(&a.id, &a.post(1, START + 9, "Back")), Err(ChannelError::Wrong));
        // The whole channel too.
        assert_eq!(it.end(&a.id, &a.end(START)), Err(ChannelError::Wrong));
        assert_eq!(it.end(&a.id, &Author::new().end(START + 9)), Err(ChannelError::Wrong));
        it.end(&a.id, &a.end(START + 9)).unwrap();
        drop(it);
        let it = open(&dir);
        assert_eq!(it.totals(), (0, 0));
        assert_eq!(it.set(Writer::Any, &a.keys, &a.head(START + 1, "The bakery")), Err(ChannelError::Wrong));
        // Older than what says it is over is kept: not taken either.
        assert_eq!(it.set(Writer::Any, &a.keys, &a.head(START - HEAD_LASTS - 1, "Old")), Err(ChannelError::Wrong));
        assert_eq!(it.inner().used, 0);
    }

    #[test]
    fn limits_hold_and_deleting_is_always_taken() {
        let dir = TempDir::new();
        dir.set("on=1\nchannels=3\nper_phone=2\nper_open=1\nposts=2\nmb=1");
        let it = open(&dir);
        let all: Vec<Author> = (0..5).map(|_| Author::new()).collect();
        let set = |by: Writer, n: usize| it.set(by, &all[n].keys, &all[n].head(START, "Bakery"));
        assert_eq!(set(Writer::Open([1; 32]), 0), Ok(0));
        assert_eq!(set(Writer::Open([1; 32]), 1), Err(ChannelError::Full));
        assert_eq!(set(Writer::Phone([2; 32]), 1), Ok(0));
        assert_eq!(set(Writer::Phone([2; 32]), 2), Ok(0));
        assert_eq!(set(Writer::Any, 3), Err(ChannelError::Full));
        let a = &all[0];
        it.post(&a.id, &a.post(1, START, "1")).unwrap();
        it.post(&a.id, &a.post(2, START, "2")).unwrap();
        assert_eq!(it.post(&a.id, &a.post(3, START, "3")), Err(ChannelError::DayFull));
        it.post(&a.id, &a.gone(2, START + 1)).unwrap();
        // The room all take.
        it.inner().used = 1 << 20;
        let b = &all[1];
        assert_eq!(it.post(&b.id, &b.post(1, START, "1")), Err(ChannelError::Full));
        it.post(&a.id, &a.gone(1, START + 1)).unwrap();
        // Signed too far ahead, or too long ago.
        it.inner().used = 0;
        assert_eq!(it.post(&b.id, &b.post(1, START + 2 * DAY_MS, "1")), Err(ChannelError::Wrong));
        assert_eq!(it.post(&b.id, &b.post(1, START - 91 * DAY_MS, "1")), Err(ChannelError::Wrong));
    }

    fn files(dir: &TempDir, a: &Author) -> usize {
        fs::read_dir(dir.0.join(to_hex(&a.id))).unwrap().count()
    }

    #[test]
    fn saying_that_posts_are_gone_takes_no_room() {
        let dir = TempDir::new();
        dir.set("on=1\nposts=2\nmb=1");
        let it = open(&dir);
        let a = Author::new();
        it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")).unwrap();
        it.post(&a.id, &a.post(1, START, "1")).unwrap();
        let (used, many) = (it.inner().used, files(&dir, &a));
        // Of posts there never were: said to be done, and nothing is written.
        for n in 2..200u8 {
            assert_eq!(it.post(&a.id, &a.gone(n, START)), Ok(()));
        }
        // And of one there is, with a lot more in it than that.
        let big = a.sign(POST_CONTEXT, json!({"v": 1, "c": to_hex(&a.id), "id": to_hex(&[1; 16]), "rev": START + 1, "gone": true, "x": "x".repeat(15_000)}));
        assert_eq!(it.post(&a.id, &big), Err(ChannelError::Wrong));
        assert_eq!((it.inner().used, files(&dir, &a)), (used, many));
        it.post(&a.id, &a.gone(1, START + 1)).unwrap();
        assert_eq!(files(&dir, &a), many);
        assert!(it.inner().used <= used + MAX_GONE);
    }

    #[test]
    fn a_post_the_operator_took_off_is_not_put_back_by_whoever_kept_it() {
        let dir = TempDir::new();
        dir.set("on=1");
        let it = open(&dir);
        let a = Author::new();
        it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")).unwrap();
        let first = a.post(1, START, "Hello");
        it.post(&a.id, &first).unwrap();
        it.post(&a.id, &a.post(2, START, "Stays")).unwrap();
        order(&dir.0, &format!("{}.{}.drop", to_hex(&a.id), to_hex(&[1; 16]))).unwrap();
        it.reload();
        assert_eq!(it.post(&a.id, &first), Err(ChannelError::Wrong));
        drop(it);
        let it = open(&dir);
        assert_eq!(it.post(&a.id, &first), Err(ChannelError::Wrong));
        assert_eq!(it.post(&a.id, &a.post(1, START + 5, "Again")), Err(ChannelError::Wrong));
        assert_eq!(said(&it.posts(&a.id, 0, 0, 0).unwrap().0), ["Stays"]);
    }

    #[test]
    fn readers_numbers_take_only_so_much_memory() {
        let dir = TempDir::new();
        dir.set("on=1");
        let it = open(&dir);
        let (a, b) = (Author::new(), Author::new());
        for c in [&a, &b] {
            it.set(Writer::Any, &c.keys, &c.head(START, "Bakery")).unwrap();
        }
        it.look(&[(a.id, 0, 5), (a.id, 0, 5), (b.id, 0, 6)]).unwrap();
        assert_eq!(it.inner().marks, 2);
        it.inner().marks = MOST_MARKS;
        it.look(&[(a.id, 0, 7)]).unwrap();
        assert_eq!(it.inner().channels[&a.id].readers.now.len(), 1);
        it.inner().marks = 2;
        it.end(&a.id, &a.end(START + 1)).unwrap();
        assert_eq!(it.inner().marks, 1);
    }

    #[test]
    fn pages_go_on_from_where_a_reader_is() {
        let dir = TempDir::new();
        dir.set("on=1\nposts=1000");
        let it = open(&dir);
        let a = Author::new();
        it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")).unwrap();
        for n in 1..=45u8 {
            it.post(&a.id, &a.post(n, START + u64::from(n), &n.to_string())).unwrap();
        }
        let (last, more) = it.posts(&a.id, 0, 0, 0).unwrap();
        assert_eq!((said(&last)[0].as_str(), last.len(), more), ("26", 20, true));
        let (older, more) = it.posts(&a.id, 0, last[0].0, 0).unwrap();
        assert_eq!((said(&older)[0].as_str(), said(&older)[19].as_str(), more), ("6", "25", true));
        let (rest, more) = it.posts(&a.id, 0, older[0].0, 0).unwrap();
        assert_eq!((rest.len(), more), (5, false));
        let (after, more) = it.posts(&a.id, rest[4].0, 0, 0).unwrap();
        assert_eq!((said(&after)[0].as_str(), after.len(), more), ("6", 20, true));
    }

    #[test]
    fn readers_are_counted_once_a_day_and_reports_go_to_the_operator() {
        let dir = TempDir::new();
        dir.set("on=1");
        let it = open(&dir);
        let (a, b) = (Author::new(), Author::new());
        for c in [&a, &b] {
            it.set(Writer::Any, &c.keys, &c.head(START, "Bakery")).unwrap();
            it.post(&c.id, &c.post(1, START, "Hello")).unwrap();
        }
        for mark in [5, 6, 5, 0] {
            it.look(&[(a.id, 0, mark)]).unwrap();
        }
        it.posts(&a.id, 0, 0, 6).unwrap();
        assert_eq!(it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")), Ok(2));
        for _ in 0..REPORTS_DAY + 5 {
            it.report(&b.id, &[1; 16], 2, "not\nnice").unwrap();
        }
        drop(it);
        let list: Vec<Value> = listed(&dir.0).unwrap().iter().map(|l| serde_json::from_str(l).unwrap()).collect();
        assert_eq!((list[0]["id"].as_str().unwrap(), list[0]["reports"].as_u64()), (to_hex(&b.id).as_str(), Some(u64::from(REPORTS_DAY))));
        assert_eq!(list[0]["words"][0]["words"], "not nice");
        assert_eq!(list[1]["reports"], 0);
        assert!(posts_of(&dir.0, &b.id).unwrap()[0].contains("Hello"));
        // The operator's orders, taken by the running relay.
        let it = open(&dir);
        assert_eq!(it.totals(), (2, 1));
        order(&dir.0, &format!("{}.clear", to_hex(&b.id))).unwrap();
        it.reload();
        assert_eq!(it.totals(), (2, 0));
        order(&dir.0, &format!("{}.{}.drop", to_hex(&a.id), to_hex(&[1; 16]))).unwrap();
        order(&dir.0, &format!("{}.remove", to_hex(&b.id))).unwrap();
        it.reload();
        assert!(it.posts(&a.id, 0, 0, 0).unwrap().0.is_empty());
        assert_eq!(it.head(&b.id), Err(ChannelError::Removed));
        drop(it);
        // Off for good, also after a restart, until the operator lets it back.
        let it = open(&dir);
        assert_eq!(it.set(Writer::Any, &b.keys, &b.head(START + 1, "Bakery")), Err(ChannelError::Removed));
        order(&dir.0, &format!("{}.allow", to_hex(&b.id))).unwrap();
        it.reload();
        assert_eq!(it.set(Writer::Any, &b.keys, &b.head(START + 1, "Bakery")), Ok(0));
        assert_eq!(fs::read_dir(dir.0.join("orders")).unwrap().count(), 0);
    }

    static LATER: AtomicU64 = AtomicU64::new(START);
    fn later() -> u64 {
        LATER.load(Ordering::SeqCst)
    }

    // One test moves this clock.
    #[test]
    fn old_posts_and_unused_channels_go() {
        let dir = TempDir::new();
        dir.set("on=1");
        let it = Channels::open_clocked(&dir.0, later).unwrap();
        let (a, b) = (Author::new(), Author::new());
        for c in [&a, &b] {
            it.set(Writer::Any, &c.keys, &c.head(START, "Bakery")).unwrap();
            it.post(&c.id, &c.post(1, START, "Old")).unwrap();
        }
        it.look(&[(a.id, 0, 5)]).unwrap();
        it.end(&b.id, &b.end(START + 1)).unwrap();
        LATER.fetch_add(DAY_MS, Ordering::SeqCst);
        it.sweep();
        // How many read it yesterday, kept over a restart.
        drop(it);
        let it = Channels::open_clocked(&dir.0, later).unwrap();
        assert_eq!(it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")), Ok(1));
        LATER.fetch_add(95 * DAY_MS, Ordering::SeqCst);
        it.sweep();
        assert!(it.posts(&a.id, 0, 0, 0).unwrap().0.is_empty());
        // What said that the other ended went, and no head of it from then is taken.
        assert!(!dir.0.join(to_hex(&b.id)).exists());
        assert_eq!(it.set(Writer::Any, &b.keys, &b.head(START, "Bakery")), Err(ChannelError::Wrong));
        LATER.fetch_add(UNUSED, Ordering::SeqCst);
        it.sweep();
        assert_eq!((it.totals(), it.inner().used), ((0, 0), 0));
    }

    #[test]
    fn stopped_between_a_change_and_letting_go_of_the_post_before_the_later_stays() {
        let dir = TempDir::new();
        dir.set("on=1");
        let it = open(&dir);
        let a = Author::new();
        it.set(Writer::Any, &a.keys, &a.head(START, "Bakery")).unwrap();
        it.post(&a.id, &a.post(1, START, "Before")).unwrap();
        let file = fs::read_dir(it.folder(&a.id)).unwrap().flatten().find(|f| f.file_name().to_string_lossy().contains('-')).unwrap().path();
        let before = fs::read(&file).unwrap();
        it.post(&a.id, &a.post(1, START + 1, "After")).unwrap();
        fs::write(&file, before).unwrap();
        // And half a post, from a disk that failed.
        fs::write(it.folder(&a.id).join(format!("99-{}", to_hex(&[9; 16]))), b"half").unwrap();
        drop(it);
        let it = open(&dir);
        assert_eq!(said(&it.posts(&a.id, 0, 0, 0).unwrap().0), ["After"]);
        assert!(!file.exists());
    }

    #[test]
    fn settings_are_checked() {
        let it = Settings::read("# note\non=on\n channels = 9\n").unwrap();
        assert_eq!((it.on, it.channels, it.posts), (true, 9, 30));
        assert_eq!(Settings::read(&it.text()).unwrap(), it);
        for bad in ["on=2", "posts=0", "what=1", "channels", "mb=-1"] {
            assert!(Settings::read(bad).is_err(), "{bad}");
        }
    }
}
