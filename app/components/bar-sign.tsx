// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BAR_GROUNDED, bareInk, barStops, oneColour, signOn, type BarColours, type BarIcons } from '../lib/bar-look';
import type { BarTab } from '../lib/bottom-bar';
import { withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { gradientStyle } from './glass';
import { ChatsIcon, DevicesIcon, HouseIcon, MoreIcon, PersonIcon, PhoneIcon, PhotoIcon } from './icons';

// A tab's sign on the bar at the foot of the main screens, in the icon set and the colours chosen
// under Appearance → Bottom bar (#199, lib/bar-look.ts). «Outline» is the bar's signs as they always
// were; the other sets draw the widget's glyphs (modules/erevos-widget, 24 × 24): filled, on a
// coloured tile as the Lock on home is («Erevos tiles»), on a circle, in a ring, on glass, or lit.

/** Messages as the home of cards (components/home-stack.tsx). */
const HOUSE = 'M10,20v-6h4v6h5v-8h3L12,3 2,12h3v8z';
const GLYPHS: Record<BarTab, string> = {
  messages: 'M21,6h-2v9H6v2c0,0.55 0.45,1 1,1h11l4,4V7c0,-0.55 -0.45,-1 -1,-1zM17,12V3c0,-0.55 -0.45,-1 -1,-1H3c-0.55,0 -1,0.45 -1,1v14l4,-4h10c0.55,0 1,-0.45 1,-1z',
  calls: 'M6.62,10.79c1.44,2.83 3.76,5.14 6.59,6.59l2.2,-2.2c0.27,-0.27 0.67,-0.36 1.02,-0.24 1.12,0.37 2.33,0.57 3.57,0.57 0.55,0 1,0.45 1,1V20c0,0.55 -0.45,1 -1,1 -9.39,0 -17,-7.61 -17,-17 0,-0.55 0.45,-1 1,-1h3.5c0.55,0 1,0.45 1,1 0,1.25 0.2,2.45 0.57,3.57 0.11,0.35 0.03,0.74 -0.25,1.02l-2.2,2.2z',
  contacts: 'M12,12c2.21,0 4,-1.79 4,-4s-1.79,-4 -4,-4 -4,1.79 -4,4 1.79,4 4,4zM12,14c-2.67,0 -8,1.34 -8,4v2h16v-2c0,-2.66 -5.33,-4 -8,-4z',
  collection: 'M21,19V5c0,-1.1 -0.9,-2 -2,-2H5c-1.1,0 -2,0.9 -2,2v14c0,1.1 0.9,2 2,2h14c1.1,0 2,-0.9 2,-2zM8.5,13.5l2.5,3.01L14.5,12l4.5,6H5l3.5,-4.5z',
  devices: 'M4,6h18V4H4c-1.1,0 -2,0.9 -2,2v11H0v3h14v-3H4V6zM23,8h-6c-0.55,0 -1,0.45 -1,1v10c0,0.55 0.45,1 1,1h6c0.55,0 1,-0.45 1,-1V9c0,-0.55 -0.45,-1 -1,-1zM22,17h-4v-7h4v7z',
  more: 'M6,10a2,2 0 1,0 0,4a2,2 0 1,0 0,-4zM12,10a2,2 0 1,0 0,4a2,2 0 1,0 0,-4zM18,10a2,2 0 1,0 0,4a2,2 0 1,0 0,-4z',
};

/** The bar's signs as they were before #199. */
export function OutlineSign({ tab, color, house = false }: { tab: BarTab; color: string; house?: boolean }) {
  if (tab === 'messages' && house) return <HouseIcon color={color} size={22} />;
  if (tab === 'messages') return <ChatsIcon color={color} size={22} />;
  if (tab === 'calls') return <PhoneIcon color={color} size={20} />;
  if (tab === 'contacts') return <PersonIcon color={color} size={20} />;
  if (tab === 'collection') return <PhotoIcon color={color} size={22} />;
  if (tab === 'more') return <MoreIcon color={color} size={22} />;
  return <DevicesIcon color={color} size={22} />;
}

/** The side of a sign drawn bare, and of the box a sign on a ground or in a ring stands in. */
const BARE = 22;
const BOX = 30;

/** Whether the chosen tab is marked by a wash behind its sign: only where the sign stands bare. */
export const takesWash = (icons: BarIcons): boolean => icons === 'line' || icons === 'filled' || icons === 'neon';

export function BarSign({ tab, on, icons, colours, house = false }: { tab: BarTab; on: boolean; house?: boolean; icons: BarIcons; colours: BarColours }) {
  const { colors, scheme, look } = useTheme();
  const mono = oneColour(colours);
  const grounded = BAR_GROUNDED.includes(icons);
  const stops = barStops(colours, tab, colors.primary);
  // One colour for all: the chosen tab in the accent and the rest muted, as the bar always was.
  // A sign on a ground of its own keeps its colour, and what is not chosen stands back instead.
  // A palette's colour drawn bare is stepped until it reads on the bar, chosen or not (lib/bar-look.ts).
  const ground = look.look === 'glass' ? colors.background : colors.surface;
  const ink = mono ? (!grounded && !on ? colors.textMuted : stops.top) : grounded ? stops.top : bareInk(stops.top, ground, !on);
  // Only a sign on a ground of its own stands back by fading: its sign and its tile fade together.
  const back = !on && grounded;
  // In a palette every bare sign has its colour, so the chosen ring and glass are marked in it.
  const marked = on && !mono;
  const glyph = (side: number, fill: string, stroke = false) => (
    <Svg width={side} height={side} viewBox="0 0 24 24">
      <Path d={tab === 'messages' && house ? HOUSE : GLYPHS[tab]} fill={stroke ? 'none' : fill} stroke={stroke ? fill : undefined} strokeWidth={stroke ? 1.6 : undefined} strokeLinejoin="round" />
    </Svg>
  );
  const boxed = (style: object, inner: ReactNode) => (
    <View style={[{ width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' }, style]}>{inner}</View>
  );
  const onGround = signOn(colours, stops.top, colors.onPrimary);
  let sign: ReactNode;
  if (icons === 'line') sign = <OutlineSign tab={tab} color={ink} house={house} />;
  else if (icons === 'filled') sign = glyph(BARE, ink);
  else if (icons === 'neon') {
    sign = (
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ position: 'absolute', width: 4, height: 4, borderRadius: 2, boxShadow: `0px 0px 14px 6px ${withAlpha(ink, on || !mono ? 0.55 : 0)}` }} />
        {glyph(BARE, ink, true)}
      </View>
    );
  } else if (icons === 'erevos') {
    sign = boxed(
      [
        { borderRadius: BOX * 0.32, backgroundColor: stops.bottom, boxShadow: `0px 3px 8px ${withAlpha(stops.deep, 0.45)}, inset 0px 1px 0px rgba(255, 255, 255, 0.35)` },
        gradientStyle(`linear-gradient(160deg, ${stops.top} 0%, ${stops.bottom} 100%)`),
      ],
      glyph(18, onGround),
    );
  } else if (icons === 'circle') {
    sign = boxed([{ borderRadius: BOX / 2, backgroundColor: stops.bottom }, gradientStyle(`linear-gradient(180deg, ${stops.top} 0%, ${stops.bottom} 100%)`)], glyph(18, onGround));
  } else if (icons === 'ring') {
    sign = boxed({ borderRadius: BOX / 2, borderWidth: 1.8, borderColor: ink, backgroundColor: marked ? withAlpha(ink, 0.16) : 'transparent' }, glyph(16, ink));
  } else {
    // Glass: a see-through tile with a light edge, in what reads on the look's ground.
    const veil = scheme === 'dark' ? '#FFFFFF' : colors.text;
    sign = boxed({ borderRadius: BOX * 0.32, backgroundColor: withAlpha(veil, 0.1), borderWidth: 1, borderColor: marked ? withAlpha(ink, 0.7) : withAlpha(veil, 0.22) }, glyph(18, ink));
  }
  return <View style={back ? { opacity: 0.6 } : null}>{sign}</View>;
}
