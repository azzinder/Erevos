// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Maps kept encrypted (lib/map-seal.ts): a map sealed in pieces as it downloads, read back from
// anywhere in it, a download cut short going on where it stopped, and a piece changed, moved, cut
// off, or read as another map's, or with another key, refused.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';

import { randomBytes } from '../lib/crypto';
import type { MapOffer } from '../lib/map-list';
import { CHUNK, chunkAt, fileKey, HEADER, MapSealError, newHeader, plainHeld, readHeader, SealedReader, sealedSize, sealFrom, TAG } from '../lib/map-seal';
import { FETCH_PIECE, MapCheckError, MapStore, OUTING_MAPS_KEPT, type MapDisk, type MapKeys } from '../lib/map-store';
import type { Http } from '../lib/net-http';
import { AreaError, areaBytes, planArea, squareAround } from '../lib/map-area';
import { MapFile, tileId, tileOf } from '../lib/pmtiles';
import { AUTO_MOST, AUTO_WAIT_MOST, autoPlan, autoWait, stillMissing } from '../lib/outing-maps';

// A map sealed as a download would seal it, in parts of `part` bytes (whole pieces).
function sealed(master: Uint8Array, id: string, map: Uint8Array, part = 4 * CHUNK) {
  const header = newHeader(map.length);
  const { size } = readHeader(header);
  const key = fileKey(master, header, id);
  const file = new Uint8Array(sealedSize(map.length));
  file.set(header, 0);
  for (let from = 0; from < map.length; from += part) {
    const { at, bytes } = sealFrom(key, size, from, map.subarray(from, Math.min(map.length, from + part)));
    file.set(bytes, at);
  }
  return { file, key, header };
}

// The last piece of the known answer below, as Node's own HKDF and AES-GCM make it (not lib/crypto.ts).
const KNOWN_LAST = 'fbee98da69d658f748ec48cdb8926cb437';

const reader = (file: Uint8Array, key: Uint8Array, size: number) => new SealedReader((at, length) => file.slice(at, at + length), key, size, 4);

test('a sealed map reads back as it was, from anywhere, and nothing of it shows unsealed', async () => {
  const master = randomBytes(32);
  for (const length of [1, CHUNK - 1, CHUNK, CHUNK + 1, 2 * CHUNK, 5 * CHUNK + 123]) {
    const map = randomBytes(length);
    const { file, key } = sealed(master, 'gr-evrytania', map);
    assert.equal(file.length, HEADER + length + Math.ceil(length / CHUNK) * TAG);
    const read = reader(file, key, length);
    assert.deepEqual(await read.bytes(0, length), map);
    if (length > 10) {
      for (const [at, n] of [[1, 3], [CHUNK - 2, 5], [length - 7, 50], [Math.floor(length / 2), CHUNK + 9]]) {
        assert.deepEqual(await read.bytes(at, n), map.slice(at, Math.min(length, at + n)), `${length} at ${at}`);
      }
      // No run of the map shows in the file.
      const plainPiece = Buffer.from(map.subarray(0, Math.min(32, length))).toString('hex');
      assert.ok(!Buffer.from(file).toString('hex').includes(plainPiece));
    }
  }
});

test('a download cut short goes on from its last whole piece', async () => {
  const master = randomBytes(32);
  const map = randomBytes(7 * CHUNK + 5);
  const { file, key } = sealed(master, 'x', map, 2 * CHUNK);
  const cut = file.slice(0, chunkAt(3) + 100);
  assert.equal(plainHeld(cut.length, map.length), 3 * CHUNK);
  const { at, bytes } = sealFrom(key, map.length, 3 * CHUNK, map.subarray(3 * CHUNK));
  const whole = new Uint8Array(sealedSize(map.length));
  whole.set(cut.subarray(0, chunkAt(3)), 0);
  whole.set(bytes, at);
  assert.deepEqual(await reader(whole, key, map.length).bytes(0, map.length), map);
  assert.throws(() => sealFrom(key, map.length, 100, map.subarray(100)), MapSealError);
});

