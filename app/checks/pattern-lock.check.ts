// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A pattern on the lock screen opens hidden chats, with their space still locked: which dots a
// finger takes and which patterns may be set (lib/pattern.ts), how one is kept and tried
// (lock/hidden-way.ts), that nothing tells whether one is set, and that nothing of the space shows
// while they do (lib/open-link.ts onlyShows, lib/receiver.ts, lib/last-seen.ts, lib/safety.ts).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { fromBase64, randomBytes, setHardCost, setPbkdf2, toHex, webCryptoPbkdf2 } from '../lib/crypto';
import { onShownEnded, placeAlone, placeSeenKey, placeShown, shownAt, spaceSeenKey, spaceShown } from '../lib/last-seen';
import { lockShown } from '../lib/lock-shown';
import { HIDDEN_SCREENS, onlyPartOf, onlyShows } from '../lib/open-link';
import { dotAt, drawnTo, easyPattern, isPattern, PATTERN_LEAST, patternText, withDot, type Spot } from '../lib/pattern';
import { ownerLooks, ownerTouched, setShownCheck } from '../lib/safety';
import { hiddenAlone, onHiddenAloneChange, setHiddenAlone, setSpaceGated, spaceGated, stopSpaceRunning } from '../lib/space-running';
import { SamePasswordError, setLockPassword, unlock, loadLockConfig } from '../lock/config';
import { openHidden, prepareHidden, removeHiddenPassword, setHiddenPassword } from '../lock/hidden';
import { openPattern, openWay, prepareWays, removeWay, setPattern, setWay, SPACE_WAY, WAY_KEYS, wayOf, WeakWayError } from '../lock/hidden-way';
import { POCKETS } from '../lock/sealed-file';
import { SLOTS } from '../lock/slots';
import { FREE_TRIES, KEY_TRIES, LockedOutError, setUptimeForChecks, WAY_TRIES } from '../lock/tries';
import { keyHex } from './key-hex';
import { store } from './secure-memory';
import { useWasmCore } from './wasm-core';

useWasmCore();
setHardCost({ m: 64, t: 1 });
setPbkdf2(webCryptoPbkdf2()!);

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// Each check hours after the one before, so a wait never gets in the way where it is not meant to.
let at = Date.now();
let boot = 'one';
let up = 0;
const later = (ms = 6 * 3600_000) => {
  up += ms;
  return (at += ms);
};
setUptimeForChecks(() => ({ up, boot }));
const t = (name: string, fn: () => Promise<void>) =>
  test(name, async () => {
    store.clear();
    later(1000 * 3600_000);
    await fn();
  });

const GOOD = [0, 5, 2, 7, 10, 13, 8, 4, 9];
const OTHER = [3, 6, 1, 4, 9, 14, 11, 7, 10];
const spaceKey = randomBytes(32);
const hidden = randomBytes(32);

test('a finger takes each dot once, and one exactly between two with them', () => {
  assert.deepEqual(withDot([], 0), [0]);
  assert.deepEqual(withDot([0], 2), [0, 1, 2]);
  assert.deepEqual(withDot([0], 3), [0, 1, 2, 3]);
  assert.deepEqual(withDot([0], 15), [0, 5, 10, 15]);
  assert.deepEqual(withDot([3], 12), [3, 6, 9, 12]);
  // As a knight goes, no dot is between.
  assert.deepEqual(withDot([0], 6), [0, 6]);
  // Taken already: passed over, not taken twice.
  assert.deepEqual(withDot([1, 0], 2), [1, 0, 2]);
  const path = [0, 1];
  assert.equal(withDot(path, 0), path);
  for (const no of [-1, 16, 1.5, NaN]) assert.equal(withDot(path, no), path);
});

