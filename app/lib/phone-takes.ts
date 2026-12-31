// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';

// Whether a contact's phone takes this chat's messages (#227): said from what this phone has
// anyway. A message of ours that reached the server waits there until their phone takes it, and
// their phone then says it came (a mark, lib/e2e.ts `got`), saying too whether its Erevos showed
// (`on`). So this phone knows since when the server holds one of ours with no such word
// (Contact.unheard), when such word last came (Contact.gotAt), and when it last came from an Erevos
// that did not show (Contact.gotAway): their phone took a message in the background.
//
// Nothing is asked of the server, which knows no more (only that the queue was not read, never
// why), and nothing new goes to the contact. When their phone gave a sign (word that a message
// came, its Erevos open or closed then) is said only where "last seen" shows between the two
// (lib/last-seen.ts), as that time is: with it off either way, the chat still says that ours wait,
// of a phone that said before that a message came, but no time of their phone, and nothing of the
// background. A chat that appears offline, either way, shows nothing: one who appears offline sends no
// marks until they write, so its phone may have taken what this phone still counts as waiting, and
// what is said never says more than that no word came. Only the phone that holds the account knows
// any of it: a linked device is shown none (E2E.takesOf).

/** How long a message of ours stays at the server, with no word of having come, before the chat says so. */
export const TAKES_AFTER = 10 * 60_000;

/** What this phone knows of a contact's phone (E2E.takesOf), times in ms, 0 for none. */
export type TakesFacts = {
  /** "Last seen" shows between the two: when their Erevos was open, and whether it did when word came, may be said. */
  shows: boolean;
  /** Since when the server holds the oldest of ours with no word of having come. */
  unheard: number;
  /** The wait (`unheard`) the chat's line was put away at (✕), kept with the contact; 0 for none. */
  put: number;
  /** Word that one of ours reached them or was read has come before: that only, never when. */
  heard: boolean;
  /** When word last came that one of ours reached them or was read; 0 where that does not show. */
  gotAt: number;
  /** The same, of word that came while their Erevos did not show; 0 where that does not show. */
  gotAway: number;
  /** When their Erevos was last open, as they said; 0 where that does not show. */
  seenAt: number;
};

/**
 * Whether their phone takes messages in the background, as far as this phone knows: `yes`, it took
 * one at `at` with its Erevos closed; `no`, ours wait at the server and it gave no sign since
 * `since` (0: none ever); `hidden`, it does not show between the two; `unknown`, not seen yet.
 */
export type Takes = { kind: 'yes'; at: number } | { kind: 'no'; since: number } | { kind: 'hidden' } | { kind: 'unknown' };

/** Since when ours wait at the server long enough for the chat to say so (ms), or 0: none waits, or not TAKES_AFTER yet. */
export function waitsSince(facts: TakesFacts | null, now = Date.now()): number {
  if (!facts || facts.unheard <= 0 || facts.unheard > now || now - facts.unheard < TAKES_AFTER) return 0;
  return facts.unheard;
}

/**
 * Whether the chat says, over where one writes, that their phone does not seem to have taken them:
 * they wait long enough (waitsSince), and their phone is one that says when messages come, having
 * said so before (`heard`), or showing its "last seen". One that never said any is told nothing of,
 * as a chat that appears offline says none. Not once the line was put away for this wait, until a
 * newer message waits: kept with the contact (`facts.put`, E2E.putTakes), and, until that is
 * saved, as the screen that closed it says (`put`: the `unheard` it was closed at).
 */
export function saysWaiting(facts: TakesFacts | null, now = Date.now(), put = 0): boolean {
  const since = waitsSince(facts, now);
  return since > 0 && (facts!.heard || facts!.shows) && since !== put && since !== facts!.put;
}

/** When their phone last gave any sign this phone may say: word that a message came, or its Erevos open; 0 for none, or where that does not show. */
export function lastSign(facts: TakesFacts): number {
  return facts.shows ? Math.max(facts.gotAt, facts.seenAt) : 0;
}

/** How long with no sign of them before the chat says so by itself; as long as the server keeps what waits. */
export const QUIET_DAYS = 14;
const DAY = 24 * 3600_000;

/**
 * For how many whole days there was no sign of them, once QUIET_DAYS have passed; 0 before that, and
 * where "last seen" does not show between the two, as no time of theirs is said there. Only a line in
 * the chat, never a notice: it says what this phone knows, not that something is wrong.
 */
export function quietDays(facts: TakesFacts | null, now = Date.now()): number {
  const sign = facts ? lastSign(facts) : 0;
  if (sign <= 0 || sign > now) return 0;
  const days = Math.floor((now - sign) / DAY);
  return days >= QUIET_DAYS ? days : 0;
}

/** Ours waited past what the server keeps: it has let go of the oldest, which must be sent again. */
export const letGo = (facts: TakesFacts, now = Date.now()): boolean => facts.unheard > 0 && facts.unheard <= now - QUIET_DAYS * DAY;

/** What a chat's details say of their phone in the background. */
export function takes(facts: TakesFacts | null, now = Date.now()): Takes {
  if (!facts || !facts.shows) return { kind: 'hidden' };
  if (waitsSince(facts, now) > 0) return { kind: 'no', since: lastSign(facts) };
  if (facts.gotAway > 0) return { kind: 'yes', at: facts.gotAway };
  return { kind: 'unknown' };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** A time in words: today, yesterday or the date, with the hour (never later than now). */
export function whenText(at: number, now = Date.now()): string {
  const d = new Date(Math.min(at, now));
  const today = new Date(now);
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (d.toDateString() === today.toDateString()) return t('today at {time}', { time });
  if (d.toDateString() === new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1).toDateString()) return t('yesterday at {time}', { time });
  const date = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`;
  return t('{date} at {time}', { date, time });
}

/** The value of the row in a chat's details. */
export function takesValue(state: Takes, now = Date.now()): string {
  if (state.kind === 'yes') return t('Yes · took a message {when} with Erevos closed', { when: whenText(state.at, now) });
  if (state.kind === 'no') return state.since > 0 ? t('Not since {when}', { when: whenText(state.since, now) }) : t('Not yet');
  if (state.kind === 'hidden') return t('Does not show');
  return t('Nothing seen yet');
}

/**
 * The second line of what the chat says over where one writes while ours wait: since when their
 * phone gave no sign, where "last seen" shows between the two; with it off either way, no time.
 */
export function waitingSays(facts: TakesFacts, now = Date.now()): string {
  if (letGo(facts, now)) return t('The server keeps them {n} days at most: those sent before that must be sent again.', { n: QUIET_DAYS });
  if (!facts.shows) return t('Tap to see why.');
  const sign = lastSign(facts);
  return sign > 0 ? t('No sign from it since {when}. See why.', { when: whenText(sign, now) }) : t('No sign from it yet. See why.');
}
