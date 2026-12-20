// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Pressable, View } from 'react-native';

import { mark, t } from '../lib/i18n';
import { READY_LABELS } from '../lib/ready-labels';
import { followsTheme, isDarkGround, THEMES, type ThemePref } from '../theme/colors';
import { useTheme } from '../theme/context';
import { DEFAULT_LOOK } from '../theme/look';
import { READIES, READY_NAMES, readyOf, twinGround, type Ready, type ReadyName } from '../theme/readies';

import { Dots, Emblem, Glass, Hero, L, MainButton, NavRow, Radio, StartScreen, tint, useStartLook } from './first-start-look';
import type { StepDots } from './start-steps';

// The first start's second step, Theme (#197, his mock-up of 12-12 with «Και τα Έτοιμα»): System,
// Light or Dark, each with a small picture of the chats, and under them the ready-made looks of
// Appearance (#198, theme/readies.ts), or Erevos's own. A tap changes the look at once, these
// screens too, as they are light or dark as it is; it is kept for the password screen and taken
// by the first space as it is made (app/_layout.tsx keepLook). Appearance changes it later.

const THEME_NAMES: Record<ThemePref, string> = { system: mark('System'), light: mark('Light'), dark: mark('Dark') };
const THEME_LINES: Record<ThemePref, string> = { system: mark('As the phone'), light: mark('Always light'), dark: mark('Always dark') };

// The small chats a theme card shows: a bar, four rows, a bubble. In Erevos's own colours, or in
// those of the ready-made look chosen (FABLE! φ1): these screens keep their own colours whatever is
// chosen, so the pictures are where a ready-made look is seen before it is taken.
interface Small {
  ground: string;
  bar: string;
  line: string;
  accent: string;
  faces: string[];
  /** The bubble's corners: a square look's are square. */
  square: boolean;
}

const FACES = ['#E8B45A', '#5FB8A6', '#6E9EE6', '#A487E0'];
const DAY = { ground: '#F6EFE3', bar: '#FFFFFF', line: 'rgba(60, 40, 20, 0.13)' };
const NIGHT = { ground: '#1B1712', bar: 'rgba(255, 240, 215, 0.08)', line: 'rgba(255, 240, 215, 0.16)' };

/** The small chats of a ready-made look by day or at night; one that is always light or always dark is the same in both. */
export function smallOf(ready: Ready, night: boolean): Small {
  const ground = night && ready.dark ? ready.dark : ready.ground;
  const accent = night && ready.dark ? (ready.darkAccent ?? ready.accent) : ready.accent;
  const ink = ready.ink ?? (isDarkGround(ground) ? '#FFFFFF' : '#000000');
  const dark = isDarkGround(ground);
  return {
    ground,
    bar: tint(ink, dark ? 0.1 : 0.07),
    line: tint(ink, dark ? 0.2 : 0.14),
    accent,
    // A terminal has one colour: its faces are in it too.
    faces: ready.kin === 'terminal' ? FACES.map((_, i) => tint(accent, 0.75 - i * 0.12)) : FACES,
    square: ready.bubbles === 'square',
  };
}

function Chats({ small }: { small: Small }) {
  return (
    <View style={{ flex: 1, backgroundColor: small.ground, paddingHorizontal: 6, paddingTop: 7, gap: 6 }}>
      <View style={{ height: 13, borderRadius: small.square ? 2 : 5, backgroundColor: small.bar }} />
      {small.faces.map((face, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 14, height: 14, borderRadius: small.square ? 3 : 7, backgroundColor: face }} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: small.line }} />
            <View style={{ height: 4, width: '60%', borderRadius: 2, backgroundColor: small.line }} />
          </View>
        </View>
      ))}
      <View style={{ alignSelf: 'flex-end', width: 30, height: 11, borderRadius: small.square ? 2 : 6, borderBottomRightRadius: 2, backgroundColor: small.accent }} />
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
  const small = (night: boolean): Small => (ready ? smallOf(READIES[ready], night) : { ...(night ? NIGHT : DAY), accent: start.primary, faces: FACES, square: false });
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
              accessibilityState={{ checked: on, disabled: own }} aria-checked={on}
              style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.8 : 1 })}
            >
              <Glass style={{ padding: 8, paddingBottom: 10, gap: 6, alignItems: 'center', borderRadius: 20, borderWidth: on ? 2 : 1, borderColor: on ? start.primary : start.line }}>
                {/* The picture stays clear when the look takes the choice with it: it is the look that shows there. */}
                <View style={{ alignSelf: 'stretch', height: 118, borderRadius: 13, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: start.line }}>
                  {theme === 'system' ? (
                    <>
                      <Chats small={small(false)} />
                      <Chats small={small(true)} />
                    </>
                  ) : (
                    <Chats small={small(theme === 'dark')} />
                  )}
                </View>
                {/* The mark above the name, and the name on one line, made smaller where it must be: on a
                    narrow phone the name has the card's whole width (FABLE! φ2). */}
                <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: 4, opacity: own ? 0.45 : 1 }}>
                  <Radio on={on} />
                  <L size={14} weight="700" align="center" numberOfLines={1} fit style={{ alignSelf: 'stretch' }}>
                    {t(THEME_NAMES[theme])}
                  </L>
                  <L size={11.5} tone="faint" align="center" line={15}>
                    {t(THEME_LINES[theme])}
                  </L>
                </View>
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
              accessibilityState={{ checked: on }} aria-checked={on}
              // Erevos's own in a row of its own, then the nine ready-made looks three to a row (FABLE! ν1).
              style={({ pressed }) => ({ width: name === null ? '100%' : '31.5%', flexGrow: 1, opacity: pressed ? 0.8 : 1 })}
            >
              <Glass style={{ paddingVertical: 9, paddingHorizontal: 10, gap: name === null ? 10 : 7, flexDirection: name === null ? 'row' : 'column', alignItems: name === null ? 'center' : 'stretch', borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? start.primary : start.line, backgroundColor: on ? start.glassStrong : start.glass }}>
                <View style={{ flexDirection: 'row', gap: 3, width: name === null ? 84 : undefined }}>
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
