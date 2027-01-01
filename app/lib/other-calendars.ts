// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { changeCalendars, loadCalendars, newNoteId, type NotesPlace } from '../lock/myself-data';
import { device, type PhoneCalendar } from '../modules/erevos-device';
import type { AgendaItem } from './agenda';
import { calendarUrl, linkName, type Calendars } from './calendar-links';
import { t } from './i18n';
import { CALENDAR_BYTES, calendarTimes, readCalendar, type CalendarEvent } from './ics-calendar';
import { netHttp, type Http } from './net-http';
import { phoneFound, type Found } from './calendar-found';

// The other calendars the Agenda shows (components/agenda.tsx), his choice of 12-31: read only.
// Google's, Samsung's and any other on the phone come from Android's own calendars
// (PhoneCalendars.kt), as soon as a change reaches the phone; one behind a share link, as Proton's,
// is asked of its server each time the Agenda opens and with Refresh, through Tor as the space's
// Tor way says. Nothing is ever written to them, and what is read is held only while the Agenda is
// open: only which calendars show is kept, and a link, sealed beside the notes. A calendar that did
// not answer is said so, and what it said before stays shown, never taken for empty.

export type { Found } from './calendar-found';
export type { PhoneCalendar };

/** Whether this build can read the phone's calendars. */
export const hasPhoneCalendars = (): boolean => !!device?.calendars && !!device.calendarTimes;

/** The calendars on the phone, those its own calendar app shows first. */
export async function phoneCalendars(): Promise<PhoneCalendar[]> {
  const list = (await device?.calendars?.()) ?? [];
  return [...list].sort((a, b) => Number(b.shown) - Number(a.shown) || a.account.localeCompare(b.account) || a.name.localeCompare(b.name));
}

