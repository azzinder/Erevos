// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { buildColors, isDarkGround, rawAccent, takesGlass } from '../theme/colors';
import { useTheme } from '../theme/context';
import { shownWallpaper } from '../theme/readies';
import { backdropKind, frostedWall, glassHaze, glassPane, glassSide, glowLayer, ownUnderGlass, paneFrame, wallLayers, type GlassSide } from '../theme/glass';

import { gradientStyle } from './glass';
import { BlurScreen, WallTarget } from './glass-blur';
import { AuroraLight, MatrixRain, NeonGrid, RuledPaper } from './scenes';
import type { PhotoRef } from '../lock/avatar-photos';
import { WallpaperView, type Pattern } from './wallpapers';

// What is drawn behind the screens, as in LPHL FASOULI (src/components/backdrop.tsx there):
// Nocturne's glow, Neon's grid, Matrix's rain (components/scenes.tsx), the glass's wallpaper
// with its haze or its one pane, or a wallpaper chosen in Appearance (components/wallpapers.tsx).

/**
 * What a backdrop draws: Nocturne's glow, Neon's grid, Matrix's rain, or the glass's wallpaper (on
 * its side, tinted with the accent), with one pane over it or not.
 */
export interface BackdropSpec {
  kind: 'glow' | 'wall' | 'grid' | 'rain' | 'ruled' | 'aurora' | 'pattern' | 'own';
  side: GlassSide;
  accent: string;
  sheet: boolean;
  /** A style's own ground under glass: its colour, and the glass's haze lies over it. */
  hazed?: boolean;
  own?: string;
  /** A wallpaper chosen in Appearance: which, on what ground, and whether glass lies over it. */
  pattern?: { name: Pattern; ground: string; dark: boolean; glass: boolean; photo: PhotoRef | null; blur: number };
}

/** The water lines: 1 px every 12 px over the lowest 38% of the wallpaper. */
function WaterLines({ color }: { color: string }) {
  const [height, setHeight] = useState(0);
  const box = { position: 'absolute', left: 0, right: 0, bottom: 0, height: '38%' } as const;
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={[box, gradientStyle(`repeating-linear-gradient(to bottom, ${color} 0px, ${color} 1px, rgba(0, 0, 0, 0) 1px, rgba(0, 0, 0, 0) 12px)`)]}
      />
    );
  }
  // Phones: React Native has no repeating gradient; one thin view per line.
  return (
    <View pointerEvents="none" style={box} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {Array.from({ length: Math.ceil(height / 12) }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * 12, height: 1, backgroundColor: color }} />
      ))}
    </View>
  );
}

/**
 * Draws behind a screen what its look asks for, with the screen on top: Nocturne's glow from the
 * top-left corner, or the glass's wallpaper. Under panes the wallpaper lies under its haze, edge
 * to edge (the screen's cards are the glass over it); under one pane, a frosted pane lies where
 * the screen's text does, the wallpaper showing through it frosted, as the site's sheet blurs and
 * saturates it. `paneTop` is where the pane starts (under the status bar or the header);
 * `contentTop` pads the screen below a header drawn over the backdrop. Without a spec it is only
 * the screen.
 */
export function Backdrop({ spec, paneTop = 0, contentTop = 0, children }: {
  spec: BackdropSpec | null;
  paneTop?: number;
  contentTop?: number;
  children: ReactNode;
}) {
  // Its own size; the window's until measured, and the last one while it is hidden (0 by 0).
  const window = useWindowDimensions();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const { width, height } = box ?? window;
  const measure = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w > 0 && h > 0) setBox({ width: w, height: h });
  };
  // One tree whatever the look draws, the screen keyed in it, so changing the look (a chat's own,
  // from its details) keeps the screen and what it holds instead of building it anew.
  let ground: string | undefined;
  let layers: ReactNode[] = [];
  if (spec?.kind === 'pattern' && spec.pattern) {
    const { name, ground: base, dark, glass, photo, blur } = spec.pattern;
    layers = [
      <WallpaperView key="pattern" pattern={name} width={width} height={height} ground={base} accent={spec.accent} dark={dark} photo={photo} blur={blur} />,
      glass ? <View key="haze" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: glassHaze(spec.side) }]} /> : null,
    ];
  } else if (spec?.kind === 'glow') {
    ground = '#161826';
    layers = [<View key="glow" pointerEvents="none" style={[StyleSheet.absoluteFill, gradientStyle(glowLayer(width))]} />];
  } else if (spec?.kind === 'wall') {
    const wall = wallLayers(spec.side, spec.accent);
    ground = wall.base;
    layers = [
      ...wall.layers.map((layer, i) => <View key={`wall${i}`} pointerEvents="none" style={[StyleSheet.absoluteFill, gradientStyle(layer)]} />),
      <WaterLines key="water" color={wall.lines} />,
      spec.sheet ? (
        <Pane key="pane" spec={spec} top={paneTop} width={width} height={height} />
      ) : (
        <View key="haze" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: glassHaze(spec.side) }]} />
      ),
    ];
  } else if (spec?.kind === 'own') {
    // Custom's background, a ready-made look's paper or Material You's, under the glass's haze.
    ground = spec.own;
    layers = [<View key="haze" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: glassHaze(spec.side) }]} />];
  } else if (spec && spec.kind !== 'pattern') {
    const Scene = { grid: NeonGrid, rain: MatrixRain, ruled: RuledPaper, aurora: AuroraLight }[spec.kind];
    ground = spec.hazed ? spec.own : undefined;
    layers = [
      <Scene key={spec.kind} width={width} height={height} />,
      // Under glass the scene lies under the same haze as the glass's wallpaper, so the panes read on it.
      spec.hazed ? <View key="haze" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: glassHaze(spec.side) }]} /> : null,
    ];
  }
  return (
    <View style={{ flex: 1, backgroundColor: ground }} onLayout={measure}>
      {/* On a phone that blurs, the wallpaper is what the screen's glass blurs (#165). */}
      <WallTarget layers={layers}>
        <View key="screen" style={{ flex: 1, paddingTop: spec ? contentTop : 0 }}>
          {children}
        </View>
      </WallTarget>
    </View>
  );
}

