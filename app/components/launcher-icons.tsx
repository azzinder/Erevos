// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mark, t } from '../lib/i18n';
import {
  calculatorOff,
  calculatorOn,
  cameraIconOn,
  LAUNCHER_COLORS,
  LAUNCHER_ICONS,
  launcherColors,
  launcherForms,
  setCalculator,
  setCameraIcon,
  setLauncherColor,
  setLauncherForm,
  launcherFollows,
  type LauncherColor,
  type LauncherIcon,
  type LauncherShownColor,
} from '../modules/erevos-icons';
import { followedColor, followsHere, setFollowing } from '../lib/launcher-follow';
import { radius, space, type Colors } from '../theme/colors';
import { iconColorOf, useStyles, useTheme } from '../theme/context';
import { nearestThemeColor } from '../lib/launcher-theme';
import { PasswordSheet } from './PasswordSheet';
import { Button, Card, Row, SectionTitle, Text, Toggle } from './ui';
import { EDITION, editionName, inEdition } from '../lib/edition';
import { cameraOpensLocked } from '../lock/camera-drop';
import { clearOwnColor, FORM_BACKGROUNDS, formShapes, L_FILL, LAUNCHER_FORMS, SHADOW, type FormIcon, type FormPaint, type LauncherForm } from '../lib/launcher-forms';

// Appearance → Launcher icons: the colour of each of Erevos's icons in the phone's apps (Erevos,
// Phone, SMS, Contacts, Camera), each drawn in every colour to pick from. Android only, and the
// phone's choice, not a space's (modules/erevos-icons). The Camera's is off at first: a button puts
// it among the phone's apps. Below them, a working calculator can stand in place of Erevos's icon
// (CalculatorChoice): its code, then =, opens Erevos. The Phone's, the SMS's, the Contacts' and the
// Camera's also come in ten forms (lib/launcher-forms.ts), each icon its own: a row of forms in the
// icon's colour, then a row of colours in its form. Each icon can also follow the theme (Colour
// from the theme, lib/launcher-follow.ts): it then shows the ready colour nearest the theme's, and
// «From the theme» stands first among its colours.

const ICON_LABELS: Record<LauncherIcon, string> = { erevos: editionName(), phone: mark('Phone'), sms: 'SMS', contacts: mark('Contacts'), camera: mark('Camera') };
const COLOR_LABELS: Record<LauncherColor, string> = {
  // Erevos+'s first colour is its own purple: it says the app's name.
  red: EDITION === 'plus' ? 'Erevos+' : mark('Red'),
  orange: mark('Orange'),
  green: mark('Green'),
  blue: mark('Blue'),
  violet: mark('Violet'),
  dark: mark('Dark'),
};

// Each icon in each colour, as the launcher draws it (modules/*/res/mipmap-*), made small.
const PICTURES: Record<LauncherIcon, Record<LauncherColor, ImageSourcePropType>> = {
  erevos: {
    red: require('../assets/icon/launcher/erevos-red.png'),
    orange: require('../assets/icon/launcher/erevos-orange.png'),
    green: require('../assets/icon/launcher/erevos-green.png'),
    blue: require('../assets/icon/launcher/erevos-blue.png'),
    violet: require('../assets/icon/launcher/erevos-violet.png'),
    dark: require('../assets/icon/launcher/erevos-dark.png'),
  },
  phone: {
    red: require('../assets/icon/launcher/phone-red.png'),
    orange: require('../assets/icon/launcher/phone-orange.png'),
    green: require('../assets/icon/launcher/phone-green.png'),
    blue: require('../assets/icon/launcher/phone-blue.png'),
    violet: require('../assets/icon/launcher/phone-violet.png'),
    dark: require('../assets/icon/launcher/phone-dark.png'),
  },
  sms: {
    red: require('../assets/icon/launcher/sms-red.png'),
    orange: require('../assets/icon/launcher/sms-orange.png'),
    green: require('../assets/icon/launcher/sms-green.png'),
    blue: require('../assets/icon/launcher/sms-blue.png'),
    violet: require('../assets/icon/launcher/sms-violet.png'),
    dark: require('../assets/icon/launcher/sms-dark.png'),
  },
  contacts: {
    red: require('../assets/icon/launcher/contacts-red.png'),
    orange: require('../assets/icon/launcher/contacts-orange.png'),
    green: require('../assets/icon/launcher/contacts-green.png'),
    blue: require('../assets/icon/launcher/contacts-blue.png'),
    violet: require('../assets/icon/launcher/contacts-violet.png'),
    dark: require('../assets/icon/launcher/contacts-dark.png'),
  },
  camera: {
    red: require('../assets/icon/launcher/camera-red.png'),
    orange: require('../assets/icon/launcher/camera-orange.png'),
    green: require('../assets/icon/launcher/camera-green.png'),
    blue: require('../assets/icon/launcher/camera-blue.png'),
    violet: require('../assets/icon/launcher/camera-violet.png'),
    dark: require('../assets/icon/launcher/camera-dark.png'),
  },
};

