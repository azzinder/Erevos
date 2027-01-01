// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Copies of what Erevos's camera takes, outside Erevos, each off until the owner turns it on: to the
// phone's gallery (lib/collection-gallery.ts, Gallery.kt) and to the owner's Immich server
// (lib/collection-immich.ts, lib/immich-api.ts), whose photos and videos the Collection's Immich
// tab shows (components/collection-immich.tsx). The server's address and API key are kept with
// the place's Collection, encrypted, and on this device only; only what the camera takes goes.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { randomBytes, toHex, utf8Decode } from '../lib/crypto';
import {
  albumsOf,
  assetsOf,
  checkedImmichAddress,
  checkedImmichKey,
  durationOf,
  fieldsOf,
  folderAssetsOf,
  foldersOf,
  hasPinOf,
  IMMICH_PIN,
  immichPasswordTrouble,
  immichAddress,
  immichRedirectOf,
  immichSignInTrouble,
  immichUnlockTrouble,
  immichListTrouble,
  insideFolder,
  ImmichTooLargeError,
  immichTrouble,
  IN_MEMORY_MOST,
  multipart,
  sentOf,
  sessionTokenOf,
  signInPageOf,
  signInWaysOf,
  STREAMED_MOST,
  TOR_MOST,
} from '../lib/immich-api';
import { galleryWaiting, immichWaiting, loadCollection, MAX_GALLERY_WAITING, MAX_IMMICH_WAITING, setCollectionImmich, setCollectionOption, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { setCurrentSpace } from '../lock/keys';
import { linkHref } from '../lib/open-link';
import { blobs, files } from './files-memory';
import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const KOTLIN = 'modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection';

const t = (name: string, fn: () => Promise<void>) =>
  test(name, async () => {
    files.clear();
    blobs.clear();
    setCurrentSpace(null);
    await fn();
  });

const place = (): CollectionPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });
const newIds = (n: number) => Array.from({ length: n }, () => toHex(randomBytes(16)));
const KEY = 'ErevosCheckApiKey0123456789abcdefghijklmnop';
const SERVER = { url: 'https://photos.example.org/', key: KEY, send: true, show: false };

test("an Immich server's address is kept as its root over https, and nothing else is taken", () => {
  assert.equal(immichAddress('photos.example.org'), 'https://photos.example.org/');
  assert.equal(immichAddress('  https://Photos.Example.org/api/ '), 'https://photos.example.org/');
  assert.equal(immichAddress('https://example.org:2283/immich/api'), 'https://example.org:2283/immich/');
  assert.equal(immichAddress('https://example.org/immich//'), 'https://example.org/immich/');
  assert.equal(immichAddress('https://[fd00::2]:2283'), 'https://[fd00::2]:2283/');
  // Plain http, another scheme, a user or password, a query or # in it, a space, no host at all.
  for (const bad of ['', '   ', 'http://example.org', 'ftp://example.org', 'https://user:pw@example.org', 'https://example.org/?a=1', 'https://example.org/#x', 'https://exa mple.org', 'https://-bad.org', 'https://', `https://example.org/${'a'.repeat(2048)}`]) {
    assert.equal(immichAddress(bad), null, bad);
  }
  // What the owner is told: an http address is refused so the key never goes in the clear.
  assert.equal(checkedImmichAddress('photos.example.org/api'), 'https://photos.example.org/');
  assert.throws(() => checkedImmichAddress('http://photos.example.org'), /https:\/\/, so the API key never goes in the clear/);
  assert.throws(() => checkedImmichAddress('not a server'), /not a server address/);
});

test('an API key is taken as Immich writes one, a word of printable characters', () => {
  assert.equal(checkedImmichKey(`  ${KEY}\n`), KEY);
  for (const bad of ['', 'two words', 'tab\there', 'é'.repeat(10), 'k'.repeat(201)]) assert.throws(() => checkedImmichKey(bad), /not an API key of Immich/, bad);
  assert.equal(checkedImmichKey('k'.repeat(200)).length, 200);
});

test("Immich's answers are said in words, and an upload's tells whether it went, waits, or never goes", () => {
  assert.equal(immichTrouble(200), null);
  assert.match(immichTrouble(401)!, /did not take the API key/);
  assert.match(immichTrouble(403)!, /asset\.upload/);
  assert.match(immichTrouble(502)!, /502/);
  for (const status of [200, 201]) assert.equal(sentOf(status), 'sent');
  for (const status of [401, 403]) assert.equal(sentOf(status), 'key');
  for (const status of [400, 413, 415, 422]) assert.equal(sentOf(status), 'refused');
  // Anything else, a server down or a proxy's error, goes again later.
  for (const status of [0, 404, 408, 429, 500, 502, 503]) assert.equal(sentOf(status), 'later');
});

