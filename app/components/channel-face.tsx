// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Image, View } from 'react-native';

import { initials } from '../lib/contacts';
import { useTheme } from '../theme/context';
import { gradientStyle } from './glass';
import { font, Text } from './ui';

// A channel's face: always square with round corners, so it is told at once from a person's,
// whatever shape the look gives those. Its picture, or the first letter of its name, on a colour
// drawn from the channel itself (its identity), the same on every phone.

const HUES = [4, 24, 42, 140, 172, 200, 222, 262, 292, 330];
export const hueOfChannel = (id: string) => HUES[parseInt(id.slice(0, 4) || '0', 16) % HUES.length] ?? 222;

/** A square of a channel's or a list's colour, with what stands in it. */
export function SquareFace({ hue, size, children }: { hue: number; size: number; children: React.ReactNode }) {
  const { scheme } = useTheme();
  const [top, low] = scheme === 'dark' ? [`hsl(${hue}, 42%, 48%)`, `hsl(${hue}, 52%, 30%)`] : [`hsl(${hue}, 50%, 46%)`, `hsl(${hue}, 58%, 33%)`];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: size, height: size, borderRadius: size * 0.28, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: low }, gradientStyle(`linear-gradient(145deg, ${top} 0%, ${low} 100%)`)]}
    >
      {children}
    </View>
  );
}

export function ChannelFace({ id, name, picture, size = 44 }: { id: string; name: string; picture?: string; size?: number }) {
  if (picture) return <Image source={{ uri: `data:image/jpeg;base64,${picture}` }} style={{ width: size, height: size, borderRadius: size * 0.28 }} accessible={false} accessibilityIgnoresInvertColors />;
  return (
    <SquareFace hue={hueOfChannel(id)} size={size}>
      <Text color="#FFFFFF" maxFontSizeMultiplier={1} style={{ fontSize: Math.round(size * 0.42), lineHeight: Math.round(size * 0.56), ...font('700') }}>
        {initials(name).slice(0, 1) || '#'}
      </Text>
    </SquareFace>
  );
}
