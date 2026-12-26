// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! What the app sends, kept until the far side has it. The stack ([`crate::tunnel`]) sends all it
//! holds at once and does not read which pieces the far side says it has (SACK, RFC 2018), so one
//! packet lost cost it a second or more, and a large file went slowly however fast the line (#271).
//!
//! This stands between the stack and WireGuard. Each piece of a connection's data waits here for
//! its turn, goes out when the line has room for it, and stays until it is acknowledged; a lost one
//! is sent again from here, and what the stack sends again itself is dropped. What holds no data
//! goes straight through, and nothing of what comes back is changed.
//!
//! - Lost: something sent later has arrived, and a little time has passed (RACK, RFC 8985). With a
//!   far side that has no SACK, three answers with the same number.
//! - Room: a window that doubles every round trip until the line fills (seen in a loss, or in round
//!   trips that grow), then grows a packet a round trip. After a loss it is what the line was
//!   measured to carry (Westwood), so a packet lost to a weak signal does not halve the speed.

use std::collections::{HashMap, VecDeque};
use std::time::{Duration, Instant};

const FIN: u8 = 1;
const SYN: u8 = 2;
const RST: u8 = 4;
const ACK: u8 = 16;

/// How much goes before anything is known of the line: ten packets (RFC 6928).
const FIRST_PIECES: usize = 10;
/// No answer at all for this long, at the least, before everything on its way counts as lost.
const SHORTEST_WAIT: Duration = Duration::from_millis(200);
const LONGEST_WAIT: Duration = Duration::from_secs(20);
/// The wait before any round trip has been measured.
const FIRST_WAIT: Duration = Duration::from_secs(1);
/// The most round trips a measured speed is believed for.
const SPEEDS: usize = 10;

/// `a` is before `b`, sequence numbers going round.
fn before(a: u32, b: u32) -> bool {
    (a.wrapping_sub(b) as i32) < 0
}

/// Where the parts of an IP packet that is TCP are.
struct Parts {
    /// The IP header's length.
    ip: usize,
    /// Where the data begins.
    data: usize,
    /// Where the packet ends.
    end: usize,
}

fn parts(packet: &[u8]) -> Option<Parts> {
    let (ip, end) = match packet.first()? >> 4 {
        4 => {
            // A fragment is not read: its ports may be elsewhere.
            if packet.get(9) != Some(&6) || u16::from_be_bytes([*packet.get(6)?, *packet.get(7)?]) & 0x3fff != 0 {
                return None;
            }
            (usize::from(packet[0] & 15) * 4, usize::from(u16::from_be_bytes([packet[2], packet[3]])))
        }
        6 => {
            if packet.get(6) != Some(&6) {
                return None;
            }
            (40, 40 + usize::from(u16::from_be_bytes([packet[4], packet[5]])))
        }
        _ => return None,
    };
    let data = ip + usize::from(packet.get(ip + 12)? >> 4) * 4;
    (ip >= 20 && data >= ip + 20 && data <= end && end <= packet.len()).then_some(Parts { ip, data, end })
}

fn u16_at(packet: &[u8], at: usize) -> u16 {
    u16::from_be_bytes([packet[at], packet[at + 1]])
}

fn u32_at(packet: &[u8], at: usize) -> u32 {
    u32::from_be_bytes([packet[at], packet[at + 1], packet[at + 2], packet[at + 3]])
}

/// The address and port a packet goes to, or comes from.
fn end_of(packet: &[u8], ip: usize, to: bool) -> Vec<u8> {
    let (from, long) = if packet[0] >> 4 == 6 { (8, 16) } else { (12, 4) };
    let (address, port) = if to { (from + long, ip + 2) } else { (from, ip) };
    [&packet[address..address + long], &packet[port..port + 2]].concat()
}

/// Writes TCP's checksum anew.
fn seal(packet: &mut [u8], ip: usize, end: usize) {
    packet[ip + 16..ip + 18].fill(0);
    let addresses = if ip == 40 && packet[0] >> 4 == 6 { 8..40 } else { 12..20 };
    let mut sum = 6 + (end - ip) as u64;
    for part in [&packet[addresses], &packet[ip..end]] {
        for two in part.chunks(2) {
            sum += u64::from(two[0]) << 8 | u64::from(*two.get(1).unwrap_or(&0));
        }
    }
    while sum >> 16 != 0 {
        sum = (sum & 0xffff) + (sum >> 16);
    }
    packet[ip + 16..ip + 18].copy_from_slice(&(!(sum as u16)).to_be_bytes());
}

