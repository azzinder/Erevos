// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the panic password sends (lock/panic-sends.ts, lib/panic-seal.ts): every slot's entry the
// same size, sealed to a key; only the panic password's key opens the one sealed to its public key;
// and, with the real Rust core built to WebAssembly and real relays (crates/erevos-relay), the SOS
// and the ask to delete, sealed beforehand by the space, reach the contact once the panic password
// is typed, end-to-end encrypted. The checks with the core or the relay are skipped, with a note,
// when that build is missing.
// Run with: npm run check
/// <reference types="node" />

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { contactLink, parseContact } from '../lib/contact-code';
import { sealPublic, setCore, type Core } from '../lib/core';
import { fromHex, randomBytes } from '../lib/crypto';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { MAX_SPENT, overSpent, sealedSends, spentSince, torSaid } from '../lib/panic-seal';
import { loadSos, saveSos } from '../lib/sos-kept';
import { forgetSpaceChats, spaceChats } from '../lib/space-chats';
import { setCurrentSpace } from '../lock/keys';
import { foundAt, forgetFoundPlace, lastFoundPlace } from '../lib/place-last';
import { createQueue, forgetRelayKeys, keepPqKey, receiveMessage, relayKey, sendMessage, setThroughTor, toHex } from '../lib/relay';
import { secureGet } from '../lib/secure';
import { NO_SOS, readSos } from '../lib/sos';
import { anyPublic, fitting, openPanicSends, PANIC_SENDS_SIZE, panicPublic, panicSendsKey, preparePanicSends, sendPanicSends, writePanicSends } from '../lock/panic-sends';
import { SLOTS } from '../lock/slots';
import { ready as relayReady, relayNote, startRelay } from './real-relay';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const ready = existsSync(built);
if (ready) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the panic password sends checks with the core: build it first with node checks/build-core.mjs');
}
relayNote('the checks of what the panic password sends');

const message = (r: Received) => {
  assert.equal(r.kind, 'message');
  return r as Extract<Received, { kind: 'message' }>;
};

test('every slot has its entry from the first start, all the same size, and only the panic password’s key opens the one sealed to it', { skip: !ready }, async () => {
  await preparePanicSends();
  const sizes = new Set<number>();
  for (let space = 0; space < SLOTS; space++) sizes.add((await secureGet(panicSendsKey(space)))!.length);
  assert.equal(sizes.size, 1);
  // None opens with any key yet.
  const key = randomBytes(32);
  assert.deepEqual(await openPanicSends(key), []);

  const sends = { own: { url: 'wss://own.example', token: 'tok' }, packets: [{ url: 'wss://theirs.example', sealed: randomBytes(300), mark: 'message' as const }] };
  await writePanicSends(2, await panicPublic(key), sends);
  // Another space seals to a key made from nothing kept: the entry looks the same.
  await writePanicSends(1, await anyPublic(), sends);
  assert.equal((await secureGet(panicSendsKey(2)))!.length, (await secureGet(panicSendsKey(0)))!.length);
  assert.equal((await secureGet(panicSendsKey(1)))!.length, (await secureGet(panicSendsKey(0)))!.length);

  const opened = await openPanicSends(key);
  assert.equal(opened.length, 1);
  assert.equal(opened[0].own.url, 'wss://own.example');
  assert.equal(opened[0].own.token, 'tok');
  assert.deepEqual(opened[0].packets[0].sealed, sends.packets[0].sealed);
  assert.equal(opened[0].packets[0].mark, 'message');
  assert.deepEqual(await openPanicSends(randomBytes(32)), []);
});

test('what does not fit is left out from the end, and the SOS goes first', () => {
  // Two packets to each contact: they are kept or left out together.
  const packets = Array.from({ length: 200 }, (_, n) => ({ url: `wss://r${n}.example`, sealed: randomBytes(400), g: Math.floor(n / 2) }));
  const kept = fitting({ own: { url: 'wss://own.example' }, packets });
  assert.ok(kept.packets.length > 10 && kept.packets.length < 200);
  assert.equal(kept.packets.length % 2, 0);
  assert.deepEqual(kept.packets, packets.slice(0, kept.packets.length));
  assert.ok(PANIC_SENDS_SIZE >= 16 * 1024);
});

