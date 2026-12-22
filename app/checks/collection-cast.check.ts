// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// On a TV (#244; lib/collection-cast.ts, components/cast-sheet.tsx, Cast.kt): a photo, video or
// song of the Collection given to a TV of the same Wi-Fi that plays from the network, with no
// Google; the TV gets it decrypted, which the sheet says first; only that TV is answered; it
// stops at Stop, as the sheet closes, and as the space locks or the panic button is pressed.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { castType } from '../lib/collection-view';
import type { CollectionItem } from '../lock/collection-data';

import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const item = (name: string, mime: string, kind: 'photo' | 'file' = 'file'): CollectionItem => ({
  id: 'a',
  file: { name, mime, kind, size: 10, id: 'a'.padEnd(32, '0'), key: '', chunk: 1, count: 1 },
  folder: '',
  added: 1,
  at: 1,
});

test('photos a TV shows, videos and songs go to a TV; other files do not', () => {
  assert.equal(castType(item('a.jpg', 'image/jpeg', 'photo')), 'image/jpeg');
  assert.equal(castType(item('a.webp', 'image/webp', 'photo')), 'image/webp');
  assert.equal(castType(item('a.heic', 'image/heic', 'photo')), null);
  assert.equal(castType(item('a.mp4', 'video/mp4')), 'video/mp4');
  assert.equal(castType(item('a.mp3', 'audio/mpeg')), 'audio/mpeg');
  assert.equal(castType(item('a.pdf', 'application/pdf')), null);
  // Offered only where this build can: the native function is there.
  assert.match(read('lib/collection-cast.ts'), /return typeof collectionNative\?\.castFind === 'function';/);
});

