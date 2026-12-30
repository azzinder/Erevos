// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! A call's sound copied where its frames are encrypted (call_frames.rs), while the call is recorded with
//! the other side's yes (app/lib/call-record.ts): the Opus packets of both directions as they are, before
//! ours is sealed and after theirs is opened, in memory until the app fetches them. Off otherwise, and then
//! a call's frames meet one atomic read and nothing else.
//!
//! What is fetched, numbers little-endian (app/lib/call-tape.ts reads it):
//!
//! ```text
//! now (4, ms since it began), then for each: side (1: 0 ours, 1 theirs) | when (4, ms) | length (2) | packet
//! ```

use std::sync::atomic::{AtomicI32, Ordering};
use std::sync::Mutex;
use std::time::Instant;

use zeroize::Zeroize;

/// No connection is taped. react-native-webrtc numbers its connections from 0.
pub const NONE: i32 = -1;
/// The most kept unfetched, some ten minutes of a call: an app that fetches no more has stopped recording.
const MOST: usize = 8 * 1024 * 1024;
/// Longer than any Opus packet of a call.
const MOST_PACKET: usize = 4000;

/// Which connection is taped, read by each frame without waiting.
static TAPED: AtomicI32 = AtomicI32::new(NONE);
static TAPE: Mutex<Option<Tape>> = Mutex::new(None);

struct Tape {
    connection: i32,
    began: Instant,
    held: Vec<u8>,
    full: bool,
}

impl Tape {
    fn now(&self) -> u32 {
        u32::try_from(self.began.elapsed().as_millis()).unwrap_or(u32::MAX)
    }

    fn fetch(&mut self) -> Vec<u8> {
        let mut out = Vec::with_capacity(4 + self.held.len());
        out.extend_from_slice(&self.now().to_le_bytes());
        out.extend_from_slice(&self.held);
        self.held.zeroize();
        out
    }
}

impl Drop for Tape {
    fn drop(&mut self) {
        self.held.zeroize();
    }
}

fn tape() -> std::sync::MutexGuard<'static, Option<Tape>> {
    TAPE.lock().unwrap_or_else(|broken| broken.into_inner())
}

/// Begins to tape `connection`, and no other.
pub fn start(connection: i32) -> bool {
    if connection < 0 {
        return false;
    }
    let mut tape = tape();
    *tape = Some(Tape { connection, began: Instant::now(), held: Vec::new(), full: false });
    TAPED.store(connection, Ordering::Release);
    true
}

/// A frame of sound of `connection`, `theirs` or ours.
pub fn heard(connection: i32, theirs: bool, packet: &[u8]) {
    if connection < 0 || TAPED.load(Ordering::Acquire) != connection || packet.is_empty() || packet.len() > MOST_PACKET {
        return;
    }
    let mut tape = tape();
    let Some(tape) = tape.as_mut().filter(|t| t.connection == connection) else { return };
    if tape.full || tape.held.len() + 7 + packet.len() > MOST {
        tape.full = true;
        return;
    }
    let when = tape.now();
    let more = 7 + packet.len();
    if tape.held.capacity() - tape.held.len() < more {
        // Grown here, so that what is left behind is wiped too.
        let mut grown = Vec::with_capacity((tape.held.capacity() * 2).max(64 * 1024));
        grown.extend_from_slice(&tape.held);
        tape.held.zeroize();
        tape.held = grown;
    }
    tape.held.push(u8::from(theirs));
    tape.held.extend_from_slice(&when.to_le_bytes());
    tape.held.extend_from_slice(&(packet.len() as u16).to_le_bytes());
    tape.held.extend_from_slice(packet);
}

/// What came since the last time; None when `connection` is not taped, or some was lost as nobody fetched.
pub fn take(connection: i32) -> Option<Vec<u8>> {
    tape().as_mut().filter(|t| t.connection == connection && !t.full).map(Tape::fetch)
}

/// Ends it, with what came last.
pub fn stop(connection: i32) -> Option<Vec<u8>> {
    let mut tape = tape();
    if tape.as_ref()?.connection != connection {
        return None;
    }
    TAPED.store(NONE, Ordering::Release);
    tape.take().map(|mut t| t.fetch())
}

#[cfg(test)]
pub mod tests {
    use super::*;

    /// One tape for the process: the tests that use it take turns.
    pub static TURN: Mutex<()> = Mutex::new(());

    type Frames = Vec<(u8, Vec<u8>)>;

    /// The frames in what was fetched, read as the app reads them.
    pub fn frames(got: &[u8]) -> Frames {
        let mut out = Vec::new();
        let mut at = 4;
        while at < got.len() {
            let len = u16::from_le_bytes([got[at + 5], got[at + 6]]) as usize;
            out.push((got[at], got[at + 7..at + 7 + len].to_vec()));
            at += 7 + len;
        }
        assert_eq!(at, got.len());
        out
    }

    #[test]
    fn only_the_taped_connection_and_only_while_it_is() {
        let _turn = TURN.lock().unwrap_or_else(|e| e.into_inner());
        heard(3, false, &[1, 2]);
        assert!(take(3).is_none());
        assert!(!start(-1));
        assert!(start(3));
        heard(3, false, &[1, 2]);
        heard(3, true, &[9]);
        heard(4, true, &[7]);
        heard(NONE, true, &[7]);
        heard(3, true, &[]);
        assert_eq!(frames(&take(3).unwrap()), vec![(0, vec![1, 2]), (1, vec![9])]);
        // Fetched once.
        assert_eq!(frames(&take(3).unwrap()), vec![]);
        assert!(take(4).is_none());
        heard(3, true, &[5]);
        assert!(stop(4).is_none());
        assert_eq!(frames(&stop(3).unwrap()), vec![(1, vec![5])]);
        assert!(stop(3).is_none());
        heard(3, true, &[5]);
        assert!(take(3).is_none());
    }

    #[test]
    fn begun_twice_holds_nothing_of_before() {
        let _turn = TURN.lock().unwrap_or_else(|e| e.into_inner());
        assert!(start(1));
        heard(1, false, &[1]);
        assert!(start(2));
        heard(1, false, &[1]);
        heard(2, false, &[2]);
        assert!(take(1).is_none());
        assert_eq!(frames(&stop(2).unwrap()), vec![(0, vec![2])]);
    }

    #[test]
    fn nobody_fetches() {
        let _turn = TURN.lock().unwrap_or_else(|e| e.into_inner());
        assert!(start(5));
        let packet = [7u8; MOST_PACKET];
        for _ in 0..(MOST / MOST_PACKET + 10) {
            heard(5, true, &packet);
        }
        // Said as lost, not with a hole; what there was comes as it ends.
        assert!(take(5).is_none());
        let rest = stop(5).unwrap();
        assert!(rest.len() <= MOST + 4 && rest.len() > MOST / 2);
        assert!(frames(&rest).iter().all(|(_, p)| p == &packet));
    }
}
