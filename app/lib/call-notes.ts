// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { callNow } from './call';
import type { CallSignal } from './call-signal';
import { noteAt, notePlace, type LogMore } from './debug-log';

// When the signals that start a call left this phone and when they came, in the log for testing
// (lib/debug-log.ts, #265): with the logs of both phones for one call, where its seconds went shows.
// Only of the space's own calls (lib/space-calls.ts), as the rest the log says of calls
// (lib/debug-log-events.ts): a hidden contact's are never noted. Never who, nor which call.

const NOTED: ReadonlySet<CallSignal['kind']> = new Set<CallSignal['kind']>(['offer', 'ringing', 'answer']);

/**
 * Sends `signal` with `send`, and notes it ready, then gone, by which way and after how long, or not
 * gone. What goes and what fails is as without it. One still on its way has its first line alone.
 */
export async function sendNoted(signal: CallSignal, send: () => Promise<string>): Promise<void> {
  if (!NOTED.has(signal.kind)) {
    await send();
    return;
  }
  const place = notePlace();
  const began = Date.now();
  const say = (what: string, more?: LogMore) => noteAt(place, 'call', `${signal.kind}-${what}`, more);
  say('ready');
  try {
    const way = await send();
    say('went', { way, ms: Date.now() - began });
  } catch (error) {
    say('not-went', { ms: Date.now() - began });
    throw error;
  }
}

/** Notes that a contact's `signal` was read here; an offer, with how long ago its phone says it made it (`age`, ms, as far as the two clocks agree). */
export function noteCame(signal: CallSignal): void {
  if (!NOTED.has(signal.kind)) return;
  noteAt(notePlace(), 'call', `${signal.kind}-came`, signal.kind === 'offer' ? { age: callNow() - signal.at } : undefined);
}
