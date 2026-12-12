// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { editionName, inEdition } from '../lib/edition';
import { mark, t } from '../lib/i18n';
import { moduleOn } from '../lib/modules';
import {
  COLOURS, FIRST_LOOK, GROUNDED, LAYOUTS, MONO, PALETTES, SHAPES, appGround, buttonColours, pale,
  type WidgetLook,
} from '../lib/widget-look';
import { WIDGET_BUTTONS, setWidgetLook, setWidgetOrder, widgetLook, widgetOrder, type WidgetButton } from '../modules/erevos-widget';
import { radius, space, type Colors } from '../theme/colors';
import { useStyles, useTheme } from '../theme/context';
import { Card, Chip, Row, SectionTitle, Text, TextButton } from './ui';

// Appearance → Widget: the home-screen widget's buttons, in the order they stand from left to right,
// moved up or down one place at a time; and its look (#153): the icon set (a shape and a palette),
// its colour and its layout, chosen freely together, with the widget drawn as it will look. Android
// only, and the phone's, like the launcher icons (modules/erevos-widget).

const LABELS: Record<WidgetButton, string> = {
  phone: mark('Phone'),
  sms: 'SMS',
  messages: mark('Messages'),
  contacts: mark('Contacts'),
  camera: mark('Camera'),
};

// The widget's own glyphs (modules/erevos-widget/res/drawable), on a 24 × 24 grid.
const GLYPHS: Record<WidgetButton, string> = {
  phone: 'M6.62,10.79c1.44,2.83 3.76,5.14 6.59,6.59l2.2,-2.2c0.27,-0.27 0.67,-0.36 1.02,-0.24 1.12,0.37 2.33,0.57 3.57,0.57 0.55,0 1,0.45 1,1V20c0,0.55 -0.45,1 -1,1 -9.39,0 -17,-7.61 -17,-17 0,-0.55 0.45,-1 1,-1h3.5c0.55,0 1,0.45 1,1 0,1.25 0.2,2.45 0.57,3.57 0.11,0.35 0.03,0.74 -0.25,1.02l-2.2,2.2z',
  sms: 'M20,2H4c-1.1,0 -1.99,0.9 -1.99,2L2,22l4,-4h14c1.1,0 2,-0.9 2,-2V4c0,-1.1 -0.9,-2 -2,-2zM9,11H7V9h2v2zM13,11h-2V9h2v2zM17,11h-2V9h2v2z',
  messages: 'M21,6h-2v9H6v2c0,0.55 0.45,1 1,1h11l4,4V7c0,-0.55 -0.45,-1 -1,-1zM17,12V3c0,-0.55 -0.45,-1 -1,-1H3c-0.55,0 -1,0.45 -1,1v14l4,-4h10c0.55,0 1,-0.45 1,-1z',
  contacts: 'M12,12c2.21,0 4,-1.79 4,-4s-1.79,-4 -4,-4 -4,1.79 -4,4 1.79,4 4,4zM12,14c-2.67,0 -8,1.34 -8,4v2h16v-2c0,-2.66 -5.33,-4 -8,-4z',
  camera: 'M12,12m-3.2,0a3.2,3.2 0,1 1,6.4 0a3.2,3.2 0,1 1,-6.4 0zM9,2L7.17,4H4c-1.1,0 -2,0.9 -2,2v12c0,1.1 0.9,2 2,2h16c1.1,0 2,-0.9 2,-2V6c0,-1.1 -0.9,-2 -2,-2h-3.17L15,2H9zM12,17c-2.76,0 -5,-2.24 -5,-5s2.24,-5 5,-5 5,2.24 5,5 -2.24,5 -5,5z',
};

/** `#AARRGGBB` (as Android writes it) or `#RRGGBB` as the screen's own colour. */
function css(hex: string): string {
  const h = hex.replace('#', '');
  if (h.length !== 8) return hex;
  const [a, r, g, b] = [0, 2, 4, 6].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
}

