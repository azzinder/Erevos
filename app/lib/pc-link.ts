// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { connectionConfig, describedSdp, isLocalAddress, type Connection, type DataChannel, type Rtc } from './call';
import type { QuickChannel } from './link-nostr';
import type { QuickMessage } from './link-quick';
import type { CallRelay } from './relay';

// The connection of «On a computer for a while» (lib/pc-session.ts): a page in a computer's browser
// (pwa/pc/) and this phone find each other, and then talk over it, for as long as both want.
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
// What it carries is JSON, each message in one or more parts: '+' and a part when more of it
// follows, '.' and the last one. Nothing here knows what the messages say (lib/pc-chats.ts).

/** How long the phone's server may take to say its call server, how long the page to answer, and then the two to find each other, milliseconds. */
export const SERVER_MS = 8_000;
export const ANSWER_MS = 45_000;
export const FIND_MS = 20_000;
/** With nothing from the page for this long, it is gone, milliseconds: a browser may hold back a page that is not in front to one timer a minute. */
export const SILENT_MS = 2 * 60_000;
/** How often the way is looked at again, and how long after the first look, when that is through the server: WebRTC may still find the local one. */
const LOOK_MS = 5_000;
const SETTLE_MS = 1_500;
const LABEL = 'erevos-pc';
// Both sides open the same channel by its number (7: lib/typing-links.ts, 8: lib/straight-files.ts).
const CHANNEL_ID = 9;
// The most characters in one part, and in one whole message from the page.
const PART = 12_000;
const MOST = 64_000;

export type PcCode = { nostr: string; secret: string };

/** Why a connection ended before it was closed: `answer`: the page never answered; `find`: the two
 *  did not find each other; `far`: it went to an internet address; `cut`: it held, and then was lost. */
export type PcDown = 'answer' | 'find' | 'far' | 'cut' | 'failed';

/** Which way it goes: straight on the local network, or through the call server. */
export type PcWay = 'local' | 'server';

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
export function pcSdp(sdp: string, servers: string[] | null = null): string {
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
  waits?: Partial<{ server: number; answer: number; find: number; silent: number; look: number; settle: number }>;
};

/** What a connection tells: `finding` once the page answered, `on` once the two found each other,
 *  with the way, `way` when that changed after, `came` each message of the page, and `down` once,
 *  when it ended by itself. */
export type PcEvents = {
  finding?: () => void;
  on: (way: PcWay) => void;
  way?: (way: PcWay) => void;
  came: (message: Record<string, unknown>) => void;
  down: (why: PcDown, error: unknown) => void;
};

/** `close` ends it at once, with `last`, when given, on its way to the page first. */
export type PcLink = { send: (message: object) => void; close: (last?: object) => void };

/** How long the last message has to leave before the connection goes, milliseconds. */
const LAST_MS = 300;

/** `text` in parts of the channel's size, none of which ends between the two halves of one character. */
export function partsOf(text: string, size = PART): string[] {
  const parts: string[] = [];
  let at = 0;
  while (text.length - at > size) {
    const last = text.charCodeAt(at + size - 1);
    const end = at + size - (last >= 0xd800 && last <= 0xdbff ? 1 : 0);
    parts.push(`+${text.slice(at, end)}`);
    at = end;
  }
  parts.push(`.${text.slice(at)}`);
  return parts;
}

/** Puts the page's parts together: hands each whole message to `take`; one too long or not in shape is let go. */
export function joiner(take: (message: Record<string, unknown>) => void, most = MOST): (part: unknown) => void {
  let whole = '';
  let over = false;
  return (part) => {
    if (typeof part !== 'string' || part.length === 0) return;
    if (whole.length + part.length > most) over = true;
    whole = over ? '' : whole + part.slice(1);
    if (part[0] === '+') return;
    const text = whole;
    const lost = over || part[0] !== '.';
    whole = '';
    over = false;
    if (lost) return;
    let message: unknown;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (message && typeof message === 'object' && !Array.isArray(message)) take(message as Record<string, unknown>);
  };
}

