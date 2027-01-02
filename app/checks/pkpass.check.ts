// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Passes in the Collection (.pkpass, .pkpasses), as Apple Wallet and FossWallet keep them: read in
// memory only, each size held small (lib/pkpass.ts), shown as a card with its barcode
// (components/collection-pass.tsx, lib/collection-pass.ts), and updated from the pass's own web
// service only through Tor, or straight when the owner asks once Tor did not get there, never while
// the space sends everything through Tor; what comes is kept only if it is the same pass.
// Run with: npm run check
/// <reference types="node" />
process.env.TZ = 'UTC';

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { strToU8, zipSync, type Zippable } from 'fflate';

import { bytesSource } from '../lib/attachments';
import { barcodePicture, fetchPassUpdate, keepEachPass, keepPassUpdate, passStraightAllowed, PassTorError } from '../lib/collection-pass';
import { fileLook } from '../lib/collection-view';
import { randomBytes } from '../lib/crypto';
import {
  barcodeBytes,
  isPassesFile,
  isPassFile,
  MOST_PASS,
  PASS_MIME,
  passColor,
  PassError,
  passOver,
  passStrings,
  passUpdateOf,
  passUpdateRequest,
  readPass,
  readPasses,
  sameCard,
} from '../lib/pkpass';
import { setThroughTor } from '../lib/relay';
import { addToCollection, loadCollection, openItem, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { setCurrentSpace } from '../lock/keys';
import { blobs, files } from './files-memory';
import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const t = (name: string, fn: () => Promise<void> | void) =>
  test(name, async () => {
    files.clear();
    blobs.clear();
    setCurrentSpace(null);
    setThroughTor('off');
    await fn();
  });

const place = (): CollectionPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });

const PNG = (n: number) => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array.from({ length: n }, (_, i) => i & 0xff)]);
const TOKEN = 'vxwxd7J8AlNNFPS8k0a0FfUFtq0ewzFdc';

// UTF-16 as Apple's tools write a .strings file: little-endian, with its byte order mark.
function utf16(text: string, bom = true): Uint8Array {
  const out = new Uint8Array((bom ? 2 : 0) + text.length * 2);
  let at = 0;
  if (bom) {
    out[0] = 0xff;
    out[1] = 0xfe;
    at = 2;
  }
  for (let i = 0; i < text.length; i++, at += 2) {
    out[at] = text.charCodeAt(i) & 0xff;
    out[at + 1] = text.charCodeAt(i) >> 8;
  }
  return out;
}

type Json = Record<string, unknown>;

const boarding = (over: Json = {}): Json => ({
  formatVersion: 1,
  passTypeIdentifier: 'pass.com.example.air',
  serialNumber: 'A1B2/C3',
  teamIdentifier: 'TEAM',
  organizationName: 'airline',
  description: 'Boarding pass',
  logoText: 'Example Air',
  backgroundColor: 'rgb(12, 34, 56)',
  foregroundColor: 'rgb(255, 255, 255)',
  labelColor: '#AbC',
  webServiceURL: 'https://Passes.Example.com/api//',
  authenticationToken: TOKEN,
  expirationDate: '2026-12-31T23:00:00+01:00',
  barcodes: [
    { format: 'PKBarcodeFormatSomethingElse', message: 'nope', messageEncoding: 'iso-8859-1' },
    { format: 'PKBarcodeFormatAztec', message: 'M1DOE/JOHN E ABC123', messageEncoding: 'iso-8859-1', altText: 'ABC123' },
  ],
  barcode: { format: 'PKBarcodeFormatQR', message: 'old', messageEncoding: 'iso-8859-1' },
  boardingPass: {
    transitType: 'PKTransitTypeAir',
    headerFields: [{ key: 'gate', label: 'gate', value: 'B12' }],
    primaryFields: [
      { key: 'from', label: 'Athens', value: 'ATH' },
      { key: 'to', label: 'Berlin', value: 'BER' },
    ],
    secondaryFields: [
      { key: 'boards', label: 'boards', value: '2026-12-01T10:30:00+02:00', dateStyle: 'PKDateStyleNone', timeStyle: 'PKDateStyleShort', ignoresTimeZone: true },
      { key: 'departs', label: 'departs', value: '2026-12-01T10:30:00+02:00', dateStyle: 'PKDateStyleNone', timeStyle: 'PKDateStyleShort' },
    ],
    auxiliaryFields: [
      { key: 'price', label: 'price', value: 12.5, currencyCode: 'EUR' },
      { key: 'empty', label: 'nothing', value: '' },
    ],
    backFields: [{ key: 'terms', label: 'terms', value: 'Be at the gate\n30 minutes before.' }],
  },
  ...over,
});

