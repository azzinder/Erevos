// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! A call's sound and picture encrypted a second time, frame by frame, with a key the two phones
//! agreed in the chat's post-quantum encryption (app/lib/call-frames.ts, docs/protocol.md §10). WebRTC's
//! own encryption (DTLS-SRTP) agrees its key with X25519 alone, which a quantum computer could one
//! day break on a recording of the call; this second one needs the chat's key as well.
//!
//! One frame, as it goes (the same in app/lib/call-frames.ts and app/public/call-frames-worker.js):
//!
//! ```text
//! head (n bytes, as it was) | the rest, AES-256-GCM | tag (16) | nonce (12) | n (1)
//! ```
//!
//! The head stays as it was, and is authenticated: WebRTC reads a VP8 picture's first bytes as it
//! comes (a key frame's size, 10 bytes; 3 of any other), and Opus's first (1). The nonce is random
//! for each frame; each direction has a key of its own.
//!
//! On Android, WebRTC (Google's, built by Jitsi, react-native-webrtc 155) takes a frame encryptor
//! only as a C++ object (webrtc::FrameEncryptorInterface, api/crypto/frame_encryptor_interface.h,
//! and its decryptor), which `native` below makes by hand, with its table of virtual functions laid
//! out as that WebRTC reads it: on 64-bit x86 as the Itanium C++ ABI has it, a pointer for each
//! function; on 64-bit ARM, where Chromium's build turns on clang's relative tables, 32 bits for each,
//! how far the function is from the table. A new WebRTC is looked at again before it is taken
//! (`native::RELATIVE`): the wrong table ends the app as a call connects (#264).

use aes_gcm::aead::{AeadInPlace, KeyInit};
use aes_gcm::{Aes256Gcm, Nonce, Tag};

/// What a frame grows by: tag, nonce and the head's length.
pub const OVERHEAD: usize = 16 + 12 + 1;
/// The longest head left as it was.
pub const MOST_HEAD: usize = 10;

/// Sound or picture, as WebRTC says it (webrtc::MediaType: AUDIO 0, VIDEO 1).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Media {
    Audio,
    Video,
}

/// How much of a frame's start stays as it was: Opus's first byte; a VP8 key frame's 10 (its size
/// is read from them), any other picture's 3.
pub fn head_of(media: Media, frame: &[u8]) -> usize {
    let n = match media {
        Media::Audio => 1,
        Media::Video if frame.first().is_some_and(|b| b & 1 == 0) => 10,
        Media::Video => 3,
    };
    n.min(frame.len())
}

/// The cipher of one direction's key, or None when the key is not 32 bytes.
pub fn cipher(key: &[u8]) -> Option<Aes256Gcm> {
    Aes256Gcm::new_from_slice(key).ok()
}

/// Seals `frame` into `out` (at least frame.len() + OVERHEAD long) with `nonce`; how much was written.
pub fn seal_with(cipher: &Aes256Gcm, media: Media, frame: &[u8], nonce: &[u8; 12], out: &mut [u8]) -> Option<usize> {
    let total = frame.len() + OVERHEAD;
    if out.len() < total {
        return None;
    }
    let n = head_of(media, frame);
    out[..frame.len()].copy_from_slice(frame);
    let (head, rest) = out[..frame.len()].split_at_mut(n);
    let tag = cipher.encrypt_in_place_detached(Nonce::from_slice(nonce), head, rest).ok()?;
    let at = frame.len();
    out[at..at + 16].copy_from_slice(&tag);
    out[at + 16..at + 28].copy_from_slice(nonce);
    out[at + 28] = n as u8;
    Some(total)
}

/// Seals `frame` into `out` with a nonce of its own.
pub fn seal(cipher: &Aes256Gcm, media: Media, frame: &[u8], out: &mut [u8]) -> Option<usize> {
    let mut nonce = [0u8; 12];
    getrandom02::getrandom(&mut nonce).ok()?;
    seal_with(cipher, media, frame, &nonce, out)
}

/// Opens a sealed frame into `out` (at least sealed.len() long); how much was written, or None
/// when it is not one sealed with this key, as one cut short or changed on the way.
pub fn open(cipher: &Aes256Gcm, sealed: &[u8], out: &mut [u8]) -> Option<usize> {
    let (body, tail) = tail_of(sealed.len(), out.len(), sealed.get(sealed.len().checked_sub(OVERHEAD)?..)?)?;
    out[..body].copy_from_slice(&sealed[..body]);
    open_body(cipher, out, body, &tail)
}