/// `packet` without its first `cut` bytes of data.
fn tail(packet: &[u8], at: &Parts, cut: usize) -> Vec<u8> {
    let mut short = packet[..at.data].to_vec();
    short.extend_from_slice(&packet[at.data + cut..at.end]);
    let seq = u32_at(packet, at.ip + 4).wrapping_add(cut as u32);
    short[at.ip + 4..at.ip + 8].copy_from_slice(&seq.to_be_bytes());
    let long = short.len();
    if packet[0] >> 4 == 4 {
        short[2..4].copy_from_slice(&(long as u16).to_be_bytes());
        short[10..12].fill(0);
        let mut sum: u32 = short[..at.ip].chunks(2).map(|two| u32::from(u16_at(two, 0))).sum();
        while sum >> 16 != 0 {
            sum = (sum & 0xffff) + (sum >> 16);
        }
        short[10..12].copy_from_slice(&(!(sum as u16)).to_be_bytes());
    } else {
        short[4..6].copy_from_slice(&((long - 40) as u16).to_be_bytes());
    }
    short
}

/// A piece on its way.
struct Piece {
    seq: u32,
    /// What it takes of the sequence numbers: its data, and one for the end of the connection.
    len: u32,
    packet: Vec<u8>,
    sent: Instant,
    /// Sent more than once: its answer says nothing of the round trip.
    again: bool,
    /// The far side says it has it, though not all before it.
    there: bool,
    lost: bool,
}

struct Flow {
    /// The far side's address and port.
    far: Vec<u8>,
    /// On their way, in order.
    out: VecDeque<Piece>,
    /// Waiting for their turn.
    waiting: VecDeque<(u32, u32, Vec<u8>)>,
    /// The first number not acknowledged, and the first the stack has not given yet.
    una: u32,
    next: u32,
    /// The stack's latest word to the far side, written into each piece as it goes.
    acks: u32,
    window: [u8; 2],
    /// The largest piece so far.
    mss: usize,

    /// How much may be on its way, and up to where it doubles.
    room: usize,
    slow_until: usize,
    /// What is on its way and not known to have arrived or to be lost.
    going: usize,
    /// A loss is being made good until this number is acknowledged: it counts once.
    mending: Option<u32>,

    arrived: u64,
    /// When the newest piece known to have arrived was sent.
    newest: Option<Instant>,
    srtt: Option<Duration>,
    var: Duration,
    least: Duration,
    /// The round trip now being measured: from when, how much had arrived then, and the number that ends it.
    round: (Instant, u64, u32),
    /// The shortest answer of this round trip and of the one before: one that came late alone says nothing.
    trips: (Duration, Duration),
    /// Bytes a second, over each of the last round trips.
    speeds: VecDeque<f64>,
    same: u8,
    /// How many waits in a row ended with no answer.
    waits: u32,
    /// Since when nothing has moved, for that wait.
    still: Instant,
    has_sack: bool,
}

impl Flow {
    fn new(far: Vec<u8>, syn: u32, now: Instant) -> Flow {
        let next = syn.wrapping_add(1);
        Flow {
            far,
            out: VecDeque::new(),
            waiting: VecDeque::new(),
            una: next,
            next,
            acks: 0,
            window: [0; 2],
            mss: 1200,
            room: FIRST_PIECES * 1240,
            slow_until: usize::MAX,
            going: 0,
            mending: None,
            arrived: 0,
            newest: None,
            srtt: None,
            var: Duration::ZERO,
            least: Duration::MAX,
            round: (now, 0, next),
            trips: (Duration::MAX, Duration::MAX),
            speeds: VecDeque::new(),
            same: 0,
            waits: 0,
            still: now,
            has_sack: false,
        }
    }

    fn wait(&self) -> Duration {
        let once = self.srtt.map_or(FIRST_WAIT, |srtt| (srtt + self.var * 4).max(SHORTEST_WAIT));
        (once * (1 << self.waits.min(6))).min(LONGEST_WAIT)
    }

    /// How much later than one sent after it a piece may arrive and not be lost: a line may swap two.
    fn patience(&self) -> Duration {
        self.srtt.map_or(Duration::from_millis(20), |srtt| srtt.min(self.least) / 4).max(Duration::from_millis(2))
    }

    fn measured(&mut self, trip: Duration) {
        self.least = self.least.min(trip);
        match self.srtt {
            None => {
                self.srtt = Some(trip);
                self.var = trip / 2;
            }
            Some(srtt) => {
                self.var = (self.var * 3 + srtt.abs_diff(trip)) / 4;
                self.srtt = Some((srtt * 7 + trip) / 8);
            }
        }
    }