test('a piece changed, moved, cut off, of another map or with another key is refused', async () => {
  const master = randomBytes(32);
  const map = randomBytes(3 * CHUNK + 10);
  const { file, key, header } = sealed(master, 'a', map);
  const changed = file.slice();
  changed[chunkAt(1) + 5] ^= 1;
  await assert.rejects(reader(changed, key, map.length).bytes(CHUNK, 10), MapSealError);
  // Pieces 0 and 1 swapped.
  const moved = file.slice();
  moved.set(file.subarray(chunkAt(1), chunkAt(2)), chunkAt(0));
  moved.set(file.subarray(chunkAt(0), chunkAt(1)), chunkAt(1));
  await assert.rejects(reader(moved, key, map.length).bytes(0, 10), MapSealError);
  // Cut at a whole piece and told it is the end: the last piece's mark is not there.
  await assert.rejects(reader(file.slice(0, chunkAt(3)), key, 3 * CHUNK).bytes(2 * CHUNK, 10), MapSealError);
  // The same file read as another map, or with another key.
  await assert.rejects(reader(file, fileKey(master, header, 'b'), map.length).bytes(0, 10), MapSealError);
  await assert.rejects(reader(file, fileKey(randomBytes(32), header, 'a'), map.length).bytes(0, 10), MapSealError);
  // A header changed (its version, salt or size) gives another key.
  const other = header.slice();
  other[5] = 1;
  assert.notDeepEqual(fileKey(master, other, 'a'), key);
  // No map of nothing.
  assert.throws(() => newHeader(0), MapSealError);
  // Each download has a salt, so a key of its own.
  assert.notDeepEqual(readHeader(newHeader(5)).salt, readHeader(newHeader(5)).salt);
  assert.throws(() => readHeader(new Uint8Array(HEADER)), MapSealError);
});

test('known answer: the same maps key, header and id seal the same bytes', () => {
  const master = new Uint8Array(32).fill(7);
  const header = new Uint8Array(HEADER);
  header.set([0x45, 0x56, 0x4d, 0x31, 1], 0);
  header.fill(9, 8, 24);
  new DataView(header.buffer).setBigUint64(24, BigInt(CHUNK + 1));
  const key = fileKey(master, header, 'gr');
  const map = new Uint8Array(CHUNK + 1).fill(3);
  const { bytes } = sealFrom(key, CHUNK + 1, 0, map);
  assert.equal(bytes.length, CHUNK + 1 + 2 * TAG);
  assert.equal(Buffer.from(sealFrom(key, CHUNK + 1, 0, map).bytes).toString('hex'), Buffer.from(bytes).toString('hex'));
  assert.equal(Buffer.from(key).toString('hex').length, 64);
  assert.equal(Buffer.from(bytes.subarray(CHUNK + TAG)).toString('hex'), KNOWN_LAST);
});

// The store (lib/map-store.ts) on files kept in memory, its key in a stand-in for the secure store.
function memoryDisk() {
  const files = new Map<string, Uint8Array>();
  const disk: MapDisk = {
    names: () => [...files.keys()],
    exists: (name) => files.has(name),
    size: (name) => files.get(name)?.length ?? 0,
    readText: (name) => (files.has(name) ? Buffer.from(files.get(name)!).toString('utf8') : null),
    writeText: (name, text) => void files.set(name, new Uint8Array(Buffer.from(text, 'utf8'))),
    readAt: (name, at, length) => files.get(name)!.slice(at, at + length),
    writeAt: (name, at, bytes) => {
      const was = files.get(name) ?? new Uint8Array(0);
      const next = new Uint8Array(Math.max(was.length, at + bytes.length));
      next.set(was, 0);
      next.set(bytes, at);
      files.set(name, next);
    },
    create: (name) => void files.set(name, new Uint8Array(0)),
    rename: (from, to) => {
      files.set(to, files.get(from)!);
      files.delete(from);
    },
    remove: (name) => void files.delete(name),
  };
  return { files, disk };
}

function memoryKeys() {
  let value: string | null = null;
  const order: string[] = [];
  const keys: MapKeys = {
    get: async () => value,
    set: async (v) => void (value = v),
    remove: async () => {
      order.push('key');
      value = null;
    },
  };
  return { keys, order, peek: () => value };
}

function server(map: Uint8Array, cut = Infinity) {
  let asked = 0;
  const http: Http = async (_method, _url, headers) => {
    asked += 1;
    if (asked > cut) throw new Error('cut');
    const [from, to] = /bytes=(\d+)-(\d+)/.exec(headers.Range!)!.slice(1).map(Number);
    return { status: 206, headers: {}, bytes: map.slice(from, to + 1) } as Awaited<ReturnType<Http>>;
  };
  return http;
}

