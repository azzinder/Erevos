// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { FACE_SHAPES, type FaceShape } from '../lib/face-shape';
import { useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useColorScheme, View } from 'react-native';

import { BarChoice } from '../components/bar-choice';
import { IconsFollowLine, LauncherIcons } from '../components/launcher-icons';
import { KeysCard } from '../components/desk-keys';
import { QuickReactionChoice } from '../components/quick-reaction-choice';
import { SearchPlaceChoice } from '../components/search-place-choice';
import { TouchChoice } from '../components/touch-choice';
import { WidgetOrder } from '../components/widget-order';
import { Slider } from '../components/slider';
import { Button, Card, Chip, Page, Row, SectionTitle, Sheet, Text, TextButton, Toggle } from '../components/ui';
import { ChatViewHere, ViewChoices } from '../components/view-choices';
import {
  buildColors,
  customAccentChoices,
  FRAME_TEXTS,
  frameTextChoices,
  CUSTOM_GROUNDS,
  isDarkGround,
  followsTheme,
  palettes,
  isFixed,
  PALETTE_CHOICES,
  radius,
  resolveScheme,
  space,
  STYLES,
  SWATCHES,
  THEMES,
  type Colors,
  type FrameText,
  type PaletteChoice,
  type StyleName,
  type ThemePref,
} from '../theme/colors';
import { bubbleStyles } from '../theme/bubbles';
import { READIES, READY_NAMES, readyOf, shownWallpaper, twinGround, type ReadyName } from '../theme/readies';
import { CLEAR_SIZES, type ClearSize } from '../theme/clear';
import { useAppLook } from '../theme/chat-theme';
import { useStyles, useTheme } from '../theme/context';
import { GLASS_BEHINDS, GLASS_KINDS, hasOwnGround, LOOK_NAMES, ownUnderGlass, type GlassBehind, type GlassKind, type LookName } from '../theme/glass';
import { mark, t } from '../lib/i18n';
import { READY_LABELS } from '../lib/ready-labels';
import { pickWallpaper } from '../lib/pick-avatar';
import { savePhoto } from '../lock/avatar-photos';
import { phoneTones } from '../modules/erevos-look';
import { BODY_WEIGHTS, BUBBLE_SHAPES, DEFAULT_LOOK, FONT_CHOICES, STRONG_WEIGHTS, TEXT_SIZES, WALLPAPER_BLUR_STEP, WALLPAPERS, type BubbleShape, type FontChoice, type TextSize, type Wallpaper, type WeightChoice } from '../theme/look';

// Appearance, as in LPHL FASOULI's settings: flat or glass (as on lphl.nekten.eu), the style,
// light or dark, the colours (the style's own, one of the twelve LPHL palettes, or a colour of
// your own) and the text on coloured areas; and how a chat draws its messages. Neon and Matrix
// are styles of their own: always dark, in their own colours, with a scene behind the screens.
// Material You takes the phone's own colours, light or dark as the theme says, and is offered only
// where the phone has them (Android 12 and later). Each space keeps its own (theme/look.ts), and
// every space shows this same screen. A chat can have its own too, chosen with the same choices
// from its details (app/chat.tsx).