const FORM_LABELS: Record<LauncherForm, string> = {
  now: mark('Today'),
  a: mark('A · No black'),
  b: mark('B · Symbol in front'),
  c: mark('C · Light bubble'),
  d: mark('D · The app with the L inside'),
  e: mark('E · Thin line'),
  z: mark('F · Glass'),
  h: mark('G · Soft'),
  t: mark('H · Graphite'),
  i: mark('I · Signal'),
  k: mark('J · Clear'),
};

// A shape's gradient, in the shape's own box as Android draws it.
function Paint({ id, paint }: { id: string; paint: FormPaint }) {
  const stops = paint.stops.map(([offset, color, alpha], index) => <Stop key={index} offset={String(offset)} stopColor={color} stopOpacity={alpha ?? 1} />);
  return paint.kind === 'linear' ? (
    <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={paint.from[0]} y1={paint.from[1]} x2={paint.to[0]} y2={paint.to[1]}>
      {stops}
    </LinearGradient>
  ) : (
    <RadialGradient id={id} gradientUnits="userSpaceOnUse" cx={paint.center[0]} cy={paint.center[1]} r={paint.radius} fx={paint.center[0]} fy={paint.center[1]}>
      {stops}
    </RadialGradient>
  );
}

// An icon in a drawn form and colour, as its vector layers draw it (lib/launcher-forms-android.ts);
// today's form is the PNG it always was.
function FormPicture({ icon, form, color }: { icon: LauncherIcon; form: LauncherForm; color: LauncherShownColor }) {
  const styles = useStyles(makeStyles);
  const fixed = color in PICTURES.erevos;
  if ((form === 'now' || icon === 'erevos') && fixed) return <Image source={PICTURES[icon][color as LauncherColor]} style={styles.picture} />;
  const background = FORM_BACKGROUNDS[color];
  // Today's form in a colour of the theme: the colour itself, as its picture is the launcher's.
  if (form === 'now' || icon === 'erevos') {
    return (
      <Svg width={40} height={40} viewBox="0 0 100 100" style={styles.picture}>
        <Defs>
          <LinearGradient id="back" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={background[0]} />
            <Stop offset="0.5" stopColor={background[1]} />
            <Stop offset="1" stopColor={background[2]} />
          </LinearGradient>
        </Defs>
        <Rect width={100} height={100} rx={50} fill="url(#back)" />
      </Svg>
    );
  }
  const shapes = formShapes(icon as FormIcon, form, color);
  return (
    <Svg width={40} height={40} viewBox="0 0 100 100" style={styles.picture}>
      <Defs>
        <LinearGradient id="back" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={background[0]} />
          <Stop offset="0.5" stopColor={background[1]} />
          <Stop offset="1" stopColor={background[2]} />
        </LinearGradient>
        {shapes.map((shape, index) => (shape.paint ? <Paint key={`p${index}`} id={`p${index}`} paint={shape.paint} /> : null))}
        {shapes.map((shape, index) => (shape.stroke?.paint ? <Paint key={`s${index}`} id={`s${index}`} paint={shape.stroke.paint} /> : null))}
        {shapes.map((shape, index) =>
          shape.span ? (
            <LinearGradient key={index} id={`l${index}`} gradientUnits="userSpaceOnUse" x1={shape.span[0]} y1={shape.span[1]} x2={shape.span[0] + shape.span[2]} y2={shape.span[1] + shape.span[2]}>
              <Stop offset="0" stopColor={L_FILL[0]} />
              <Stop offset="1" stopColor={L_FILL[1]} />
            </LinearGradient>
          ) : null,
        )}
      </Defs>
      <Rect width={100} height={100} fill="url(#back)" />
      {shapes.map((shape, index) => {
        const [x, y, scale] = shape.at ?? [0, 0, 1];
        return (
          <G key={index}>
            {shape.shadow ? (
              <G transform={`translate(${x} ${y + SHADOW.down}) scale(${scale})`}>
                <Path d={shape.d} fill="#000000" fillOpacity={SHADOW.alpha} />
              </G>
            ) : null}
            <G transform={`translate(${x} ${y}) scale(${scale})${shape.turn ? ` rotate(${shape.turn.join(' ')})` : ''}`}>
              <Path
                d={shape.d}
                fill={shape.paint ? `url(#p${index})` : shape.fill === 'L' ? `url(#l${index})` : shape.fill}
                fillOpacity={shape.alpha ?? 1}
                stroke={shape.stroke?.paint ? `url(#s${index})` : shape.stroke?.color}
                strokeWidth={shape.stroke?.width}
                strokeLinecap={shape.stroke?.cap}
                strokeLinejoin={shape.stroke?.join}
                strokeOpacity={shape.stroke?.alpha ?? 1}
              />
            </G>
          </G>
        );
      })}
    </Svg>
  );
}