    /// What the line carries in its shortest round trip, as measured.
    fn carries(&self) -> usize {
        let best = self.speeds.iter().copied().fold(0.0, f64::max);
        if self.least == Duration::MAX { 0 } else { (best * self.least.as_secs_f64()) as usize }
    }

    /// How long a packet waits in the line's queue, by the last whole round trip.
    fn queue(&self) -> Option<Duration> {
        (self.trips.1 != Duration::MAX).then(|| self.trips.1.saturating_sub(self.least))
    }

    fn narrow(&mut self) {
        // Nothing measured yet: half of what was on its way, as TCP always did.
        let carried = if self.speeds.is_empty() { self.going / 2 } else { self.carries() };
        self.slow_until = carried.max(2 * self.mss);
        self.room = self.slow_until;
        self.mending = Some(self.next_out());
    }

    /// The first number that has not gone yet.
    fn next_out(&self) -> u32 {
        self.waiting.front().map_or(self.next, |first| first.0)
    }

    fn lose(&mut self, at: usize) {
        let piece = &mut self.out[at];
        if !piece.lost && !piece.there {
            piece.lost = true;
            self.going -= piece.len as usize;
        }
    }

    /// An answer: everything before `ack` arrived, and so did each of `there`.
    fn heard(&mut self, ack: u32, there: &[(u32, u32)], bare: bool, now: Instant) {
        if before(ack, self.una) || before(self.next, ack) {
            return;
        }
        let moved = ack != self.una;
        let mut news = 0usize;
        let mut trip = None;
        self.una = ack;
        while let Some(first) = self.out.front() {
            let ends = first.seq.wrapping_add(first.len);
            if before(ack, ends) {
                break;
            }
            let Some(piece) = self.out.pop_front() else { break };
            if !piece.there {
                news += piece.len as usize;
                if !piece.lost {
                    self.going -= piece.len as usize;
                }
                self.newest = self.newest.max(Some(piece.sent));
                if !piece.again {
                    trip = Some(now - piece.sent);
                }
            }
        }
        // Part of one arrived: only the rest goes again. The end of a connection rides on its last
        // piece, and some far sides pass over an end that comes with data they have.
        if let Some(first) = self.out.front_mut().filter(|first| before(first.seq, ack)) {
            let cut = ack.wrapping_sub(first.seq);
            if let Some(at) = parts(&first.packet) {
                first.packet = tail(&first.packet, &at, (cut as usize).min(at.end - at.data));
                first.seq = ack;
                first.len -= cut;
                news += cut as usize;
                if !first.lost && !first.there {
                    self.going -= cut as usize;
                }
            }
        }
        for (from, to) in there {
            // Ranges before what is acknowledged only tell of a piece that arrived twice.
            if before(*from, ack) {
                continue;
            }
            self.has_sack = true;
            for piece in self.out.iter_mut() {
                if before(*to, piece.seq.wrapping_add(piece.len)) {
                    break;
                }
                if piece.there || before(piece.seq, *from) {
                    continue;
                }
                piece.there = true;
                news += piece.len as usize;
                if !piece.lost {
                    self.going -= piece.len as usize;
                }
                piece.lost = false;
                self.newest = self.newest.max(Some(piece.sent));
                if !piece.again {
                    trip = Some(now - piece.sent);
                }
            }
        }
        if let Some(trip) = trip {
            self.measured(trip);
        }
        if news > 0 {
            self.arrived += news as u64;
            self.waits = 0;
            self.still = now;
        }
        if self.mending.is_some_and(|until| !before(ack, until)) {
            self.mending = None;
        }

        if let Some(trip) = trip {
            self.trips.0 = self.trips.0.min(trip);
        }
        // The speed of each round trip.
        if !before(ack, self.round.2) {
            let took = (now - self.round.0).as_secs_f64();
            let came = self.arrived - self.round.1;
            if took > 0.0 && came > 0 && self.srtt.is_some() {
                self.speeds.push_back(came as f64 / took);
                if self.speeds.len() > SPEEDS {
                    self.speeds.pop_front();
                }
            }
            self.round = (now, self.arrived, self.next_out());
            self.trips = (Duration::MAX, self.trips.0);
        }

        if news > 0 && self.mending.is_none() {
            // Only a window that was used grows.
            if self.room < self.slow_until {
                self.room = (self.room + news).min(2 * (self.going + news)).max(self.room);
                // The line's own queue is filling: past here more only waits in it.
                if self.queue().is_some_and(|queue| queue > (self.least / 2).max(Duration::from_millis(20))) {
                    self.slow_until = self.room;
                }
            } else if self.going + news + self.mss >= self.room {
                // While nothing waits in the line's queue there is room for more than one packet.
                let step = if self.queue().is_some_and(|queue| queue < self.least / 8 + Duration::from_millis(4)) { self.room / 8 } else { 0 };
                self.room += (step.max(self.mss) * news / self.room).max(1);
            }
        }

        if !self.has_sack && !self.out.is_empty() {
            if moved {
                self.same = 0;
                // The next one missing, once the first was made good.
                if self.mending.is_some() {
                    self.lose(0);
                }
            } else if bare {
                self.same = self.same.saturating_add(1);
                if self.same == 3 {
                    if self.mending.is_none() {
                        self.narrow();
                    }
                    self.lose(0);
                }
            }
        }
        self.look();
    }

