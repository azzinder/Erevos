// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What Android needs for each drawn form of the Phone's, the SMS's, the Camera's and the Contacts'
// icons (lib/launcher-forms.ts), in each colour: the foreground as a vector drawable, the icon in
// the launcher's own shape (Android 8 and later: that foreground over the colour's background
// layer, which today's form already has), the same as two layers for Android 7, and an alias of
// the icon's activity in the module's manifest, off until the owner chooses it. Vectors, not
// pictures for each screen density, so the forms add little to the app. Written into the modules
// by scripts/launcher-forms.ts; checks/launcher-forms.check.ts says they are as written here.

import { THEME_COLORS, type ThemeColor } from './launcher-theme';
import { colorsOf, DRAWN_FORMS, FORM_BACKGROUNDS, FORM_COLORS, FORM_ICONS, formShapes, formSuffix, L_FILL, SHADOW, type FormColor, type FormIcon, type FormPaint, type FormShape, type FormStroke, type LauncherForm } from './launcher-forms';

/** Each icon's module, the start of its aliases' names, the activity they open, their label and the start of their pictures' names. */
export const FORM_MODULES: Record<FormIcon, { dir: string; alias: string; target: string; label: string; res: string }> = {
  phone: { dir: 'modules/erevos-phone', alias: 'expo.modules.erevosphone.PhoneLauncher', target: 'expo.modules.erevosphone.PhoneOpenActivity', label: '@string/erevos_phone_launcher', res: 'erevos_phone_launcher' },
  sms: { dir: 'modules/erevos-sms', alias: 'expo.modules.erevossms.SmsLauncher', target: 'expo.modules.erevossms.SmsOpenActivity', label: '@string/erevos_sms_launcher', res: 'erevos_sms_launcher' },
  contacts: { dir: 'modules/erevos-contacts', alias: 'expo.modules.erevoscontacts.ContactsLauncher', target: 'expo.modules.erevoscontacts.ContactsOpenActivity', label: '@string/erevos_contacts_launcher', res: 'erevos_contacts_launcher' },
  camera: { dir: 'modules/erevos-collection', alias: 'expo.modules.erevoscollection.CameraLauncher', target: 'expo.modules.erevoscollection.CameraOpenActivity', label: '@string/erevos_camera_launcher', res: 'erevos_camera_launcher' },
};

const NOTICE = `<!--
SPDX-FileCopyrightText: 2026 azzinder
SPDX-License-Identifier: AGPL-3.0-or-later
Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
-->`;

const WRITTEN = 'Written by scripts/launcher-forms.ts from lib/launcher-forms.ts: change them there.';

const capital = (word: string) => word[0].toUpperCase() + word.slice(1);
const num = (value: number) => String(Math.round(value * 1000) / 1000);
const hex = (color: string) => color.toLowerCase();

/** The name of an icon's picture (mipmap) in a colour and form. */
export function formPicture(icon: FormIcon, color: FormColor, form: LauncherForm): string {
  return `${FORM_MODULES[icon].res}_${color}${form === 'now' ? '' : `_${form}`}`;
}

/** The alias's name of an icon in a colour and form (today's keep their names: the first colour's ends in Activity). */
export function formAlias(icon: FormIcon, color: FormColor, form: LauncherForm, first: FormColor): string {
  const base = FORM_MODULES[icon].alias;
  if (form === 'now') return color === first ? `${base}Activity` : base + capital(color);
  return base + capital(color) + formSuffix(form);
}

// A colour with how opaque it is, as Android's #AARRGGBB.
const withAlpha = (color: string, alpha = 1) =>
  alpha === 1 ? hex(color) : `#${Math.round(alpha * 255).toString(16).padStart(2, '0')}${hex(color).slice(1)}`;