test("a page of the server's photos and videos keeps only what Immich writes as one, once each", () => {
  const a = '0f1e2d3c-4b5a-6978-8a9b-acbdcedf0011';
  const b = '1f1e2d3c-4b5a-6978-8a9b-acbdcedf0022';
  const page = assetsOf({
    assets: {
      items: [
        { id: a.toUpperCase(), type: 'IMAGE', originalFileName: 'IMG\u0000_1.jpg', fileCreatedAt: '2026-11-30T10:00:00.000Z' },
        { id: b, type: 'VIDEO', originalFileName: 'clip.mp4', localDateTime: '2026-11-29T10:00:00.000Z', duration: '0:01:02.500000' },
        // The same again, in either case; not an id; neither a photo nor a video; nothing.
        { id: a, type: 'IMAGE' },
        { id: b.toUpperCase(), type: 'VIDEO' },
        { id: '../../etc', type: 'IMAGE' },
        { id: '2f1e2d3c-4b5a-6978-8a9b-acbdcedf0033', type: 'AUDIO' },
        null,
        'x',
      ],
      nextPage: '2',
    },
  });
  assert.deepEqual(page.assets, [
    { id: a, video: false, name: 'IMG_1.jpg', at: Date.parse('2026-11-30T10:00:00.000Z'), ms: 0 },
    { id: b, video: true, name: 'clip.mp4', at: Date.parse('2026-11-29T10:00:00.000Z'), ms: 62500 },
  ]);
  assert.equal(page.next, 2);
  assert.equal(assetsOf({ assets: { items: [], nextPage: 3 } }).next, 3);
  for (const nextPage of [null, undefined, '1', 'x', 0, -2, 1.5]) assert.equal(assetsOf({ assets: { items: [], nextPage } }).next, null, String(nextPage));
  for (const json of [null, 'x', {}, { assets: null }, { assets: { items: 'x' } }]) assert.deepEqual(assetsOf(json), { assets: [], next: null });
  // How long a video is: in ms (Immich 3), or as "h:mm:ss.ffffff" before it.
  assert.equal(durationOf(1500.4), 1500);
  assert.equal(durationOf('0:00:05'), 5000);
  assert.equal(durationOf('1:02:03.25'), 3723250);
  for (const nothing of [-1, 0, Number.NaN, Number.POSITIVE_INFINITY, '5', '', null, undefined, {}]) assert.equal(durationOf(nothing), 0);
});

test('a file goes up as Immich takes one, with its id here, when it was taken and its name', () => {
  const item = { id: 'ab'.repeat(16), added: Date.UTC(2026, 10, 30, 12), file: { name: 'IMG_20261130.jpg' } } as unknown as CollectionItem;
  assert.deepEqual(fieldsOf(item), [
    ['deviceAssetId', `erevos-${'ab'.repeat(16)}`],
    ['deviceId', 'Erevos'],
    ['fileCreatedAt', '2026-11-30T12:00:00.000Z'],
    ['fileModifiedAt', '2026-11-30T12:00:00.000Z'],
    ['filename', 'IMG_20261130.jpg'],
  ]);
  // A name or value cannot end its part early, nor add a header of its own.
  const body = multipart('b0', [['deviceId', 'Erevos'], ['filename', 'a\r\nb.jpg']], { name: 'x"y\r\n.jpg', mime: 'image/jpeg', bytes: Uint8Array.from([1, 2, 3]) });
  assert.equal(
    utf8Decode(body),
    '--b0\r\nContent-Disposition: form-data; name="deviceId"\r\n\r\nErevos\r\n' +
      '--b0\r\nContent-Disposition: form-data; name="filename"\r\n\r\na  b.jpg\r\n' +
      '--b0\r\nContent-Disposition: form-data; name="assetData"; filename="x_y__.jpg"\r\nContent-Type: image/jpeg\r\n\r\n\u0001\u0002\u0003\r\n--b0--\r\n',
  );
  assert.match(utf8Decode(multipart('b1', [], { name: 'a.bin', mime: 'image/jpeg\r\nX-Evil: 1', bytes: new Uint8Array(0) })), /Content-Type: application\/octet-stream\r\n\r\n\r\n--b1--\r\n$/);
});

test('what goes to Immich goes from memory, through Tor at most 64 MB, else read as it is sent, on Android 8 and later, up to 2 GB, never straight while Tor is asked for', () => {
  assert.equal(TOR_MOST, 64 * 1024 * 1024);
  assert.equal(IN_MEMORY_MOST, 32 * 1024 * 1024);
  // React Native's upload takes a file's size as Android's InputStream.available(), an int.
  assert.equal(STREAMED_MOST, 2 ** 31 - 1);
  assert.match(new ImmichTooLargeError('tor').message, /64 MB, the most that goes through Tor/);
  assert.match(new ImmichTooLargeError('phone').message, /32 MB, the most this phone sends/);
  assert.match(new ImmichTooLargeError('most').message, /2 GB, the most Erevos sends/);
  const sending = read('lib/collection-immich.ts');
  // With the place's Tor switch, or the space on INVISIBLE, only whole through Tor, whether or not
  // Tor is there now: never read as it is sent, which goes straight.
  assert.match(sending, /if \(tor \|\| throughTor\(\)\) \{\s*if \(size > TOR_MOST\) throw new ImmichTooLargeError\('tor'\);\s*return sendWhole\(immich, tor, item\);\s*\}/);
  assert.ok(sending.indexOf('if (tor || throughTor()) {') < sending.indexOf('return sendStreamed(immich, item, slot);'));
  assert.doesNotMatch(sending, /\bviaTor\b/);
  // A video of the server plays only through Tor then too.
  assert.match(sending, /playVideoLink\(\{ id: asset\.id, name: asset\.name, \.\.\.video \}, \{ \.\.\.options, tor: tor \|\| throughTor\(\) \}\)/);
  assert.match(sending, /if \(!CAN_STREAM\) throw new ImmichTooLargeError\('phone'\);\s*if \(size > STREAMED_MOST\) throw new ImmichTooLargeError\('most'\);/);
  assert.match(sending, /const CAN_STREAM = Platform\.OS === 'android' && typeof Platform\.Version === 'number' && Platform\.Version >= 26;/);
});

