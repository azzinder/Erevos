// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { memo, useId, useMemo, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { cardShades, engraving, type CardFace, type CardIcon } from '../lib/card-face';
import { locale, t } from '../lib/i18n';
import { space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { Text } from './ui';

// How a card of the Collection is drawn (lib/card-face.ts), the same in the list, in the maker and
// once opened: its colour with a little light at its top, lines engraved across it, its icon and its
// name, and the end of its number. In the easy-read view its colour alone, without the lines.

/** A card's own corners, whatever the look's style, and its proportions, a bank card's. */
export const CARD_RADIUS = 20;
export const CARD_RATIO = 1.586;

/** How much taller the lines of a card are where the phone or the easy-read view makes letters larger. */
export function useCardScale(): number {
  const { fontScale } = useWindowDimensions();
  const { clear } = useTheme().look;
  return Math.min(1.8, Math.max(1, fontScale) * (clear ? 1.2 : 1));
}

const Ground = memo(function Ground({ ground, ink, name, plain }: { ground: string; ink: string; name: string; plain: boolean }) {
  const id = `card${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const lines = useMemo(() => (plain ? '' : engraving(name)), [name, plain]);
  const [light, mid, deep] = cardShades(ground);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" aria-hidden>
      <Svg width="100%" height="100%" viewBox="0 0 384 242" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0.2" y1="0" x2="0.6" y2="1">
            <Stop offset="0" stopColor={plain ? mid : light} />
            <Stop offset="0.45" stopColor={mid} />
            <Stop offset="1" stopColor={plain ? mid : deep} />
          </LinearGradient>
        </Defs>
        <Rect width="384" height="242" fill={`url(#${id})`} />
        {lines ? <Path d={lines} stroke={ink} strokeOpacity={0.15} strokeWidth={0.9} fill="none" /> : null}
      </Svg>
    </View>
  );
});

/** A card's ground, with what is on it. */
export function CardGround({ ground, ink, name, label, style, children }: { ground: string; ink: string; name: string; label?: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { clear } = useTheme().look;
  return (
    <View accessibilityLabel={label} style={[styles.card, { backgroundColor: ground }, style]}>
      <Ground ground={ground} ink={ink} name={name} plain={clear} />
      {children}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.edge]} />
    </View>
  );
}

const ICONS: Record<CardIcon, string> = {
  bag: 'M5 8h14l-1 12H6zM9 10V7a3 3 0 0 1 6 0v3',
  book: 'M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13',
  health: 'M9.5 4h5v5.500h5.500v5H14.500V20h-5v-5.500H4v-5h5.500z',
  gym: 'M7 7v10M17 7v10M4 9.500v5M20 9.500v5M7 12h10',
  car: 'M4 16v-4l2-5.500h12L20 12v4zM4 12h16M6.5 16v2.500M17.5 16v2.5',
  ticket: 'M3 7h18v3.500a1.5 1.5 0 0 0 0 3V17H3v-3.500a1.5 1.5 0 0 0 0-3zM14.5 7.500v2M14.5 11v2M14.5 14.500v2',
  id: 'M3 6h18v12H3zM13.5 10.500H18M13.5 13.500H17M5.8 15c.4-2.3 4.6-2.3 5 0',
};

export function CardIconSign({ icon, color, size = 22 }: { icon: CardIcon; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[icon]} stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {icon === 'id' ? <Circle cx={8.3} cy={10.4} r={1.7} stroke={color} strokeWidth={1.7} fill="none" /> : null}
    </Svg>
  );
}

const dateAndTime = (at: number) => new Date(at).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** What a card says at its right: the end of its number after dots, or when a pass is for. */
export const sideText = (face: CardFace): string => (face.when !== null ? dateAndTime(face.when) : face.end ? `•••• ${face.end}` : '');

/** The top line of a card: its icon (or `mark` in its place), its name, a favourite's star, and `side`. */
export function CardHead({ face, starred = false, side, mark, height }: { face: CardFace; starred?: boolean; side?: string; mark?: ReactNode; height: number }) {
  return (
    <View style={[styles.head, { height }]}>
      {mark ?? <CardIconSign icon={face.icon} color={face.ink} />}
      <Text variant="heading" color={face.ink} numberOfLines={1} style={styles.name}>
        {face.name || t('Card')}
      </Text>
      {starred ? (
        <Text color={face.ink} accessibilityLabel={t('Favourite')}>
          ★
        </Text>
      ) : null}
      {side ? (
        <Text variant="label" color={face.ink} numberOfLines={1} style={styles.side}>
          {side}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: CARD_RADIUS, overflow: 'hidden' },
  edge: { borderRadius: CARD_RADIUS, borderWidth: 1, borderColor: withAlpha('#FFFFFF', 0.14), borderTopColor: withAlpha('#FFFFFF', 0.36) },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, paddingHorizontal: 18 },
  name: { flex: 1, fontSize: 18 },
  side: { fontSize: 15, fontVariant: ['tabular-nums'], maxWidth: '50%' },
});