/// The body's length and the last OVERHEAD bytes (tag, nonce, n) of a sealed frame `len` long,
/// or None when it cannot be one, or `room` cannot hold its body.
fn tail_of(len: usize, room: usize, tail: &[u8]) -> Option<(usize, [u8; OVERHEAD])> {
    if len < OVERHEAD || tail.len() != OVERHEAD {
        return None;
    }
    let body = len - OVERHEAD;
    let n = tail[OVERHEAD - 1] as usize;
    if n > MOST_HEAD || n > body || room < body {
        return None;
    }
    let mut kept = [0u8; OVERHEAD];
    kept.copy_from_slice(tail);
    Some((body, kept))
}

/// Opens the sealed body already in out[..body], with the tail tail_of kept.
fn open_body(cipher: &Aes256Gcm, out: &mut [u8], body: usize, tail: &[u8; OVERHEAD]) -> Option<usize> {
    let n = tail[OVERHEAD - 1] as usize;
    let tag = Tag::clone_from_slice(&tail[..16]);
    let nonce = Nonce::clone_from_slice(&tail[16..28]);
    let (head, rest) = out[..body].split_at_mut(n);
    match cipher.decrypt_in_place_detached(&nonce, head, rest, &tag) {
        Ok(()) => Some(body),
        Err(_) => {
            out[..body].fill(0);
            None
        }
    }
}

#[cfg(all(feature = "android", target_pointer_width = "64"))]
pub mod native {
    //! The C++ objects WebRTC takes. Each is counted by WebRTC's own references (AddRef and Release,
    //! webrtc::RefCountInterface): it is made with one, which Java hands over with the call that
    //! sets it on a sender or a receiver (that call takes one of its own), and lets go of once set
    //! (`release`). The last Release frees it.

    use super::*;
    use std::ffi::c_void;
    use std::sync::atomic::{AtomicI32, AtomicUsize, Ordering};

    /// std::span<const uint8_t> and std::span<uint8_t> as libc++ lays them out: a pointer and a length,
    /// passed by value as two words.
    #[repr(C)]
    #[derive(Clone, Copy)]
    pub struct Span {
        data: *const u8,
        len: usize,
    }

    #[repr(C)]
    #[derive(Clone, Copy)]
    pub struct SpanMut {
        data: *mut u8,
        len: usize,
    }

    /// webrtc::FrameDecryptorInterface::Result: its status (kOk 0, kRecoverable 1, kFailedToDecrypt 2)
    /// and how much was written, returned in two registers.
    #[repr(C)]
    pub struct Opened {
        status: i32,
        written: usize,
    }

    const OK: i32 = 0;
    const FAILED_TO_DECRYPT: i32 = 2;
    // webrtc::RefCountReleaseStatus.
    const DROPPED_LAST_REF: i32 = 0;
    const OTHER_REFS_REMAINED: i32 = 1;

    // The Itanium ABI's table: the offset to the object's top and its type's information, then the
    // virtual functions in the order the class declares them: RefCountInterface's AddRef and
    // Release, the destructor twice (complete, deleting), then Encrypt and GetMaxCiphertextByteSize
    // (Decrypt and GetMaxPlaintextByteSize). The object's first word points at the first function.
    #[repr(C)]
    struct Table {
        offset_to_top: isize,
        type_info: *const c_void,
        add_ref: unsafe extern "C" fn(*mut Crypt),
        release: unsafe extern "C" fn(*mut Crypt) -> i32,
        destroy: unsafe extern "C" fn(*mut Crypt),
        destroy_deleting: unsafe extern "C" fn(*mut Crypt),
        work: *const c_void,
        most: unsafe extern "C" fn(*mut Crypt, i32, usize) -> usize,
    }

    // Only read; the pointers in it are functions and null.
    unsafe impl Sync for Table {}

    /// Whether this phone's WebRTC reads relative tables. Read in the libjingle_peerconnection_so.so of
    /// org.jitsi:webrtc 155.0.1: before it calls a virtual function, arm64-v8a does
    /// `ldrsw x9, [x8]; add x8, x8, x9`, x86_64 `call *(%rax)`. app/checks/call-frames.check.ts holds
    /// the version this was read in.
    pub const RELATIVE: bool = cfg!(target_arch = "aarch64");