function passZip(json: Json | string = boarding(), more: Zippable = {}): Uint8Array {
  return zipSync({
    'pass.json': strToU8(typeof json === 'string' ? json : JSON.stringify(json)),
    'logo.png': PNG(10),
    'logo@2x.png': PNG(20),
    'strip.png': strToU8('not a picture'),
    'en.lproj/pass.strings': utf16('/* English */\n"airline" = "Example Airlines";\n"gate" = "Gate";\n"Boarding pass" = "Boarding pass to \\"Berlin\\"";\n'),
    'de.lproj/pass.strings': strToU8('"airline" = "Beispiel-Fluglinie"; // German\n"gate" = "Flugsteig";\n"broken" "line";\n"departs" = "Abflug";\n'),
    'hr.lproj/pass.strings': strToU8('"gate" = "Izlaz";\n'),
    'de.lproj/logo@2x.png': PNG(30),
    ...more,
  });
}

// The zip's central directory entry of `name`: where its sizes are, to make it say other than it holds.
function centralOf(zip: Uint8Array, name: string): number {
  const wanted = strToU8(name);
  for (let at = zip.length - 46; at >= 0; at--) {
    if (zip[at] !== 0x50 || zip[at + 1] !== 0x4b || zip[at + 2] !== 0x01 || zip[at + 3] !== 0x02) continue;
    const length = zip[at + 28] | (zip[at + 29] << 8);
    if (length === wanted.length && wanted.every((b, i) => zip[at + 46 + i] === b)) return at;
  }
  throw new Error(`no ${name}`);
}

function saySize(zip: Uint8Array, name: string, size: number): Uint8Array {
  const out = zip.slice();
  const at = centralOf(out, name) + 24;
  new DataView(out.buffer).setUint32(at, size, true);
  return out;
}

const fileItem = (name: string, mime: string): CollectionItem =>
  ({ id: 'x', file: { name, mime, kind: 'file', size: 1, id: 'f', key: '', chunk: 1, count: 1 }, folder: '', added: 0, at: 0 }) as unknown as CollectionItem;

t('a pass is known by its ending or its type, and shows as a pass, not as an archive', () => {
  assert.ok(isPassFile('Flight.PKPASS', 'application/octet-stream'));
  assert.ok(isPassFile('ticket', `${PASS_MIME}; charset=binary`));
  assert.ok(!isPassFile('ticket.pkpasses', 'application/zip'));
  assert.ok(isPassesFile('Trip.pkpasses', 'application/zip'));
  assert.ok(isPassesFile('trip', 'application/vnd.apple.pkpasses'));
  assert.equal(fileLook(fileItem('boarding.pkpass', 'application/zip')), 'pass');
  assert.equal(fileLook(fileItem('trip.pkpasses', 'application/octet-stream')), 'pass');
  assert.equal(fileLook(fileItem('photos.zip', 'application/zip')), 'archive');
});

