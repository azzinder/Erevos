// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The phone's calls that were recorded, on their way into a space (#301, lock/phone-tapes.ts): only
// the space they were made for opens them, each comes in once, even when Erevos is closed in the
// middle, one that cannot be kept waits, one cut short is kept up to there, and those of spaces that
// no longer open go. The Kotlin that makes them (TapeFile.kt) is read here for what both must agree on.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { relaySeal, setCore, type Core } from '../lib/core';
import { randomBytes, toHex, utf8Encode } from '../lib/crypto';
import { OggMaker, oggMs, readOgg } from '../lib/ogg-opus';
import { PhoneSims } from '../lib/phone-sims';
import { loadPhoneData } from '../lock/phone-data';
import { deleteTape, discardTapes, onTapes, publishTapeKey, setTapeFiles, takeTapes, tapesOf, tapesOfClosedSpaces, tapeSecret, tapeSound } from '../lock/phone-tapes';
import { PREFIX } from '../lock/voice-clips';
import { blobs, files } from './files-memory';
import { store } from './secure-memory';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the checks of recorded phone calls: build the core first with node checks/build-core.mjs');
}
const skip = !coreReady;

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const KOTLIN = '../modules/erevos-phone/android/src/main/java/expo/modules/erevosphone/';
const MARK = new Uint8Array(24);
MARK.set(utf8Encode('erevos phone tape v1'));

// The phone's side: the files the call screen made, and the public key it was given.
type Waiting = { note: Uint8Array; secret: string; sound: Uint8Array; words: string };
const phone = { to: new Uint8Array(0), waiting: new Map<string, Waiting>(), stuck: false };
setTapeFiles({
  setKey: (key) => void (phone.to = Uint8Array.from(key)),
  names: async () => [...phone.waiting.keys()],
  note: async (name) => phone.waiting.get(name)?.note ?? new Uint8Array(0),
  open: async (name, key) => {
    const file = phone.waiting.get(name);
    if (!file || toHex(key) !== file.secret) return new Uint8Array(0);
    const words = utf8Encode(file.words);
    const out = new Uint8Array(4 + words.length + file.sound.length);
    new DataView(out.buffer).setUint32(0, words.length);
    out.set(words, 4);
    out.set(file.sound, 4 + words.length);
    return out;
  },
  remove: async (name) => {
    if (phone.stuck) throw new Error('not now');
    return phone.waiting.delete(name);
  },
});

// Two seconds of Opus silence for each `seconds`, as the phone's encoder gives it: 20 ms a packet.
const HEAD = Uint8Array.of(...[...'OpusHead'].map((c) => c.charCodeAt(0)), 1, 2, 56, 1, 0x80, 0xbb, 0, 0, 0, 0, 0);
function ogg(seconds: number): Uint8Array {
  const maker = new OggMaker(HEAD, 7);
  for (let i = 0; i < seconds * 50; i++) maker.add(Uint8Array.of(0xf8, 0xff, 0xfe), 960);
  return maker.end()!;
}

async function record(over: { to?: Uint8Array; mark?: Uint8Array; note?: object; sound?: Uint8Array; words?: string } = {}): Promise<string> {
  const secret = toHex(randomBytes(32));
  const note = utf8Encode(JSON.stringify({ at: 1_798_800_000_000, number: '+302101234567', out: true, part: 1, key: secret, ...over.note }));
  const name = `erevos-tape-${toHex(randomBytes(16))}`;
  phone.waiting.set(name, { note: await relaySeal(over.to ?? phone.to, over.mark ?? MARK, note), secret, sound: over.sound ?? ogg(3), words: over.words ?? '{"ms":3000,"heard":3,"why":"call"}' });
  return name;
}

function fresh() {
  files.clear();
  blobs.clear();
  store.clear();
  phone.waiting.clear();
  phone.to = new Uint8Array(0);
  phone.stuck = false;
  return { first: randomBytes(32), second: randomBytes(32) };
}
const clips = () => [...blobs.keys()].filter((name) => name.startsWith(PREFIX));

