// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { BlurTargetView, BlurView } from 'expo-blur';
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { noteWhileLocked } from '../lib/debug-log';
import { withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { glassSide, paneColor, paneShadow, PANE_VEIL, PHONE_BLUR_GROUND, PHONE_BLUR_INTENSITY, PHONE_BLUR_REDUCTION, phoneBlurs } from '../theme/glass';
export { GLASS_PANE_ALPHA } from '../theme/glass';

// Real glass on the phone (#165, his card 12-11 «Παντού μαζί»): what lies behind a bar or a sheet is
// blurred, not only seen through a colour. A browser blurs by itself (backdrop-filter, theme/glass.ts
// CAN_BLUR); Android needs it drawn (expo-blur, Dimezis' BlurView, on the phone's render thread from
// Android 12 on, and not at all before: there the glass stays as it was). Android blurs only what is
// inside a target, and a blur may not lie inside the target it blurs: so each screen's backdrop and
// everything on it is the target (BlurScreen, in ScreenBackdrop), and what floats over the screen
// with glass under it (the bottom bar) is drawn beside the target, over it (GlassFloat). A sheet is a
// window of its own over the screen, so its blur may look at the screen's target from there.

interface Screen {
  target: RefObject<Under | null>;
  put: (id: string, node: ReactNode | null) => void;
}

/** What a blur reads from: the native view under it. */
type Under = ComponentRef<typeof View>;

const ScreenGlass = createContext<Screen | null>(null);
// The wallpaper alone, under everything on the screen: what glass standing in the screen's own flow
// (the message bar, a header, the home's cards) blurs, as it is not inside it (WallTarget, in Backdrop).
const WallGlass = createContext<RefObject<Under | null> | null>(null);
// Inside what is drawn beside the target (GlassFloat, a sheet's own window): only there may a blur look at it.
const Beside = createContext(false);

const noted = new Set<string>();
// Notes `what` in the log for testing once a run, kept for the next space opened when none is yet
// (lib/debug-log.ts noteWhileLocked): it says nothing of a space, only how the phone draws glass.
function noteOnce(what: string, more?: Record<string, string | number>) {
  if (noted.has(what)) return;
  noted.add(what);
  noteWhileLocked('look', what, more);
}

/** Whether this screen's glass blurs on the phone: the glass look, on Android 12 or later. */
export function useBlurs(): boolean {
  const { look } = useTheme();
  return phoneBlurs(Platform.OS, Number(Platform.Version), look.look);
}

/**
 * A screen, with its backdrop: the target what floats over it blurs, and the room beside it where
 * that is drawn. Anything else is drawn as it always was.
 */
export function BlurScreen({ children }: { children: ReactNode }) {
  const blurs = useBlurs();
  const { look } = useTheme();
  // Once a run, in the log for testing: whether the phone blurs, and on what (#165).
  useEffect(() => {
    noteOnce(blurs ? 'glass-blur-on' : 'glass-blur-off', { api: Number(Platform.Version) || 0, look: look.look, os: Platform.OS });
  }, [blurs, look.look]);
  const target = useRef<Under | null>(null);
  const [floats, setFloats] = useState<Record<string, ReactNode>>({});
  const screen = useMemo<Screen>(
    () => ({
      target,
      put: (id, node) =>
        setFloats((was) => {
          if (node === null) {
            if (!(id in was)) return was;
            const rest = { ...was };
            delete rest[id];
            return rest;
          }
          return { ...was, [id]: node };
        }),
    }),
    [],
  );
  // The same tree whether it blurs or not, so a change of look keeps the screen as it is.
  return (
    <ScreenGlass.Provider value={blurs ? screen : null}>
      <View style={{ flex: 1 }}>
        <BlurTargetView ref={target} style={{ flex: 1 }}>
          {children}
        </BlurTargetView>
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {Object.entries(floats).map(([id, node]) => (
            <View key={id} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              <Beside.Provider value>{node}</Beside.Provider>
            </View>
          ))}
        </View>
      </View>
    </ScreenGlass.Provider>
  );
}

/**
 * What floats over the screen with glass under it (the bottom bar, placed absolutely in the screen):
 * where the phone blurs, drawn beside the screen's target, over it, in the same place; elsewhere
 * where it stands.
 */
export function GlassFloat({ children }: { children: ReactNode }) {
  const screen = useContext(ScreenGlass);
  const id = useId();
  useEffect(() => {
    if (!screen) return;
    screen.put(id, children);
  });
  useEffect(() => {
    if (!screen) return;
    return () => screen.put(id, null);
  }, [screen, id]);
  return screen ? null : <>{children}</>;
}

/**
 * The blur under a piece of glass, filling it, behind what it holds: put it first inside the glass.
 * Nothing where the phone does not blur (or where the piece is inside the target, not beside it).
 */
export function GlassUnder({ radius = 0, strong = false }: { radius?: number; strong?: boolean }) {
  const target = useUnderTarget();
  const { scheme } = useTheme();
  // expo-blur reads which view it blurs once, as it mounts, and never again: so it mounts only once
  // this glass is on the screen, when the target it looks at surely is too (#165: no blur on 130).
  const [placed, setPlaced] = useState(false);
  useEffect(() => {
    if (!target) return;
    setPlaced(true);
    noteOnce(target.current ? 'glass-blur-placed' : 'glass-no-target');
  }, [target]);
  if (!target || !placed) return null;
  return (
    <>
      <BlurView
        pointerEvents="none"
        blurTarget={target}
        blurMethod="dimezisBlurViewSdk31Plus"
        intensity={strong ? PHONE_BLUR_INTENSITY.strong : PHONE_BLUR_INTENSITY.bar}
        blurReductionFactor={PHONE_BLUR_REDUCTION}
        // «default» lays 0.44 of the intensity in white over the blur, «light» 0.78: with the glass's
        // own ground over it, «light» hid the blur (#171).
        tint={scheme === 'dark' ? 'dark' : 'default'}
        style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
      />
      {/* Frosted as the panes are (#180); a sheet's strong blur keeps its own. */}
      {strong ? null : <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: PANE_VEIL[scheme] }]} />}
    </>
  );
}

