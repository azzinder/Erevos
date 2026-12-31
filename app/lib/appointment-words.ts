// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Appointment } from './appointment';
import type { Poll } from './chat-parts';
import { locale, t } from './i18n';
import { laterDay, laterLabel } from './later';

// An appointment in words (lib/appointment.ts): when it is, and the question an Erevos from before
// shows in its place, with the time as its sender's clock shows it.

export const newAppointmentId = (): string => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');

export function clockOf(at: number): string {
  const d = new Date(at);
  try {
    return d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  } catch {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

/** When it is, on one line: the day alone for a whole day; else from when until when. */
export function whenWords(at: number, long: number, allDay: boolean): string {
  if (allDay) return long > 1440 ? `${laterDay(at)} – ${laterDay(new Date(at).setDate(new Date(at).getDate() + Math.round(long / 1440) - 1))}` : laterDay(at);
  return long > 0 ? `${laterLabel(at)} – ${clockOf(at + long * 60_000)}` : laterLabel(at);
}

/** The appointment as the poll that carries it. */
export function appointmentPoll(w: Appointment): Poll {
  const when = whenWords(w.at, w.l, !!w.a);
  const q = `📅 ${w.t} · ${w.o !== undefined ? t('New time: {when}', { when }) : when}${w.p ? ` · ${w.p}` : ''}`;
  return { q: q.slice(0, 300), o: [t('Yes'), t('No')], w };
}
