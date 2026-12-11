// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { withAlpha } from '../theme/colors';
import type { PhotoRef } from '../lock/avatar-photos';
import { wallpaperBlurRadius, type Wallpaper } from '../theme/look';

import { dotsXml, gridXml, seeded, starsXml } from '../lib/wallpaper-svg';

import { gradientStyle } from './glass';
import { useSealedPhoto } from './sealed-photo';
import { useMotion } from '../theme/context';

// The wallpapers chosen in Appearance, drawn behind the screens of any style (components/backdrop.tsx):
// dots, a grid, slanted stripes, stars, soft circles of light, or a gradient (the Silk went, #158). Each lies on the
// style's own ground and is drawn in its accent, faintly, so the screens' text reads over it as it
// does on the plain ground. The dots, the grid and the stars are each one picture (lib/wallpaper-svg.ts),
// the stripes and the circles a few views; the stars and circles are placed by a fixed seed, so they
// stay where they are from one screen to the next. A wallpaper that does not move is drawn once into
// a picture of its own, so a screen sliding in moves the picture, not its marks.

export type Pattern = Exclude<Wallpaper, 'auto' | 'plain'>;

interface Props {
  pattern: Pattern;
  width: number;
  height: number;
  ground: string;
  accent: string;
  dark: boolean;
  /** The owner's photo, for the 'photo' wallpaper. */
  photo?: PhotoRef | null;
  /** How blurred the photo is, 0 to 100 (Look.wallpaperBlur). */
  blur?: number;
}

const STRIPE = 22;

/** One picture of a wallpaper's many marks (lib/wallpaper-svg.ts), made once for its size and colours. */
function Marks({ xml }: { xml: string }) {
  return <SvgXml xml={xml} width="100%" height="100%" style={StyleSheet.absoluteFill} />;
}

function Stripes({ width, height, ink }: { width: number; height: number; ink: string }) {
  // Level lines on a square wide enough to cover the screen once turned.
  const side = Math.ceil(Math.hypot(width, height));
  return (
    <View
      style={{
        position: 'absolute',
        left: (width - side) / 2,
        top: (height - side) / 2,
        width: side,
        height: side,
        transform: [{ rotate: '-35deg' }],
      }}
    >
      {Array.from({ length: Math.ceil(side / STRIPE) }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * STRIPE, height: 6, backgroundColor: ink }} />
      ))}
    </View>
  );
}

function Bokeh({ width, height, accent, dark }: { width: number; height: number; accent: string; dark: boolean }) {
  const circles = useMemo(() => {
    const next = seeded(11);
    return Array.from({ length: 9 }, () => ({
      x: next() * width,
      y: next() * height,
      size: 70 + next() * Math.min(width, 260),
      alpha: (dark ? 0.1 : 0.12) + next() * 0.12,
    }));
  }, [width, height, dark]);
  return (
    <>
      {circles.map((c, i) => (
        <View
          key={i}
          style={[
            { position: 'absolute', left: c.x - c.size / 2, top: c.y - c.size / 2, width: c.size, height: c.size, borderRadius: c.size / 2 },
            gradientStyle(`radial-gradient(circle at 50% 50%, ${withAlpha(accent, c.alpha)} 0%, ${withAlpha(accent, c.alpha * 0.6)} 60%, ${withAlpha(accent, 0)} 100%)`),
          ]}
        />
      ))}
    </>
  );
}

/** A wallpaper over the style's ground, filling its box. */
/**
 * The owner's photo, filling the screen, under a veil of the ground (dark or light as the look is)
 * so the screens' text reads over it. The plain ground until it is open, or if it is gone.
 */
function Photo({ photo, ground, dark, blur }: { photo: PhotoRef | null; ground: string; dark: boolean; blur: number }) {
  const uri = useSealedPhoto(photo);
  if (!uri) return null;
  return (
    <>
      {/* Blurred once, as it opens, as much as chosen in Appearance (#180): no cost while screens move. */}
      <Image source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} blurRadius={wallpaperBlurRadius(blur) || undefined} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: withAlpha(ground, dark ? 0.7 : 0.72) }]} />
    </>
  );
}

export function WallpaperView({ pattern, width, height, ground, accent, dark, photo = null, blur = 0 }: Props) {
  const moving = useMotion();
  const ink = withAlpha(accent, pattern === 'grid' ? (dark ? 0.14 : 0.12) : pattern === 'stripes' ? (dark ? 0.07 : 0.06) : dark ? 0.32 : 0.28);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ground, overflow: 'hidden' }]} shouldRasterizeIOS>
      {pattern === 'dots' ? <Marks xml={dotsXml(ink)} /> : null}
      {pattern === 'grid' ? <Marks xml={gridXml(ink)} /> : null}
      {pattern === 'stripes' ? <Stripes width={width} height={height} ink={ink} /> : null}
      {pattern === 'stars' ? <Marks xml={starsXml(width, height, accent, dark)} /> : null}
      {pattern === 'bokeh' ? <Bokeh width={width} height={height} accent={accent} dark={dark} /> : null}
      {pattern === 'photo' ? <Photo photo={photo} ground={ground} dark={dark} blur={blur} /> : null}
      {pattern === 'gradient' ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            gradientStyle(`linear-gradient(160deg, ${withAlpha(accent, dark ? 0.34 : 0.26)} 0%, ${withAlpha(accent, 0.06)} 55%, ${withAlpha(accent, dark ? 0.2 : 0.16)} 100%)`),
          ]}
        />
      ) : null}
    </View>
  );
}
