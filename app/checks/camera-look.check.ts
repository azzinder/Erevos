// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The camera's new look (components/erevos-camera.tsx, lib/camera-controls.ts): the picture over the
// whole screen, round glass buttons, More as tiles with a Brightness slider, the modes by a swipe,
// and nothing of what was taken shown, only how many.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { cameraInks, clockOf, evName, exposureAt, exposureFraction, nextFlash, nextTimer, swipedMode } from '../lib/camera-controls';
import { contrast } from '../theme/colors';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('a swipe along the picture goes to the next mode, a short or upright one nowhere', () => {
  const modes = ['night', 'portrait', 'photo', 'video'] as const;
  assert.equal(swipedMode(modes, 'photo', -120, 10), 'video');
  assert.equal(swipedMode(modes, 'photo', 120, 10), 'portrait');
  assert.equal(swipedMode(modes, 'video', -120, 0), 'video');
  assert.equal(swipedMode(modes, 'night', 120, 0), 'night');
  assert.equal(swipedMode(modes, 'photo', -40, 0), 'photo');
  assert.equal(swipedMode(modes, 'photo', -100, 90), 'photo');
});

test('the Brightness slider goes over the camera’s whole range, in its own steps', () => {
  assert.equal(exposureAt(0, -12, 12), -12);
  assert.equal(exposureAt(1, -12, 12), 12);
  assert.equal(exposureAt(0.5, -12, 12), 0);
  assert.equal(exposureAt(2, -12, 12), 12);
  assert.equal(exposureFraction(0, -12, 12), 0.5);
  assert.equal(exposureFraction(0, 0, 0), 0.5);
  assert.equal(evName(0.333), '+0.3');
  assert.equal(evName(-0.66), '−0.7');
  assert.equal(evName(0.01), '0');
});

test('the clock, the flash and the timer', () => {
  assert.equal(clockOf(12), '00:12');
  assert.equal(clockOf(65), '01:05');
  assert.equal(clockOf(3723), '1:02:03');
  assert.deepEqual([nextFlash('off'), nextFlash('auto'), nextFlash('on')], ['auto', 'on', 'off']);
  assert.deepEqual([nextTimer(0), nextTimer(3), nextTimer(10)], [3, 10, 0]);
});

test('what is on in More reads in white on the edition’s deeper accent (4.5:1 at least)', () => {
  for (const plus of [false, true]) for (const scheme of ['light', 'dark'] as const) assert.ok(contrast('#FFFFFF', cameraInks(scheme, plus).accentDeep) >= 4.5, `${plus} ${scheme}`);
});

test('the picture fills the screen; the camera shows how many were taken, never what', () => {
  const preview = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/CameraPreview.kt');
  assert.match(preview, /scaleType = PreviewView\.ScaleType\.FILL_CENTER/);
  // Exactly what shows is kept (his card 12-12): bound with the screen's ViewPort, and a photo taken
  // into memory cut to it when drawn anew.
  assert.match(preview, /viewPortOf\(\)\?\.let \{ cases\.setViewPort\(it\) \}/);
  assert.match(preview, /CleanPhoto\.of\(jpeg, rotation, crop = crop\.takeIf \{ it != full \}, cropOf = full\)/);
  assert.match(read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/CleanPhoto.kt'), /Bitmap\.createBitmap\(decoded, part\.left, part\.top, part\.width\(\), part\.height\(\), matrix, true\)/);
  const camera = read('components/erevos-camera.tsx');
  assert.doesNotMatch(camera, /<Image\b|Thumb|thumbOf/);
  assert.match(camera, /accessibilityLabel=\{t\('\{n\} in the Collection', \{ n: taken \}\)\}/);
  // No blur behind each button: the glass is a tint over the camera's picture.
  assert.doesNotMatch(camera, /BlurView|backdropFilter/);
  // Every round button has its name for TalkBack, and says it when held.
  assert.match(camera, /accessibilityLabel=\{label\}/);
  assert.match(camera, /onLongPress=\{\(\) => hintOf\(label\)\}/);
  // Springs only with the motion effects on.
  assert.match(camera, /if \(motion\) \{\s*bump\.setValue/);
});
