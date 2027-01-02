// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CARD_PAINT } from '../lib/card-face';
import { changeHome, homeCardsOf, type ChatListPlace } from '../lib/chat-list';
import { press } from '../lib/haptics';
import { cardKey, changeCard, colourOf, dropCard, HOME_COLOURS, moveCard, OF_COLLECTION, stepPlace, type HomeCard, type HomeColour } from '../lib/home-cards';
import { cardsThere } from '../lib/home-rows';
import { t } from '../lib/i18n';
import type { InboxRow } from '../lib/inbox';
import { useModules } from '../lib/modules';
import type { Note } from '../lib/myself';
import { loadLockConfig, isPasswordLocked } from '../lock/config';
import type { ChatListData } from '../lock/chat-list-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { SwitchLine } from './chat-rules';
import { FrameContext, type FrameHome } from './home-card-frame';
import { CalendarCard, canCallHere, canWallHere, ChatCard, CollectionCardHere, FavouritesCard, MissedCard, MyselfCard, NoteCard, PassCard, PinnedCard, RemindersCard, RowsCard, StarredCard, TicketsCard, WallCard, useHomeCollection, type HomeWorld } from './home-card-kinds';
import { CheckIcon } from './icons';
import { Button, Row, Sheet, Text } from './ui';
import { useWallLook } from './wall-peek';

// The home screen as a stack of cards (his word of 01-02): each closed but for its top, one over
// another, and a tap opens it in its place. Which ones, in what order and how each looks is the
// owner's (lib/home-cards.ts, app/home-cards.tsx); held down, a card is moved, coloured, left open,
// made quiet or taken away. A card of what is not there any more (a chat left, a note deleted, a
// part turned off) does not show, and is kept, in case it comes back. No card says anything of
// hidden chats: none can be made of them, and nothing here counts them.

/** `onShown`: a card was opened, and lies this far down the stack, so that what is in it can be brought into view. */
export function HomeStack({ world, data, place, onShown }: { world: Omit<HomeWorld, 'collection'>; data: ChatListData; place: ChatListPlace; onShown: (y: number) => void }) {
  const modules = useModules();
  const cards = homeCardsOf(data);
  // Whether the Collection asks for a password: until that is known, as if it did.
  const [asks, setAsks] = useState(true);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      loadLockConfig().then((config) => live && setAsks(isPasswordLocked(config)), () => live && setAsks(true));
      return () => {
        live = false;
      };
    }, []),
  );
  const wanted = modules.has('collection') && cards.some((card) => OF_COLLECTION.has(card.kind));
  const collection = useHomeCollection(wanted && (!asks || !!data.homeShows), cards);
  const files = useMemo(() => (collection.data ? new Set(collection.data.items.map((item) => item.id)) : null), [collection.data]);
  const wall = useWallLook();
  const channels = canWallHere(modules) ? new Set(wall?.channels.map((channel) => channel.id)) : null;
  const there = cardsThere(cards, { rows: world.rows, parts: world.parts, data, notes: world.notes, modules, calls: canCallHere(modules), channels, collection: files });
  const shown = there.map(cardKey);

  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(cards.filter((card) => card.open).map(cardKey)));
  const [held, setHeld] = useState<{ key: string; name: string } | null>(null);
  const places = useRef(new Map<string, number>());
  const opened = useRef<string | null>(null);
  const shows = useRef(onShown);
  shows.current = onShown;
  useEffect(() => {
    const key = opened.current;
    opened.current = null;
    if (!key) return;
    // A moment for the one that closed to have given its room back.
    const soon = setTimeout(() => {
      const y = places.current.get(key);
      if (y !== undefined) shows.current(y);
    }, 120);
    return () => clearTimeout(soon);
  }, [open]);
  const frame = useMemo<FrameHome>(
    () => ({
      isOpen: (key) => open.has(key),
      // One opened closes the others: the stack stays one.
      toggle: (key) => {
        opened.current = open.has(key) ? null : key;
        setOpen(open.has(key) ? new Set([...open].filter((one) => one !== key)) : new Set([key]));
      },
      at: (key, y) => void places.current.set(key, y),
      hold: (card, name) => {
        press();
        setHeld({ key: cardKey(card), name });
      },
    }),
    [open],
  );
  const full: HomeWorld = { ...world, collection };
  const card = held ? cards.find((one) => cardKey(one) === held.key) : undefined;
  const change = (edit: Parameters<typeof changeHome>[1]) => void changeHome(place, edit).catch(() => undefined);
  const step = (by: 1 | -1) => {
    if (!held) return;
    const key = held.key;
    change((now) => {
      const to = stepPlace(now, shown, key, by);
      return to === null ? null : moveCard(now, key, to);
    });
  };
  const at = held ? shown.indexOf(held.key) : -1;
  return (
    <FrameContext.Provider value={frame}>
      <View>
        {there.map((one, i) => {
          const props = { card: one, first: i === 0, world: full };
          const key = cardKey(one);
          switch (one.kind) {
            case 'unread':
            case 'net':
            case 'folder':
              return <RowsCard key={key} {...props} folders={data} />;
            case 'chat':
              return <ChatCard key={key} {...props} open={open.has(key)} />;
            case 'wall':
            case 'channel':
              return <WallCard key={key} {...props} />;
            case 'starred':
              return <StarredCard key={key} {...props} />;
            case 'calendar':
              return <CalendarCard key={key} {...props} />;
            case 'myself':
              return <MyselfCard key={key} {...props} />;
            case 'pinned':
              return <PinnedCard key={key} {...props} />;
            case 'note':
              return <NoteCard key={key} {...props} />;
            case 'reminders':
              return <RemindersCard key={key} {...props} />;
            case 'pass':
              return <PassCard key={key} {...props} />;
            case 'tickets':
              return <TicketsCard key={key} {...props} />;
            case 'missed':
              return <MissedCard key={key} {...props} />;
            case 'favourites':
              return <FavouritesCard key={key} {...props} />;
            default:
              return <CollectionCardHere key={key} {...props} />;
          }
        })}
        {there.length === 0 ? (
          <View style={styles.none}>
            <Text tone="muted" style={{ textAlign: 'center' }}>
              {t('No cards here yet.')}
            </Text>
          </View>
        ) : null}
        {/* What else can be a card is one tap away, at the end of them. */}
        <Button title={t('Choose cards')} kind="secondary" compact style={styles.choose} onPress={() => router.push('/home-cards' as Href)} />
      </View>
      <Sheet visible={!!card} onClose={() => setHeld(null)} title={held?.name}>
        {card && held ? (
          <View style={styles.sheet}>
            <Row>
              <Button title={t('Move up')} kind="secondary" compact disabled={at <= 0} onPress={() => step(-1)} style={{ flex: 1 }} />
              <Button title={t('Move down')} kind="secondary" compact disabled={at < 0 || at >= shown.length - 1} onPress={() => step(1)} style={{ flex: 1 }} />
            </Row>
            <CardOptions card={card} onChange={(made) => change((now) => changeCard(now, held.key, made))} />
            <Button
              title={t('Take it off the home screen')}
              kind="danger"
              compact
              onPress={() => {
                const key = held.key;
                setHeld(null);
                change((now) => dropCard(now, key));
              }}
            />
            <Button
              title={t('Cards of the home screen')}
              kind="secondary"
              compact
              onPress={() => {
                setHeld(null);
                router.push('/home-cards' as Href);
              }}
            />
          </View>
        ) : null}
      </Sheet>
    </FrameContext.Provider>
  );
}