    /// Which pieces are lost by now.
    fn look(&mut self) {
        if !self.has_sack {
            return;
        }
        let Some(newest) = self.newest else { return };
        let patience = self.patience();
        let mut any = false;
        for at in 0..self.out.len() {
            let piece = &self.out[at];
            if !piece.there && !piece.lost && piece.sent + patience < newest {
                any = true;
                self.lose(at);
            }
        }
        if any && self.mending.is_none() {
            self.narrow();
        }
    }

    /// What may go now.
    fn give(&mut self, now: Instant, out: &mut Vec<Vec<u8>>) {
        if !self.out.is_empty() && now >= self.still + self.wait() {
            // Silence: all of it counts as lost, and the line is felt for again from the start.
            // What the far side said it has it may let go of until it acknowledges it (RFC 2018), so
            // that is not counted on any longer either.
            for piece in self.out.iter_mut() {
                piece.there = false;
                piece.lost = true;
            }
            self.going = 0;
            if self.waits == 0 {
                self.narrow();
            }
            self.room = 2 * self.mss;
            self.mending = None;
            self.waits += 1;
            self.still = now;
        }
        for piece in self.out.iter_mut().filter(|piece| piece.lost) {
            if self.going > 0 && self.going + piece.len as usize > self.room {
                return;
            }
            piece.lost = false;
            piece.again = true;
            piece.sent = now;
            self.going += piece.len as usize;
            out.push(dressed(&piece.packet, self.acks, self.window));
        }
        while let Some((_, len, _)) = self.waiting.front() {
            if self.going > 0 && self.going + *len as usize > self.room {
                return;
            }
            let Some((seq, len, packet)) = self.waiting.pop_front() else { return };
            if self.out.is_empty() {
                self.still = now;
                self.round = (now, self.arrived, seq.wrapping_add(len));
            }
            self.going += len as usize;
            out.push(dressed(&packet, self.acks, self.window));
            self.out.push_back(Piece { seq, len, packet, sent: now, again: false, there: false, lost: false });
        }
    }
}

/// `packet` with the stack's latest word to the far side in it.
fn dressed(packet: &[u8], acks: u32, window: [u8; 2]) -> Vec<u8> {
    let mut packet = packet.to_vec();
    if let Some(at) = parts(&packet) {
        packet[at.ip + 8..at.ip + 12].copy_from_slice(&acks.to_be_bytes());
        packet[at.ip + 14..at.ip + 16].copy_from_slice(&window);
        seal(&mut packet, at.ip, at.end);
    }
    packet
}

/// The connections of one tunnel, by their port on this side: the tunnel uses one for each.
#[derive(Default)]
pub(crate) struct Sender {
    flows: HashMap<u16, Flow>,
}

