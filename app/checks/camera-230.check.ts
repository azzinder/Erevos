// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The camera's new parts (#230), ideas only, our own code: other cameras show what they took with
// Erevos (ReviewActivity.kt, ShareActivity.kt, SharedIn.kt, VideoClean.kt, app/share.tsx), Macro
// and the histogram (CameraPreview.kt, components/erevos-camera.tsx); Ultra HDR, RAW (DngClean.kt)
// and Pro (CameraPreview.kt, lib/camera-controls.ts); Night of our own (NightStack.kt, NightMerge.kt).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { focusName, focusScale, isoScale, proStep, shutterName, shutterScale } from '../lib/camera-controls';
import { words } from '../lib/i18n';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const NATIVE = 'modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection';

test('other cameras reach Erevos only by REVIEW and REVIEW_SECURE, for photos and videos, off until the Collection turns it on, and never in Lite', () => {
  const manifest = read('modules/erevos-collection/android/src/main/AndroidManifest.xml');
  const block = manifest.slice(manifest.indexOf('android:name="expo.modules.erevoscollection.ReviewActivity"'));
  const activity = block.slice(0, block.indexOf('</activity>'));
  assert.match(activity, /android:enabled="false"/);
  assert.match(activity, /android:name="android\.provider\.action\.REVIEW"/);
  assert.match(activity, /android:name="android\.provider\.action\.REVIEW_SECURE"/);
  assert.match(activity, /android:mimeType="image\/jpeg"/);
  assert.match(activity, /android:mimeType="video\/\*"/);
  assert.doesNotMatch(activity, /Translucent/);
  assert.match(read('plugins/with-edition-modules.js'), /'expo\.modules\.erevoscollection\.ReviewActivity'/);
  // On and off with the Collection, as the modules change.
  assert.match(read('lib/share-texts.ts'), /setReviewOn\?\.\(moduleOn\('collection'\)\)/);
  assert.match(read('lib/share-texts.ts'), /return onModulesChange\(tell\)/);
  assert.match(read('app/_layout.tsx'), /followReviewOn\(\)/);
  const module = read(`${NATIVE}/ErevosCollectionModule.kt`);
  assert.match(module, /Function\("setReviewOn"\)/);
  assert.match(module, /ComponentName\(app, ReviewActivity::class\.java\)/);
});

