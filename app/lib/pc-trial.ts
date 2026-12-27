// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { connectionConfig, describedSdp, isLocalAddress, localOnlySdp, type Connection, type DataChannel, type Rtc } from './call';
import type { QuickChannel } from './link-nostr';
import type { QuickMessage } from './link-quick';

// The connection trial of «On a computer for a while»: whether a page in a computer's browser and
// this phone find each other on the same Wi-Fi, how fast, over which of the phone's networks, and
// whether the way holds with the screen off and a VPN on. Nothing of the account goes over it: the
// page sends numbers, and the phone sends each back (pwa/pc-trial/).
//
// The page shows a code, erevos://pc?n=<Nostr key, 64 hex>&s=<secret, 32 hex>, as a computer to be
// linked does (lib/link-quick.ts). The phone that read it sends its description to that key in a
// Nostr wrap, and the page answers the same way. No helper server is asked and no call relay used:
// each side says its addresses on the local network only, and the phone tries no other of theirs.
// A connection that turns out to go to an internet address all the same is closed.
//
// It goes on when its screen closes, as the real thing would, and ends by itself after MOST_MS.

/** The longest a trial goes on, milliseconds. */
export const MOST_MS = 15 * 60_000;
/** How long the page may take to answer, and then the two to find each other, milliseconds. */
export const ANSWER_MS = 45_000;
export const FIND_MS = 20_000;
/** With nothing from the page for this long, it is gone, milliseconds. */
export const SILENT_MS = 3 * 60_000;
const LABEL = 'erevos-pc-trial';
// Both sides open the same channel by its number (7: lib/typing-links.ts, 8: lib/straight-files.ts).
const CHANNEL_ID = 9;
// The most of a number sent back.
const PING_MOST = 64;

export type PcCode = { nostr: string; secret: string };

/** Why a trial ended: `answer`: the page never answered; `find`: the two did not find each other on
 *  the network; `far`: it went to an internet address; `cut`: it held, and then was lost. */
export type PcEnd = 'stopped' | 'page' | 'answer' | 'find' | 'far' | 'cut' | 'time' | 'failed';

export type PcTrial = {
  stage: 'asking' | 'finding' | 'on' | 'ended';
  end: PcEnd | null;
  /** What went wrong, in the words it came with. */
  error: unknown;
  /** How long the introduction took, and then finding each other, milliseconds. */
  introduced: number | null;
  found: number | null;
  /** How many numbers came and went back, and the longest time between two, milliseconds. */
  count: number;
  longest: number;
  /** The kind of network of the phone's side, as WebRTC says it (wifi, vpn, cellular…), '' when not told. */
  net: string;
};

const HEX64 = /^[0-9a-f]{64}$/;
const HEX32 = /^[0-9a-f]{32}$/;

/** Reads the page's code; null for any other. */
export function parsePc(text: string): PcCode | null {
  const m = /^erevos:\/\/pc\?n=([^&]*)&s=([^&]*)$/i.exec(text.trim());
  if (!m) return null;
  const [nostr, secret] = [m[1].toLowerCase(), m[2].toLowerCase()];
  return HEX64.test(nostr) && HEX32.test(secret) ? { nostr, secret } : null;
}

type Stat = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** The way a connection goes, of its report: the phone's kind of network, and their address ('' where WebRTC does not tell it). */
export function wayOf(report: { forEach(each: (value: unknown) => void): void }): { net: string; address: string } {
  const all: Stat[] = [];
  report.forEach((value) => {
    if (value && typeof value === 'object') all.push(value as Stat);
  });
  const byId = (id: unknown) => all.find((s) => s.id === id);
  const transport = all.find((s) => s.type === 'transport' && str(s.selectedCandidatePairId));
  const pair = byId(transport?.selectedCandidatePairId) ?? all.find((s) => s.type === 'candidate-pair' && s.nominated === true && s.state === 'succeeded');
  const theirs = byId(pair?.remoteCandidateId);
  return { net: str(byId(pair?.localCandidateId)?.networkType), address: str(theirs?.address) || str(theirs?.ip) };
}

export type PcDeps = {
  rtc: Rtc;
  open: (secret: string, take: (message: QuickMessage) => void) => Promise<Pick<QuickChannel, 'key' | 'send' | 'close'>>;
  waits?: Partial<{ answer: number; find: number; silent: number; most: number }>;
};

