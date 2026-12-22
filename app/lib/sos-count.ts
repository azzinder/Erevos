// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Place } from './chat-parts';
import { waitingSender, type WaitingSender } from './receiver';
import { PLACE_GRACE, sosContacts, type SosSettings } from './sos';
import { sendSos, sosWaits } from './sos-run';
import { spaceChats, spaceChatsNow, type SpaceChats } from './space-chats';

/** How long a space closing waits for an SOS going at most (sosBeforeClose). */
export const SOS_CLOSE_WAIT = 15_000;

// The SOS's count (app/sos.tsx), kept here rather than on its screen: once pressed, only Cancel
// stops it. Leaving the screen does not; Erevos going away from the front, or its space closing
// (locked, say), sends it at once, with where the phone is if it was found by then, as one in
// danger may press it and put the phone away. The space waits for it before it closes
// (sosBeforeClose, app/_layout.tsx), a few seconds at most, so it goes the way this space's
// messages go, Tor and all. Its chats are taken as it is pressed, with where this phone's queue is
// then (lib/receiver.ts waitingSender), for a space that closes without waiting: that one goes
// only nearby, by LoRa or SMS, never to a server, as Tor is left as the space closes.
// Where the phone is is only looked at here, never asked for: Android's question pauses Erevos as
// if it went away from the front. The SOS screen asks as «With where I am» is chosen.

/**
 * What the count needs of the phone, given as Erevos starts (app/_layout.tsx), as react-native is
 * not to be imported here: where the phone is, looked at only (lib/place.ts findPlace(false)), and
 * Erevos going away from the front (AppState). Checks give their own, with the space's chats.
 */
export type SosWays = {
  canPlace: boolean;
  findPlace(): Promise<Place | null>;
  stopPlace(): void;
  onAway(away: () => void): { remove(): void };
  chats(): Promise<SpaceChats>;
  open(): SpaceChats | null;
  sender(chats: SpaceChats, server: boolean): WaitingSender;
};

let ways: SosWays = {
  canPlace: false,
  findPlace: () => Promise.resolve(null),
  stopPlace: () => undefined,
  onAway: () => ({ remove: () => undefined }),
  chats: spaceChats,
  open: spaceChatsNow,
  sender: waitingSender,
};

/** Gives the count what it needs of the phone. */
export function setSosWays(given: Partial<SosWays>): void {
  ways = { ...ways, ...given };
}

/** How often how many of an SOS's messages still wait is looked at again, while its screen says so. */
export const SOS_LOOK = 2_000;

/**
 * How an SOS went: the contacts it left this phone for (`count`), those it still waits on this phone
 * for (`waits`), whether where the phone is went with it, and what the phone said when it could not
 * write it down (`unsaved`): that waits only while Erevos runs.
 */
export type SosSent = { count: number; waits: number; place: boolean; unsaved: string };

/** What the SOS's screen shows: the seconds left, null with no count; and how the last one went. */
export type SosCount = { left: number | null; sent: SosSent | null; error: string; cancelled: boolean };

const IDLE: SosCount = { left: null, sent: null, error: '', cancelled: false };

let shown: SosCount = IDLE;
const listeners = new Set<(count: SosCount) => void>();

type Run = {
  settings: SosSettings;
  chats: SpaceChats;
  send: WaitingSender;
  // Where the phone is, looked for from the press: found, not found (null), or still looked for (undefined).
  found: Place | null | undefined;
  looking: Promise<void> | null;
  tick: ReturnType<typeof setInterval> | null;
  away: { remove(): void } | null;
};
let run: Run | null = null;
// The SOS going, till it went or failed.
let going: Promise<void> | null = null;
// The one going by the space's server, stopped as the space closes.
let byServer: WaitingSender | null = null;
// Counts the spaces closed: how an SOS went is not shown once its space closed.
let closed = 0;

function show(next: SosCount): void {
  shown = next;
  for (const listener of listeners) listener(shown);
}

/** How the SOS's count is now. */
export const sosCount = (): SosCount => shown;