/** The Widget section, or nothing where the phone has no widget; `titled` false on a screen of its own. */
export function WidgetOrder({ titled = true }: { titled?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const [order, setOrder] = useState(widgetOrder);
  const [look, setLook] = useState<WidgetLook>(() => widgetLook() ?? FIRST_LOOK);
  if (!order) return null;

  function save(next: WidgetButton[]) {
    if (setWidgetOrder(next)) setOrder(next);
  }

  function change(patch: Partial<WidgetLook>) {
    const next = { ...look, ...patch };
    if (setWidgetLook(next)) setLook(next);
  }

  // The buttons this app has (Erevos Lite has no Phone, SMS or Camera, lib/edition.ts), and the
  // Camera only while the Collection is on: the widget shows only them.
  const shown = order.filter((button) => {
    if (button === 'phone' || button === 'sms') return inEdition(button);
    if (button === 'camera') return inEdition('collection') && moduleOn('collection');
    return true;
  });

  function move(place: number, by: -1 | 1) {
    const other = place + by;
    if (!order || other < 0 || other >= shown.length) return;
    const a = order.indexOf(shown[place]);
    const b = order.indexOf(shown[other]);
    const next = [...order];
    [next[a], next[b]] = [next[b], next[a]];
    save(next);
  }

  const first = order.every((button, place) => button === WIDGET_BUTTONS[place]);
  const firstLook = (Object.keys(FIRST_LOOK) as (keyof WidgetLook)[]).every((key) => look[key] === FIRST_LOOK[key]);

  return (
    <>
      {titled ? <SectionTitle title={t('Widget')} /> : null}
      <Text variant="caption" tone="muted" style={styles.hint}>
        {t('This is how it will look:')}
      </Text>
      <WidgetPreview look={look} shown={shown} />

      <Text variant="label" style={styles.heading}>
        {t('Icon set')}
      </Text>
      <Row wrap>
        {SHAPES.map((shape) => (
          <Chip key={shape.id} label={t(shape.name)} selected={look.shape === shape.id} onPress={() => change({ shape: shape.id })} />
        ))}
      </Row>
      <Text variant="label" style={styles.heading}>
        {t('Icon colours')}
      </Text>
      <Row wrap>
        <Swatch label={t(MONO.name)} stops={[]} selected={look.palette === MONO.id} onPress={() => change({ palette: MONO.id })} />
        {PALETTES.map((palette) => (
          <Swatch
            key={palette.id}
            label={t(palette.name)}
            stops={palette.colours.map(([top]) => top)}
            selected={look.palette === palette.id}
            onPress={() => change({ palette: palette.id })}
          />
        ))}
      </Row>
      <Text variant="label" style={styles.heading}>
        {t('Colour')}
      </Text>
      <Row wrap>
        {COLOURS.map((colour) => (
          <Swatch
            key={colour.id}
            label={t(colour.name)}
            stops={colour.id === 'app' ? [colors.primary] : colour.ground ? colour.ground.map(css) : []}
            selected={look.colour === colour.id}
            onPress={() => change({ colour: colour.id })}
          />
        ))}
      </Row>
      <Text variant="label" style={styles.heading}>
        {t('Layout')}
      </Text>
      <Row wrap>
        {LAYOUTS.map((layout) => (
          <Chip key={layout.id} label={t(layout.name)} selected={look.layout === layout.id} onPress={() => change({ layout: layout.id })} />
        ))}
      </Row>
      {look.layout === 'big' || look.layout === 'grid' ? (
        <Text variant="caption" tone="muted" style={styles.hint}>
          {t('Make the widget two rows tall on the home screen for this layout.')}
        </Text>
      ) : null}
      {firstLook ? null : <TextButton title={t('First look')} onPress={() => change(FIRST_LOOK)} />}

      <Text variant="label" style={styles.heading}>
        {t('Order of the buttons')}
      </Text>
      <Text variant="caption" tone="muted" style={styles.hint}>
        {t("The order of the buttons on the home screen's widget, from left to right. Tap ↑ or ↓ to move a button.")}
      </Text>
      <Card>
        {shown.map((button, place) => (
          <View key={button} style={[styles.row, place > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <Text tone="muted" style={styles.place}>
              {place + 1}
            </Text>
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path d={GLYPHS[button]} fill={colors.text} />
            </Svg>
            <Text style={styles.name}>{t(LABELS[button])}</Text>
            <Arrow up label={t('Move up')} disabled={place === 0} onPress={() => move(place, -1)} />
            <Arrow up={false} label={t('Move down')} disabled={place === shown.length - 1} onPress={() => move(place, 1)} />
          </View>
        ))}
      </Card>
      {first ? null : <TextButton title={t('First order')} onPress={() => save(WIDGET_BUTTONS)} />}
    </>
  );
}

/** A choice with its colours as a small strip before its name. */
function Swatch({ label, stops, selected, onPress }: { label: string; stops: string[]; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.swatch,
        { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.surfacePressed : pressed ? colors.surfaceAlt : colors.surface },
      ]}
    >
      {stops.length ? (
        <View style={styles.dots}>
          {stops.map((stop, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: stop, marginLeft: i ? -5 : 0 }]} />
          ))}
        </View>
      ) : null}
      <Text variant="label" style={styles.swatchText}>
        {label}
      </Text>
    </Pressable>
  );
}