impl Sender {
    /// A packet of the stack's, on its way out: given back when it goes at once, kept when its
    /// data waits here for its turn ([`Sender::give`]).
    pub fn take(&mut self, packet: Vec<u8>, now: Instant) -> Option<Vec<u8>> {
        let Some(at) = parts(&packet) else { return Some(packet) };
        let port = u16_at(&packet, at.ip);
        let flags = packet[at.ip + 13];
        let seq = u32_at(&packet, at.ip + 4);
        if flags & SYN != 0 {
            self.flows.insert(port, Flow::new(end_of(&packet, at.ip, true), seq, now));
            return Some(packet);
        }
        if flags & RST != 0 {
            self.flows.remove(&port);
            return Some(packet);
        }
        let Some(flow) = self.flows.get_mut(&port) else { return Some(packet) };
        flow.acks = u32_at(&packet, at.ip + 8);
        flow.window = [packet[at.ip + 14], packet[at.ip + 15]];
        let data = (at.end - at.data) as u32;
        let len = data + u32::from(flags & FIN != 0);
        if len == 0 {
            return Some(packet);
        }
        let ends = seq.wrapping_add(len);
        if !before(flow.next, ends) {
            // Sent before: kept here already, or, with nothing on its way, a question whether the far side is there.
            return (flow.out.is_empty() && flow.waiting.is_empty()).then_some(packet);
        }
        if before(flow.next, seq) {
            // Something before it never came this way; the stack sends it all again.
            return None;
        }
        let cut = flow.next.wrapping_sub(seq);
        let packet = if cut == 0 { packet } else { tail(&packet, &at, cut.min(data) as usize) };
        flow.mss = flow.mss.max(data as usize);
        flow.waiting.push_back((flow.next, len - cut, packet));
        flow.next = ends;
        None
    }

    /// A packet of the far side's, before the stack reads it.
    pub fn heard(&mut self, packet: &[u8], now: Instant) {
        let Some(at) = parts(packet) else { return };
        let port = u16_at(packet, at.ip + 2);
        let flags = packet[at.ip + 13];
        if flags & RST != 0 {
            // The stack says whether it believes it; what waits here goes with the connection.
            return;
        }
        // The stack passes over what comes from elsewhere to the same port, and so does this.
        let Some(flow) = self.flows.get_mut(&port).filter(|flow| flow.far == end_of(packet, at.ip, false)) else { return };
        if flags & ACK == 0 || flags & SYN != 0 {
            return;
        }
        let mut there = [(0, 0); 4];
        let mut many = 0;
        let mut options = &packet[at.ip + 20..at.data];
        while let Some((kind, rest)) = options.split_first() {
            match kind {
                0 => break,
                1 => options = rest,
                _ => {
                    let Some(long) = rest.first().map(|long| usize::from(*long)).filter(|long| *long >= 2 && *long <= options.len()) else { break };
                    if *kind == 5 {
                        for range in options[2..long].as_chunks::<8>().0.iter().take(4) {
                            there[many] = (u32_at(range, 0), u32_at(range, 4));
                            many += 1;
                        }
                    }
                    options = &options[long..];
                }
            }
            if many == there.len() {
                break;
            }
        }
        let bare = at.data == at.end && flags & FIN == 0;
        flow.heard(u32_at(packet, at.ip + 8), &there[..many], bare, now);
    }

    /// What may go now, of the connections `open` lets through.
    pub fn give(&mut self, now: Instant, open: impl Fn(&[u8]) -> bool, out: &mut Vec<Vec<u8>>) {
        for flow in self.flows.values_mut() {
            let first = flow.out.front().map(|piece| &piece.packet).or_else(|| flow.waiting.front().map(|(_, _, packet)| packet));
            match first {
                Some(packet) if open(packet) => flow.give(now, out),
                // Shut for now: the wait begins when it opens.
                Some(_) => flow.still = now,
                None => {}
            }
        }
    }

    /// How long until something here is due though nothing comes.
    pub fn due(&self, now: Instant) -> Option<Duration> {
        self.flows.values().filter(|flow| !flow.out.is_empty()).map(|flow| (flow.still + flow.wait()).saturating_duration_since(now)).min()
    }