test('a recorded call comes into the space it was made for, and only there', { skip }, async () => {
  const { first, second } = fresh();
  await publishTapeKey(first);
  // The phone holds the public half alone, post-quantum.
  assert.equal(phone.to.length, 1216);
  assert.ok(!toHex(phone.to).includes(toHex(tapeSecret(first).slice(0, 32))));
  const name = await record();

  assert.equal(await takeTapes(1, second), 0);
  assert.deepEqual(await tapesOf(1, second), []);
  assert.ok(phone.waiting.has(name), 'another space leaves it for its own');

  let told = 0;
  const stop = onTapes(() => void told++);
  assert.equal(await takeTapes(0, first), 1);
  stop();
  assert.equal(told, 1);
  assert.equal(phone.waiting.size, 0);
  const [tape] = await tapesOf(0, first);
  assert.deepEqual({ ...tape, sound: tape!.sound.ms }, { sound: 3000, at: 1_798_800_000_000, number: '+302101234567', out: true, part: 1, heard: 3, cut: false, from: name });
  assert.equal(readOgg((await tapeSound(tape!))!)?.packets.length, 150);
  // Nothing of it lies in the clear: not its sound, not whose call it was.
  const sound = blobs.get(clips()[0]!)!;
  assert.ok(!Buffer.from(sound).includes('OggS'));
  assert.ok(![...files.values()].some((text) => text.includes('2101234567')));
});

test('closed before its file went, it does not come in twice', { skip }, async () => {
  const { first } = fresh();
  await publishTapeKey(first);
  await record();
  phone.stuck = true;
  await takeTapes(0, first);
  assert.equal(phone.waiting.size, 1);
  phone.stuck = false;
  // And two that ask at once are one after the other.
  await Promise.all([takeTapes(0, first), takeTapes(0, first)]);
  assert.equal(phone.waiting.size, 0);
  assert.equal((await tapesOf(0, first)).length, 1);
  assert.equal(clips().length, 1);
});

test('one that cannot be kept now stays for the next time, and the others come', { skip }, async () => {
  const { first } = fresh();
  await publishTapeKey(first);
  const bad = await record();
  await record({ note: { at: 1_798_800_100_000 } });
  const kept = phone.waiting.get(bad)!;
  const sound = kept.sound;
  // The phone fails while it is read.
  Object.defineProperty(kept, 'sound', { configurable: true, get: () => { throw new Error('disk'); } });
  assert.equal(await takeTapes(0, first), 1);
  assert.deepEqual([...phone.waiting.keys()], [bad]);
  Object.defineProperty(kept, 'sound', { value: sound });
  assert.equal(await takeTapes(0, first), 1);
  assert.equal((await tapesOf(0, first)).length, 2);
});

test('one cut short is kept up to there, and says so; one with no sound goes', { skip }, async () => {
  const { first } = fresh();
  await publishTapeKey(first);
  const whole = ogg(10);
  await record({ sound: whole.slice(0, whole.length - 40), words: '' });
  await record({ sound: new Uint8Array(0), words: '{"ms":0,"heard":0}', note: { at: 1_798_800_200_000 } });
  assert.equal(await takeTapes(0, first), 1);
  assert.equal(phone.waiting.size, 0);
  const [tape] = await tapesOf(0, first);
  assert.equal(tape!.cut, true);
  assert.ok(tape!.sound.ms >= 8_000 && tape!.sound.ms < 10_000, `${tape!.sound.ms}`);
});

test('what is not as the call screen seals it goes, and never shows', { skip }, async () => {
  const { first } = fresh();
  await publishTapeKey(first);
  await record({ mark: new Uint8Array(24) });
  await record({ note: { key: 'short' } });
  await record({ note: { at: 'now' } });
  assert.equal(await takeTapes(0, first), 0);
  assert.equal(phone.waiting.size, 0);
  assert.deepEqual(await tapesOf(0, first), []);
});

test('the parts of a long call are in their order, and a delete takes one with its sound', { skip }, async () => {
  const { first } = fresh();
  await publishTapeKey(first);
  await record({ note: { part: 2 } });
  await record();
  await record({ note: { at: 1_798_900_000_000, number: '' } });
  await takeTapes(0, first);
  const all = await tapesOf(0, first);
  assert.deepEqual(all.map((tape) => [tape.at, tape.part]), [[1_798_900_000_000, 1], [1_798_800_000_000, 1], [1_798_800_000_000, 2]]);
  await deleteTape(0, first, all[1]!);
  assert.deepEqual((await tapesOf(0, first)).map((tape) => tape.part), [1, 2]);
  assert.equal(clips().length, 2);
  assert.ok(!clips().includes(PREFIX + all[1]!.sound.id));
});