const offerOf = (id: string, map: Uint8Array): MapOffer => ({ id, names: { en: id }, url: `https://erevos.lphl.nekten.eu/maps/${id}.pmtiles`, size: map.length, sha256: Buffer.from(createHash('sha256').update(map).digest()).toString('hex'), bounds: [20, 35, 30, 42], maxZoom: 14, contours: true });

test('the store keeps maps encrypted, its list too, and reads them back', async () => {
  const { files, disk } = memoryDisk();
  const { keys } = memoryKeys();
  const store = new MapStore(disk, keys, () => false);
  await store.open();
  const map = randomBytes(FETCH_PIECE + 3 * CHUNK + 7);
  assert.ok(await store.fetch(offerOf('gr-evrytania', map), server(map), { picked: true }));
  store.setTor(true);
  // Nothing on disk names the map, nor holds it plain; the file names are random.
  for (const [name, bytes] of files) {
    assert.ok(!name.includes('evrytania'));
    assert.ok(!Buffer.from(bytes).toString('latin1').includes('evrytania'), name);
    assert.ok(name === 'maps.enc' || /^[0-9a-f]{32}\.map$/.test(name), name);
  }
  const read = await store.reader('gr-evrytania');
  assert.deepEqual(await read!.bytes(0, map.length), map);
  // Opened again, as the next space opens.
  const again = new MapStore(disk, keys, () => false);
  await again.open();
  assert.deepEqual(again.kept().map((m) => m.id), ['gr-evrytania']);
  assert.equal(again.tor(), true);
  assert.deepEqual(await (await again.reader('gr-evrytania'))!.bytes(5, 10), map.slice(5, 15));
});

test('a download goes on only if the map offered is the same one; else it starts anew', async () => {
  const { files, disk } = memoryDisk();
  const store = new MapStore(disk, memoryKeys().keys, () => false);
  await store.open();
  const map = randomBytes(3 * FETCH_PIECE + 5);
  await assert.rejects(store.fetch(offerOf('a', map), server(map, 2), { picked: true }), /cut/);
  assert.equal(store.fetched('a'), 2 * FETCH_PIECE);
  const part = [...files.keys()].find((n) => n.endsWith('.part'))!;
  // The list now offers another map under the same id: what came goes, with its salt.
  const changed = randomBytes(map.length);
  assert.ok(await store.fetch(offerOf('a', changed), server(changed), { picked: true }));
  assert.ok(!files.has(part));
  assert.deepEqual(await (await store.reader('a'))!.bytes(0, changed.length), changed);
  // The same map goes on from where it stopped.
  const other = randomBytes(2 * FETCH_PIECE + 1);
  await assert.rejects(store.fetch(offerOf('b', other), server(other, 1), { picked: true }), /cut/);
  let asked = 0;
  const counting: Http = async (...args) => (asked++, server(other)(...args));
  assert.ok(await store.fetch(offerOf('b', other), counting, { picked: true }));
  assert.equal(asked, 2);
  // A map not the one the list says is not kept.
  const wrong = { ...offerOf('c', other), sha256: '00'.repeat(32) };
  await assert.rejects(store.fetch(wrong, server(other), { picked: true }), MapCheckError);
  assert.ok(!store.kept().some((m) => m.id === 'c'));
  assert.ok(![...files.keys()].some((n) => n.endsWith('.part')));
});