    /// Forgets every connection whose port `open` does not know.
    pub fn keep(&mut self, open: impl Fn(u16) -> bool) {
        self.flows.retain(|port, _| open(*port));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const PIECE: usize = 1240;

    fn packet(v6: bool, seq: u32, ack: u32, flags: u8, options: &[u8], data: &[u8], back: bool) -> Vec<u8> {
        let ip = if v6 { 40 } else { 20 };
        let long = ip + 20 + options.len() + data.len();
        let mut p = vec![0u8; long];
        if v6 {
            p[0] = 0x60;
            p[4..6].copy_from_slice(&((long - 40) as u16).to_be_bytes());
            p[6] = 6;
            p[8] = 0xfd;
            p[24] = 0xfd;
            p[if back { 23 } else { 39 }] = 1;
        } else {
            p[0] = 0x45;
            p[2..4].copy_from_slice(&(long as u16).to_be_bytes());
            p[9] = 6;
            p[12..20].copy_from_slice(&if back { [10, 9, 0, 1, 10, 9, 0, 2] } else { [10, 9, 0, 2, 10, 9, 0, 1] });
        }
        let (from, to) = if back { (80u16, 50000u16) } else { (50000, 80) };
        p[ip..ip + 2].copy_from_slice(&from.to_be_bytes());
        p[ip + 2..ip + 4].copy_from_slice(&to.to_be_bytes());
        p[ip + 4..ip + 8].copy_from_slice(&seq.to_be_bytes());
        p[ip + 8..ip + 12].copy_from_slice(&ack.to_be_bytes());
        p[ip + 12] = (((20 + options.len()) / 4) as u8) << 4;
        p[ip + 13] = flags;
        p[ip + 20..ip + 20 + options.len()].copy_from_slice(options);
        p[ip + 20 + options.len()..].copy_from_slice(data);
        seal(&mut p, ip, long);
        p
    }

    /// Whether TCP's checksum holds, summed apart from [`seal`].
    fn sound(p: &[u8]) -> bool {
        let at = parts(p).unwrap();
        let mut again = p.to_vec();
        seal(&mut again, at.ip, at.end);
        again == p
    }

    struct Line {
        sack: bool,
        v6: bool,
        /// Bytes a second, and the round trip.
        speed: f64,
        trip: Duration,
        /// How long a packet may wait for its turn before the line drops it.
        queue: Duration,
        first: u32,
    }

    impl Default for Line {
        fn default() -> Line {
            Line { sack: true, v6: false, speed: 5e6, trip: Duration::from_millis(50), queue: Duration::from_millis(100), first: 1000 }
        }
    }

    /// Sends `size` bytes over a line on a clock of its own. `fate` says of the n-th packet, and the
    /// moment, how often it arrives and how much later. Answers how long it took and how many went.
    fn send(line: &Line, size: usize, mut fate: impl FnMut(usize, Duration) -> (usize, Duration)) -> (Duration, usize) {
        let file: Vec<u8> = (0..size).map(|i| (i % 251) as u8).collect();
        let began = Instant::now();
        let mut now = began;
        let mut sender = Sender::default();
        assert!(sender.take(packet(line.v6, line.first.wrapping_sub(1), 0, SYN, &[], &[], false), now).is_some());
        for (i, piece) in file.chunks(PIECE).enumerate() {
            let seq = line.first.wrapping_add((i * PIECE) as u32);
            assert!(sender.take(packet(line.v6, seq, 7, ACK, &[], piece, false), now).is_none(), "data waits its turn");
        }
        let mut there = vec![false; size];
        let mut got = 0usize;
        let mut free = began;
        let (mut count, mut on_way, mut answers) = (0usize, Vec::<(Instant, Vec<u8>)>::new(), VecDeque::<(Instant, Vec<u8>)>::new());
        while sender.flows[&50000].una != line.first.wrapping_add(size as u32) {
            assert!(now < began + Duration::from_secs(120), "stuck with {got} of {size}");
            let mut out = Vec::new();
            sender.give(now, |_| true, &mut out);
            for one in out {
                assert!(sound(&one));
                count += 1;
                let (times, later) = fate(count, now - began);
                if free.saturating_duration_since(now) > line.queue {
                    continue;
                }
                free = free.max(now) + Duration::from_secs_f64(one.len() as f64 / line.speed);
                for _ in 0..times {
                    on_way.push((free + line.trip / 2 + later, one.clone()));
                }
            }
            on_way.sort_by_key(|one| one.0);
            while on_way.first().is_some_and(|one| one.0 <= now) {
                let (_, one) = on_way.remove(0);
                let at = parts(&one).unwrap();
                let from = u32_at(&one, at.ip + 4).wrapping_sub(line.first) as usize;
                assert!(one[at.data..at.end] == file[from..from + at.end - at.data], "not the same bytes");
                there[from..from + at.end - at.data].fill(true);
                while got < size && there[got] {
                    got += 1;
                }
                let mut options = Vec::new();
                if line.sack && from > got {
                    // The one that just came, and the last of all: what a far side tells first.
                    let mut a = from;
                    while there[a - 1] {
                        a -= 1;
                    }
                    let mut b = from;
                    while b < size && there[b] {
                        b += 1;
                    }
                    options = vec![1, 1, 5, 10];
                    for edge in [a, b] {
                        options.extend_from_slice(&line.first.wrapping_add(edge as u32).to_be_bytes());
                    }
                }
                answers.push_back((now + line.trip / 2, packet(line.v6, 7, line.first.wrapping_add(got as u32), ACK, &options, &[], true)));
            }
            while answers.front().is_some_and(|one| one.0 <= now) {
                sender.heard(&answers.pop_front().unwrap().1, now);
            }
            now += Duration::from_millis(1);
        }
        assert_eq!(got, size);
        let flow = &sender.flows[&50000];
        assert!(flow.out.is_empty() && flow.waiting.is_empty() && flow.going == 0);
        (now - began, count)
    }

    const ON_TIME: (usize, Duration) = (1, Duration::ZERO);
    const LOST: (usize, Duration) = (0, Duration::ZERO);

    #[test]
    fn a_file_fills_the_line_and_little_goes_twice() {
        // 8 MB at 5 MB a second.
        let (took, count) = send(&Line::default(), 8_000_000, |_, _| ON_TIME);
        assert!(took < Duration::from_millis(2300), "{took:?}");
        assert!(count < 8_000_000 / PIECE * 11 / 10, "{count}");
        // A phone's slow line, 60 KB of queue: what a larger window drowned.
        let (took, count) = send(&Line { speed: 600e3, ..Line::default() }, 2_000_000, |_, _| ON_TIME);
        assert!(took < Duration::from_millis(4200), "{took:?}");
        assert!(count < 2_000_000 / PIECE * 12 / 10, "{count}");
    }

    #[test]
    fn answers_late_now_and_then_do_not_hold_the_file_back() {
        // Every 2000 packets the far side stops for 30 ms, as a machine that was doing something else.
        let mut until = Duration::ZERO;
        let (took, _) = send(&Line { speed: 10e6, ..Line::default() }, 16_000_000, |n, at| {
            if n % 2000 == 20 {
                until = at + Duration::from_millis(30);
            }
            (1, until.saturating_sub(at))
        });
        assert!(took < Duration::from_secs(4), "{took:?}");
    }

    #[test]
    fn a_lost_packet_costs_little() {
        for (sack, v6, first, most) in [(true, false, 1000, 3500), (true, true, u32::MAX - 300_000, 3500), (false, false, 1000, 20_000)] {
            let line = Line { sack, v6, first, ..Line::default() };
            let (took, _) = send(&line, 8_000_000, |n, _| if n % 400 == 0 { LOST } else { ON_TIME });
            assert!(took < Duration::from_millis(most), "{took:?} with SACK {sack}");
        }
    }

    #[test]
    fn what_the_far_side_had_and_let_go_of_goes_again() {
        let mut now = Instant::now();
        let mut sender = Sender::default();
        sender.take(packet(false, 99, 0, SYN, &[], &[], false), now);
        sender.take(packet(false, 100, 5, ACK, &[], b"one", false), now);
        sender.take(packet(false, 103, 5, ACK, &[], b"two", false), now);
        let mut out = Vec::new();
        sender.give(now, |_| true, &mut out);
        let has = [1, 1, 5, 10, 0, 0, 0, 103, 0, 0, 0, 106];
        sender.heard(&packet(false, 5, 100, ACK, &has, &[], true), now);
        sender.heard(&packet(false, 5, 103, ACK, &[], &[], true), now);
        out.clear();
        now += Duration::from_secs(5);
        sender.give(now, |_| true, &mut out);
        assert_eq!(out.len(), 1, "it is asked for and never goes");
        assert_eq!(&out[0][40..], b"two");
        assert_eq!(sender.flows[&50000].going, 3);
        sender.heard(&packet(false, 5, 106, ACK, &[], &[], true), now);
        assert!(sender.due(now).is_none() && sender.flows[&50000].going == 0);
    }

    #[test]
    fn an_answer_from_elsewhere_takes_nothing_away() {
        for v6 in [false, true] {
            let now = Instant::now();
            let mut sender = Sender::default();
            sender.take(packet(v6, 99, 0, SYN, &[], &[], false), now);
            sender.take(packet(v6, 100, 5, ACK, &[], b"one", false), now);
            let mut out = Vec::new();
            sender.give(now, |_| true, &mut out);
            let answer = packet(v6, 5, 103, ACK, &[], &[], true);
            let ip = parts(&answer).unwrap().ip;
            // Another address, then another port of the same.
            for at in [if v6 { 23 } else { 15 }, ip + 1] {
                let mut other = answer.clone();
                other[at] ^= 1;
                sender.heard(&other, now);
                assert_eq!(sender.flows[&50000].una, 100);
            }
            sender.heard(&answer, now);
            assert_eq!(sender.flows[&50000].una, 103);
        }
    }

    #[test]
    fn one_lost_twice_and_the_last_ones_lost_still_arrive() {
        // The first of them goes again and is lost again; then the end of the file, with nothing after it to tell.
        let pieces = 400_000 / PIECE + 1;
        let (took, _) = send(&Line::default(), 400_000, |n, _| if n == 20 || (30..60).contains(&n) || (pieces..pieces + 6).contains(&n) { LOST } else { ON_TIME });
        assert!(took < Duration::from_secs(3), "{took:?}");
        let (took, _) = send(&Line::default(), PIECE, |n, _| if n < 3 { LOST } else { ON_TIME });
        assert!(took < Duration::from_secs(4), "{took:?}");
    }

    #[test]
    fn silence_in_the_middle_and_the_line_back() {
        let (took, _) = send(&Line::default(), 4_000_000, |_, at| if (300..3300).contains(&at.as_millis()) { LOST } else { ON_TIME });
        assert!(took < Duration::from_secs(8), "{took:?}");
    }

    #[test]
    fn what_comes_twice_or_out_of_turn_is_not_a_loss() {
        let (took, count) = send(&Line::default(), 4_000_000, |n, _| if n % 7 == 0 { (2, Duration::ZERO) } else { (1, Duration::from_millis(n as u64 % 3 * 3)) });
        assert!(took < Duration::from_millis(1700), "{took:?}");
        assert!(count < 4_000_000 / PIECE * 11 / 10, "{count}");
    }

    #[test]
    fn the_end_goes_alone_once_what_rides_with_it_is_there() {
        let mut now = Instant::now();
        let mut sender = Sender::default();
        sender.take(packet(false, 99, 0, SYN, &[], &[], false), now);
        sender.take(packet(false, 100, 5, ACK | FIN, &[], b"last", false), now);
        let mut out = Vec::new();
        sender.give(now, |_| true, &mut out);
        sender.heard(&packet(false, 5, 104, ACK, &[], &[], true), now);
        assert_eq!(sender.flows[&50000].going, 1);
        now += Duration::from_secs(5);
        sender.give(now, |_| true, &mut out);
        assert_eq!((out.len(), out[1].len(), u32_at(&out[1], 24), out[1][33] & FIN), (2, 40, 104, FIN));
        sender.heard(&packet(false, 5, 105, ACK, &[], &[], true), now);
        assert!(sender.due(now).is_none() && sender.flows[&50000].going == 0);
    }

    #[test]
    fn what_the_stack_sends_again_goes_once_and_the_rest_at_once() {
        let now = Instant::now();
        let mut sender = Sender::default();
        let data = |seq, bytes: &[u8]| packet(false, seq, 5, ACK, &[], bytes, false);
        // Not a connection seen from its start, and not TCP: as they are.
        assert!(sender.take(data(1, b"x"), now).is_some());
        assert!(sender.take(vec![0x45; 28], now).is_some());
        assert!(sender.take(vec![], now).is_some());
        sender.take(packet(false, 99, 0, SYN, &[], &[], false), now);
        assert!(sender.take(packet(false, 100, 5, ACK, &[], &[], false), now).is_some(), "an answer alone");
        assert!(sender.take(data(99, b"\0"), now).is_some(), "is the far side there");
        assert!(sender.take(data(100, b"one"), now).is_none());
        assert!(sender.take(data(100, b"one"), now).is_none());
        // Again, with more after it: only the new goes.
        assert!(sender.take(data(100, b"onetwo"), now).is_none());
        assert!(sender.take(data(200, b"a gap"), now).is_none());
        let mut out = Vec::new();
        sender.give(now, |_| false, &mut out);
        assert!(out.is_empty(), "shut");
        sender.give(now, |_| true, &mut out);
        let said: Vec<&[u8]> = out.iter().map(|one| &one[40..]).collect();
        assert_eq!(said, [&b"one"[..], b"two"]);
        assert!(out.iter().all(|one| sound(one)));
        assert_eq!(u32_at(&out[1], 24), 103);
        assert_eq!(usize::from(u16_at(&out[1], 2)), out[1].len());
        // An answer for what never went is not believed.
        sender.heard(&packet(false, 5, 5000, ACK, &[], &[], true), now);
        assert_eq!(sender.flows[&50000].una, 100);
        // Options cut short do no harm.
        sender.heard(&packet(false, 5, 103, ACK, &[5, 40, 0, 0], &[], true), now);
        assert_eq!(sender.flows[&50000].una, 103);
        sender.keep(|_| false);
        assert!(sender.flows.is_empty());
    }
}