/** Connects to the page whose code was read. `close` tells nothing. */
export function connectPc(code: PcCode, { rtc, open, server, waits }: PcDeps, events: PcEvents): PcLink {
  const wait = { server: SERVER_MS, answer: ANSWER_MS, find: FIND_MS, silent: SILENT_MS, look: LOOK_MS, settle: SETTLE_MS, ...waits };
  let connection: Connection | null = null;
  let data: DataChannel | null = null;
  let nostr: Awaited<ReturnType<PcDeps['open']>> | null = null;
  let step: ReturnType<typeof setTimeout> | null = null;
  let looks: ReturnType<typeof setTimeout> | null = null;
  let answered = false;
  let opened = false;
  let over = false;
  let way: PcWay | null = null;
  // This phone's own addresses at the call server.
  let servers: string[] = [];

  const say = (message: object) => {
    if (!opened || data?.readyState !== 'open') return false;
    try {
      for (const part of partsOf(JSON.stringify(message))) data.send(part);
      return true;
    } catch {
      // Gone meanwhile: the channel says so itself.
      return false;
    }
  };
  const close = (last?: object) => {
    if (over) return;
    over = true;
    if (step) clearTimeout(step);
    if (looks) clearTimeout(looks);
    nostr?.close();
    const drop = () => {
      try {
        connection?.close();
      } catch {
        // Closed already.
      }
    };
    if (last && say(last)) setTimeout(drop, LAST_MS);
    else drop();
  };
  const down = (why: PcDown, error: unknown = null) => {
    if (over) return;
    close();
    events.down(why, error);
  };
  const next = (ms: number, why: PcDown) => {
    if (step) clearTimeout(step);
    step = setTimeout(() => down(why), ms);
  };

  // Which way it goes, or null when WebRTC does not tell: never on to an internet address that is
  // not the call server's.
  const wayNow = async (c: Connection): Promise<PcWay | null> => {
    const report = await c.getStats?.().catch(() => null);
    if (!report || over) return null;
    const { address, relayed } = wayOf(report);
    if (relayed || servers.includes(address)) return 'server';
    if (address && !isLocalAddress(address)) {
      down('far');
      return null;
    }
    // Some WebRTC hides a local address: with none told, only one with no call server is surely local.
    return address || servers.length === 0 ? 'local' : 'server';
  };
  const look = async (c: Connection) => {
    const now = await wayNow(c);
    if (over) return;
    if (now && now !== way) {
      way = now;
      events.way?.(now);
    }
    looks = setTimeout(() => void look(c), wait.look);
  };
  const found = async (c: Connection) => {
    let now = await wayNow(c);
    if (now === 'server' && !over) {
      await new Promise((resolve) => setTimeout(resolve, wait.settle));
      if (!over) now = await wayNow(c);
    }
    if (over) return;
    // Not told: taken for the one that asks more.
    way = now ?? 'server';
    events.on(way);
    looks = setTimeout(() => void look(c), wait.look);
  };

  const join = joiner((message) => events.came(message));
  const came = (value: unknown) => {
    if (over || !opened) return;
    next(wait.silent, 'cut');
    // Before the way is known nothing of the page's is taken.
    if (way) join(value);
  };

  const take = async (message: QuickMessage) => {
    // The first answer only: the page has one, and another would be someone else's try.
    if (message.t !== 'pc' || answered || over || !connection) return;
    answered = true;
    events.finding?.();
    next(wait.find, 'find');
    await connection.setRemoteDescription({ type: 'answer', sdp: pcSdp(message.sdp, servers) });
    nostr?.close();
  };

  void (async () => {
    // Without the call server in time, or with none, on the local network alone.
    let late: ReturnType<typeof setTimeout> | undefined;
    const none = new Promise<null>((resolve) => (late = setTimeout(() => resolve(null), wait.server)));
    const at = server ? await Promise.race([server().catch(() => null), none]) : null;
    clearTimeout(late);
    if (over) return;
    const c = rtc.connect(at ? connectionConfig(at.phone, []) : connectionConfig(null));
    connection = c;
    data = c.createDataChannel?.(LABEL, { negotiated: true, id: CHANNEL_ID, ordered: true }) ?? null;
    if (!data) throw new Error('No data channel here.');
    data.addEventListener('open', () => {
      if (over || opened) return;
      opened = true;
      next(wait.silent, 'cut');
      void found(c);
    });
    data.addEventListener('close', () => down('cut'));
    data.addEventListener('message', (event) => came(event.data));
    c.addEventListener('connectionstatechange', () => {
      if (c.connectionState === 'failed') down(opened ? 'cut' : 'find');
    });
    const channel = await open(code.secret, (message) => void take(message).catch((error) => down('failed', error)));
    nostr = channel;
    if (over) return channel.close();
    await c.setLocalDescription(await c.createOffer());
    const sdp = pcSdp(await describedSdp(c, !at));
    if (over) return;
    if (!/^a=candidate:/m.test(sdp)) return down('find');
    servers = relayedIn(sdp);
    const turn = at && servers.length > 0 ? { urls: at.page.urls, username: at.page.username, credential: at.page.credential } : null;
    await channel.send(code.nostr, { t: 'pc', sdp, to: channel.key, ...(turn ? { turn } : {}) });
    if (!answered) next(wait.answer, 'answer');
  })().catch((error) => down('failed', error));

  return {
    send: (message) => {
      if (!over) say(message);
    },
    close,
  };
}
