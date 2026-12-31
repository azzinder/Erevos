// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { blurCamera } from './around-blur';
import type { Connection, Rtc, Stream, Track } from './call';
import type { FrameKeys } from './call-frames';
import type { TapeHand } from './call-record';
import { t } from './i18n';
import { onComputerLock, screenShown } from './screen-sources';
import { handheld, pageScreens, type PageMedia } from './screen-share';
import { SHELL } from './shell';
import { vpnOn } from './vpn-now';

// WebRTC in the browser, for the web build. lib/webrtc.ts is the phone's. A camera is switched by
// opening the next one the browser lists, whose track then takes the place of the one before on
// each connection (lib/call.ts turnCamera).

const SIZE = { width: { ideal: 1280 }, height: { ideal: 720 } };

/** The cameras the browser lists, by their ids: all of them once one was allowed. */
async function cameraIds(): Promise<string[]> {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((device) => device.kind === 'videoinput' && device.deviceId).map((device) => device.deviceId);
}

async function open(deviceId: string): Promise<Track | null> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: { exact: deviceId }, ...SIZE } });
  return (stream.getVideoTracks()[0] as unknown as Track | undefined) ?? null;
}

// A call's frames encrypted once more (lib/call-frames.ts), in a worker of the page's own
// (public/call-frames-worker.js) through the browser's RTCRtpScriptTransform: one transform on each
// sender with our key, and on each receiver with theirs. A browser without it (an older one) cannot,
// and its calls go with WebRTC's own encryption alone, as before. The keys of a call never change,
// so a sender or receiver once given its transform keeps it.
type ScriptTransform = new (worker: Worker, options: unknown) => unknown;
const transformOf = (): ScriptTransform | null => (globalThis as { RTCRtpScriptTransform?: ScriptTransform }).RTCRtpScriptTransform ?? null;
let worker: Promise<Worker | null> | null = null;
const given = new WeakSet<object>();
const WORKER_WAIT_MS = 5_000;

// The worker once it said it is here; null when it did not load (a file missing, a rule of the
// page), and then the call cannot be post-quantum and ends, never going on silent while it says it is.
// Tried again for the next call.
function framesWorker(): Promise<Worker | null> {
  worker ??= new Promise<Worker | null>((resolve) => {
    let made: Worker;
    try {
      made = new Worker('/call-frames-worker.js');
    } catch {
      resolve(null);
      return;
    }
    const done = (ok: boolean) => {
      clearTimeout(timer);
      made.onmessage = null;
      made.onerror = null;
      if (!ok) made.terminate();
      resolve(ok ? made : null);
    };
    const timer = setTimeout(() => done(false), WORKER_WAIT_MS);
    made.onmessage = (event) => done(event.data === 'ready');
    made.onerror = () => done(false);
  }).then((ready) => {
    if (!ready) worker = null;
    return ready;
  });
  return worker;
}

// Each connection's number, by which the worker knows whose sound it copies while a call is recorded.
const numbers = new WeakMap<object, number>();
let lastNumber = 0;
const numberOf = (connection: object): number => {
  const known = numbers.get(connection);
  if (known !== undefined) return known;
  numbers.set(connection, ++lastNumber);
  return lastNumber;
};

// One question to the worker about the taped sound, and its answer; null when it says none.
let asks = 0;
async function askTape(what: 'start' | 'take' | 'stop', call: number): Promise<Uint8Array | null> {
  const work = await worker;
  if (!work) return null;
  const ask = ++asks;
  return new Promise((resolve) => {
    const done = (got: Uint8Array | null) => {
      clearTimeout(timer);
      work.removeEventListener('message', answered);
      resolve(got);
    };
    const answered = (event: MessageEvent) => {
      if (event.data?.ask === ask) done(event.data.got instanceof Uint8Array ? event.data.got : null);
    };
    const timer = setTimeout(() => done(null), WORKER_WAIT_MS);
    work.addEventListener('message', answered);
    work.postMessage({ tape: what, call, ask });
  });
}

type Ends = { sender: { transform?: unknown }; receiver: { transform?: unknown; track: { kind: string } | null } };

export const rtc: Rtc = {
  connect: (config) => {
    // The last gate: a WebRTC connection goes around the app's own VPN, so while that is on none
    // is made, whoever asks (lib/vpn.ts; calls and direct links are refused before this, with their own words).
    if (vpnOn()) throw new Error(t('Not while the VPN of the app is on.'));
    return new RTCPeerConnection(config) as unknown as Connection;
  },
  media: async ({ audio, video }) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio, video: video ? { facingMode: 'user', ...SIZE } : false });
    await blurCamera(stream.getVideoTracks()[0]);
    return stream as unknown as Stream;
  },
  cameras: async () => (await cameraIds()).length,
  // A computer's screen shown in a call (lib/screen-share.ts).
  screen: pageScreens(
    () => navigator.mediaDevices as unknown as PageMedia | undefined,
    () => SHELL !== 'sailfish' && !handheld(navigator.userAgent, navigator.maxTouchPoints),
    { on: () => screenShown(true), off: () => screenShown(false), onLock: onComputerLock },
  ),
  framesCan: () => transformOf() !== null && typeof Worker !== 'undefined' && !!globalThis.crypto?.subtle,
  async frames(connection: Connection, keys: FrameKeys) {
    const Transform = transformOf();
    if (!Transform) return false;
    const work = await framesWorker();
    if (!work) return false;
    try {
      const all = (connection as unknown as { getTransceivers(): Ends[] }).getTransceivers();
      for (const { sender, receiver } of all) {
        const kind = receiver.track?.kind === 'video' ? 'video' : 'audio';
        if (!given.has(sender)) {
          sender.transform = new Transform(work, { side: 'seal', kind, call: numberOf(connection), key: keys.send.slice() });
          given.add(sender);
        }
        if (!given.has(receiver)) {
          receiver.transform = new Transform(work, { side: 'open', kind, call: numberOf(connection), key: keys.receive.slice() });
          given.add(receiver);
        }
      }
      return true;
    } catch {
      return false;
    }
  },
  // The worker copies it, once it encrypts this connection's frames.
  tape(connection: Connection): TapeHand | null {
    if (!worker || !numbers.has(connection)) return null;
    const call = numberOf(connection);
    return {
      start: async () => (await askTape('start', call)) !== null,
      take: () => askTape('take', call),
      stop: () => askTape('stop', call),
    };
  },
  async nextCamera(current) {
    const ids = await cameraIds();
    if (ids.length < 2) return null;
    const now = current.getSettings?.().deviceId ?? '';
    const next = ids[(ids.indexOf(now) + 1) % ids.length];
    if (!next || next === now) return null;
    try {
      const opened = await open(next);
      await blurCamera(opened as never);
      return opened;
    } catch {
      // A phone's browser opens one camera at a time: the one in use is let go first, and opened
      // again should the next not open.
      current.stop();
      const opened = await open(next).catch(() => (now ? open(now).catch(() => null) : null));
      await blurCamera((opened ?? undefined) as never);
      return opened;
    }
  },
};
