// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { agendaList, agendaOf, dayOf, inDay, isWhole, monthDays, monthOf, movedNote, weekOf, type AgendaItem, type AgendaPart } from '../lib/agenda';
import type { AgendaChat, AgendaChats } from '../lib/agenda-chats';
import { bringEvents, dropEvent, editEvent, nameInOpen, originMark, putBack, showInOpen, writeEvent } from '../lib/agenda-notes';
import { clockOf, whenWords } from '../lib/appointment-words';
import type { Draft } from '../lib/appointment';
import { broughtIn } from '../lib/calendar-found';
import { changesToAsk, followChanges } from '../lib/calendar-changes';
import { cancelQuietly } from '../lib/cancel-quietly';
import { plainError } from '../lib/error-text';
import { locale, plural, t } from '../lib/i18n';
import { firstLater, laterDay } from '../lib/later';
import { everyLabel, myNotes, myselfPlace, type Note, type NotesAt } from '../lib/myself';
import { startOf } from '../lib/note-event';
import { foundItems, OtherCalendars, watchCalendars, type Found, type Trouble } from '../lib/other-calendars';
import { sendQuietly } from '../lib/send-quietly';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { AgendaMonth } from './agenda-month';
import { AgendaWeek } from './agenda-week';
import { CalendarAsks, NO_ASKS, type Asks } from './calendar-asks';
import { CalendarsSheet } from './calendars-sheet';
import { SwitchLine } from './chat-rules';
import { IconButton } from './composer';
import { EventSheet, longWords, type EventEdit } from './event-sheet';
import { BackIcon, ChevronIcon, LaterIcon, PlusIcon } from './icons';
import { MyselfFace } from './myself-face';
import { Button, Card, Chip, Input, Row, Sheet, Text } from './ui';
import { offerUndo, UndoBar } from './undo-bar';

// The Agenda in Chat with myself (his word of 12-31), of the open space or of a hidden place: every
// note that has a time, the events written here, the appointments agreed in chats, and, in another
// colour and only read, those of other calendars (lib/other-calendars.ts). As a list, what comes
// next first, or as the week's grid, where an event is held and dragged (components/agenda-week.tsx),
// or as the month, with the events of the day tapped under it (components/agenda-month.tsx).
// One agreed with somebody moves only once they say yes: dragged, it goes to its chat as a new time
// to propose. All else moves at once, with Undo.

const LIST_DAYS = 370;

