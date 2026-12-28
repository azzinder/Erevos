// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { connectionConfig, describedSdp, isLocalAddress, type Connection, type DataChannel, type Rtc } from './call';
import type { QuickChannel } from './link-nostr';
import type { QuickMessage } from './link-quick';
import type { CallRelay } from './relay';

// The connection trial of «On a computer for a while»: whether a page in a computer's browser and
// this phone find each other on the same Wi-Fi, how fast, over which of the phone's networks, and
// whether the way holds with the screen off and a VPN on. Nothing of the account goes over it: the
// page sends numbers, and the phone sends each back (pwa/pc-trial/).
//
// The page shows a code, erevos://pc?n=<Nostr key, 64 hex>&s=<secret, 32 hex>, as a computer to be
// linked does (lib/link-quick.ts). The phone that read it sends its description to that key in a
// Nostr wrap, and the page answers the same way. Each side says its addresses on the local network,
// and, where the phone's server has a call server beside it, one there: under a VPN of the whole
// phone Android gives WebRTC no way to the Wi-Fi, and some computers keep their browser off it too
// (tried on 2026-12-28). WebRTC keeps the local way where there is one. The call server carries what
// the two encrypted between them (DTLS), and the page gets the phone's credentials for it, in the
// same wrap. Neither says its internet address, and the phone tries no address of theirs but on the
// local network or at the call server it uses itself. A connection that turns out to go anywhere
// else is closed.
//
// It goes on when its screen closes, as the real thing would, and ends by itself after MOST_MS.

/** The longest a trial goes on, milliseconds. */
export const MOST_MS = 15 * 60_000;
/** How long the phone's server may take to say its call server, how long the page to answer, and then the two to find each other, milliseconds. */
export const SERVER_MS = 8_000;
export const ANSWER_MS = 45_000;
export const FIND_MS = 20_000;
/** With nothing from the page for this long, it is gone, milliseconds. */
export const SILENT_MS = 3 * 60_000;
const LABEL = 'erevos-pc-trial';
// Both sides open the same channel by its number (7: lib/typing-links.ts, 8: lib/straight-files.ts).
const CHANNEL_ID = 9;
// The most of a number sent back.
const PING_MOST = 64;
// After how many numbers the way is looked at again.
const LOOK_EACH = 5;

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
  /** Which way it goes: straight on the local network, or through the call server; '' before it is known. */
  way: 'local' | 'server' | '';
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

const candidateAddress = (line: string) => line.split(' ')[4] ?? '';
const isRelayed = (line: string) => / typ relay\b/i.test(line);

/** The addresses at a call server that a description says. */
export function relayedIn(sdp: string): string[] {
  return sdp
    .split(/\r?\n/)
    .filter((line) => line.startsWith('a=candidate:') && isRelayed(line))
    .map(candidateAddress);
}

/** A description with its addresses on the local network and at the call server alone (one of
 *  `servers`, when given), and with no internet address anywhere else in it: WebRTC says it beside
 *  an address at a call server, and on the `c=` line. */
export function trialSdp(sdp: string, servers: string[] | null = null): string {
  return sdp
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('a=candidate:') || isLocalAddress(candidateAddress(line)) || (isRelayed(line) && (!servers || servers.includes(candidateAddress(line)))))
    .map((line) => (line.startsWith('c=') ? 'c=IN IP4 0.0.0.0' : line.startsWith('a=candidate:') ? line.replace(/ raddr \S+ rport \d+/i, ' raddr 0.0.0.0 rport 0') : line))
    .join('\r\n');
}

/** The way a connection goes, of its report: the phone's kind of network, their address ('' where
 *  WebRTC does not tell it), and whether either side's end is at a call server. */
export function wayOf(report: { forEach(each: (value: unknown) => void): void }): { net: string; address: string; relayed: boolean } {
  const all: Stat[] = [];
  report.forEach((value) => {
    if (value && typeof value === 'object') all.push(value as Stat);
  });
  const byId = (id: unknown) => all.find((s) => s.id === id);
  const transport = all.find((s) => s.type === 'transport' && str(s.selectedCandidatePairId));
  const pair = byId(transport?.selectedCandidatePairId) ?? all.find((s) => s.type === 'candidate-pair' && s.nominated === true && s.state === 'succeeded');
  const theirs = byId(pair?.remoteCandidateId);
  const ours = byId(pair?.localCandidateId);
  return { net: str(ours?.networkType), address: str(theirs?.address) || str(theirs?.ip), relayed: ours?.candidateType === 'relay' || theirs?.candidateType === 'relay' };
}

export type PcDeps = {
  rtc: Rtc;
  open: (secret: string, take: (message: QuickMessage) => void) => Promise<Pick<QuickChannel, 'key' | 'send' | 'close'>>;
  /** The call server beside the phone's own server, as the page takes it and as this phone does (through the app's VPN when that is on); null when there is none. */
  server?: () => Promise<{ page: CallRelay; phone: CallRelay } | null>;
  waits?: Partial<{ server: number; answer: number; find: number; silent: number; most: number }>;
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
export function startPcTrial(code: PcCode, { rtc, open, server, waits }: PcDeps): void {
  stopPcTrial();
  const wait = { server: SERVER_MS, answer: ANSWER_MS, find: FIND_MS, silent: SILENT_MS, most: MOST_MS, ...waits };
  let mine: PcTrial = { stage: 'asking', end: null, error: null, introduced: null, found: null, count: 0, longest: 0, way: '', net: '' };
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
  // This phone's own addresses at the call server.
  let servers: string[] = [];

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

  // Which way it goes, once it is there and now and then after, as WebRTC may change it: never on
  // to an internet address that is not the call server's.
  const look = async (c: Connection) => {
    const report = await c.getStats?.().catch(() => null);
    if (!report || over()) return;
    const { net, address, relayed } = wayOf(report);
    const through = relayed || servers.includes(address);
    if (!through && address && !isLocalAddress(address)) return end('far');
    set({ net, way: through ? 'server' : 'local' });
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
    if (mine.count % LOOK_EACH === 0 && connection) void look(connection);
  };

  const take = async (message: QuickMessage) => {
    // The first answer only: the page has one, and another would be someone else's try.
    if (message.t !== 'pc' || answered || over() || !connection) return;
    answered = Date.now();
    set({ stage: 'finding', introduced: answered - began });
    next(wait.find, 'find');
    await connection.setRemoteDescription({ type: 'answer', sdp: trialSdp(message.sdp, servers) });
    nostr?.close();
  };

  void (async () => {
    // Without the call server in time, or with none, on the local network alone.
    let late: ReturnType<typeof setTimeout> | undefined;
    const none = new Promise<null>((resolve) => (late = setTimeout(() => resolve(null), wait.server)));
    const at = server ? await Promise.race([server().catch(() => null), none]) : null;
    clearTimeout(late);
    if (over()) return;
    const c = rtc.connect(at ? connectionConfig(at.phone, []) : connectionConfig(null));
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
    const sdp = trialSdp(await describedSdp(c, !at));
    if (over()) return;
    if (!/^a=candidate:/m.test(sdp)) return end('find');
    servers = relayedIn(sdp);
    const turn = at && servers.length > 0 ? { urls: at.page.urls, username: at.page.username, credential: at.page.credential } : null;
    await opened.send(code.nostr, { t: 'pc', sdp, to: opened.key, ...(turn ? { turn } : {}) });
    if (!answered) next(wait.answer, 'answer');
  })().catch((error) => end('failed', error));
}