test('a map fetched in one go is checked as it comes; one gone on with is checked again, said, and may be stopped (#127)', async () => {
  const { files, disk } = memoryDisk();
  const store = new MapStore(disk, memoryKeys().keys, () => false);
  await store.open();
  // In one go: nothing is said checked, and a wrong one is still not kept.
  const map = randomBytes(2 * FETCH_PIECE + 9);
  const said: (number | undefined)[] = [];
  assert.ok(await store.fetch(offerOf('a', map), server(map), { picked: true }, (_got, _of, checked) => said.push(checked)));
  assert.ok(said.every((c) => c === undefined));
  await assert.rejects(store.fetch({ ...offerOf('w', map), sha256: '00'.repeat(32) }, server(map), { picked: true }), MapCheckError);
  // Cut short and gone on with: checked whole from the file, said as it goes; stopped meanwhile,
  // it stays fetched and is checked again the next time.
  const other = randomBytes(3 * FETCH_PIECE + 1);
  await assert.rejects(store.fetch(offerOf('b', other), server(other, 1), { picked: true }), /cut/);
  let checks = 0;
  const stopAtCheck = await store.fetch(offerOf('b', other), server(other), { picked: true }, (_got, _of, checked) => checked !== undefined && checks++, () => checks > 0);
  assert.equal(stopAtCheck, false);
  assert.equal(store.fetched('b'), other.length);
  const checked: number[] = [];
  assert.ok(await store.fetch(offerOf('b', other), server(other), { picked: true }, (_got, _of, c) => c !== undefined && checked.push(c)));
  assert.equal(checked.at(-1), other.length);
  assert.deepEqual(await (await store.reader('b'))!.bytes(0, other.length), other);
  // Gone on with, not the map the list says: not kept.
  await assert.rejects(store.fetch(offerOf('c', other), server(other, 1), { picked: true }), /cut/);
  await assert.rejects(store.fetch({ ...offerOf('c', other), sha256: '00'.repeat(32) }, server(other), { picked: true }), MapCheckError);
  assert.ok(![...files.keys()].some((n) => n.endsWith('.part')));
});

test('a hidden place reads the maps and writes nothing; the panic button takes the key first', async () => {
  const { files, disk } = memoryDisk();
  const keys = memoryKeys();
  let hidden = false;
  const store = new MapStore(disk, keys.keys, () => hidden);
  await store.open();
  const map = randomBytes(CHUNK * 3);
  assert.ok(await store.fetch(offerOf('a', map), server(map), { picked: false, outing: 1000 }));
  hidden = true;
  const before = new Map([...files].map(([n, b]) => [n, Buffer.from(b).toString('hex')]));
  const inHidden = new MapStore(disk, keys.keys, () => hidden);
  await inHidden.open();
  assert.deepEqual(await (await inHidden.reader('a'))!.bytes(0, 10), map.slice(0, 10));
  inHidden.clean(Date.now() + 365 * 24 * 3600_000);
  inHidden.delete('a');
  inHidden.setTor(true);
  await assert.rejects(inHidden.fetch(offerOf('b', map), server(map), { picked: true }));
  assert.deepEqual(new Map([...files].map(([n, b]) => [n, Buffer.from(b).toString('hex')])), before, 'nothing changed');
  // Out of the hidden place, an outing's map goes a month after the outing ended; picked ones stay.
  hidden = false;
  const picked = randomBytes(CHUNK);
  assert.ok(await store.fetch(offerOf('p', picked), server(picked), { picked: true }));
  store.clean(1000 + OUTING_MAPS_KEPT - 1);
  assert.equal(store.kept().length, 2);
  store.clean(1000 + OUTING_MAPS_KEPT + 1);
  assert.deepEqual(store.kept().map((m) => m.id), ['p']);
  // Panic: the key goes first, then every file.
  const removed: string[] = [];
  const watched: MapDisk = { ...disk, remove: (name) => (removed.push(keys.peek() === null ? 'after key' : 'before key'), disk.remove(name)) };
  const wiping = new MapStore(watched, keys.keys, () => false);
  await wiping.open();
  await wiping.wipe();
  assert.equal(keys.peek(), null);
  assert.ok(removed.length > 0 && removed.every((r) => r === 'after key'));
  assert.equal(files.size, 0);
});

test('maps kept with a key that is lost go, and the owner is told once; a hidden place leaves them', async () => {
  const { files, disk } = memoryDisk();
  const keys = memoryKeys();
  const store = new MapStore(disk, keys.keys, () => false);
  await store.open();
  const map = randomBytes(CHUNK);
  await store.fetch(offerOf('a', map), server(map), { picked: true });
  files.set('old.pmtiles', new Uint8Array([1, 2, 3]));
  await keys.keys.remove();
  const hiddenNow = new MapStore(disk, keys.keys, () => true);
  await hiddenNow.open();
  assert.equal(hiddenNow.isOpen(), false);
  assert.ok(files.has('old.pmtiles'));
  const after = new MapStore(disk, keys.keys, () => false);
  await after.open();
  assert.deepEqual(after.kept(), []);
  assert.equal(after.keyLost(), true);
  assert.equal(after.keyLost(), false);
  assert.ok(!files.has('old.pmtiles'));
  assert.deepEqual([...files.keys()], []);
});

