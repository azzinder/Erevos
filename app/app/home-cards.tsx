// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Redirect } from 'expo-router';
import { AppState, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';

import { noteTitle } from '../lib/note-title';
import { useCardFaces } from '../components/card-list';
import { useCardScale } from '../components/card-look';
import { useChatList } from '../components/chat-actions';
import { RowFace } from '../components/chat-row';
import { SwitchLine } from '../components/chat-rules';
import { CollectionGate } from '../components/collection-gate';
import { CardSign } from '../components/home-card-frame';
import { canCallHere, canWallHere, KIND_NAMES } from '../components/home-card-kinds';
import { CardOptions } from '../components/home-stack';
import { CheckIcon, ChevronIcon, PlusIcon } from '../components/icons';
import { ChannelFace } from '../components/channel-face';
import { useWallLook } from '../components/wall-peek';
import { Segments } from '../components/segments';
import { Button, Card, Input, Page, Row, SectionTitle, Sheet, Text } from '../components/ui';
import { CARD_PAINT } from '../lib/card-face';
import { changeHome, folderName, homeCardsOf, makeFolder, putInFolder, setHomeShows, type ChatListPlace } from '../lib/chat-list';
import { spaceCollection } from '../lib/collection-place';
import { tabOf } from '../lib/collection-view';
import { press } from '../lib/haptics';
import { addCard, cardKey, changeCard, colourOf, dropCard, hasCard, MAX_HOME_CARDS, moveCard, splitUnread, unreadApart, type HomeCard, type HomeKind } from '../lib/home-cards';
import { homeNow, rowOfChat, type HomeNow } from '../lib/home-rows';
import { t } from '../lib/i18n';
import { shownName } from '../lib/inbox';
import { useModules } from '../lib/modules';
import { myNotes, onNotesChanged, type Note } from '../lib/myself';
import { loadCollection, type CollectionItem } from '../lock/collection-data';
import { MAX_FOLDER_NAME, MAX_FOLDERS } from '../lock/chat-list-data';
import { isPasswordLocked, loadLockConfig } from '../lock/config';
import { currentSpace } from '../lock/keys';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';

// Appearance, or ⋯ on home → Cards of the home screen: which cards the stack has, in what order, and
// how each looks (components/home-stack.tsx, lib/home-cards.ts). What can be a card is what the home
// screen itself has: the space's chats, folders and networks, its notes, its Collection, the phone.
// Hidden chats are in none of these, and nothing here says that there could be any.

const SIMPLE: { part: 'chats' | 'wall' | 'myself' | 'collection' | 'phone'; kind: Exclude<HomeKind, 'net' | 'chat' | 'folder' | 'channel' | 'note'> }[] = [
  { part: 'chats', kind: 'starred' },
  { part: 'wall', kind: 'wall' },
  { part: 'myself', kind: 'calendar' },
  { part: 'myself', kind: 'myself' },
  { part: 'myself', kind: 'pinned' },
  { part: 'myself', kind: 'reminders' },
  { part: 'collection', kind: 'photos' },
  { part: 'collection', kind: 'videos' },
  { part: 'collection', kind: 'music' },
  { part: 'collection', kind: 'files' },
  { part: 'collection', kind: 'radio' },
  { part: 'collection', kind: 'tv' },
  { part: 'collection', kind: 'immich' },
  { part: 'collection', kind: 'tickets' },
  { part: 'phone', kind: 'missed' },
  { part: 'phone', kind: 'favourites' },
];

const openPlace = (): ChatListPlace | null => {
  try {
    const { space: of, key } = currentSpace();
    return { holder: 'space', space: of, key };
  } catch {
    return null;
  }
};
const NO_ITEMS: CollectionItem[] = [];

export default function HomeCardsScreen() {
  const [home] = useState(homeNow);
  // Loaded by itself, it has no chats to choose from: the home screen first.
  return home ? <HomeCards home={home} /> : <Redirect href="/" />;
}

function HomeCards({ home }: { home: HomeNow }) {
  // The signs of what may be added are in the muted ink, not any card's.
  const { textMuted: signInk, danger: dangerInk } = useColors();
  const modules = useModules();
  const [place] = useState(openPlace);
  const data = useChatList(place);
  const cards = homeCardsOf(data);
  const { rows, parts } = homeNow() ?? home;
  const channels = useWallLook()?.channels ?? [];
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => {
    let live = true;
    const read = () => void myNotes().then((list) => live && setNotes(list), () => undefined);
    read();
    const stop = onNotesChanged(read);
    return () => {
      live = false;
      stop();
    };
  }, []);

  // The Collection's cards and tickets by name, and showing what is in it on home, each take the
  // password it asks for, where there is one; given here, it holds until this page is left.
  const [asks, setAsks] = useState(true);
  const [given, setGiven] = useState(false);
  const [gate, setGate] = useState<(() => void) | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      loadLockConfig().then((config) => live && setAsks(isPasswordLocked(config)), () => live && setAsks(true));
      // Left for another app too, the password is asked again.
      const left = AppState.addEventListener('change', (state) => state === 'background' && setGiven(false));
      return () => {
        live = false;
        left.remove();
        setGiven(false);
        setGate(null);
      };
    }, []),
  );
  const withCollection = (run: () => void) => (asks && !given ? setGate(() => run) : run());
  const collectionOn = modules.has('collection');
  const readable = collectionOn && (!asks || given || !!data?.homeShows);
  const [items, setItems] = useState<CollectionItem[]>(NO_ITEMS);
  useEffect(() => {
    if (!readable) {
      setItems(NO_ITEMS);
      return;
    }
    let live = true;
    try {
      void loadCollection(spaceCollection()).then((kept) => live && setItems(kept.items.filter((item) => tabOf(item) === 'cards')), () => undefined);
    } catch {
      // The space closed meanwhile: nothing to choose from.
    }
    return () => {
      live = false;
    };
  }, [readable]);
  const face = useCardFaces(items, readable, 0);

  const [picking, setPicking] = useState<'chat' | 'folder' | 'filling' | 'channel' | 'note' | 'member' | 'ticket' | null>(null);
  // A folder made here, whose chats are ticked next.
  const [made, setMade] = useState('');
  const [problem, setProblem] = useState('');
  const [find, setFind] = useState('');
  // What can be a card comes first: below the cards chosen, it was not seen.
  const [view, setView] = useState<'choose' | 'order'>('choose');
  const [held, setHeld] = useState<string | null>(null);

  if (!place || !data) return <Page>{null}</Page>;
  if (gate)
    return (
      <CollectionGate
        onOpen={() => {
          const run = gate;
          setGiven(true);
          setGate(null);
          run();
        }}
        onBack={() => setGate(null)}
      />
    );

  const change = (edit: Parameters<typeof changeHome>[1]) => void changeHome(place, edit).catch(() => undefined);
  const add = (card: HomeCard) => change((now) => addCard(now, card));
  const take = (key: string) => change((now) => dropCard(now, key));
  const nameOf = (card: HomeCard): string => {
    const of = card.of ?? '';
    if (card.kind === 'net') return parts.find((part) => part.key === of)?.name ?? of;
    if (card.kind === 'chat') {
      const row = rowOfChat(rows, of);
      return row ? shownName(row) : t('A chat that is not here now');
    }
    if (card.kind === 'folder') return of;
    if (card.kind === 'channel') return channels.find((one) => one.id === of)?.name ?? t('Channel');
    if (card.kind === 'note') {
      const note = notes.find((one) => one.id === of);
      return note ? noteName(note) : t('Note');
    }
    if (card.kind === 'pass') {
      const item = items.find((one) => one.id === of);
      return item ? face(item).name || t('Card') : t('Card');
    }
    return KIND_NAMES[card.kind]();
  };
  const full = cards.length >= MAX_HOME_CARDS;
  const apart = unreadApart(cards);
  const unreadOn = apart || hasCard(cards, { kind: 'unread' });
  const erevosOn = modules.has('erevos');
  const sections = {
    chats: parts.length > 0,
    wall: canWallHere(modules),
    myself: erevosOn,
    collection: collectionOn,
    phone: canCallHere(modules),
  };
  const simple = (part: (typeof SIMPLE)[number]['part']) =>
    SIMPLE.filter((one) => one.part === part).map(({ kind }) => choice({ kind }, KIND_NAMES[kind](), <CardSign kind={kind} color={signInk} />));
  /** How many of a kind are on home, beside the row that opens their list. */
  const count = (kind: HomeKind) => cards.filter((card) => card.kind === kind).length;
  const madeAt = (data.folders ?? []).findIndex((folder) => folder.name === made);
  const notDone = () => setProblem(t('Could not change the folder.'));
  const newFolder = () => {
    const name = folderName(find);
    makeFolder(place, name).then((done) => {
      if (!done) return setProblem((data.folders?.length ?? 0) >= MAX_FOLDERS ? t('At most {n} folders.', { n: MAX_FOLDERS }) : t('Give it a name no other folder has.'));
      add({ kind: 'folder', of: name });
      setMade(name);
      setFind('');
      setProblem('');
      setPicking('filling');
    }, notDone);
  };
  const passes = (ticket: boolean) => items.filter((item) => (face(item).kind === 'ticket') === ticket);
  const passCount = (ticket: boolean) => passes(ticket).filter((item) => hasCard(cards, { kind: 'pass', of: item.id })).length;
  const heldCard = cards.find((card) => cardKey(card) === held);
  const wanted = find.trim().toLocaleLowerCase();
  const closePick = () => {
    setPicking(null);
    setFind('');
    setProblem('');
  };
  /** One that can be a card, here or in a picker's list: a tap puts its card on home, or takes it off. */
  const choice = (card: HomeCard, title: string, sign: ReactNode) => {
    const on = hasCard(cards, card);
    return <AddRow key={cardKey(card)} title={title} sign={sign} on={on} off={full && !on} onPress={() => (on ? take(cardKey(card)) : add(card))} />;
  };

  return (
    <Page>
      <Text variant="title">{t('Cards of the home screen')}</Text>
      <Segments
        items={[
          { key: 'choose' as const, label: t('Choose') },
          { key: 'order' as const, label: t('Order and colour') },
        ]}
        current={view}
        onPick={setView}
      />
      <Text tone="muted">{view === 'choose' ? t('Tap whatever you want as a card. Those with a tick are on the home screen.') : t('Hold a card’s handle and drag it to its place. Tap a card for its colour and more.')}</Text>

      {view === 'order' ? (
        <Card style={{ gap: 0, paddingVertical: space.xs }}>
          <Ordered cards={cards} nameOf={nameOf} onMove={(key, to) => change((now) => moveCard(now, key, to))} onOpen={setHeld} onDrop={take} />
          {cards.length === 0 ? <Text tone="muted">{t('No cards here yet.')}</Text> : null}
        </Card>
      ) : null}
      {full ? <Text variant="caption" tone="muted">{t('That is as many cards as home takes. Take one off to add another.')}</Text> : null}

      {view === 'choose' && sections.chats ? (
        <>
          <SectionTitle title={t('Messages')} />
          <Card style={styles.list}>
            <AddRow
              title={KIND_NAMES.unread()}
              sign={<CardSign kind="unread" color={signInk} />}
              on={unreadOn}
              off={full && !unreadOn}
              onPress={() => (unreadOn ? change((now) => now.filter((card) => card.kind !== 'unread' && card.kind !== 'net')) : add({ kind: 'unread' }))}
            />
            {unreadOn ? (
              <View style={{ paddingBottom: space.sm }}>
                <Segments
                  items={[
                    { key: 'one' as const, label: t('One card') },
                    { key: 'apart' as const, label: t('By network') },
                  ]}
                  current={apart ? 'apart' : 'one'}
                  onPick={(how) => change((now) => splitUnread(now, how === 'apart', parts.map((part) => part.key)))}
                />
              </View>
            ) : null}
            {/* Each network may also go and come by itself, once they are apart. */}
            {apart ? parts.map((part) => choice({ kind: 'net', of: part.key }, part.name, <CardSign kind="net" color={signInk} />)) : null}
            <AddRow title={t('A chat or a group')} sign={<CardSign kind="chat" color={signInk} />} more={count('chat')} onPress={() => setPicking('chat')} />
            <AddRow title={t('A folder of chats')} sign={<CardSign kind="folder" color={signInk} />} more={count('folder')} onPress={() => setPicking('folder')} />
            {simple('chats')}
          </Card>
        </>
      ) : null}

      {view === 'choose' && sections.wall ? (
        <>
          <SectionTitle title={t('Wall')} />
          <Card style={styles.list}>
            {simple('wall')}
            <AddRow title={t('One channel')} sign={<CardSign kind="channel" color={signInk} />} more={count('channel')} onPress={() => setPicking('channel')} />
          </Card>
        </>
      ) : null}

      {view === 'choose' && sections.myself ? (
        <>
          <SectionTitle title={t('Me')} />
          <Card style={styles.list}>
            {simple('myself')}
            <AddRow title={t('A note')} sign={<CardSign kind="note" color={signInk} />} more={count('note')} onPress={() => setPicking('note')} />
          </Card>
        </>
      ) : null}

      {view === 'choose' && sections.collection ? (
        <>
          <SectionTitle title={t('Collection')} />
          <Card style={styles.list}>
            {simple('collection')}
            <AddRow title={t('One ticket')} sign={<CardSign kind="tickets" color={signInk} />} more={passCount(true)} onPress={() => withCollection(() => setPicking('ticket'))} />
            <AddRow title={t('Membership card')} sign={<CardSign kind="pass" color={signInk} />} more={passCount(false)} onPress={() => withCollection(() => setPicking('member'))} />
            {asks ? (
              <View style={{ paddingVertical: space.sm }}>
                <SwitchLine
                  title={t('Show what is in the Collection')}
                  on={!!data.homeShows}
                  note={t('Off, its cards show only their name, and a tap asks for the password. On, photos, files and barcodes show on home as soon as Erevos is open, with no password of their own.')}
                  onPress={() => (data.homeShows ? void setHomeShows(place, false).catch(() => undefined) : withCollection(() => void setHomeShows(place, true).catch(() => undefined)))}
                />
              </View>
            ) : null}
          </Card>
        </>
      ) : null}

      {view === 'choose' && sections.phone ? (
        <>
          <SectionTitle title={t('Phone')} />
          <Card style={styles.list}>{simple('phone')}</Card>
        </>
      ) : null}

      <Sheet visible={picking !== null} onClose={closePick} title={picking === 'chat' ? t('A chat or a group') : picking === 'folder' ? t('A folder of chats') : picking === 'filling' ? made : picking === 'channel' ? t('One channel') : picking === 'note' ? t('A note') : picking === 'ticket' ? t('One ticket') : t('Membership card')}>
        {picking === 'chat' || picking === 'filling' || picking === 'note' ? <Input value={find} onChangeText={setFind} placeholder={t('Search')} accessibilityLabel={t('Search')} autoCorrect={false} /> : null}
        {picking === 'chat'
          ? rows
              .filter((row) => !row.invited && (!wanted || shownName(row).toLocaleLowerCase().includes(wanted)))
              .slice(0, MOST_LISTED)
              .map((row) => choice({ kind: 'chat', of: row.identity }, shownName(row), <RowFace row={row} size={34} />))
          : picking === 'folder'
            ? (
                <>
                  {(data.folders ?? []).map((folder) => choice({ kind: 'folder', of: folder.name }, folder.name, <CardSign kind="folder" color={signInk} />))}
                  <Input value={find} onChangeText={setFind} placeholder={t('Folder name')} accessibilityLabel={t('Folder name')} maxLength={MAX_FOLDER_NAME} />
                  <Button title={t('New folder')} kind="secondary" disabled={!folderName(find) || full} onPress={newFolder} />
                </>
              )
            : picking === 'filling'
              ? rows
                  .filter((row) => !row.invited && (!wanted || shownName(row).toLocaleLowerCase().includes(wanted)))
                  .slice(0, MOST_LISTED)
                  .map((row) => {
                    const on = !!data.folders?.[madeAt]?.ids.includes(row.identity);
                    return <AddRow key={row.identity} title={shownName(row)} sign={<RowFace row={row} size={34} />} on={on} off={madeAt < 0} onPress={() => void putInFolder(place, madeAt, row.identity, !on).catch(notDone)} />;
                  })
            : picking === 'channel'
              ? channels.map((one) => choice({ kind: 'channel', of: one.id }, one.name, <ChannelFace id={one.id} name={one.name} picture={one.picture} size={34} />))
            : picking === 'note'
              ? notes
                  .filter((note) => !note.ev && (!wanted || noteName(note).toLocaleLowerCase().includes(wanted)))
                  .sort((a, b) => b.at - a.at)
                  .slice(0, MOST_LISTED)
                  .map((note) => choice({ kind: 'note', of: note.id }, noteName(note), <CardSign kind="note" color={signInk} />))
              : picking === 'member' || picking === 'ticket'
                ? passes(picking === 'ticket').map((item) => choice({ kind: 'pass', of: item.id }, face(item).name || t('Card'), <CardSign kind="pass" color={signInk} />))
                : null}
        {(picking === 'note' && notes.length === 0) || ((picking === 'member' || picking === 'ticket') && passes(picking === 'ticket').length === 0) || (picking === 'chat' && rows.length === 0) || (picking === 'channel' && channels.length === 0) ? <Text tone="muted">{t('Nothing here yet.')}</Text> : null}
        {problem ? <Text color={dangerInk}>{problem}</Text> : null}
        <Button title={t('Done')} onPress={closePick} />
      </Sheet>

      <Sheet visible={!!heldCard} onClose={() => setHeld(null)} title={heldCard ? nameOf(heldCard) : undefined}>
        {heldCard ? (
          <View style={{ gap: space.md }}>
            <CardOptions card={heldCard} onChange={(made) => change((now) => changeCard(now, cardKey(heldCard), made))} />
            <Row>
              <Button
                title={t('Take it off the home screen')}
                kind="danger"
                compact
                style={{ flex: 1 }}
                onPress={() => {
                  setHeld(null);
                  take(cardKey(heldCard));
                }}
              />
            </Row>
          </View>
        ) : null}
      </Sheet>
    </Page>
  );
}

