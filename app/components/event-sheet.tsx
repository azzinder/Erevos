// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { dayOf } from '../lib/agenda';
import { appointmentPoll, clockOf, newAppointmentId, whenWords } from '../lib/appointment-words';
import { MOST_ABOUT, type Draft } from '../lib/appointment';
import type { Poll } from '../lib/chat-parts';
import { t } from '../lib/i18n';
import { firstLater, laterClock, laterDay, stepLater } from '../lib/later';
import { MORNING, MOST_PLACE, startOf, type NoteEvent } from '../lib/note-event';
import type { Every } from '../lib/note-repeat';
import type { Note } from '../lock/myself-data';
import { space } from '../theme/colors';
import { SwitchLine } from './chat-rules';
import { Stepper } from './later-picker';
import { Button, Chip, Field, Input, Row, Sheet, Text } from './ui';

// The sheets of the Agenda (components/agenda.tsx) and of an appointment in a chat
// (components/appointment-card.tsx): when an event is and how long, what it is about and where, when
// it reminds and how often it comes again; and what goes to a chat as an appointment, seen and
// changed before it goes.

/** How tall a sheet's fields may be before they scroll: most of the screen, its title and button left on it. */
const useTall = () => Math.max(280, useWindowDimensions().height * 0.66);

const LONGS = [30, 60, 90, 120, 180];

/** How long, in words: 30 min, 1 h, 1 h 30 min. */
export function longWords(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? t('{n} h', { n: h }) : '', m || !h ? t('{n} min', { n: m }) : ''].filter(Boolean).join(' ');
}

type When = { at: number; long: number; allDay: boolean };

/** When an event is: its day, its time, how long, or the whole day. */
export function WhenField({ value, onChange }: { value: When; onChange: (next: When) => void }) {
  const { at, long, allDay } = value;
  const clock = laterClock(at);
  const longs = allDay || LONGS.includes(long) || long <= 0 ? LONGS : [...LONGS, long].sort((a, b) => a - b);
  const step = (unit: 'day' | 'hour' | 'minute', by: number) => onChange({ ...value, at: stepLater(at, unit, by) });
  return (
    <View style={{ gap: 10 }}>
      <Stepper label={t('Day')} value={laterDay(at)} onStep={(by) => step('day', by)} />
      {allDay ? null : (
        <Row wrap style={{ gap: 16 }}>
          <Stepper label={t('Hour')} value={clock.hour} onStep={(by) => step('hour', by)} />
          <Stepper label={t('Minutes')} value={clock.minute} onStep={(by) => step('minute', by)} />
        </Row>
      )}
      <Row wrap>
        <Chip label={t('Whole day')} selected={allDay} onPress={() => onChange(allDay ? { at: dayOf(at) + 10 * 3_600_000, long: 60, allDay: false } : { at: dayOf(at), long: 24 * 60, allDay: true })} />
        {allDay ? null : longs.map((n) => <Chip key={n} label={longWords(n)} selected={long === n} onPress={() => onChange({ ...value, long: n })} />)}
      </Row>
    </View>
  );
}

const BEFORE: { b: number | null; label: () => string }[] = [
  { b: null, label: () => t('No reminder') },
  { b: 0, label: () => t('At its time') },
  { b: 10, label: () => t('10 min before') },
  { b: 60, label: () => t('1 hour before') },
  { b: 1440, label: () => t('A day before') },
];

/** When an event reminds: `value` minutes before, null for not at all. */
export function BeforeField({ value, allDay, onChange }: { value: number | null; allDay: boolean; onChange: (before: number | null) => void }) {
  if (allDay) {
    return (
      <Row wrap>
        <Chip label={t('No reminder')} selected={value === null} onPress={() => onChange(null)} />
        <Chip label={t('In its morning, 09:00')} selected={value !== null} onPress={() => onChange(0)} />
      </Row>
    );
  }
  const other = value !== null && !BEFORE.some((one) => one.b === value);
  return (
    <Row wrap>
      {BEFORE.map((one) => (
        <Chip key={String(one.b)} label={one.label()} selected={one.b === value} onPress={() => onChange(one.b)} />
      ))}
      {other ? <Chip label={t('{time} before', { time: longWords(value) })} selected /> : null}
    </Row>
  );
}

