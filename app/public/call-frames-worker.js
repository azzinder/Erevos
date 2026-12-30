// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A call's frames encrypted once more, in a browser or on a computer (RTCRtpScriptTransform): the
// same as app/lib/call-frames.ts sealFrame and openFrame, and crates/erevos-ffi/src/call_frames.rs
// on Android. One frame as it goes:
//
//   head (n bytes, as it was) | the rest, AES-256-GCM | tag (16) | nonce (12) | n (1 byte)
//
// The page sets one transform on each sender (`seal`, our key) and receiver (`open`, theirs). A
// frame that does not open with the key is dropped, never shown or played as it came.

'use strict';

const OVERHEAD = 16 + 12 + 1;
const MOST_HEAD = 10;

function headOf(video, frame) {
  const n = !video ? 1 : frame.length > 0 && (frame[0] & 1) === 0 ? 10 : 3;
  return Math.min(n, frame.length);
}

async function seal(key, video, frame) {
  const n = headOf(video, frame);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const head = frame.slice(0, n);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: head, tagLength: 128 }, key, frame.slice(n)));
  const out = new Uint8Array(frame.length + OVERHEAD);
  out.set(head, 0);
  out.set(sealed, n);
  out.set(nonce, frame.length + 16);
  out[out.length - 1] = n;
  return out;
}

async function open(key, sealed) {
  if (sealed.length < OVERHEAD) return null;
  const body = sealed.length - OVERHEAD;
  const n = sealed[sealed.length - 1];
  if (n > MOST_HEAD || n > body) return null;
  const head = sealed.slice(0, n);
  const nonce = sealed.slice(body + 16, body + 28);
  const both = new Uint8Array(body - n + 16);
  both.set(sealed.subarray(n, body), 0);
  both.set(sealed.subarray(body, body + 16), body - n);
  try {
    const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce, additionalData: head, tagLength: 128 }, key, both));
    const out = new Uint8Array(body);
    out.set(head, 0);
    out.set(plain, n);
    return out;
  } catch {
    return null;
  }
}

// The sound of one call copied while it is recorded with the other side's yes (app/lib/call-record.ts):
// its Opus packets, ours before they are sealed and theirs after they are opened, held here until the
// page fetches them. What is fetched is as crates/erevos-ffi/src/call_tape.rs has it on Android:
//
//   now (4 bytes, ms since it began), then: side (1: 0 ours, 1 theirs) | when (4) | length (2) | packet
const MOST_TAPED = 8 * 1024 * 1024;
let tape = null;

function heard(call, theirs, packet) {
  if (!tape || tape.call !== call || packet.length === 0 || packet.length > 4000) return;
  if (tape.full || tape.size + 7 + packet.length > MOST_TAPED) {
    tape.full = true;
    return;
  }
  const one = new Uint8Array(7 + packet.length);
  const view = new DataView(one.buffer);
  one[0] = theirs ? 1 : 0;
  view.setUint32(1, Math.floor(performance.now() - tape.began), true);
  view.setUint16(5, packet.length, true);
  one.set(packet, 7);
  tape.held.push(one);
  tape.size += one.length;
}

function fetched() {
  const out = new Uint8Array(4 + tape.size);
  new DataView(out.buffer).setUint32(0, Math.floor(performance.now() - tape.began), true);
  let at = 4;
  for (const one of tape.held) {
    out.set(one, at);
    at += one.length;
  }
  tape.held = [];
  tape.size = 0;
  return out;
}

self.onmessage = ({ data }) => {
  const { tape: what, call, ask } = data ?? {};
  let got = null;
  if (what === 'start') {
    tape = { call, began: performance.now(), held: [], size: 0, full: false };
    got = new Uint8Array(0);
  } else if (tape && tape.call === call) {
    if (what === 'stop' || !tape.full) got = fetched();
    if (what === 'stop') tape = null;
  }
  self.postMessage({ ask, got }, got ? [got.buffer] : []);
};

function transform(options) {
  const keyMade = crypto.subtle.importKey('raw', options.key, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const video = options.kind === 'video';
  return new TransformStream({
    async transform(frame, out) {
      const key = await keyMade;
      const data = new Uint8Array(frame.data);
      const ours = options.side === 'seal';
      if (ours && !video) heard(options.call, false, data);
      const done = ours ? await seal(key, video, data) : await open(key, data);
      if (!done) return;
      if (!ours && !video) heard(options.call, true, done);
      frame.data = done.buffer;
      out.enqueue(frame);
    },
  });
}

self.onrtctransform = (event) => {
  const { readable, writable, options } = event.transformer;
  readable.pipeThrough(transform(options)).pipeTo(writable).catch(() => undefined);
};

// Says it is here, so the page knows the file loaded before it says a call is post-quantum.
self.postMessage('ready');