test('the panic password sends all at once and waits a few seconds at most', { skip: !ready }, async () => {
  const key = randomBytes(32);
  const packets = [0, 1, 2].map((n) => ({ url: `wss://r${n}.example`, sealed: randomBytes(100), g: n }));
  await writePanicSends(0, await panicPublic(key), { own: { url: 'wss://own.example' }, packets });
  const carried: string[] = [];
  const went = await sendPanicSends(key, 1000, async (own, url) => {
    assert.equal(own.url, 'wss://own.example');
    carried.push(url);
    if (url.includes('r1')) return new Promise<boolean>(() => undefined);
    return true;
  });
  assert.equal(went, 2);
  assert.deepEqual(carried.sort(), packets.map((p) => p.url).sort());
  await writePanicSends(0, await anyPublic(), { own: { url: '' }, packets: [] });
});

test('where the phone was last found goes only within its time, and only for the space it was found in', () => {
  forgetFoundPlace();
  assert.equal(lastFoundPlace(1000), null);
  foundAt({ lat: 37.98, lon: 23.72 }, 10_000);
  assert.deepEqual(lastFoundPlace(5_000, 12_000)?.place, { lat: 37.98, lon: 23.72 });
  assert.equal(lastFoundPlace(1_000, 12_000), null);
  forgetFoundPlace();
  assert.equal(lastFoundPlace(60_000, 12_000), null);
});

test('what is kept of the key it is sealed to is read cleaned', () => {
  assert.equal(readSos({ pp: 'nope' }).pp, '');
  assert.equal(readSos({ pp: 'a'.repeat(64), ps: 5 }).pp, 'a'.repeat(64));
  assert.equal(readSos({ ps: -3 }).ps, 0);
});

test('sealed beforehand by the space, the SOS and the ask to delete reach the contact once the panic password is typed', { skip: !ready || !relayReady }, async () => {
  const bobsRelay = await startRelay(true);
  const alicesRelay = await startRelay();
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const queue = await createQueue({ url: bobsRelay });
  const key = await relayKey({ url: bobsRelay });
  const code = parseContact(contactLink({ senderHex: toHex(queue.senderId), relayUrl: bobsRelay, key: toBase64Url(bob.bundle), relayKey: toBase64Url(key!) }))!;
  const { identity: bobId } = await alice.addContact(code, '');

  forgetFoundPlace();
  foundAt({ lat: 40.64, lon: 22.94 }, Date.now() - 60_000);
  const place = { sends: { url: alicesRelay }, own: { url: alicesRelay }, senderHex: '', here: { relay: '', relayKey: '' }, ownKey: '', relayUp: true };
  const settings = { ...NO_SOS, to: [bobId], words: 'Help at the hut', erase: [bobId] };
  const sends = await sealedSends(alice, place, settings);
  // The conversation's first packet, the SOS, and the ask to delete.
  assert.equal(sends.packets.length, 3);
  assert.equal(sends.own.url, alicesRelay);

  const panicKey = randomBytes(32);
  await writePanicSends(3, await panicPublic(panicKey), sends);
  assert.equal(await sendPanicSends(panicKey), 3);

  const got: Received[] = [];
  for (let i = 0; i < 3; i++) got.push(await bob.receive((await receiveMessage({ url: bobsRelay }, queue.recipientId))!));
  // The first packet starts the conversation; the ask to delete, then the SOS, which stays.
  assert.equal(message(got[0]).request, true);
  assert.deepEqual(message(got[1]).erase, { all: true });
  const sos = message(got[2]);
  assert.match(sos.text, /^🆘 Help at the hut\n/);
  assert.match(sos.text, /40\.64/);
  // Said with when the phone was there, and marked an SOS with its place: it rings, and shows on a map.
  assert.match(sos.text, /\d{4}-\d\d-\d\d \d\d:\d\d/);
  assert.equal(sos.more?.sos, true);
  assert.equal(sos.more?.place?.lat, 40.64);
  assert.equal(await receiveMessage({ url: bobsRelay }, queue.recipientId), null);
  forgetFoundPlace();
  await writePanicSends(3, await anyPublic(), { own: { url: '' }, packets: [] });
});

