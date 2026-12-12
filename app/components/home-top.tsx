// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { faceCorners, type FaceShape } from '../lib/face-shape';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text as RNText, ScrollView, View, type TextStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { press } from '../lib/haptics';
import { gradientAt, GREETING_SMALLEST, GREETING_STEP, greetingTooWide, shownReminder, unreadSummary, webGreetingSize } from '../lib/home-summary';
import { t, plural } from '../lib/i18n';
import { rowTime, shownName, type InboxRow } from '../lib/inbox';
import { live } from '../lib/live-place';
import type { Way } from '../lib/ways';
import { HUES } from '../lib/ways-read';
import type { Note } from '../lib/myself';
import { greetingMid, mixHex, radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { RowFace, rowHref, rowShape } from './chat-row';
import { BellIcon, SmsIcon } from './icons';
import { MyselfFace } from './myself-face';
import { fontStyle, Text, titleWeight } from './ui';
import { GLASS_PANE_ALPHA, GlassUnder, useGlassPane } from './glass-blur';

// The top of the home screen (#139, lib/home-summary.ts): the greeting, large, in the edition's
// colours; tiles (#145 Η, bento): what is not read, large, in a lit ring, the reminder and the ways
// out; and the pinned chats as a row of faces, Chat with myself first, a lit ring on the unread.

/**
 * Words large and in a gradient, from the text's colour through the accent: the greeting. In a
 * browser the text itself is clipped to the gradient. On a phone each letter takes its own step of
 * the gradient, and the phone's own text layout shrinks the words to the room they have, on one
 * line, or on `lines` of them (#172, #179): measuring them by hand and drawing them as SVG cut the name on APK 130, 131 and 132,
 * since the SVG drawing came out wider than the measure, whatever it was held to.
 */
export function GradientWords({ words, size = 40, lines = 1 }: { words: string; size?: number; lines?: number }) {
  const { colors } = useTheme();
  const mid = greetingMid(colors);
  // The look's weight for titles where one is chosen (#198), else the greeting's own.
  const font = fontStyle(titleWeight('800')) ?? { fontWeight: titleWeight('800') };
  // First guess from the room the column has, so a word never breaks in two («Καλησπέρ / α» on the
  // computer, #183). On a phone the laid-out lines then tell whether it fitted: while a word still
  // breaks onto a line of its own, a step smaller (#193). The phone's own shrink-to-fit is not
  // used: with every letter in its own colour it shrank the letters to its least, half, and kept
  // the full line spacing (APK 134: a tiny «Καλημέρα, / ΝΕΚΤΑΡΙΕ» far apart).
  const [room, setRoom] = useState(0);
  const [fit, setFit] = useState(1);
  useEffect(() => setFit(1), [words, room, size]);
  const wanted = Math.min(lines, words.split('\n').length);
  const least = Math.round(size * GREETING_SMALLEST);
  const shown = Math.max(least, Math.round(webGreetingSize(words, size, room) * fit));
  const look: TextStyle = { fontSize: shown, lineHeight: Math.round(shown * 1.12), fontWeight: '800', letterSpacing: -shown * 0.033 };
  const measure = (e: { nativeEvent: { layout: { width: number } } }) => setRoom(Math.floor(e.nativeEvent.layout.width));
  if (Platform.OS === 'web') {
    const clip = {
      backgroundImage: `linear-gradient(100deg, ${colors.text} 10%, ${mid} 60%, ${colors.accentText})`,
      backgroundClip: 'text',
      WebkitBackgroundClip: 'text',
      color: 'transparent',
    } as unknown as TextStyle;
    return (
      <View onLayout={measure} style={{ alignSelf: 'stretch' }}>
        <Text accessibilityRole="header" numberOfLines={lines} style={[look, font, clip]}>
          {words}
        </Text>
      </View>
    );
  }
  const letters = Array.from(words);
  return (
    <View onLayout={measure} style={{ alignSelf: 'stretch' }}>
      <Text
        accessibilityRole="header"
        accessibilityLabel={words.replace(/\n/g, ' ')}
        numberOfLines={shown <= least ? lines : undefined}
        onTextLayout={(e) => {
          if (greetingTooWide(e.nativeEvent.lines.length, wanted, shown, least)) setFit((was) => was * GREETING_STEP);
        }}
        style={[look, font, { color: colors.text }]}
      >
        {/* Each letter a plain span with the greeting's own size and weight (#196): the app's Text
            gave every letter the body's size and weight, so on APK 133-135 the letters were small and
            thin in lines as tall as the 38 dp greeting, with a wide gap between them. */}
        {letters.map((letter, i) => (
          <RNText key={i} style={[look, font, { color: gradientAt(colors.text, mid, colors.accentText, letters.length < 2 ? 0 : i / (letters.length - 1)) }]}>
            {letter}
          </RNText>
        ))}
      </Text>
    </View>
  );
}

/** A ring lit in the edition's colours around a large number: the unread on the home's first tile. */
function LitRing({ n, size = 92 }: { n: number; size?: number }) {
  const { colors } = useTheme();
  const stroke = size < 70 ? 6 : 8;
  const r = (size - stroke) / 2;
  const around = 2 * Math.PI * r;
  const hi = mixHex(colors.primary, '#FFFFFF', 0.45);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', boxShadow: n > 0 ? `0px 0px 22px ${withAlpha(colors.primary, 0.45)}` : undefined, borderRadius: size / 2 }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={hi} />
            <Stop offset="0.5" stopColor={colors.primary} />
            <Stop offset="1" stopColor="#6E9EE6" />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={withAlpha(colors.text, 0.08)} strokeWidth={stroke} fill="none" />
        {n > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="url(#ring)"
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${around * 0.72} ${around}`}
            transform={`rotate(-70 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      <Text variant="display" style={{ fontSize: Math.round(size * 0.35), lineHeight: Math.round(size * 0.35) + 6 }}>
        {String(n)}
      </Text>
    </View>
  );
}

export function SummaryCards({ rows, unreadOnly, onUnread, ways, waiting }: {
  rows: readonly InboxRow[];
  unreadOnly: boolean;
  /** Shows only the chats with messages not read, or all again. */
  onUnread: () => void;
  /** The ways out, as the Ways tell them (lib/ways.ts), without Tor; none: no Ways tile. */
  ways: readonly Way[];
  /** How many of the space's own messages wait to go. */
  waiting: number;
}) {
  // One row of two (#159, #160, his words on APK 128): no Reminder card (the bell at the foot
  // writes one), and Unread as low as the Ways beside it, so the chats start higher.
  const { colors, scheme } = useTheme();
  const unread = unreadSummary(rows);
  // Real glass on the phone (#165): the wallpaper blurred under each card, its colour lighter over it.
  const glass = useGlassPane();
  const card = (on: boolean) => ({
    overflow: glass ? ('hidden' as const) : undefined,
    minWidth: 0,
    gap: 2,
    padding: space.md,
    borderRadius: radius.xl,
    backgroundColor: on ? withAlpha(colors.primary, 0.14) : glass ? withAlpha(colors.surface, GLASS_PANE_ALPHA) : colors.surface,
    borderWidth: 1,
    borderColor: on ? withAlpha(colors.primary, 0.5) : colors.border,
    // Light caught on the glass's upper edge (his «glow?» on APK 131): a thin line, no shadow, so
    // it costs no frames.
    borderTopColor: on ? withAlpha(colors.primary, 0.7) : (glass?.borderTopColor ?? colors.border),
  });
  const label = (words: string) => (
    <Text variant="overline" tone="faint" numberOfLines={1}>
      {words}
    </Text>
  );
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      <Pressable
        onPress={onUnread}
        accessibilityRole="button"
        accessibilityState={{ selected: unreadOnly }}
        accessibilityLabel={`${t('Unread')}: ${unread.messages}, ${unread.chats === 0 ? t('All read') : plural(unread.chats, 'in {n} chat', 'in {n} chats')}`}
        accessibilityHint={unreadOnly ? t('Shows every chat again') : t('Shows only the chats with messages not read')}
        style={({ pressed }) => [card(unreadOnly), { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm }, pressed && { opacity: 0.75 }]}
      >
        <GlassUnder radius={radius.xl} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <SmsIcon color={colors.accentText} size={15} />
            {label(t('Unread'))}
          </View>
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {unread.chats === 0 ? t('All read') : plural(unread.chats, 'in {n} chat', 'in {n} chats')}
          </Text>
        </View>
        <LitRing n={unread.messages} size={UNREAD_RING} />
      </Pressable>
      {ways.length > 0 ? (
        <Pressable onPress={() => router.push('/ways')} accessibilityRole="button" accessibilityLabel={`${t('Ways')}: ${ways.map((w) => w.title).join(', ')}`} style={({ pressed }) => [card(false), { flex: 1, gap: 6 }, pressed && { opacity: 0.75 }]}>
          <GlassUnder radius={radius.xl} />
          {label(t('Ways'))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {ways.map((way) => {
              const hue = HUES[way.id][scheme === 'dark' ? 1 : 0];
              const lit = way.look === 'up';
              return (
                <View key={way.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 3, paddingHorizontal: 8, borderRadius: radius.pill, backgroundColor: withAlpha(colors.text, 0.06) }}>
                  <View
                    style={[
                      { width: 7, height: 7, borderRadius: 4 },
                      way.look === 'off' ? { borderWidth: 1.5, borderColor: colors.textFaint } : { backgroundColor: lit ? hue : withAlpha(hue, 0.4) },
                      lit ? { boxShadow: `0px 0px 8px ${hue}` } : null,
                    ]}
                  />
                  <Text variant="caption" style={{ fontSize: 11, fontWeight: '700' }} numberOfLines={1}>
                    {way.title}
                  </Text>
                </View>
              );
            })}
          </View>
          {waiting > 0 ? (
            <Text variant="caption" color={colors.warning} numberOfLines={1}>
              {plural(waiting, '· {n} waits to go', '· {n} wait to go')}
            </Text>
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

/** The Unread card's ring beside its words (#160): as low as the Ways card's chips. */
export const UNREAD_RING = 56;

export function PinnedFaces({ rows, online, myself, onLong }: {
  rows: readonly InboxRow[];
  online: ReadonlySet<string>;
  /** Chat with myself first (Erevos on). */
  myself: boolean;
  onLong: (row: InboxRow) => void;
}) {
  const { colors, look } = useTheme();
  // Clear view (Κ3): «Favourites» named above them, larger faces and names, framed when new.
  const clear = look.clear;
  const big = clear ? 64 : 50;
  if (rows.length === 0 && !myself) return null;
  // The ring around a face takes the face's own shape (#182, FABLE! φ1), its padding and edge around it.
  const ringEdge = clear ? 3 : 2.5;
  const face = (key: string, label: string, unread: number, picture: React.ReactNode, onPress: () => void, onLongPress?: () => void, shape: FaceShape = 'circle') => (
    <Pressable
      key={key}
      onPress={onPress}
      onLongPress={
        onLongPress
          ? () => {
              press();
              onLongPress();
            }
          : undefined
      }
      accessibilityRole="button"
      accessibilityLabel={unread ? `${label}${t(', {n} not read', { n: unread })}` : label}
      style={({ pressed }) => ({ width: clear ? 88 : 64, alignItems: 'center', gap: 4, opacity: pressed ? 0.7 : 1 })}
    >
      <View
        style={[
          { padding: 2, ...faceCorners(big + 2 * (2 + ringEdge), shape), borderWidth: ringEdge, borderColor: unread ? colors.primary : clear ? colors.border : withAlpha(colors.primary, 0.3) },
          unread && !clear ? { boxShadow: `0px 0px 12px ${withAlpha(colors.primary, 0.6)}` } : null,
        ]}
      >
        {picture}
      </View>
      <Text variant="caption" numberOfLines={clear ? 2 : 1} style={clear ? { textAlign: 'center' } : { fontSize: 12 }}>
        {label}
      </Text>
    </Pressable>
  );
  const list = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: 2 }}>
      {myself ? face('myself', t('Me'), 0, <MyselfFace size={big} />, () => router.push('/myself' as Href)) : null}
      {rows.map((row) => face(row.identity, shownName(row), row.muted ? 0 : row.unread, <RowFace row={row} size={big} online={online.has(row.identity)} />, () => router.push(rowHref(row) as Href), () => onLong(row), rowShape(row, look)))}
    </ScrollView>
  );
  if (!clear) return list;
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="heading" accessibilityRole="header">
        {t('Favourite people')}
      </Text>
      {list}
    </View>
  );
}

/**
 * The island at the top (#145 Η): what goes on now that the home should not hide, in a dark pill
 * with a pulsing dot. For now, that this phone shares where it is (lib/live-place.ts), with how
 * many; a tap opens Who sees where I am. Nothing while nothing goes on.
 */
export function LiveIsland() {
  const [sharing, setSharing] = useState(() => live.sharing().length);
  useEffect(() => {
    setSharing(live.sharing().length);
    return live.onChange(() => setSharing(live.sharing().length));
  }, []);
  if (sharing === 0) return null;
  const words = sharing > 1 ? `${t('You are sharing your location')} · ${sharing}` : t('You are sharing your location');
  return (
    <Pressable
      onPress={() => router.push('/live' as Href)}
      accessibilityRole="button"
      accessibilityLabel={words}
      style={({ pressed }) => ({
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        height: 34,
        paddingLeft: 12,
        paddingRight: 14,
        borderRadius: 17,
        backgroundColor: '#000000',
        boxShadow: '0px 8px 24px -6px rgba(0, 0, 0, 0.6)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#62E0B5', boxShadow: `0px 0px 10px #62E0B5` }} />
      <Text variant="caption" color="#FFFFFF" numberOfLines={1} style={{ fontWeight: '700' }}>
        {words}
      </Text>
    </Pressable>
  );
}
