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
  assert.match(sheet, /function close\(\) \{\n\s+if \(playing\.current\) void stop\(\);/);
  assert.match(sheet, /return \(\) => \{\n\s+if \(playing\.current\) \{\n\s+playing\.current = false;\n\s+void castStop\(\);/);
  // Its chunks all here before the TV is given it.
  assert.match(sheet, /if \(what\.kind === 'file' && whenHere && !\(await whenHere\(what\.item\)\)\) return;/);
  // It says it goes straight, not through Tor or the VPN, and when it stops.
  assert.match(sheet, /t\('It goes straight over the Wi-Fi, not through Tor or the VPN of Erevos\./);
});

test('only the TV chosen is answered, under a random path, told Erevos as the title; locking and panic stop it', () => {
  const cast = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/Cast.kt');
  assert.match(cast, /if \(socket\.inetAddress != tv \|\| busy\.get\(\) >= 4\)/);
  assert.match(cast, /val token = hex\(ByteArray\(16\)\.also \{ SecureRandom\(\)\.nextBytes\(it\) \}\)/);
  assert.match(cast, /<dc:title>Erevos<\/dc:title>/);
  // Pause and Play: no TV playing is "gone", else the TV's own answer, a success kept as one.
  for (const name of ['pause', 'resume']) {
    assert.match(cast, new RegExp(`fun ${name}\\(\\): String\\? \\{\\n\\s+val tv = playing \\?: return "gone"\\n\\s+return soap\\(tv, `), name);
  }
  assert.doesNotMatch(cast, /soap\([^\n]*\} \?: "gone"/);
  // A file whose server could not open is closed, its key zeroed.
  assert.match(cast, /\} catch \(_: Exception\) \{\n\s+file\.close\(\)\n\s+return "network"/);
  assert.match(cast, /MessageDigest\.isEqual\(path\[1\]\.toByteArray\(\), token\.toByteArray\(\)\)/);
  // Plain sockets, only to addresses of a network nearby.
  assert.match(cast, /if \(!isNearbyHost\(host\) \|\| port !in 1\.\.65535\) throw/);
  assert.doesNotMatch(cast, /HttpURLConnection|OkHttp|com\.google|gms/);
  // stop() closes the file, which zeroes its key.
  assert.match(cast, /synchronized\(open\) \{ open\.toList\(\) \}\.forEach \{ runCatching \{ it\.close\(\) \} \}\n\s+file\.close\(\)/);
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
  assert.match(sheet, /t\('The TV fetches this station or channel itself, straight from the internet/);
  // The link goes to the TV in the clear: the sheet says so, with any account in it.
  assert.match(sheet, /Erevos tells it only the link, which anyone on this Wi-Fi can read, with any user name or password in it\./);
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