/** The one pane, from `top` to the foot: the frosted wallpaper behind its glass, its edge, highlight and shadow. */
function Pane({ spec, top, width, height }: { spec: BackdropSpec; top: number; width: number; height: number }) {
  const frost = frostedWall(spec.side, spec.accent);
  const pane = glassPane(spec.side);
  const frame = paneFrame(width);
  const edge = 1;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top,
        bottom: 0,
        left: frame.left,
        width: frame.width,
        borderTopLeftRadius: frame.radius,
        borderTopRightRadius: frame.radius,
        borderWidth: edge,
        borderBottomWidth: 0,
        borderColor: pane.edge,
        boxShadow: pane.shadow,
        overflow: 'hidden',
      }}
    >
      {/* The whole frosted wallpaper, placed so that each point lies over the same point of the wallpaper. */}
      <View style={{ position: 'absolute', top: -(top + edge), left: -(frame.left + edge), width, height, backgroundColor: frost.base }}>
        {frost.layers.map((layer, i) => (
          <View key={i} style={[StyleSheet.absoluteFill, gradientStyle(layer)]} />
        ))}
      </View>
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: pane.fill,
          borderTopLeftRadius: frame.radius - edge,
          borderTopRightRadius: frame.radius - edge,
          boxShadow: `inset 0px 1px 0px ${pane.hi}`,
        }}
      />
    </View>
  );
}

/** The backdrop the open look asks for, or null (flat, not Nocturne). */
export function useBackdropSpec(): BackdropSpec | null {
  const { look, scheme, colors } = useTheme();
  // The wallpaper chosen, or a ready-made look's own (theme/readies.ts).
  const wallpaper = shownWallpaper(look);
  const kind = backdropKind(look.style, look.look, wallpaper, look.glassBehind);
  if (!kind) return null;
  const own = ownUnderGlass(look.style, look.look, wallpaper, look.glassBehind);
  // The style's own ground as flat draws it: under glass the theme's background is the bars' colour.
  const ownGround = own ? buildColors(look.style, scheme, look.palette, look).background : undefined;
  const side = glassSide(scheme);
  const accent = rawAccent(look.style, scheme, look.palette, look.customAccent);
  let pattern: BackdropSpec['pattern'];
  if (kind === 'pattern') {
    // Under glass the pattern lies where the glass's wallpaper would, on its ground; else on the style's.
    const glass = look.look === 'glass' && takesGlass(look.style);
    const ground = ownGround ?? (glass ? wallLayers(side, accent).base : colors.background);
    pattern = { name: wallpaper as Pattern, ground, dark: isDarkGround(ground), glass, photo: look.wallpaperPhoto, blur: look.wallpaperBlur };
  }
  return { kind, side, accent, sheet: kind === 'wall' && look.glassKind === 'sheet', hazed: own, own: ownGround, pattern };
}

/**
 * A screen's backdrop (the root stack's screenLayout, the password screen): under a header, which
 * the look draws see-through over it, the screen starts below the header, and one pane at its
 * foot; without one (the home screen, a chat and its full-screen sheets, the password and error
 * screens, the Phone while Erevos is locked), the screen and the pane start below the status bar,
 * which shows the screen's ground.
 */
export function ScreenBackdrop({ children }: { children: ReactNode }) {
  const spec = useBackdropSpec();
  const { colors } = useTheme();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const insets = useSafeAreaInsets();
  const top = headerHeight > 0 ? 0 : insets.top;
  // The screen and its backdrop are what the glass floating over it blurs on the phone (#165).
  return (
    <BlurScreen>
      <Backdrop spec={spec} paneTop={headerHeight > 0 ? headerHeight : insets.top} contentTop={headerHeight}>
        <View style={{ flex: 1, paddingTop: top, backgroundColor: colors.ground }}>{children}</View>
      </Backdrop>
    </BlurScreen>
  );
}
