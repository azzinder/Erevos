// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import type { AgendaItem } from '../lib/agenda';
import { agendaList, dayOf, inDay, isWhole, weekOf } from '../lib/agenda';
import { clockOf } from '../lib/appointment-words';
import { ask } from '../lib/alert';
import { onCollectionMemoryDropped, memoryUri, releaseMemoryUri } from '../lib/collection-memory';
import { useColors } from '../theme/context';
import { spaceCollection } from '../lib/collection-place';
import { isPhoto, tabOf } from '../lib/collection-view';
import { plainError } from '../lib/error-text';
import { forwardTo } from '../lib/forward';
import { messageTo } from '../lib/greet-name';
import { tap } from '../lib/haptics';
import { useHomeCalendar } from '../lib/home-calendar';
import { pinnedNotes } from '../lock/myself-data';
import { canWall } from '../lib/space-channels';
import { linkedRole } from '../lib/devices';
import { ChannelFace } from './channel-face';
import { openChannel, useWallLook, WallPeek } from './wall-peek';
import { ticketOrder, type HomeCard, type HomeKind } from '../lib/home-cards';
import { canWrite, lastLines, onChatLines, opensApart, sendFromCard, type HomeLine } from '../lib/home-chat';
import { rowOfChat } from '../lib/home-rows';
import { shownReminder } from '../lib/home-summary';
import { locale, plural, t } from '../lib/i18n';
import { rowTime, shownName, showsIn, tabUnread, type InboxRow, type InboxShow } from '../lib/inbox';
import { laterLabel } from '../lib/later';
import { inFolder } from '../lib/chat-list';
import { isDue, isWaiting, tickBox, type Note } from '../lib/myself';
import { checksOf } from '../lib/note-text';
import { callNow } from '../lib/one-tap-call';
import { callClock, callKind, callWho, groupCalls, hiddenNumber, keepHistory, keptHistory, type CallHistory } from '../lib/phone-log';
import { keepPrivate } from '../lib/screen-privacy';
import { useStarred } from '../lib/use-starred';
import type { ChatListData } from '../lock/chat-list-data';
import { loadCollection, openThumb, watchCollections, type Collection, type CollectionItem } from '../lock/collection-data';
import { currentSpace } from '../lock/keys';
import { callHistory, onPhoneEvent, phoneFavourites, type Favourite } from '../modules/erevos-phone';
import { radius, space } from '../theme/colors';
import { noteTitle } from '../lib/note-title';
import { partName } from './agenda';
import { useCardFaces } from './card-list';
import { CardIconSign, sideText } from './card-look';
import { RowFace } from './chat-row';
import type { CardFace } from '../lib/card-face';
import { BarcodeView } from './collection-pass';
import { CardFrame, CardLink, CardNone, useInks } from './home-card-frame';
import { PhoneIcon, PhotoIcon, SendIcon } from './icons';
import { NoteText } from './note-text';
import { signOf } from './services';
import { Sheet, Button, Text } from './ui';

// What each card of the home screen's stack shows, closed and open (components/home-stack.tsx). Read
// from where its own screen reads it, and a tap goes there for the rest.

export type HomeCollection = {
  /** Null while it is not read: where it asks for its password (`closed`), or still being read. */
  data: Collection | null;
  closed: boolean;
  /** Counts each time the small pictures held in memory went. */
  fresh: number;
  /** The face of a card or ticket of it. */
  face: (item: CollectionItem) => CardFace;
};

export type HomeWorld = {
  /** Every chat of the space, the archived too. */
  rows: readonly InboxRow[];
  /** Those not archived, of every service; and of All messages, which a service hidden there is not in. */
  live: readonly InboxRow[];
  list: readonly InboxRow[];
  /** The networks that are on, with their names. */
  parts: readonly string[];
  partName: (part: string) => string;
  notes: readonly Note[] | null;
  now: number;
  online: ReadonlySet<string>;
  collection: HomeCollection;
  onOpen: (row: InboxRow) => void;
  onHold: (row: InboxRow) => void;
  /** `answered`: with an answer just sent, so at once. */
  onRead: (row: InboxRow, answered?: boolean) => void;
  /** The list of chats: all, a network's, or a folder's. */
  onList: (at: { show?: InboxShow; folder?: number }) => void;
  /** The wall, whole, where the list of chats would be. */
  onWall: () => void;
};

type Props = { card: HomeCard; first: boolean; world: HomeWorld };

const go = (href: string) => router.push(href as Href);

/** Whether this is a phone whose calls Erevos shows. */
export const canCallHere = (modules: ReadonlySet<string>): boolean => Platform.OS === 'android' && modules.has('phone');

/** The wall: a phone with Erevos on; a linked device holds none of it (app/index.tsx). */
export const canWallHere = (modules: ReadonlySet<string>): boolean => modules.has('erevos') && canWall() && linkedRole() !== 'linked';

// ---- Chats ----

const waits = (row: InboxRow) => (row.unread > 0 || !!row.marked) && !row.muted;
/** What a row says under its name. */
const lineOf = (row: InboxRow) => (row.locked ? t('Locked with a PIN') : row.draft || row.last || (row.imported ? t('Imported chat, goes on here') : t('No messages yet')));