    /// The same table as clang's relative C++ ABI has it (-fexperimental-relative-c++-abi-vtables): the
    /// same eight places, 32 bits each, a function's being its address less that of the first
    /// function's place, where the object's first word points. It stays in this library beside the
    /// functions, so that 32 bits reach them.
    #[repr(C, align(8))]
    struct Relative([AtomicI32; 8]);

    static SEALS_RELATIVE: Relative = Relative([const { AtomicI32::new(0) }; 8]);
    static OPENS_RELATIVE: Relative = Relative([const { AtomicI32::new(0) }; 8]);

    impl Relative {
        /// Where an object's first word points, with the functions of `table` written in; None when
        /// one is out of reach. Written each time, always the same.
        fn of(&'static self, table: &Table) -> Option<*const c_void> {
            let start = &self.0[2] as *const AtomicI32;
            let functions = [
                table.add_ref as usize,
                table.release as usize,
                table.destroy as usize,
                table.destroy_deleting as usize,
                table.work as usize,
                table.most as usize,
            ];
            for (place, function) in self.0[2..].iter().zip(functions) {
                let far = i32::try_from(function.wrapping_sub(start as usize) as isize).ok()?;
                place.store(far, Ordering::Release);
            }
            Some(start as *const c_void)
        }
    }

    #[repr(C)]
    pub struct Crypt {
        table: *const c_void,
        refs: AtomicUsize,
        cipher: Aes256Gcm,
        /// The number of the connection it is of, for its recording (call_tape.rs).
        connection: i32,
    }

    fn media(kind: i32) -> Media {
        if kind == 1 {
            Media::Video
        } else {
            Media::Audio
        }
    }

    unsafe extern "C" fn add_ref(this: *mut Crypt) {
        (*this).refs.fetch_add(1, Ordering::Relaxed);
    }

    unsafe extern "C" fn release(this: *mut Crypt) -> i32 {
        if (*this).refs.fetch_sub(1, Ordering::AcqRel) == 1 {
            drop(Box::from_raw(this));
            DROPPED_LAST_REF
        } else {
            OTHER_REFS_REMAINED
        }
    }

    // Protected in C++, so only Release destroys it: never called from outside.
    unsafe extern "C" fn destroy(_this: *mut Crypt) {}

    unsafe extern "C" fn encrypt(
        this: *mut Crypt,
        kind: i32,
        _ssrc: u32,
        _additional: Span,
        frame: Span,
        out: SpanMut,
        written: *mut usize,
    ) -> i32 {
        let result = std::panic::catch_unwind(|| {
            if frame.data.is_null() || out.data.is_null() || written.is_null() {
                return None;
            }
            let frame = std::slice::from_raw_parts(frame.data, frame.len);
            let out = std::slice::from_raw_parts_mut(out.data, out.len);
            let media = media(kind);
            if media == Media::Audio {
                crate::call_tape::heard((*this).connection, false, frame);
            }
            seal(&(*this).cipher, media, frame, out)
        });
        match result {
            Ok(Some(n)) => {
                *written = n;
                0
            }
            _ => 1,
        }
    }

    unsafe extern "C" fn most_sealed(_this: *mut Crypt, _kind: i32, size: usize) -> usize {
        size + OVERHEAD
    }

    unsafe extern "C" fn decrypt(this: *mut Crypt, kind: i32, _csrcs: *const c_void, _additional: Span, sealed: Span, out: SpanMut) -> Opened {
        let result = std::panic::catch_unwind(|| {
            if sealed.data.is_null() || out.data.is_null() {
                return None;
            }
            // WebRTC opens video in place: `sealed` and `out` may be the same bytes
            // (video/buffered_frame_decryptor.cc), so never hold both as slices at once.
            if sealed.len < OVERHEAD {
                return None;
            }
            let (body, tail) = {
                let tail = std::slice::from_raw_parts(sealed.data.add(sealed.len - OVERHEAD), OVERHEAD);
                tail_of(sealed.len, out.len, tail)?
            };
            std::ptr::copy(sealed.data, out.data, body);
            let out = std::slice::from_raw_parts_mut(out.data, out.len);
            let n = open_body(&(*this).cipher, out, body, &tail)?;
            if media(kind) == Media::Audio {
                crate::call_tape::heard((*this).connection, true, &out[..n]);
            }
            Some(n)
        });
        match result {
            Ok(Some(n)) => Opened { status: OK, written: n },
            _ => Opened { status: FAILED_TO_DECRYPT, written: 0 },
        }
    }