t('both copies start off, and each holds once turned on', async () => {
  const p = place();
  let c = await loadCollection(p);
  assert.notEqual(c.cameraGallery, true);
  assert.notEqual(c.immichTor, true);
  assert.notEqual(c.immichMetered, true);
  assert.equal(c.immich, undefined);
  await setCollectionOption(p, 'cameraGallery', true);
  await setCollectionOption(p, 'immichTor', true);
  await setCollectionOption(p, 'immichMetered', true);
  c = await loadCollection(p);
  assert.equal(c.cameraGallery, true);
  assert.equal(c.immichTor, true);
  assert.equal(c.immichMetered, true);
  await setCollectionOption(p, 'cameraGallery', false);
  assert.notEqual((await loadCollection(p)).cameraGallery, true);
});

t("the server's address and key are kept with the Collection, encrypted, and only as given", async () => {
  const p = place();
  await setCollectionImmich(p, SERVER);
  assert.deepEqual((await loadCollection(p)).immich, SERVER);
  // Never readable where it is kept.
  assert.ok(files.size > 0);
  for (const text of files.values()) {
    assert.ok(!text.includes(KEY));
    assert.ok(!text.includes('photos.example.org'));
  }
  // Another place's key opens none of it.
  assert.equal((await loadCollection({ ...p, key: randomBytes(32) })).immich, undefined);
  // Plain http, a key with a space, or a user in the address: refused, and what was kept stays.
  await assert.rejects(setCollectionImmich(p, { ...SERVER, url: 'http://photos.example.org/' }));
  await assert.rejects(setCollectionImmich(p, { ...SERVER, key: 'two words' }));
  await assert.rejects(setCollectionImmich(p, { ...SERVER, url: 'https://me@photos.example.org/' }));
  assert.deepEqual((await loadCollection(p)).immich, SERVER);
  await setCollectionImmich(p, null);
  assert.equal((await loadCollection(p)).immich, undefined);
});

t("only the camera's files wait to go, while sending is on, and the newest at most", async () => {
  const p = place();
  const [a, b, c] = newIds(3);
  // No server, or one not sent to: nothing waits.
  await immichWaiting(p, [a]);
  assert.equal((await loadCollection(p)).immich, undefined);
  await setCollectionImmich(p, { ...SERVER, send: false });
  await immichWaiting(p, [a]);
  assert.equal((await loadCollection(p)).immich?.waiting, undefined);
  await setCollectionImmich(p, SERVER);
  await immichWaiting(p, [a, b, 'not an id']);
  await immichWaiting(p, [a, c]);
  assert.deepEqual((await loadCollection(p)).immich?.waiting, [b, a, c]);
  await immichWaiting(p, [a, b], true);
  assert.deepEqual((await loadCollection(p)).immich?.waiting, [c]);
  // Shown too, the same server keeps what waits; sending off, or another server, forgets it.
  await setCollectionImmich(p, { ...SERVER, show: true });
  assert.deepEqual((await loadCollection(p)).immich?.waiting, [c]);
  await setCollectionImmich(p, { ...SERVER, send: false });
  assert.equal((await loadCollection(p)).immich?.waiting, undefined);
  await setCollectionImmich(p, SERVER);
  await immichWaiting(p, [a]);
  await setCollectionImmich(p, { ...SERVER, url: 'https://other.example.org/' });
  assert.equal((await loadCollection(p)).immich?.waiting, undefined);
  // At most MAX_IMMICH_WAITING, the newest.
  const many = newIds(MAX_IMMICH_WAITING + 5);
  await immichWaiting(p, many);
  assert.deepEqual((await loadCollection(p)).immich?.waiting, many.slice(-MAX_IMMICH_WAITING));
});

t('photos and videos brought in wait to go to Immich only with their own switch on, and the camera\'s only with its own', async () => {
  const p = place();
  const [a, b] = newIds(2);
  await setCollectionImmich(p, { ...SERVER, send: false });
  await immichWaiting(p, [a], false, 'import');
  assert.equal((await loadCollection(p)).immich?.waiting, undefined);
  await setCollectionImmich(p, { ...SERVER, send: false, imports: true });
  assert.equal((await loadCollection(p)).immich?.imports, true);
  await immichWaiting(p, [b]);
  assert.equal((await loadCollection(p)).immich?.waiting, undefined, 'the camera\'s switch is off');
  await immichWaiting(p, [a], false, 'import');
  assert.deepEqual((await loadCollection(p)).immich?.waiting, [a]);
  // Both off: what waits is forgotten.
  await setCollectionImmich(p, { ...SERVER, send: false, imports: false });
  assert.equal((await loadCollection(p)).immich?.waiting, undefined);
  assert.equal((await loadCollection(p)).immich?.imports, undefined);
});