test("an outing's maps go by themselves only on Wi-Fi, up to 200 MB with room free, never in a hidden place", () => {
  const offer = (id: string, size: number) => ({ ...offerOf(id, new Uint8Array(1)), size });
  const offers = [offer('a', 50e6), offer('b', 120e6), offer('c', 300e6)];
  const now = { wifi: true, free: 10e9, hidden: false };
  assert.deepEqual(autoPlan(['a'], new Set(['a']), offers, now), { ready: true });
  assert.deepEqual(autoPlan(['a', 'b'], new Set(), offers, now), { go: [offers[0], offers[1]] });
  assert.equal((autoPlan(['a'], new Set(), offers, { ...now, wifi: false }) as { why: string }).why, 'data');
  assert.equal((autoPlan(['a', 'c'], new Set(), offers, now) as { why: string }).why, 'large');
  assert.equal((autoPlan(['a'], new Set(), offers, { ...now, free: 1e6 }) as { why: string }).why, 'room');
  assert.equal((autoPlan(['a'], new Set(), offers, { ...now, hidden: true }) as { why: string }).why, 'hidden');
  assert.equal((autoPlan(['zz'], new Set(), offers, now) as { why: string }).why, 'none');
  assert.ok(autoPlan(['c'], new Set(), offers, now) && AUTO_MOST === 200 * 1024 * 1024);
  for (const r of [0, 0.5, 0.999]) assert.ok(autoWait(r) >= 30_000 && autoWait(r) <= AUTO_WAIT_MOST);
});

test("an outing's maps are ready only when every one is on the phone, one the server does not list among them", () => {
  const offer = (id: string, size: number) => ({ ...offerOf(id, new Uint8Array(1)), size });
  const offers = [offer('a', 50e6)];
  const now = { wifi: true, free: 10e9, hidden: false };
  // 'zz' is listed by no server: 'a' goes, and the plan says one more is wanted.
  assert.deepEqual(autoPlan(['a', 'zz'], new Set(), offers, now), { go: [offers[0]], unlisted: 1 });
  // With 'a' here, 'zz' is still missing: not ready.
  assert.equal((autoPlan(['a', 'zz'], new Set(['a']), offers, now) as { why: string }).why, 'none');
  assert.deepEqual(stillMissing(['a', 'zz', 'a'], new Set(['a'])), ['zz']);
  assert.deepEqual(stillMissing(['a'], new Set(['a'])), []);
});

test('two downloads at once go one after the other, and both read back whole', async () => {
  const { disk } = memoryDisk();
  const store = new MapStore(disk, memoryKeys().keys, () => false);
  await store.open();
  const a = randomBytes(2 * FETCH_PIECE + 11);
  const b = randomBytes(FETCH_PIECE + 3);
  const [gotA, gotB, again] = await Promise.all([
    store.fetch(offerOf('a', a), server(a), { picked: false, outing: Date.now() + 60_000 }),
    store.fetch(offerOf('b', b), server(b), { picked: true }),
    store.fetch(offerOf('a', a), server(a, 0), { picked: true }),
  ]);
  assert.deepEqual([gotA, gotB, again], [true, true, true]);
  assert.deepEqual(await (await store.reader('a'))!.bytes(0, a.length), a);
  assert.deepEqual(await (await store.reader('b'))!.bytes(0, b.length), b);
  // The third asked nothing of the server: 'a' was kept by then, and is now picked.
  assert.equal(store.kept().find((m) => m.id === 'a')?.picked, true);
});

test('a read of the key that fails is tried again, and failing twice deletes nothing', async () => {
  const { files, disk } = memoryDisk();
  const keys = memoryKeys();
  const first = new MapStore(disk, keys.keys, () => false);
  await first.open();
  const map = randomBytes(CHUNK);
  await first.fetch(offerOf('a', map), server(map), { picked: true });
  let fails = 1;
  const flaky: MapKeys = { ...keys.keys, get: async () => (fails-- > 0 ? Promise.reject(new Error('busy')) : keys.keys.get()) };
  const second = new MapStore(disk, flaky, () => false);
  await second.open();
  assert.deepEqual(second.kept().map((m) => m.id), ['a']);
  assert.equal(second.keyLost(), false);
  fails = 2;
  const third = new MapStore(disk, flaky, () => false);
  await third.open();
  assert.equal(third.isOpen(), false);
  assert.equal(third.keyLost(), false);
  assert.ok(files.size >= 2);
});