// A gradient as a path's fill or, with `attr` android:strokeColor, its line.
function vectorGradient(paint: FormPaint, attr = 'android:fillColor'): string {
  const where =
    paint.kind === 'linear'
      ? `android:type="linear" android:startX="${num(paint.from[0])}" android:startY="${num(paint.from[1])}" android:endX="${num(paint.to[0])}" android:endY="${num(paint.to[1])}"`
      : `android:type="radial" android:centerX="${num(paint.center[0])}" android:centerY="${num(paint.center[1])}" android:gradientRadius="${num(paint.radius)}"`;
  const stops = paint.stops.map(([offset, color, alpha]) => `<item android:offset="${num(offset)}" android:color="${withAlpha(color, alpha)}" />`).join('\n          ');
  return `
      <aapt:attr name="${attr}">
        <gradient ${where}>
          ${stops}
        </gradient>
      </aapt:attr>`;
}
const vectorPaint = (paint: FormPaint) => `>${vectorGradient(paint)}
    </path>`;

const vectorStroke = (stroke: FormStroke) =>
  `${stroke.paint ? '' : ` android:strokeColor="${hex(stroke.color)}"`} android:strokeWidth="${num(stroke.width)}" android:strokeLineCap="${stroke.cap}"${stroke.join ? ` android:strokeLineJoin="${stroke.join}"` : ''}${stroke.alpha === undefined ? '' : ` android:strokeAlpha="${num(stroke.alpha)}"`}`;

// One shape as vector paths: its shadow first, then itself, in its symbol's box where it has one.
function vectorShape(shape: FormShape): string {
  if (shape.paint || shape.stroke || shape.turn || shape.fill === 'none') return drawnShape(shape);
  const span = shape.span ?? [0, 0, 100];
  const fill =
    shape.fill === 'L'
      ? `>
      <aapt:attr name="android:fillColor">
        <gradient android:type="linear" android:startX="${num(span[0])}" android:startY="${num(span[1])}" android:endX="${num(span[0] + span[2])}" android:endY="${num(span[1] + span[2])}" android:startColor="${L_FILL[0]}" android:endColor="${L_FILL[1]}" />
      </aapt:attr>
    </path>`
      : ` android:fillColor="${hex(shape.fill)}"${shape.alpha === undefined ? '' : ` android:fillAlpha="${num(shape.alpha)}"`} />`;
  const [x, y, scale] = shape.at ?? [0, 0, 1];
  const group = (dy: number, body: string) =>
    x === 0 && y === 0 && scale === 1 && dy === 0
      ? body
      : `<group android:translateX="${num(x)}" android:translateY="${num(y + dy)}" android:scaleX="${num(scale)}" android:scaleY="${num(scale)}">
      ${body}
    </group>`;
  const shadow = shape.shadow ? `${group(SHADOW.down, `<path android:pathData="${shape.d}" android:fillColor="#000000" android:fillAlpha="${num(SHADOW.alpha)}" />`)}\n    ` : '';
  return shadow + group(0, `<path android:pathData="${shape.d}"${fill}`);
}

// A shape of the forms that paint their own ground: a gradient or a colour, a line, turned.
function drawnShape(shape: FormShape): string {
  const line = shape.stroke ? vectorStroke(shape.stroke) : '';
  const alpha = shape.alpha === undefined ? '' : ` android:fillAlpha="${num(shape.alpha)}"`;
  const body = shape.stroke?.paint
    ? `<path android:pathData="${shape.d}"${line}${shape.paint ? '' : shape.fill === 'none' ? '' : ` android:fillColor="${hex(shape.fill)}"${alpha}`}>${shape.paint ? vectorGradient(shape.paint) : ''}${vectorGradient(shape.stroke.paint, 'android:strokeColor')}
    </path>`
    : shape.paint
    ? `<path android:pathData="${shape.d}"${line}${vectorPaint(shape.paint)}`
    : `<path android:pathData="${shape.d}"${shape.fill === 'none' ? '' : ` android:fillColor="${hex(shape.fill)}"${alpha}`}${line} />`;
  const turned = shape.turn
    ? `<group android:rotation="${num(shape.turn[0])}" android:pivotX="${num(shape.turn[1])}" android:pivotY="${num(shape.turn[2])}">
      ${body}
    </group>`
    : body;
  const [x, y, scale] = shape.at ?? [0, 0, 1];
  return x === 0 && y === 0 && scale === 1
    ? turned
    : `<group android:translateX="${num(x)}" android:translateY="${num(y)}" android:scaleX="${num(scale)}" android:scaleY="${num(scale)}">
      ${turned}
    </group>`;
}

