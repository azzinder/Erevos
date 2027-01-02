// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useContext, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { CARD_PAINT } from '../lib/card-face';
import { tap } from '../lib/haptics';
import { cardKey, colourOf, type HomeCard, type HomeColour, type HomeKind } from '../lib/home-cards';
import { plural, t } from '../lib/i18n';
import { space, withAlpha, type Colors } from '../theme/colors';
import { useColors } from '../theme/context';
import { CARD_RADIUS, CardGround, useCardScale } from './card-look';
import { ChevronIcon, LockIcon } from './icons';
import { Text } from './ui';

// A card of the home screen's stack (components/home-stack.tsx): closed, the strip that shows, its
// sign, its name, how many wait, and a few words at its right; open, what is in it under that. Each
// lies over the one before. Drawn as the Collection's cards are (components/card-look.tsx), or plain,
// on the look's own ground.

/** The strip of a closed card, and how much of its foot the next one covers. */
export const STRIP = 62;
export const UNDER = 24;
/** What is a little fainter on a card still reads at 4.5:1 on each colour (checks/home-cards.check.ts). */
export const SOFT = 0.88;

export type Inks = { ink: string; soft: string; faint: string; badge: string; onBadge: string };

/** The inks on a card of a colour; `face`: a Collection card's own. */
export function inksOf(colour: HomeColour, colors: Colors, face?: { ground: string; ink: string }): Inks {
  if (!face && colour === 'plain') return { ink: colors.text, soft: colors.textMuted, faint: withAlpha(colors.text, 0.1), badge: colors.primary, onBadge: colors.onPrimary };
  const { ground, ink } = face ?? CARD_PAINT[colour as Exclude<HomeColour, 'plain'>];
  return { ink, soft: withAlpha(ink, SOFT), faint: withAlpha(ink, 0.16), badge: ink, onBadge: ground };
}

const INKS = createContext<Inks | null>(null);
/** The inks of the card what calls it is on. */
export const useInks = (): Inks => useContext(INKS)!;

const SIGNS: Record<HomeKind, string> = {
  unread: 'M4 5h16v11H10l-4 3.500V16H4z',
  net: 'M4 5h16v11H10l-4 3.500V16H4z',
  chat: 'M4 5h16v11H10l-4 3.500V16H4z',
  folder: 'M3.500 7a1.500 1.500 0 0 1 1.500-1.500h4l2 2.500h8a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500H5a1.500 1.500 0 0 1-1.500-1.500z',
  starred: 'M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.700-5 2.700 1.100-5.500L4 9.700 9.600 9z',
  wall: 'M4 4.500h16v9H4zM4 17h16M4 20h10',
  channel: 'M4.500 10v4.500h3.500l8 4V6l-8 4zM19 9.500c1 1.700 1 3.800 0 5.500',
  calendar: 'M4.500 6h15v13.500h-15zM4.500 10.500h15M8.500 3.500V7.500M15.500 3.500V7.500',
  myself: 'M12 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM5 19.500c.7-4 3.500-5.500 7-5.500s6.300 1.500 7 5.500',
  pinned: 'M9 4h6l-.8 6 3.300 3.500H6.500L9.800 10zM12 13.500V20',
  note: 'M6 4h8.500L18.500 8v12H6zM14 4v4.500h4.500M9 12.500h6M9 16h4',
  reminders: 'M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10.500 20.500h3',
  photos: 'M4 5.500h16v13H4zM4 15.500l4.500-4 4 3.500 3-2.500 4.500 4M15.500 9.500h.01',
  videos: 'M4 6.500h11v11H4zM15 10.500l5-3v9l-5-3z',
  music: 'M9 17.500V6l10-2v11.500M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  files: 'M6 4h8.500L18.500 8v12H6zM14 4v4.500h4.500',
  radio: 'M4 9.500h16v10H4zM7 9.500L17 5M8.500 17a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM14.500 13h3M14.500 16h3',
  tv: 'M4 7.500h16v11H4zM8.500 3.500L12 7.500l3.500-4',
  immich: 'M7 4.500h13v11H7zM4 8v11.500h13M10 12l2.500-2.500 2 2 2-1.500 3.500 3.500',
  pass: 'M3.500 6h17v12h-17zM3.500 10h17M6.500 14.500h4',
  tickets: 'M4 7h16v3.500a1.700 1.700 0 0 0 0 3.500V17.500H4V14a1.700 1.700 0 0 0 0-3.500zM14.500 7.500v2M14.500 11.500v2M14.500 15.500v1.500',
  missed: 'M7.500 4.500L10 8.500 8 10.500a11 11 0 0 0 5.500 5.500l2-2 4 2.500c-.2 2-1.500 3.200-3.200 3-6.500-.7-11.100-5.300-11.800-11.800-.2-1.700 1-3 3-3.200zM14.500 4.500l5 5M19.500 4.500l-5 5',
  favourites: 'M12 19.500S4.500 15 4.500 9.500A3.800 3.800 0 0 1 12 8a3.800 3.800 0 0 1 7.500 1.500C19.500 15 12 19.500 12 19.500z',
};