test('with the phone locked only the photo or video just taken shows, and keeping it asks for the phone to be unlocked first', () => {
  const review = read(`${NATIVE}/ReviewActivity.kt`);
  assert.match(review, /if \(secure && Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.O_MR1\) setShowWhenLocked\(true\)/);
  assert.match(review, /requestDismissKeyguard/);
  assert.match(review, /override fun onDismissCancelled\(\) = finish\(\)/);
  assert.match(review, /unlocked \{ take\(/);
  // Only another app's content: never a file, never one of Erevos's own providers.
  assert.match(review, /if \(taken\.scheme != "content"\) return null/);
  assert.match(review, /authority == packageName \|\| authority\.startsWith\("\$packageName\."\)/);
  // Back before Keep closes it; after, it is Share's Cancel.
  assert.match(review, /if \(taking\) super\.onBackPressed\(\) else finish\(\)/);
});

test('what another camera took is cleaned as it is read, and its link in the gallery never travels in the app link', () => {
  const share = read(`${NATIVE}/ShareActivity.kt`);
  assert.match(share, /CleanPhoto\.of\(bytes, 0\)/);
  assert.match(share, /bytes\.fill\(0\)/);
  assert.match(share, /VideoClean\.of\(\n\s*this,\n\s*stream,/);
  assert.match(share, /cleanVideo\?\.delete\(\)/);
  assert.match(share, /clean\?\.bytes\?\.fill\(0\)/);
  assert.match(share, /if \(review != null\) link\.appendQueryParameter\("review", "1"\)/);
  assert.doesNotMatch(share, /appendQueryParameter\("review", review/);
  assert.match(share, /photo\?\.thumb, review\)/);
  const video = read(`${NATIVE}/VideoClean.kt`);
  // The tracks only, copied as they are; nothing of the file's own metadata is asked for or written.
  assert.match(video, /mime\.startsWith\("video\/"\) && !mime\.startsWith\("audio\/"\)|!mime\.startsWith\("video\/"\) && !mime\.startsWith\("audio\/"\)/);
  assert.doesNotMatch(video, /setLocation|METADATA|getMetadata/);
  assert.match(video, /if \(!whole\) out\.delete\(\)/);
  const shared = read(`${NATIVE}/SharedIn.kt`);
  assert.match(shared, /reviewed = file\.review\?\.let \{ file\.id to it \}/);
  assert.match(shared, /fun takeReviewed\(id: String\): Uri\?/);
  assert.match(shared, /panics\+\+\n\s*reviewed = null/);
});

test('Send to keeps a photo from the camera only in the Collection, then Android asks to delete its original, and says what became of it', () => {
  const screen = read('app/share.tsx');
  assert.match(screen, /const fromCamera = toCollection && !!file\?\.review;/);
  assert.match(screen, /onlyCollection \|\| fromCamera \? null/);
  const keep = screen.slice(screen.indexOf('async function keepIn'), screen.indexOf('async function makeFolder'));
  assert.ok(keep.indexOf('importShared(') < keep.indexOf('deleteReviewedOriginal('), 'kept first, then the original');
  for (const said of ['it was not allowed in Android’s window', 'Android before 11 does not let Erevos delete it', 'Android could not delete the original']) assert.ok(keep.includes(said), said);
  const lib = read('lib/share-in.ts');
  assert.match(lib, /if \(!shared\.review \|\| !shared\.sealed\) return 'none';/);
  assert.match(lib, /whilePicking\(\(\) => collectionNative\?\.deleteReviewed/);
  assert.match(read(`${NATIVE}/ErevosCollectionModule.kt`), /val original = SharedIn\.takeReviewed\(id\)/);
});

test('Macro takes a back camera of its own that focuses nearer than the main one, never with an Extension, and keeps its continuous focus', () => {
  const kt = read(`${NATIVE}/CameraPreview.kt`);
  assert.match(kt, /val wanted = if \(photo && !macroOn && !rawOn && !pro && !stackOn\) EFFECTS\[effect\] else null/);
  assert.match(kt, /val effects = if \(macroOn\) emptyList\(\) else effectsOf\(base\)/);
  assert.match(kt, /LENS_INFO_MINIMUM_FOCUS_DISTANCE/);
  assert.match(kt, /closestFocusing\(p\)\?\.takeIf \{ it != mainBackId\(p\) \}/);
  // The macro focus moves the lens only when triggered: never asked for (FABLE! 2 F1).
  const options = kt.slice(kt.indexOf('private fun applyOptions()'), kt.indexOf('// The histogram: a small copy'));
  assert.doesNotMatch(options, /CONTROL_AF_MODE_MACRO/);
  assert.match(options, /control\.clearCaptureRequestOptions\(\)/);
  assert.match(kt, /"macro" to macroHere/);
  const ui = read('components/erevos-camera.tsx');
  assert.match(ui, /const macroHere = !!can\.macro && facing === 'back' && !handOver/);
  assert.match(ui, /macro=\{macro && macroHere\}/);
  assert.match(ui, /const effect = \(macro && macroHere\) \|\| rawOn \|\| proOn \? 'none'/);
});

test('the histogram counts the brightness of a small copy of what shows, and only its own panel is drawn again for it', () => {
  const kt = read(`${NATIVE}/CameraPreview.kt`);
  assert.match(kt, /texture\.getBitmap\(small\)/);
  assert.match(kt, /const val HISTOGRAM_BINS = 64/);
  assert.match(kt, /val y = \(r \* 54 \+ g \* 183 \+ b \* 19\) shr 8/);
  assert.match(kt, /stopHistogram\(\)\n\s*turned\.disable\(\)/);
  // The same counting as CameraPreview.kt histogramOf: every step of brightness lands in a bar.
  const bin = (y: number) => (y * 64) >> 8;
  assert.equal(bin(0), 0);
  assert.equal(bin(255), 63);
  assert.equal((255 * 54 + 255 * 183 + 255 * 19) >> 8, 255);
  const ui = read('components/erevos-camera.tsx');
  assert.match(ui, /onHistogram=\{\(event\) => histogramFeed\.current\?\.\(event\.nativeEvent\.bins\)\}/);
  assert.match(ui, /function HistogramPanel/);
});

test('Ultra HDR only where the camera makes it and never with RAW, and the cleaned photo keeps its gain map', () => {
  const kt = read(`${NATIVE}/CameraPreview.kt`);
  assert.match(kt, /ultraHdrHere = formats\.contains\(ImageCapture\.OUTPUT_FORMAT_JPEG_ULTRA_HDR\)/);
  assert.match(kt, /rawOn -> capture\.setOutputFormat\(ImageCapture\.OUTPUT_FORMAT_RAW_JPEG\)\n\s*ultraHdr && ultraHdrHere && !stackOn -> capture\.setOutputFormat\(ImageCapture\.OUTPUT_FORMAT_JPEG_ULTRA_HDR\)/);
  // CleanPhoto draws anew with Bitmap.createBitmap and compress, which carry the gain map on
  // Android 14 and later (the only phones that make Ultra HDR): no other way of drawing it.
  const clean = read(`${NATIVE}/CleanPhoto.kt`);
  assert.match(clean, /Bitmap\.createBitmap\(decoded, part\.left, part\.top, part\.width\(\), part\.height\(\), matrix, true\)/);
  assert.doesNotMatch(clean, /Canvas\(|\.drawBitmap\(/);
  const ui = read('components/erevos-camera.tsx');
  assert.match(ui, /if \(mode === 'photo' && can\.ultraHdr && !rawOn\)/);
  assert.match(ui, /ultraHdr: true,/);
});

test('RAW comes beside the JPEG, cleaned where it lies, encrypted like a video, and its copies in the cache always go', () => {
  const kt = read(`${NATIVE}/CameraPreview.kt`);
  assert.match(kt, /supportedOutputFormats\.contains\(ImageCapture\.OUTPUT_FORMAT_RAW_JPEG\)/);
  assert.match(kt, /if \(rawBound\) \{\n\s*takeWithRaw\(capture, silent, promise\)/);
  assert.match(kt, /val dng = File\(folder, "\$name\.dng"\)/);
  assert.match(kt, /jpeg = jpegFile\.readBytes\(\)\n\s*jpegFile\.delete\(\)/);
  assert.match(kt, /runCatching \{ DngClean\.clean\(dng\) \}\.isSuccess/);
  assert.match(kt, /dng\.delete\(\)\n\s*photo\["rawLost"\] = true/);
  // A failure deletes both, even a file written after it.
  assert.match(kt, /if \(failed\) \{\n\s*jpegFile\.delete\(\)\n\s*dng\.delete\(\)/);
  const dng = read(`${NATIVE}/DngClean.kt`);
  for (const tag of ['0x010F', '0x0110', '0x0131', '0x0132', '0x9003', '0x9004', '0x927C', '0xA431', '0xC62F', '0xC634', '0xC68B']) assert.match(dng, new RegExp(`${tag}, //`), tag);
  assert.match(dng, /gps -> io\.zero\(valueAt, bytes\)/);
  assert.match(dng, /if \(at == 0L \|\| !seen\.add\(at\)\) continue/);
  assert.match(dng, /if \(seen\.size > MOST_IFDS\)/);
  const keep = read('lib/collection-camera.ts');
  assert.match(keep, /keepVideoFile\(place, folder, uri, stamped\('photo\.dng', now, 'IMG', '\.dng'\), RAW_MIME\)/);
  assert.match(keep, /withRecording\(uri, \(source\) => keepDropped\(to, source, \{ name: stamped\('photo\.dng'/);
  const ui = read('components/erevos-camera.tsx');
  assert.match(ui, /const rawHere = !!can\.raw && mode === 'photo' && !handOver;/);
  assert.match(ui, /if \(sealTo\) await dropRaw\(sealTo, photo\.raw\);\n\s*else if \(place\) onAdded\?\.\(await keepRaw\(place, folder, photo\.raw\)\);/);
  assert.match(read('lib/camera-cache.ts'), /CAMERA_FOLDER = 'Camera'/);
  // A photo that did not go in, or a card's photo, never leaves its DNG in the cache (FABLE! 2 F4).
  assert.match(ui, /\} catch \(error\) \{\n\s*\/\/ The photo did not go in[^\n]*\n\s*if \(photo\.raw\) deleteCameraFile\(photo\.raw\);\n\s*throw error;/);
  assert.match(ui, /if \(handOver \|\| \(!sealTo && !place\)\) deleteCameraFile\(photo\.raw\);/);
  assert.match(ui, /\} catch \{\n\s*rawLost = true;/);
  assert.match(read('lib/camera-cache.ts'), /export function deleteCameraFile\(uri: string\): void \{\n\s*try \{\n\s*if \(!uri\.startsWith\(Paths\.cache\.uri\) \|\| !uri\.includes\(`\/\$\{CAMERA_FOLDER\}\/`\)\) return;/);
  for (const tag of ['0x02BC', '0x83BB', '0x8649']) assert.match(dng, new RegExp(`${tag}, //`), tag);
  // The tellReady map's values may not be null: Pro's key only where it has ranges (FABLE! 2 F3).
  assert.doesNotMatch(kt, /"pro" to proRanges\?\.let/);
  assert.match(kt, /\} \?: emptyMap\(\)\n\s*\),\n\s*\)/);
});

test('Pro sets ISO, shutter and focus by hand only where the sensor allows it, never with an Extension, and starts Automatic', () => {
  const kt = read(`${NATIVE}/CameraPreview.kt`);
  assert.match(kt, /REQUEST_AVAILABLE_CAPABILITIES_MANUAL_SENSOR/);
  assert.match(kt, /proBound = if \(extended \|\| !pro\) null else proRanges/);
  assert.match(kt, /CONTROL_AE_MODE, CaptureRequest\.CONTROL_AE_MODE_OFF/);
  assert.match(kt, /SENSOR_FRAME_DURATION, maxOf\(shutterSet, FRAME_33MS\)/);
  assert.match(kt, /private const val PRO_LONGEST = 1_000_000_000L/);
  const ui = read('components/erevos-camera.tsx');
  assert.match(ui, /setMacro\(false\);\n\s*proOff\(\);/);
  assert.match(ui, /proIso=\{proOn \? proIso : 0\}/);
  assert.match(ui, /\{can\.exposure && !byHand \?/);
  assert.match(ui, /flash=\{byHand \|\| stackOn \? 'off' : flash\}/);
  assert.match(ui, /setFlash\(nextFlash\), \{ disabled: byHand \|\| stackOn \}\)/);

  // The steps: from Automatic the usual middle one, then along the camera's own, kept at the ends.
  const iso = isoScale(50, 3200);
  assert.equal(proStep(iso, 0, 1), 400);
  assert.equal(proStep(iso, 0, -1), 400);
  assert.equal(proStep(iso, 400, 1), 500);
  assert.equal(proStep(iso, 3200, 1), 3200);
  assert.equal(proStep(iso, 50, -1), 50);
  assert.deepEqual(isoScale(100, 120).stops, [100]);
  assert.deepEqual(isoScale(130, 140).stops, [130, 140]);
  const shutter = shutterScale(10_000, 500_000_000);
  assert.equal(shutterName(proStep(shutter, 0, 1)), '1/60');
  assert.equal(shutterName(proStep(shutter, proStep(shutter, 0, 1), 1)), '1/30');
  assert.ok(!shutter.stops.includes(1_000_000_000));
  assert.equal(shutterName(1_000_000_000), '1 s');
  assert.equal(shutterName(500_000_000), '1/2');
  assert.equal(shutterName(4_000_000), '1/250');
  const focus = focusScale(10);
  assert.equal(proStep(focus, -1, 1), 0);
  assert.equal(proStep(focus, 0, 1), 0.25);
  assert.equal(proStep(focus, 10, 1), 10);
  assert.deepEqual(focusScale(0).stops, []);
  assert.equal(proStep(focusScale(0), -1, 1), -1);
  assert.equal(focusName(0), '∞');
  assert.equal(focusName(0.5), '2 m');
  assert.equal(focusName(2), '50 cm');
  assert.equal(focusName(10), '10 cm');
});

test('only a JPEG photo or a video from another camera is kept; anything else, or a failure, is said and the original stays', () => {
  const manifest = read('modules/erevos-collection/android/src/main/AndroidManifest.xml');
  const block = manifest.slice(manifest.indexOf('android:name="expo.modules.erevoscollection.ReviewActivity"'));
  const activity = block.slice(0, block.indexOf('</activity>'));
  assert.match(activity, /android:mimeType="image\/jpeg"/);
  assert.doesNotMatch(activity, /image\/\*/);
  const share = read(`${NATIVE}/ShareActivity.kt`);
  assert.match(share, /if \(mime == "image\/jpeg"\) \{/);
  assert.match(share, /\} else \{\n\s*return null\n\s*\}/);
  assert.match(share, /\} catch \(_: Throwable\) \{\n\s*null/);
  assert.match(share, /if \(link == null && review != null\) failed\(\) else open\(link\)/);
  assert.match(read('lib/share-texts.ts'), /reviewFailed: t\('Erevos could not keep this photo or video\. It is still in the gallery\.'\)/);
});

test('Night of our own: where the maker gives none, six photos laid onto the sharpest and merged in memory, without ghosts, flash or Extension', () => {
  const kt = read(`${NATIVE}/CameraPreview.kt`);
  assert.match(kt, /val wanted = if \(photo && !macroOn && !rawOn && !pro && !stackOn\) EFFECTS\[effect\] else null/);
  assert.match(kt, /val rawOn = raw && rawHere && !stackOn/);
  assert.match(kt, /ultraHdr && ultraHdrHere && !stackOn ->/);
  assert.match(kt, /if \(stackBound\) \{\n\s*takeStacked\(capture, silent, promise\)/);
  assert.match(kt, /private const val STACK_PHOTOS = 6/);
  assert.match(kt, /NightMerge\.of\(jpegs\)/);
  // The photo after every progress event, on the same thread (FABLE! 2 n1), and its sizes for the log.
  assert.match(kt, /main\.execute \{ promise\.resolve\(photo\) \}/);
  assert.match(kt, /photo\["night"\] = mapOf\("photos" to jpegs\.size, "taken" to made\.takenWidth \* made\.takenHeight, "made" to made\.width \* made\.height\)/);
  assert.match(kt, /for \(jpeg in jpegs\) jpeg\.fill\(0\)/);
  assert.match(kt, /if \(jpegs\.size >= 2\) \{\n\s*merge\(\)/);
  const stack = read(`${NATIVE}/NightStack.kt`);
  assert.match(stack, /const val MOST_PHOTOS = 8/);
  assert.match(stack, /const val FULL = 16/);
  // The sums fit: the weights a byte, each colour a quarter of its part times FULL, as an unsigned Short.
  assert.ok(16 * 8 <= 255);
  assert.ok(((255 * 16) / 4) * 8 <= 65535);
  assert.match(stack, /sum \+= minOf\(abs\(ref\[refRow \+ x\] - luma\[row \+ x\]\), OUTLIER\)/);
  assert.match(stack, /if \(counts == 0\) continue/);
  const merge = read(`${NATIVE}/NightMerge.kt`);
  assert.match(merge, /val reference = sharpness\.indices\.maxByOrNull/);
  assert.doesNotMatch(merge, /File\(|FileOutputStream|cacheDir/);
  // Halved only past 16 MP or where what it needs and a reserve are more than the memory left (FABLE! 2 F1).
  assert.match(merge, /private const val MOST_PIXELS = 16_000_000/);
  assert.match(merge, /\* NEED > free - RESERVE/);
  assert.doesNotMatch(merge, /free \/ 2/);
  // The log line only for the space's own Collection, with the default guard: none while hidden chats are open (FABLE! 2 F2).
  const night = read('components/erevos-camera.tsx').match(/if \(photo\.night && place\?\.holder === 'space'\)\n\s*noteLog\(([^\n]*)\);/);
  assert.ok(night, 'night log line');
  assert.match(night[1], /\}$/);
  const ui = read('components/erevos-camera.tsx');
  assert.match(ui, /const stackOn = mode === 'night' && !can\.effects\.includes\('night'\) && !!can\.stack;/);
  assert.match(ui, /can\.effects\.includes\('night'\) \|\| can\.stack \? \(\['night'\] as const\)/);
  assert.match(ui, /flash=\{byHand \|\| stackOn \? 'off' : flash\}\n\s*stack=\{stackOn\}/);
});

test('every new word is in every language', () => {
  const english = ['Keep in Erevos, encrypted', 'A photo from the camera: {name}', 'A video from the camera: {name}', 'Encrypted · only in this space · the original deleted from the gallery', 'Histogram', 'Histogram on', 'Histogram off', 'Macro', 'Macro on', 'Macro off', 'Ultra HDR on', 'Ultra HDR off', 'RAW on', 'RAW off', 'Pro on', 'Pro off', 'Sensitivity (ISO)', 'Shutter speed', 'Focus', 'Tap to set it back to automatic', 'Step up', 'Step down', 'The photo is in the Collection, but its RAW copy could not be kept.', 'Automatic', 'Erevos could not keep this photo or video. It is still in the gallery.'];
  for (const lang of ['el', 'de', 'es', 'fr', 'it', 'pt', 'sh'] as const) {
    const w = words(lang);
    for (const word of english) assert.ok(w[word], `${lang}: ${word}`);
  }
});

test('a long video from another camera shows how far its cleaning is, with Cancel, and nothing of a cancelled copy stays (n4)', () => {
  const clean = read(`${NATIVE}/VideoClean.kt`);
  assert.match(clean, /told: \(Int\) -> Unit = \{\},\n\s*cancelled: \(\) -> Boolean = \{ false \},/);
  assert.match(clean, /if \(cancelled\(\)\) throw Cancelled\(\)/);
  assert.match(clean, /length = maxOf\(length, format\.getLong\(MediaFormat\.KEY_DURATION\)\)/);
  assert.match(clean, /\} catch \(stop: Cancelled\) \{\n\s*throw stop\n\s*\} catch \(_: Exception\) \{/);
  // The copy goes whenever it is not whole: cancelled too.
  assert.match(clean, /if \(!whole\) out\.delete\(\)/);
  const share = read(`${NATIVE}/ShareActivity.kt`);
  assert.match(share, /runOnUiThread \{ showProgress\("cleaning"\) \}/);
  assert.match(share, /told = \{ far -> runOnUiThread \{ tell\(far, VideoClean\.WHOLE\) \} \},\n\s*cancelled = \{ stopped \|\| SharedIn\.panics != panics \},/);
  assert.match(share, /\} catch \(_: VideoClean\.Cancelled\) \{\n(\s*\/\/.*\n)*\s*return null\n\s*\} \?: return null/);
  assert.match(share, /runOnUiThread \{ if \(big \|\| bar != null\) showProgress\("encrypting"\) \}/);
  // Cancel says nothing more: the failure's words only when not stopped.
  assert.match(share, /if \(!stopped\) \{\n\s*if \(link == null && review != null\) failed\(\) else open\(link\)/);
  assert.match(share, /listOf\("encrypting", "cleaning", "cancel",/);
  assert.match(read('lib/share-texts.ts'), /cleaning: t\('Removing the place and the phone from the video…'\)/);
});