/** What a sheet holds, in its own window over the screen: beside the screen's target, so its blur may look at it. */
export function GlassBeside({ children }: { children: ReactNode }) {
  return <Beside.Provider value>{children}</Beside.Provider>;
}

// What a blur here may look at: beside the screen's target, the whole screen; in the screen's own
// flow, the wallpaper alone; none where the phone does not blur.
function useUnderTarget(): RefObject<Under | null> | null {
  const screen = useContext(ScreenGlass);
  const beside = useContext(Beside);
  const wall = useContext(WallGlass);
  if (beside) return screen?.target ?? null;
  return wall;
}

/** Whether the glass here is blurred on the phone (so a bar or a sheet's dim may be more see-through). */
export function useGlassBlurs(): boolean {
  return useUnderTarget() !== null;
}

/**
 * The wallpaper's layers, as what glass in the screen's flow blurs on the phone; the screen itself
 * goes in `children`, beside them, so its glass may look at them.
 */
export function WallTarget({ layers, children }: { layers: ReactNode; children: ReactNode }) {
  const blurs = useBlurs();
  const wall = useRef<Under | null>(null);
  // The same tree whether it blurs or not, so a change of look keeps the screen as it is.
  return (
    <>
      <BlurTargetView ref={wall} pointerEvents="none" style={StyleSheet.absoluteFill}>
        {layers}
      </BlurTargetView>
      <WallGlass.Provider value={blurs ? wall : null}>{children}</WallGlass.Provider>
    </>
  );
}

/** Whether this screen blurs on the phone, asked from anywhere on it (a sheet before it opens its own window). */
export function useScreenBlurs(): boolean {
  return useContext(ScreenGlass) !== null;
}

/**
 * A pane of glass in the screen's flow (a card, a chat's row, a button), looking as the Unread and
 * Ways tiles do (#173, his word on APK 132: «όλα τα υπόλοιπα πρέπει να γίνουν έτσι»), where the
 * phone blurs: the colour those tiles show (the blur's own tint) and
 * light caught on the upper edge. With NO blur of its own (FABLE! φ2): a blur holds a layer the size
 * of the whole screen, one per row or card would cost hundreds of MB and re-blur at each scroll,
 * and the smooth wallpaper under a pane looks the same blurred or not. Pressed and lit colours show
 * as before, since nothing is drawn over the pane's colour (FABLE! φ1). Null where the phone does
 * not blur: the pane keeps its own look.
 */
export function useGlassPane(): ViewStyle | null {
  const blurs = useGlassBlurs();
  const { scheme } = useTheme();
  return useMemo(
    () => (blurs ? { backgroundColor: paneColor(scheme), borderTopColor: withAlpha('#FFFFFF', scheme === 'dark' ? 0.28 : 0.9), boxShadow: paneShadow(scheme) } : null),
    [blurs, scheme],
  );
}

/** A glass bar's own colour where the phone blurs under it (lighter, to show the blur), or null to keep its own. */
export function useGlassGround(): ViewStyle | null {
  const blurs = useGlassBlurs();
  const { scheme } = useTheme();
  return blurs ? { backgroundColor: PHONE_BLUR_GROUND[glassSide(scheme)], overflow: 'hidden' } : null;
}