const REPEATS: { every: Every | null; label: () => string }[] = [
  { every: null, label: () => t('Once') },
  { every: { u: 'd', n: 1 }, label: () => t('Every day') },
  { every: { u: 'w', n: 1 }, label: () => t('Every week') },
  { every: { u: 'm', n: 1 }, label: () => t('Every month') },
  { every: { u: 'y', n: 1 }, label: () => t('Every year') },
];
const sameEvery = (a: Every | null, b: Every | null) => (a === null || b === null ? a === b : a.u === b.u && a.n === b.n);

/** An event as its sheet gives it, to keep. */
export type EventEdit = { text: string; due: number; every: Every | null; ev: NoteEvent; told?: true };

/** A new event, at `start`, or a kept one (`note`) changed, as `more` says what else can be done with it. */
export function EventSheet({ note, start, others, visible, onSave, onClose, children, everyWords }: {
  note: Note | null;
  start: number;
  /** Someone else agreed to it: its time and place change only by a new proposal. */
  others: boolean;
  visible: boolean;
  onSave: (event: EventEdit) => void;
  onClose: () => void;
  children?: React.ReactNode;
  everyWords: (every: Every) => string;
}) {
  const tall = useTall();
  const [text, setText] = useState('');
  const [when, setWhen] = useState<When>({ at: start, long: 60, allDay: false });
  const [where, setWhere] = useState('');
  const [before, setBefore] = useState<number | null>(0);
  const [every, setEvery] = useState<Every | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const ev = note?.ev;
    setText(note?.text ?? '');
    setWhen(note ? { at: startOf(note), long: ev?.l ?? (ev ? 60 : 0), allDay: !!ev?.a } : { at: start, long: 60, allDay: false });
    setWhere(ev?.p ?? '');
    setBefore(ev?.q ? null : ev?.a ? 0 : (ev?.b ?? 0));
    setEvery(note?.every ?? null);
    setMore(false);
  }, [visible, note?.id, start]);
  const save = () => {
    const b = when.allDay ? -MORNING : (before ?? 0);
    const due = when.at - b * 60_000;
    const { p: _p, a: _a, l: _l, q: _q, b: _b, ...kept } = note?.ev ?? { b: 0 };
    onSave({
      text: text.trim(),
      due,
      every,
      // Kept for a time gone by, as for a diary: it is not told as missed.
      ...(due <= Date.now() && !every ? { told: true as const } : {}),
      ev: { ...kept, b, ...(when.long > 0 ? { l: when.long } : {}), ...(when.allDay ? { a: true as const } : {}), ...(where.trim() ? { p: where.trim() } : {}), ...(before === null ? { q: true as const } : {}) },
    });
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={note ? t('Event') : t('New event')}>
      <ScrollView nestedScrollEnabled style={{ maxHeight: tall }} contentContainerStyle={{ gap: 14 }} keyboardShouldPersistTaps="handled">
        <Input value={text} onChangeText={setText} maxLength={MOST_ABOUT} placeholder={t('What is it?')} accessibilityLabel={t('What is it?')} autoFocus={!note} />
        {others ? (
          <Text tone="muted">{`${whenWords(when.at, when.long, when.allDay)}${where ? `\n${where}` : ''}`}</Text>
        ) : (
          <WhenField value={when} onChange={setWhen} />
        )}
        <Field label={t('Reminder')}>
          <BeforeField value={before} allDay={when.allDay} onChange={setBefore} />
        </Field>
        {others ? null : more || where || every ? (
          <>
            <Field label={t('Where')}>
              <Input value={where} onChangeText={setWhere} maxLength={MOST_PLACE} placeholder={t('A place, if you want')} accessibilityLabel={t('Where')} />
            </Field>
            <Field label={t('Repeats')}>
              <Row wrap>
                {REPEATS.map((one) => (
                  <Chip key={one.label()} label={one.label()} selected={sameEvery(one.every, every)} onPress={() => setEvery(one.every)} />
                ))}
                {every && !REPEATS.some((one) => sameEvery(one.every, every)) ? <Chip label={everyWords(every)} selected /> : null}
              </Row>
            </Field>
          </>
        ) : (
          <Row>
            <Chip label={t('Where, and how often')} onPress={() => setMore(true)} />
          </Row>
        )}
        {children}
      </ScrollView>
      <Button title={t('Save')} disabled={!text.trim()} onPress={save} />
    </Sheet>
  );
}