t("the camera's copies for the gallery wait until written, only while those copies are on, and the newest at most", async () => {
  const p = place();
  const [a, b, c] = newIds(3);
  // Copies for the gallery off: nothing waits.
  await galleryWaiting(p, [a]);
  assert.equal((await loadCollection(p)).galleryWaiting, undefined);
  await setCollectionOption(p, 'cameraGallery', true);
  await galleryWaiting(p, [a, b, 'not an id']);
  await galleryWaiting(p, [a, c]);
  assert.deepEqual((await loadCollection(p)).galleryWaiting, [b, a, c]);
  await galleryWaiting(p, [a, b], true);
  assert.deepEqual((await loadCollection(p)).galleryWaiting, [c]);
  // Turned off, what waits is written no more.
  await setCollectionOption(p, 'cameraGallery', false);
  assert.equal((await loadCollection(p)).galleryWaiting, undefined);
  await setCollectionOption(p, 'cameraGallery', true);
  const many = newIds(MAX_GALLERY_WAITING + 5);
  await galleryWaiting(p, many);
  assert.deepEqual((await loadCollection(p)).galleryWaiting, many.slice(-MAX_GALLERY_WAITING));
});

test('what the camera took waits for Wi-Fi to go to Immich, unless the owner lets it go over mobile data too or asks for it now', () => {
  const sending = read('lib/collection-immich.ts');
  assert.match(sending, /if \(!now && c\.immichMetered !== true && onMetered\(\)\) \{\s*tell\(place, \{[^}]*wifi: true \}\);\s*return true;\s*\}/);
  assert.match(sending, /return callAudio\?\.networkMetered\?\.\(\) === true;/);
  // Asked once for each run: Send now; the phone changing network tries again.
  assert.match(sending, /const now = slot\.now;\s*slot\.now = false;/);
  assert.match(sending, /onNetworkChange\(\(\) => \{\s*for \(const place of openPlaces\(\)\) scheduleImmichSend\(place\);\s*\}\);/);
  assert.match(read('app/collection-settings.tsx'), /title=\{t\('Send now'\)\} kind="secondary" compact onPress=\{\(\) => scheduleImmichSend\(place, 0, true\)\}/);
  const call = read('modules/erevos-call/android/src/main/java/expo/modules/erevoscall/ErevosCallModule.kt');
  assert.match(call, /Function\("networkMetered"\) \{\s*val connectivity = context\?\.applicationContext\?\.getSystemService\(ConnectivityManager::class\.java\) \?: return@Function true\s*connectivity\.isActiveNetworkMetered\s*\}/);
});