const LINK_COLORS = ['#8b5cf6', '#ec4899', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#6366f1', '#14b8a6', '#d946ef', '#84cc16'];
/** How long a share link's server has to answer. */
const LINK_WAIT_MS = 30_000;

/** The calendar behind a link, asked of its server now. Throws, in words, when it gave none. */
export async function askLink(url: string, http: Http = netHttp): Promise<{ name: string; events: CalendarEvent[] }> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), LINK_WAIT_MS);
  try {
    const answer = await http('GET', url, { Accept: 'text/calendar' }, undefined, CALENDAR_BYTES, { signal: stop.signal, alive: () => undefined, bounded: () => undefined });
    if (answer.status === 404 || answer.status === 410 || answer.status === 403 || answer.status === 401) throw new Error(t('This link no longer opens a calendar.'));
    if (answer.status !== 200) throw new Error(t('The server answered {status}.', { status: answer.status }));
    const read = readCalendar(answer.bytes);
    if (!read) throw new Error(t('This link did not give a whole calendar.'));
    return read;
  } catch (error) {
    if (stop.signal.aborted) throw new Error(t('The server did not answer.'));
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** A calendar that could not be read now, and why. */
export type Trouble = { name: string; why: string };

/** The other calendars of one place, for as long as the Agenda shows. */
export class OtherCalendars {
  private place: NotesPlace;
  private http: Http;
  private links = new Map<string, CalendarEvent[]>();
  private troubles = new Map<string, Trouble>();
  private names = new Map<string, PhoneCalendar>();
  shown: Calendars = { phone: [], links: [], followed: [] };

  constructor(place: NotesPlace, http: Http = netHttp) {
    this.place = place;
    this.http = http;
  }

  get any(): boolean {
    return this.shown.phone.length > 0 || this.shown.links.length > 0;
  }

  /** Reads which show, and asks the servers of the links again. `told` after each answers. */
  async refresh(told: () => void = () => undefined): Promise<void> {
    this.shown = await loadCalendars(this.place);
    await Promise.all([
      this.phoneNames(),
      ...this.shown.links.map(async (link) => {
        try {
          const { events } = await askLink(link.url, this.http);
          this.links.set(link.id, events);
          this.troubles.delete(link.id);
        } catch (error) {
          // What it said before stays.
          this.troubles.set(link.id, { name: link.name, why: error instanceof Error ? error.message : String(error) });
        }
        told();
      }),
    ]);
    for (const id of [...this.links.keys()]) if (!this.shown.links.some((link) => link.id === id)) this.links.delete(id);
    for (const id of [...this.troubles.keys()]) if (id !== 'phone' && !this.shown.links.some((link) => link.id === id)) this.troubles.delete(id);
  }

  private async phoneNames(): Promise<void> {
    if (this.shown.phone.length === 0 || !hasPhoneCalendars()) return;
    try {
      this.names = new Map((await phoneCalendars()).map((one) => [one.id, one]));
      this.troubles.delete('phone');
    } catch {
      this.phoneSilent();
    }
  }

  // Android refused, as when the permission was taken back in its settings, or did not answer.
  private phoneSilent(): void {
    this.troubles.set('phone', { name: t('The phone’s calendars'), why: t('Android did not let Erevos read them now.') });
  }

  trouble(): Trouble[] {
    return [...this.troubles.values()];
  }

  /** Whether the calendar an event is of was read, so one missing from it is truly missing. */
  answered(of: string): boolean {
    const [kind, calendar] = of.split('|');
    if (kind === 'phone') return this.shown.phone.includes(calendar) && this.names.has(calendar) && !this.troubles.has('phone');
    return this.links.has(calendar) && !this.troubles.has(calendar);
  }

  /** Every time of their events from `from` until `to`. */
  async times(from: number, to: number): Promise<Found[]> {
    const out: Found[] = [];
    this.shown.links.forEach((link, i) => {
      const from_ = { name: link.name, color: LINK_COLORS[i % LINK_COLORS.length] };
      for (const { id, ...time } of calendarTimes(this.links.get(link.id) ?? [], from, to)) out.push({ ...time, of: `link|${link.id}|${id}`, from: from_ });
    });
    const phone = this.shown.phone.filter((id) => this.names.has(id));
    if (phone.length > 0 && device?.calendarTimes) {
      try {
        // A whole day is kept in UTC: a day more on each side, then as the phone's days.
        const times = await device.calendarTimes(phone, from - 86_400_000, to + 86_400_000);
        out.push(...phoneFound(times, this.names, from, to));
      } catch {
        this.phoneSilent();
      }
    }
    return out;
  }

  /** The events of one link, as last read, for bringing them in. */
  eventsOf(id: string): CalendarEvent[] {
    return this.links.get(id) ?? [];
  }
}

/** Shows these calendars of the phone, and no other. */
export const showPhoneCalendars = (place: NotesPlace, ids: string[]): Promise<Calendars> => changeCalendars(place, (now) => ({ ...now, phone: ids }));

/** Shows the contacts' birthdays in the Agenda, or no longer. */
export const showBirthdays = (place: NotesPlace, on: boolean): Promise<Calendars> => changeCalendars(place, ({ noBirthdays: _was, ...now }) => ({ ...now, ...(on ? {} : { noBirthdays: true as const }) }));

/** Adds a share link, once its server gave a calendar. */
export async function addCalendarLink(place: NotesPlace, text: string, http: Http = netHttp): Promise<Calendars> {
  const url = calendarUrl(text);
  if (!url) throw new Error(t('This is not a calendar’s link: it starts with https:// or webcal://.'));
  const { name } = await askLink(url, http);
  return changeCalendars(place, (now) => (now.links.some((link) => link.url === url) ? now : { ...now, links: [...now.links, { id: newNoteId(), name: (name || linkName(url)).slice(0, 80), url }] }));
}

export const dropCalendarLink = (place: NotesPlace, id: string): Promise<Calendars> => changeCalendars(place, (now) => ({ ...now, links: now.links.filter((link) => link.id !== id), followed: now.followed.filter((f) => !f.of.startsWith(`link|${id}|`)) }));

/** The times found, as the Agenda shows them. */
export const foundItems = (found: readonly Found[]): AgendaItem[] =>
  found.map((one) => ({
    key: `${one.of}|${one.start}`,
    title: one.title || t('No title'),
    start: one.start,
    long: one.long,
    allDay: one.allDay,
    ...(one.place ? { place: one.place } : {}),
    from: one.from,
    of: one.of,
  }));

/** Told when the phone's calendars change, while the Agenda shows. */
export function watchCalendars(changed: () => void): () => void {
  if (!hasPhoneCalendars() || !device?.calendarsWatch?.()) return () => undefined;
  const sub = device.addListener('onCalendars', changed);
  return () => {
    sub.remove();
    device?.calendarsStop?.();
  };
}