/** What a note without words is called here. */
function titleOf(note: { text: string; pin?: unknown; voice?: unknown; d?: string; file?: { name?: string } }): string {
  if (note.pin) return t('Locked note');
  return note.text.split('\n').find((line) => line.trim())?.replace(/^\s*(#+|[-*]( \[[ x]\])?)\s+/, '').trim() || (note.voice ? t('Voice message') : note.d ? t('Drawing') : (note.file?.name ?? t('No title')));
}

const partName = (part: AgendaPart): string =>
  part === 'missed' ? t('Missed') : part === 'today' ? t('Today') : part === 'tomorrow' ? t('Tomorrow') : part === 'week' ? t('This week') : t('Later');

/** A day, short enough to stand beside its events: Thu 31 Dec. */
function dayShort(at: number): string {
  try {
    return new Date(at).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return laterDay(at);
  }
}

/** A month in words: January 2027. */
function monthWords(month: number): string {
  try {
    return new Date(month).toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
  } catch {
    return `${new Date(month).getMonth() + 1}/${new Date(month).getFullYear()}`;
  }
}

/** A week in words: 28 Dec – 3 Jan. */
function weekWords(week: number): string {
  const day = (at: number) => {
    try {
      return new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
    } catch {
      return laterDay(at);
    }
  };
  return `${day(week)} – ${day(dayOf(week, 6))}`;
}

export function Agenda({ at, notes, missed, chats, onNote, onSaid, show }: {
  /** A hidden place's; none for the open space. */
  at?: NotesAt;
  notes: readonly Note[];
  /** Those that came unseen before this opened, which opening it marks as seen. */
  missed: ReadonlySet<string>;
  chats: AgendaChats;
  /** A note with a reminder, tapped: it opens among the notes. */
  onNote: (id: string) => void;
  onSaid: (text: string, error?: boolean) => void;
  /** An event to open, one a search or a notice named. */
  show?: string;
}) {
  const colors = useColors();
  const place = useMemo<NotesAt>(() => at ?? { place: myselfPlace(), arm: true }, [at]);
  const [view, setView] = useState<'list' | 'week' | 'month'>('list');
  // The line of now, and what is over, move on with the clock.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const [week, setWeek] = useState(() => weekOf(now));
  // The day chosen in the month, whose month shows.
  const [day, setDay] = useState(() => dayOf(now));
  const [people, setPeople] = useState<AgendaChat[]>([]);
  useEffect(() => {
    let live = true;
    chats.list().then((list) => live && setPeople(list), () => undefined);
    return () => {
      live = false;
    };
  }, [chats]);
  const nameOf = (chat: string | undefined) => (chat ? people.find((one) => one.to === chat)?.name : undefined);

  // Other calendars, read as the Agenda opens, when the phone says they changed, and on Refresh.
  const calendars = useMemo(() => new OtherCalendars(place.place), [place]);
  const [found, setFound] = useState<Found[]>([]);
  const [troubles, setTroubles] = useState<Trouble[]>([]);
  const [any, setAny] = useState(false);
  const [reading, setReading] = useState(false);
  // Asked of the owner: events gone from their calendar, and, in hidden chats, those that changed.
  const [asks, setAsks] = useState<Asks>(NO_ASKS);
  const asked = chats.hidden?.asked;
  useEffect(() => {
    if (asks !== NO_ASKS) asked?.(asks);
  }, [asks, asked]);
  const today = dayOf(now);
  // What the week or the month shows, and the list's own days always.
  const [first, end] = useMemo(() => {
    if (view !== 'month') return [week, dayOf(week, 7)];
    const days = monthDays(day);
    return [days[0], dayOf(days[days.length - 1], 1)];
  }, [view, week, day]);
  const from = Math.min(first, today);
  const to = Math.max(end, dayOf(today, LIST_DAYS));
  const range = useRef({ from, to });
  range.current = { from, to };
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  const draw = useCallback(async () => {
    const asked = range.current;
    const list = await calendars.times(asked.from, asked.to);
    // The week or the month turned meanwhile: its own are asked for already.
    if (!live.current || asked.from !== range.current.from || asked.to !== range.current.to) return;
    setFound(list);
    setTroubles(calendars.trouble());
    setAny(calendars.any);
  }, [calendars]);
  const read = useCallback(async () => {
    setReading(true);
    try {
      await calendars.refresh(() => void draw());
      await draw();
      // Only the open space's chats are told of changes by themselves: of a hidden place's the owner is asked.
      const list = place.place.holder === 'space' ? { changed: [], missing: await followChanges(place.place, calendars, sendQuietly) } : await changesToAsk(place.place, calendars);
      if (live.current) setAsks(list);
    } catch (error) {
      if (live.current) onSaid(plainError(error), true);
    } finally {
      if (live.current) setReading(false);
    }
  }, [calendars, draw, place]);
  useEffect(() => {
    void read();
    let timer: ReturnType<typeof setTimeout> | null = null;
    // A sync tells of many changes at once: read after the last.
    const off = watchCalendars(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void read(), 700);
    });
    return () => {
      if (timer) clearTimeout(timer);
      off();
    };
  }, [read]);
  useEffect(() => void draw(), [draw, from, to]);

  const shownNotes = useMemo(() => notes.map((note) => (missed.has(note.id) && note.told && !note.every ? { ...note, told: undefined } : note)), [notes, missed]);
  const others = useMemo(() => foundItems(found), [found]);
  const parts = useMemo(() => agendaList([...agendaOf(shownNotes, dayOf(today, -365), dayOf(today, LIST_DAYS), titleOf, now), ...others].sort((a, b) => a.start - b.start), now), [shownNotes, others, now, today]);
  const inView = useMemo(() => (view === 'list' ? [] : [...agendaOf(shownNotes, first, end, titleOf, now), ...others]), [shownNotes, others, view, first, end, now]);
  const onDay = useMemo(() => (view === 'month' ? inDay(inView, day) : []), [view, inView, day]);

  const [open, setOpen] = useState<{ note: Note | null; start: number } | null>(null);
  const [foreign, setForeign] = useState<AgendaItem | null>(null);
  const [sending, setSending] = useState<AgendaItem | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  // How a hidden event shows in the open Agenda: null, not there.
  const [openName, setOpenName] = useState<string | null>(null);
  const hidden = place.place.holder !== 'space';
  const openEvent = (note: Note) => {
    setOpenName(null);
    if (hidden && note.ev?.o) void nameInOpen(place, note).then(setOpenName, () => undefined);
    setOpen({ note, start: note.due ?? now });
  };
  const openItem = (item: AgendaItem) => {
    if (!item.note) return setForeign(item);
    const note = notes.find((one) => one.id === item.note);
    if (!note) return;
    if (note.ev) openEvent(note);
    else onNote(note.id);
  };
  const shownOnce = useRef<string | null>(null);
  useEffect(() => {
    const note = show && shownOnce.current !== show ? notes.find((one) => one.id === show && one.ev) : undefined;
    if (!note) return;
    shownOnce.current = show!;
    openEvent(note);
  }, [show, notes]);

  // One change after the other: a name just typed is kept before the Save pressed over it.
  const last = useRef<Promise<void>>(Promise.resolve());
  const act = (what: () => Promise<void>) => {
    setBusy(true);
    const mine = last.current.then(what).catch((error: unknown) => onSaid(t('Not saved. {error}', { error: plainError(error) }), true));
    last.current = mine;
    void mine.then(() => live.current && last.current === mine && setBusy(false));
  };
  const back = (was: Note) => () => putBack(at, was).catch((error: unknown) => onSaid(t('Not saved. {error}', { error: plainError(error) }), true));
  const save = (event: EventEdit) => {
    const note = open?.note;
    setOpen(null);
    act(async () => {
      if (!note) {
        await writeEvent(at, { text: event.text, due: event.due, ...(event.every ? { every: event.every } : {}), ...(event.told ? { told: true as const } : {}), ev: event.ev });
        return;
      }
      // Whether it shows in the open Agenda may have changed while its sheet was open.
      const o = (await myNotes(at)).find((one) => one.id === note.id)?.ev?.o;
      const { o: _o, ...ev } = event.ev;
      const was = await editEvent(at, note.id, { text: event.text, due: event.due, every: event.every, ev: { ...ev, ...(o ? { o } : {}) }, told: !!event.told });
      if (!was) onSaid(t('This event is gone.'), true);
      else offerUndo({ text: t('Changed.'), undo: back(was) });
    });
  };
  const move = (item: AgendaItem, start: number) => {
    const note = notes.find((one) => one.id === item.note);
    if (!note) return;
    if (note.ev?.c) return propose(note, start, item.start);
    act(async () => {
      const was = await editEvent(at, note.id, movedNote(note, item.start, start, now));
      if (was) offerUndo({ text: t('Moved to {when}.', { when: `${laterDay(start)} ${clockOf(start)}` }), undo: back(was) });
    });
  };
  // Agreed with somebody: the new time is proposed in its chat, seen there before it goes.
  const propose = (note: Note, start: number, was: number) => {
    const { c, m, l, a, p } = note.ev!;
    if (!people.some((one) => one.to === c)) {
      onSaid(t('Its chat is no longer here, so no new time can be proposed.'), true);
      return;
    }
    const draft: Draft = { t: titleOf(note), at: start, l: l ?? 60, ...(a ? { a: true as const } : {}), ...(p ? { p } : {}), i: m, o: was };
    chats.propose(c!, draft);
  };
  const remove = (note: Note) => {
    setOpen(null);
    act(async () => {
      const was = await dropEvent(at, note.id);
      if (was) offerUndo({ text: t('Deleted.'), undo: back(was) });
    });
  };
  const keepForeign = (item: AgendaItem) => {
    setForeign(null);
    act(async () => {
      // Only the time tapped, not all of one that comes again.
      const one = found.filter((f) => f.of === item.of && f.start === item.start).map(({ rule: _rule, ...f }) => f);
      const { added, same } = await bringEvents(place, broughtIn(one, 10, originMark, t('No title'), 0, () => null).notes);
      onSaid(added > 0 ? t('In your Agenda now, to change as you like.') : same > 0 ? t('It is in your Agenda already.') : t('Changed.'));
    });
  };
  const showOpen = (note: Note, name: string | null) => {
    setOpenName(name);
    act(async () => {
      await showInOpen(place, notes.find((one) => one.id === note.id) ?? note, name);
    });
  };
  const newAt = (start: number) => {
    setOpenName(null);
    setOpen({ note: null, start });
  };
  // On the day chosen in the month: today, a little later; another day, its morning.
  const newOn = () => newAt(view !== 'month' || day === today ? firstLater() : new Date(new Date(day).getFullYear(), new Date(day).getMonth(), new Date(day).getDate(), 9).getTime());
  // The week and the month open where the other was.
  const showWeek = () => {
    if (view === 'month') setWeek(weekOf(day));
    setView('week');
  };
  const showMonth = () => {
    if (view === 'week' && weekOf(day) !== week) setDay(week === weekOf(now) ? today : week);
    setView('month');
  };
  const turnMonth = (by: number) =>
    setDay((was) => {
      const month = monthOf(was, by);
      return month === monthOf(now) ? dayOf(now) : month;
    });
  const opened = open?.note ? (notes.find((one) => one.id === open.note!.id) ?? open.note) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.xs }}>
        {/* In longer words, or on a narrow phone, they scroll rather than push the buttons out. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: space.sm, alignItems: 'center' }}>
          <Chip label={t('List')} selected={view === 'list'} onPress={() => setView('list')} />
          <Chip label={t('Week')} selected={view === 'week'} onPress={showWeek} />
          <Chip label={t('Month')} selected={view === 'month'} onPress={showMonth} />
        </ScrollView>
        {reading && any ? <ActivityIndicator color={colors.textMuted} /> : null}
        <IconButton label={t('Other calendars')} onPress={() => setChoosing(true)}>
          <LaterIcon color={any ? colors.accentText : colors.text} size={22} />
        </IconButton>
        <IconButton label={t('New event')} onPress={newOn}>
          <PlusIcon color={colors.accentText} size={24} />
        </IconButton>
      </View>
      {asks.changed.length + asks.missing.length > 0 ? (
        <ScrollView style={{ flexGrow: 0, maxHeight: '45%' }} contentContainerStyle={{ paddingHorizontal: space.lg }}>
          <CalendarAsks asks={asks} place={place.place} nameOf={nameOf} send={chats.hidden?.send ?? sendQuietly} cancel={chats.hidden?.cancel ?? cancelQuietly} onAsks={setAsks} onSaid={onSaid} />
        </ScrollView>
      ) : null}
      {troubles.length > 0 ? (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm, gap: 4 }}>
          {troubles.map((one) => (
            <Text key={one.name} variant="caption" color={colors.warning}>
              {`${one.name}: ${one.why} ${t('What it said before stays here.')}`}
            </Text>
          ))}
          <Row>
            <Chip label={t('Refresh')} onPress={() => !reading && void read()} />
          </Row>
        </View>
      ) : null}
      {view === 'week' ? (
        <View style={{ flex: 1, paddingRight: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: space.xs }}>
            <IconButton label={t('The week before')} onPress={() => setWeek((was) => weekOf(was, -1))}>
              <BackIcon color={colors.text} size={20} />
            </IconButton>
            <Text variant="bodyStrong" style={{ flex: 1, textAlign: 'center' }} numberOfLines={1} accessibilityLiveRegion="polite">
              {weekWords(week)}
            </Text>
            {week !== weekOf(now) ? <Chip label={t('Today')} onPress={() => setWeek(weekOf(now))} /> : null}
            <IconButton label={t('The week after')} onPress={() => setWeek((was) => weekOf(was, 1))}>
              <ChevronIcon color={colors.text} size={20} />
            </IconButton>
          </View>
          <AgendaWeek week={week} items={inView} now={now} onOpen={openItem} onNew={newAt} onMove={move} busy={busy} />
        </View>
      ) : view === 'month' ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: space.sm, paddingBottom: 96, gap: space.md }}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: space.xs }}>
              <IconButton label={t('The month before')} onPress={() => turnMonth(-1)}>
                <BackIcon color={colors.text} size={20} />
              </IconButton>
              <Text variant="bodyStrong" style={{ flex: 1, textAlign: 'center' }} numberOfLines={1} accessibilityLiveRegion="polite">
                {monthWords(day)}
              </Text>
              {day !== today ? <Chip label={t('Today')} onPress={() => setDay(today)} /> : null}
              <IconButton label={t('The month after')} onPress={() => turnMonth(1)}>
                <ChevronIcon color={colors.text} size={20} />
              </IconButton>
            </View>
            <AgendaMonth day={day} items={inView} today={today} onDay={setDay} />
          </View>
          <View style={{ gap: space.sm, paddingHorizontal: space.sm }}>
            <Text variant="label" tone="muted" accessibilityRole="header">
              {laterDay(day)}
            </Text>
            {onDay.length > 0 ? (
              <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
                {onDay.map((item, n) => (
                  <ItemRow key={item.key} item={item} first={n === 0} dated={item.start < day} now={now} chat={nameOf(item.chat)} onPress={() => openItem(item)} />
                ))}
              </View>
            ) : (
              <Row style={{ justifyContent: 'space-between' }}>
                <Text tone="muted">{t('Nothing on this day.')}</Text>
                <Chip label={t('New event')} onPress={newOn} />
              </Row>
            )}
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 96, gap: space.lg, flexGrow: 1 }}>
          {parts.map(({ part, items }) => (
            <View key={part} style={{ gap: space.sm }}>
              <Text variant="label" color={part === 'missed' ? colors.warning : colors.textMuted} accessibilityRole="header">
                {partName(part)}
              </Text>
              <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
                {items.map((item, n) => (
                  <ItemRow key={item.key} item={item} first={n === 0} dated={part !== 'today' && part !== 'tomorrow'} now={now} chat={nameOf(item.chat)} onPress={() => openItem(item)} />
                ))}
              </View>
            </View>
          ))}
          {parts.length === 0 ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl }}>
              <MyselfFace size={64} />
              <Text tone="muted" style={{ textAlign: 'center', maxWidth: 360 }}>
                {t('Nothing ahead. Events you write, notes with a reminder and appointments you agree in your chats show here, kept encrypted on your devices.')}
              </Text>
              <Button title={t('New event')} compact onPress={() => newAt(firstLater())} />
            </View>
          ) : null}
          {any && troubles.length === 0 ? (
            <Row style={{ justifyContent: 'center' }}>
              <Chip label={reading ? t('Reading the calendars…') : t('Refresh')} onPress={() => !reading && void read()} />
            </Row>
          ) : null}
        </ScrollView>
      )}
      <UndoBar bottom={space.lg} />
      <EventSheet note={opened} start={open?.start ?? now} others={!!opened?.ev?.c} visible={open !== null} onSave={save} onClose={() => setOpen(null)} everyWords={everyLabel}>
        {opened?.ev?.c ? (
          <View style={{ gap: space.sm }}>
            <Text variant="caption" tone="muted">
              {t('Agreed with {name}. The title and the reminder are only yours. A new time goes to them first, and changes here once they say Yes.', { name: nameOf(opened.ev.c) ?? t('a chat') })}
            </Text>
            <Button
              title={t('Propose a new time')}
              kind="secondary"
              onPress={() => {
                const start = startOf(opened);
                setOpen(null);
                propose(opened, start, start);
              }}
            />
          </View>
        ) : null}
        {hidden && opened?.ev ? (
          <View style={{ gap: space.sm }}>
            <SwitchLine
              title={t('Show in my open Agenda too')}
              on={openName !== null}
              onPress={() => showOpen(opened, openName === null ? '' : null)}
              note={t('There it says only “Busy”, or the name you write, and its time: never who it is with, nor that it is from here. Whoever opens your chats without this PIN can see it.')}
            />
            {openName !== null ? (
              <Input
                value={openName === t('Busy') ? '' : openName}
                onChangeText={setOpenName}
                onEndEditing={() => showOpen(opened, openName)}
                placeholder={t('Busy')}
                maxLength={120}
                accessibilityLabel={t('Its name in the open Agenda')}
              />
            ) : null}
          </View>
        ) : null}
        {opened ? <Button title={t('Delete')} kind="danger" onPress={() => remove(opened)} /> : null}
      </EventSheet>
      <Sheet visible={foreign !== null} onClose={() => setForeign(null)} title={foreign?.title}>
        {foreign ? (
          <>
            <View style={{ gap: 4 }}>
              <Text>{whenWords(foreign.start, foreign.long, foreign.allDay)}</Text>
              {foreign.place ? <Text tone="muted" selectable>{foreign.place}</Text> : null}
              <Row>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: foreign.from?.color }} />
                <Text variant="caption" tone="muted" style={{ flex: 1 }}>{t('From {calendar}, only read here. Change it in its own app.', { calendar: foreign.from?.name ?? '' })}</Text>
              </Row>
            </View>
            <Button
              title={t('Send in a chat')}
              onPress={() => {
                setSending(foreign);
                setForeign(null);
              }}
            />
            <Button title={t('Keep a copy in my Agenda')} kind="secondary" onPress={() => keepForeign(foreign)} />
          </>
        ) : null}
      </Sheet>
      <Sheet visible={sending !== null} onClose={() => setSending(null)} title={t('Send it to')}>
        <ScrollView nestedScrollEnabled style={{ maxHeight: 420 }}>
          {people.map((one) => (
            <Pressable
              key={one.to}
              accessibilityRole="button"
              onPress={() => {
                const item = sending;
                setSending(null);
                if (item) chats.propose(one.to, { t: item.title, at: item.start, l: Math.max(item.long, 1), ...(item.allDay ? { a: true as const } : {}), ...(item.place ? { p: item.place } : {}), of: item.of });
              }}
              style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: radius.md, backgroundColor: pressed ? withAlpha(colors.primary, 0.12) : undefined })}
            >
              <Text numberOfLines={1}>{one.name}</Text>
            </Pressable>
          ))}
          {people.length === 0 ? <Text tone="muted">{t('No contact or group is here yet.')}</Text> : null}
        </ScrollView>
        <Text variant="caption" tone="muted">{t('You see it in the chat before it goes, and can change it.')}</Text>
      </Sheet>
      <CalendarsSheet visible={choosing} at={place} calendars={calendars.shown} onChanged={() => void read()} onClose={() => setChoosing(false)} say={onSaid} />
    </View>
  );
}

/** One line of the list: when, a line of its calendar's colour, what, and where, with whom or from which calendar. */
function ItemRow({ item, first, dated, now, chat, onPress }: { item: AgendaItem; first: boolean; dated: boolean; now: number; chat?: string; onPress: () => void }) {
  const colors = useColors();
  const color = item.from?.color ?? (item.missed ? colors.warning : colors.primary);
  const whole = isWhole(item);
  const clock = whole ? t('Whole day') : clockOf(item.start);
  const left = Math.max(1, Math.round((item.start - now) / 60_000));
  const soon = !whole && item.start > now && item.start - now <= 60 * 60_000 ? plural(left, 'in {n} minute', 'in {n} minutes') : '';
  const under = [soon, !whole && item.long > 0 ? longWords(item.long) : '', item.place ?? '', chat ? t('with {name}', { name: chat }) : '', item.every ? everyLabel(item.every) : '', item.from?.name ?? ''].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[item.title, dated ? laterDay(item.start) : '', clock, under].filter(Boolean).join(', ')}
      style={({ pressed }) => ({ flexDirection: 'row', gap: space.md, alignItems: 'center', minHeight: 60, paddingHorizontal: space.md, paddingVertical: space.sm, borderTopWidth: first ? 0 : 1, borderColor: colors.border, backgroundColor: pressed ? colors.surfacePressed : undefined })}
    >
      <View style={{ width: 84 }}>
        {dated ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {dayShort(item.start)}
          </Text>
        ) : null}
        <Text variant={whole ? 'caption' : 'bodyStrong'} numberOfLines={2}>
          {clock}
        </Text>
      </View>
      <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: color }} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={2}>{item.title}</Text>
        {under ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {under}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