// A map of the whole world, zooms 0 to `most`, each tile its own bytes but where they are the same
// (a run, as the sea), its directory in leaves, as the server's are (lib/map-area.ts reads it).
function worldMap(most: number): { file: Uint8Array; tile: (z: number, x: number, y: number) => Uint8Array } {
  const blobs: Uint8Array[] = [];
  const entries: { id: number; run: number; offset: number; length: number }[] = [];
  let data = 0;
  const tileBytes = new Map<number, Uint8Array>();
  for (let z = 0; z <= most; z++) {
    const n = 2 ** z;
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++) {
        // The south half of the deepest zoom is sea: one blob for all of it.
        const sea = z === most && y >= n / 2;
        tileBytes.set(tileId(z, x, y), sea ? Uint8Array.from([0xee, 0xee]) : Uint8Array.from([z, x & 255, x >> 8, y & 255, y >> 8, 7]));
      }
  }
  const ids = [...tileBytes.keys()].sort((a, b) => a - b);
  let seaAt = -1;
  for (const id of ids) {
    const bytes = tileBytes.get(id)!;
    const isSea = bytes.length === 2;
    if (isSea && seaAt >= 0) {
      const last = entries[entries.length - 1];
      if (last.offset === seaAt && last.id + last.run === id) last.run += 1;
      else entries.push({ id, run: 1, offset: seaAt, length: 2 });
      continue;
    }
    if (isSea) seaAt = data;
    entries.push({ id, run: 1, offset: data, length: bytes.length });
    blobs.push(bytes);
    data += bytes.length;
  }
  const varint = (out: number[], value: number) => {
    let v = value;
    while (v >= 0x80) {
      out.push((v % 0x80) | 0x80);
      v = Math.floor(v / 0x80);
    }
    out.push(v);
  };
  const directory = (list: typeof entries) => {
    const out: number[] = [];
    varint(out, list.length);
    let last = 0;
    for (const e of list) {
      varint(out, e.id - last);
      last = e.id;
    }
    for (const e of list) varint(out, e.run);
    for (const e of list) varint(out, e.length);
    for (const e of list) varint(out, e.offset + 1);
    return out;
  };
  // Leaves of 2000 entries each, and a root that points to them.
  const leaves: number[] = [];
  const root: typeof entries = [];
  for (let i = 0; i < entries.length; i += 2000) {
    const leaf = directory(entries.slice(i, i + 2000));
    root.push({ id: entries[i].id, run: 0, offset: leaves.length, length: leaf.length });
    leaves.push(...leaf);
  }
  const rootBytes = directory(root);
  const header = new Uint8Array(127);
  header.set([...'PMTiles'].map((c) => c.charCodeAt(0)));
  header[7] = 3;
  const view = new DataView(header.buffer);
  const leafAt = 127 + rootBytes.length;
  const tilesAt = leafAt + leaves.length;
  view.setBigUint64(8, 127n, true);
  view.setBigUint64(16, BigInt(rootBytes.length), true);
  view.setBigUint64(40, BigInt(leafAt), true);
  view.setBigUint64(56, BigInt(tilesAt), true);
  header[97] = 1;
  header[98] = 1;
  header[99] = 1;
  header[100] = 0;
  header[101] = most;
  view.setInt32(102, -1800000000, true);
  view.setInt32(106, -850000000, true);
  view.setInt32(110, 1800000000, true);
  view.setInt32(114, 850000000, true);
  const file = new Uint8Array(tilesAt + data);
  file.set(header);
  file.set(rootBytes, 127);
  file.set(leaves, leafAt);
  let at = tilesAt;
  for (const blob of blobs) {
    file.set(blob, at);
    at += blob.length;
  }
  return { file, tile: (z, x, y) => tileBytes.get(tileId(z, x, y))! };
}

