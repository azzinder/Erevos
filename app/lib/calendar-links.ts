// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Which other calendars the Agenda shows in a place, and which of their events were sent to a chat
// with their changes to follow (lib/other-calendars.ts, lib/calendar-follow.ts), as kept beside the
// place's notes (lock/myself-data.ts), sealed, on this device only. A share link opens the whole
// calendar to whoever has it, so it is never shown again whole, and goes nowhere else.
// Self-contained on purpose, so it can run under plain Node for checks.

/** A calendar behind a share link. */
export type CalendarLink = { id: string; name: string; url: string };

/** What the calendar last said of an event sent: compared with what it says now. */
export type EventSaid = { start: number; long: number; allDay: boolean; title: string; place: string };

/**
 * An event of another calendar sent to a chat, its changes to follow: `of`, the event there; `c`
 * and `m`, the chat and the tag of the message that proposed it. `t` and `p`: the title went as the
 * owner changed it, and the place was left out, so neither ever goes with a change. `no`: what its
 * calendar said when the owner, asked in hidden chats, chose not to send it: not asked of again.
 */
export type Followed = { of: string; c: string; m: string; said: EventSaid; t?: string; p?: true; no?: EventSaid };

/** `noBirthdays`: the contacts' birthdays, shown at first, do not. */
export type Calendars = { phone: string[]; links: CalendarLink[]; followed: Followed[]; noBirthdays?: true };

export const MOST_LINKS = 10;
const MOST_PHONE = 100;
export const MOST_FOLLOWED = 200;
const MOST_URL = 2000;

/** A share link as it is asked: https only; a webcal: one is the same over https. Null for anything else. */
export function calendarUrl(text: string): string | null {
  const url = text.trim().replace(/^webcals?:\/\//i, 'https://');
  if (url.length > MOST_URL || !/^https:\/\/[^\s/?#@\\]+\.[^\s/?#@\\]+[/?][^\s]*$/i.test(url)) return null;
  return url;
}

/** Whose a link is, for its name: Proton's, Google's, or its server. */
export function linkName(url: string): string {
  const host = /^https:\/\/([^/?#:]+)/i.exec(url)?.[1].toLowerCase() ?? '';
  if (/(^|\.)proton\.me$/.test(host)) return 'Proton';
  if (/(^|\.)google\.com$/.test(host)) return 'Google';
  if (/(^|\.)(icloud|apple)\.com$/.test(host)) return 'iCloud';
  if (/(^|\.)(outlook\.com|live\.com|office365\.com|office\.com)$/.test(host)) return 'Outlook';
  return host.replace(/^www\./, '');
}

const text = (v: unknown, most: number): v is string => typeof v === 'string' && v.length <= most;
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function checkedSaid(value: unknown): EventSaid | null {
  const s = value as Partial<EventSaid> | null | undefined;
  return s && num(s.start) && num(s.long) && text(s.title, 400) && text(s.place, 400) ? { start: s.start, long: s.long, allDay: s.allDay === true, title: s.title, place: s.place } : null;
}

function checkedFollowed(value: unknown): Followed | null {
  const v = value as Partial<Followed> | null;
  const said = checkedSaid(v?.said);
  if (!v || !text(v.of, 600) || !text(v.c, 200) || !text(v.m, 64) || !said) return null;
  const no = checkedSaid(v.no);
  return {
    of: v.of,
    c: v.c,
    m: v.m,
    said,
    ...(text(v.t, 400) ? { t: v.t } : {}),
    ...(v.p === true ? { p: true as const } : {}),
    ...(no ? { no } : {}),
  };
}

export function checkedCalendars(value: unknown): Calendars {
  const v = value as { phone?: unknown; links?: unknown; followed?: unknown; noBirthdays?: unknown } | null;
  const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  return {
    phone: [...new Set(list(v?.phone).filter((id): id is string => typeof id === 'string' && /^\d{1,18}$/.test(id)))].slice(0, MOST_PHONE),
    links: list(v?.links)
      .filter((l): l is CalendarLink => {
        const x = l as Partial<CalendarLink> | null;
        return !!x && typeof x.id === 'string' && /^[0-9a-f]{16}$/.test(x.id) && text(x.name, 80) && typeof x.url === 'string' && calendarUrl(x.url) === x.url;
      })
      .map(({ id, name, url }) => ({ id, name, url }))
      .slice(0, MOST_LINKS),
    followed: list(v?.followed)
      .map(checkedFollowed)
      .filter((f): f is Followed => f !== null)
      .slice(-MOST_FOLLOWED),
    ...(v?.noBirthdays === true ? { noBirthdays: true as const } : {}),
  };
}