    unsafe extern "C" fn most_opened(_this: *mut Crypt, _kind: i32, size: usize) -> usize {
        size
    }

    static SEALS: Table = Table {
        offset_to_top: 0,
        type_info: std::ptr::null(),
        add_ref,
        release,
        destroy,
        destroy_deleting: destroy,
        work: encrypt as *const c_void,
        most: most_sealed,
    };

    static OPENS: Table = Table {
        offset_to_top: 0,
        type_info: std::ptr::null(),
        add_ref,
        release,
        destroy,
        destroy_deleting: destroy,
        work: decrypt as *const c_void,
        most: most_opened,
    };

    /// A new encryptor (`seals`) or decryptor with `key` for the connection of that number, as WebRTC's C++
    /// takes it, with one reference; 0 when the key is not 32 bytes.
    pub fn make(key: &[u8], seals: bool, connection: i32) -> i64 {
        make_with(key, seals, connection, RELATIVE)
    }

    fn make_with(key: &[u8], seals: bool, connection: i32, relative: bool) -> i64 {
        let Some(cipher) = cipher(key) else { return 0 };
        let (table, short) = if seals { (&SEALS, &SEALS_RELATIVE) } else { (&OPENS, &OPENS_RELATIVE) };
        let first = if relative { short.of(table) } else { Some(&table.add_ref as *const _ as *const c_void) };
        let Some(first) = first else { return 0 };
        let crypt = Box::new(Crypt { table: first, refs: AtomicUsize::new(1), cipher, connection });
        Box::into_raw(crypt) as i64
    }

