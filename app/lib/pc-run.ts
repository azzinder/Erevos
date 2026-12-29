// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { pcDesk, type PcDesk, type PcSource } from './pc-chats';
import type { PcCode, PcDown, PcEvents, PcLink, PcWay } from './pc-link';

// One time of «On a computer for a while», from the code read to its end (lib/pc-session.ts starts
// it with the app's own chats). The two find each other (lib/pc-link.ts); the owner then ticks, on
// the phone, which chats show there, and only then does the page hear of any (lib/pc-chats.ts).
// Where the two met through the server, the computer may be anywhere, as with a code someone sent
// in a picture: the page then shows a number of two digits first, which the owner types on the
// phone, and a wrong one ends it. A computer that was on the same network, and is not any more,
// is let go of too.
//
// It ends by itself with nothing done on the computer for IDLE_MS, and after MOST_MS whatever is
// done there; as the space closes (a panic code, another space, a wipe) it ends at once. Behind the
// password screen, and with the phone locked, it goes on. How it went is kept until the space
// closes or the next one starts, in memory alone.

/** With nothing done on the computer for this long it closes, and the longest it stays open, milliseconds. */
export const IDLE_MS = 10 * 60_000;
export const MOST_MS = 60 * 60_000;
/** How often the phone looks whether something changed for the page, milliseconds. */
export const LOOK_EVERY_MS = 1_000;
// What the page says that is something done there.
const DONE = ['open', 'older', 'send', 'act'];

/** Why it ended: `stopped` on the phone, `page` on the computer, `number` a wrong one was typed,
 *  `left` the two are no longer on the same network, `idle`, `time`, `space` the space closed, or
 *  as the connection says (lib/pc-link.ts). */
export type PcEnd = 'stopped' | 'page' | 'number' | 'left' | 'idle' | 'time' | 'space' | PcDown;

export type PcNow = {
  stage: 'asking' | 'finding' | 'number' | 'choosing' | 'on' | 'ended';
  way: PcWay | null;
  end: PcEnd | null;
  error: unknown;
  readOnly: boolean;
  /** When chats began to show there, and when they stopped; 0 before. */
  since: number;
  until: number;
  /** The names of the chats that showed, and how many messages were sent from there. */
  opened: string[];
  sent: number;
};

export type PcRun = {
  now: () => PcNow;
  onChange: (listener: () => void) => () => void;
  /** The number the page shows, as typed; a wrong one ends it. */
  typed: (number: string) => void;
  /** Shows the chats picked there, read only or not. Nothing for none. */
  show: (picked: readonly string[], readOnly: boolean) => void;
  readOnly: (on: boolean) => void;
  stop: (why?: 'stopped' | 'space') => void;
};

export type PcRunDeps = {
  connect: (code: PcCode, events: PcEvents) => PcLink;
  source: PcSource;
  /** Whether the space it began in is still the open one. */
  open: () => boolean;
  /** Chats show there now, for `ms` at most, or, null, no longer. */
  showing: (ms: number | null) => void;
  /** A name for a chat, for this time alone; and a number of two digits. */
  id: () => string;
  number: () => string;
  waits?: Partial<{ idle: number; most: number; look: number }>;
};

// Codes read already: each is for one time. A page that got one makes a new one.
let used: string[] = [];

/** Whether this code was read before, so the page that showed it no longer waits for it. */
export const codeUsed = (code: PcCode): boolean => used.includes(code.secret);

export function runPc(code: PcCode, { connect, source, open, showing, id, number, waits }: PcRunDeps): PcRun {
  const wait = { idle: IDLE_MS, most: MOST_MS, look: LOOK_EVERY_MS, ...waits };
  used = [...used, code.secret].slice(-20);
  let now: PcNow = { stage: 'asking', way: null, end: null, error: null, readOnly: false, since: 0, until: 0, opened: [], sent: 0 };
  const listeners = new Set<() => void>();
  let desk: PcDesk | null = null;
  let shownNumber = '';
  let idle: ReturnType<typeof setTimeout> | null = null;
  let most: ReturnType<typeof setTimeout> | null = null;
  let looks: ReturnType<typeof setInterval> | null = null;

  const over = () => now.stage === 'ended';
  const set = (change: Partial<PcNow>) => {
    now = { ...now, ...change };
    listeners.forEach((listener) => listener());
  };
  const sum = () => {
    const { opened, sent } = desk?.sum() ?? { opened: [], sent: 0 };
    return { opened, sent };
  };
  const end = (why: PcEnd, error: unknown = null) => {
    if (over()) return;
    if (idle) clearTimeout(idle);
    if (most) clearTimeout(most);
    if (looks) clearInterval(looks);
    const last = sum();
    desk?.close();
    // The computer is someone else's: that the space closed (another opened, a panic code) goes there
    // as any close on the phone does.
    link.close({ t: 'bye', why: why === 'space' ? 'stopped' : why });
    if (now.since) showing(null);
    set({ stage: 'ended', end: why, error, until: now.since ? Date.now() : 0, ...last });
  };
  const moved = () => {
    if (idle) clearTimeout(idle);
    idle = setTimeout(() => end('idle'), wait.idle);
  };
  // The space it began in closed, or another is open: nothing more is read or said.
  const still = () => {
    if (over()) return false;
    if (open()) return true;
    end('space');
    return false;
  };
  const choose = () => {
    set({ stage: 'choosing' });
    link.send({ t: 'choose' });
  };

  const link: PcLink = connect(code, {
    finding: () => {
      if (!over()) set({ stage: 'finding' });
    },
    on: (way) => {
      if (!still()) return;
      moved();
      most = setTimeout(() => end('time'), wait.most);
      set({ way });
      if (way === 'local') return choose();
      shownNumber = number();
      set({ stage: 'number' });
      link.send({ t: 'check', n: shownNumber });
    },
    way: (way) => {
      if (over()) return;
      // Met on the same network, and now apart: the number was never asked.
      if (way === 'server' && !shownNumber) return end('left');
      set({ way });
    },
    came: (message) => {
      if (!still()) return;
      if (message.t === 'stop') return end('page');
      if (message.t === 'ping') return link.send({ t: 'pong' });
      if (typeof message.t === 'string' && DONE.includes(message.t)) moved();
      try {
        desk?.came(message);
      } catch {
        // The chats could not be read: the page asks again.
      }
    },
    down: (why, error) => end(why, error),
  });

  return {
    now: () => now,
    onChange: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    typed: (typed) => {
      if (now.stage !== 'number' || !still()) return;
      if (typed.trim() !== shownNumber) return end('number');
      moved();
      choose();
    },
    show: (picked, readOnly) => {
      if (now.stage !== 'choosing' || picked.length === 0 || !still()) return;
      moved();
      desk = pcDesk(source, picked, {
        tell: (message) => link.send(message),
        id,
        readOnly,
        changed: () => {
          if (!over()) set(sum());
        },
      });
      showing(wait.most);
      set({ stage: 'on', readOnly, since: Date.now() });
      const look = () => {
        if (!still()) return;
        try {
          desk?.look();
        } catch {
          // The chats could not be read this time: the next look tries again.
        }
      };
      look();
      if (!over()) looks = setInterval(look, wait.look);
    },
    readOnly: (on) => {
      if (now.stage !== 'on' || !still()) return;
      set({ readOnly: on });
      desk?.readOnly(on);
    },
    stop: (why = 'stopped') => end(why),
  };
}