/** The widget as it will be drawn (WidgetLook.kt), on a stand-in for the home screen. */
function WidgetPreview({ look, shown }: { look: WidgetLook; shown: WidgetButton[] }) {
  const { colors, scheme } = useTheme();
  const styles = useStyles(makeStyles);
  const accent = /^#[0-9a-fA-F]{6}$/.test(colors.primary) ? colors.primary : '#8B7CF6';
  const own = COLOURS.find((c) => c.id === look.colour) ?? COLOURS[0];
  const app = look.colour === 'app' ? appGround(scheme === 'dark', accent) : null;
  const ground = look.layout === 'float' ? null : (app?.ground ?? own.ground);
  const ink = app?.ink ?? own.ink;
  const icon = app?.icon ?? own.icon;
  const labels = look.layout === 'bar' || look.layout === 'big' || look.layout === 'grid' || look.layout === 'float';
  const corner = look.layout === 'dock' ? 999 : look.layout === 'big' ? 28 : 24;
  const counts: Partial<Record<WidgetButton, number>> = { phone: 2, messages: 5 };

  const buttons = shown.map((button) => (
    <View key={button} style={look.layout === 'grid' ? styles.gridButton : styles.button}>
      <View>
        <WidgetIcon look={look} place={WIDGET_BUTTONS.indexOf(button)} glyph={GLYPHS[button]} icon={icon} />
        {counts[button] ? (
          <View style={styles.count}>
            <Text style={styles.countText}>{counts[button]}</Text>
          </View>
        ) : null}
      </View>
      {labels ? (
        <Text numberOfLines={1} style={[styles.widgetLabel, { color: ink }]}>
          {t(LABELS[button])}
        </Text>
      ) : null}
    </View>
  ));

  return (
    <View style={styles.home}>
      <View style={[styles.widget, look.layout === 'grid' && styles.gridWidget, { borderRadius: corner }]}>
        {ground ? (
          <View style={[StyleSheet.absoluteFill, { borderRadius: corner, overflow: 'hidden' }]}>
            <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
              <Defs>
                <LinearGradient id="ground" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={css(ground[0])} />
                  <Stop offset="1" stopColor={css(ground[1])} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100" height="100" fill="url(#ground)" />
            </Svg>
          </View>
        ) : null}
        {look.layout === 'big' ? (
          <View style={styles.head}>
            <Text style={[styles.headTitle, { color: ink }]}>{editionName()}</Text>
            <Text numberOfLines={1} style={[styles.headLine, { color: ink }]}>
              {t('{n} new messages · {m} missed', { n: 5, m: 2 })}
            </Text>
          </View>
        ) : null}
        <View style={look.layout === 'grid' ? styles.gridRows : styles.rowOf}>{buttons}</View>
      </View>
    </View>
  );
}

/** One button's icon, drawn as WidgetLook.kt draws it. */
function WidgetIcon({ look, place, glyph, icon }: { look: WidgetLook; place: number; glyph: string; icon: string }) {
  const [a, z] = buttonColours(look.palette, place, icon).map(css);
  const mono = look.palette === MONO.id;
  const veil = mono && pale(icon);
  const id = `b${place}`;
  const onGround = veil || look.palette === 'erevos' ? '#FFFFFF' : pale(buttonColours(look.palette, place, icon)[0]) ? '#2A2533' : '#FFFFFF';
  // The glyph (24 units) at `side` points, in the middle of the 44-point icon.
  const glyphAt = (side: number, fill: string, stroke?: boolean) => (
    <G transform={`translate(${22 - side / 2} ${22 - side / 2}) scale(${side / 24})`}>
      <Path d={glyph} fill={stroke ? 'none' : fill} stroke={stroke ? fill : undefined} strokeWidth={stroke ? 1.4 : undefined} strokeLinejoin="round" />
    </G>
  );
  const groundFill = veil ? 'rgba(255, 255, 255, 0.22)' : `url(#${id})`;
  let body: ReactNode;
  switch (look.shape) {
    case 'line':
      body = glyphAt(30, a, true);
      break;
    case 'duo':
      body = (
        <>
          <Circle cx={22} cy={22} r={18} fill={a} opacity={0.22} />
          {glyphAt(24, a)}
        </>
      );
      break;
    case 'ring':
      body = (
        <>
          <Circle cx={22} cy={22} r={19.5} fill="rgba(255, 255, 255, 0.06)" stroke={a} strokeWidth={2.5} />
          {glyphAt(20, a)}
        </>
      );
      break;
    case 'neon':
      body = (
        <>
          <Rect x={3} y={3} width={38} height={38} rx={12} fill="none" stroke={a} strokeWidth={5} opacity={0.35} />
          <Rect x={3} y={3} width={38} height={38} rx={12} fill="none" stroke={a} strokeWidth={2} />
          {glyphAt(22, a)}
        </>
      );
      break;
    default:
      if (GROUNDED.includes(look.shape)) {
        const half = look.shape === 'squircle' || look.shape === 'blob' ? 22 : 21;
        const box = { x: 22 - half, y: 22 - half, width: half * 2, height: half * 2 };
        const shapeOf =
          look.shape === 'circle' ? (
            <Circle cx={22} cy={22} r={half} fill={groundFill} />
          ) : look.shape === 'blob' ? (
            <Path d="M0,22 C0,6 10,0 24,0 C38,0 44,10 44,24 C44,38 34,44 20,44 C6,44 0,36 0,22 Z" fill={groundFill} />
          ) : (
            <Rect {...box} rx={look.shape === 'tile' ? 12 : look.shape === 'glass' ? 14 : look.shape === 'erevos' ? half * 0.64 : half * 0.8} fill={groundFill} opacity={look.shape === 'glass' ? 0.7 : 1} />
          );
        body = (
          <>
            {shapeOf}
            {look.shape === 'glass' ? <Rect {...box} rx={14} fill="none" stroke="rgba(255, 255, 255, 0.45)" strokeWidth={1} /> : null}
            {look.shape === 'erevos' ? <Rect x={box.x + 0.5} y={box.y + 0.5} width={box.width - 1} height={box.height - 1} rx={half * 0.64} fill="none" stroke="rgba(255, 255, 255, 0.22)" strokeWidth={1} /> : null}
            {glyphAt(22, look.shape === 'glass' ? '#FFFFFF' : onGround)}
          </>
        );
      } else {
        body = glyphAt(28, mono ? css(icon) : a);
      }
  }
  return (
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Defs>
        <LinearGradient id={id} x1="0.33" y1="0" x2="0.67" y2="1">
          <Stop offset="0" stopColor={a} />
          <Stop offset="1" stopColor={z} />
        </LinearGradient>
      </Defs>
      {body}
    </Svg>
  );
}

function Arrow({ up, label, disabled, onPress }: { up: boolean; label: string; disabled: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.arrow, { backgroundColor: pressed ? colors.surfacePressed : colors.background, opacity: disabled ? 0.35 : 1 }]}
    >
      <Text style={styles.arrowText}>{up ? '↑' : '↓'}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    hint: {
      fontSize: 14,
      lineHeight: 20,
    },
    heading: {
      marginTop: space.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      minHeight: 52,
    },
    place: {
      width: 18,
      textAlign: 'center',
    },
    name: {
      flex: 1,
      fontSize: 16,
    },
    arrow: {
      width: 44,
      height: 40,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    arrowText: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
    },
    swatch: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 38,
      paddingHorizontal: 12,
      borderRadius: radius.chip,
      borderWidth: 1,
    },
    dots: {
      flexDirection: 'row',
    },
    dot: {
      width: 14,
      height: 14,
      borderRadius: 7,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.5)',
    },
    swatchText: {
      fontSize: 14,
    },
    // A stand-in for the home screen: a wallpaper's colours, as on the mock-up.
    home: {
      padding: space.lg,
      borderRadius: radius.lg,
      backgroundColor: '#2A3B57',
      alignItems: 'center',
    },
    widget: {
      alignSelf: 'stretch',
      padding: 6,
    },
    gridWidget: {
      alignSelf: 'center',
      width: 260,
    },
    rowOf: {
      flexDirection: 'row',
    },
    gridRows: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    button: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 4,
      gap: 2,
    },
    gridButton: {
      width: '33.3%',
      alignItems: 'center',
      paddingVertical: 4,
      gap: 2,
    },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 10,
      paddingTop: 4,
      gap: 8,
    },
    headTitle: {
      fontSize: 17,
      fontWeight: '700',
    },
    headLine: {
      flexShrink: 1,
      fontSize: 12,
      opacity: 0.8,
    },
    count: {
      position: 'absolute',
      top: -3,
      right: -6,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 5,
      borderRadius: 9,
      backgroundColor: '#E5484D',
      alignItems: 'center',
      justifyContent: 'center',
    },
    countText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },
    widgetLabel: {
      fontSize: 12,
    },
  });