t('a pass reads in the app’s language, else in English: its words, colours, fields, barcode and pictures', async () => {
  const pass = await readPass(passZip(), 'en');
  assert.equal(pass.style, 'boardingPass');
  assert.equal(pass.transit, 'PKTransitTypeAir');
  assert.equal(pass.typeId, 'pass.com.example.air');
  assert.equal(pass.serial, 'A1B2/C3');
  assert.equal(pass.organization, 'Example Airlines');
  assert.equal(pass.description, 'Boarding pass to "Berlin"');
  assert.deepEqual(pass.colors, { background: '#0c2238', foreground: '#ffffff', label: '#aabbcc' });
  assert.deepEqual(pass.header, [{ key: 'gate', label: 'Gate', value: 'B12' }]);
  assert.deepEqual(
    pass.primary.map((f) => f.value),
    ['ATH', 'BER'],
  );
  // As written, whatever the zone, where the pass says so; else in this device's zone (UTC here).
  assert.match(pass.secondary[0].value, /10:30/);
  assert.match(pass.secondary[1].value, /08:30/);
  assert.match(pass.auxiliary[0].value, /12\.50/);
  assert.equal(pass.auxiliary.length, 1, 'a field with no value is left out');
  assert.equal(pass.back[0].value, 'Be at the gate\n30 minutes before.');
  // The first barcode of a kind drawn here, of `barcodes` before the old `barcode`.
  assert.deepEqual(pass.barcode, { format: 'aztec', message: 'M1DOE/JOHN E ABC123', encoding: 'latin1', alt: 'ABC123' });
  // The larger picture, a PNG only.
  assert.deepEqual(pass.pictures.logo, PNG(20));
  assert.equal(pass.pictures.strip, undefined);
  assert.equal(pass.expires, Date.parse('2026-12-31T22:00:00Z'));
  assert.deepEqual(pass.update, { url: 'https://passes.example.com/api', token: TOKEN });

  const de = await readPass(passZip(), 'de');
  assert.equal(de.organization, 'Beispiel-Fluglinie');
  assert.equal(de.header[0].label, 'Flugsteig');
  assert.equal(de.secondary[1].label, 'Abflug', 'a line not as such a file is written is passed over, and the next read');
  assert.deepEqual(de.pictures.logo, PNG(30), 'a picture of its language before its own');
  assert.equal((await readPass(passZip(), 'sh')).header[0].label, 'Izlaz');
  assert.equal((await readPass(passZip(), 'el')).organization, 'Example Airlines');
});

t('a pass.strings file reads as UTF-16 or UTF-8, its comments and escapes as Apple writes them', () => {
  const words = passStrings(utf16('"a" = "b";\n/* c */ "tab" = "1\\t2";\n"e" = "caf\\U00e9";', false));
  assert.equal(words.get('a'), 'b');
  assert.equal(words.get('tab'), '1\t2');
  assert.equal(words.get('e'), 'café');
  const plain = passStrings(strToU8('﻿"x" = "ü";\n// done\n"y"="z";'));
  assert.equal(plain.get('x'), 'ü');
  assert.equal(plain.get('y'), 'z');
});

t('colours, a barcode’s bytes and when a pass is over', () => {
  assert.equal(passColor('rgb(255, 0, 10)'), '#ff000a');
  assert.equal(passColor('rgba(1,2,3,0.5)'), '#010203');
  assert.equal(passColor('rgb(300, 0, 0)'), '#ff0000');
  assert.equal(passColor('#ABCDEF'), '#abcdef');
  assert.equal(passColor('red'), null);
  assert.equal(passColor(12), null);
  assert.deepEqual([...barcodeBytes({ message: 'é', encoding: 'latin1' })], [0xe9]);
  assert.deepEqual([...barcodeBytes({ message: 'é', encoding: 'utf8' })], [0xc3, 0xa9]);
  assert.equal(passOver({ expires: null, voided: true }), true);
  assert.equal(passOver({ expires: 1000, voided: false }, 2000), true);
  assert.equal(passOver({ expires: 3000, voided: false }, 2000), false);
  assert.equal(passOver({ expires: null, voided: false }), false);
});

t('a barcode goes as UTF-8 when it says so, or holds a letter Latin-1 has not; one past its size, or of no kind drawn here, is none', async () => {
  const one = async (barcode: Json) => (await readPass(passZip(boarding({ barcodes: [barcode], barcode: undefined })), 'en')).barcode;
  assert.equal((await one({ format: 'PKBarcodeFormatQR', message: 'x', messageEncoding: 'utf-8' }))?.encoding, 'utf8');
  assert.equal((await one({ format: 'PKBarcodeFormatPDF417', message: '20 €' }))?.encoding, 'utf8');
  assert.equal((await one({ format: 'PKBarcodeFormatCode128', message: 'café', messageEncoding: 'iso-8859-1' }))?.encoding, 'latin1');
  assert.equal(await one({ format: 'PKBarcodeFormatQR', message: 'x'.repeat(4001) }), null);
  assert.equal(await one({ format: 'PKBarcodeFormatEAN13', message: '123' }), null);
});

