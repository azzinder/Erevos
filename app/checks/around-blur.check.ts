// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What is around the owner blurred in a video call (lib/around-blur.ts, AroundBlur.kt): whatever
// goes wrong, the room does not show.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { aroundBlur, blurCamera, canBlur, setBlur } from '../lib/around-blur.web';

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const kotlin = source('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/AroundBlur.kt');

test('no face, or a failure, blurs all of the picture or blackens it; the picture as it was is never sent in its place', () => {
  assert.match(kotlin, /val seen = shown \?: return clear/);
  assert.match(kotlin, /catch \(_: Throwable\) \{\s*black\(frame\)/);
  assert.match(kotlin, /toI420\(\) \?: return black\(frame\)/);
  // The effect gives the clear picture on when it is given null: it never is.
  assert.doesNotMatch(kotlin, /return null/);
  // A face gone for a while takes its oval with it.
  assert.match(kotlin, /seenAt > GONE_MS\) \{\s*shown = null/);
});

test('it blurs before the call has the camera, and stays as chosen for the next one', () => {
  for (const file of ['lib/webrtc.ts', 'lib/webrtc.web.ts']) assert.match(source(file), /const stream = await [^;]*getUserMedia\([^;]*;\s*(await )?blurCamera\(stream\.getVideoTracks\(\)\[0\]\);\s*return/, file);
  assert.match(source('app/_layout.tsx'), /void aroundBlur\.load\(\)/);
});

test('in a browser only a camera that can is asked, and one that refuses changes nothing', async () => {
  const asked: object[] = [];
  let refuses = false;
  const camera = {
    getCapabilities: () => ({ backgroundBlur: [true, false] }),
    applyConstraints: async (c: object) => {
      if (refuses) throw new Error('no');
      asked.push(c);
    },
  };
  await blurCamera({ getCapabilities: () => ({}) });
  assert.equal(canBlur(), false);
  await blurCamera(camera);
  assert.equal(canBlur(), true);
  assert.deepEqual(asked, [], 'off until chosen');
  await setBlur(true);
  assert.deepEqual(asked, [{ backgroundBlur: true }]);
  refuses = true;
  await assert.rejects(setBlur(false));
  assert.equal(aroundBlur.on(), true, 'still said to be on, as it is');
  refuses = false;
  // Chosen on, the next call's camera is blurred before it is given.
  await blurCamera(camera);
  assert.equal(asked.length, 2);
  await setBlur(false);
});
