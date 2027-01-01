// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { bringEvents, originMark } from '../lib/agenda-notes';
import { AHEAD_DAYS, broughtIn, type Found } from '../lib/calendar-found';
import { askCalendars, calendarsAllowed } from '../lib/calendar-permission';
import { confirm } from '../lib/alert';
import type { Calendars } from '../lib/calendar-links';
import { plainError } from '../lib/error-text';
import { plural, t } from '../lib/i18n';
import { calendarTimes, CALENDAR_BYTES, everyOf, readCalendar, type CalendarEvent } from '../lib/ics-calendar';
import type { NotesAt } from '../lib/myself';
import type { Every } from '../lib/note-repeat';
import { addCalendarLink, dropCalendarLink, hasPhoneCalendars, OtherCalendars, phoneCalendars, showBirthdays, showPhoneCalendars, type PhoneCalendar } from '../lib/other-calendars';
import { pickSource, TooLargeError } from '../lib/pick-file';
import { dayOf } from '../lib/agenda';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { SwitchLine } from './chat-rules';
import { BeforeField } from './event-sheet';
import { Button, Chip, Field, Input, OptionList, Row, Sheet, Text } from './ui';

// The Agenda's other calendars (lib/other-calendars.ts): which of the phone's show, those behind a
// share link, and bringing events in once, from a calendar file or from any of these. Android is
// asked for its calendars only from here, on a tap.

type Page = 'all' | 'phone' | 'link' | 'bring';