/** Calls `listener` as the count changes. Says how to stop. */
export function onSosCount(listener: (count: SosCount) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Starts the count of `settings`, `wait` seconds, with the space's chats as they are now. False
 * when none of the contacts chosen can get it. One running goes on as it is.
 */
export async function startSos(settings: SosSettings): Promise<boolean> {
  if (run) return true;
  const chats = await ways.chats();
  if (sosContacts(settings, chats.e2e.contacts()).length === 0) return false;
  const started: Run = { settings, chats, send: ways.sender(chats, false), found: undefined, looking: null, tick: null, away: null };
  run = started;
  if (settings.place && ways.canPlace) {
    started.looking = ways.findPlace().then(
      (place) => {
        started.found = place;
      },
      () => {
        started.found = null;
      },
    );
  }
  let left: number = settings.wait;
  show({ ...IDLE, left });
  started.tick = setInterval(() => {
    left -= 1;
    if (left > 0) show({ ...IDLE, left });
    else void go(started, true);
  }, 1000);
  // Erevos going away from the front sends it at once.
  started.away = ways.onAway(() => void sosNow());
  return true;
}

/** Stops the count: nothing goes. */
export function cancelSos(): void {
  const stopped = run;
  if (!stopped) return;
  run = null;
  end(stopped);
  ways.stopPlace();
  show({ ...IDLE, cancelled: true });
}

/**
 * A count running goes now, without waiting more for where the phone is: as Erevos goes away from
 * the front, or its space closes. Resolves once the SOS going went, or failed.
 */
export function sosNow(): Promise<void> {
  if (run) void go(run, false);
  return going ?? Promise.resolve();
}

/**
 * As the space is about to close: a count running goes now, and this waits till it went, for
 * SOS_CLOSE_WAIT at most, so it goes while the space's ways (Tor, its server) are still there.
 */
export function sosBeforeClose(wait = SOS_CLOSE_WAIT): Promise<void> {
  if (!run && !going) return Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([sosNow(), new Promise<void>((resolve) => (timer = setTimeout(resolve, wait)))]).finally(() => clearTimeout(timer));
}

/**
 * As the space closes: a count still running goes now, with what it took as it was pressed, and
 * nothing of how it went is kept to show, as the next space to open is maybe another.
 */
export function sosClosed(): void {
  byServer?.stop?.();
  byServer = null;
  if (run) void go(run, false, true);
  closed += 1;
  show(IDLE);
}

function end(it: Run): void {
  if (it.tick) clearInterval(it.tick);
  it.tick = null;
  it.away?.remove();
  it.away = null;
}

// `closing`: as the space closes, its ways going with it: never by its server, whatever is open still.
function go(it: Run, wait: boolean, closing = false): Promise<void> {
  if (run !== it) return going ?? Promise.resolve();
  run = null;
  end(it);
  const sending = goes(it, wait, closing).finally(() => {
    if (going === sending) going = null;
  });
  going = sending;
  return sending;
}

async function goes(it: Run, wait: boolean, closing: boolean): Promise<void> {
  const round = closed;
  show({ ...IDLE, left: 0 });
  const asked = !!it.looking;
  // Where the phone is, if it is found within a few seconds more; else it goes without.
  if (wait && it.looking && it.found === undefined) await Promise.race([it.looking, new Promise((resolve) => setTimeout(resolve, PLACE_GRACE))]);
  if (it.found === undefined) ways.stopPlace();
  const place = it.found ?? null;
  // With the space still open, from where its queue is now; else as it was at the press.
  const send = !closing && ways.open() === it.chats ? (byServer = ways.sender(it.chats, true)) : it.send;
  try {
    const { tags, failed } = await sendSos(it.settings, place, asked, it.chats, send);
    if (round === closed) showSent(it.chats, tags, !!place, failed ? said(failed) : '');
  } catch (error) {
    if (round === closed) show({ ...IDLE, error: said(error) });
  }
}

const said = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Says how the SOS went, by what still waits in its chats: in danger, «sent» must never be said of
// one that did not leave this phone. While some of it waits, that is looked at again, so the screen
// says when it left; until something else is to show there (another count, the space closed).
function showSent(chats: SpaceChats, tags: string[], place: boolean, unsaved: string): void {
  const waits = sosWaits(chats, tags);
  if (shown.sent?.waits !== waits) show({ ...IDLE, sent: { count: tags.length - waits, waits, place, unsaved } });
  if (waits === 0) return;
  const now = shown;
  const timer = setTimeout(() => {
    if (shown === now) showSent(chats, tags, place, unsaved);
  }, SOS_LOOK);
  // Never what keeps Node going, in the checks.
  (timer as unknown as { unref?: () => void }).unref?.();
}

/** Forgets how the last one went, as its screen closes. */
export function sosSeen(): void {
  if (!run) show(IDLE);
}