/** The foreground of an icon in a drawn form and colour: 108 across, the visible circle the middle 72. */
export function formForeground(icon: FormIcon, form: Exclude<LauncherForm, 'now'>, color: FormColor): string {
  return `<?xml version="1.0" encoding="utf-8"?>

${NOTICE}

<!-- ${WRITTEN} -->
<vector xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt"
  android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
  <group android:translateX="18" android:translateY="18" android:scaleX="0.72" android:scaleY="0.72">
    ${formShapes(icon, form, color).map(vectorShape).join('\n    ')}
  </group>
</vector>
`;
}

function adaptive(icon: FormIcon, form: Exclude<LauncherForm, 'now'>, color: FormColor): string {
  return `<?xml version="1.0" encoding="utf-8"?>

${NOTICE}

<!-- Android 8 and later: the icon in the launcher's own shape. ${WRITTEN} -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@drawable/${FORM_MODULES[icon].res}_bg_${color}" />
  <foreground android:drawable="@drawable/${formPicture(icon, color, form)}_fg" />
</adaptive-icon>
`;
}

function layers(icon: FormIcon, form: Exclude<LauncherForm, 'now'>, color: FormColor): string {
  return `<?xml version="1.0" encoding="utf-8"?>

${NOTICE}

<!-- Android 7: the background with the foreground over it, a square. ${WRITTEN} -->
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@drawable/${FORM_MODULES[icon].res}_bg_${color}" />
  <item android:drawable="@drawable/${formPicture(icon, color, form)}_fg" />
</layer-list>
`;
}

// A ready colour's background layer (lib/launcher-theme.ts), as the fixed colours' own are drawn.
function themeLayer(color: ThemeColor, picture: string): string {
  const [top, middle, bottom] = FORM_BACKGROUNDS[color];
  return `<?xml version="1.0" encoding="utf-8"?>

${NOTICE}

<!-- A colour from the theme: the background layer of ${picture}, from top to bottom. ${WRITTEN} -->
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient android:angle="270" android:startColor="${top}" android:centerColor="${middle}" android:endColor="${bottom}" />
</shape>
`;
}

// Today's form in a ready colour: today's foreground (the same in every colour but the dark) over
// the colour's background, for Android 8 and later and as two layers for Android 7.
function themeNow(res: string, color: ThemeColor, pictures: { bg: string; fg: string }): Record<string, string> {
  return {
    [`${res}/mipmap-anydpi-v26/${pictures.bg.replace('_bg_', '_')}.xml`]: `<?xml version="1.0" encoding="utf-8"?>

${NOTICE}

<!-- Android 8 and later: a colour from the theme. ${WRITTEN} -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@drawable/${pictures.bg}" />
  <foreground android:drawable="@mipmap/${pictures.fg}" />
</adaptive-icon>
`,
    [`${res}/mipmap-anydpi/${pictures.bg.replace('_bg_', '_')}.xml`]: `<?xml version="1.0" encoding="utf-8"?>

${NOTICE}

<!-- Android 7: a colour from the theme, the background with the foreground over it. ${WRITTEN} -->
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@drawable/${pictures.bg}" />
  <item android:drawable="@mipmap/${pictures.fg}" />
</layer-list>
`,
    [`${res}/drawable/${pictures.bg}.xml`]: themeLayer(color, pictures.bg.replace('_bg_', '_')),
  };
}