const MOST_LISTED = 60;

/** A note by its first words; one locked with its PIN says only that. */
const noteName = (note: Note): string => (note.pin ? t('Locked note') : noteTitle(note));

function AddRow({ title, sign, on, more, off = false, onPress }: { title: string; sign: ReactNode; on?: boolean; /** It opens a list, of which this many are on home. */ more?: number; off?: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole={on === undefined ? 'button' : 'checkbox'}
      accessibilityState={on === undefined ? { disabled: off } : { checked: on, disabled: off }}
      aria-checked={on}
      accessibilityLabel={more ? `${title}, ${more}` : title}
      style={({ pressed }) => [styles.add, { opacity: off ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      <View style={styles.sign}>{sign}</View>
      <Text style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </Text>
      {on ? (
        <CheckIcon color={colors.accentText} size={20} />
      ) : more === undefined ? (
        <PlusIcon color={colors.textMuted} size={18} />
      ) : (
        <>
          {more > 0 ? <Text variant="bodyStrong">{String(more)}</Text> : null}
          <ChevronIcon color={colors.textMuted} size={18} />
        </>
      )}
    </Pressable>
  );
}

/** The cards chosen, in order: dragged by the handle, or moved by a screen reader's actions. */
function Ordered({ cards, nameOf, onMove, onOpen, onDrop }: { cards: readonly HomeCard[]; nameOf: (card: HomeCard) => string; onMove: (key: string, to: number) => void; onOpen: (key: string) => void; onDrop: (key: string) => void }) {
  const high = Math.round(ROW * useCardScale());
  const [drag, setDrag] = useState<{ key: string; dy: number } | null>(null);
  const from = drag ? cards.findIndex((card) => cardKey(card) === drag.key) : -1;
  const to = drag ? Math.max(0, Math.min(cards.length - 1, from + Math.round(drag.dy / high))) : -1;
  return (
    <View>
      {cards.map((card, i) => {
        const key = cardKey(card);
        const mine = drag?.key === key;
        // Those passed by make room for it.
        const shift = mine ? drag.dy : !drag ? 0 : i > from && i <= to ? -high : i < from && i >= to ? high : 0;
        return (
          <OrderedRow
            key={key}
            card={card}
            name={nameOf(card)}
            high={high}
            shift={shift}
            lifted={mine}
            onDrag={(dy) => setDrag({ key, dy })}
            onEnd={(dy) => {
              setDrag(null);
              const place = Math.max(0, Math.min(cards.length - 1, i + Math.round(dy / high)));
              if (place !== i) onMove(key, place);
            }}
            onStep={(by) => (i + by >= 0 && i + by < cards.length ? onMove(key, i + by) : undefined)}
            onOpen={() => onOpen(key)}
            onDrop={() => onDrop(key)}
          />
        );
      })}
    </View>
  );
}

const ROW = 56;

function OrderedRow(props: { card: HomeCard; name: string; high: number; shift: number; lifted: boolean; onDrag: (dy: number) => void; onEnd: (dy: number) => void; onStep: (by: 1 | -1) => void; onOpen: () => void; onDrop: () => void }) {
  const { card, name, high, shift, lifted } = props;
  const colors = useColors();
  const acts = useRef(props);
  acts.current = props;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          press();
          acts.current.onDrag(0);
        },
        onPanResponderMove: (_event, gesture) => acts.current.onDrag(gesture.dy),
        onPanResponderRelease: (_event, gesture) => acts.current.onEnd(gesture.dy),
        onPanResponderTerminate: () => acts.current.onEnd(0),
        // The page does not scroll away with it.
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );
  const colour = colourOf(card);
  const paint = colour === 'plain' ? { ground: colors.surfaceAlt, ink: colors.text } : CARD_PAINT[colour];
  return (
    <View style={[styles.row, { height: high, transform: [{ translateY: shift }] }, lifted && { zIndex: 2, backgroundColor: colors.surfaceAlt, borderRadius: 14, boxShadow: '0px 6px 18px rgba(0, 0, 0, 0.3)' }]}>
      <View
        {...pan.panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('Place of {name}', { name })}
        accessibilityActions={[{ name: 'increment', label: t('Move down') }, { name: 'decrement', label: t('Move up') }]}
        onAccessibilityAction={(event) => props.onStep(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
        {...(Platform.OS === 'web'
          ? ({
              tabIndex: 0,
              onKeyDown: (event: { key: string; preventDefault: () => void }) => {
                if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                event.preventDefault();
                acts.current.onStep(event.key === 'ArrowDown' ? 1 : -1);
              },
            } as object)
          : null)}
        style={[styles.handle, Platform.OS === 'web' ? ({ cursor: 'grab', touchAction: 'none' } as object) : null]}
      >
        {[0, 1, 2].map((line) => (
          <View key={line} style={{ width: 18, height: 2, borderRadius: 1, backgroundColor: colors.textMuted }} />
        ))}
      </View>
      <Pressable onPress={props.onOpen} accessibilityRole="button" accessibilityLabel={name} accessibilityHint={t('Its colour and more')} style={({ pressed }) => [styles.name, pressed && { opacity: 0.6 }]}>
        <View style={[styles.chip, { backgroundColor: paint.ground }]}>
          <CardSign kind={card.kind} color={paint.ink} size={19} />
        </View>
        <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
          {name}
        </Text>
      </Pressable>
      <Pressable onPress={props.onDrop} accessibilityRole="button" accessibilityLabel={t('Take {name} off', { name })} style={({ pressed }) => [styles.drop, pressed && { opacity: 0.6 }]}>
        <View style={{ width: 14, height: 2, borderRadius: 1, backgroundColor: colors.danger }} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0, paddingVertical: space.xs },
  add: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 50 },
  sign: { width: 34, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  handle: { width: 40, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 4 },
  name: { flex: 1, minWidth: 0, height: '100%', flexDirection: 'row', alignItems: 'center', gap: space.md },
  chip: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  drop: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