test('the viewer offers it on Android only, and the sheet says first that the TV gets it decrypted', () => {
  const viewer = read('components/collection-viewer.tsx');
  assert.match(viewer, /\{!DESK && canCast\(\) && castType\(item\) \? act\(<TvIcon color=\{ink\} size=\{22\} \/>, t\('On a TV'\), \(\) => setCasting\(item\)\) : null\}/);
  assert.match(viewer, /<CastSheet what=\{casting \? \{ kind: 'file', item: casting \} : null\} onClose=\{\(\) => setCasting\(null\)\}/);
  const sheet = read('components/cast-sheet.tsx');
  assert.match(sheet, /t\('The TV gets this file decrypted, over this Wi-Fi/);
  // Closing the sheet, or it going (the viewer closes, Erevos locks), stops it.
  // A video being made ready for the TV is cancelled too (#260).
  assert.match(sheet, /function close\(\) \{\n\s+castCancel\(\);\n\s+if \(playing\.current\) void stop\(\);/);
  assert.match(sheet, /return \(\) => \{\n\s+castCancel\(\);\n\s+if \(playing\.current\) \{\n\s+playing\.current = false;\n\s+void castStop\(\);/);
  // Its chunks all here before the TV is given it.
  assert.match(sheet, /if \(what\.kind === 'file' && whenHere && !\(await whenHere\(what\.item\)\)\) return;/);
  // It says it goes straight, not through Tor or the VPN, and when it stops.
  assert.match(sheet, /t\('It goes straight over the Wi-Fi, not through Tor or the VPN of Erevos\./);
});

test('only the TV chosen is answered, under a random path, told Erevos as the title; locking and panic stop it', () => {
  const cast = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/Cast.kt');
  assert.match(cast, /if \(socket\.inetAddress != tv \|\| busy\.get\(\) >= 4\)/);
  assert.match(cast, /private fun newToken\(\): String = hex\(ByteArray\(16\)\.also \{ SecureRandom\(\)\.nextBytes\(it\) \}\)/);
  assert.match(cast, /<dc:title>Erevos<\/dc:title>/);
  // Pause and Play: no TV playing is "gone", else the TV's own answer, a success kept as one.
  for (const name of ['pause', 'resume']) {
    assert.match(cast, new RegExp(`fun ${name}\\(\\): String\\? \\{\\n\\s+val tv = playing \\?: return "gone"\\n\\s+return soap\\(tv, `), name);
  }
  assert.doesNotMatch(cast, /soap\([^\n]*\} \?: "gone"/);
  // A file whose server could not open is closed, its key zeroed.
  assert.match(cast, /\} catch \(_: Exception\) \{\n\s+file\.close\(\)\n\s+gone\(\)\n\s+return "network"/);
  assert.match(cast, /MessageDigest\.isEqual\(path\[1\]\.toByteArray\(\), token\.toByteArray\(\)\)/);
  // Plain sockets, only to addresses of a network nearby.
  assert.match(cast, /if \(!isNearbyHost\(host\) \|\| port !in 1\.\.65535\) throw/);
  assert.doesNotMatch(cast, /HttpURLConnection|OkHttp|com\.google|gms/);
  // stop() closes the file, which zeroes its key (and a made-over copy is deleted, #260).
  assert.match(cast, /synchronized\(open\) \{ open\.toList\(\) \}\.forEach \{ runCatching \{ it\.close\(\) \} \}\n\s+stopped\(\)/);
  assert.match(cast, /override fun stopped\(\) \{\n\s+file\.close\(\)\n\s+gone\(\)/);
  // DLNA's words for it, which many TVs need (#260).
  assert.match(cast, /protocolInfo=\\"http-get:\*:\$\{escape\(mime\)\}:\$flags\\"/);
  const module = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/ErevosCollectionModule.kt');
  assert.equal(module.match(/^ {4}castStop\(\)$/gm)?.length, 1, 'on lock');
  assert.equal(module.match(/^ {6}castStop\(\)$/gm)?.length, 2, 'on forgetAll and panic');
});

test('a station, channel or the list playing goes to a TV only straight, never through Tor or with a key', () => {
  const play = read('lib/collection-play.ts');
  assert.match(play, /liveLink = !viaTor && !live\.headers \? \{ url: live\.url, mime: live\.mime, video \} : null;/);
  assert.match(play, /if \(station\) return liveLink && ids\[0\] \? \{ kind: 'link', \.\.\.liveLink, id: ids\[0\] \} : null;/);
  // Locking and panic drop the files' keys kept for a TV.
  assert.equal(play.match(/\n\s+listItems = \[\];\n\s+liveLink = null;\n/g)?.length, 2);
  const sheet = read('components/cast-sheet.tsx');
  // Passed on by this phone (#260, CastLive.kt): the TV is never told the link.
  assert.match(sheet, /t\('This phone fetches this station or channel straight from the internet and passes it on to the TV: the station sees the IP address of this Wi-Fi\. The TV is never told its link\.'\)/);
  assert.match(sheet, /await castLinkTo\(what\.url, what\.mime, what\.video, tv\)/);
  // From a player screen a file is given only when it is all here.
  assert.match(sheet, /if \(what\.kind === 'file' && !whenHere && \(await itemsWhole\(\[what\.item\]\)\.catch\(\(\) => \[\]\)\)\.length === 0\) \{/);
  for (const screen of ['components/collection-now-playing.tsx', 'components/collection-player.tsx']) {
    const source = read(screen);
    assert.match(source, /canCast\(\) \? castableAt\(state\.index\) : null;/, screen);
    assert.match(source, /<CastSheet what=\{casting\} onClose=\{\(\) => setCasting\(null\)\} onPlays=\{\(\) => void pausePlaying\(\)\} \/>/, screen);
  }
  const cast = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/Cast.kt');
  assert.match(cast, /if \(!Regex\("\^https\?:\/\/\[\^\\\\s<>\\"\]\+\$"\)\.matches\(link\)\) return "refused"/);
});

test('the guide says it in every language, with the warning', () => {
  const said: [string, string][] = [
    ['en', 'The TV gets the file decrypted'],
    ['el', 'Η τηλεόραση παίρνει το αρχείο αποκρυπτογραφημένο'],
    ['de', 'Der Fernseher bekommt die Datei entschlüsselt'],
    ['es', 'La tele recibe el archivo descifrado'],
    ['fr', 'La télé reçoit le fichier déchiffré'],
    ['it', 'La TV riceve il file decifrato'],
    ['pt', 'A TV recebe o arquivo descriptografado'],
    ['sh', 'Televizor dobija datoteku nešifrovanu'],
  ];
  for (const [lang, words] of said) assert.ok(read(`guide/${lang}.ts`).includes(words), lang);
  const straight: [string, string][] = [
    ['en', 'not through Tor or the VPN of Erevos'],
    ['el', 'όχι μέσα από Tor ή το VPN του Erevos'],
    ['de', 'nicht über Tor oder das VPN von Erevos'],
    ['es', 'no por Tor ni por la VPN de Erevos'],
    ['fr', 'pas par Tor ni par le VPN d’Erevos'],
    ['it', 'non da Tor né dalla VPN di Erevos'],
    ['pt', 'não pelo Tor nem pela VPN do Erevos'],
    ['sh', 'ne preko Tora niti VPN-a Erevosa'],
  ];
  for (const [lang, words] of straight) assert.ok(read(`guide/${lang}.ts`).includes(words), lang);
});

test('a station or channel is passed on by the phone, as TVs play it, and as the phone asks for it (#260)', () => {
  const cast = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/Cast.kt');
  // Looked at over the network before the lock; then a server of its own, of the live kind.
  assert.match(cast, /val live = CastLive\(link, mime\.lowercase\(\)\.contains\("mpegurl"\)\)\n\s+try \{\n\s+live\.prepare\(\)/);
  assert.match(cast, /LiveServer\(live, newToken\(\), InetAddress\.getByName\(tv\.host\), mine\)/);
  assert.match(cast, /if \(video\) "object\.item\.videoItem\.videoBroadcast" else "object\.item\.audioItem\.audioBroadcast"/);
  const live = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/CastLive.kt');
  // As Playing.kt asks: only "Erevos", no redirect from https to http.
  assert.match(live, /\.setUserAgent\("Erevos"\)\n\s+\.setAllowCrossProtocolRedirects\(false\)/);
  // No DRM, no SAMPLE-AES; sound in a list of its own is not taken.
  assert.match(live, /if \(media\.protectionSchemes != null \|\| media\.segments\.any \{ it\.drmInitData != null \}\) throw Unplayable\(\)/);
  assert.match(live, /it\.audioGroupId == null \|\| it\.audioGroupId !in separate/);
  // Everything it fetches has a limit.
  assert.match(live, /if \(out\.size\(\) \+ n > most\) throw IOException\("Too large"\)/);
});

test('a video a TV may not play is made over first, encrypted at once, and deleted (#260)', () => {
  const convert = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/CastConvert.kt');
  assert.match(convert, /\.setVideoMimeType\(MimeTypes\.VIDEO_H264\)\n\s+\.setAudioMimeType\(MimeTypes\.AUDIO_AAC\)/);
  assert.match(convert, /\.setHdrMode\(Composition\.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL\)/);
  // The plain copy: encrypted with a new key as soon as it is whole, then deleted, whatever happened.
  assert.match(convert, /Sealer\(chunks\(context\)\)\.seal\(input, plain\.length\(\), cancelled = cancelled\)/);
  assert.match(convert, /\} finally \{\n\s+plain\.delete\(\)/);
  const module = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/ErevosCollectionModule.kt');
  assert.match(module, /return Cast\.start\(CastConvert\.chunks\(app\), made, "video\/mp4", id, gone = \{ CastConvert\.clean\(app\) \}, wanted = wanted\)/);
  // Locking and panic stop it too, and no cancel is lost between the steps: a ticket taken as the
  // give begins, asked before it is made over, while it is, and before the TV is given anything.
  assert.match(module, /private fun castStop\(\) \{\n\s+CastConvert\.cancel\(\)/);
  assert.match(module, /AsyncFunction\("castStart"\) \{ file: Map<String, Any\?>, mime: String, id: String ->\n\s+val ticket = CastConvert\.ticket\(\)/);
  assert.match(module, /AsyncFunction\("castLink"\) \{[^\n]*->\n\s+val ticket = CastConvert\.ticket\(\)\n\s+Cast\.startLink\(link, mime, video, id\) \{ CastConvert\.stillWanted\(ticket\) \}/);
  assert.doesNotMatch(convert, /cancelled = false/);
  assert.match(convert, /val cancelled = \{ !stillWanted\(ticket\) \}\n\s+if \(cancelled\(\)\) return null/);
  const cast = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/Cast.kt');
  assert.match(cast, /stop\(\)\n\s+\/\/ Cancelled meanwhile \(locked, the sheet closed\): not given\.\n\s+if \(!wanted\(\)\) return "cancelled"\.also \{ file\.close\(\); gone\(\) \}/);
  assert.match(cast, /if \(!wanted\(\)\) return "cancelled"\n/);
  // The guide says the whole video is unencrypted in the cache while it is made.
  assert.ok(read('guide/en.ts').includes("the whole video is unencrypted in Erevos's own cache"));
  assert.ok(read('guide/el.ts').includes('ολόκληρο το βίντεο βρίσκεται ακρυπτογράφητο'));
  // What is left goes as Erevos starts.
  assert.match(read('lib/camera-cache.ts'), /new Directory\(Paths\.cache, CAST_FOLDER\)/);
});

