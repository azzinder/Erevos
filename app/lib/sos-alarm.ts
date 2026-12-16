// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { device } from '../modules/erevos-device';
import { alarmIdOf, forgetAlarmIds } from './alarm-ids';
import { t } from './i18n';

// An SOS that came in a contact's chat (lib/sos.ts, lib/receiver.ts): its notice sounds as an alarm
// and vibrates, on the channel of the outings' alarms (LivePlace.kt), which goes through Do Not
// Disturb where the owner lets it in Android's settings, and is heard with the ringer silent, as
// an alarm clock is. Locked, the screen shows only that someone needs the owner, never who or
// what. Never for hidden chats' contacts, whose messages make no sound of their own: an alarm
// would show they are there.

/** How long after it was sent an SOS still sounds as an alarm: one that comes later is only a message. */
export const SOS_ALARM_WITHIN = 24 * 3_600_000;

/** Whether an SOS sent at `sent` still sounds, at `now`. */
export const sosSounds = (sent: number, now = Date.now()) => now - sent < SOS_ALARM_WITHIN;

/** How often one contact's SOS sounds as an alarm at most: more within it are messages only. */
export const SOS_ALARM_EVERY = 60_000;

const sounded = new Map<string, number>();

/** Whether an SOS from `identity` sounds now, as none of theirs did within SOS_ALARM_EVERY; it counts as sounded. */
export function sosRings(identity: string, now = Date.now()): boolean {
  const last = sounded.get(identity);
  if (last !== undefined && now - last < SOS_ALARM_EVERY) return false;
  sounded.set(identity, now);
  return true;
}

/** Sounds the alarm of an SOS from `name`, with its words: once a minute at most for each contact. */
export function sosCame(identity: string, name: string, text: string, now = Date.now()): void {
  if (!sosRings(identity, now)) return;
  try {
    device?.outingAlarm?.(alarmIdOf(`chat-sos:${identity}`), t('SOS from {name}', { name }), text, t('Erevos: someone needs you'), true);
  } catch {
    // A build from before the notice: the message's own notice alone.
  }
}

/** Forgets whose SOS sounded and the notices' ids, as the space closes: none of its contacts stays in memory. */
export function forgetSosAlarms(): void {
  sounded.clear();
  forgetAlarmIds();
}

/** Makes the alarms' channel ahead, so the owner can let it through Do Not Disturb before any SOS comes. */
export function prepareSosAlarm(): void {
  try {
    device?.sosAlarmChannel?.(t('Erevos: someone needs you'));
  } catch {
    // A build from before it: the channel is made with the first alarm.
  }
}