/** Erevos's own icon in the theme's colours: its folder of pictures, and the names of its own. */
export const EREVOS_ICON = { res: 'modules/erevos-icons/android/src/main/res', picture: 'erevos_launcher' };

/** Every file the drawn forms and the theme's colours need, by its path from the app's folder. */
export function formFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  for (const color of THEME_COLORS) {
    Object.assign(files, themeNow(EREVOS_ICON.res, color, { bg: `${EREVOS_ICON.picture}_bg_${color}`, fg: `${EREVOS_ICON.picture}_blue_fg` }));
  }
  for (const icon of FORM_ICONS) {
    const res = `${FORM_MODULES[icon].dir}/android/src/main/res`;
    if (colorsOf('now').length > FORM_COLORS.length) {
      for (const color of THEME_COLORS) Object.assign(files, themeNow(res, color, { bg: `${FORM_MODULES[icon].res}_bg_${color}`, fg: `${FORM_MODULES[icon].res}_blue_fg` }));
    }
    for (const form of DRAWN_FORMS) {
      for (const color of colorsOf(form)) {
        const name = formPicture(icon, color, form);
        files[`${res}/drawable/${name}_fg.xml`] = formForeground(icon, form, color);
        files[`${res}/mipmap-anydpi-v26/${name}.xml`] = adaptive(icon, form, color);
        files[`${res}/mipmap-anydpi/${name}.xml`] = layers(icon, form, color);
      }
    }
  }
  return files;
}

// The marker stays as first written, so the block is found and replaced: it also holds today's
// form in the theme's colours now.
export const ALIASES_START = '<!-- The drawn forms of this icon (Appearance → Launcher icons), off until chosen. Written by scripts/launcher-forms.ts. -->';
export const ALIASES_END = '<!-- End of the drawn forms. -->';

/** The drawn forms' aliases of an icon, for its module's manifest. */
export function formAliases(icon: FormIcon): string {
  const module = FORM_MODULES[icon];
  const lines = [`    ${ALIASES_START}`];
  for (const form of ['now' as const, ...DRAWN_FORMS]) {
    for (const color of colorsOf(form)) {
      // Today's form in the fixed colours: the module's own aliases, written by hand.
      if (form === 'now' && (FORM_COLORS as FormColor[]).includes(color)) continue;
      const picture = formPicture(icon, color, form);
      lines.push(
        `    <activity-alias
      android:name="${formAlias(icon, color, form, 'red')}"
      android:targetActivity="${module.target}"
      android:enabled="false"
      android:exported="true"
      android:icon="@mipmap/${picture}"
      android:roundIcon="@mipmap/${picture}"
      android:label="${module.label}">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity-alias>`,
      );
    }
  }
  lines.push(`    ${ALIASES_END}`);
  return lines.join('\n');
}

/** The module's manifest with the drawn forms' aliases in it: in place of those it has, or after its last alias. */
export function withFormAliases(manifest: string, icon: FormIcon): string {
  const block = formAliases(icon);
  const start = manifest.indexOf(`    ${ALIASES_START}`);
  if (start >= 0) {
    const end = manifest.indexOf(ALIASES_END, start);
    if (end < 0) throw new Error(`launcher forms: ${icon}'s manifest has no end of the drawn forms`);
    return manifest.slice(0, start) + block + manifest.slice(end + ALIASES_END.length);
  }
  const last = manifest.lastIndexOf('</activity-alias>');
  if (last < 0) throw new Error(`launcher forms: ${icon}'s manifest has no alias`);
  const after = last + '</activity-alias>'.length;
  return `${manifest.slice(0, after)}\n${block}${manifest.slice(after)}`;
}

/** Each colour's background top to bottom, for checking the modules' own background layers. */
export const BACKGROUNDS = FORM_BACKGROUNDS;