t('its web service is asked only at https, at a host by its name and not a local one, with a key as Apple’s', () => {
  const asked = (webServiceURL: string, authenticationToken = TOKEN) => passUpdateOf({ webServiceURL, authenticationToken });
  assert.deepEqual(asked('https://example.com/passes/'), { url: 'https://example.com/passes', token: TOKEN });
  assert.deepEqual(asked('https://pass.example.com:8443'), { url: 'https://pass.example.com:8443', token: TOKEN });
  for (const refused of [
    'http://example.com/passes',
    'https://192.168.1.10/passes',
    'https://[::1]/passes',
    'https://localhost/passes',
    'https://printer.local/passes',
    'https://nas.lan/passes',
    'https://router/passes',
    'https://user:secret@example.com/passes',
    'https://example.com/passes?x=1',
    'https://example.com/passes#x',
    'ftp://example.com/passes',
    `https://example.com/${'a'.repeat(2100)}`,
  ]) {
    assert.equal(asked(refused), null, refused);
  }
  assert.equal(asked('https://example.com/passes', 'short'), null);
  assert.equal(asked('https://example.com/passes', 'has a space in it, sixteen+'), null);
  assert.equal(asked('https://example.com/passes', 'x'.repeat(513)), null);
  assert.equal(passUpdateOf({ webServiceURL: 'https://example.com/passes' }), null);

  const request = passUpdateRequest({ update: { url: 'https://example.com/passes', token: TOKEN }, typeId: 'pass.com.example', serial: 'A1B2/C3 4' });
  assert.deepEqual(request, {
    url: 'https://example.com/passes/v1/passes/pass.com.example/A1B2%2FC3%204',
    headers: { Authorization: `ApplePass ${TOKEN}`, Accept: `${PASS_MIME}, */*` },
  });
  assert.equal(passUpdateRequest({ update: null, typeId: 'a', serial: 'b' }), null);
  assert.ok(sameCard({ typeId: 'a', serial: 'b' }, { typeId: 'a', serial: 'b' }));
  assert.ok(!sameCard({ typeId: 'a', serial: 'b' }, { typeId: 'a', serial: 'c' }));
});

t('a file that is not a pass, or says other than it holds, opens nothing, and costs little', async () => {
  const refused = async (zip: Uint8Array, why: string) => assert.rejects(readPass(zip, 'en'), PassError, why);
  await refused(strToU8('not a zip at all'), 'not a zip');
  await refused(zipSync({ 'other.json': strToU8('{}') }), 'no pass.json');
  await refused(passZip('[1, 2]'), 'pass.json not an object');
  await refused(passZip(boarding({ boardingPass: undefined })), 'no style');
  await refused(passZip(boarding({ serialNumber: '' })), 'no serial number');
  await refused(saySize(passZip(), 'pass.json', 10), 'unpacks to more than it says');
  await refused(saySize(passZip(), 'pass.json', 200_000), 'unpacks to less than it says');
  // A pass.json past 512 KB, however small it is packed, is never unpacked.
  await refused(passZip(`{"a": "${' '.repeat(600 * 1024)}"}`), 'pass.json too large');
  const tooLarge = new Uint8Array(MOST_PASS + 1);
  await assert.rejects(readPass(tooLarge, 'en'), (error: unknown) => error instanceof PassError && /10 MB/.test(error.message));
  // A comma before a closing bracket, as some issuers leave, is taken as Wallet takes it.
  const json = JSON.stringify(boarding()).replace(/\]\}$/, '],}').replace(/"B12"\}/, '"B12",}');
  assert.equal((await readPass(passZip(json), 'en')).header[0].value, 'B12');
  // A picture past its size is left out; the pass still opens.
  const big = await readPass(passZip(boarding(), { 'logo@2x.png': PNG(1024 * 1024 + 10), 'de.lproj/logo@2x.png': PNG(1) }), 'en');
  assert.deepEqual(big.pictures.logo, PNG(10));
});

