// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Pressable, View } from 'react-native';

import { mark, t } from '../lib/i18n';
import { READY_LABELS } from '../lib/ready-labels';
import { followsTheme, isDarkGround, THEMES, type ThemePref } from '../theme/colors';
import { useTheme } from '../theme/context';
import { DEFAULT_LOOK } from '../theme/look';
import { READIES, READY_NAMES, readyOf, twinGround, type ReadyName } from '../theme/readies';

import { Dots, Emblem, Glass, Hero, L, MainButton, NavRow, Radio, StartScreen, tint, useStartLook } from './first-start-look';
import type { StepDots } from './start-steps';

// The first start's second step, Theme (#197, his mock-up of 12-12 with «Και τα Έτοιμα»): System,
// Light or Dark, each with a small picture of the chats, and under them the ready-made looks of
// Appearance (#198, theme/readies.ts), or Erevos's own. A tap changes the look at once, these
// screens too, as they are light or dark as it is; it is kept for the password screen and taken
// by the first space as it is made (app/_layout.tsx keepLook). Appearance changes it later.

const THEME_NAMES: Record<ThemePref, string> = { system: mark('System'), light: mark('Light'), dark: mark('Dark') };
const THEME_LINES: Record<ThemePref, string> = { system: mark('As the phone'), light: mark('Always light'), dark: mark('Always dark') };

// The small chats a theme card shows: a bar, four rows, a bubble.
const DAY = { ground: '#F6EFE3', bar: '#FFFFFF', line: 'rgba(60, 40, 20, 0.13)' };
const NIGHT = { ground: '#1B1712', bar: 'rgba(255, 240, 215, 0.08)', line: 'rgba(255, 240, 215, 0.16)' };
const FACES = ['#E8B45A', '#5FB8A6', '#6E9EE6', '#A487E0'];

function Chats({ night, accent }: { night: boolean; accent: string }) {
  const c = night ? NIGHT : DAY;
  return (
    <View style={{ flex: 1, backgroundColor: c.ground, paddingHorizontal: 6, paddingTop: 7, gap: 6 }}>
      <View style={{ height: 13, borderRadius: 5, backgroundColor: c.bar }} />
      {FACES.map((face) => (
        <View key={face} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: face }} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: c.line }} />
            <View style={{ height: 4, width: '60%', borderRadius: 2, backgroundColor: c.line }} />
          </View>
        </View>
      ))}
      <View style={{ alignSelf: 'flex-end', width: 30, height: 11, borderRadius: 6, borderBottomRightRadius: 2, backgroundColor: accent }} />
    </View>
  );
}

export function ThemeStep({ dots, onBack, onContinue }: { dots: StepDots; onBack?: () => void; onContinue: () => void }) {
  const start = useStartLook();
  const { look, setLook } = useTheme();
  const ready = readyOf(look.style, look.customGround, look.customAccent);
  // A ready-made look that is always light or always dark takes the choice of the theme with it.
  const own = !followsTheme(look.style) && !(look.style === 'custom' && twinGround(look.customGround));
  const ownDark = own && look.style === 'custom' && isDarkGround(look.customGround ?? '#FFFFFF');
  const erevos = ready === null && look.style === DEFAULT_LOOK.style;
  const pickReady = (name: ReadyName | null) => {
    if (name === null) void setLook({ style: DEFAULT_LOOK.style });
    else void setLook({ style: 'custom', customGround: READIES[name].ground, customAccent: READIES[name].accent });
  };
  return (
    <StartScreen
      footer={
        <NavRow onBack={onBack}>
          <MainButton title={t('Continue')} onPress={onContinue} />
        </NavRow>
      }
    >
      <Dots n={dots.n} of={dots.of} />
      <Hero emblem={<Emblem tile="gold" icon="moon" />} title={t('Choose a *theme*')} sub={t('Light or dark: the screen changes as you tap. Change it any time in Settings → Appearance.')} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>
        {THEMES.map((theme) => {
          const on = !own && look.theme === theme;
          return (
            <Pressable
              key={theme}
              disabled={own}
              onPress={() => void setLook({ theme })}
              accessibilityRole="radio"
              accessibilityLabel={`${t(THEME_NAMES[theme])}, ${t(THEME_LINES[theme])}`}
              accessibilityState={{ checked: on, disabled: own }}
              style={({ pressed }) => ({ flex: 1, opacity: own ? 0.45 : pressed ? 0.8 : 1 })}
            >
              <Glass style={{ padding: 8, paddingBottom: 10, gap: 8, alignItems: 'center', borderRadius: 20, borderWidth: on ? 2 : 1, borderColor: on ? start.primary : start.line }}>
                <View style={{ alignSelf: 'stretch', height: 118, borderRadius: 13, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: start.line }}>
                  {theme === 'system' ? (
                    <>
                      <Chats night={false} accent={start.primary} />
                      <Chats night accent={start.primary} />
                    </>
                  ) : (
                    <Chats night={theme === 'dark'} accent={start.primary} />
                  )}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Radio on={on} />
                  <L size={14} weight="700">
                    {t(THEME_NAMES[theme])}
                  </L>
                </View>
                <L size={11.5} tone="faint" align="center" line={15}>
                  {t(THEME_LINES[theme])}
                </L>
              </Glass>
            </Pressable>
          );
        })}
      </View>
      {own && ready ? (
        <L size={12.5} tone="muted" align="center" line={17}>
          {ownDark ? t('{style} is always dark.', { style: t(READY_LABELS[ready]) }) : t('{style} is always light.', { style: t(READY_LABELS[ready]) })}
        </L>
      ) : null}
      <L size={13} weight="700" tone="muted" style={{ marginTop: 6 }}>
        {t('Ready-made')}
      </L>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[null, ...READY_NAMES].map((name) => {
          const on = name === null ? erevos : ready === name;
          const r = name ? READIES[name] : null;
          const swatch = r ? [r.ground, r.dark ?? r.ground, r.accent] : [start.ground[0], start.ground[1], start.primary];
          const label = name ? t(READY_LABELS[name]) : t("Erevos's own");
          return (
            <Pressable
              key={name ?? 'erevos'}
              onPress={() => pickReady(name)}
              accessibilityRole="radio"
              accessibilityLabel={label}
              accessibilityState={{ checked: on }}
              style={({ pressed }) => ({ width: '31.5%', flexGrow: 1, opacity: pressed ? 0.8 : 1 })}
            >
              <Glass style={{ paddingVertical: 9, paddingHorizontal: 10, gap: 7, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? start.primary : start.line, backgroundColor: on ? start.glassStrong : start.glass }}>
                <View style={{ flexDirection: 'row', gap: 3 }}>
                  {swatch.map((colour, i) => (
                    <View key={i} style={{ flex: 1, height: 16, borderRadius: 5, backgroundColor: colour, borderWidth: 1, borderColor: tint(start.text, 0.12) }} />
                  ))}
                </View>
                <L size={12.5} weight="700" numberOfLines={1}>
                  {label}
                </L>
              </Glass>
            </Pressable>
          );
        })}
      </View>
      <L size={12.5} tone="muted" align="center" line={17}>
        {t('Colours, letters and background: all of it later, in Appearance.')}
      </L>
    </StartScreen>
  );
}
