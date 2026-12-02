// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';

// What a chat's Details say while it gets its encrypted conversation going again by itself
// (lib/e2e.ts startAnew, startAgainBroken, keysOffers): what is still to happen on this phone, or
// when it last started a conversation or gave its newest prekeys, for a day after. So a chat that
// stays at one tick shows where it stopped, on each of the two phones. Nothing otherwise.

/** How long after the last start or the last prekeys given the line still shows. */
export const HEAL_SHOWN = 24 * 3600 * 1000;

/** What of a contact (lock/e2e-data.ts Contact) the line is drawn from. */
export type Healing = { anewDue?: number; first?: string; renew?: string; offer?: number; restartedAt?: number; offeredAt?: number };

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (at: number) => {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** The line for a chat, or '' when nothing is going on in it. */
export function healLine(chat: Healing, now = Date.now()): string {
  if (chat.anewDue !== undefined) return t('A new encrypted conversation is due in this chat and has not started yet.');
  if (chat.first || chat.renew) return t('A new encrypted conversation started in this chat. Its first message has not reached the server yet.');
  if (chat.offer !== undefined) return t('This phone is about to give the other its newest keys, for a new encrypted conversation.');
  const lately = (at: number | undefined) => (at !== undefined && at > 0 && at <= now && now - at < HEAL_SHOWN ? clock(at) : '');
  const started = lately(chat.restartedAt);
  const given = lately(chat.offeredAt);
  if (started && given) return t('This phone started a new encrypted conversation at {started} and gave the other its newest keys at {given}. If messages still stay at one tick (✓), the other phone has not answered yet.', { started, given });
  if (started) return t('This phone started a new encrypted conversation at {started}. If messages still stay at one tick (✓), the other phone has not answered in it yet.', { started });
  if (given) return t('This phone gave the other its newest keys at {given}. If messages still stay at one tick (✓), the other phone has not started a new conversation with them yet.', { given });
  return '';
}