let now: PcTrial | null = null;
let stopNow: ((end: PcEnd, error?: unknown) => void) | null = null;
const listeners = new Set<() => void>();

/** The trial going on, or how the last one went; null before any. */
export const pcTrial = (): PcTrial | null => now;

export function onPcTrial(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function stopPcTrial(): void {
  stopNow?.('stopped');
}

/** Starts a trial with the page whose code was read; one going on ends first. */
export function startPcTrial(code: PcCode, { rtc, open, waits }: PcDeps): void {
  stopPcTrial();
  const wait = { answer: ANSWER_MS, find: FIND_MS, silent: SILENT_MS, most: MOST_MS, ...waits };
  let mine: PcTrial = { stage: 'asking', end: null, error: null, introduced: null, found: null, count: 0, longest: 0, net: '' };
  const set = (change: Partial<PcTrial>) => {
    mine = { ...mine, ...change };
    now = mine;
    listeners.forEach((listener) => listener());
  };
  let connection: Connection | null = null;
  let data: DataChannel | null = null;
  let nostr: Awaited<ReturnType<PcDeps['open']>> | null = null;
  let step: ReturnType<typeof setTimeout> | null = null;
  const began = Date.now();
  let answered = 0;
  let last = 0;

  const over = () => mine.stage === 'ended';
  const end = (why: PcEnd, error: unknown = null) => {
    if (over()) return;
    if (step) clearTimeout(step);
    clearTimeout(limit);
    if (stopNow === end) stopNow = null;
    try {
      if (data?.readyState === 'open') data.send('bye');
    } catch {
      // Gone already.
    }
    nostr?.close();
    try {
      connection?.close();
    } catch {
      // Closed already.
    }
    set({ stage: 'ended', end: why, error });
  };
  const next = (ms: number, why: PcEnd) => {
    if (step) clearTimeout(step);
    step = setTimeout(() => end(why), ms);
  };
  const limit = setTimeout(() => end('time'), wait.most);
  stopNow = end;
  set({});

  // Which way it goes, once it is there: never on to an internet address.
  const look = async (c: Connection) => {
    const report = await c.getStats?.().catch(() => null);
    if (!report || over()) return;
    const { net, address } = wayOf(report);
    if (address && !isLocalAddress(address)) return end('far');
    set({ net });
  };

  const came = (value: unknown) => {
    if (over() || typeof value !== 'string' || value.length > PING_MOST) return;
    if (value === 'bye') return end('page');
    if (mine.stage !== 'on') return;
    const at = Date.now();
    data?.send(value);
    next(wait.silent, 'cut');
    set({ count: mine.count + 1, longest: last ? Math.max(mine.longest, at - last) : 0 });
    last = at;
  };

  const take = async (message: QuickMessage) => {
    // The first answer only: the page has one, and another would be someone else's try.
    if (message.t !== 'pc' || answered || over() || !connection) return;
    answered = Date.now();
    set({ stage: 'finding', introduced: answered - began });
    next(wait.find, 'find');
    await connection.setRemoteDescription({ type: 'answer', sdp: localOnlySdp(message.sdp) });
    nostr?.close();
  };

  void (async () => {
    const c = rtc.connect(connectionConfig(null));
    connection = c;
    data = c.createDataChannel?.(LABEL, { negotiated: true, id: CHANNEL_ID, ordered: true }) ?? null;
    if (!data) throw new Error('No data channel here.');
    data.addEventListener('open', () => {
      if (over()) return;
      set({ stage: 'on', found: Date.now() - answered });
      next(wait.silent, 'cut');
      void look(c);
    });
    data.addEventListener('close', () => end('cut'));
    data.addEventListener('message', (event) => came(event.data));
    c.addEventListener('connectionstatechange', () => {
      if (c.connectionState === 'failed') end(mine.stage === 'on' ? 'cut' : 'find');
    });
    const opened = await open(code.secret, (message) => void take(message).catch((error) => end('failed', error)));
    nostr = opened;
    if (over()) return opened.close();
    await c.setLocalDescription(await c.createOffer());
    const sdp = await describedSdp(c, true);
    if (over()) return;
    if (!/^a=candidate:/m.test(sdp)) return end('find');
    await opened.send(code.nostr, { t: 'pc', sdp, to: opened.key });
    if (!answered) next(wait.answer, 'answer');
  })().catch((error) => end('failed', error));
}