test('sealed before, it still opens on their phone after messages of theirs and ours went meanwhile', { skip: !ready || !relayReady }, async () => {
  const bobsRelay = await startRelay(true);
  const alicesRelay = await startRelay();
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const queue = await createQueue({ url: bobsRelay });
  const key = await relayKey({ url: bobsRelay });
  const code = parseContact(contactLink({ senderHex: toHex(queue.senderId), relayUrl: bobsRelay, key: toBase64Url(bob.bundle), relayKey: toBase64Url(key!) }))!;
  const { identity: bobId } = await alice.addContact(code, '');
  forgetFoundPlace();
  const place = { sends: { url: alicesRelay }, own: { url: alicesRelay }, senderHex: '', here: { relay: '', relayKey: '' }, ownKey: '', relayUp: true };
  const sends = await sealedSends(alice, place, { ...NO_SOS, to: [bobId], words: 'Help' });
  // Then Alice writes to Bob, as any day: those go and open first.
  for (const text of ['one', 'two']) {
    const sealed = await alice.seal(bobId, text, '', {});
    for (const packet of [...(sealed.first ? [sealed.first] : []), sealed.packet]) await sendMessage({ url: bobsRelay }, queue.senderId, packet);
  }
  const before: string[] = [];
  for (;;) {
    const raw = await receiveMessage({ url: bobsRelay }, queue.recipientId);
    if (!raw) break;
    const r = await bob.receive(raw).catch(() => null);
    if (r?.kind === 'message' && r.text) before.push(r.text);
  }
  assert.deepEqual(before, ['one', 'two']);
  const panicKey = randomBytes(32);
  await writePanicSends(2, await panicPublic(panicKey), sends);
  assert.equal(await sendPanicSends(panicKey), sends.packets.length);
  const after: Received[] = [];
  for (;;) {
    const raw = await receiveMessage({ url: bobsRelay }, queue.recipientId);
    if (!raw) break;
    const r = await bob.receive(raw).catch(() => null);
    if (r) after.push(r);
  }
  // Its key was spent before theirs: kept by Bob's phone as skipped, it opens still.
  assert.ok(after.some((r) => r.kind === 'message' && /^🆘 Help/.test(r.text) && r.more?.sos === true));
  await writePanicSends(2, await anyPublic(), { own: { url: '' }, packets: [] });
});

test('the SOS and the ask to delete arrive though their relay has the ML-KEM key kept for it no more', { skip: !ready || !relayReady }, async () => {
  const bobsRelay = await startRelay(true);
  const alicesRelay = await startRelay();
  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const queue = await createQueue({ url: bobsRelay });
  const key = await relayKey({ url: bobsRelay });
  const code = parseContact(contactLink({ senderHex: toHex(queue.senderId), relayUrl: bobsRelay, key: toBase64Url(bob.bundle), relayKey: toBase64Url(key!) }))!;
  const { identity: bobId } = await alice.addContact(code, '');
  forgetFoundPlace();
  const place = { sends: { url: alicesRelay }, own: { url: alicesRelay }, senderHex: '', here: { relay: '', relayKey: '' }, ownKey: '', relayUp: true };
  // Kept from before that relay lost its seed.
  keepPqKey(bobsRelay, key!, new Uint8Array(1184));
  try {
    const sends = await sealedSends(alice, place, { ...NO_SOS, to: [bobId], words: 'Help', erase: [bobId] });
    assert.equal(sends.packets.length, 3);
    assert.ok(sends.packets.every((p) => p.small && p.sealed.length - p.small.length === 1088));
    const panicKey = randomBytes(32);
    await writePanicSends(3, await panicPublic(panicKey), sends);
    assert.equal(await sendPanicSends(panicKey), 3);
    const got: Received[] = [];
    for (let raw; (raw = await receiveMessage({ url: bobsRelay }, queue.recipientId)); ) got.push(await bob.receive(raw));
    assert.equal(got.length, 3, 'each once');
    assert.deepEqual(message(got[1]).erase, { all: true });
    assert.match(message(got[2]).text, /^🆘 Help/);
  } finally {
    forgetRelayKeys();
    await writePanicSends(3, await anyPublic(), { own: { url: '' }, packets: [] });
  }
});

