// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, View, type TextStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';

import { press } from '../lib/haptics';
import { shownReminder, unreadSummary } from '../lib/home-summary';
import { t, plural } from '../lib/i18n';
import { rowTime, shownName, type InboxRow } from '../lib/inbox';
import { live } from '../lib/live-place';
import type { Way } from '../lib/ways';
import { HUES } from '../lib/ways-read';
import type { Note } from '../lib/myself';
import { greetingMid, mixHex, radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { RowFace, rowHref } from './chat-row';
import { BellIcon, SmsIcon } from './icons';
import { MyselfFace } from './myself-face';
import { fontStyle, Text } from './ui';
import { GlassUnder, useGlassBlurs } from './glass-blur';

// The top of the home screen (#139, lib/home-summary.ts): the greeting, large, in the edition's
// colours; tiles (#145 Η, bento): what is not read, large, in a lit ring, the reminder and the ways
// out; and the pinned chats as a row of faces, Chat with myself first, a lit ring on the unread.

/**
 * Words large and in a gradient, from the text's colour through the accent: the greeting. In a
 * browser the text itself is clipped to the gradient; on a phone it is drawn as SVG, as wide as the
 * room it has, and a greeting longer than that is drawn smaller to fit (an SVG text never shrinks or
 * ends in «…» by itself): its own width is read from an unseen Text first.
 */
export function GradientWords({ words, size = 40 }: { words: string; size?: number }) {
  const { colors } = useTheme();
  const mid = greetingMid(colors);
  const font = fontStyle('800') ?? {};
  const look: TextStyle = { fontSize: size, lineHeight: Math.round(size * 1.12), fontWeight: '800', letterSpacing: -size * 0.033 };
  const [room, setRoom] = useState(0);
  const [natural, setNatural] = useState(0);
  if (Platform.OS === 'web') {
    const clip = {
      backgroundImage: `linear-gradient(100deg, ${colors.text} 10%, ${mid} 60%, ${colors.accentText})`,
      backgroundClip: 'text',
      WebkitBackgroundClip: 'text',
      color: 'transparent',
    } as unknown as TextStyle;
    return (
      <Text accessibilityRole="header" numberOfLines={1} style={[look, font, clip]}>
        {words}
      </Text>
    );
  }
  // A little room to spare: the drawing and the measure need not agree to the pixel (#170). The
  // drawing takes the weight the measure does: a style's own bold face comes with weight «normal»
  // (fontStyle), and drawn at 800 on top of it, Android made it bolder still, and wider (#170).
  const fits = room * 0.96;
  const fit = room > 0 && natural > fits ? Math.max(12, Math.floor((size * fits) / natural)) : size;
  // The words drawn may come out wider than measured (the drawing's bold is not the text's, #170 on
  // APK 130: the name ran under the lock button): so they are held to the measured width, never
  // more than the room.
  const drawnWidth = Math.min(fits, Math.ceil((natural * fit) / size));
  const height = Math.round(size * 1.2);
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={words} style={{ height, alignSelf: 'stretch' }} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
      {/* Unseen and with room to spare, to read how wide the words are at their full size. */}
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, top: 0, width: 4000, opacity: 0 }}>
        <Text style={[look, font, { alignSelf: 'flex-start' }]} numberOfLines={1} onLayout={(e) => setNatural(Math.ceil(e.nativeEvent.layout.width))}>
          {words}
        </Text>
      </View>
      {room > 0 && natural > 0 ? (
        <Svg width="100%" height={height}>
          <Defs>
            <LinearGradient id="words" x1="0" y1="0" x2="1" y2="0.2">
              <Stop offset="0.1" stopColor={colors.text} />
              <Stop offset="0.6" stopColor={mid} />
              <Stop offset="1" stopColor={colors.accentText} />
            </LinearGradient>
          </Defs>
          <SvgText x="0" y={Math.round(fit * 0.92 + (size - fit) * 0.6)} fill="url(#words)" fontSize={fit} fontWeight={font.fontWeight === 'normal' ? 'normal' : '800'} fontFamily={font.fontFamily} letterSpacing={-fit * 0.033} textLength={drawnWidth} lengthAdjust="spacingAndGlyphs">
            {words}
          </SvgText>
        </Svg>
      ) : null}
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
  const blurs = useGlassBlurs();
  const card = (on: boolean) => ({
    overflow: blurs ? ('hidden' as const) : undefined,
    minWidth: 0,
    gap: 2,
    padding: space.md,
    borderRadius: radius.xl,
    backgroundColor: on ? withAlpha(colors.primary, 0.14) : blurs ? withAlpha(colors.surface, 0.25) : colors.surface,
    borderWidth: 1,
    borderColor: on ? withAlpha(colors.primary, 0.5) : colors.border,
    // Light caught on the glass's upper edge (his «glow?» on APK 131): a thin line, no shadow, so
    // it costs no frames.
    borderTopColor: on ? withAlpha(colors.primary, 0.7) : blurs ? withAlpha('#FFFFFF', scheme === 'dark' ? 0.28 : 0.9) : colors.border,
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
  const { colors } = useTheme();
  if (rows.length === 0 && !myself) return null;
  const face = (key: string, label: string, unread: number, picture: React.ReactNode, onPress: () => void, onLongPress?: () => void) => (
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
      style={({ pressed }) => ({ width: 64, alignItems: 'center', gap: 4, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={[{ padding: 2, borderRadius: 32, borderWidth: 2.5, borderColor: unread ? colors.primary : withAlpha(colors.primary, 0.3) }, unread ? { boxShadow: `0px 0px 12px ${withAlpha(colors.primary, 0.6)}` } : null]}>{picture}</View>
      <Text variant="caption" numberOfLines={1} style={{ fontSize: 12 }}>
        {label}
      </Text>
    </Pressable>
  );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: 2 }}>
      {myself ? face('myself', t('Me'), 0, <MyselfFace size={50} />, () => router.push('/myself' as Href)) : null}
      {rows.map((row) => face(row.identity, shownName(row), row.muted ? 0 : row.unread, <RowFace row={row} size={50} online={online.has(row.identity)} />, () => router.push(rowHref(row) as Href), () => onLong(row)))}
    </ScrollView>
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
