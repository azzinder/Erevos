// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { History } from '../lock/history';
import { newTag, WAITING } from '../lock/history';
import { placeWords, type Place } from './chat-parts';
import { t } from './i18n';
import { isSafetyHours, onOwnerTouched, ownerLooks, safetyDue } from './safety';
import { secureGet, secureSet } from './secure';

// The person-in-danger switch (Settings → Privacy and security → Person-in-danger switch, app/dead-switch.tsx):
// a safety message (lib/safety.ts) to several contacts at once. Each is an ordinary safety message
// of its chat, sealed once and held by the server, which sends it by itself unless the owner opens
// Erevos before its time: each time they do, it is put off as many hours again. It shows in each
// chat as one, and is deleted there or from its screen. With it, where the phone was as it was set,
// if the owner wants.
//
// And, if the owner wants, this phone wipes itself too (lib/panic.ts wipeNow) when Erevos was not
// opened past its password for a time chosen: checked as Erevos starts, before its password (app/_layout.tsx).
// What says when is kept outside the spaces, as it is read before any opens; every space puts it
// off alike as its owner looks, whichever set it, so it says nothing of which spaces are used. It
// goes neither into backups nor to another phone: a phone restored or moved to starts without it.

/** The most contacts it goes to. */
export const MAX_DEAD_CONTACTS = 10;
/** The longest words, letters. */
export const MAX_DEAD_WORDS = 500;

/** The hours after which this phone wipes itself, Erevos not opened: a day at the least. */
export const DEAD_WIPE_HOURS = [24, 48, 72, 168] as const;

const HOUR = 3_600_000;

/** The usual words, when the owner leaves them empty. */
export const usualDeadWords = (hours: number) =>
  t('I could not open Erevos for {hours} hours, so this went by itself. Please check on me.', { hours });

/** Its words: the owner's or the usual ones, with where the phone was as words too. */
export function deadText(words: string, hours: number, place: Place | null): string {
  const said = words.trim() || usualDeadWords(hours);
  return place ? `${said}\n${t('Where I was as I set this: {place}', { place: placeWords(place) })}` : said;
}

/**
 * Keeps a safety message of `hours` in each chat of `to`, waiting, with `place`: they go to the
 * server as a way is open (lib/waiting.ts holdLater), and from there at their time. Says their tags.
 */
export async function keepDeadSwitch(history: Pick<History, 'add'>, to: string[], text: string, hours: number, place: Place | null, now = Date.now()): Promise<string[]> {
  if (!isSafetyHours(hours)) throw new Error('hours');
  const tags: string[] = [];
  for (const identity of to) {
    const tag = newTag();
    await history.add({ peer: `contact:${identity}`, text, mine: true, at: safetyDue(hours, now), tag, mark: WAITING, safety: hours, ...(place ? { place } : {}) });
    tags.push(tag);
  }
  return tags;
}

// When this phone wipes itself, and after how many hours unopened: kept outside the spaces.
export const DEAD_WIPE_KEY = 'erevos.dead-wipe';

type Wipe = { at: number; hours: number };

async function readWipe(): Promise<Wipe | null> {
  try {
    const raw = await secureGet(DEAD_WIPE_KEY);
    const kept = raw ? (JSON.parse(raw) as Partial<Wipe>) : null;
    if (!kept || typeof kept.at !== 'number' || typeof kept.hours !== 'number' || !(DEAD_WIPE_HOURS as readonly number[]).includes(kept.hours)) return null;
    return { at: kept.at, hours: kept.hours };
  } catch {
    return null;
  }
}

/** After how many hours unopened this phone wipes itself, or 0 when it does not. */
export async function deadWipeHours(): Promise<number> {
  return (await readWipe())?.hours ?? 0;
}

// Each change of the wipe's time, one after the other: a putting off that read the time before the
// owner turned it off cannot write it back after (#4 of the 12-20 review).
let changes: Promise<unknown> = Promise.resolve();
function inTurn<T>(change: () => Promise<T>): Promise<T> {
  const next = changes.then(change, change);
  changes = next.catch(() => undefined);
  return next;
}

/** Sets after how many hours unopened this phone wipes itself, from `now`; 0 turns it off. */
export function setDeadWipe(hours: number, now = Date.now()): Promise<void> {
  if (hours && !(DEAD_WIPE_HOURS as readonly number[]).includes(hours)) return Promise.reject(new Error('hours'));
  return inTurn(() => secureSet(DEAD_WIPE_KEY, hours ? JSON.stringify({ at: now + hours * HOUR, hours }) : ''));
}

/** The owner looks (lib/safety.ts ownerLooks), in whichever space: the wipe is put off as many hours again from `now`. */
export function deadWipeLooked(now = Date.now()): Promise<void> {
  return inTurn(async () => {
    const wipe = await readWipe();
    if (!wipe) return;
    const left = wipe.at - now;
    // Put off at most every REWRITE_AFTER, so by that much more each time: the hours set are the
    // least before a wipe, counted from the owner's last look, never less (#4 of the 12-20
    // review). At once when less than the hours set are left, and when its time is further than
    // they and REWRITE_AFTER, the phone's clock having gone back.
    if (left < wipe.hours * HOUR || left > wipe.hours * HOUR + REWRITE_AFTER)
      await secureSet(DEAD_WIPE_KEY, JSON.stringify({ at: now + wipe.hours * HOUR + REWRITE_AFTER, hours: wipe.hours }));
  });
}

// Put off at most this often: not with every look.
const REWRITE_AFTER = 10 * 60_000;

// As the owner touches the screen, clicks or types past the password, the wipe is put off then,
// whether anything is sent or not: on a plane, on a mountain, or with the server down for days, a
// phone opened and only read is not wiped (FABLE! 2 φ1). The stored time is read at most once a
// minute for it.
let lastTouchLook = 0;
export function deadWipeTouched(now: number, looks: (now: number) => boolean = ownerLooks): Promise<void> | null {
  if (now - lastTouchLook < 60_000 && now >= lastTouchLook) return null;
  if (!looks(now)) return null;
  lastTouchLook = now;
  return deadWipeLooked(now).catch(() => undefined);
}
onOwnerTouched((now) => void deadWipeTouched(now));

/** Whether this phone is to wipe itself now: Erevos was not opened for the hours set. */
// It only reads, so it waits for no change under way: storage that hangs never holds Erevos's start.
export async function deadWipeDue(now = Date.now()): Promise<boolean> {
  const wipe = await readWipe();
  return !!wipe && now >= wipe.at;
}
