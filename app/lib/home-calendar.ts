// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useState } from 'react';

import { onSpaceChange } from '../lock/keys';
import { agendaOf, dayOf, inOrder, type AgendaItem, type AgendaNote } from './agenda';
import { birthdayItems, type Born } from './agenda-birthdays';
import { birthdaysOf } from './contact-book';
import { myselfPlace } from './myself';
import { foundItems, OtherCalendars, watchCalendars, type Found } from './other-calendars';

// What the Agenda's card on the home screen shows (components/home-stack.tsx): as the Agenda itself
// (components/agenda.tsx), the notes that have a time, the other calendars and the birthdays; what
// waits for an answer is seen there. The calendars that come by a link are asked for anew once in
// EVERY_MS at most, however often home shows.

const EVERY_MS = 30 * 60_000;
/** How far ahead the card looks, in days. */
export const CARD_DAYS = 31;

let kept: { key: unknown; calendars: OtherCalendars; born: Born[]; read: number } | null = null;

let watched = false;
// Nothing of a space is kept once it closes.
function keepForSpace(): void {
  if (watched) return;
  watched = true;
  onSpaceChange(() => {
    kept = null;
  });
}

export function useHomeCalendar(notes: readonly AgendaNote[], now: number, title: (note: AgendaNote) => string): AgendaItem[] {
  const today = dayOf(now);
  const [found, setFound] = useState<Found[]>([]);
  const [born, setBorn] = useState<Born[]>([]);
  useEffect(() => {
    let live = true;
    keepForSpace();
    const read = async (anew: boolean) => {
      const place = myselfPlace();
      if (kept?.key !== place.key) kept = { key: place.key, calendars: new OtherCalendars(place), born: [], read: 0 };
      const mine = kept!;
      const draw = async () => {
        const list = await mine.calendars.times(dayOf(today, -7), dayOf(today, CARD_DAYS));
        if (live && kept === mine) setFound(list);
      };
      if (anew || Date.now() - mine.read > EVERY_MS) {
        mine.read = Date.now();
        await mine.calendars.refresh(() => void draw().catch(() => undefined));
        mine.born = mine.calendars.shown.noBirthdays ? [] : await birthdaysOf(place).catch((): Born[] => []);
      }
      if (live && kept === mine) setBorn(mine.born);
      await draw();
    };
    // With no space open, or a calendar that does not answer, the notes alone show.
    void read(false).catch(() => undefined);
    let timer: ReturnType<typeof setTimeout> | null = null;
    const off = watchCalendars(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void read(true).catch(() => undefined), 700);
    });
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
      off();
    };
  }, [today]);
  return useMemo(
    () => inOrder([...agendaOf(notes, dayOf(today, -7), dayOf(today, CARD_DAYS), title, now), ...foundItems(found), ...birthdayItems(born, today, dayOf(today, CARD_DAYS))]),
    [notes, found, born, now, today, title],
  );
}