/** What the owner chose of an appointment, beside the poll that carries it (lib/appointment-words.ts). */
export type Proposed = { poll: Poll; follow: { i: string; t?: string; p?: true } | null };

/**
 * An appointment to propose in a chat: from nothing (`draft` null), or one handed over, a new time
 * or an event of another calendar, seen whole before it goes. `asks`: in hidden chats, where a
 * change of it goes only once its owner says yes.
 */
export function AppointmentSheet({ visible, draft, asks = false, onSend, onClose }: { visible: boolean; draft: Draft | null; asks?: boolean; onSend: (proposed: Proposed) => void; onClose: () => void }) {
  const tall = useTall();
  const [text, setText] = useState('');
  const [when, setWhen] = useState<When>({ at: firstLater(), long: 60, allDay: false });
  const [where, setWhere] = useState('');
  const [follow, setFollow] = useState(true);
  useEffect(() => {
    if (!visible) return;
    setText(draft?.t ?? '');
    setWhen(draft ? { at: draft.at, long: draft.l, allDay: !!draft.a } : { at: firstLater(), long: 60, allDay: false });
    setWhere(draft?.p ?? '');
    setFollow(true);
  }, [visible, draft]);
  const again = !!draft?.i;
  const follows = !!draft?.of;
  const about = text.replace(/\s+/g, ' ').trim();
  const place = where.replace(/\s+/g, ' ').trim();
  const end = when.at + when.long * 60_000;
  const past = end <= Date.now();
  const send = () => {
    const i = draft?.i ?? newAppointmentId();
    const poll = appointmentPoll({
      i,
      t: about,
      at: when.at,
      l: when.long,
      ...(when.allDay ? { a: true as const } : {}),
      ...(place ? { p: place } : {}),
      ...(again && draft?.o ? { o: draft.o } : {}),
      ...(follows && follow ? { f: true as const } : {}),
    });
    onSend({ poll, follow: follows && follow ? { i, ...(about !== (draft?.t ?? '').trim() ? { t: about } : {}), ...(place !== (draft?.p ?? '').trim() || !place ? { p: true as const } : {}) } : null });
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={again ? t('Propose a new time') : t('Propose an appointment')}>
      <ScrollView nestedScrollEnabled style={{ maxHeight: tall }} contentContainerStyle={{ gap: 14 }} keyboardShouldPersistTaps="handled">
        {again && draft?.o ? <Text tone="muted">{t('Until they say Yes, it stays at {when}.', { when: `${laterDay(draft.o)} ${clockOf(draft.o)}` })}</Text> : null}
        <Input value={text} onChangeText={setText} maxLength={MOST_ABOUT} placeholder={t('What is it?')} accessibilityLabel={t('What is it?')} autoFocus={!draft} />
        <WhenField value={when} onChange={setWhen} />
        <Field label={t('Where')}>
          <Input value={where} onChangeText={setWhere} maxLength={MOST_PLACE} placeholder={t('A place, if you want')} accessibilityLabel={t('Where')} />
        </Field>
        {draft?.of ? <Text variant="caption" tone="muted">{t('Only what you see here goes. Its guests, notes and links stay in your calendar.')}</Text> : null}
        {follows ? (
          <SwitchLine
            title={asks ? t('Ask me when it changes') : t('Send its changes too')}
            on={follow}
            onPress={() => setFollow((was) => !was)}
            note={asks ? t('When its time, title or place changes in your calendar, Erevos asks you as you open these hidden chats, and sends the change here only once you say Yes. A title or place you changed above stays as you left it.') : t('When its time, title or place changes in your calendar, this phone sends the change here, once you open Erevos. A title or place you changed above stays as you left it.')}
          />
        ) : null}
      </ScrollView>
      {past ? <Text variant="caption" tone="muted">{t('That time has gone by. Choose one ahead.')}</Text> : null}
      <Button title={t('Send')} disabled={!about || past} onPress={send} />
      <View style={{ height: space.xs }} />
    </Sheet>
  );
}