    /// Lets go of one reference to what `make` made.
    ///
    /// # Safety
    /// `crypt` is one `make` returned, with a reference still held by the caller.
    pub unsafe fn let_go(crypt: i64) {
        if crypt != 0 {
            release(crypt as *mut Crypt);
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        type Encrypt = unsafe extern "C" fn(*mut Crypt, i32, u32, Span, Span, SpanMut, *mut usize) -> i32;
        type Decrypt = unsafe extern "C" fn(*mut Crypt, i32, *const c_void, Span, Span, SpanMut) -> Opened;

        // Called as WebRTC calls them: through the object's first word.
        unsafe fn slot(crypt: i64, at: usize, relative: bool) -> *const c_void {
            if relative {
                let table = *(crypt as *const *const i32);
                return (table as *const u8).offset(*table.add(at) as isize) as *const c_void;
            }
            let table = *(crypt as *const *const *const c_void);
            *table.add(at)
        }

        // As the WebRTC of 64-bit x86 reads the table.
        #[test]
        fn through_the_table() {
            through(false);
        }

        // As the WebRTC of 64-bit ARM phones does (#264).
        #[test]
        fn through_the_relative_table() {
            through(true);
        }

        // What WebRTC's own code for setFrameEncryptor does on a phone, instruction by instruction
        // (org.jitsi:webrtc 155.0.1, arm64-v8a, Java_J_N_Mv2l6tww): AddRef, the sender's own function,
        // Release. The object is what the app makes there, not one of a layout the test chose.
        #[cfg(target_arch = "aarch64")]
        #[test]
        fn as_an_arm_phone_calls_it() {
            let s = make(&[7u8; 32], true, -1);
            unsafe {
                let refs = || (*(s as *const Crypt)).refs.load(Ordering::SeqCst);
                for (offset, after) in [(0usize, 2usize), (4, 1)] {
                    std::arch::asm!(
                        "ldr x8, [x0]",
                        "ldrsw x9, [x8, x10]",
                        "add x8, x8, x9",
                        "blr x8",
                        in("x10") offset,
                        in("x0") s,
                        clobber_abi("C"),
                    );
                    assert_eq!(refs(), after);
                }
                let_go(s);
            }
        }

        fn through(relative: bool) {
            let key = [7u8; 32];
            let (s, o) = (make_with(&key, true, -1, relative), make_with(&key, false, -1, relative));
            let slot = |crypt, at| unsafe { slot(crypt, at, relative) };
            unsafe {
                let frame = [0u8, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
                let most: unsafe extern "C" fn(*mut Crypt, i32, usize) -> usize = std::mem::transmute(slot(s, 5));
                let mut out = vec![0u8; most(s as *mut Crypt, 1, frame.len())];
                let mut written = 0usize;
                let enc: Encrypt = std::mem::transmute(slot(s, 4));
                let none = Span { data: std::ptr::null(), len: 0 };
                let r = enc(s as *mut Crypt, 1, 5, none, Span { data: frame.as_ptr(), len: frame.len() }, SpanMut { data: out.as_mut_ptr(), len: out.len() }, &mut written);
                assert_eq!(r, 0);
                assert_eq!(written, frame.len() + OVERHEAD);
                assert_eq!(&out[..10], &frame[..10]);
                let mut back = vec![0u8; out.len()];
                let dec: Decrypt = std::mem::transmute(slot(o, 4));
                let got = dec(o as *mut Crypt, 1, std::ptr::null(), none, Span { data: out.as_ptr(), len: written }, SpanMut { data: back.as_mut_ptr(), len: back.len() });
                assert_eq!((got.status, got.written), (OK, frame.len()));
                assert_eq!(&back[..frame.len()], &frame);
                // In place, as WebRTC opens video: the same bytes in and out.
                let mut inplace = out.clone();
                let same = dec(o as *mut Crypt, 1, std::ptr::null(), none, Span { data: inplace.as_ptr(), len: written }, SpanMut { data: inplace.as_mut_ptr(), len: written });
                assert_eq!((same.status, same.written), (OK, frame.len()));
                assert_eq!(&inplace[..frame.len()], &frame);
                // Shifted by one either way also comes out whole.
                let mut moved = vec![0u8; written + 1];
                moved[1..].copy_from_slice(&out[..written]);
                let up = dec(o as *mut Crypt, 1, std::ptr::null(), none, Span { data: moved.as_ptr().add(1), len: written }, SpanMut { data: moved.as_mut_ptr(), len: written });
                assert_eq!((up.status, up.written), (OK, frame.len()));
                assert_eq!(&moved[..frame.len()], &frame);
                let mut moved = vec![0u8; written + 1];
                moved[..written].copy_from_slice(&out[..written]);
                let down = dec(o as *mut Crypt, 1, std::ptr::null(), none, Span { data: moved.as_ptr(), len: written }, SpanMut { data: moved.as_mut_ptr().add(1), len: written });
                assert_eq!((down.status, down.written), (OK, frame.len()));
                assert_eq!(&moved[1..=frame.len()], &frame);
                let mut bad_inplace = out.clone();
                bad_inplace[11] ^= 1;
                let no = dec(o as *mut Crypt, 1, std::ptr::null(), none, Span { data: bad_inplace.as_ptr(), len: written }, SpanMut { data: bad_inplace.as_mut_ptr(), len: written });
                assert_eq!(no.status, FAILED_TO_DECRYPT);
                out[11] ^= 1;
                let bad = dec(o as *mut Crypt, 1, std::ptr::null(), none, Span { data: out.as_ptr(), len: written }, SpanMut { data: back.as_mut_ptr(), len: back.len() });
                assert_eq!(bad.status, FAILED_TO_DECRYPT);
                // AddRef then Release twice frees it.
                let add: unsafe extern "C" fn(*mut Crypt) = std::mem::transmute(slot(s, 0));
                let rel: unsafe extern "C" fn(*mut Crypt) -> i32 = std::mem::transmute(slot(s, 1));
                add(s as *mut Crypt);
                assert_eq!(rel(s as *mut Crypt), OTHER_REFS_REMAINED);
                assert_eq!(rel(s as *mut Crypt), DROPPED_LAST_REF);
                let_go(o);
            }
            assert_eq!(make(&[0u8; 16], true, -1), 0);
        }

        // While its connection is taped, the sound of a call is copied as it was before it was sealed and
        // after it was opened; its picture is not, nor what does not open, nor another connection's.
        #[test]
        fn taped() {
            let _turn = crate::call_tape::tests::TURN.lock().unwrap_or_else(|e| e.into_inner());
            let key = [7u8; 32];
            let (s, o, other) = (make(&key, true, 6), make(&key, false, 6), make(&key, true, 7));
            let none = Span { data: std::ptr::null(), len: 0 };
            let sound = [0x78u8, 1, 2, 3];
            let send = |crypt: i64, kind: i32| unsafe {
                let enc: Encrypt = std::mem::transmute(slot(crypt, 4, RELATIVE));
                let mut out = vec![0u8; sound.len() + OVERHEAD];
                let mut written = 0usize;
                assert_eq!(enc(crypt as *mut Crypt, kind, 5, none, Span { data: sound.as_ptr(), len: sound.len() }, SpanMut { data: out.as_mut_ptr(), len: out.len() }, &mut written), 0);
                out
            };
            let take_in = |sealed: &[u8], kind: i32| unsafe {
                let dec: Decrypt = std::mem::transmute(slot(o, 4, RELATIVE));
                let mut back = vec![0u8; sealed.len()];
                dec(o as *mut Crypt, kind, std::ptr::null(), none, Span { data: sealed.as_ptr(), len: sealed.len() }, SpanMut { data: back.as_mut_ptr(), len: back.len() }).status
            };
            // Not taped: nothing kept.
            send(s, 0);
            assert!(crate::call_tape::start(6));
            let sealed = send(s, 0);
            send(s, 1);
            send(other, 0);
            assert_eq!(take_in(&sealed, 0), OK);
            let mut bad = sealed.clone();
            bad[2] ^= 1;
            assert_eq!(take_in(&bad, 0), FAILED_TO_DECRYPT);
            let got = crate::call_tape::tests::frames(&crate::call_tape::stop(6).unwrap());
            assert_eq!(got, vec![(0, sound.to_vec()), (1, sound.to_vec())]);
            unsafe {
                let_go(s);
                let_go(o);
                let_go(other);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn hex(bytes: &[u8]) -> String {
        bytes.iter().map(|b| format!("{b:02x}")).collect()
    }

    // The same frame, key and nonce give the same bytes in app/checks/call-frames.check.ts.
    #[test]
    fn known_frame() {
        let key: Vec<u8> = (0..32).collect();
        let c = cipher(&key).unwrap();
        let nonce = [9u8; 12];
        let frame = [0x10u8, 0x02, 0x00, 0x9d, 0x01, 0x2a, 0x80, 0x02, 0xe0, 0x01, 0xaa, 0xbb, 0xcc];
        let mut out = vec![0u8; frame.len() + OVERHEAD];
        assert_eq!(seal_with(&c, Media::Video, &frame, &nonce, &mut out), Some(out.len()));
        assert_eq!(hex(&out), KNOWN_VIDEO);
        let audio = [0x78u8, 1, 2, 3];
        let mut out = vec![0u8; audio.len() + OVERHEAD];
        seal_with(&c, Media::Audio, &audio, &nonce, &mut out).unwrap();
        assert_eq!(hex(&out), KNOWN_AUDIO);
    }

    const KNOWN_VIDEO: &str = "1002009d012a8002e00119a3c4d02e4c951117d96ff4b7c01c118aeb470909090909090909090909090a";
    const KNOWN_AUDIO: &str = "78b21a0b12adc74b188ad0bf8a85bec03f5384d209090909090909090909090901";

    #[test]
    fn heads() {
        assert_eq!(head_of(Media::Audio, &[1, 2]), 1);
        assert_eq!(head_of(Media::Audio, &[]), 0);
        assert_eq!(head_of(Media::Video, &[0x10; 20]), 10);
        assert_eq!(head_of(Media::Video, &[0x11; 20]), 3);
        assert_eq!(head_of(Media::Video, &[0x10; 4]), 4);
    }

    #[test]
    fn round_and_damage() {
        let c = cipher(&[3u8; 32]).unwrap();
        let other = cipher(&[4u8; 32]).unwrap();
        for len in [0usize, 1, 2, 3, 9, 10, 11, 200, 5000] {
            for media in [Media::Audio, Media::Video] {
                let frame: Vec<u8> = (0..len).map(|i| (i * 7) as u8).collect();
                let mut sealed = vec![0u8; len + OVERHEAD];
                let n = seal(&c, media, &frame, &mut sealed).unwrap();
                let mut back = vec![0u8; n];
                assert_eq!(open(&c, &sealed, &mut back), Some(len));
                assert_eq!(&back[..len], &frame[..]);
                assert_eq!(open(&other, &sealed, &mut back), None);
                for at in 0..sealed.len() {
                    let mut bad = sealed.clone();
                    bad[at] ^= 0x40;
                    assert_eq!(open(&c, &bad, &mut back), None, "len {len} byte {at}");
                }
                assert_eq!(open(&c, &sealed[..sealed.len() - 1], &mut back), None);
            }
        }
        let mut back = [0u8; 64];
        for len in 0..OVERHEAD + 12 {
            let junk = vec![0xffu8; len];
            assert_eq!(open(&c, &junk, &mut back), None);
        }
    }
}