test('a SIM or a speed dial kept by a screen open since before does not undo a recording that came', { skip }, async () => {
  const { first } = fresh();
  await publishTapeKey(first);
  const sims = await PhoneSims.open(0, first);
  await record();
  await Promise.all([takeTapes(0, first), sims.setSpeed('2', '+302109999999', 'Home'), sims.remember('+302101111111', 'sim-2')]);
  await sims.setSpeed('3', '+302108888888', 'Work');
  const data = await loadPhoneData('space', 0, first);
  assert.equal(data.tapes.length, 1);
  assert.deepEqual(data.speed.map((one) => one.key), ['2', '3']);
  assert.equal(data.sims.length, 1);
});

test('when no other space opens any more, its recordings go; after a restore, all that wait, and the key', { skip }, async () => {
  const { first, second } = fresh();
  await publishTapeKey(second);
  await record();
  await publishTapeKey(first);
  const own = await record();
  // From a space that is not the first, one may be for a space before it: all stay.
  assert.equal(await tapesOfClosedSpaces(1, second), 0);
  assert.equal(phone.waiting.size, 2);
  assert.equal(await tapesOfClosedSpaces(0, first), 1);
  assert.deepEqual([...phone.waiting.keys()], [own]);
  await discardTapes();
  assert.equal(phone.waiting.size, 0);
  assert.equal(phone.to.length, 0);
});

test('how long an Ogg Opus file is comes from its last whole page', () => {
  const whole = ogg(5);
  assert.equal(oggMs(whole), 5_000);
  assert.equal(oggMs(whole.slice(0, whole.length - 1)), 4_000);
  assert.equal(oggMs(new Uint8Array(0)), 0);
  assert.equal(oggMs(utf8Encode('not one, whatever it says here')), 0);
});

test('the Kotlin side agrees: the mark, the key’s length, the file’s name, and nothing outside recording', () => {
  const tape = read(`${KOTLIN}Tape.kt`);
  const file = read(`${KOTLIN}TapeFile.kt`);
  const helper = read(`${KOTLIN}TapeHelper.kt`);
  assert.match(tape, /MARK = "erevos phone tape v1"\.toByteArray\(\)\.copyOf\(24\)/);
  assert.match(tape, /PUBLIC = 1216/);
  assert.match(file, /\^erevos-tape-\[0-9a-f\]\{32\}\$/);
  // Off unless turned on, and never an emergency call or one of several people.
  assert.match(tape, /getBoolean\("tape", false\)/);
  assert.match(tape, /alone\(call\) && !emergency\(context, call\)/);
  // What runs as the phone's shell answers Erevos alone, and writes, opens and runs nothing.
  assert.match(helper, /if \(getCallingUid\(\) != owner\) throw SecurityException/);
  assert.doesNotMatch(helper, /Runtime\.|ProcessBuilder|java\.net|java\.io\.File\b|FileInputStream|HttpURL/);
  // A recording is told on the line, and the screen says when it could not be.
  assert.match(tape, /begun\(\)[\s\S]*tell\(\)/);
  assert.match(tape, /Tell them yourself that the call is recorded/);
});

test('the lock screen settings drop the recordings of spaces that no longer open, both ways it can happen', () => {
  const security = read('../app/security.tsx');
  assert.match(security, /await removePasswordLock\(space, currentSpace\(\)\.key\);[\s\S]{0,300}await tapesOfClosedSpaces\(space, currentSpace\(\)\.key\)/);
  assert.match(security, /await removeSecondPassword\(space, currentSpace\(\)\.key\);[\s\S]{0,200}await tapesOfClosedSpaces\(space, currentSpace\(\)\.key\)/);
});

test('a restore drops the recordings that waited for the spaces it replaces', () => {
  assert.match(read('../lock/backup.ts'), /await discardDrops\(\)\.catch\(\(\) => undefined\);[\s\S]{0,300}await discardTapes\(\)\.catch\(\(\) => undefined\);/);
});