// Proper names of styles and palettes stay as they are; the rest is translated where it is shown.
const LOOK_LABELS: Record<LookName, string> = { flat: mark('Flat'), glass: 'Glass' };
const GLASS_KIND_LABELS: Record<GlassKind, string> = { cards: mark('Panes'), sheet: mark('One pane') };
const GLASS_BEHIND_LABELS: Record<GlassBehind, string> = { own: mark('Its own background'), wall: mark("The glass's wallpaper") };
const STYLE_LABELS: Record<StyleName, string> = { classic: 'Classic', modernist: 'Modernist', nocturne: 'Nocturne',
  neon: 'Neon',
  matrix: 'Matrix',
  paper: 'Paper',
  aurora: 'Aurora',
  material: 'Material You',
  custom: mark('Custom'),
};
const FACE_SHAPE_LABELS: Record<FaceShape, string> = { circle: mark('Circle'), soft: mark('Rounded square'), square: mark('Square'), leaf: mark('Leaf') };
const BUBBLE_LABELS: Record<BubbleShape, string> = { round: mark('Round'), square: mark('Square'), line: mark('Line') };
const FONT_LABELS: Record<FontChoice, string> = { style: mark("The style's own"), sans: mark("The phone's"), tight: mark('Narrow'), round: mark('Rounded'), serif: mark('Serif'), mono: mark('Monospace') };
/** The letters each style is set in, said beside «The style's own» so the choice does not look as if it did nothing (#198). */
const STYLE_LETTERS: Record<StyleName, string> = { classic: mark("The phone's"), modernist: mark('Narrow'), nocturne: 'Inter', neon: mark('Narrow'), matrix: mark('Monospace'), paper: mark('Serif'), aurora: 'Inter', material: mark("The phone's"), custom: mark("The phone's") };
/** The weights by name: for names and titles 500 is the plain one, for the text 400 is. */
const STRONG_WEIGHT_LABELS: Record<WeightChoice, string> = { style: mark("The style's own"), '300': mark('Thin'), '400': mark('Normal'), '500': mark('Normal'), '700': mark('Bold'), '800': mark('Very bold') };
const BODY_WEIGHT_LABELS: Record<WeightChoice, string> = { ...STRONG_WEIGHT_LABELS, '500': mark('Medium') };
/** One line on each style and each ready-made look, beside its colours (#198). */
const STYLE_LINES: Record<StyleName, string> = {
  classic: mark('Warm and calm, with gold. The first look of Erevos.'),
  modernist: mark('Strict, with square corners and a red mark. Narrow, heavy letters.'),
  nocturne: mark('Night blue with violet. Thin, quiet letters.'),
  neon: mark('Lit signs in a dark city. The titles glow.'),
  matrix: mark('A green terminal. Everything in typewriter letters.'),
  paper: mark('Old paper with blue ink and the letters of a book.'),
  aurora: mark('Light, with a soft aurora behind and violet.'),
  material: mark("Your phone's own colors, made from its wallpaper."),
  custom: mark('A background and an accent of your own choosing.'),
};
const READY_LINES: Record<ReadyName, string> = {
  offset: mark('Flat warm paper with orange and round bubbles.'),
  riso: mark('As a risograph print: white paper, blue ink, fine dots.'),
  kraft: mark('Brown wrapping paper, dark ink, a teal mark.'),
  newsprint: mark('Grey newsprint, black ink, a red headline. The letters of a book.'),
  blueprint: mark("An engineer's drawing: deep blue, white lines, a grid."),
  amber: mark('A terminal in amber, as on an old screen.'),
  frost: mark('A terminal in icy blue on deep blue.'),
  eink: mark('As electronic paper: black on grey.'),
  redroom: mark('Red on black: easy on the eyes at night.'),
};
const CLEAR_SIZE_LABELS: Record<ClearSize, string> = { large: mark('Large'), larger: mark('Larger'), largest: mark('Very large') };
const TEXT_SIZE_LABELS: Record<TextSize, string> = { small: mark('Small'), normal: mark('Normal'), large: mark('Large'), larger: mark('Larger') };
const WALLPAPER_LABELS: Record<Wallpaper, string> = {
  auto: mark('Style default'),
  plain: mark('Plain'),
  dots: mark('Dots'),
  grid: mark('Grid'),
  stripes: mark('Stripes'),
  stars: mark('Stars'),
  bokeh: mark('Lights'),
  gradient: mark('Gradient'),
  photo: mark('Photo'),
};
const THEME_LABELS: Record<ThemePref, string> = { system: mark('System'), light: mark('Light'), dark: mark('Dark') };
const FRAME_TEXT_LABELS: Record<FrameText, string> = { white: mark('White'), palette: mark('As in the palette'), custom: mark('My color') };
const PALETTE_LABELS: Record<PaletteChoice, string> = {
  auto: mark('Style default'),
  house: 'Erevos',
  thermaikos: mark('Thermaikos'),
  vardaris: mark('Vardaris'),
  kipos: mark('Garden'),
  keramidi: mark('Terracotta'),
  lychnari: mark('Oil lamp'),
  vesperi: mark('Vesper'),
  modernist: 'Modernist',
  rodakini: mark('Peach'),
  fistiki: mark('Pistachio'),
  galazio: mark('Sky blue'),
  lila: mark('Lilac'),
  custom: mark('My color'),
};