test('the smaller goes only when the first was not taken, then for the rest of that contact at once', { skip: !ready }, async () => {
  const key = randomBytes(32);
  const packets = [0, 0, 1].map((g, i) => ({ url: `wss://r${g}.example`, sealed: Uint8Array.of(1, i), small: Uint8Array.of(2, i), g }));
  await writePanicSends(0, await panicPublic(key), { own: { url: 'wss://own.example' }, packets });
  const carried: string[] = [];
  const went = await sendPanicSends(key, 1000, async (_own, url, sealed) => {
    carried.push(sealed.join());
    return !url.includes('r0') || sealed[0] === 2;
  });
  assert.equal(went, 3);
  assert.deepEqual(carried.sort(), ['1,0', '1,2', '2,0', '2,1']);
  await writePanicSends(0, await anyPublic(), { own: { url: '' }, packets: [] });
});

test('the SOS is sealed for their relay post-quantum for as many contacts as fit so, and with the smaller where that would leave one out', { skip: !ready }, async () => {
  const relay = 'wss://theirs.example';
  const relays = await sealPublic(randomBytes(32));
  // An ML-KEM key of zeros is one it seals to.
  const pq = new Uint8Array(1184);
  const place = { sends: { url: 'wss://own.example' }, own: { url: 'wss://own.example' }, senderHex: '', here: { relay: '', relayKey: '' }, ownKey: '', relayUp: true };
  const to = async (count: number) => {
    const contacts = Array.from({ length: count }, (_, i) => ({ identity: i.toString(16).padStart(64, '0') }));
    const e2e = { contacts: () => contacts, onLinkedDevice: () => false, seal: async () => ({ relay, relayKey: toBase64Url(relays), sender: toHex(randomBytes(24)), packet: randomBytes(600) }) } as unknown as Parameters<typeof sealedSends>[0];
    const sends = await sealedSends(e2e, place, { ...NO_SOS, to: contacts.map((c) => c.identity), words: 'Help' });
    assert.equal(fitting(sends).packets.length, count, 'none left out');
    assert.ok(sends.packets.every((p) => (p.sealed.length - 600 === 1161) === !!p.small));
    return sends.packets.map((p) => p.sealed.length - 600);
  };
  forgetRelayKeys();
  assert.deepEqual(await to(3), [73, 73, 73]);
  keepPqKey(relay, relays, pq);
  assert.deepEqual(await to(3), [1161, 1161, 1161]);
  // Those that do not all fit so: the first do, the rest with the smaller, and none is left out.
  const many = await to(20);
  const pqs = many.filter((n) => n === 1161).length;
  assert.ok(pqs >= 2 && pqs < 20, `${pqs}`);
  assert.deepEqual(many, [...Array(pqs).fill(1161), ...Array(20 - pqs).fill(73)]);
  forgetRelayKeys();
});