test('what Erevos\'s camera takes is copied out, and to Immich the photos and videos brought in too, as the settings say; no linked device is sent the server', () => {
  const copies = read('lib/camera-copies.ts');
  assert.match(copies, /if \(c\.immich\?\.send\) \{\s*await immichWaiting\(place, items\.map\(\(i\) => i\.id\)\);\s*scheduleImmichSend\(place\);\s*\}/);
  assert.match(copies, /if \(!c\.cameraGallery \|\| !CAN_SAVE_TO_GALLERY\) return true;\s*await galleryWaiting\(place, items\.map\(\(i\) => i\.id\)\);\s*await galleryCopies\(place\);/);
  // Each copy for the gallery leaves its list once written; one that was not stays, tried again
  // as the space or a hidden place opens.
  assert.match(copies, /try \{\s*await copyToGallery\(item\);\s*\} catch \{\s*failed\.add\(id\);\s*continue;\s*\}\s*\}\s*done\.push\(id\);/);
  // Read once a round, not once a copy (#146); those written leave the list a few at a time, and the rest at the end.
  assert.match(copies, /if \(done\.length > 0\) await galleryWaiting\(place, done, true\);/);
  assert.match(copies, /watchCollections\(\(place, event\) => \{\s*if \(event === 'opened'\) void galleryCopies\(place\)/);
  // After each unlock, one after another, a while later (#146).
  const layout = read('app/_layout.tsx');
  assert.equal(layout.match(/collectionJobsAfterOpen\(\);/g)?.length, 2);
  assert.match(layout, /const jobs = \[galleryOpened, collectionServerOpened, immichOpened\];/);
  // Locked again before they ran, the next unlock runs them soon.
  assert.match(layout, /const after = collectionJobsLeft > 0 \? COLLECTION_JOBS_OWED_MS : COLLECTION_JOBS_AFTER_MS;/);
  assert.match(copies, /onDropsTaken\(\(place, _came, items\) => \{\s*void cameraCopies\(place, items\)/);
  // Who copies out: the camera, and what it took with Erevos locked (above); and, to Immich only,
  // the photos and videos brought in from the gallery or the phone's files (#116), with their own switch.
  const sending = read('lib/collection-immich.ts');
  assert.match(sending, /if \(ids\.length === 0 \|\| !\(await loadCollection\(place\)\)\.immich\?\.imports\) return;\s*await immichWaiting\(place, ids, false, 'import'\);/);
  assert.match(sending, /i\.file\.mime\.startsWith\('image\/'\) \|\| i\.file\.mime\.startsWith\('video\/'\)/);
  const importing = read('lib/collection-import.ts');
  assert.equal(importing.match(/await importedToImmich\(place, /g)?.length, 4);
  assert.ok(importing.indexOf('await importedToImmich(place, added).catch(() => undefined);\n  if (deleteOriginal)') > 0, 'waiting before the originals are deleted');
  assert.match(read('lock/collection-data.ts'), /if \(!at \|\| \(!done && !\(from === 'camera' \? at\.send : at\.imports\)\)\)/);
  const callers = (pattern: RegExp) => {
    const found: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(join(ROOT, dir))) {
        const path = `${dir}/${name}`;
        if (statSync(join(ROOT, path)).isDirectory()) walk(path);
        else if (/\.tsx?$/.test(name) && pattern.test(read(path))) found.push(path);
      }
    };
    for (const dir of ['app', 'components', 'lib', 'lock']) walk(dir);
    return found.sort();
  };
  assert.deepEqual(callers(/\bcameraCopies\(/), ['components/erevos-camera.tsx', 'lib/camera-copies.ts']);
  assert.deepEqual(callers(/\bcopyToGallery\(/), ['lib/camera-copies.ts', 'lib/collection-gallery.ts']);
  assert.deepEqual(callers(/\bimmichWaiting\(/), ['lib/camera-copies.ts', 'lib/collection-immich.ts', 'lock/collection-data.ts']);
  assert.deepEqual(callers(/\bimportedToImmich\(/), ['lib/collection-immich.ts', 'lib/collection-import.ts']);
  assert.deepEqual(callers(/\bgalleryWaiting\(/), ['lib/camera-copies.ts', 'lock/collection-data.ts']);
  // A linked device gets the Collection's files and its WebDAV server, never the Immich server nor these choices.
  assert.doesNotMatch(read('lib/sync/collection.ts'), /immich|cameraGallery|galleryWaiting/i);
});

test('a copy for the gallery is decrypted straight into it, unseen until whole, and gone should it fail', () => {
  const gallery = read(`${KOTLIN}/Gallery.kt`);
  assert.match(gallery, /Build\.VERSION\.SDK_INT < Build\.VERSION_CODES\.Q\) throw/);
  assert.match(gallery, /if \(!video && !mime\.startsWith\("image\/"\)\) throw/);
  assert.match(gallery, /put\(MediaStore\.MediaColumns\.RELATIVE_PATH, \(if \(video\) Environment\.DIRECTORY_MOVIES else Environment\.DIRECTORY_PICTURES\) \+ "\/" \+ FOLDER\)/);
  assert.match(gallery, /put\(MediaStore\.MediaColumns\.IS_PENDING, 1\)/);
  assert.match(gallery, /val reader = file\.reader\(context\.filesDir\)/);
  assert.match(gallery, /\} finally \{\s*buffer\.fill\(0\)\s*\}/);
  assert.match(gallery, /resolver\.update\(uri, ContentValues\(\)\.apply \{ put\(MediaStore\.MediaColumns\.IS_PENDING, 0\) \}, null, null\)\s*return uri/);
  assert.match(gallery, /\} catch \(e: Exception\) \{\s*runCatching \{ resolver\.delete\(uri, null, null\) \}\s*throw e\s*\}/);
  // The key of the file read goes as soon as it is written.
  assert.match(gallery, /return write\(context, file, name, mime, taken\)\s*\} finally \{\s*file\.close\(\)\s*\}/);
});

test("Immich's videos play with the API key on what is asked of its server only", () => {
  const module = read(`${KOTLIN}/ErevosCollectionModule.kt`);
  assert.match(module, /private val HEADER_NAME = Regex\("\^\[Xx\]-\[A-Za-z0-9-\]\{1,62\}\$"\)/);
  assert.match(module, /if \(!HEADER_NAME\.matches\(key\) \|\| text\.isEmpty\(\) \|\| text\.length > 512 \|\| text\.any \{ it < ' ' \|\| it\.code >= 127 \}\) throw/);
  const playing = read(`${KOTLIN}/Playing.kt`);
  assert.match(playing, /return source\.open\(if \(source === http && headers\.isNotEmpty\(\) && toOrigin\(dataSpec\.uri\)\) dataSpec\.withAdditionalHeaders\(headers\) else dataSpec\)/);
  assert.match(playing, /return link\.scheme == "https" && at\.scheme == "https" && !link\.host\.isNullOrEmpty\(\) && link\.host\.equals\(at\.host, ignoreCase = true\) && port\(link\) == port\(at\)/);
  // The key goes as a header, never in a link a log could keep.
  assert.doesNotMatch(read('lib/collection-immich.ts'), /[?&](?:apiKey|key)=/);
});

test("the server's albums and folders are listed as Immich writes them, and a folder is walked a step at a time", () => {
  const A = '11111111-1111-4111-8111-111111111111';
  const B = '22222222-2222-4222-8222-222222222222';
  const C = '33333333-3333-4333-8333-333333333333';
  // Albums by name, each once, with how many they hold and the picture that stands for them; anything else is left out.
  assert.deepEqual(
    albumsOf([
      { id: B, albumName: 'Summer\u0000 2026 ', assetCount: 12, albumThumbnailAssetId: C.toUpperCase() },
      { id: A, albumName: 'Family', assetCount: -3, albumThumbnailAssetId: 'x' },
      { id: A, albumName: 'Again' },
      { id: 'not-an-id', albumName: 'x' },
      null,
      'x',
    ]),
    [
      { id: A, name: 'Family', count: 0, cover: null },
      { id: B, name: 'Summer 2026', count: 12, cover: C },
    ],
  );
  for (const json of [null, 'x', {}, { albums: [] }]) assert.deepEqual(albumsOf(json), []);

  // Folders as the server writes them; nothing that steps back, holds a control character or is empty.
  const paths = foldersOf(['/photos/2026/summer', '/photos/2026', '/photos/2025/', 'upload/phone', '/photos/2026', '/a/../b', '', '/', 7, null, '/x\u0001y']);
  assert.deepEqual(paths, ['/photos/2026/summer', '/photos/2026', '/photos/2025/', 'upload/phone']);
  for (const json of [null, 'x', {}]) assert.deepEqual(foldersOf(json), []);
  // At the top: the first part of each. A step in: what lies right under, and the server's own path where files lie right in it.
  assert.deepEqual(insideFolder(paths, []), { folders: ['photos', 'upload'], own: null });
  assert.deepEqual(insideFolder(paths, ['photos']), { folders: ['2025', '2026'], own: null });
  assert.deepEqual(insideFolder(paths, ['photos', '2026']), { folders: ['summer'], own: '/photos/2026' });
  assert.deepEqual(insideFolder(paths, ['photos', '2025']), { folders: [], own: '/photos/2025/' });
  assert.deepEqual(insideFolder(paths, ['upload', 'phone']), { folders: [], own: 'upload/phone' });
  assert.deepEqual(insideFolder(paths, ['photo']), { folders: [], own: null });

  // A folder's photos and videos, the newest first, each once.
  const listed = folderAssetsOf([
    { id: A, type: 'IMAGE', originalFileName: 'old.jpg', fileCreatedAt: '2026-01-01T10:00:00.000Z' },
    { id: B, type: 'VIDEO', originalFileName: 'new.mp4', fileCreatedAt: '2026-06-01T10:00:00.000Z', duration: '0:00:05.000000' },
    { id: A, type: 'IMAGE', originalFileName: 'twice.jpg' },
    { id: C, type: 'AUDIO' },
  ]);
  assert.deepEqual(listed.map((a) => a.name), ['new.mp4', 'old.jpg']);
  assert.deepEqual(folderAssetsOf({ assets: [] }), []);

  // A key that may not read them says which permission to add; anything else as before.
  assert.match(immichListTrouble(403, 'albums') ?? '', /album\.read/);
  assert.match(immichListTrouble(403, 'folders') ?? '', /folder\.read/);
  assert.equal(immichListTrouble(200, 'albums'), null);
  assert.equal(immichListTrouble(401, 'folders'), immichTrouble(401));

  // What is asked of the server: its albums, an album's own by its id, its folders, and one folder by the path the server gave.
  const lib = read('lib/collection-immich.ts');
  assert.ok(lib.includes("ask(immich, tor, 'GET', 'albums', undefined, LIST_MOST)"));
  // Immich before 3 gives a plain albums the owner's own alone: those shared with him are asked too, and kept once.
  assert.ok(lib.includes("ask(immich, tor, 'GET', 'albums?shared=true', undefined, LIST_MOST).catch(() => null)"));
  assert.ok(lib.includes('return albumsOf([...(Array.isArray(own) ? own : []), ...(Array.isArray(theirs) ? theirs : [])]);'));
  assert.ok(lib.includes("album === undefined ? { visibility: 'timeline' } : { albumIds: [album] }"));
  assert.ok(lib.includes('if (album !== undefined && !IMMICH_ID.test(album)) return'));
  assert.ok(lib.includes("'view/folder/unique-paths'") && lib.includes('`view/folder?path=${encodeURIComponent(path)}`'));
  // Nothing on the server is changed from the tab: it only reads, and search is the one thing it posts.
  const asks = [...lib.matchAll(/\bask\((?:immich|\{ url, key \}), tor, '([A-Z]+)', (['`][^'`]+)/g)].map((m) => `${m[1]} ${m[2].slice(1)}`);
  assert.equal(asks.length, 6, asks.join(', '));
  assert.deepEqual(asks.filter((one) => !one.startsWith('GET ')), ['POST search/metadata', 'POST search/metadata']);
  // The tab offers the three, steps back out of an album or a folder, and holds nothing but small pictures.
  const tab = read('components/collection-immich.tsx');
  for (const word of ["t('Everything')", "t('Albums')", "t('Folders')", "BackHandler.addEventListener('hardwareBackPress'"]) assert.ok(tab.includes(word), word);
  // Another server (address or key changed) keeps nothing of the one before: its folders are asked anew.
  assert.ok(tab.includes('folders && !again && foldersOf.current === server ? folders'));
  for (const word of ['setAlbums([]);', 'setFolders(null);', 'setAlbum(null);', 'setPath([]);']) assert.ok(tab.includes(word), word);
});

test("Immich's locked photos: a sign-in once, kept for the space, then the PIN each time; locked again on leaving", () => {
  // The browser comes back to the app's own package, and that link opens only its screen.
  assert.equal(immichRedirectOf('app.erevos'), 'app.erevos:/immich-callback');
  assert.equal(linkHref('app.erevos:/immich-callback?code=a&state=b&iss=https%3A%2F%2Fauth.example.org%2F'), '/immich-callback?code=a&state=b&iss=https%3A%2F%2Fauth.example.org%2F');
  assert.equal(linkHref('app.erevos.plus:/immich-callback?code=a&state=b'), '/immich-callback?code=a&state=b');
  assert.equal(linkHref('com.example:/immich-callback?code=a'), '');
  assert.equal(linkHref('app.erevos:/immich-elsewhere?code=a'), '');
  // What is read of the server's answers: the session, the sign-in page (https only), whether there is a PIN.
  const token = 'aB3dE5gH7jK9mN1pQ3sT5vX7zA9cE1gI3kM5oQ7s';
  assert.equal(sessionTokenOf({ accessToken: token, userId: 'x' }), token);
  for (const bad of [null, {}, { accessToken: 'short' }, { accessToken: 'with space in it 0123456789' }, { accessToken: 7 }]) assert.equal(sessionTokenOf(bad), '');
  assert.equal(signInPageOf({ url: 'https://auth.example.org/application/o/authorize/?client_id=x' }), 'https://auth.example.org/application/o/authorize/?client_id=x');
  for (const bad of [null, { url: 'http://auth.example.org/a?x' }, { url: 'javascript:alert(1)' }, { url: 'https://user@evil.example/?x' }, { url: 7 }]) assert.equal(signInPageOf(bad), '');
  assert.equal(hasPinOf({ pinCode: true }), true);
  assert.equal(hasPinOf({ pinCode: false }), false);
  assert.equal(hasPinOf({}), null);
  assert.ok(IMMICH_PIN.test('012345') && !IMMICH_PIN.test('12345') && !IMMICH_PIN.test('1234567') && !IMMICH_PIN.test('12a456'));
  assert.equal(immichSignInTrouble(201), null);
  assert.match(immichSignInTrouble(400) ?? '', /OAuth/);
  assert.equal(immichUnlockTrouble(200), null);
  assert.match(immichUnlockTrouble(401) ?? '', /PIN/);

  const session = read('lib/immich-session.ts');
  // PKCE, and the mark and the secret in memory only: nothing of a sign-in is written anywhere, and a
  // session only through lib/immich-kept.ts, encrypted with the space's key (#114).
  assert.ok(session.includes("ask({ url: immich.url, key: '' }, tor, 'POST', 'oauth/authorize', { redirectUri: IMMICH_BACK, state, codeChallenge: challengeOf(verifier) })"));
  for (const word of ['secureSet', 'writeFile', 'saveSetting', 'AsyncStorage', 'localStorage', 'console.']) assert.ok(!session.includes(word), word);
  // The sign-in is taken at the first answer, and only its own mark, from the same space, in time, makes a session.
  assert.ok(session.includes('const waiting = pending;\n  pending = null;'));
  assert.ok(session.includes('waiting.space !== spaceNow()') && session.includes('state !== waiting.state') && session.includes('> SIGN_IN_MS'));
  assert.ok(session.includes("'POST', 'oauth/callback', { url, state, codeVerifier: waiting.verifier }"));
  // The PIN goes only to the server; the locked ones are asked for as Immich names them.
  assert.ok(session.includes("'POST', 'auth/session/unlock', { pinCode: pin }"));
  assert.ok(session.includes("visibility: 'locked'"));
  // What it asks: the sign-in, the PIN, the list, and ending the session; nothing of the photos changes.
  const asks = [...session.matchAll(/\bask\(.*?, (?:tor|waiting\.tor), '([A-Z]+)', '([^']+)'/g)].map((m) => `${m[1]} ${m[2]}`);
  assert.deepEqual(asks.sort(), ['GET auth/status', 'GET server/features', 'POST auth/login', 'POST auth/logout', 'POST auth/session/lock', 'POST auth/session/lock', 'POST auth/session/unlock', 'POST oauth/authorize', 'POST oauth/callback', 'POST search/metadata'].sort(), asks.join(', '));
  // Or with the account's email and password, which go only to the server, sent without the API key, and are forgotten.
  assert.ok(session.includes("ask({ url: immich.url, key: '' }, tor, 'POST', 'auth/login', { email: mail, password })"));
  assert.deepEqual(signInWaysOf({ passwordLogin: true, oauth: false }), { password: true, oauth: false });
  assert.deepEqual(signInWaysOf({ passwordLogin: false, oauth: true }), { password: false, oauth: true });
  assert.deepEqual(signInWaysOf(null), { password: true, oauth: true });
  assert.match(immichPasswordTrouble(401) ?? '', /email and password/);
  assert.equal(immichPasswordTrouble(201), null);
  // Locked again at the server the way it went, when the space locks or closes; the session is kept
  // for the space. Signing out and the panic button end it there.
  assert.ok(session.includes('onImmichStop(() => {') && session.includes('void lockAt({ url, key: \'\', session: session.token }, session.tor);'));
  assert.ok(session.includes('void endAt({ url, key: \'\', session: session.token }, session.tor);'));
  assert.ok(read('lib/panic.ts').includes('await panicImmichSessions().catch(() => undefined);\n  stopImmich();'));
  const api = read('lib/collection-immich.ts');
  assert.ok(api.includes("immich.session ? { 'x-immich-user-token': immich.session } : { 'x-api-key': immich.key }"));
  assert.ok(api.includes('for (const stop of [...stopping])'));

  // The tab: Locked on Android only, not in the hidden chats' Collection; leaving it ends the session and drops what showed.
  const tab = read('components/collection-immich.tsx');
  assert.ok(tab.includes("{lockedOk && CAN_IMMICH_LOCKED ? <Chip label={t('Locked')}"));
  assert.ok(tab.includes('lockImmichSession(url);\n      dropImmichPictures();'));
  assert.ok(tab.includes("onPress={() => endImmichSession(server.url)}"));
  assert.ok(tab.includes('setPin(\'\');') && tab.includes('setPassword(\'\');'));
  assert.ok(read('app/collection.tsx').includes('lockedOk={!inHidden}'));
  // The browser never goes through Tor: where everything for Immich does, the owner is asked first,
  // each time; and the address the sign-in service must allow is shown where the button is, to copy.
  assert.ok(tab.includes('if ((tor || throughTor()) && !browserOk) {'));
  assert.ok(tab.includes("t('Open the browser without Tor')") && tab.includes('copyText(IMMICH_BACK)'));
  assert.ok(session.includes('export const IMMICH_BACK = immichRedirectOf(DRIVE_PACKAGE);'));
  const back = read('app/immich-callback.tsx');
  assert.ok(back.includes('finishImmichSignIn(') && back.includes('if (!CAN_IMMICH_LOCKED)'));
});

test('a session to Immich is kept for its space only, encrypted with its key, and goes with the panic button', async () => {
  const { keepImmichSessions, keptImmichSessions, forgetKeptImmichSessions } = await import('../lib/immich-kept');
  const { secureGet } = await import('../lib/secure');
  const one = randomBytes(32);
  const two = randomBytes(32);
  setCurrentSpace(1, one);
  await keepImmichSessions(1, { 'https://photos.example.org': { token: 'tok-one', tor: true } });
  const raw = await secureGet('erevos.immich.1');
  assert.ok(raw && !raw.includes('tok-one') && !raw.includes('photos.example.org'));
  assert.deepEqual((await keptImmichSessions()).sessions, { 'https://photos.example.org': { token: 'tok-one', tor: true } });
  // Another space reads nothing of it, nor writes for the first.
  setCurrentSpace(2, two);
  assert.deepEqual((await keptImmichSessions()).sessions, {});
  await keepImmichSessions(1, {});
  setCurrentSpace(1, one);
  assert.equal(Object.keys((await keptImmichSessions()).sessions).length, 1);
  const before = (await secureGet('erevos.immich.1'))!.length;
  await forgetKeptImmichSessions();
  assert.deepEqual((await keptImmichSessions()).sessions, {});
  // Written empty, of the same length, never deleted (lock/space-extra.ts).
  assert.equal((await secureGet('erevos.immich.1'))?.length, before);
  setCurrentSpace(null);
});

test('what a space keeps besides its data leaves the same entries, of the same lengths, whether a second space uses it or not', async () => {
  const { store } = await import('./secure-memory');
  const { loadExtra, prepareExtras, saveExtra, EXTRA_KINDS } = await import('../lock/space-extra');
  const shape = () =>
    [...store.entries()]
      .filter(([name]) => EXTRA_KINDS.some((kind) => name.startsWith(`erevos.${kind}.`)))
      .map(([name, value]) => `${name}:${value.length}`)
      .sort();
  const run = async (used: boolean) => {
    for (const name of [...store.keys()]) if (name.startsWith('erevos.')) store.delete(name);
    const zero = randomBytes(32);
    const one = randomBytes(32);
    await prepareExtras(0, zero);
    await saveExtra('live', 0, zero, JSON.stringify({ a: 1 }));
    await prepareExtras(1, one);
    if (used) {
      for (const kind of EXTRA_KINDS) await saveExtra(kind, 1, one, JSON.stringify({ kind, some: 'x'.repeat(200) }));
      assert.equal(await loadExtra('immich', 1, one), JSON.stringify({ kind: 'immich', some: 'x'.repeat(200) }));
      // Emptied, it is written empty, not deleted.
      await saveExtra('immich', 1, one, null);
      assert.equal(await loadExtra('immich', 1, one), null);
    }
    assert.equal(await loadExtra('live', 1, zero), null, 'another space\'s key opens nothing');
    return shape();
  };
  const unused = await run(false);
  const used = await run(true);
  assert.equal(unused.length, 4 * EXTRA_KINDS.length);
  assert.deepEqual(used, unused);
  // The kinds kept before as entries of their own are kept so no more.
  const run2 = read('lib/live-run.ts');
  assert.ok(!/secure(Get|Set|Delete)/.test(run2));
  assert.ok(!/secure(Get|Set|Delete)/.test(read('lib/immich-kept.ts')));
});

test('straight, every file goes as it is read where the phone can, never whole on the app thread (#146)', () => {
  const sending = read('lib/collection-immich.ts');
  assert.match(sending, /if \(CAN_STREAM && !throughTorNow\(tor\)\) \{\s*if \(size > STREAMED_MOST\) throw new ImmichTooLargeError\('most'\);\s*return sendStreamed\(immich, item, slot\);\s*\}/);
  assert.ok(sending.indexOf('if (tor || throughTor()) {') < sending.indexOf('if (CAN_STREAM && !throughTorNow(tor)) {'));
});