const COLOUR_NAMES: Record<HomeColour, () => string> = {
  plain: () => t('As the app'),
  wine: () => t('Wine'),
  pink: () => t('Pink'),
  violet: () => t('Violet'),
  navy: () => t('Navy'),
  petrol: () => t('Petrol'),
  green: () => t('Green'),
  ochre: () => t('Ochre'),
  brick: () => t('Brick'),
  graphite: () => t('Graphite'),
  cream: () => t('Cream'),
};

/** How a card looks: held down on home, and tapped on the page of the cards. */
export function CardOptions({ card, onChange }: { card: HomeCard; onChange: (change: { colour?: HomeColour | null; open?: boolean; quiet?: boolean }) => void }) {
  const colors = useColors();
  const now = colourOf(card);
  return (
    <View style={styles.sheet}>
      <Text variant="bodyStrong">{t('Colour')}</Text>
      <View accessibilityRole="radiogroup" style={styles.colours}>
        {HOME_COLOURS.map((colour) => {
          // A ticket's own colour is its issuer's: none of these is on until one is chosen.
          const on = card.kind === 'pass' ? card.colour === colour : now === colour;
          const paint = colour === 'plain' ? { ground: colors.background, ink: colors.text } : CARD_PAINT[colour];
          return (
            <Pressable
              key={colour}
              // The one chosen, tapped again, gives back the card's own.
              onPress={() => onChange({ colour: card.colour === colour ? null : colour })}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }} aria-checked={on}
              accessibilityLabel={COLOUR_NAMES[colour]()}
              style={({ pressed }) => [styles.colour, { backgroundColor: paint.ground, borderColor: on ? colors.primary : colors.border, borderWidth: on ? 3 : 1 }, pressed && { opacity: 0.7 }]}
            >
              {on ? <CheckIcon color={paint.ink} size={18} /> : null}
            </Pressable>
          );
        })}
      </View>
      <SwitchLine title={t('Open from the start')} on={!!card.open} note={t('Open each time the home screen shows.')} onPress={() => onChange({ open: !card.open })} />
      <SwitchLine title={t('Hide the text')} on={!!card.quiet} note={t('Closed, it shows only its name and its number.')} onPress={() => onChange({ quiet: !card.quiet })} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: space.md },
  choose: { alignSelf: 'center', marginTop: space.lg },
  none: { alignItems: 'center', gap: space.md, paddingTop: space.xxl },
  colours: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colour: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