/** Under the palettes (Appearance): the icons that follow the theme, in the colour they will take; nothing if none follows. */
export function IconsFollowLine() {
  const { look } = useTheme();
  const styles = useStyles(makeStyles);
  const follows = launcherFollows();
  const forms = launcherForms();
  const icons = LAUNCHER_ICONS.filter((icon) => follows?.[icon]);
  // Only in the first space, the one they follow: elsewhere they would show a colour they never take.
  if (!icons.length || !followsHere()) return null;
  const color = nearestThemeColor(iconColorOf(look));
  return (
    <View style={styles.followLine}>
      <Text variant="caption" tone="muted">
        {t('The icons follow')}
      </Text>
      {icons.map((icon) => (
        <FormPicture key={icon} icon={icon} form={forms?.[icon] ?? 'now'} color={color} />
      ))}
    </View>
  );
}

/** The Launcher icons section, or nothing where the phone offers no choice; `titled` false on a screen of its own. */
export function LauncherIcons({ titled = true }: { titled?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const [chosen, setChosen] = useState(launcherColors);
  // Null in a build before the forms: then only colours, as before.
  const [forms, setForms] = useState(launcherForms);
  // Null in a build before the theme's colours: then no «From the theme».
  const [follows, setFollows] = useState(launcherFollows);
  const [cameraOn, setCameraOn] = useState(cameraIconOn);
  // Whether the camera opens before the password (lock/camera-drop.ts), as its words then say.
  const [cameraFirst, setCameraFirst] = useState(false);
  useEffect(() => {
    let live = true;
    cameraOpensLocked().then(
      (on) => live && setCameraFirst(on),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  if (!chosen) return null;
  // An icon this app has; the Camera's only where the Collection is part of the edition, never in Erevos Lite.
  const shown = (icon: LauncherIcon) => chosen[icon] !== undefined && (icon !== 'camera' || inEdition('collection'));

  function toggleCamera() {
    if (cameraOn === null) return;
    if (setCameraIcon(!cameraOn)) setCameraOn(cameraIconOn());
  }

  function choose(icon: LauncherIcon, color: LauncherColor) {
    // A fixed colour chosen: the icon no longer follows the theme.
    if (follows?.[icon]) setFollowing(icon, false);
    if (chosen?.[icon] !== color) setLauncherColor(icon, color);
    setChosen(launcherColors());
    setFollows(launcherFollows());
  }

  function follow(icon: LauncherIcon) {
    if (follows?.[icon]) return;
    setFollowing(icon, true);
    setChosen(launcherColors());
    setFollows(launcherFollows());
  }

  // Colour from the theme, for every icon at once: on, they all follow; off, they keep the colour they show.
  const shownIcons = LAUNCHER_ICONS.filter(shown);
  const allFollow = !!follows && shownIcons.every((icon) => follows[icon]);
  function followAll() {
    for (const icon of shownIcons) setFollowing(icon, !allFollow);
    setChosen(launcherColors());
    setFollows(launcherFollows());
  }
  const themed = followedColor();

  function chooseForm(icon: LauncherIcon, form: LauncherForm) {
    if (forms?.[icon] === form) return;
    if (!setLauncherForm(icon, form)) return;
    // J comes in the colour each icon was drawn in, unless the icon follows the theme.
    if (form === 'k' && icon !== 'erevos' && !follows?.[icon]) {
      const own = clearOwnColor(icon as FormIcon);
      if (chosen?.[icon] !== own) setLauncherColor(icon, own);
      setChosen(launcherColors());
    }
    setForms(launcherForms());
  }

  return (
    <>
      {titled ? <SectionTitle title={t('Launcher icons')} /> : null}
      <Text variant="caption" tone="muted" style={styles.hint}>
        {forms
          ? t("The form and the color of each icon among the phone's apps. It is the phone's, not each space's, as the icons show before Erevos is unlocked.")
          : t("The color of each icon among the phone's apps. It is the phone's, not each space's, as the icons show before Erevos is unlocked.")}
      </Text>
      {follows && themed ? (
        <Card>
          <Pressable onPress={followAll} accessibilityRole="switch" accessibilityState={{ checked: allFollow }} aria-checked={allFollow} style={styles.switchRow}>
            <Text variant="bodyStrong" style={styles.grow}>
              {t('Colour from the theme')}
            </Text>
            <Toggle on={allFollow} />
          </Pressable>
          <Text variant="caption" tone="muted" style={styles.hint}>
            {t("The icons take the colour nearest the theme's, as the start screen does, and change with it: with the palette, the style, My color, and with Material You the phone's wallpaper. Android shows only colours the app was made with, so it is the nearest of 37. An icon given a colour of its own keeps it.")}
          </Text>
        </Card>
      ) : null}
      {LAUNCHER_ICONS.filter(shown).map((icon) => {
        const color = chosen[icon] ?? 'red';
        const form = forms?.[icon];
        const following = !!follows?.[icon] && !!themed;
        return (
        <Card key={icon}>
          <Text variant="bodyStrong">{t(ICON_LABELS[icon])}</Text>
          {form ? (
            <>
              <Text variant="caption" tone="muted" style={styles.label}>
                {`${t('Form')}: ${t(FORM_LABELS[form])}`}
              </Text>
              <View style={styles.row}>
                {LAUNCHER_FORMS.map((each) => {
                  const selected = form === each;
                  return (
                    <Pressable
                      key={each}
                      onPress={() => chooseForm(icon, each)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${t(ICON_LABELS[icon])}: ${t(FORM_LABELS[each])}`}
                      style={[styles.choice, { borderColor: selected ? colors.text : 'transparent' }]}
                    >
                      <FormPicture icon={icon} form={each} color={color} />
                    </Pressable>
                  );
                })}
              </View>
              <Text variant="caption" tone="muted" style={styles.label}>
                {`${t('Colour')}: ${following || !(color in COLOR_LABELS) ? t('From the theme') : t(COLOR_LABELS[color as LauncherColor])}`}
              </Text>
            </>
          ) : null}
          <View style={styles.row}>
            {follows && themed ? (
              <Pressable
                onPress={() => follow(icon)}
                accessibilityRole="radio"
                accessibilityState={{ selected: following }}
                accessibilityLabel={`${t(ICON_LABELS[icon])}: ${t('From the theme')}`}
                style={[styles.choice, { borderColor: following ? colors.text : 'transparent' }]}
              >
                <FormPicture icon={icon} form={form ?? 'now'} color={themed} />
              </Pressable>
            ) : null}
            {LAUNCHER_COLORS.map((each) => {
              const selected = !following && chosen[icon] === each;
              return (
                <Pressable
                  key={each}
                  onPress={() => choose(icon, each)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${t(ICON_LABELS[icon])}: ${t(COLOR_LABELS[each])}`}
                  style={[styles.choice, { borderColor: selected ? colors.text : 'transparent' }]}
                >
                  <FormPicture icon={icon} form={form ?? 'now'} color={each} />
                </Pressable>
              );
            })}
          </View>
          {icon === 'camera' && cameraOn !== null ? (
            <>
              <Text variant="caption" tone="muted" style={styles.hint}>
                {cameraFirst
                  ? t("Erevos's camera at a tap, even while Erevos and the Collection are locked: what it takes shows only after the password, in the Collection (Open the camera without the password, in its settings). Holding Erevos's icon down also offers Camera. Neither shows while the Collection is off or the calculator stands in place of Erevos.")
                  : t("Erevos's camera at a tap, behind Erevos's password and the Collection's, as from the Collection. Holding Erevos's icon down also offers Camera. Neither shows while the Collection is off or the calculator stands in place of Erevos.")}
              </Text>
              <Row wrap>
                <Button
                  title={cameraOn ? t("Take the Camera off the phone's apps") : t("Put the Camera among the phone's apps")}
                  kind={cameraOn ? 'secondary' : 'primary'}
                  compact
                  onPress={toggleCamera}
                />
              </Row>
            </>
          ) : null}
        </Card>
        );
      })}
      <Text variant="caption" tone="muted" style={styles.hint}>
        {t('After a change some launchers take the icon off the home screen: add it again from the list of apps. The change shows within a few seconds.')}
      </Text>
      <CalculatorChoice />
    </>
  );
}

/** The fewest and most digits of the calculator's code. */
const CODE = /^\d{4,12}$/;

// A calculator that works, among the phone's apps in place of Erevos's icon, on or off; its code
// opens Erevos. Nothing where this build cannot.
function CalculatorChoice() {
  const styles = useStyles(makeStyles);
  const [on, setOn] = useState(calculatorOn);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (on === null) return null;

  async function save(code: string) {
    if (!CODE.test(code)) throw new Error(t('Use digits only, 4 to 12 of them.'));
    if (!setCalculator(code)) throw new Error(t('The calculator could not be set. Try again.'));
    const was = on;
    setOn(calculatorOn());
    setAsking(false);
    setNote(was ? t('New code saved.') : t("Done. Within a few seconds Erevos's icon leaves the phone's apps, and the calculator takes its place: open Erevos from it from now on."));
  }

  function off() {
    if (!calculatorOff()) return;
    setOn(calculatorOn());
    setNote(t("Erevos's icon is back among the phone's apps."));
  }

  return (
    <Card>
      <Text variant="bodyStrong">{t('Calculator in place of Erevos')}</Text>
      <Text variant="caption" tone="muted" style={styles.hint}>
        {t("A calculator that works shows among the phone's apps instead of Erevos's icon. Type your code in it, then =, and Erevos opens, asking for its password as always. Only the icon is hidden: Android's list of apps, the notices and the recent apps still say Erevos.")}
      </Text>
      {on ? <Text>{t('On: the calculator stands in place of Erevos.')}</Text> : null}
      <Row wrap>
        {on ? (
          <>
            <Button title={t('Change the code')} compact onPress={() => setAsking(true)} />
            <Button title={t("Show Erevos's icon again")} kind="secondary" compact onPress={off} />
          </>
        ) : (
          <Button title={t('Put the calculator in its place')} compact onPress={() => setAsking(true)} />
        )}
      </Row>
      {note ? (
        <Text variant="caption" tone="muted" style={styles.hint}>
          {note}
        </Text>
      ) : null}
      <PasswordSheet
        visible={asking}
        title={t('Calculator code')}
        repeat
        hint={t('Digits only, 4 to 12 of them. Type them in the calculator, then =.')}
        submitLabel={t('Save')}
        onClose={() => setAsking(false)}
        onSubmit={save}
      />
    </Card>
  );
}

const makeStyles = (_colors: Colors) =>
  StyleSheet.create({
    hint: {
      fontSize: 14,
      lineHeight: 20,
    },
    label: {
      marginTop: space.sm,
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
      marginTop: space.sm,
    },
    followLine: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: space.sm,
      marginTop: space.sm,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
    },
    grow: {
      flex: 1,
    },
    choice: {
      padding: 3,
      borderWidth: 2,
      borderRadius: radius.sm,
    },
    picture: {
      width: 40,
      height: 40,
      borderRadius: 2,
    },
  });