test('a fast finger misses no dot under its way, and one beside the dots takes none', () => {
  const mid = (dot: number): Spot => ({ x: (dot % 4) + 0.5, y: Math.floor(dot / 4) + 0.5 });
  assert.equal(dotAt(mid(6)), 6);
  assert.equal(dotAt({ x: 1, y: 1 }), -1);
  for (const out of [{ x: -0.2, y: 0.5 }, { x: 4.2, y: 0.5 }, { x: 0.5, y: 9 }, { x: NaN, y: 0 }]) assert.equal(dotAt(out), -1);
  // Told of only at the two ends.
  assert.deepEqual(drawnTo([0], mid(0), mid(3)), [0, 1, 2, 3]);
  assert.deepEqual(drawnTo([0], mid(0), mid(15)), [0, 5, 10, 15]);
  // Out of the field and back in, and nonsense from the phone.
  assert.deepEqual(drawnTo([0], mid(0), { x: 0.5, y: -40 }), [0]);
  assert.deepEqual(drawnTo([0], mid(0), { x: NaN, y: 1 }), [0]);
  // Drawn dot to dot, each pattern comes out as it is.
  for (const want of [GOOD, OTHER]) {
    let path: readonly number[] = [want[0]];
    for (let i = 1; i < want.length; i++) path = drawnTo(path, mid(want[i - 1]), mid(want[i]));
    assert.deepEqual(path, want);
  }
});

test('a pattern too short or too easy is not set: letters, frames, few turns', () => {
  assert.equal(PATTERN_LEAST, 8);
  assert.ok(isPattern(GOOD) && !easyPattern(GOOD) && isPattern(OTHER) && !easyPattern(OTHER));
  // A Z, a frame, a snake with no diagonal, an N.
  for (const easy of [[0, 1, 2, 3, 6, 9, 12, 13, 14, 15], [0, 1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4], [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12], [12, 8, 4, 0, 5, 10, 15, 11, 7, 3]]) assert.ok(easyPattern(easy), easy.join());
  assert.ok(!isPattern(GOOD.slice(0, 7)));
  assert.ok(!isPattern([0, 5, 2, 7, 10, 13, 8, 8]));
  assert.ok(!isPattern([0, 5, 2, 7, 10, 13, 8, 16]));
  // Two patterns never make one text.
  assert.equal(new Set([[1, 10], [11, 0], [1, 1, 0]].map(patternText)).size, 3);
});

t('a pattern opens the hidden chats it was set in, in their space only, and their PIN works as before', async () => {
  await setHiddenPassword(0, 1, 'pin-123456', hidden, at);
  await setPattern(0, spaceKey, { key: hidden, pocket: 1 }, GOOD, at);
  const place = await openPattern(0, spaceKey, GOOD, true, later());
  assert.deepEqual(place && { pocket: place.pocket, key: keyHex(place.key) }, { pocket: 1, key: toHex(hidden) });
  assert.equal((await openHidden(0, 'pin-123456', later()))?.pocket, 1);
  assert.equal(await openPattern(0, spaceKey, OTHER, true, later()), null);
  assert.equal(await openPattern(0, spaceKey, [...GOOD].reverse(), true, later()), null);
  assert.equal(await openPattern(1, spaceKey, GOOD, true, later()), null, 'another space');
  // With Erevos's own chats off they open nowhere, whatever is drawn.
  assert.equal(await openPattern(0, spaceKey, GOOD, false, later()), null);
});

t('what the phone keeps gives nothing to guess at without the space’s key', async () => {
  await setPattern(0, spaceKey, { key: hidden, pocket: 0 }, GOOD, at);
  assert.equal(await openPattern(0, randomBytes(32), GOOD, true, later()), null);
  // Nor does the pattern's text open it as a password would.
  assert.equal(await openHidden(0, patternText(GOOD), later()), null);
  const kept = [...store.values()].join();
  assert.ok(!kept.includes(patternText(GOOD)) && !kept.includes(toHex(hidden)));
});