/** The sign of what a card shows. */
export function CardSign({ kind, color, size = 22 }: { kind: HomeKind; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={SIGNS[kind]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** What the stack gives every card of it. */
export type FrameHome = {
  isOpen: (key: string) => boolean;
  toggle: (key: string) => void;
  hold: (card: HomeCard, name: string) => void;
  /** Where the card lies in the stack, as laid out. */
  at: (key: string, y: number) => void;
};
export const FrameContext = createContext<FrameHome | null>(null);

export function CardFrame({ card, first, name, mark, count = 0, said, side, sideView, face, locked = false, onDoor, children }: {
  card: HomeCard;
  first: boolean;
  name: string;
  /** In the sign's place: a face, a service's sign. */
  mark?: (color: string) => ReactNode;
  count?: number;
  /** How a screen reader says the count; messages not read, when none. */
  said?: string;
  /** A few words at its right, and what shows there instead (small pictures, faces). Neither on a quiet card, while closed. */
  side?: string;
  sideView?: ReactNode;
  /** A Collection card's own colours, until the owner chooses another. */
  face?: { ground: string; ink: string };
  locked?: boolean;
  /** It does not open in its place: a tap goes there. */
  onDoor?: () => void;
  children?: ReactNode;
}) {
  const colors = useColors();
  const home = useContext(FrameContext)!;
  const scale = useCardScale();
  const key = cardKey(card);
  const colour = colourOf(card);
  const own = card.colour ? undefined : face;
  const inks = inksOf(colour, colors, own);
  const open = !onDoor && home.isOpen(key);
  const strip = Math.round(STRIP * scale);
  const quiet = !!card.quiet && !open;
  const sideText = quiet || locked ? '' : (side ?? '');
  const waits = count > 0 ? (said ?? plural(count, '{n} unread message', '{n} unread messages')) : '';
  const inside = (
    <>
      <Pressable
        onPress={() => {
          tap();
          if (onDoor) onDoor();
          else home.toggle(key);
        }}
        onLongPress={() => home.hold(card, name)}
        accessibilityRole="button"
        accessibilityLabel={[name, waits, locked ? t('Locked') : sideText].filter(Boolean).join(', ')}
        accessibilityState={onDoor ? undefined : { expanded: open }}
        aria-expanded={onDoor ? undefined : open}
        accessibilityActions={[{ name: 'menu', label: t('More') }]}
        onAccessibilityAction={(event) => (event.nativeEvent.actionName === 'menu' ? home.hold(card, name) : undefined)}
        style={({ pressed }) => [styles.head, { height: strip }, pressed && { opacity: 0.75 }]}
      >
        <View style={styles.mark}>{mark ? mark(inks.ink) : <CardSign kind={card.kind} color={inks.ink} />}</View>
        <Text variant="heading" color={inks.ink} numberOfLines={1} style={styles.name}>
          {name}
        </Text>
        {count > 0 ? (
          <View style={[styles.badge, { backgroundColor: inks.badge }]}>
            <Text variant="caption" color={inks.onBadge} style={styles.badgeText}>
              {count > 99 ? '99+' : String(count)}
            </Text>
          </View>
        ) : null}
        <View style={styles.side}>
          {locked ? (
            <LockIcon color={inks.ink} size={17} />
          ) : !quiet && sideView ? (
            sideView
          ) : sideText ? (
            <Text variant="label" color={inks.ink} numberOfLines={1} style={styles.sideText}>
              {sideText}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {open ? <View style={styles.body}>{children}</View> : null}
      <View style={{ height: UNDER }} />
    </>
  );
  return (
    <INKS.Provider value={inks}>
      <View onLayout={(event) => home.at(key, event.nativeEvent.layout.y)} style={[styles.card, { marginTop: first ? 0 : -UNDER }]}>
        {colour === 'plain' && !own ? (
          <View style={[styles.plain, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface }]} />
            {inside}
          </View>
        ) : (
          <CardGround {...(own ?? CARD_PAINT[colour as Exclude<HomeColour, 'plain'>])} name={key}>
            {inside}
          </CardGround>
        )}
      </View>
    </INKS.Provider>
  );
}

/** At the foot of an open card: where the rest of it is. */
export function CardLink({ label, onPress }: { label: string; onPress: () => void }) {
  const { ink } = useInks();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Text variant="label" color={ink} style={styles.linkText}>
        {label}
      </Text>
      <ChevronIcon color={ink} size={14} />
    </Pressable>
  );
}

/** What an open card with nothing in it says. */
export function CardNone({ text }: { text: string }) {
  return (
    <Text color={useInks().soft} style={{ paddingVertical: space.sm }}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: CARD_RADIUS, boxShadow: '0px -5px 14px rgba(0, 0, 0, 0.24)' },
  plain: { borderRadius: CARD_RADIUS, borderWidth: 1, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  mark: { width: 32, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, flexShrink: 1, maxWidth: '62%' },
  badge: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 13, fontWeight: '800' },
  side: { flex: 1, minWidth: 0, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  sideText: { fontSize: 14, flexShrink: 1 },
  body: { paddingHorizontal: 16, paddingBottom: 6, gap: space.sm },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44 },
  linkText: { fontSize: 15 },
});