/** A palette tile, in the given style and scheme: accent, background and text colour side by side, then the name. */
function PaletteTile({ choice, style, scheme, selected, onPress }: {
  choice: PaletteChoice;
  style: StyleName;
  scheme: 'light' | 'dark';
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, look } = useTheme();
  const c = buildColors(style, scheme, choice, look);
  const label = t(PALETTE_LABELS[choice]);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={({ pressed }) => ({
        width: '31%',
        flexGrow: 1,
        padding: space.sm,
        gap: space.xs,
        borderRadius: radius.md,
        borderWidth: selected ? 3 : 1,
        borderColor: selected ? colors.text : colors.border,
        backgroundColor: pressed ? colors.surfacePressed : colors.surface,
      })}
    >
      <View style={{ flexDirection: 'row', height: 32, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
        <View style={{ flex: 2, backgroundColor: c.hero }} />
        <View style={{ flex: 1, backgroundColor: c.background }} />
        <View style={{ flex: 1, backgroundColor: c.text }} />
      </View>
      <Text variant={selected ? 'bodyStrong' : 'body'} numberOfLines={1} style={{ fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}

// The parts of the Appearance screen that open alone from Settings (lib/settings.ts), by their titles.
/** A Custom's colours as its card shows them: its ground, a tile on it, its accent and its text. */
function readySwatch(ground: string, accent: string): string[] {
  const c = buildColors('custom', isDarkGround(ground) ? 'dark' : 'light', DEFAULT_LOOK.palette, { ...DEFAULT_LOOK, customGround: ground, customAccent: accent });
  return [c.background, c.surfaceAlt, c.primary, c.text];
}

/** A style or a ready-made look as a card (#198): its colours, its name, a line on it, and whether it follows the Theme. */
function ReadyCard({ name, line, tag, swatch, chosen, onPress, colors, styles }: { name: string; line: string; tag: string; swatch: string[]; chosen: boolean; onPress: () => void; colors: Colors; styles: ReturnType<typeof makeStyles> }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen, selected: chosen }} aria-checked={chosen}
      accessibilityLabel={name}
      accessibilityHint={`${line} ${tag}`}
      style={({ pressed }) => [styles.ready, { borderColor: chosen ? colors.primary : colors.border, borderWidth: chosen ? 3 : 1 }, pressed && { opacity: 0.8 }]}
    >
      <View style={styles.readyDots}>
        {swatch.map((hex, i) => (
          <View key={i} style={[styles.readyDot, { backgroundColor: hex, borderColor: colors.border }]} />
        ))}
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{chosen ? `✓ ${name}` : name}</Text>
        <Text variant="caption" tone="muted">
          {line}
        </Text>
        <Text variant="caption" tone="faint" style={styles.readyTag}>
          {tag}
        </Text>
      </View>
    </Pressable>
  );
}

const PARTS = { style: mark('Style and colours'), wallpaper: mark('Wallpaper'), messages: mark('Messages'), bar: mark('Bottom bar'), icons: mark('Launcher icons'), widget: mark('Widget'), touch: mark('Vibrate on touch'), keys: mark('Keys') };
type Part = keyof typeof PARTS;
const partOf = (part: unknown): Part | null => (typeof part === 'string' && part in PARTS ? (part as Part) : null);

export default function Appearance() {
  const { part } = useLocalSearchParams<{ part?: string }>();
  return <AppearanceEditor part={partOf(part)} />;
}

/**
 * The Appearance screen's choices: the space's look, or a chat's own (`title` and `top` then say
 * whose). With `part`, only that part of them.
 */
export function AppearanceEditor({ title, top, part = null }: { title?: string; top?: ReactNode; part?: Part | null }) {
  const { look, setLook, scheme, colors } = useTheme();
  const system = useColorScheme();
  const styles = useStyles(makeStyles);
  const [pickColor, setPickColor] = useState(false);
  const [pickTextColor, setPickTextColor] = useState(false);
  const [photoError, setPhotoError] = useState('');
  // Whether the phone has colours of its own for Material You.
  const [phoneColors] = useState(() => phoneTones() !== null);

  /** A photo of the owner's as the wallpaper, sealed in its own file. */
  async function choosePhoto() {
    setPhotoError('');
    try {
      const bytes = await pickWallpaper();
      if (!bytes) return;
      await setLook({ wallpaper: 'photo', wallpaperPhoto: await savePhoto(bytes) });
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : t('The photo could not be read.'));
    }
  }

  // Nocturne, Neon, Matrix, Paper, Aurora and Custom have their own colours, light or dark as they
  // are: as on the LPHL site, the theme and the text on coloured areas wait, and a palette leaves
  // them for the style chosen before. Custom's colours are its background and accent, chosen here.
  // Material You's are the phone's, and only the text on coloured areas waits.
  const nocturne = isFixed(look.style);
  // A ready-made look with a dark paper of its own is a Custom that follows the Theme setting (theme/readies.ts).
  const ownScheme = !followsTheme(look.style) && !(look.style === 'custom' && twinGround(look.customGround));
  const ready = readyOf(look.style, look.customGround, look.customAccent);
  const custom = look.style === 'custom';
  const material = look.style === 'material';
  // A style with a ground of its own (a scene, Custom's, Material You's) keeps it behind the glass,
  // in panes, or takes the glass's wallpaper: chosen under Look. Over its own, no kind to choose.
  const ownGround = hasOwnGround(look.style);
  const scene = ownUnderGlass(look.style, 'glass', shownWallpaper(look), look.glassBehind);
  const styleName = t(STYLE_LABELS[look.style]);
  const bubbles = bubbleStyles(look.bubbles, colors, look.textSize);
  const paletteStyle = nocturne ? look.prevStyle : look.style;
  const paletteScheme = nocturne ? resolveScheme(look.prevStyle, look.theme, system) : scheme;
  // The coloured areas as the palette fills them, to preview each text colour on.
  const fill = buildColors(look.style, scheme, look.palette, { ...look, frameText: 'palette' }).hero;
  const shows = (one: Part) => !part || part === one;
  // Inside a chat everything here is that chat's alone (#209, his word on #206): Bubbles or Thread
  // too, for this chat (theme/chat-theme.tsx); Easy-read view, the home and the motion stay where
  // the whole app's Appearance has them.
  const inChat = useAppLook();
  const appWide = shows('style') && title === undefined && inChat === null;
  // Easy-read view (#251) sets the style, the colours, the letters, the glass, the wallpaper, the
  // messages' shape and the motion itself (theme/clear.ts clearLook): their choices would change
  // nothing that shows, so they wait, kept, and only what still changes is offered.
  const held = look.clear;
  // The whole app's Appearance opens with the ready-made looks; the rest waits under Customize.
  // A chat's own look and a single part's screen show all they have, as before.
  const folds = appWide && !part && !top;
  const [customizing, setCustomizing] = useState(false);
  const more = !folds || customizing;

  // A chat in Easy-read view is drawn as every other (theme/chat-theme.tsx): it has no look of its own then.
  if (held && (inChat !== null || title !== undefined)) {
    return (
      <Page>
        <Text variant="title">{title ?? t('Appearance')}</Text>
        {top}
        <Card>
          <Text variant="body">{t('In Easy-read view every chat is shown in the same clear way, so a chat has no look of its own while it is on. To give this chat its own look, first turn off Easy-read view in Settings, Style and colours.')}</Text>
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <Text variant="title">{title ?? (part ? t(PARTS[part]) : t('Appearance'))}</Text>
      {top}

      {/* Easy-read view first (theme/clear.ts): for people who see little, over every other choice below. */}
      {appWide ? (
        <Card>
          <LookSwitch
            title={t('Easy-read view')}
            text={t('Large letters, strong colours, no glass, blur or motion: for when the screen is hard to see. It stands over the choices below while it is on.')}
            on={look.clear}
            onPress={() => void setLook({ clear: !look.clear })}
          />
          {look.clear ? (
            <>
              <Text variant="bodyStrong">{t('Text size')}</Text>
              <Row wrap>
                {CLEAR_SIZES.map((size) => (
                  <Chip key={size} label={t(CLEAR_SIZE_LABELS[size])} selected={look.clearSize === size} onPress={() => setLook({ clearSize: size })} />
                ))}
              </Row>
              <LookSwitch
                title={t('Stronger contrast')}
                text={t('The words in pure black or white.')}
                on={look.clearStrong}
                onPress={() => void setLook({ clearStrong: !look.clearStrong })}
              />
              <LookSwitch
                title={t('No moving effects or blur')}
                text={t('Nothing slides, rises or moves on the screen.')}
                on={look.clearStill}
                onPress={() => void setLook({ clearStill: !look.clearStill })}
              />
              <LookSwitch
                title={t('Ask before calling')}
                text={t('Before a call starts, you are asked whom you are calling. A slip of the finger rings no one.')}
                on={look.clearAskCall}
                onPress={() => void setLook({ clearAskCall: !look.clearAskCall })}
              />
            </>
          ) : null}
        </Card>
      ) : null}

      {held && (shows('style') || shows('wallpaper') || shows('messages')) ? (
        <Text variant="caption" tone="muted">
          {t('While Easy-read view is on, it sets the colours, the letters, the glass, the wallpaper, the shape of the messages and the motion itself, so that everything reads well. Your own choices are kept and come back when you turn it off.')}
        </Text>
      ) : null}

      {/* In a chat: Bubbles or Thread for this chat alone, or as the whole app (#209). */}
      {inChat && shows('style') && !inChat.look.clear ? (
        <ChatViewHere here={look.chatViewHere} app={inChat.look.chatView} setHere={(chatViewHere) => void setLook({ chatViewHere })} />
      ) : null}

      {shows('style') ? (
        <>
      {held ? null : (
        <>
      {/* Ready-made (#198): every style and every ready-made look as a card, with its colours and a line on it. */}
      <SectionTitle title={t('Ready-made')} />
      <View accessibilityRole="radiogroup" style={{ gap: space.sm }}>
        {STYLES.filter((st) => st !== 'custom' && (st !== 'material' || phoneColors || material)).map((st) => {
          const p = palettes[st];
          const here = st === 'material' ? [colors.background, colors.surface, colors.primary] : null;
          return (
            <ReadyCard
              key={st}
              name={t(STYLE_LABELS[st])}
              line={t(STYLE_LINES[st])}
              tag={followsTheme(st) ? t('Follows the Theme') : st === 'paper' || st === 'aurora' ? t('Always light') : t('Always dark')}
              swatch={here ?? (followsTheme(st) ? [p.light.background, p.dark.background, p.light.primary] : [p.dark.background, p.dark.surface, p.dark.primary])}
              chosen={look.style === st}
              onPress={() => (st !== look.style ? setLook({ style: st }) : undefined)}
              colors={colors}
              styles={styles}
            />
          );
        })}
        {READY_NAMES.map((name) => {
          const r = READIES[name];
          return (
            <ReadyCard
              key={name}
              name={t(READY_LABELS[name])}
              line={t(READY_LINES[name])}
              tag={r.dark ? t('Follows the Theme') : isDarkGround(r.ground) ? t('Always dark') : t('Always light')}
              swatch={r.dark ? [r.ground, r.dark, r.accent, r.darkAccent ?? r.accent] : readySwatch(r.ground, r.accent)}
              chosen={ready === name}
              // Its letters, bubbles and wallpaper come with it and leave with it (theme/look.ts changeLook).
              onPress={() => setLook({ style: 'custom', customGround: r.ground, customAccent: r.accent })}
              colors={colors}
              styles={styles}
            />
          );
        })}
        <ReadyCard
          name={t(STYLE_LABELS.custom)}
          // While a ready-made look stands, Custom is one colour away: said here, as the card alone changes nothing then.
          line={ready ? t('Change the background or the accent below and it is yours.') : t(STYLE_LINES.custom)}
          tag={isDarkGround(look.customGround) ? t('Always dark') : t('Always light')}
          swatch={ready ? [colors.background, colors.surface] : readySwatch(look.customGround, look.customAccent)}
          chosen={custom && !ready}
          onPress={() => (look.style !== 'custom' ? setLook({ style: 'custom' }) : undefined)}
          colors={colors}
          styles={styles}
        />
      </View>
      {material ? (
        <Text variant="caption" tone="faint">
          {phoneColors
            ? t("Your phone's own colors, which Android makes from its wallpaper: a new wallpaper changes them here too.")
            : t("Material You takes the phone's own colors, on Android 12 and later. Here it shows in Classic's.")}
        </Text>
      ) : null}

      {custom ? (
        <>
          <SectionTitle title={t('Custom: background')} />
          <View style={styles.dots}>
            {CUSTOM_GROUNDS.map((hex) => {
              const selected = look.customGround.toUpperCase() === hex;
              return (
                <Pressable
                  key={hex}
                  onPress={() => setLook({ customGround: hex })}
                  accessibilityRole="radio"
                  accessibilityLabel={hex}
                  accessibilityState={{ selected }}
                  style={[styles.dot, { backgroundColor: hex, borderWidth: selected ? 3 : 1, borderColor: selected ? colors.primary : colors.border }]}
                />
              );
            })}
          </View>
          <SectionTitle title={t('Custom: accent')} />
          <View style={styles.dots}>
            {customAccentChoices().map((hex) => {
              const selected = look.customAccent.toUpperCase() === hex;
              return (
                <Pressable
                  key={hex}
                  onPress={() => setLook({ customAccent: hex })}
                  accessibilityRole="radio"
                  accessibilityLabel={hex}
                  accessibilityState={{ selected }}
                  style={[styles.dot, { backgroundColor: hex, borderWidth: selected ? 3 : 0, borderColor: colors.text }]}
                />
              );
            })}
          </View>
          <Text variant="caption" tone="faint">
            {t('The text and the surfaces are made from the background, and every color is checked to read on it.')}
          </Text>
        </>
      ) : null}

        </>
      )}

          {/* Requested by the maintainer (12-22): the ready-made looks come first; every other choice
              waits under Customize, so the screen opens short. */}
          {folds ? (
            <Button title={customizing ? t('Hide the choices') : t('Customize')} kind="secondary" onPress={() => setCustomizing(!customizing)} />
          ) : null}

      {/* The home as a List or a People map, the chats in Bubbles or as a Thread (his card 12-12); Easy-read view keeps its own. */}
      {appWide && !look.clear && more ? <ViewChoices look={look} setLook={(patch) => void setLook(patch)} /> : null}
          {held || !more ? null : (
            <>
          <SectionTitle title={t('Look')} />
          <Row wrap>
            {LOOK_NAMES.map((lk) => (
              <Chip key={lk} label={t(LOOK_LABELS[lk])} selected={look.look === lk} onPress={() => setLook({ look: lk })} />
            ))}
          </Row>
          {look.look === 'glass' && ownGround ? (
            <>
              <SectionTitle title={t('Behind the glass')} />
              <Row wrap>
                {GLASS_BEHINDS.map((b) => (
                  <Chip key={b} label={t(GLASS_BEHIND_LABELS[b])} selected={look.glassBehind === b} onPress={() => setLook({ glassBehind: b })} />
                ))}
              </Row>
              <Text variant="caption" tone="faint">
                {t("Its own background: the glass lies in panes over the style's own scene, paper or color. The glass's wallpaper: it takes the place of that, in the style's accent.")}
              </Text>
            </>
          ) : null}
          {look.look === 'glass' && !scene ? (
            <>
              <SectionTitle title={t('Kind of glass')} />
              <Row wrap>
                {GLASS_KINDS.map((k) => (
                  <Chip key={k} label={t(GLASS_KIND_LABELS[k])} selected={look.glassKind === k} onPress={() => setLook({ glassKind: k })} />
                ))}
              </Row>
              <Text variant="caption" tone="faint">
                {t('Panes: each card is a pane of glass over the wallpaper. One pane: each screen lies on one frosted pane.')}
              </Text>
        </>
      ) : null}
            </>
          )}

      {more ? (
        <>
      {/* The faces' shapes, for people and for groups apart (#182). */}
      <SectionTitle title={t('Faces of people')} />
      <Row wrap>
        {FACE_SHAPES.map((sh) => (
          <Chip key={sh} label={t(FACE_SHAPE_LABELS[sh])} selected={look.personShape === sh} onPress={() => setLook({ personShape: sh })} />
        ))}
      </Row>
      <SectionTitle title={t('Faces of groups')} />
      <Row wrap>
        {FACE_SHAPES.map((sh) => (
          <Chip key={sh} label={t(FACE_SHAPE_LABELS[sh])} selected={look.groupShape === sh} onPress={() => setLook({ groupShape: sh })} />
        ))}
      </Row>
        </>
      ) : null}

      {more ? (
        <>
      <SectionTitle title={t('Theme')} />
      <Row wrap>
        {THEMES.map((th) => (
          <Chip key={th} label={t(THEME_LABELS[th])} selected={look.theme === th} disabled={ownScheme} onPress={() => setLook({ theme: th })} />
        ))}
      </Row>
      {ownScheme ? (
        <Text variant="caption" tone="faint">
          {custom
            ? t('Custom is light or dark as its background is.')
            : scheme === 'dark'
              ? t('{style} is always dark.', { style: styleName })
              : t('{style} is always light.', { style: styleName })}
        </Text>
      ) : null}
        </>
      ) : null}

      {held || !more ? null : (
        <>
      <SectionTitle title={t('Colors')} />
      <View style={styles.tiles}>
        {PALETTE_CHOICES.map((p) => (
          <PaletteTile
            key={p}
            choice={p}
            style={paletteStyle}
            scheme={paletteScheme}
            selected={!nocturne && look.palette === p}
            onPress={() => {
              // "My color" opens the colour list right away; from Nocturne, the style changes once one is picked.
              if (p === 'custom') setPickColor(true);
              if (!nocturne) setLook({ palette: p });
              else if (p !== 'custom') setLook({ palette: p, style: look.prevStyle });
            }}
          />
        ))}
      </View>
      <IconsFollowLine />

      <SectionTitle title={t('Text on colored areas')} />
      <Row wrap>
        {FRAME_TEXTS.map((f) => (
          <Chip
            key={f}
            label={t(FRAME_TEXT_LABELS[f])}
            selected={look.frameText === f}
            disabled={nocturne}
            onPress={() => {
              setLook({ frameText: f });
              // "My color" opens the colour list right away.
              if (f === 'custom') setPickTextColor(true);
            }}
          />
        ))}
      </Row>
      {nocturne ? (
        <Text variant="caption" tone="faint">
          {t('{style} keeps its own colors here.', { style: styleName })}
        </Text>
      ) : null}

      <SectionTitle title={t('Letters')} />
      <Row wrap>
        {FONT_CHOICES.map((f) => (
          <Chip key={f} label={t(FONT_LABELS[f])} selected={look.font === f} onPress={() => setLook({ font: f })} />
        ))}
      </Row>
      <Text variant="caption" tone="faint">
        {t("«The style's own» is now: {letters}. Choosing the same letters again changes nothing.", { letters: t(ready && READIES[ready].font !== 'style' ? FONT_LABELS[READIES[ready].font] : STYLE_LETTERS[look.style]) })}
      </Text>
      <Text variant="caption" tone="faint">
        {t("Serif letters have small strokes at their ends, as in books; in monospace every letter is as wide, as on a typewriter.")}
      </Text>

      {/* How heavy names, titles and the text are, each by itself (#198). */}
      <SectionTitle title={t('Weight of names')} />
      <Row wrap>
        {STRONG_WEIGHTS.map((w) => (
          <Chip key={w} label={t(STRONG_WEIGHT_LABELS[w])} selected={look.nameWeight === w} onPress={() => setLook({ nameWeight: w })} />
        ))}
      </Row>
      <SectionTitle title={t('Weight of titles')} />
      <Row wrap>
        {STRONG_WEIGHTS.map((w) => (
          <Chip key={w} label={t(STRONG_WEIGHT_LABELS[w])} selected={look.titleWeight === w} onPress={() => setLook({ titleWeight: w })} />
        ))}
      </Row>
      <SectionTitle title={t('Weight of the text')} />
      <Row wrap>
        {BODY_WEIGHTS.map((w) => (
          <Chip key={w} label={t(BODY_WEIGHT_LABELS[w])} selected={look.bodyWeight === w} onPress={() => setLook({ bodyWeight: w })} />
        ))}
      </Row>
      <Text variant="caption" tone="faint">
        {t('Names are the strong line of each row, titles the greeting and the headings, the text the messages and the line under a name. A style with letters of its own has three weights, so two choices can look alike there.')}
      </Text>
        </>
      )}
        </>
      ) : null}

      {/* Motion (#139): the effects, and the live line under each message of ours; the space's, never a chat's own. */}
      {shows('style') && title === undefined && more ? (
        <>
          <SectionTitle title={t('Motion')} />
          <Card>
            {held ? null : (
            <LookSwitch
              title={t('Motion effects')}
              text={t('Cards that rise, sheets that slide, a wallpaper that moves. They stay still while your phone asks for reduced motion.')}
              on={look.motion}
              onPress={() => void setLook({ motion: !look.motion })}
            />
            )}
            <LookSwitch
              title={t('Where the message is, live')}
              text={t('Under each message of yours, where it is now, in words that change as it goes. Off, the ticks alone.')}
              on={look.liveWhere}
              onPress={() => void setLook({ liveWhere: !look.liveWhere })}
            />
          </Card>
        </>
      ) : null}

      {shows('wallpaper') && !held && more ? (
        <>
          {part ? null : <SectionTitle title={t('Wallpaper')} />}
          <Row wrap>
            {WALLPAPERS.map((w) => (
              <Chip
                key={w}
                label={t(WALLPAPER_LABELS[w])}
                selected={look.wallpaper === w}
                onPress={() => (w === 'photo' && !look.wallpaperPhoto ? void choosePhoto() : setLook({ wallpaper: w }))}
              />
            ))}
          </Row>
          {look.wallpaper === 'photo' ? (
            <>
              <Row wrap>
                <TextButton title={t('Change photo')} onPress={() => void choosePhoto()} />
              </Row>
              {/* How blurred the photo is, on a bar (#180, his word on APK 133). */}
              <Text variant="label">{t('Photo blur')}</Text>
              <Slider value={look.wallpaperBlur} step={WALLPAPER_BLUR_STEP} label={t('Photo blur')} words={(v) => `${v}%`} onDone={(v) => void setLook({ wallpaperBlur: v })} />
              <Text variant="caption" tone="faint">
                {t('How blurred the photo behind the screens is: blurred, the tiles and frames stand out better.')}
              </Text>
            </>
          ) : null}
          <Text variant="caption" tone="faint">
            {look.wallpaper === 'photo'
              ? t('Your photo, made smaller and drawn anew so nothing it said besides its picture is kept, then encrypted. A veil over it keeps the text readable.')
              : t("Drawn faintly in the accent, behind every screen. Style default keeps {style}'s own.", { style: styleName })}
          </Text>
          {photoError ? (
            <Text variant="caption" color={colors.danger}>
              {photoError}
            </Text>
          ) : null}
        </>
      ) : null}

      {shows('messages') && more ? (
        <>
          {part ? null : <SectionTitle title={t('Messages')} />}
          {held ? null : (
            <Row wrap>
              {BUBBLE_SHAPES.map((b) => (
                <Chip key={b} label={t(BUBBLE_LABELS[b])} selected={look.bubbles === b} onPress={() => setLook({ bubbles: b })} />
              ))}
            </Row>
          )}
          {look.clear ? null : (
            <>
              <BubbleColour title={t('Colour of your messages')} chosen={look.mineColour} choose={(mineColour) => void setLook({ mineColour })} />
              <BubbleColour title={t('Colour of their messages')} chosen={look.theirsColour} choose={(theirsColour) => void setLook({ theirsColour })} />
              <Text variant="caption" tone="faint">
                {t('Automatic follows the look. A colour you choose is made lighter or darker only as far as the words need to read on it.')}
              </Text>
            </>
          )}
          <SectionTitle title={t('Text size')} />
          <Row wrap>
            {TEXT_SIZES.map((size) => (
              <Chip key={size} label={t(TEXT_SIZE_LABELS[size])} selected={look.textSize === size} onPress={() => setLook({ textSize: size })} />
            ))}
          </Row>
          {top || held ? null : <QuickReactionChoice />}
        </>
      ) : null}

      {/* The preview, under every part that changes how the chats look. */}
      {part !== 'icons' && part !== 'widget' ? (
        <>
          <SectionTitle title={t('Preview')} />
          <Card>
            <View style={[styles.bubble, bubbles.theirs, bubbles.theirsTail]}>
              <Text style={[{ fontSize: 15 }, bubbles.theirsText]}>{t('Καλημέρα! Are we still on for tonight?')}</Text>
            </View>
            <View style={[styles.bubble, bubbles.mine, bubbles.mineTail]}>
              <Text style={[{ fontSize: 15 }, bubbles.mineText]}>{t('Yes, see you at eight.')}</Text>
            </View>
            <Row wrap>
              <Button title={t('Send')} compact onPress={() => undefined} />
              <Button title={t('Hidden chats')} kind="secondary" compact onPress={() => undefined} />
            </Row>
          </Card>
        </>
      ) : null}

      {top || (part && part !== 'style') ? null : (
        <Text variant="caption" tone="muted" style={styles.hint}>
          {t('Each space keeps its own look. The password screen shows the look of the first space.')}
        </Text>
      )}

      {/* The bar at the foot of the main screens (#199): the space's, not a chat's. */}
      {top || !more || !shows('bar') ? null : (
        <>
          <BarChoice titled={!part} />
          <SearchPlaceChoice />
        </>
      )}
      {/* The phone's launcher icons and widget: not a chat's look (Android only). */}
      {top || !more || !shows('icons') ? null : <LauncherIcons titled={!part} />}
      {top || !more || !shows('widget') ? null : <WidgetOrder titled={!part} />}
      {/* Whether a touch buzzes (lib/haptics.ts): not a chat's look either. */}
      {top || !more || Platform.OS === 'web' || !shows('touch') ? null : <TouchChoice titled={!part} />}
      {/* The computer's keys (lib/desk-keys.ts). */}
      {top || !more || !shows('keys') ? null : <KeysCard titled={!part} />}

      <Sheet visible={pickColor} onClose={() => setPickColor(false)} title={t('My color')}>
        <View style={styles.dots}>
          {customAccentChoices().map((hex) => {
            const selected = look.customAccent.toUpperCase() === hex;
            return (
              <Pressable
                key={hex}
                onPress={() => {
                  setLook(nocturne ? { palette: 'custom', customAccent: hex, style: look.prevStyle } : { palette: 'custom', customAccent: hex });
                  setPickColor(false);
                }}
                accessibilityRole="radio"
                accessibilityLabel={hex}
                accessibilityState={{ selected }}
                style={[styles.dot, { backgroundColor: hex, borderWidth: selected ? 3 : 0, borderColor: colors.text }]}
              />
            );
          })}
        </View>
      </Sheet>

      <Sheet visible={pickTextColor} onClose={() => setPickTextColor(false)} title={t('Text color on colored areas')}>
        <View style={styles.dots}>
          {frameTextChoices().map((hex) => {
            const selected = look.frameTextColor.toUpperCase() === hex;
            return (
              <Pressable
                key={hex}
                onPress={() => {
                  setLook({ frameText: 'custom', frameTextColor: hex });
                  setPickTextColor(false);
                }}
                accessibilityRole="radio"
                accessibilityLabel={hex}
                accessibilityState={{ selected }}
                style={[styles.dot, { backgroundColor: fill, borderWidth: selected ? 3 : 1, borderColor: selected ? colors.text : colors.border }]}
              >
                <Text color={hex} style={{ fontSize: 16, fontWeight: '800' }}>
                  Aa
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </Page>
  );
}


/** A colour for our bubbles or for theirs (#178): Automatic, as the look makes it, or one of the swatches. */
function BubbleColour({ title, chosen, choose }: { title: string; chosen: string; choose: (hex: string) => void }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <>
      <SectionTitle title={title} />
      <Row wrap>
        <Chip label={t('Automatic')} selected={!chosen} onPress={() => choose('')} />
      </Row>
      <View style={styles.dots}>
        {SWATCHES.map((raw) => {
          const hex = raw.toUpperCase();
          const selected = chosen.toUpperCase() === hex;
          return (
            <Pressable
              key={hex}
              onPress={() => choose(hex)}
              accessibilityRole="radio"
              accessibilityLabel={hex}
              accessibilityState={{ selected, checked: selected }} aria-checked={selected}
              style={[styles.dot, { backgroundColor: hex, borderWidth: selected ? 3 : 0, borderColor: colors.text }]}
            />
          );
        })}
      </View>
    </>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    tiles: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    bubble: {
      maxWidth: '80%',
      paddingVertical: space.sm,
      paddingHorizontal: space.md,
    },
    hint: {
      fontSize: 14,
      lineHeight: 20,
    },
    dots: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    ready: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      padding: space.md,
      borderRadius: radius.md,
    },
    readyTag: {
      marginTop: 2,
    },
    readyDots: {
      flexDirection: 'row',
      gap: 4,
    },
    readyDot: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1,
    },
    dot: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

function LookSwitch({ title, text, on, onPress }: { title: string; text: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: on }} aria-checked={on} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.xs }}>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" tone="muted">
          {text}
        </Text>
      </View>
      <Toggle on={on} />
    </Pressable>
  );
}