// The same entries, of the same shape, whatever is set.
const shape = () => JSON.stringify([...store].sort(([a], [b]) => (a < b ? -1 : 1)).filter(([name]) => name.startsWith('erevos.hidden-way')).map(([name, value]) => [name, value.length, value.replace(/"[^"]{16,}"/g, '"…"')]));

t('nothing kept tells whether a pattern is set, and trying one takes the same work', async () => {
  await prepareHidden();
  assert.deepEqual([...store.keys()].filter((name) => name.startsWith('erevos.hidden-way')).sort(), [...WAY_KEYS].sort());
  for (const name of WAY_KEYS) assert.equal((JSON.parse(store.get(name)!) as unknown[]).length, SLOTS);
  assert.ok(store.has(WAY_TRIES), 'the count is there from the first start');
  const none = shape();
  const subtle = globalThis.crypto.subtle as { deriveBits: SubtleCrypto['deriveBits'] };
  const { deriveBits } = subtle;
  let derivations = 0;
  const work = async (run: () => Promise<unknown>) => {
    derivations = 0;
    subtle.deriveBits = (...args) => {
      derivations++;
      return deriveBits.apply(globalThis.crypto.subtle, args);
    };
    try {
      await run();
    } finally {
      subtle.deriveBits = deriveBits;
    }
    return derivations;
  };
  const without = await work(() => openPattern(0, spaceKey, GOOD, true, later()));
  const countNone = store.get(WAY_TRIES)!.replace(/\d+/g, '0');
  await setPattern(0, spaceKey, { key: hidden, pocket: 2 }, GOOD, later());
  assert.equal(shape(), none);
  assert.equal(without, POCKETS + 1);
  assert.equal(await work(() => openPattern(0, spaceKey, OTHER, true, later())), without, 'wrong');
  assert.equal(store.get(WAY_TRIES)!.replace(/\d+/g, '0'), countNone, 'counted alike');
  assert.equal(await work(() => openPattern(0, spaceKey, GOOD, true, later())), without, 'right');
  assert.equal(await work(() => openWay(0, spaceKey, 'pin', '123456', true, later())), without, 'a PIN');
  await removeWay(0, 2);
  assert.equal(shape(), none);
});

t('only who holds the hidden chats’ key can tell that something is set, and what', async () => {
  const place = { key: hidden, pocket: 3 };
  assert.equal(await wayOf(0, place), null);
  await setPattern(0, spaceKey, place, GOOD, later());
  assert.equal(await wayOf(0, place), 'pattern');
  assert.equal(await wayOf(0, { key: spaceKey, pocket: 3 }), null);
  assert.equal(await wayOf(0, { key: hidden, pocket: 2 }), null);
  const salts = new Set<string>();
  for (let i = 0; i < 3; i++) {
    await setWay(0, spaceKey, place, 'pin', '123456', later());
    salts.add((JSON.parse(store.get(WAY_KEYS[3])!) as { salt: string }[])[0].salt);
  }
  assert.equal(salts.size, 3, 'a new salt each time');
  for (const salt of salts) assert.equal(fromBase64(salt).length, 16);
  assert.equal(await wayOf(0, place), 'pin');
});

t('wrong patterns wait: five, then 30 seconds, doubling to an hour; the password never waits for them', async () => {
  await setLockPassword(0, 'real-1111', spaceKey);
  await setPattern(0, spaceKey, { key: hidden, pocket: 0 }, GOOD, at);
  const wrong = () => openPattern(0, spaceKey, OTHER, true, at);
  const passwordCount = store.get(KEY_TRIES);
  for (let i = 0; i < FREE_TRIES; i++) assert.equal(await wrong(), null);
  for (const wait of [30, 60, 120, 240, 480, 960, 1920, 3600]) {
    await assert.rejects(wrong(), (error) => error instanceof LockedOutError && error.until === at + wait * 1000);
    // The right one waits too, and is not told apart.
    await assert.rejects(openPattern(0, spaceKey, GOOD, true, at), LockedOutError);
    assert.ok((await unlock(await loadLockConfig(), 'real-1111', at)) !== null, 'the password opens meanwhile');
    // The phone's date moved forward ends nothing.
    await assert.rejects(openPattern(0, spaceKey, GOOD, true, at + 24 * 3600_000), LockedOutError);
    // Over on the clock nobody sets: one more try, and the next wait.
    at += wait * 1000;
    up += wait * 1000;
    if (wait < 3600) assert.equal(await wrong(), null);
  }
  // Over: the right one opens, and takes back only its own.
  const fails = () => (JSON.parse(store.get(WAY_TRIES)!) as { fails: number }).fails;
  const before = fails();
  assert.ok(await openPattern(0, spaceKey, GOOD, true, at));
  assert.equal(fails(), before);
  assert.equal((JSON.parse(store.get(KEY_TRIES)!) as { fails: number }).fails, (JSON.parse(passwordCount!) as { fails: number }).fails);
});

t('the phone started again begins the wait anew, and a check cut short still counts', async () => {
  for (let i = 0; i < FREE_TRIES; i++) await openPattern(0, spaceKey, OTHER, true, at);
  up = 5;
  boot = 'two';
  await assert.rejects(openPattern(0, spaceKey, GOOD, true, at), (error) => error instanceof LockedOutError && error.until === at + 30_000);
  later();
  // The keystore stops answering midway: counted before it was checked.
  const get = store.get.bind(store);
  const fails = () => (JSON.parse(get(WAY_TRIES)!) as { fails: number }).fails;
  await setPattern(0, spaceKey, { key: hidden, pocket: 0 }, GOOD, at);
  assert.equal(fails(), 5);
  store.get = (name: string) => {
    if (WAY_KEYS.includes(name)) throw new Error('no answer');
    return get(name);
  };
  try {
    await assert.rejects(openPattern(0, spaceKey, GOOD, true, at), /no answer/);
  } finally {
    store.get = get;
  }
  // The five from hours ago are let go of; this one is there, though it was the right pattern.
  assert.equal(fails(), 1);
});

t('set twice, the last one opens and the first no longer; a set cut short leaves the one before', async () => {
  const place = { key: hidden, pocket: 0 };
  await setPattern(0, spaceKey, place, GOOD, later());
  await setPattern(0, spaceKey, place, GOOD, later());
  assert.ok(await openPattern(0, spaceKey, GOOD, true, later()), 'the same again');
  const set = store.set.bind(store);
  store.set = (name: string, value: string) => {
    if (name === WAY_KEYS[0]) throw new Error('full');
    return set(name, value);
  };
  try {
    await assert.rejects(setPattern(0, spaceKey, place, OTHER, later()), /full/);
  } finally {
    store.set = set;
  }
  assert.ok(await openPattern(0, spaceKey, GOOD, true, later()));
  assert.equal(await openPattern(0, spaceKey, OTHER, true, later()), null);
  await setPattern(0, spaceKey, place, OTHER, later());
  assert.equal(await openPattern(0, spaceKey, GOOD, true, later()), null);
  assert.ok(await openPattern(0, spaceKey, OTHER, true, later()));
  // Two at once, in two pockets: both are kept.
  await Promise.all([setPattern(0, spaceKey, { key: hidden, pocket: 1 }, GOOD, later()), setPattern(0, spaceKey, { key: randomBytes(32), pocket: 2 }, [...GOOD].reverse(), later())]);
  assert.equal((await openPattern(0, spaceKey, GOOD, true, later()))?.pocket, 1);
  assert.equal((await openPattern(0, spaceKey, [...GOOD].reverse(), true, later()))?.pocket, 2);
});

t('one pattern opens one place: the pattern of another is refused, and that counts as a wrong try', async () => {
  await setPattern(0, spaceKey, { key: hidden, pocket: 0 }, GOOD, at);
  const mine = { key: randomBytes(32), pocket: 1 };
  for (let i = 0; i < FREE_TRIES; i++) await assert.rejects(setPattern(0, spaceKey, mine, GOOD, at), SamePasswordError);
  await assert.rejects(setPattern(0, spaceKey, mine, GOOD, at), LockedOutError);
  later();
  // The same dots in another space are its own.
  await setPattern(1, randomBytes(32), mine, GOOD, at);
  await assert.rejects(setPattern(0, spaceKey, mine, GOOD.slice(0, 7), later()), WeakWayError);
  await assert.rejects(setPattern(0, spaceKey, mine, [0, 1, 2, 3, 7, 11, 15, 14], later()), WeakWayError);
  await assert.rejects(setWay(0, spaceKey, mine, 'pin', '12345', later()), WeakWayError);
});

t('a PIN for the lock screen is one given for it: the hidden chats’ own opens nothing there', async () => {
  await setHiddenPassword(0, 0, '482916', hidden, at);
  assert.equal(await openWay(0, spaceKey, 'pin', '482916', true, later()), null);
  await setWay(0, spaceKey, { key: hidden, pocket: 0 }, 'pin', '482916', later());
  assert.equal((await openWay(0, spaceKey, 'pin', '482916', true, later()))?.pocket, 0);
  assert.equal(await openWay(0, spaceKey, 'pattern', '482916', true, later()), null);
  // The hidden chats' PIN changed: the one for the lock screen, perhaps the same, goes; a pattern stays.
  await setHiddenPassword(0, 0, '775533', hidden, later());
  assert.equal(await openWay(0, spaceKey, 'pin', '482916', true, later()), null);
  await setPattern(0, spaceKey, { key: hidden, pocket: 0 }, GOOD, later());
  await setHiddenPassword(0, 0, '118822', hidden, later());
  assert.ok(await openPattern(0, spaceKey, GOOD, true, later()));
});

t('a place set anew, or taken away, no longer opens with the pattern it had, even cut short', async () => {
  await prepareWays();
  const place = { key: hidden, pocket: 0 };
  await setHiddenPassword(0, 0, 'pin-123456', hidden, at);
  await setPattern(0, spaceKey, place, GOOD, later());
  const set = store.set.bind(store);
  store.set = (name: string, value: string) => {
    if (name === 'erevos.hidden-lock') throw new Error('stopped');
    return set(name, value);
  };
  try {
    await assert.rejects(setHiddenPassword(0, 0, 'new-123456', null, later()), /stopped/);
  } finally {
    store.set = set;
  }
  assert.equal(await openPattern(0, spaceKey, GOOD, true, later()), null, 'the pattern goes first');
  await setPattern(0, spaceKey, place, GOOD, later());
  await setHiddenPassword(0, 0, 'new-123456', null, later());
  assert.equal(await openPattern(0, spaceKey, GOOD, true, later()), null);
  await setPattern(0, spaceKey, place, GOOD, later());
  await removeHiddenPassword(0, 0);
  assert.equal(await openPattern(0, spaceKey, GOOD, true, later()), null);
});

test('with only hidden chats open, a screen shows only when it is surely theirs', () => {
  assert.equal(onlyShows('hidden', 'index'), 'shown');
  assert.equal(onlyShows('hidden', 'chat', { hidden: 'open' }), 'shown');
  for (const params of [undefined, {}, { contact: 'aa' }, { hidden: '1' }, { hidden: 'call' }, { hidden: ['open'] }]) assert.equal(onlyShows('hidden', 'chat', params), 'locked');
  for (const screen of HIDDEN_SCREENS) {
    assert.equal(onlyShows('hidden', screen, { hidden: '1' }), 'place', screen);
    assert.equal(onlyShows('hidden', screen), 'locked', screen);
    assert.equal(onlyShows('hidden', screen, { hidden: '0' }), 'locked', screen);
    // Each reads whose it is from that very param.
    assert.match(read(`app/${screen}.tsx`), /hidden === '1'/, screen);
  }
  assert.equal(onlyShows('hidden', 'collection-send', { collection: 'a' }), 'place');
  assert.doesNotMatch(read('app/collection-send.tsx'), /spaceChats|spacePlace|spaceCollection/);
  // Whatever they are asked with, the space's own never do.
  for (const screen of ['settings', 'security', 'sms', 'phone', 'group', 'myself', 'share', 'backup', 'log', 'starred', 'person-chat', 'no-such-screen']) assert.equal(onlyShows('hidden', screen, { hidden: '1' }), 'locked', screen);
  // The SMS and the Contacts alone, as before.
  assert.equal(onlyShows('sms', 'sms'), 'shown');
  assert.equal(onlyShows('sms', 'chat', { hidden: 'open' }), 'locked');
  assert.equal(onlyShows('contacts', 'contacts'), 'shown');
  // No link from outside, nor held, opens hidden chats alone.
  for (const href of ['/chat?hidden=open', '/contacts?hidden=1', '/?show=hidden', '/']) assert.notEqual(onlyPartOf(href), 'hidden');
});

test('behind the password screen again, the screens stay told that only hidden chats were open', () => {
  assert.equal(lockShown({ kind: 'locked', behind: 0 }, 'hidden').only, 'hidden');
});

test('while they show, the space counts as locked, and the owner as looking', async () => {
  const { appShown, onAppShown, onPlaceAppShown, placeAppShown, setAppShown, setPlaceShown } = await import('../lib/receiver');
  const heard: string[] = [];
  const stops = [onAppShown((on) => heard.push(`space ${on}`)), onPlaceAppShown((on) => heard.push(`place ${on}`)), onHiddenAloneChange(() => heard.push(`alone ${hiddenAlone()}`))];
  setAppShown(false);
  heard.length = 0;
  setSpaceGated(true);
  assert.equal(ownerLooks(), false);
  setHiddenAlone(true);
  setPlaceShown(true);
  assert.deepEqual(heard, ['alone true', 'place true']);
  assert.ok(spaceGated() && !appShown() && placeAppShown());
  ownerTouched();
  assert.ok(ownerLooks(), 'the person-in-danger switch is put off by who drew the pattern');
  // The same said twice tells no one twice.
  setHiddenAlone(true);
  setPlaceShown(true);
  assert.equal(heard.length, 2);
  // Locked again: as before.
  setHiddenAlone(false);
  setPlaceShown(false);
  assert.ok(!ownerLooks() && !placeAppShown());
  // Unlocked with the password, both show; the place is told once.
  heard.length = 0;
  setAppShown(true);
  assert.deepEqual(heard, ['space true', 'place true']);
  // The space closing ends it too, and without the password screen in front there is no such thing.
  setHiddenAlone(true);
  stopSpaceRunning();
  assert.equal(hiddenAlone(), false);
  setHiddenAlone(true);
  assert.equal(hiddenAlone(), false);
  setHiddenAlone(false);
  stops.forEach((stop) => stop());
  setShownCheck(() => false);
});

test('their contacts are told when they were open, and the space’s contacts nothing', () => {
  const ended: string[] = [];
  const stop = onShownEnded((key) => ended.push(key));
  spaceShown(4, 1_000);
  spaceShown(null, 2_000);
  ended.length = 0;
  placeAlone(4, 5_000);
  assert.equal(shownAt(spaceSeenKey(4), 5_500), 2_000);
  placeShown({ space: 4, pocket: 2 }, 6_000);
  assert.equal(shownAt(placeSeenKey(4, 2), 6_500), 6_500);
  assert.equal(shownAt(spaceSeenKey(4), 6_500), 2_000);
  // Erevos away and back, then closed.
  placeAlone(null, 7_000);
  placeAlone(4, 8_000);
  placeShown(null, 9_000);
  placeAlone(null, 9_500);
  assert.deepEqual(ended, [placeSeenKey(4, 2), placeSeenKey(4, 2)]);
  assert.equal(shownAt(spaceSeenKey(4), 10_000), 2_000);
  stop();
});

test('the lock screen offers a pattern to everyone, opens on the password, and never says «hidden»', () => {
  const gate = read('lock/gate.tsx');
  assert.match(gate, /useState<'password' \| 'pattern'>\('password'\)/);
  // Nothing remembers which was used.
  assert.doesNotMatch(gate, /secureSet|AsyncStorage|localStorage/);
  const said = [...gate.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  assert.ok(said.length > 15);
  for (const words of said) assert.doesNotMatch(words, /hidden/i);
  // A pattern opens nothing while no space goes on behind.
  assert.match(gate, /if \(busy \|\| !ready\) return;/);
  assert.match(gate, /if \(!behind\) return onHidden\(place\);/);
  // Its field shows no line there.
  for (const pad of gate.matchAll(/<PatternPad[^>]*/g)) assert.doesNotMatch(pad[0], /\bline\b|onDots/);
});

test('nothing of the space is behind hidden chats opened so, and they close to the password screen', () => {
  const chat = read('app/chat.tsx');
  assert.match(chat, /\{alone \? null : \(\n\s+<View style=\{\[layout\.screen, hiddenKey && layout\.gone\]\}>\n\s+<Chat\n\s+hiddenKey=\{null\}/);
  assert.match(chat, /if \(lockRef\.current\.alone\) lockRef\.current\.lockNow\(\);\n\s+setHiddenPlace\(null\);/);
  assert.match(chat, /if \(alone && !hiddenPlace\) lockRef\.current\.lockNow\(\);/);
  // What touches the space, or sets a PIN, waits for the password.
  for (const name of ['moveToSpace', 'moveToHidden']) {
    const body = chat.slice(chat.indexOf(`async function ${name}(`));
    assert.match(body.slice(0, 600), /if \(lock\.only === 'hidden'\) return passwordFirst\(\);/, name);
  }
  const home = read('app/index.tsx');
  assert.match(home, /return only === 'hidden' \? <UnderHidden \/>/);
  const layout = read('app/_layout.tsx');
  assert.match(layout, /\{lockState\.only === 'hidden' \? null : <InAppNoticeHost \/>\}/);
  assert.match(layout, /locked=\{!!locked \|\| lockState\.only === 'hidden'\}/);
  const opened = layout.slice(layout.indexOf('const hiddenOpened = '), layout.indexOf('const goOn = '));
  assert.doesNotMatch(opened, /setSpaceGated|refreshKnownNames|note\(/, 'the space stays locked, and the log says nothing');
  const order = ['dropLink();', 'handOverHidden(place);', 'setHiddenAlone(true);', "only: 'hidden'", "router.push('/chat?hidden=open'"];
  assert.deepEqual([...order].sort((a, b) => opened.indexOf(a) - opened.indexOf(b)), order);
});

test('a browser never says whether a screen reader is on, so the pattern shows there, with a button for the PIN', () => {
  for (const file of ['lock/gate.tsx', 'components/hidden-way-sheet.tsx']) {
    const source = read(file);
    assert.match(source, /const reader = Platform\.OS === 'web' \? typed : heard;/, file);
    assert.match(source, /setTyped\(true\)/, file);
  }
});

test('hidden chats opened with a pattern close to the password screen at once, whichever way they close', () => {
  const layout = read('app/_layout.tsx');
  assert.match(layout, /if \(!onlyHidden\) return;\n\s+let opened = openHiddenPlace\(\) !== null;\n\s+return onHiddenPlaceChange\(/);
  assert.match(layout, /else if \(opened && !gating\.current && current\.kind === 'open' && current\.only === 'hidden'\) relock\(\)\.catch\(fail\);/);
});

t('a pattern set for the space opens the space, one of its hidden chats only them, and neither can be both', async () => {
  await prepareHidden();
  const own = { key: spaceKey, pocket: SPACE_WAY };
  const place = { key: hidden, pocket: 1 };
  assert.equal(await wayOf(0, own), null);
  await setPattern(0, spaceKey, place, GOOD, at);
  // The hidden chats' own pattern is refused for the space, in the words of any other refusal, and counted.
  await assert.rejects(setPattern(0, spaceKey, own, GOOD, later()), SamePasswordError);
  assert.equal(await wayOf(0, own), null);
  await setPattern(0, spaceKey, own, OTHER, later());
  await assert.rejects(setPattern(0, spaceKey, place, OTHER, later()), SamePasswordError);
  assert.equal(await wayOf(0, own), 'pattern');
  const opened = await openPattern(0, spaceKey, OTHER, true, later());
  assert.deepEqual(opened && { pocket: opened.pocket, key: keyHex(opened.key) }, { pocket: SPACE_WAY, key: toHex(spaceKey) });
  assert.equal((await openPattern(0, spaceKey, GOOD, true, later()))?.pocket, 1);
  // With Erevos's own chats off the space still opens, its hidden chats do not.
  assert.equal((await openPattern(0, spaceKey, OTHER, false, later()))?.pocket, SPACE_WAY);
  assert.equal(await openPattern(0, spaceKey, GOOD, false, later()), null);
  // Not from another space, nor without the space's key: after a start, until the password came.
  assert.equal(await openPattern(1, spaceKey, OTHER, true, later()), null);
  assert.equal(await openPattern(0, randomBytes(32), OTHER, true, later()), null);
  // Taken away, twice: only the hidden chats' one is left.
  await removeWay(0, SPACE_WAY);
  await removeWay(0, SPACE_WAY);
  assert.equal(await openPattern(0, spaceKey, OTHER, true, later()), null);
  assert.equal((await openPattern(0, spaceKey, GOOD, true, later()))?.pocket, 1);
});

t('a pattern of the space that could not be saved leaves the one before', async () => {
  await prepareHidden();
  const own = { key: spaceKey, pocket: SPACE_WAY };
  await setPattern(0, spaceKey, own, GOOD, at);
  const set = store.set.bind(store);
  store.set = (name: string, value: string) => {
    if (name === WAY_KEYS[SPACE_WAY]) throw new Error('full');
    return set(name, value);
  };
  try {
    await assert.rejects(setPattern(0, spaceKey, own, OTHER, later()), /full/);
  } finally {
    store.set = set;
  }
  assert.equal(await openPattern(0, spaceKey, OTHER, true, later()), null);
  assert.equal((await openPattern(0, spaceKey, GOOD, true, later()))?.pocket, SPACE_WAY);
});

test('the pattern of the space is set only with its password, opens as the password does, and goes with the lock', () => {
  const security = read('app/security.tsx');
  assert.match(security, /if \(!\(await ownSpaceKey\(space, password\)\)\) return false;\n\s+setEditing\(null\);\n\s+setDrawing\(/);
  assert.match(security, /try \{\n\s+await removeWay\(space, SPACE_WAY\);\n\s+\} catch \{\n\s+return setNote\([^\n]+\n\s+\}\n\s+await removePasswordLock\(/);
  assert.match(read('lock/gate.tsx'), /if \(!place \|\| !live\.current\) return;\n\s+if \(!behind\) return onHidden\(place\);\n\s+setBusy\(true\);\n\s+try \{\n\s+await onUnlock\(behind\);\n\s+\} catch \(e\) \{[^}]+setError/);
});