export function CalendarsSheet({ visible, at, calendars, onChanged, onClose, say }: {
  visible: boolean;
  at: NotesAt;
  calendars: Calendars;
  onChanged: () => void;
  onClose: () => void;
  say: (text: string, error?: boolean) => void;
}) {
  const colors = useColors();
  const [page, setPage] = useState<Page>('all');
  const [phone, setPhone] = useState<PhoneCalendar[] | null>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [before, setBefore] = useState<number | null>(10);
  useEffect(() => {
    if (!visible) return;
    setPage('all');
    setNote('');
    setLink('');
  }, [visible]);
  const run = async (what: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      await what();
    } catch (error) {
      setNote(error instanceof TooLargeError ? t('This file is too large to be a calendar.') : plainError(error));
    } finally {
      setBusy(false);
    }
  };
  // Asked of Android here, once the owner chose to see them.
  const openPhone = () =>
    run(async () => {
      if (!(await calendarsAllowed()) && !(await askCalendars())) {
        setNote(t('Android did not allow it. You can allow the calendar for Erevos in Android’s settings.'));
        return;
      }
      setPhone(await phoneCalendars());
      setPage('phone');
    });
  const toggle = (id: string) =>
    run(async () => {
      await showPhoneCalendars(at.place, calendars.phone.includes(id) ? calendars.phone.filter((one) => one !== id) : [...calendars.phone, id]);
      onChanged();
    });
  const add = () =>
    run(async () => {
      await addCalendarLink(at.place, link);
      setLink('');
      setPage('all');
      onChanged();
    });
  const said = ({ added, changed, same, full }: Awaited<ReturnType<typeof bringEvents>>, more: number) =>
    [
      added > 0 ? plural(added, '{n} event brought in.', '{n} events brought in.') : '',
      changed > 0 ? plural(changed, '{n} that was here changed.', '{n} that were here changed.') : '',
      added === 0 && changed === 0 ? (same > 0 ? t('Nothing new: all of it is here already.') : t('Nothing from now on was found in it.')) : '',
      full + more > 0 ? t('{n} did not fit.', { n: full + more }) : '',
    ]
      .filter(Boolean)
      .join(' ');
  const bring = async (found: Found[], plain: (series: string) => Every | null) => {
    const { notes, more } = broughtIn(found, before, originMark, t('No title'), Date.now(), plain);
    say(said(await bringEvents(at, notes), more));
    onClose();
  };
  const times = (events: CalendarEvent[], name: string): [Found[], (series: string) => Every | null] => {
    const now = Date.now();
    const plain = new Map(events.filter((event) => event.of === undefined).map((event) => [`file|${event.uid}`, everyOf(event)]));
    return [calendarTimes(events, now, dayOf(now, AHEAD_DAYS)).map(({ id, ...one }) => ({ ...one, of: `file|${id}`, from: { name, color: '' } })), (series) => plain.get(series) ?? null];
  };
  const fromFile = () =>
    run(async () => {
      const picked = await pickSource(CALENDAR_BYTES);
      if (!picked) return;
      try {
        const read = readCalendar(await picked.source.read(0, picked.source.size));
        if (!read) throw new Error(t('This is not a whole calendar file (.ics).'));
        await bring(...times(read.events, read.name || picked.name));
      } finally {
        picked.close();
      }
    });
  const fromShown = () =>
    run(async () => {
      const others = new OtherCalendars(at.place);
      await others.refresh();
      const [trouble] = others.trouble();
      if (trouble) throw new Error(`${trouble.name}: ${trouble.why}`);
      const now = Date.now();
      await bring(await others.times(now, dayOf(now, AHEAD_DAYS)), (series) => {
        const [kind, id, ...uid] = series.split('|');
        const event = kind === 'link' ? others.eventsOf(id).find((one) => one.uid === uid.join('|') && one.of === undefined) : undefined;
        return event ? everyOf(event) : null;
      });
    });
  const accounts = [...new Set((phone ?? []).map((one) => one.account))];
  const shown = calendars.phone.length + calendars.links.length;
  return (
    <Sheet visible={visible} onClose={onClose} title={page === 'bring' ? t('Bring events in') : page === 'link' ? t('A calendar’s link') : page === 'phone' ? t('The phone’s calendars') : t('Other calendars')}>
      <ScrollView nestedScrollEnabled style={{ maxHeight: 480 }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
        {page === 'all' ? (
          <>
            <Text tone="muted">{t('They show in your Agenda in their own colour and are only read: Erevos writes nothing in them.')}</Text>
            {calendars.links.map((one) => (
              <Row key={one.id}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="bodyStrong" numberOfLines={1}>{one.name}</Text>
                  <Text variant="caption" tone="muted">{t('By its link, read each time the Agenda opens')}</Text>
                </View>
                <Button
                  title={t('Remove')}
                  kind="secondary"
                  compact
                  onPress={() =>
                    void run(async () => {
                      if (!(await confirm(t('Remove this calendar?'), t('Its events no longer show here. In its own app nothing changes.'), t('Remove')))) return;
                      await dropCalendarLink(at.place, one.id);
                      onChanged();
                    })
                  }
                />
              </Row>
            ))}
            <SwitchLine
              title={t('Birthdays of your contacts')}
              on={!calendars.noBirthdays}
              onPress={() =>
                void run(async () => {
                  await showBirthdays(at.place, !!calendars.noBirthdays);
                  onChanged();
                })
              }
              note={at.place.holder === 'space' ? t('Those you wrote in your contacts, here and on the phone once Erevos may read them. Only shown, and only on this device.') : t('Only of the contacts you keep in here, never of the phone’s.')}
            />
            <OptionList>
              {hasPhoneCalendars() ? <Button title={calendars.phone.length > 0 ? plural(calendars.phone.length, 'The phone’s calendars: {n} shows', 'The phone’s calendars: {n} show') : t('The phone’s calendars: Google, Samsung and more')} kind="secondary" loading={busy} onPress={() => void openPhone()} /> : null}
              <Button title={t('A calendar by its link: Proton and more')} kind="secondary" onPress={() => setPage('link')} />
              <Button title={t('Bring events in once')} kind="secondary" onPress={() => setPage('bring')} />
            </OptionList>
          </>
        ) : null}
        {page === 'phone' ? (
          <>
            {phone?.length === 0 ? <Text tone="muted">{t('No calendar was found on this phone.')}</Text> : null}
            {accounts.map((account) => (
              <Field key={account} label={account}>
                <Row wrap>
                  {(phone ?? []).filter((one) => one.account === account).map((one) => <Chip key={one.id} label={one.name || t('No title')} selected={calendars.phone.includes(one.id)} onPress={() => void toggle(one.id)} />)}
                </Row>
              </Field>
            ))}
            <Text variant="caption" tone="muted">{t('A change shows here as soon as it reaches this phone. Which ones you chose is kept encrypted, on this phone only.')}</Text>
          </>
        ) : null}
        {page === 'link' ? (
          <>
            <Text tone="muted">{t('In Proton Calendar on the web: Settings, your calendar, Share with anyone, Create link. It needs a paid Proton plan. Other calendars call it an ICS or iCal link.')}</Text>
            <Input value={link} onChangeText={setLink} placeholder="https://…" accessibilityLabel={t('The calendar’s link')} autoCapitalize="none" autoCorrect={false} secureTextEntry />
            <Text variant="caption" tone="muted">{t('Whoever has this link can read the whole calendar. Erevos keeps it encrypted on this device and asks only its server, which sees your internet address unless Tor carries it. Proton says a change can take up to 8 hours to reach the link.')}</Text>
            <Button title={t('Add')} loading={busy} disabled={!link.trim()} onPress={() => void add()} />
          </>
        ) : null}
        {page === 'bring' ? (
          <>
            <Text tone="muted">{t('A copy of the events of the next year comes into your Agenda, to move and change as you like. Brought in again, nothing comes twice, and those that are here take the calendar’s time.')}</Text>
            <Field label={t('Reminder')}>
              <BeforeField value={before} allDay={false} onChange={setBefore} />
            </Field>
            <OptionList>
              <Button title={t('From a calendar file (.ics)')} kind="secondary" loading={busy} onPress={() => void fromFile()} />
              {shown > 0 ? <Button title={t('From the calendars that show here')} kind="secondary" loading={busy} onPress={() => void fromShown()} /> : null}
            </OptionList>
            {shown > 0 ? <Text variant="caption" tone="muted">{t('A calendar that shows here and is brought in too shows its events twice: once its own, once your copy.')}</Text> : null}
          </>
        ) : null}
        {note ? <Text color={colors.danger}>{note}</Text> : null}
      </ScrollView>
      {page !== 'all' ? <Button title={t('Back')} kind="ghost" onPress={() => { setNote(''); setPage('all'); }} /> : null}
      <View style={{ height: space.xs }} />
    </Sheet>
  );
}