t('a .pkpasses gives its passes, at most ten and 10 MB all told, its hidden folders left out', async () => {
  const two = zipSync({ 'a.pkpass': passZip(), 'trip/b.pkpass': passZip(boarding({ serialNumber: 'B' })), '__MACOSX/._a.pkpass': strToU8('x'), 'readme.txt': strToU8('hi') }, { level: 0 });
  const passes = await readPasses(two);
  assert.deepEqual(
    passes.map((p) => p.name),
    ['a.pkpass', 'b.pkpass'],
  );
  assert.equal((await readPass(passes[1].bytes, 'en')).serial, 'B');
  await assert.rejects(readPasses(zipSync({ 'readme.txt': strToU8('hi') })), PassError);
  const eleven: Zippable = {};
  for (let i = 0; i < 11; i++) eleven[`${i}.pkpass`] = passZip();
  await assert.rejects(readPasses(zipSync(eleven, { level: 0 })), PassError);
  await assert.rejects(readPasses(saySize(two, 'a.pkpass', MOST_PASS)), PassError);
});

t('a QR code is drawn here everywhere; the others only where the phone draws them', async () => {
  const qr = await barcodePicture({ format: 'qr', message: 'M1DOE/JOHN', encoding: 'latin1', alt: '' }, 300);
  assert.ok(qr);
  assert.deepEqual([...qr.png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(qr.width > 50 && qr.width <= 300 && qr.width === qr.height);
  // No native barcodes under Node, as on a computer or in a browser: the screen shows the text.
  assert.equal(await barcodePicture({ format: 'aztec', message: 'x', encoding: 'latin1', alt: '' }, 300), null);
});

t('the update goes only through Tor; straight only when asked, never with everything through Tor; what comes is kept only if it is the same pass', async () => {
  const kept = passZip();
  const pass = await readPass(kept, 'en');
  const newer = passZip(boarding({ boardingPass: { ...(boarding().boardingPass as Json), headerFields: [{ key: 'gate', label: 'gate', value: 'C7' }] } }));
  const other = passZip(boarding({ serialNumber: 'someone else' }));
  const realFetch = globalThis.fetch;
  const asked: { url: string; headers: Record<string, string> }[] = [];
  let answer: () => Response = () => new Response(newer as BodyInit, { status: 200 });
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    asked.push({ url: String(url), headers: { ...(init?.headers as Record<string, string>) } });
    return answer();
  }) as typeof fetch;
  try {
    // This build has no Tor for requests (as Node): through Tor nothing goes, and nothing straight instead.
    await assert.rejects(fetchPassUpdate(pass, kept, false), PassTorError);
    assert.equal(asked.length, 0);

    const got = await fetchPassUpdate(pass, kept, true);
    assert.equal(got.kind, 'new');
    assert.equal(got.kind === 'new' && got.pass.header[0].value, 'C7');
    assert.deepEqual(asked[0], { url: 'https://passes.example.com/api/v1/passes/pass.com.example.air/A1B2%2FC3', headers: { Authorization: `ApplePass ${TOKEN}`, Accept: `${PASS_MIME}, */*` } });

    answer = () => new Response(kept as BodyInit, { status: 200 });
    assert.deepEqual(await fetchPassUpdate(pass, kept, true), { kind: 'same' });
    answer = () => new Response(null, { status: 304 });
    assert.deepEqual(await fetchPassUpdate(pass, kept, true), { kind: 'same' });
    const said = async (status: number, body: Uint8Array | null, words: RegExp) => {
      answer = () => new Response(body as BodyInit | null, { status });
      await assert.rejects(fetchPassUpdate(pass, kept, true), (error: unknown) => error instanceof PassError && words.test(error.message));
    };
    await said(200, other, /not this pass/);
    await said(200, strToU8('<html>'), /not this pass/);
    await said(401, null, /refused/);
    await said(403, null, /refused/);
    await said(404, null, /no longer has/);
    await said(410, null, /no longer has/);
    await said(500, null, /500/);

    // With everything through Tor, no Straight is offered, and none goes should it be asked.
    assert.equal(passStraightAllowed(), true);
    setThroughTor('all');
    assert.equal(passStraightAllowed(), false);
    const before = asked.length;
    await assert.rejects(fetchPassUpdate(pass, kept, true), PassError);
    assert.equal(asked.length, before);
  } finally {
    globalThis.fetch = realFetch;
    setThroughTor('off');
  }
  await assert.rejects(fetchPassUpdate({ ...pass, update: null }, kept, true), PassError);
});