function ChatLine({ row, world }: { row: InboxRow; world: HomeWorld }) {
  const inks = useInks();
  const name = shownName(row);
  const fresh = waits(row);
  return (
    <Pressable
      onPress={() => world.onOpen(row)}
      onLongPress={() => world.onHold(row)}
      accessibilityRole="button"
      accessibilityLabel={[name, row.unread > 0 ? plural(row.unread, '{n} unread message', '{n} unread messages') : '', lineOf(row)].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <RowFace row={row} size={42} online={world.online.has(row.identity)} />
      <View style={styles.grow}>
        <View style={styles.line}>
          <Text variant="bodyStrong" color={inks.ink} numberOfLines={1} style={styles.grow}>
            {name}
          </Text>
          <Text variant="caption" color={inks.soft}>
            {rowTime(row.at, world.now)}
          </Text>
        </View>
        <View style={styles.line}>
          <Text variant="caption" color={fresh ? inks.ink : inks.soft} numberOfLines={1} style={[styles.grow, styles.preview, fresh && styles.strong]}>
            {lineOf(row)}
          </Text>
          {row.unread > 0 ? (
            <View style={[styles.badge, { backgroundColor: row.muted ? inks.faint : inks.badge }]}>
              <Text variant="caption" color={row.muted ? inks.ink : inks.onBadge} style={styles.badgeText}>
                {row.unread > 99 ? '99+' : String(row.unread)}
              </Text>
            </View>
          ) : row.marked ? (
            <View style={[styles.dot, { backgroundColor: inks.badge }]} />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const MOST_ROWS = 6;

/** What is not read, of every network or of one, or a folder's chats. */
export function RowsCard({ card, first, world, folders }: Props & { folders: ChatListData }) {
  const of = card.of ?? '';
  const folder = card.kind === 'folder' ? (folders.folders ?? []).findIndex((one) => one.name === of) : -1;
  const all = useMemo(
    () => (card.kind === 'net' ? world.live.filter((row) => showsIn(row, of as InboxShow)) : card.kind === 'folder' ? inFolder([...world.list], folders, folder < 0 ? null : folder) : world.list),
    [card.kind, of, world.live, world.list, folders, folder],
  );
  const fresh = all.filter(waits);
  const shown = card.kind === 'unread' ? fresh : [...fresh, ...all.filter((row) => !waits(row))];
  const count = card.kind === 'net' ? tabUnread([...all], of as InboxShow) : all.reduce((sum, row) => sum + (row.muted ? 0 : row.unread), 0);
  const name = card.kind === 'unread' ? t('Unread') : card.kind === 'net' ? world.partName(of) : of;
  return (
    <CardFrame
      card={card}
      first={first}
      name={name}
      count={count}
      side={fresh.length > 0 ? fresh.slice(0, 3).map(shownName).join(', ') : t('All read')}
      mark={card.kind === 'net' ? (ink) => <Glyph text={signOf(of, name).glyph} ink={ink} /> : undefined}
    >
      {shown.slice(0, MOST_ROWS).map((row) => (
        <ChatLine key={row.identity} row={row} world={world} />
      ))}
      {shown.length === 0 ? <CardNone text={card.kind === 'unread' ? t('All read') : t('No chats yet')} /> : null}
      <CardLink
        label={card.kind === 'net' ? t('All of {name}', { name }) : card.kind === 'folder' ? t('The whole folder') : t('All chats')}
        onPress={() => world.onList(card.kind === 'net' ? { show: of as InboxShow } : card.kind === 'folder' ? { folder } : {})}
      />
    </CardFrame>
  );
}

function Glyph({ text, ink }: { text: string; ink: string }) {
  const inks = useInks();
  return (
    <View style={[styles.glyph, { backgroundColor: inks.faint }]}>
      <Text color={ink} numberOfLines={1} style={{ fontSize: text.length > 2 ? 10 : 13, fontWeight: '800' }}>
        {text}
      </Text>
    </View>
  );
}

const LINES = 5;

/** One chat: its last messages, and an answer, in its place; one that asks for something opens its own screen. */
export function ChatCard({ card, first, world, open }: Props & { open: boolean }) {
  const row = rowOfChat(world.rows, card.of ?? '')!;
  const name = shownName(row);
  const apart = opensApart(row);
  return (
    <CardFrame
      card={card}
      first={first}
      name={name}
      // One locked with its PIN shows its name alone.
      count={row.locked || row.muted ? 0 : row.unread}
      locked={!!row.locked}
      side={lineOf(row)}
      mark={() => <RowFace row={row} size={34} online={world.online.has(row.identity)} />}
      onDoor={apart ? () => world.onOpen(row) : undefined}
    >
      {open && !apart ? <ChatBody row={row} name={name} world={world} /> : null}
    </CardFrame>
  );
}

function ChatBody({ row, name, world }: { row: InboxRow; name: string; world: HomeWorld }) {
  const inks = useInks();
  const [lines, setLines] = useState<HomeLine[] | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');
  const latest = useRef(row);
  latest.current = row;
  useEffect(() => {
    let live = true;
    let turn = 0;
    const read = () => {
      const mine = ++turn;
      lastLines(latest.current, LINES).then(
        (list) => live && mine === turn && setLines(list),
        () => live && mine === turn && setLines([]),
      );
    };
    read();
    const stop = onChatLines(latest.current, read);
    return () => {
      live = false;
      stop();
    };
    // Read anew with what the list says of it: a message of ours from another device too.
  }, [row.identity, row.at, row.unread, row.last]);
  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setNote('');
    try {
      const came = await sendFromCard(row, text);
      if (came === 'stays') setNote(t('It did not go. It may wait in its own chat to be sent again: your words stay here.'));
      else setDraft('');
      if (came === 'there') {
        forwardTo(row.identity.startsWith('group:') ? row.identity : `contact:${row.identity}`, { text, photo: null });
        world.onOpen(row);
        return;
      }
      if (came === 'sent' && (row.unread > 0 || row.marked)) world.onRead(row, true);
      setLines(await lastLines(row, LINES).catch(() => []));
    } finally {
      setSending(false);
    }
  };
  return (
    <>
      {lines === null ? <ActivityIndicator color={inks.ink} /> : lines.length === 0 ? <CardNone text={t('No messages yet')} /> : null}
      {(lines ?? []).map((line) => (
        <View key={line.id} style={[styles.bubble, line.mine ? [styles.mine, { backgroundColor: inks.badge }] : { backgroundColor: inks.faint }]}>
          {line.by && !line.mine ? (
            <Text variant="caption" color={inks.ink} style={styles.strong} numberOfLines={1}>
              {line.by}
            </Text>
          ) : null}
          <Text color={line.mine ? inks.onBadge : inks.ink} numberOfLines={6}>
            {line.text}
          </Text>
        </View>
      ))}
      {canWrite(row) ? (
        <View style={[styles.field, { borderColor: inks.soft, backgroundColor: inks.faint }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={messageTo(name)}
            placeholderTextColor={inks.soft}
            accessibilityLabel={messageTo(name)}
            style={[styles.input, { color: inks.ink }]}
            multiline
            // A browser's field is two lines high until told; a phone's grows by itself.
            numberOfLines={Platform.OS === 'web' ? 1 : undefined}
            maxLength={4000}
          />
          <Pressable
            onPress={() => void send()}
            disabled={!draft.trim() || sending}
            accessibilityRole="button"
            accessibilityLabel={t('Send')}
            accessibilityState={{ disabled: !draft.trim() || sending }}
            hitSlop={6}
            style={({ pressed }) => [styles.send, { backgroundColor: inks.badge, opacity: draft.trim() && !sending ? (pressed ? 0.7 : 1) : 0.45 }]}
          >
            <SendIcon color={inks.onBadge} cut={inks.badge} size={18} />
          </Pressable>
        </View>
      ) : null}
      {note ? (
        <Text variant="caption" color={inks.ink} accessibilityLiveRegion="polite">
          {note}
        </Text>
      ) : null}
      <View style={styles.links}>
        {row.unread > 0 ? <CardLink label={t('Mark as read')} onPress={() => world.onRead(row)} /> : null}
        <CardLink label={t('Open the chat')} onPress={() => world.onOpen(row)} />
      </View>
    </>
  );
}

export function StarredCard({ card, first, world }: Props) {
  const rows = useStarred();
  return (
    <CardFrame card={card} first={first} name={t('Starred messages')} side={rows?.[0]?.name}>
      {(rows ?? []).slice(0, 5).map((m) => (
        <CardRow key={m.key} title={m.name} line={m.line} at={rowTime(m.at, world.now)} onPress={() => go(m.href)} />
      ))}
      {rows && rows.length === 0 ? <CardNone text={t('No starred messages. Press and hold a message in a chat, then tap Star.')} /> : null}
      <CardLink label={t('All the starred')} onPress={() => go('/starred')} />
    </CardFrame>
  );
}

/** A line of a card: a name, a few words, and when, or a button at its right. */
function CardRow({ title, line, at, strong, lead, end, onPress }: { title: string; line?: string; at?: string; strong?: boolean; lead?: React.ReactNode; end?: React.ReactNode; onPress: () => void }) {
  const inks = useInks();
  return (
    <View style={styles.row}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={[title, line, at].filter(Boolean).join(', ')} style={({ pressed }) => [styles.rowPress, pressed && styles.pressed]}>
        {lead}
        <View style={styles.grow}>
          <Text variant="bodyStrong" color={inks.ink} numberOfLines={1}>
            {title}
          </Text>
          {line ? (
            <Text variant="caption" color={strong ? inks.ink : inks.soft} numberOfLines={2} style={styles.preview}>
              {line}
            </Text>
          ) : null}
        </View>
        {at ? (
          <Text variant="caption" color={inks.soft}>
            {at}
          </Text>
        ) : null}
      </Pressable>
      {end}
    </View>
  );
}

// ---- «Εγώ» ----

const NO_NOTES: readonly Note[] = [];
const weekday = (at: number) => {
  try {
    return new Date(at).toLocaleDateString(locale(), { weekday: 'short' });
  } catch {
    return '';
  }
};
const dayWords = (at: number) => {
  try {
    return new Date(at).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  } catch {
    return '';
  }
};

export function CalendarCard({ card, first, world }: Props) {
  const items = useHomeCalendar(world.notes ?? NO_NOTES, world.now, noteTitle);
  const today = dayOf(world.now);
  const [day, setDay] = useState<number | null>(null);
  const parts = useMemo(() => agendaList(items, world.now), [items, world.now]);
  const next = parts.find(({ part }) => part === 'today')?.items[0] ?? parts.find(({ part }) => part === 'tomorrow')?.items[0] ?? null;
  const side = next ? `${next.start >= dayOf(today, 1) ? `${t('Tomorrow')} ` : ''}${isWhole(next) ? '' : `${clockOf(next.start)} `}${next.title}` : t('Nothing soon');
  return (
    <CardFrame card={card} first={first} name={t('Agenda')} side={side}>
      <Week from={weekOf(world.now)} today={today} chosen={day} items={items} onDay={(at) => setDay((was) => (was === at ? null : at))} />
      {day !== null ? (
        <Events title={dayWords(day)} items={inDay(items, day)} />
      ) : (
        <>
          {parts.filter(({ part }) => part === 'missed').map(({ part, items: some }) => <Events key={part} title={partName(part)} items={some} />)}
          <Events title={t('Today')} items={parts.find(({ part }) => part === 'today')?.items ?? []} />
          {parts.filter(({ part }) => part === 'tomorrow').map(({ part, items: some }) => <Events key={part} title={partName(part)} items={some} />)}
        </>
      )}
      <CardLink label={t('The whole Agenda')} onPress={() => go('/myself?part=agenda')} />
    </CardFrame>
  );
}

function Week({ from, today, chosen, items, onDay }: { from: number; today: number; chosen: number | null; items: readonly AgendaItem[]; onDay: (at: number) => void }) {
  const inks = useInks();
  return (
    <View style={styles.week}>
      {Array.from({ length: 7 }, (_, i) => dayOf(from, i)).map((at) => {
        const on = chosen === null ? at === today : at === chosen;
        const some = inDay(items, at).length;
        return (
          <Pressable
            key={at}
            onPress={() => {
              tap();
              onDay(at);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${dayWords(at)}${some > 0 ? `, ${plural(some, '{n} event', '{n} events')}` : ''}`}
            style={({ pressed }) => [styles.day, on && { backgroundColor: inks.badge }, pressed && styles.pressed]}
          >
            <Text variant="caption" color={on ? inks.onBadge : inks.soft} numberOfLines={1} style={styles.dayName}>
              {weekday(at)}
            </Text>
            <Text variant="bodyStrong" color={on ? inks.onBadge : inks.ink}>
              {String(new Date(at).getDate())}
            </Text>
            <View style={[styles.dayDot, some > 0 && { backgroundColor: on ? inks.onBadge : inks.ink }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const MOST_EVENTS = 5;
function Events({ title, items }: { title: string; items: readonly AgendaItem[] }) {
  const inks = useInks();
  return (
    <View style={{ gap: 4 }}>
      <Text variant="caption" color={inks.soft} style={styles.strong}>
        {title}
      </Text>
      {items.length === 0 ? (
        <Text color={inks.soft}>{t('Nothing this day')}</Text>
      ) : (
        items.slice(0, MOST_EVENTS).map((item) => (
          <CardRow
            key={item.key}
            title={item.title}
            line={item.place}
            lead={
              <Text variant="label" color={inks.ink} style={styles.hour}>
                {isWhole(item) ? t('All day') : clockOf(item.start)}
              </Text>
            }
            onPress={() => go(item.born ? item.born.href : item.note ? `/myself?show=${item.note}` : '/myself?part=agenda')}
          />
        ))
      )}
      {items.length > MOST_EVENTS ? (
        <Text variant="caption" color={inks.soft}>
          {plural(items.length - MOST_EVENTS, 'One more', '{n} more')}
        </Text>
      ) : null}
    </View>
  );
}

/** What a note says in a line: its first one, and how many boxes are left. */
function noteSide(note: Note): string {
  if (note.pin) return t('Locked note');
  const { done, all } = checksOf(note.text);
  return all > done ? `${noteTitle(note)}, ${plural(all - done, '{n} box left', '{n} boxes left')}` : noteTitle(note);
}

export function MyselfCard({ card, first, world }: Props) {
  const notes = world.notes ?? NO_NOTES;
  const latest = useMemo(() => notes.filter((note) => !note.ev).sort((a, b) => b.at - a.at).slice(0, 3), [notes]);
  const reminder = shownReminder(notes, world.now);
  const due = notes.filter((note) => isDue(note, world.now)).length;
  const side = reminder?.due ? noteSide(reminder.note) : latest[0] ? noteSide(latest[0]) : reminder ? noteSide(reminder.note) : undefined;
  return (
    <CardFrame card={card} first={first} name={t('Me')} count={due} said={due > 0 ? `${t('Reminders')}: ${due}` : undefined} side={side}>
      {reminder && !latest.includes(reminder.note) ? <NoteRow note={reminder.note} world={world} /> : null}
      {latest.map((note) => (
        <NoteRow key={note.id} note={note} world={world} />
      ))}
      {notes.length === 0 ? <CardNone text={t('Notes, links and reminders only you see')} /> : null}
      <CardLink label={t('All your notes')} onPress={() => go('/myself')} />
    </CardFrame>
  );
}

function NoteRow({ note, world }: { note: Note; world: HomeWorld }) {
  const timed = note.due !== undefined && (isDue(note, world.now) || isWaiting(note, world.now));
  return <CardRow title={noteSide(note)} line={timed ? laterLabel(note.due!) : undefined} strong={isDue(note, world.now)} at={timed ? undefined : rowTime(note.at, world.now)} onPress={() => go(`/myself?show=${note.id}`)} />;
}

/** The note pinned last, its words in sight, and the other pinned ones under it by name. */
export function PinnedCard({ card, first, world }: Props) {
  const [top, ...others] = useMemo(() => pinnedNotes(world.notes ?? NO_NOTES), [world.notes]);
  return (
    <CardFrame card={card} first={first} name={top && !card.quiet ? noteTitle(top) : KIND_NAMES.pinned()} side={top && !top.pin ? boxesLeft(top) : undefined}>
      {!top && world.notes ? <CardNone text={t('No note is pinned yet. Pin one from its menu in Me.')} /> : null}
      {/* One locked with its PIN shows only that, and opens where it asks for it. */}
      {top && !top.pin ? <NoteWords note={top} /> : null}
      {(top?.pin ? [top, ...others] : others).slice(0, MOST_ROWS).map((note) => (
        <NoteRow key={note.id} note={note} world={world} />
      ))}
      <CardLink label={top && !top.pin ? t('Open the note') : t('All your notes')} onPress={() => go(top && !top.pin ? `/myself?show=${top.id}` : '/myself')} />
    </CardFrame>
  );
}

export function NoteCard({ card, first, world }: Props) {
  const note = world.notes?.find((one) => one.id === card.of);
  if (!note) return null;
  return (
    <CardFrame card={card} first={first} name={noteTitle(note)} locked={!!note.pin} side={note.pin ? undefined : boxesLeft(note)} onDoor={note.pin ? () => go(`/myself?show=${note.id}`) : undefined}>
      <NoteWords note={note} />
      <CardLink label={t('Open the note')} onPress={() => go(`/myself?show=${note.id}`)} />
    </CardFrame>
  );
}

function boxesLeft(note: Note): string | undefined {
  const { done, all } = checksOf(note.text);
  return all > 0 ? plural(all - done, '{n} box left', '{n} boxes left') : undefined;
}

const MOST_WORDS = 900;
function NoteWords({ note }: { note: Note }) {
  const inks = useInks();
  const long = note.text.length > MOST_WORDS;
  if (!note.text) return <CardNone text={noteTitle(note)} />;
  // Cut at a line, so a box shown is a whole one and its line the same line of the note.
  const text = long ? note.text.slice(0, Math.max(note.text.lastIndexOf('\n', MOST_WORDS), 1) || MOST_WORDS) : note.text;
  return <NoteText text={text} ink={{ color: inks.ink }} onToggle={(line) => void tickBox(note.id, line).catch((error) => ask(t('Not done'), plainError(error), [{ text: t('OK') }]))} />;
}

export function RemindersCard({ card, first, world }: Props) {
  const notes = world.notes ?? NO_NOTES;
  const due = notes.filter((note) => isDue(note, world.now)).sort((a, b) => b.due! - a.due!);
  const next = notes.filter((note) => isWaiting(note, world.now)).sort((a, b) => a.due! - b.due!);
  const side = due[0] ? noteSide(due[0]) : next[0] ? laterLabel(next[0].due!) : t('Nothing soon');
  return (
    <CardFrame card={card} first={first} name={t('Reminders')} count={due.length} said={due.length > 0 ? plural(due.length, '{n} reminder came', '{n} reminders came') : undefined} side={side}>
      {[...due, ...next].slice(0, MOST_ROWS).map((note) => (
        <NoteRow key={note.id} note={note} world={world} />
      ))}
      {due.length + next.length === 0 ? <CardNone text={t('No reminders to come.')} /> : null}
      <CardLink label={t('New reminder')} onPress={() => router.setParams({ remind: '1' })} />
    </CardFrame>
  );
}

// ---- The Collection ----

const NO_ITEMS: CollectionItem[] = [];

/** The Collection for its cards, while home shows (`on`): read anew as it changes. What is shown of it keeps home out of screenshots, as the Collection's own screen is. */
export function useHomeCollection(on: boolean, cards: readonly HomeCard[]): HomeCollection {
  const [data, setData] = useState<Collection | null>(null);
  const [fresh, setFresh] = useState(0);
  useFocusEffect(
    useCallback(() => {
      if (!on) {
        setData(null);
        return;
      }
      let live = true;
      let place: ReturnType<typeof spaceCollection>;
      try {
        place = spaceCollection();
      } catch {
        return;
      }
      const read = () => loadCollection(place).then((kept) => live && setData(kept), () => live && setData(null));
      keepPrivate('home', true);
      void read();
      // Its small pictures and its cards' faces went as the Collection closed: read again.
      setFresh((n) => n + 1);
      const stop = watchCollections((of, event) => {
        if (event === 'changed' && of.holder === 'space' && of.space === place.space) void read();
      });
      return () => {
        live = false;
        stop();
        keepPrivate('home', false);
      };
    }, [on]),
  );
  // Its cards' faces, read for all those on home at once.
  const passes = cards.flatMap((card) => (card.kind === 'pass' && card.of ? [card.of] : [])).join('|');
  // Which of them are tickets, their files say: for the card of all the tickets every one is read.
  const every = cards.some((card) => card.kind === 'tickets');
  const items = useMemo(() => (data && (every || passes) ? data.items.filter((item) => (every ? tabOf(item) === 'cards' : passes.split('|').includes(item.id))) : NO_ITEMS), [data, every, passes]);
  const face = useCardFaces(items, on, fresh);
  return { data: on ? data : null, closed: !on, fresh, face };
}

// The small pictures on home, as addresses an Image can show; they go as home does, and when the space locks.
const thumbs = new Map<string, string>();
onCollectionMemoryDropped(() => thumbs.clear());
const MOST_THUMBS = 40;

function Thumb({ item, size, round = 10 }: { item: CollectionItem; size: number; round?: number }) {
  const inks = useInks();
  const [uri, setUri] = useState<string | null>(thumbs.get(item.id) ?? null);
  useEffect(() => {
    const kept = thumbs.get(item.id);
    setUri(kept ?? null);
    if (kept || !item.thumb) return;
    let live = true;
    openThumb(item).then((bytes) => {
      // Gone meanwhile (the space locked): none is made.
      if (!bytes || !live) return;
      const made = memoryUri(bytes, 'image/jpeg');
      thumbs.set(item.id, made);
      if (thumbs.size > MOST_THUMBS) {
        const [oldest, its] = [...thumbs][0];
        thumbs.delete(oldest);
        releaseMemoryUri(its);
      }
      setUri(made);
    }, () => undefined);
    return () => {
      live = false;
    };
  }, [item.id, item.thumb]);
  const box = { width: size, height: size, borderRadius: round };
  return uri ? (
    <Image source={{ uri }} style={box} resizeMode="cover" accessibilityIgnoresInvertColors />
  ) : (
    <View style={[box, { backgroundColor: inks.faint, alignItems: 'center', justifyContent: 'center' }]}>
      <PhotoIcon color={inks.ink} size={Math.min(24, size * 0.5)} />
    </View>
  );
}

/** What each card is called, and a word on it; one of a chat, a folder, a note or a network has its own name. */
export const KIND_NAMES: Record<Exclude<HomeKind, 'net' | 'chat' | 'folder' | 'channel' | 'note'>, () => string> = {
  wall: () => t('Wall'),
  unread: () => t('Unread'),
  starred: () => t('Starred messages'),
  calendar: () => t('Agenda'),
  myself: () => t('Me'),
  pinned: () => t('Pinned note'),
  reminders: () => t('Reminders'),
  photos: () => t('Photos'),
  videos: () => t('Videos'),
  music: () => t('Music'),
  files: () => t('Files'),
  radio: () => t('Radio'),
  tv: () => t('TV'),
  immich: () => 'Immich',
  pass: () => t('Card'),
  tickets: () => t('Tickets'),
  missed: () => t('Missed'),
  favourites: () => t('Favourites'),
};
const NOTHING: Partial<Record<HomeKind, () => string>> = {
  photos: () => t('No photos here yet.'),
  videos: () => t('No videos here yet.'),
  music: () => t('No music here yet.'),
  files: () => t('No files here yet.'),
  radio: () => t('No stations here yet.'),
  tv: () => t('No channels here yet.'),
};

const nameOfFile = (item: CollectionItem) => item.file.name.replace(/\.[a-z0-9]{1,5}$/i, '') || item.file.name;

/** One part of the Collection: photos and videos as pictures, the rest by name. Where the Collection asks for its password, its name alone, and a tap asks. */
export function CollectionCardHere({ card, first, world }: Props) {
  const { width } = useWindowDimensions();
  const [room, setRoom] = useState(0);
  const { data, closed } = world.collection;
  const kind = card.kind;
  const name = KIND_NAMES[kind as 'photos']();
  const open = () => go(`/collection?tab=${kind}`);
  const pictures = kind === 'photos' || kind === 'videos';
  const items = useMemo(
    () => (data && kind !== 'radio' && kind !== 'tv' && kind !== 'immich' ? data.items.filter((item) => (kind === 'photos' ? isPhoto(item) && tabOf(item) === 'photos' : tabOf(item) === kind)).sort((a, b) => b.at - a.at || b.added - a.added) : []),
    [data, kind],
  );
  const names = kind === 'radio' ? (data?.stations ?? []) : kind === 'tv' ? (data?.channels ?? []) : [];
  const total = items.length + names.length;
  // Immich's pictures stay on their server: its card is the way there.
  if (closed || kind === 'immich') return <CardFrame card={card} first={first} name={name} locked={closed} onDoor={open} />;
  const side = pictures ? undefined : total > 0 ? (items[0] ? nameOfFile(items[0]) : names[0].name) : undefined;
  const across = 3;
  const size = Math.floor(((room || Math.min(width, 760) - 64) - 6 * (across - 1)) / across);
  return (
    <CardFrame
      card={card}
      first={first}
      name={name}
      side={data && total === 0 ? t('Empty') : side}
      sideView={
        pictures && items.length > 0 ? (
          <View style={styles.faces}>
            {items.slice(0, 3).map((item) => (
              <Thumb key={`${item.id}|${world.collection.fresh}`} item={item} size={38} round={9} />
            ))}
          </View>
        ) : undefined
      }
    >
      {pictures ? (
        <View style={styles.grid} onLayout={(event) => setRoom(Math.floor(event.nativeEvent.layout.width))}>
          {items.slice(0, 9).map((item) => (
            <Pressable key={`${item.id}|${world.collection.fresh}`} onPress={open} accessibilityRole="imagebutton" accessibilityLabel={nameOfFile(item)} style={({ pressed }) => pressed && styles.pressed}>
              <Thumb item={item} size={size} />
            </Pressable>
          ))}
        </View>
      ) : items.length > 0 ? (
        items.slice(0, MOST_ROWS).map((item) => <CardRow key={item.id} title={nameOfFile(item)} at={rowTime(item.at, world.now)} onPress={open} />)
      ) : (
        names.slice(0, MOST_ROWS).map((one) => <CardRow key={one.id} title={one.name} onPress={open} />)
      )}
      {data && total === 0 ? <CardNone text={NOTHING[kind]!()} /> : null}
      <CardLink label={t('Open the Collection')} onPress={open} />
    </CardFrame>
  );
}

/** One card or ticket of the Collection, its barcode a tap away. */
export function PassCard({ card, first, world }: Props) {
  const { data, closed, face } = world.collection;
  const item = data?.items.find((one) => one.id === card.of);
  const open = () => go('/collection?tab=cards');
  const [room, setRoom] = useState(0);
  // Not read, its name is not known here: the catalogue that says it is behind the same password.
  if (closed || !item) return <CardFrame card={card} first={first} name={t('Card')} locked={closed} onDoor={open} />;
  const its = face(item);
  return (
    <CardFrame card={card} first={first} name={its.name || t('Card')} face={its} side={sideText(its)} mark={(ink) => <CardIconSign icon={its.icon} color={ink} />}>
      {its.lines.map((line, i) => (
        <PassLine key={`${i}-${line.label}`} {...line} />
      ))}
      {its.barcode ? (
        <View style={styles.code} onLayout={(event) => setRoom(Math.floor(event.nativeEvent.layout.width))}>
          {room > 0 ? <BarcodeView barcode={its.barcode} width={room - 24} /> : null}
        </View>
      ) : null}
      <CardLink label={t('Open the Collection')} onPress={open} />
    </CardFrame>
  );
}

/** All the tickets, the one that comes next first; those whose time has passed are last. */
export function TicketsCard({ card, first, world }: Props) {
  const { data, closed, face } = world.collection;
  const open = () => go('/collection?tab=cards');
  if (closed) return <CardFrame card={card} first={first} name={KIND_NAMES.tickets()} locked onDoor={open} />;
  const tickets = ticketOrder(
    (data?.items ?? []).filter((item) => tabOf(item) === 'cards').map((item) => ({ id: item.id, its: face(item), when: face(item).when })).filter(({ its }) => its.kind === 'ticket'),
    world.now,
  );
  return (
    <CardFrame card={card} first={first} name={KIND_NAMES.tickets()} side={tickets[0]?.its.name}>
      {tickets.slice(0, MOST_ROWS).map(({ id, its }) => (
        <CardRow key={id} title={its.name || t('Card')} at={sideText(its)} onPress={open} />
      ))}
      {data && tickets.length === 0 ? <CardNone text={t('No tickets here yet.')} /> : null}
      <CardLink label={t('Open the Collection')} onPress={open} />
    </CardFrame>
  );
}

function PassLine({ label, value }: { label: string; value: string }) {
  const inks = useInks();
  return (
    <View style={styles.line}>
      <Text variant="caption" color={inks.soft} style={styles.grow}>
        {label}
      </Text>
      <Text variant="bodyStrong" color={inks.ink}>
        {value}
      </Text>
    </View>
  );
}

// ---- The wall ----

/** The whole wall, or one channel of it: its last posts, read once they have been in sight (components/wall-peek.tsx). */
export function WallCard({ card, first, world }: Props) {
  const colors = useColors();
  const of = card.of;
  const look = useWallLook(of);
  const channel = look?.channel ?? null;
  // A channel that is not there any more: the stack leaves it out (cardsThere), once it knows.
  if (of !== undefined && !channel) return null;
  const last = look?.posts[0];
  const words = last ? last.text.split('\n')[0] || (last.files.some((file) => file.kind === 'photo') ? t('Photo') : last.files.length > 0 ? t('File') : '') : '';
  const fresh = look?.fresh ?? 0;
  return (
    <CardFrame
      card={card}
      first={first}
      name={channel ? channel.name : KIND_NAMES.wall()}
      mark={channel ? () => <ChannelFace id={channel.id} name={channel.name} picture={channel.picture} size={32} /> : undefined}
      count={fresh}
      said={`${t('New on the wall')}: ${fresh}`}
      side={words}
    >
      {last ? (
        // The posts are cards of their own, drawn for the look's ground.
        <View style={{ backgroundColor: colors.background, borderRadius: 18 }}>
          <WallPeek of={of} />
        </View>
      ) : look ? (
        <CardNone text={channel ? t('Nothing here yet.') : t('Your wall is empty')} />
      ) : null}
      <CardLink label={channel ? t('Open the channel') : t('The whole wall')} onPress={() => (channel ? openChannel(channel.id) : world.onWall())} />
    </CardFrame>
  );
}

// ---- The Phone ----

const spaceKey = () => {
  try {
    return currentSpace();
  } catch {
    return null;
  }
};

const callOrSay = (number: string) => void callNow(number).catch((error) => ask(t('Not done'), t('Not called. {error}', { error: plainError(error) }), [{ text: t('OK') }]));

export function MissedCard({ card, first, world }: Props) {
  const [history, setHistory] = useState<CallHistory | null>(() => keptHistory(spaceKey()));
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const read = () => {
        const of = spaceKey();
        void callHistory().then((found) => {
          keepHistory(of, found);
          if (live) setHistory(found);
        }, () => undefined);
      };
      read();
      const changed = onPhoneEvent('onHistory', read);
      return () => {
        live = false;
        changed?.remove();
      };
    }, []),
  );
  const from = dayOf(world.now, -6);
  const missed = useMemo(() => groupCalls((history?.calls ?? []).filter((call) => callKind(call.type) === 'missed' && call.at >= from)), [history, from]);
  // The number is of those not seen yet, as the phone's own notice counts them.
  const fresh = (history?.calls ?? []).filter((call) => callKind(call.type) === 'missed' && call.isNew).length;
  const all = () => go('/phone?tab=recents');
  return (
    <CardFrame card={card} first={first} name={t('Missed')} count={fresh} said={fresh > 0 ? plural(fresh, '{n} missed call', '{n} missed calls') : undefined} side={missed[0] ? callWho(missed[0].calls[0]) : t('None missed')}>
      {missed.slice(0, 5).map((row) => {
        const call = row.calls[0];
        const who = callWho(call);
        return (
          <CardRow
            key={row.key}
            title={row.calls.length > 1 ? `${who} (${row.calls.length})` : who}
            at={call.at >= dayOf(world.now) ? callClock(call.at) : rowTime(call.at, world.now)}
            onPress={all}
            end={hiddenNumber(call) ? null : <CallButton name={who} onPress={() => callOrSay(call.number)} />}
          />
        );
      })}
      {missed.length === 0 ? <CardNone text={history && !history.allowed ? t('Open Calls to let Erevos read the calls.') : t('No missed calls in the last week.')} /> : null}
      <CardLink label={t('All calls')} onPress={all} />
    </CardFrame>
  );
}

function CallButton({ name, onPress }: { name: string; onPress: () => void }) {
  const inks = useInks();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('Call {name}', { name })} hitSlop={4} style={({ pressed }) => [styles.call, { borderColor: inks.soft }, pressed && styles.pressed]}>
      <PhoneIcon color={inks.ink} size={18} />
    </Pressable>
  );
}

function Person({ one, size }: { one: Favourite; size: number }) {
  const inks = useInks();
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (one.photo) return <Image source={{ uri: one.photo }} style={round} accessibilityIgnoresInvertColors />;
  return (
    <View style={[round, { backgroundColor: inks.badge, alignItems: 'center', justifyContent: 'center' }]}>
      <Text color={inks.onBadge} style={{ fontSize: size * 0.42, lineHeight: size * 0.56, fontWeight: '700' }}>
        {[...one.name.trim()][0]?.toUpperCase() ?? '☏'}
      </Text>
    </View>
  );
}

/** The phone's starred contacts: a tap calls; one with several numbers and no default asks which. */
export function FavouritesCard({ card, first }: Props) {
  const [found, setFound] = useState<{ allowed: boolean; favourites: Favourite[] } | null>(null);
  const [choosing, setChoosing] = useState<Favourite | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      phoneFavourites().then((list) => live && setFound(list), () => live && setFound({ allowed: false, favourites: [] }));
      return () => {
        live = false;
      };
    }, []),
  );
  const people = found?.favourites ?? [];
  const call = (one: Favourite) => {
    const only = one.primary || (one.numbers.length === 1 ? one.numbers[0].number : '');
    if (only) callOrSay(only);
    else setChoosing(one);
  };
  return (
    <>
      <CardFrame
        card={card}
        first={first}
        name={t('Favourites')}
        side={found && people.length === 0 ? t('Empty') : undefined}
        sideView={
          people.length > 0 ? (
            <View style={styles.faces}>
              {people.slice(0, 4).map((one) => (
                <Person key={one.id} one={one} size={32} />
              ))}
            </View>
          ) : undefined
        }
      >
        <View style={styles.people}>
          {people.slice(0, 12).map((one) => (
            <FavouriteFace key={one.id} one={one} onPress={() => call(one)} />
          ))}
        </View>
        {found && people.length === 0 ? <CardNone text={found.allowed ? t('No favourites yet. The contacts you star show here, to call at a tap.') : t("Android does not let Erevos read the phone's contacts yet.")} /> : null}
        <CardLink label={t('Open the favourites')} onPress={() => go('/phone?tab=favourites')} />
      </CardFrame>
      <Sheet visible={choosing !== null} onClose={() => setChoosing(null)} title={choosing?.name}>
        {(choosing?.numbers ?? []).map((n) => (
          <Button
            key={n.number}
            title={[n.label, n.shown || n.number].filter(Boolean).join(' · ')}
            kind="secondary"
            onPress={() => {
              setChoosing(null);
              callOrSay(n.number);
            }}
          />
        ))}
      </Sheet>
    </>
  );
}

function FavouriteFace({ one, onPress }: { one: Favourite; onPress: () => void }) {
  const inks = useInks();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('Call {name}', { name: one.name })} style={({ pressed }) => [styles.person, pressed && styles.pressed]}>
      <Person one={one} size={54} />
      <Text variant="caption" color={inks.ink} numberOfLines={1}>
        {one.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.65 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52 },
  rowPress: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  preview: { fontSize: 14 },
  strong: { fontWeight: '700' },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 12, fontWeight: '800' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  glyph: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  bubble: { alignSelf: 'flex-start', maxWidth: '82%', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8 },
  mine: { alignSelf: 'flex-end' },
  field: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, minHeight: 46, borderRadius: 23, borderWidth: 1, paddingLeft: 16, paddingRight: 5, paddingVertical: 4, marginTop: 2 },
  input: { flex: 1, minWidth: 0, minHeight: 36, maxHeight: 120, paddingVertical: 8, fontSize: 15 },
  send: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: space.xl },
  week: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2, paddingVertical: 7, borderRadius: radius.md },
  dayName: { fontSize: 12 },
  dayDot: { width: 5, height: 5, borderRadius: 3 },
  hour: { width: 66, fontSize: 14, fontVariant: ['tabular-nums'] },
  faces: { flexDirection: 'row', gap: 5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  code: { borderRadius: 14, backgroundColor: '#FFFFFF', padding: 12, alignItems: 'center' },
  call: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  people: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md },
  person: { width: '25%', alignItems: 'center', gap: 5, paddingHorizontal: 2 },
});
