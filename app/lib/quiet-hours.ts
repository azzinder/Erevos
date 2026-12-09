// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Quiet hours (#145 Ο): from one time of the day to another, by the phone's clock, a message makes
// no sound: its notice shows, quietly, unless its chat is urgent or important (lock/chat-notify.ts).
// Calls ring as ever. Kept on this phone, for all its spaces, as the messages notice is (lib/background.ts).

/** From and to, minutes after midnight; from later than to runs over midnight. */
export type QuietHours = { from: number; to: number };

/** The ones offered, as the settings show them. */
export const QUIET_CHOICES: readonly QuietHours[] = [
  { from: 22 * 60, to: 7 * 60 },
  { from: 23 * 60, to: 7 * 60 },
  { from: 0, to: 8 * 60 },
];

const isMinute = (n: number) => Number.isInteger(n) && n >= 0 && n < 24 * 60;

/** The hours as kept, "from-to" in minutes, or null for none (or what is not that). */
export function readQuietHours(text: string | null): QuietHours | null {
  const m = /^(\d{1,4})-(\d{1,4})$/.exec(text ?? '');
  if (!m) return null;
  const from = Number(m[1]);
  const to = Number(m[2]);
  return isMinute(from) && isMinute(to) && from !== to ? { from, to } : null;
}

/** Whether `at` is in the quiet hours. */
export function inQuietHours(hours: QuietHours | null, at: Date): boolean {
  if (!hours) return false;
  const now = at.getHours() * 60 + at.getMinutes();
  return hours.from < hours.to ? now >= hours.from && now < hours.to : now >= hours.from || now < hours.to;
}

/** 22:00–07:00. */
export function quietLabel(hours: QuietHours): string {
  const hm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  return `${hm(hours.from)}–${hm(hours.to)}`;
}