t('a newer version takes the old one’s place: next to it, then the old deleted, with the name it had', async () => {
  const p = place();
  const old = await addToCollection(p, bytesSource(passZip()), { name: 'Flight.pkpass', mime: PASS_MIME, kind: 'file' });
  const other = await addToCollection(p, bytesSource(strToU8('x')), { name: 'notes.txt', mime: 'text/plain', kind: 'file' });
  const newer = passZip(boarding({ description: 'newer' }));
  const made = await keepPassUpdate(p, old, newer);
  const c = await loadCollection(p);
  assert.deepEqual(c.items.map((i) => i.id).sort(), [made.id, other.id].sort());
  assert.equal(made.file.name, 'Flight.pkpass');
  assert.equal(c.items.find((i) => i.id === made.id)?.file.name, 'Flight.pkpass');
  assert.equal(c.items.find((i) => i.id === made.id)?.file.mime, PASS_MIME);
  const opened = await openItem(made);
  assert.deepEqual(opened, newer);

  const passes = [
    { name: 'a.pkpass', bytes: passZip() },
    { name: 'b.pkpass', bytes: passZip(boarding({ serialNumber: 'B' })) },
  ];
  assert.equal(await keepEachPass(p, other, passes), 2);
  const names = (await loadCollection(p)).items.map((i) => i.file.name).sort();
  assert.deepEqual(names, ['Flight.pkpass', 'a.pkpass', 'b.pkpass', 'notes.txt']);
});

