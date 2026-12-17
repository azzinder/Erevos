// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Erevos's own QR scanner (#233, #234): a QR code read live from what the back camera sees, with
// zxing-cpp, no photo taken or written anywhere, no other app's camera; what it read goes back to
// the screen that asked and to nothing else (lib/scan-live.ts, components/qr-scan.tsx,
// modules/erevos-collection ScanView.kt). The asking and answering run here; the native parts are
// read in the source, as nothing here can run them.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';

import { canScanLive, scanLive, setScanHost, type ScanAsk, type Scanned } from '../lib/scan-live';

import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const CODE: Scanned = { text: 'erevos:x', bytes: new Uint8Array([1, 2]), count: 0, index: -1, id: '' };

afterEach(() => setScanHost(null));

test('with no scanner shown anywhere, nothing is asked and nothing is read', async () => {
  assert.equal(canScanLive(true), false);
  assert.equal(await scanLive(), null);
});

test('the code read goes back to the one that asked, and the scanner closes', async () => {
  const shown: (ScanAsk | null)[] = [];
  setScanHost((ask) => shown.push(ask));
  assert.equal(canScanLive(true), true);
  assert.equal(canScanLive(false), false, 'not where the build has no scanner');
  const asked = scanLive();
  const ask = shown.at(-1);
  assert.ok(ask);
  ask.done(CODE);
  ask.done({ ...CODE, text: 'second' });
  assert.deepEqual(await asked, CODE, 'the first code only');
  assert.equal(shown.at(-1), null, 'closed');
});

test('going back reads nothing', async () => {
  const shown: (ScanAsk | null)[] = [];
  setScanHost((ask) => shown.push(ask));
  const asked = scanLive();
  shown.at(-1)?.done(null);
  assert.equal(await asked, null);
});

test('a second ask ends the first with nothing, and the space closing ends what waits', async () => {
  const shown: (ScanAsk | null)[] = [];
  setScanHost((ask) => shown.push(ask));
  const first = scanLive();
  const second = scanLive();
  assert.equal(await first, null);
  setScanHost(null);
  assert.equal(await second, null);
});

test('the scanner takes no photo and writes nothing; it reads with zxing-cpp, frame by frame', () => {
  const view = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/ScanView.kt');
  assert.match(view, /ImageAnalysis\.STRATEGY_KEEP_ONLY_LATEST/);
  assert.match(view, /import zxingcpp\.BarcodeReader/);
  assert.match(view, /image\.use \{/, 'each frame let go');
  for (const kept of [/ImageCapture/, /FileOutputStream/, /cacheDir/, /\bFile\(/, /MediaStore/, /takePicture/]) assert.doesNotMatch(view, kept);
  assert.doesNotMatch(view, /unbindAll|removeObservers/, 'Erevos’s own camera, open under it, stays');
  assert.match(view, /p\.unbind\(\*bound\)/);
  assert.match(view, /@Volatile private var gone/);
  assert.match(view, /LOCAL_AVERAGE/);
  assert.match(view, /GLOBAL_HISTOGRAM/);
  assert.match(view, /COMPATIBLE/, 'a TextureView, kept out of screenshots with its window');
  const config = JSON.parse(read('modules/erevos-collection/expo-module.config.json')) as { android: { modules: string[] } };
  assert.ok(config.android.modules.includes('expo.modules.erevoscollection.ErevosScanModule'));
});

test('zxing-cpp is one version in both modules, and named in the credits', () => {
  const line = "implementation 'io.github.zxing-cpp:android:3.1.1'";
  assert.ok(read('modules/erevos-collection/android/build.gradle').includes(line));
  assert.ok(read('modules/erevos-contacts/android/build.gradle').includes(line));
  assert.match(read('public/NOTICES.txt'), /io\.github\.zxing-cpp:android 3\.1\.1/);
  assert.match(read('../CREDITS.md'), /\[zxing-cpp\]\(https:\/\/github\.com\/zxing-cpp\/zxing-cpp\)/);
  const photo = read('modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/QrReader.kt');
  assert.match(photo, /cppRead\(width, height, pixels\)\?\.let/, 'a photo is read with zxing-cpp first');
  // zxing-cpp's Result.bytes may be null (BarcodeReader.kt): taken only once it is not.
  assert.match(photo, /val bytes = found\.bytes\n\s+if \(found\.error != null \|\| bytes == null \|\| bytes\.isEmpty\(\)\) continue/);
  assert.match(read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/ScanView.kt'), /val bytes = code\.bytes \?: continue/);
});

test('the camera asks Erevos’s own scanner first, and the scanner is there in every phase', () => {
  const qr = read('lib/read-qr.ts');
  assert.equal(qr.split("if (from === 'camera' && canScanLive(scanView() !== null)) {").length - 1, 3);
  assert.match(qr, /if \(code !== 'photo'\) return code\?\.text \?\? null;\n    return readPhoto\('photos', readText\);/);
  assert.match(qr, /if \(code !== 'photo'\) return code\?\.bytes \?\? null;\n    return readPhoto\('photos', readBytes\);/);
  assert.match(read('components/qr-scan.tsx'), /trouble \? <Button title=\{t\('Choose a photo'\)\}[^\n]*ask\?\.done\('photo'\)/, 'a photo instead when the camera will not open');
  const layout = read('app/_layout.tsx');
  assert.equal(layout.split('<ScanHost />').length - 1, 5);
  const inside = layout.slice(layout.indexOf('<BehindLock.Provider'), layout.indexOf('</BehindLock.Provider>'));
  assert.ok(inside.includes('<ScanHost />'), 'behind the password screen with the space’s screens');
  const host = read('components/qr-scan.tsx');
  assert.match(host, /<AtLock run=\{close\} \/>/, 'the scan ends as the space locks');
  assert.doesNotMatch(host, /Share|Linking|clipboard/i, 'what was read goes nowhere but back');
});
