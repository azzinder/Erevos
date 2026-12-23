// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { FileMissingError } from './attachments';
import { t } from './i18n';
import { laterLabel } from './later';
import { NoWayError, TooLargeForSlowWayError, TooLargeForSmsError } from './nearby';
import { CannotHoldError, isDayFull, isQueueFull, isQueueNotFound, isServerFailed, isUnreachableNext, RelayError, RelayKeyError, RelayTokenError, RelayUnreachableError, SpaceStoppedError } from './relay';
import { vpnHolds } from './vpn-now';

// Why what waits (lib/waiting.ts) still waits: what stopped its last try, said under it in the
// chat (components/chat-thread-lines.tsx), so a photo that waits for hours says what holds it.
// Kept by the message's tag, in memory only, hidden chats' too: nothing of it is written on the
// phone or in the log, and it says a kind of failure and a time, never an address or a name.
// Forgotten once the message went, and with Erevos: then the next try says it anew.

/** What stopped a try. */
export type WhyKind =
  | 'late' | 'lost' | 'unreachable' | 'vpn' | 'tor' | 'nostr' | 'theirs' | 'inbox-full' | 'files-full' | 'day-full'
  | 'server-failed' | 'inbox-gone' | 'key' | 'token' | 'stopped' | 'refused' | 'cannot-hold' | 'no-way' | 'lora' | 'sms'
  | 'gone' | 'other';

/** The last try's failure, `at` when, with how much of a file the server had by then; or, never
 *  tried since Erevos started, that nothing could take it (`untried`) or that one before it, to
 *  the same contact, goes first (`behind`). */
export type Why = Failed | { kind: 'untried' | 'behind' };
type Failed = { kind: WhyKind; at: number; done?: number; count?: number };

/** How far a try came: while a file goes up, how many of its pieces the server has. */
export type Step = { file?: { done: number; count: number } };

/** The sound of a voice message is not on this phone any more. */
export class SoundGoneError extends Error {
  constructor() {
    super(t("This voice message's sound is gone."));
  }
}

const whys = new Map<string, Why>();
// More than anyone has waiting; the oldest told goes, as of messages deleted while they waited.
const MOST = 1000;
const listeners = new Set<() => void>();

function keep(tag: string, why: Why): void {
  whys.delete(tag);
  whys.set(tag, why);
  if (whys.size > MOST) whys.delete(whys.keys().next().value as string);
  listeners.forEach((listener) => listener());
}

/** What stopped a try, by what it threw and how far it came. */
export function kindOf(error: unknown, step: Step = {}): WhyKind {
  if (error instanceof TooLargeForSlowWayError) return error instanceof TooLargeForSmsError ? 'sms' : 'lora';
  if (error instanceof NoWayError) return 'no-way';
  if (error instanceof FileMissingError || error instanceof SoundGoneError) return 'gone';
  if (error instanceof SpaceStoppedError) return 'stopped';
  if (error instanceof RelayKeyError) return 'key';
  if (error instanceof RelayTokenError && error.sure) return 'token';
  if (error instanceof CannotHoldError) return 'cannot-hold';
  // With the app's VPN down and nothing let out without it, that is why nothing answers.
  if (error instanceof RelayUnreachableError) return vpnHolds() ? 'vpn' : (error.how ?? 'unreachable');
  if (error instanceof RelayError) {
    // A connection that ended while a piece went up (lib/relay.ts cutOnFile).
    if (error.ended) return kindOf(error.ended, step);
    if (isDayFull(error)) return 'day-full';
    if (isQueueFull(error)) return step.file ? 'files-full' : 'inbox-full';
    if (isServerFailed(error)) return 'server-failed';
    if (isUnreachableNext(error)) return 'theirs';
    if (isQueueNotFound(error) && !step.file) return 'inbox-gone';
    return 'refused';
  }
  return 'other';
}

/** A try of the message with `tag` failed. */
export function tryFailed(tag: string, error: unknown, step: Step = {}, at = Date.now()): void {
  keep(tag, { kind: kindOf(error, step), at, ...(step.file && step.file.count > 1 ? step.file : {}) });
}

/** The message with `tag` was passed over with no try. What its last try said stays, if any. */
export function passedOver(tag: string, kind: 'untried' | 'behind'): void {
  const now = whys.get(tag);
  if (now && ('at' in now || now.kind === kind)) return;
  keep(tag, { kind });
}

/** The message with `tag` went, or was deleted. */
export function forgetWhy(tag: string): void {
  if (whys.delete(tag)) listeners.forEach((listener) => listener());
}

/** Why the message with `tag` still waits, or null when nothing is known of it. */
export function whyWaits(tag: string): Why | null {
  return whys.get(tag) ?? null;
}

/** Calls `listener` each time one of them changes. Returns how to stop. */
export function onWhy(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function reasonOf(kind: WhyKind): string {
  switch (kind) {
    case 'late': return t('the server did not answer in time');
    case 'lost': return t('the connection was lost');
    case 'unreachable': return t('the server could not be reached');
    case 'vpn': return t('the VPN of the app was not up');
    case 'tor': return t('it could not go through Tor');
    case 'nostr': return t('no Nostr server took it');
    case 'theirs': return t('your server could not reach theirs');
    case 'inbox-full': return t('too many messages already wait for them on the server');
    case 'files-full': return t('the server has no room for files now');
    case 'day-full': return t('your free place on the server used all it may today');
    case 'server-failed': return t('the server could not keep it');
    case 'inbox-gone': return t('the server no longer has the place where they receive');
    case 'key': return t('the server did not prove its key');
    case 'token': return t('the server did not let this phone in');
    case 'stopped': return t('this space is stopped');
    case 'refused': return t('the server refused it');
    case 'cannot-hold': return t('the server cannot keep messages for later');
    case 'no-way': return t('nothing could take it');
    case 'lora': return t('it is too much for LoRa');
    case 'sms': return t('it is too much for SMS');
    case 'gone': return t('its file is not on this phone any more');
    case 'other': return t('something went wrong on this phone');
  }
}

/** Why it waits, in words, as the line under it says. */
export function whyLine(why: Why, now = Date.now()): string {
  if (why.kind === 'untried') return t('Not tried yet since Erevos opened');
  if (why.kind === 'behind') return t('An earlier message to them goes first');
  const { kind, at, done = 0, count } = why as Failed;
  const day = new Date(at);
  const when = day.toDateString() === new Date(now).toDateString() ? `${String(day.getHours()).padStart(2, '0')}:${String(day.getMinutes()).padStart(2, '0')}` : laterLabel(at);
  const reason = reasonOf(kind);
  return count
    ? t('Last try {when}: {reason}, with {done} of {count} pieces sent', { when, reason, done, count })
    : t('Last try {when}: {reason}', { when, reason });
}