t('the screen: a pass opens as a card, Straight only after Tor did not get there and only where allowed', () => {
  const viewer = read('components/collection-viewer.tsx');
  assert.match(viewer, /if \(look === 'pass'\) \{\s*return <CollectionPass item=\{item\} place=\{place\}/);
  const screen = read('components/collection-pass.tsx');
  assert.match(screen, /error instanceof PassTorError && passStraightAllowed\(\)\) \{\s*setStraight\(true\);/);
  assert.match(screen, /\{straight \? \(\s*<>\s*<Button title=\{t\('Straight'\)\}[^>]*onPress=\{\(\) => void update\(true\)\}/);
  assert.match(screen, /onPress=\{\(\) => void update\(false\)\}/);
  // Nothing of a pass is written out, nor any of its links followed.
  assert.doesNotMatch(screen, /Linking|openURL|writeFile|saveTo/);
  const asking = read('lib/collection-pass.ts');
  assert.match(asking, /straight \? await straightRequest\('GET', asked\.url, asked\.headers, undefined, MOST_PASS\) : await cloudRequest\('GET', asked\.url, asked\.headers, undefined, MOST_PASS, true\)/);
  assert.match(asking, /export const passStraightAllowed = \(\): boolean => !throughTor\(\);/);
  assert.match(asking, /const TOR_TURNED_AWAY = new Set\(\[403, 429, 503\]\);/);
  assert.match(asking, /if \(!straight && TOR_TURNED_AWAY\.has\(answer\.status\)\) throw new PassTorError/);
  assert.match(asking, /if \(!sameCard\(pass, next\)\) throw new PassError/);
  // The pass's own file fetches nothing.
  assert.doesNotMatch(read('lib/pkpass.ts'), /fetch\(|cloudRequest|Http\b/);
  const http = read('lib/net-http.ts');
  assert.match(http, /export const straightHttp: Http = async \(method, url, headers, body, most = HTTP_MOST, watch\) => \{\s*if \(throughTor\(\)\) throw new AllThroughTorError\(\);\s*return straight\(/);
  assert.match(read('lib/backup-http.web.ts'), /export async function straightRequest\([^)]*\): Promise<HttpAnswer> \{\s*if \(throughTor\(\)\) throw new AllThroughTorError\(\);/);
});

t('the phone draws with ZXing the kinds of a pass and of a card, all but QR codes, and nothing else; and reads each of them, QR codes too, from a photo', () => {
  const kotlin = read('modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/Barcodes.kt');
  const drawn = ['"aztec" to BarcodeFormat.AZTEC', '"pdf417" to BarcodeFormat.PDF_417', '"code128" to BarcodeFormat.CODE_128', '"datamatrix" to BarcodeFormat.DATA_MATRIX', '"code39" to BarcodeFormat.CODE_39', '"code93" to BarcodeFormat.CODE_93', '"codabar" to BarcodeFormat.CODABAR', '"ean13" to BarcodeFormat.EAN_13', '"ean8" to BarcodeFormat.EAN_8', '"upca" to BarcodeFormat.UPC_A', '"upce" to BarcodeFormat.UPC_E', '"itf" to BarcodeFormat.ITF'];
  for (const kind of drawn) assert.ok(kotlin.includes(kind), kind);
  assert.equal((kotlin.match(/" to BarcodeFormat\./g) ?? []).length, drawn.length);
  // QR codes only by their name, for what is read.
  assert.match(kotlin, /\+ \(BarcodeFormat\.QR_CODE to "qr"\)/);
  assert.match(kotlin, /val kind = KINDS\[format\] \?: throw IllegalArgumentException/);
  assert.match(kotlin, /EncodeHintType\.MARGIN to 0/);
  // What a card's photo is read for: every kind drawn, and QR codes; a Codabar as it prints, with its start and end.
  const reader = read('modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/BarcodeReader.kt');
  for (const kind of ['QR_CODE', 'AZTEC', 'PDF_417', 'DATA_MATRIX', 'CODE_128', 'CODE_39', 'CODE_93', 'CODABAR', 'EAN_13', 'EAN_8', 'UPC_A', 'UPC_E', 'ITF']) assert.ok(reader.includes(`BarcodeFormat.${kind},`), kind);
  assert.match(reader, /DecodeHintType\.RETURN_CODABAR_START_END to true/);
  const module = read('modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/ErevosContactsModule.kt');
  assert.match(module, /AsyncFunction\("barcodeRows"\) \{ format: String, text: String, charset: String -> Barcodes\.rows\(format, text, charset\) \}/);
  assert.match(module, /AsyncFunction\("readBarcode"\) \{ uri: String -> QrReader\.readAny\(context\(\), uri\) \}/);
  assert.match(read('modules/erevos-contacts/android/build.gradle'), /implementation 'com\.google\.zxing:core:3\.5\.3'/);
});

t('a card’s photos are taken with Erevos’s own camera, into memory: no camera app of the phone, no file, nothing kept but in the card', () => {
  const photos = read('lib/collection-card-photo.ts');
  // No other app takes them; the phone's photos are only picked.
  assert.doesNotMatch(photos, /launchCameraAsync|requestCameraPermissionsAsync/);
  assert.match(photos, /export const CAN_TAKE_CARD_PHOTO = cameraView\(\) !== null && !!collectionNative\?\.photoAtMost;/);
  // A side is drawn smaller in memory and read there, the barcode alone read and let go; the photo as taken is zeroed.
  const side = photos.slice(photos.indexOf('export async function cardSideOf('));
  assert.match(side, /drawn = await collectionNative\.photoAtMost\(bytes, PHOTO_SIDE, PHOTO_QUALITY\);/);
  assert.match(side, /barcode: await barcodeIn\(side\)/);
  assert.match(side, /\} finally \{\s*bytes\.fill\(0\);/);
  assert.doesNotMatch(side, /File\(|Paths|ImageManipulator|saveAsync|thumbOf/);
  const barcode = photos.slice(photos.indexOf('export async function barcodeInPhoto('), photos.indexOf('export async function takeCardSide('));
  assert.match(barcode, /return \(await barcodeIn\(bytes\)\) \?\? 'none';\s*\} finally \{\s*bytes\.fill\(0\);/);
  assert.doesNotMatch(barcode, /File\(|Paths|ImageManipulator|saveAsync/);
  // The maker opens Erevos's camera, which hands each photo over and keeps nothing of it: no Collection, no copies.
  const maker = read('components/card-maker.tsx');
  assert.match(maker, /<ErevosCamera\s+visible=\{visible && shooting !== null\}\s+place=\{null\}\s+folder=""/);
  assert.match(maker, /onPhoto: photographed,/);
  assert.match(maker, /if \(shot === 'barcode'\) await readNumber\(\(\) => barcodeInPhoto\(photo\)\);\s*else if \(shot\) await takeSide\(shot, \(\) => cardSideOf\(photo\)\);/);
  const camera = read('components/erevos-camera.tsx');
  assert.match(camera, /if \(handOver\) await handOver\.onPhoto\(photo\);\s*else if \(sealTo\) await dropPicture/);
  assert.match(camera, /const modes: Mode\[\] = handOver \? \['photo'\] :/);
  // On the phone, read and drawn in memory, never written.
  const reader = read('modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/QrReader.kt');
  const inMemory = reader.slice(reader.indexOf('private fun pixelsIn('), reader.indexOf('private fun pixelsOf(bitmap'));
  assert.match(inMemory, /BitmapFactory\.decodeByteArray\(photo, 0, photo\.size, options\)/);
  assert.doesNotMatch(inMemory, /File|cacheDir|openInputStream|write/);
  assert.match(read('modules/erevos-contacts/android/src/main/java/expo/modules/erevoscontacts/ErevosContactsModule.kt'), /AsyncFunction\("readBarcodeIn"\) \{ photo: ByteArray -> QrReader\.readAnyIn\(photo\) \}/);
  const clean = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/CleanPhoto.kt');
  const atMost = clean.slice(clean.indexOf('fun atMost('), clean.indexOf('private fun thumbOf('));
  assert.match(atMost, /BitmapFactory\.decodeByteArray\(jpeg, 0, jpeg\.size, options\)/);
  assert.doesNotMatch(atMost, /File|cacheDir|write/);
  assert.match(read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/ErevosCollectionModule.kt'), /AsyncFunction\("photoAtMost"\) \{ photo: ByteArray, most: Int, quality: Int ->\s*val clean = CleanPhoto\.atMost\(photo, most, quality\.coerceIn\(1, 100\)\)/);
});

t('while a barcode shows, Android keeps the screen on and at full brightness, on the window it is drawn in; not in the card maker, where nothing scans it', () => {
  const light = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/PassLight.kt');
  assert.match(light, /override fun onAttachedToWindow\(\) \{\s*super\.onAttachedToWindow\(\)\s*keepScreenOn = true/);
  assert.match(light, /if \(count == 0\) bright\(root, WindowManager\.LayoutParams\.BRIGHTNESS_OVERRIDE_FULL\)/);
  assert.match(light, /shown\.remove\(root\)\s*bright\(root, WindowManager\.LayoutParams\.BRIGHTNESS_OVERRIDE_NONE\)/);
  assert.match(light, /keepScreenOn = false\s*super\.onDetachedFromWindow\(\)/);
  // The viewer is a window of its own (a Modal): its root view's own attributes, not the activity's window under it.
  assert.match(light, /val root = rootView/);
  assert.match(light, /val params = root\.layoutParams as\? WindowManager\.LayoutParams \?: return/);
  assert.match(light, /windows\.updateViewLayout\(root, params\)/);
  assert.doesNotMatch(light, /currentActivity|activity\.window|\.window\.attributes/);
  // The video stays the module's default view; the light is asked for by its name.
  const module = read('modules/erevos-collection/android/src/main/java/expo/modules/erevoscollection/ErevosCollectionModule.kt');
  assert.match(module, /View\(VideoView::class\) \{\}[\s\S]*View\(PassLight::class\) \{\}/);
  assert.match(read('modules/erevos-collection/index.ts'), /requireNativeViewManager<ViewProps>\('ErevosCollection', 'PassLight'\)/);
  const screen = read('components/collection-pass.tsx');
  assert.match(screen, /function BarcodeView\([^)]*light = true[^)]*\) \{\s*const Light = light \? collectionPassLight\(\) : null;/);
  assert.match(screen, /<View style=\{\[styles\.barcode, height \? styles\.bare : null\]\}>\s*\{Light \? <Light pointerEvents="none"/);
  // A card the owner made shows its barcode so too; the maker's preview leaves the screen as it is.
  assert.match(read('components/collection-card.tsx'), /<BarcodeView barcode=\{code\} width=\{[^}]+\} tall \/>/);
  assert.match(read('components/card-maker.tsx'), /<BarcodeView barcode=\{barcode\} width=\{[^}]+\} light=\{false\} \/>/);
  // Nor does the list of large cards: the screen brightens once a card is tapped.
  assert.match(read('components/card-list.tsx'), /<BarcodeView [^>]*light=\{false\} \/>/);
});