test('only an area of a map: its tiles as they are, none outside, fetched in few pieces, kept encrypted (#128)', async () => {
  const most = 9;
  const { file, tile } = worldMap(most);
  const asked: [number, number][] = [];
  const source = { size: file.length, read: async (at: number, length: number) => (asked.push([at, length]), file.subarray(at, at + length)) };
  // Litochoro, 50 km each way.
  const plan = await planArea(source, 40.103, 22.502, 50);
  const read = asked.length;
  assert.ok(plan.size < file.length / 50, 'a small part of the whole');
  const parts: Uint8Array[] = [];
  for await (const piece of areaBytes(plan, (at, length) => source.read(at, length))) parts.push(piece);
  assert.ok(asked.length - read <= plan.parts.length);
  assert.ok(plan.parts.length < plan.tiles / 4, 'tiles close together come together');
  const made = new Uint8Array(plan.size);
  let at = 0;
  for (const p of parts) {
    made.set(p, at);
    at += p.length;
  }
  assert.equal(at, plan.size);
  const map = await MapFile.open({ size: made.length, read: async (from, length) => made.subarray(from, from + length) });
  assert.deepEqual(map.header.bounds.map((v) => Math.round(v * 100) / 100), plan.bounds.map((v) => Math.round(v * 100) / 100));
  const [west, south, east, north] = squareAround(40.103, 22.502, 50);
  for (let z = 0; z <= most; z++) {
    const a = tileOf(north, west, z);
    const b = tileOf(south, east, z);
    for (let x = Math.floor(a.x); x <= Math.floor(b.x); x++) for (let y = Math.floor(a.y); y <= Math.floor(b.y); y++) assert.deepEqual((await map.tile(z, x, y))?.bytes, tile(z, x, y), `${z}/${x}/${y}`);
    // Beside the square: not there.
    if (z >= 4) assert.equal(await map.tile(z, Math.floor(b.x) + 1, Math.floor(b.y)), null);
  }
  // Far away (Sydney): nothing of it.
  const sydney = tileOf(-33.86, 151.21, most);
  assert.equal(await map.tile(most, Math.floor(sydney.x), Math.floor(sydney.y)), null);
  // A place not in the map, and too large an area, are said.
  await assert.rejects(planArea(source, 40.1, 22.5, 100_000), AreaError);
  // Kept encrypted, read back the same; stopped, nothing is kept.
  const { files, disk } = memoryDisk();
  const store = new MapStore(disk, memoryKeys().keys, () => false);
  await store.open();
  const meta = { id: 'greece@40.103,22.502,50', names: { en: 'Litochoro' }, bounds: plan.bounds, maxZoom: plan.maxZoom, contours: false };
  assert.equal(await store.keepMade(meta, plan.size, areaBytes(plan, source.read), undefined, () => true), false);
  assert.deepEqual([...files.keys()].filter((n) => n !== 'maps.enc'), []);
  assert.ok(await store.keepMade(meta, plan.size, areaBytes(plan, source.read)));
  const kept = store.kept().find((m) => m.id === meta.id)!;
  assert.equal(kept.size, plan.size);
  assert.equal(kept.sha256, createHash('sha256').update(made).digest('hex'));
  assert.ok(kept.picked);
  assert.deepEqual(await (await store.reader(meta.id))!.bytes(0, made.length), made);
  for (const [name, bytes] of files) if (name !== 'maps.enc') assert.ok(!Buffer.from(bytes).includes(Buffer.from(made.subarray(127, 160))), name);
  // A part that comes short is not kept.
  const short = { ...source, read: async (from: number, length: number) => file.subarray(from, from + length - 1) };
  await assert.rejects(store.keepMade({ ...meta, id: 'other' }, plan.size, areaBytes(plan, short.read)), AreaError);
  assert.ok(!store.kept().some((m) => m.id === 'other'));
  // Given by a phone nearby (#130): kept only when it is the map it was said to be, and for the outing.
  const sha = createHash('sha256').update(made).digest('hex');
  await assert.rejects(store.keepMade({ ...meta, id: 'given' }, plan.size, areaBytes(plan, source.read), undefined, undefined, { sha256: '0'.repeat(64) }), MapCheckError);
  assert.ok(!store.kept().some((m) => m.id === 'given'));
  assert.deepEqual([...files.keys()].filter((n) => n.endsWith('.made')), []);
  const until = Date.now() + 3600_000;
  assert.ok(await store.keepMade({ ...meta, id: 'given' }, plan.size, areaBytes(plan, source.read), undefined, undefined, { sha256: sha, outing: until }));
  const given = store.kept().find((m) => m.id === 'given')!;
  assert.equal(given.picked, false);
  assert.equal(given.outing, until);
});