test('keys spent for it are counted for each contact since the last message of ours that went, and capped', () => {
  const went = new Map([[`${'a'.repeat(64)}`, 100]]);
  // A message went since: counted anew; one with none went since keeps its count.
  assert.deepEqual(spentSince({ ['a'.repeat(64)]: [50, 7], ['b'.repeat(64)]: [9, 3] }, went), { ['a'.repeat(64)]: [100, 0], ['b'.repeat(64)]: [9, 3] });
  assert.deepEqual(spentSince({ ['a'.repeat(64)]: [100, 7] }, went), { ['a'.repeat(64)]: [100, 7] });
  const e2e = { contacts: () => [{ identity: 'a'.repeat(64), name: '' }], onLinkedDevice: () => false } as never;
  const settings = { ...NO_SOS, to: ['a'.repeat(64)], erase: ['a'.repeat(64)] };
  assert.equal(overSpent(e2e, settings, { ['a'.repeat(64)]: [1, MAX_SPENT - 2] }), false);
  assert.equal(overSpent(e2e, settings, { ['a'.repeat(64)]: [1, MAX_SPENT - 1] }), true);
  // Below the ratchet's own limit of keys skipped, with room for the messages of the day.
  assert.ok(MAX_SPENT <= 900);
});

test('a space that goes through Tor has it go only through Tor, and chats set to Through Tor are left out', () => {
  const seal = readFileSync(new URL('../lib/panic-seal.ts', import.meta.url), 'utf8');
  assert.match(seal, /const torOnly = !torOff\(\) \|\| !!first\.torOnly;/);
  assert.match(seal, /\.filter\(\(c\) => !c\.tor\)/);
  assert.match(readFileSync(new URL('../lock/gate.tsx', import.meta.url), 'utf8'), /sendPanicSends\(e\.key, undefined, undefined, config\.slots\.length\)/);
});

test('once the space or a chat chosen goes otherwise through Tor, what was sealed is emptied at once, to be sealed again', { skip: !ready }, async () => {
  const a = { identity: 'a'.repeat(64) };
  const b = { identity: 'b'.repeat(64), tor: true };
  const settings = { ...NO_SOS, to: [a.identity, b.identity] };
  // Said shortly, and otherwise as the way or a chat chosen goes otherwise.
  assert.equal(torSaid([a, b], settings, true), torSaid([b, a], settings, true));
  assert.notEqual(torSaid([a, b], settings, true), torSaid([a, b], settings, false));
  assert.notEqual(torSaid([a, b], settings, true), torSaid([a, { ...b, tor: false }], settings, true));
  assert.equal(torSaid([a, { identity: 'c'.repeat(64), tor: true }], settings, true), torSaid([a], settings, true));

  const space = 1;
  setCurrentSpace(space, randomBytes(32));
  try {
    await spaceChats();
    const panicKey = randomBytes(32);
    const pp = toHex(await panicPublic(panicKey));
    await writePanicSends(space, fromHex(pp), { own: { url: 'http://127.0.0.1:9' }, packets: [{ url: 'http://127.0.0.1:9', sealed: new Uint8Array(40), g: 0 }] });
    assert.equal((await openPanicSends(panicKey)).length, 1);
    await saveSos({ ...NO_SOS, to: [a.identity] }, Date.now(), pp, {}, torSaid([], { ...NO_SOS, to: [a.identity] }, true));
    setThroughTor('messages');
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal((await openPanicSends(panicKey)).length, 0);
    const kept = await loadSos();
    assert.equal(kept.ps, 0);
    assert.equal(kept.pp, pp);
  } finally {
    setThroughTor('off');
    setCurrentSpace(null);
    forgetSpaceChats();
  }
});

test('the panic password says first that nothing is set, then lets go of the keys, as the wipe does', () => {
  const sends = readFileSync(new URL('../lock/panic-sends.ts', import.meta.url), 'utf8');
  assert.match(sends, /await markStart\(\{ set: false, lock: false \}\)\.catch\(\(\) => undefined\);\s*try \{\s*device\?\.panicKeys\?\.\(\);/);
  const wipe = readFileSync(new URL('../lib/panic.ts', import.meta.url), 'utf8');
  assert.ok(wipe.indexOf('await markStart({ set: false, lock: false });') < wipe.indexOf('device?.panicKeys?.()'));
});
