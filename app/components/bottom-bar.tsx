// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { wordShown } from '../lib/bar-look';
import { BAR_EDGE, BAR_HREFS, BAR_LABELS, BAR_ROOM, CLEAR_BAR_ROOM, barEdge, barTabs, clearTabSize, shownTab, type BarTab } from '../lib/bottom-bar';
import { t } from '../lib/i18n';
import { nextRail, RAIL_WIDTHS, setRailShape, useRailShape, type RailShape } from '../lib/pane-widths';
import { useModules } from '../lib/modules';
import { CLEAR_TEXT_SCALE } from '../theme/clear';
import { radius, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { gradientStyle } from './glass';
import { GlassFloat, GlassUnder, useGlassBlurs } from './glass-blur';
import { BarSign, OutlineSign, takesWash } from './bar-sign';
import { GearIcon } from './icons';
import { Text } from './ui';

// The bar at the foot of the main screens (#139, lib/bottom-bar.ts): a floating pill, glass under the
// glass look, with the unread messages on Messages. Not inside a chat. «Lit glass» (#157): a lit edge
// in the accent's colours and a glow around it, and, where it floats over a list, the list darkens
// under it, so the bar never reads as one more row passing by.


/** The room the bar takes at the foot of a screen: more in Clear view, where its tabs are taller. */
export function useBarRoom(): number {
  return useTheme().look.clear ? CLEAR_BAR_ROOM : BAR_ROOM;
}

/** `flow`: in the screen's own column, at its foot, where the screen has bars of its own above it. */
/** `onAgain`: the tab shown tapped again, as from the list behind the home's cards back to them. */
export function BottomBar(props: { current: BarTab; unread?: number; flow?: boolean; onAgain?: () => void }) {
  // Over the list it floats, with the screen blurred under its glass where the phone blurs (#165).
  return props.flow ? <BarBody {...props} /> : (
    <GlassFloat>
      <BarBody {...props} />
    </GlassFloat>
  );
}

function BarBody({ current: screen, unread = 0, flow = false, onAgain }: { current: BarTab; unread?: number; flow?: boolean; onAgain?: () => void }) {
  const { colors, look } = useTheme();
  const blurs = useGlassBlurs();
  const insets = useSafeAreaInsets();
  const modules = useModules();
  const { width } = useWindowDimensions();
  const room = useBarRoom();
  // Clear view (Κ2): four tabs at least 56 dp high, their words 17 sp (16 on a narrow phone), a plain frame.
  const clear = look.clear;
  const current = shownTab(screen, clear);
  const tabs = barTabs({ phone: modules.has('phone'), collection: modules.has('collection'), web: Platform.OS === 'web', clear });
  const glass = look.look === 'glass';
  // With the home screen a stack of cards (components/home-stack.tsx), its tab is Home, with a house.
  const house = isHouse(look);
  const word = (tab: BarTab) => (tab === 'messages' && house ? t('Home page') : t(BAR_LABELS[tab]));
  const go = (tab: BarTab) => {
    if (tab === current) return onAgain?.();
    // Back to a screen already open below, or a new one; Messages is always the first.
    if (tab === 'messages') router.dismissTo('/' as Href);
    else router.navigate(BAR_HREFS[tab] as Href);
  };
  // Blurred under it, the glass is see-through enough to show it; else nearly opaque over the list.
  const ground = glass ? withAlpha(colors.background, blurs ? 0.22 : 0.96) : colors.surface;
  // The design chosen under Appearance → Bottom bar (#199); Clear view keeps its own.
  const design = clear ? 'pill' : look.barDesign;
  const pill = design === 'pill';
  const float = design === 'float';
  const flat = design === 'flat';
  const dock = design === 'dock';
  const foot = Math.max(insets.bottom, 10);
  const wash = clear ? false : takesWash(look.barIcons);
  // A sign in a box of its own (30 dp against 22) takes no room above and below, so the bar keeps its height.
  const boxed = !clear && !takesWash(look.barIcons);
  // A floating button has no blur under it, so it is never see-through: the list would show through its sign and word.
  const buttonGround = glass ? withAlpha(colors.background, 0.96) : colors.surface;
  return (
    <View pointerEvents="box-none" style={{ ...(flow ? { paddingTop: 6 } : { position: 'absolute' as const, left: 0, right: 0, bottom: 0 }), paddingBottom: flat ? 0 : foot, paddingHorizontal: flat ? 0 : 14, alignItems: 'center' }}>
      {/* Over a list, it darkens toward the foot under the bar. */}
      {flow ? null : (
        <View
          pointerEvents="none"
          style={[
            { position: 'absolute', left: 0, right: 0, bottom: 0, height: room + Math.max(insets.bottom, 10) + 36 },
            gradientStyle(`linear-gradient(180deg, ${withAlpha(colors.background, 0)} 0%, ${withAlpha(colors.background, blurs ? 0.15 : 0.88)} 62%, ${withAlpha(colors.background, blurs ? 0.25 : 0.94)} 100%)`),
          ]}
        />
      )}
      {/* The lit edge: the bar lies on it, a line and a half inside. */}
      <View
        style={[
          {
            width: dock ? undefined : '100%',
            maxWidth: flat ? undefined : dock ? '100%' : 520,
            // A thin coloured frame (#177, his word on APK 132): one line, the glow softer.
            padding: clear ? 2 : pill ? BAR_EDGE : dock ? 1 : 0,
            borderRadius: flat ? 0 : radius.lg + 6.5 + BAR_EDGE,
            backgroundColor: clear || dock ? colors.border : pill ? colors.primary : 'transparent',
            boxShadow: clear || float || flat ? undefined : dock ? '0px 10px 26px rgba(0, 0, 0, 0.35)' : `0px 10px 28px ${withAlpha(colors.primary, 0.3)}, 0px 0px 30px ${withAlpha(colors.primary, 0.14)}`,
          },
          flat ? { borderTopWidth: 1, borderTopColor: colors.border } : null,
          clear || !pill ? null : gradientStyle(barEdge(colors.primary)),
        ]}
      >
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          padding: float ? 0 : 5,
          gap: float ? 6 : dock ? 2 : 0,
          paddingBottom: flat ? foot : float ? 0 : 5,
          borderRadius: flat ? 0 : radius.lg + 6.5,
          backgroundColor: float ? 'transparent' : ground,
          boxShadow: float ? undefined : 'inset 0px 1px 0px rgba(255, 255, 255, 0.10)',
          overflow: blurs && !float ? 'hidden' : undefined,
        }}
      >
        {float ? null : <GlassUnder radius={flat ? 0 : radius.lg + 6.5} />}
        {tabs.map((tab) => {
          const on = tab === current;
          const color = on ? colors.primary : colors.textMuted;
          return (
            <Pressable
              key={tab}
              onPress={() => go(tab)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={tab === 'messages' && unread > 0 ? `${word(tab)}, ${unread}` : word(tab)}
              style={({ pressed }) => ({
                flex: dock ? undefined : 1,
                // A small capsule gives way before it is wider than the screen: its words are cut, never its last tab.
                flexShrink: dock ? 1 : undefined,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                paddingVertical: float ? 9 : 6,
                // A small capsule: as narrow as its signs, but never under a finger's width.
                ...(dock ? { minWidth: 48, paddingHorizontal: 4 } : null),
                // Floating: each tab a button of its own on the look's surface.
                ...(float ? { backgroundColor: buttonGround, borderWidth: 1, borderColor: colors.border, boxShadow: '0px 6px 16px rgba(0, 0, 0, 0.22)' } : null),
                borderRadius: radius.lg,
                opacity: pressed ? 0.7 : 1,
                // Clear view: the chosen tab framed, not by colour alone.
                ...(clear ? { minHeight: 56, borderWidth: 2, borderColor: on ? colors.primary : 'transparent', backgroundColor: pressed ? colors.surfacePressed : on ? colors.surfaceAlt : 'transparent' } : null),
              })}
            >
              <View style={[{ paddingHorizontal: dock ? 8 : 14, paddingVertical: boxed ? 0 : 4, borderRadius: radius.chip, backgroundColor: on && wash ? withAlpha(colors.primary, 0.16) : 'transparent' }, on && wash ? litPill(colors.primary) : null]}>
                {clear ? <OutlineSign tab={tab} color={color} /> : <BarSign tab={tab} on={on} icons={look.barIcons} colours={look.barColours} house={house} />}
                {tab === 'messages' && unread > 0 ? (
                  <View style={{ position: 'absolute', top: -3, right: 3, minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: 10, backgroundColor: colors.primary, borderWidth: 1.5, borderColor: glass ? colors.background : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                    <Text variant="caption" color={colors.onPrimary} style={{ fontSize: 11, fontWeight: '700' }}>
                      {unread > 99 ? '99+' : String(unread)}
                    </Text>
                  </View>
                ) : null}
              </View>
              {/* The words as chosen (#199); a screen reader is told the tab's name either way. Clear view always shows them. */}
              {clear || wordShown(look.barWords, on) ? (
                <Text
                  variant="caption"
                  numberOfLines={1}
                  adjustsFontSizeToFit={clear}
                  color={on || clear ? colors.text : colors.textMuted}
                  // Clear view scales every text by its size (theme/clear.ts): 17 sp at «Large».
                  style={{ fontSize: clear ? clearTabSize(width) / CLEAR_TEXT_SCALE : 11, fontWeight: on ? '700' : clear ? '600' : '500' }}
                >
                  {word(tab)}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      </View>
    </View>
  );
}

/**
 * The same, standing at the left edge of a wide screen (#139 Δ3, the computer and the browser):
 * the tabs one under another, and Settings at the foot.
 */
/** The chosen tab's pill, lit (#145 Η): a glow of the accent around it and a light line inside its top. */
function litPill(accent: string) {
  return { boxShadow: `inset 0px 1px 0px rgba(255, 255, 255, 0.18), 0px 0px 16px ${withAlpha(accent, 0.4)}` };
}

/** Whether Messages is the home of cards: never in Clear view, which has its own. */
const isHouse = (look: { clear: boolean; homeView: string }) => !look.clear && look.homeView === 'stack';

export function SideRail({ current: screen, unread = 0, onAgain }: { current: BarTab; unread?: number; onAgain?: () => void }) {
  const { colors, look } = useTheme();
  const modules = useModules();
  const current = shownTab(screen, look.clear);
  const tabs = barTabs({ phone: modules.has('phone'), collection: modules.has('collection'), web: Platform.OS === 'web', clear: look.clear });
  const glass = look.look === 'glass';
  // With the home screen a stack of cards (components/home-stack.tsx), its tab is Home, with a house.
  const house = isHouse(look);
  const word = (tab: BarTab) => (tab === 'messages' && house ? t('Home page') : t(BAR_LABELS[tab]));
  const go = (tab: BarTab) => {
    if (tab === current) return onAgain?.();
    if (tab === 'messages') router.dismissTo('/' as Href);
    else router.navigate(BAR_HREFS[tab] as Href);
  };
  // The icon set and colours chosen for the bar (#199) are the rail's too; its design and words stay.
  const wash = look.clear || takesWash(look.barIcons);
  // Whole, its signs alone, or hidden but for a thin edge (his card 12-13): one button goes round, kept on this computer.
  const shape = useRailShape();
  const signsOnly = shape === 'signs';
  const turn = (
    <Pressable
      onPress={() => setRailShape(nextRail(shape))}
      accessibilityRole="button"
      accessibilityLabel={railWord(shape)}
      hitSlop={6}
      style={({ pressed }) => ({ alignSelf: shape === 'hidden' ? 'stretch' : 'center', alignItems: 'center', paddingVertical: 6, paddingHorizontal: shape === 'hidden' ? 0 : 10, borderRadius: radius.chip, opacity: pressed ? 0.6 : 1 })}
    >
      <Text variant="caption" color={colors.textMuted} style={{ fontSize: 16, lineHeight: 18, fontWeight: '700' }}>
        {shape === 'hidden' ? '›' : '‹'}
      </Text>
    </Pressable>
  );
  if (shape === 'hidden') {
    return (
      <View style={{ width: RAIL_WIDTHS.hidden, paddingVertical: 14, alignItems: 'center', backgroundColor: glass ? withAlpha(colors.background, 0.6) : colors.surface, borderRightWidth: 1, borderRightColor: colors.border }}>
        {turn}
      </View>
    );
  }
  const item = (key: string, label: string, on: boolean, sign: ReactNode, onPress: () => void, badge = 0) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={badge > 0 ? `${label}, ${badge}` : label}
      style={({ pressed }) => ({ alignItems: 'center', gap: 3, paddingVertical: 8, width: '100%', opacity: pressed ? 0.7 : 1 })}
    >
      <View style={[{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.chip, backgroundColor: on && wash ? withAlpha(colors.primary, 0.16) : 'transparent' }, on && wash ? litPill(colors.primary) : null]}>
        {sign}
        {badge > 0 ? (
          <View style={{ position: 'absolute', top: -2, right: 2, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="caption" color={colors.onPrimary} style={{ fontSize: 11, fontWeight: '700' }}>
              {badge > 99 ? '99+' : String(badge)}
            </Text>
          </View>
        ) : null}
      </View>
      {signsOnly ? null : (
        <Text variant="caption" numberOfLines={1} color={on ? colors.text : colors.textMuted} style={{ fontSize: 11, fontWeight: on ? '700' : '500' }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
  return (
    <View
      accessibilityRole="tablist"
      style={{
        width: RAIL_WIDTHS[shape],
        paddingVertical: 14,
        alignItems: 'center',
        gap: 4,
        backgroundColor: glass ? withAlpha(colors.background, 0.6) : colors.surface,
        borderRightWidth: 1,
        borderRightColor: colors.border,
      }}
    >
      {turn}
      {tabs.map((tab) => item(tab, word(tab), tab === current, look.clear ? <OutlineSign tab={tab} color={tab === current ? colors.primary : colors.textMuted} /> : <BarSign tab={tab} on={tab === current} icons={look.barIcons} colours={look.barColours} house={house} />, () => go(tab), tab === 'messages' ? unread : 0))}
      <View style={{ flex: 1 }} />
      {item('settings', t('Settings'), false, <GearIcon color={colors.textMuted} size={22} />, () => router.push('/settings' as Href))}
    </View>
  );
}

/** What the rail's button says it does next. */
function railWord(shape: RailShape): string {
  return shape === 'whole' ? t('Show the bar as icons only') : shape === 'signs' ? t('Hide the bar') : t('Show the bar');
}
