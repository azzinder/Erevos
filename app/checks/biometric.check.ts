// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Unlocking with a fingerprint or face (lock/biometric.ts), with a stand-in for Android's
// Keystore and prompt. The phone's own side (modules/erevos-biometric) is tried on the phone; how
// it makes its key is read here from its source.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { decryptText, encryptText, fromBase64, randomBytes, setHardCost, setPbkdf2, toBase64, toHex, webCryptoPbkdf2 } from '../lib/crypto';
import {
  BiometricError,
  biometricAgain,
  biometricAway,
  biometricAwayWhileOn,
  biometricOffered,
  biometricWords,
  biometricOfferedBefore,
  biometricOn,
  biometricRenewWanted,
  KEY_VERSION,
  renewBiometric,
  skipBiometricRenew,
  turnOffBiometric,
  turnOnBiometric,
  unlockWithBiometric,
  UNUSABLE_MOST,
  type BiometricSealer,
  type KeyState,
  logKind,
} from '../lock/biometric';
import { loadLockConfig, removePasswordLock, setLockPassword, unlock } from '../lock/config';
import { EMPTY_SPACE, prepareSpaces, saveSpaceData } from '../lock/space-data';
import { LOCKED_MOST, lockedNotesWaiting, noteWhileLocked } from '../lib/debug-log';
import { store } from './secure-memory';
import { useWasmCore } from './wasm-core';
import { keyHex } from './key-hex';
import type { StoreKey } from '../lib/store-key';

useWasmCore();
// Argon2id at a small cost, so the many unlocks here run quick; its full cost has its own check.
setHardCost({ m: 64, t: 1 });

setPbkdf2(webCryptoPbkdf2()!);
// Each check well after the one before, so the wait after wrong passwords never gets in the way.
let clock = Date.now();
Date.now = () => (clock += 2 * 3600_000);

const PROMPT = { title: 'Erevos', cancel: 'Cancel' };
const ENTRY = 'erevos.biometric';

// Android's side, in memory: a Keystore key made anew by each seal, which a "fingerprint change"
// drops, and a prompt the owner may close.
class FakePhone implements BiometricSealer {
  key: Uint8Array | null = null;
  dropped = false;
  closePrompt = false;
  // The phone itself locked, as when an Erevos call shows over its lock screen: the key cannot be
  // used then, and Android says so in its own words, not as a dropped key.
  phoneLocked = false;
  // The key broken otherwise than dropped, or the Keystore not answering: its state cannot be
  // told, and each use on an unlocked phone says only that the key could not be used.
  broken = false;
  // The prompt says yes and the Keystore does not take it (#167): «User not authenticated».
  unconfirmed = false;
  // Everything ever given to seal, to see what was sealed.
  sealed: string[] = [];
  // The Keystore refuses even a new key at once (#167, his phone on build 130).
  refuseNew = false;
  // No strong fingerprint or face set up on the phone.
  bare = false;
  // How many times the Keystore was asked whether the key still works: each one is a use of the key started.
  asked = 0;
  available = () => !this.bare;
  // What Android answers while it offers none (#287).
  says = 'unset';
  why = () => (this.bare ? this.says : null);
  // Off the app's own thread on the phone, so it answers later.
  keyState = async (): Promise<KeyState> => {
    this.asked++;
    return this.key ? (this.dropped ? 'invalidated' : this.phoneLocked || this.broken ? 'unknown' : 'valid') : 'none';
  };
  async seal(data: string) {
    this.key = randomBytes(32);
    this.dropped = false;
    if (this.closePrompt) throw new BiometricError('cancelled');
    if (this.refuseNew) throw new BiometricError('unconfirmed', 'words', 'new-usernotauthenticated');
    this.sealed.push(data);
    return { iv: toBase64(randomBytes(12)), data: encryptText(this.key, data) };
  }
  async open({ data }: { iv: string; data: string }) {
    if (!this.key || this.dropped) throw new BiometricError('invalidated');
    if (this.phoneLocked) throw new BiometricError('failed', 'Unlock the phone');
    if (this.broken) throw new BiometricError('unusable', 'Failed to obtain information about key');
    if (this.unconfirmed) throw new BiometricError('unconfirmed', biometricWords('unconfirmed'), 'UserNotAuthenticatedException');
    if (this.closePrompt) throw new BiometricError('cancelled');
    try {
      return decryptText(this.key, data);
    } catch {
      throw new BiometricError('invalidated');
    }
  }
  forget = () => {
    this.key = null;
  };
}

const real = randomBytes(32);
const decoy = randomBytes(32);

// The lock on, with a second password, and both spaces with their entries.
async function locked() {
  store.clear();
  await setLockPassword(0, 'real-1111', real);
  await setLockPassword(1, 'decoy-2222', decoy);
  await saveSpaceData(0, real, EMPTY_SPACE);
  await saveSpaceData(1, decoy, EMPTY_SPACE);
  await prepareSpaces(2);
}

const fails = () => (JSON.parse(store.get('erevos.lock-tries') ?? '{"fails":0}') as { fails: number }).fails;
const opened = (r: { space: number; key: StoreKey } | null) => r && { space: r.space, key: keyHex(r.key) };

test("off unless turned on, and turned on only with the space's own password", async () => {
  await locked();
  const phone = new FakePhone();
  assert.equal(await biometricOn(phone), false);
  assert.equal(await unlockWithBiometric(phone, PROMPT), null);
  // A wrong password, or another space's, turns nothing on, and a wrong one counts as a wrong try.
  // (Counted over what time has not let go of yet: here each check comes two hours after the one before.)
  assert.equal(await turnOnBiometric(phone, 0, 'nope', PROMPT), false);
  assert.ok(fails() >= 1);
  assert.equal(await turnOnBiometric(phone, 0, 'decoy-2222', PROMPT), false);
  assert.equal(await biometricOn(phone), false);
  assert.equal(phone.key, null);

  assert.equal(await turnOnBiometric(phone, 0, 'real-1111', PROMPT), true);
  assert.equal(await biometricOn(phone), true);
  assert.deepEqual(opened(await unlockWithBiometric(phone, PROMPT)), { space: 0, key: toHex(real) });
  // The key is kept only sealed by the Keystore key.
  assert.ok(![...store.values()].some((v) => v.includes(toHex(real)) || v.includes(toBase64(real))));
  // The password always works too.
  assert.deepEqual(opened(await unlock(await loadLockConfig(), 'real-1111')), { space: 0, key: toHex(real) });
});

test("turned on in a second password's space, it stores the same and opens nothing", async () => {
  await locked();
  const first = new FakePhone();
  await turnOnBiometric(first, 0, 'real-1111', PROMPT);
  const shape = (store.get(ENTRY) ?? '').replace(/[A-Za-z0-9+/=]{8,}/g, (m) => `${m.length}`);

  await locked();
  const phone = new FakePhone();
  assert.equal(await turnOnBiometric(phone, 1, 'real-1111', PROMPT), false);
  assert.equal(await turnOnBiometric(phone, 1, 'decoy-2222', PROMPT), true);
  assert.equal((store.get(ENTRY) ?? '').replace(/[A-Za-z0-9+/=]{8,}/g, (m) => `${m.length}`), shape);
  // It shows on, as in the first space, but never seals that space's key.
  assert.equal(await biometricOn(phone), true);
  assert.ok(!phone.sealed.some((data) => toHex(fromBase64(data)) === toHex(decoy)));
  // A fingerprint opens neither space: it turns itself off, and the passwords still work.
  assert.equal(await unlockWithBiometric(phone, PROMPT), null);
  assert.equal(await biometricOn(phone), false);
  assert.equal(store.get(ENTRY), undefined);
  assert.equal(phone.key, null);
  assert.deepEqual(opened(await unlock(await loadLockConfig(), 'decoy-2222')), { space: 1, key: toHex(decoy) });
  assert.deepEqual(opened(await unlock(await loadLockConfig(), 'real-1111')), { space: 0, key: toHex(real) });
});

test('turned on in a second space after the first, it replaces what the first sealed', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  await turnOnBiometric(phone, 1, 'decoy-2222', PROMPT);
  assert.equal(await unlockWithBiometric(phone, PROMPT), null);
  assert.equal(await biometricOn(phone), false);
});

test('when Android drops its key, as fingerprints change, it is off, the same as when it opens nothing', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.dropped = true;
  assert.equal(await unlockWithBiometric(phone, PROMPT), null);
  assert.equal(store.get(ENTRY), undefined);

  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.dropped = true;
  assert.equal(await biometricOn(phone), false);
  assert.equal(store.get(ENTRY), undefined);
});

test('while the phone itself is locked, it stays on, and works again once the phone is unlocked', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.phoneLocked = true;
  assert.equal(await biometricOn(phone), true);
  await assert.rejects(unlockWithBiometric(phone, PROMPT), (e) => e instanceof BiometricError && e.reason === 'failed');
  assert.notEqual(store.get(ENTRY), undefined);
  assert.notEqual(phone.key, null);
  phone.phoneLocked = false;
  assert.equal(await biometricOn(phone), true);
  assert.deepEqual(opened(await unlockWithBiometric(phone, PROMPT)), { space: 0, key: toHex(real) });
});

const UNUSABLE = 'erevos.biometric-unusable';
const unusable = (e: unknown) => e instanceof BiometricError && e.reason === 'unusable';
// As many tries in a row as do not yet turn it off, each saying so in Android's words.
async function almostOff(phone: FakePhone) {
  for (let n = 1; n < UNUSABLE_MOST; n++) await assert.rejects(unlockWithBiometric(phone, PROMPT), unusable);
}

test('a key broken otherwise than dropped turns it off after a few tries in a row, so its button does not fail for ever', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.broken = true;
  // Its state cannot be told, so it stays on, and the first tries change nothing.
  assert.equal(await biometricOn(phone), true);
  await almostOff(phone);
  assert.notEqual(store.get(ENTRY), undefined);
  assert.notEqual(phone.key, null);
  assert.equal(await biometricOn(phone), true);
  // The next one in a row: off, as for a dropped key, and the password opens Erevos.
  assert.equal(await unlockWithBiometric(phone, PROMPT), null);
  assert.equal(store.get(ENTRY), undefined);
  assert.equal(store.has(UNUSABLE), false);
  assert.equal(phone.key, null);
  assert.equal(await biometricOn(phone), false);
  assert.ok(await unlock(await loadLockConfig(), 'real-1111'));
});

test('a yes the Keystore did not take never turns it off, however often, and says so in words, not Android\'s English (#167)', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.unconfirmed = true;
  for (let i = 0; i < UNUSABLE_MOST + 2; i++) {
    const e = await unlockWithBiometric(phone, PROMPT).then(() => null, (error: unknown) => error);
    assert.ok(e instanceof BiometricError && e.reason === 'unconfirmed');
    assert.doesNotMatch(e.message, /User not authenticated/);
  }
  assert.notEqual(store.get(ENTRY), undefined);
  assert.equal(store.has(UNUSABLE), false);
  assert.equal(await biometricOn(phone), true);
  phone.unconfirmed = false;
  assert.ok(await unlockWithBiometric(phone, PROMPT));
});

test('the native side never sends Android\'s English words for a key it could not use (#167)', () => {
  const kt = readFileSync(join(import.meta.dirname, '../modules/erevos-biometric/android/src/main/java/expo/modules/erevosbiometric/ErevosBiometricModule.kt'), 'utf8');
  // Straight, or wrapped as doFinal wraps the Keystore's answer.
  assert.match(kt, /if \(cause is UserNotAuthenticatedException\) return "unconfirmed"/);
  assert.match(kt, /contains\("not authenticated", ignoreCase = true\)/);
  for (const step of ['new', 'start', 'use']) assert.match(kt, new RegExp(`promise\\.reject\\(notUsable\\(e\\), kindOf\\("${step}", e\\), e\\)`));
  assert.doesNotMatch(kt, /"unusable", e\.message/);
  const index = readFileSync(join(import.meta.dirname, '../modules/erevos-biometric/index.ts'), 'utf8');
  assert.match(index, /biometricWords\('unconfirmed'\)/);
  assert.match(index, /biometricWords\('unusable'\)/);
  // Only the kind is made fit for the log: the others keep Android's words, which the screens show
  // (Greek lockout words, «Erevos is not showing»), and «No key» stays «No key».
  assert.equal((index.match(/logKind\(message\)/g) ?? []).length, 2);
  assert.match(index, /const message = e instanceof Error \? e\.message : String\(e\);/);
  assert.match(index, /code === 'cancelled' \|\| code === 'invalidated' \? code : 'failed', message\)/);
});

test('the kind of a Keystore error reaches the debug log, not «?» (#167, build 130)', () => {
  const kept = /^[a-z0-9][a-z0-9-]{0,39}$/; // lib/debug-log.ts WORD
  for (const said of [
    'start-usernotauthenticated',
    'start-keystore-6',
    'UserNotAuthenticatedException<KeyStoreException',
    'IllegalBlockSizeException<KeyStoreException<KeyStoreException',
    '',
  ]) {
    const kind = logKind(said);
    if (kind) assert.match(kind, kept, said);
  }
  assert.equal(logKind('UserNotAuthenticatedException<KeyStoreException'), 'usernotauthenticated-keystore');
  assert.equal(logKind('start-keystore-6'), 'start-keystore-6');
  const kt = readFileSync(join(import.meta.dirname, '../modules/erevos-biometric/android/src/main/java/expo/modules/erevosbiometric/ErevosBiometricModule.kt'), 'utf8');
  assert.match(kt, /removeSuffix\("Exception"\)\.lowercase\(\)/);
  assert.match(kt, /numericErrorCode/);
});

test('a new key the phone refuses while turning it on is noted, by kind only (#167)', async () => {
  await locked();
  const phone = new FakePhone();
  phone.refuseNew = true;
  const before = lockedNotesWaiting();
  await assert.rejects(turnOnBiometric(phone, 0, 'real-1111', PROMPT), (e: unknown) => e instanceof BiometricError && e.reason === 'unconfirmed');
  assert.equal(lockedNotesWaiting(), Math.min(LOCKED_MOST, before + 1));
  assert.equal(await biometricOn(phone), false);
});

test('a Keystore that only misses an answer now and then does not turn it off: the count starts again each time the key is ready', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  // Misses, then a fingerprint that opens: as often as it likes.
  for (let round = 0; round < 3; round++) {
    phone.broken = true;
    await almostOff(phone);
    phone.broken = false;
    assert.deepEqual(opened(await unlockWithBiometric(phone, PROMPT)), { space: 0, key: toHex(real) });
    assert.equal(store.has(UNUSABLE), false);
  }
  // A prompt that showed and was closed says the key was ready as well.
  phone.broken = true;
  await almostOff(phone);
  phone.broken = false;
  phone.closePrompt = true;
  await assert.rejects(unlockWithBiometric(phone, PROMPT), (e) => e instanceof BiometricError && e.reason === 'cancelled');
  phone.closePrompt = false;
  phone.broken = true;
  await almostOff(phone);
  assert.notEqual(store.get(ENTRY), undefined);
  // The phone itself locked says nothing of the key: never counted, and what was counted stays.
  phone.phoneLocked = true;
  for (let n = 0; n < UNUSABLE_MOST * 2; n++) {
    await assert.rejects(unlockWithBiometric(phone, PROMPT), (e) => e instanceof BiometricError && e.reason === 'failed');
  }
  assert.equal(store.get(UNUSABLE), String(UNUSABLE_MOST - 1));
  assert.notEqual(store.get(ENTRY), undefined);
  phone.phoneLocked = false;
  // Turned on anew, it starts from nothing: a new key.
  phone.broken = false;
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  assert.equal(store.has(UNUSABLE), false);
  phone.broken = true;
  await almostOff(phone);
  assert.equal(await biometricOn(phone), true);
  // And turning it off by hand leaves no count behind.
  await turnOffBiometric(phone);
  assert.equal(store.has(UNUSABLE), false);
});

test('closing the prompt changes nothing when unlocking, and leaves it off when turning on', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.closePrompt = true;
  await assert.rejects(unlockWithBiometric(phone, PROMPT), (e) => e instanceof BiometricError && e.reason === 'cancelled');
  phone.closePrompt = false;
  assert.equal(await biometricOn(phone), true);

  phone.closePrompt = true;
  await assert.rejects(turnOnBiometric(phone, 0, 'real-1111', PROMPT), BiometricError);
  phone.closePrompt = false;
  assert.equal(await biometricOn(phone), false);
});

test('a fingerprint leaves the count of wrong passwords as it was', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  await unlock(await loadLockConfig(), 'wrong-1');
  const tries = fails();
  assert.ok(tries > 0);
  assert.equal((await unlockWithBiometric(phone, PROMPT))?.space, 0);
  assert.equal(fails(), tries);
});

test('turning the lock off turns it off too, and it is not offered where the phone cannot', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  await removePasswordLock(0, real);
  assert.equal(await biometricOn(phone), false);
  assert.equal(store.get(ENTRY), undefined);

  await locked();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.available = () => false;
  assert.equal(await biometricOn(phone), false);
  await turnOffBiometric(phone);
  assert.equal(store.get(ENTRY), undefined);
  assert.equal(phone.key, null);
});

test("the password screen's button asks nothing of the Keystore, and is there with the screen", async () => {
  await locked();
  const phone = new FakePhone();
  const config = await loadLockConfig();
  // Off: no button, at first and after it was asked.
  await turnOffBiometric(phone);
  assert.equal(biometricOfferedBefore(), false);
  assert.equal(await biometricOffered(phone, config), false);
  assert.equal(biometricOfferedBefore(), false);

  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  // Turned on: the next password screen has it from its first picture.
  assert.equal(biometricOfferedBefore(), true);
  phone.asked = 0;
  assert.equal(await biometricOffered(phone, config), true);
  assert.equal(await biometricOffered(phone), true);
  assert.equal(phone.asked, 0);

  // A key Android dropped still shows the button: pressing it finds out, turns it off, and the next screen has none.
  phone.dropped = true;
  assert.equal(await biometricOffered(phone, config), true);
  assert.equal(phone.asked, 0);
  assert.notEqual(store.get(ENTRY), undefined);
  assert.equal(await unlockWithBiometric(phone, PROMPT), null);
  assert.equal(biometricOfferedBefore(), false);
  assert.equal(await biometricOffered(phone, config), false);

  // A phone with no fingerprint or face set up any more: no button, and nothing is turned off by looking.
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.bare = true;
  assert.equal(await biometricOffered(phone, config), false);
  assert.equal(biometricOfferedBefore(), false);
  assert.notEqual(store.get(ENTRY), undefined);
  phone.bare = false;
  assert.equal(await biometricOffered(phone, config), true);

  // The lock turned off: no button, whatever is still kept; the setting's own look turns it off.
  await removePasswordLock(0, real);
  assert.equal(await biometricOffered(phone), false);
  assert.equal(await biometricOffered(phone, await loadLockConfig()), false);
  assert.equal(phone.asked, 0);
  assert.equal(await biometricOn(phone), false);
  assert.equal(phone.asked, 1);
  assert.equal(store.get(ENTRY), undefined);
});

test('where the setting shows, the Keystore is asked whether its key still works, and may answer later', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.asked = 0;
  assert.equal(await biometricOn(phone), true);
  assert.equal(phone.asked, 1);
  assert.equal(biometricOfferedBefore(), true);
  phone.dropped = true;
  assert.equal(await biometricOn(phone), false);
  assert.equal(biometricOfferedBefore(), false);
});

test("the phone's key is made in its secure area, for a strong check before each single use", () => {
  const source = readFileSync(join(import.meta.dirname, '../modules/erevos-biometric/android/src/main/java/expo/modules/erevosbiometric/ErevosBiometricModule.kt'), 'utf8');
  const code = source.replace(/\/\/.*$/gm, '');
  // Not in the separate security chip: each use of a key there began before Android's prompt
  // could show, a moment or more late (#76), and the chip keeps it no safer, since it takes the
  // secure area's word for the fingerprint or face check.
  assert.doesNotMatch(code, /StrongBox/);
  const start = code.indexOf('private fun newKey()');
  assert.ok(start >= 0);
  const made = code.slice(start, code.indexOf('generateKey()', start));
  for (const rule of [
    /setKeySize\(256\)/,
    /setBlockModes\(KeyProperties\.BLOCK_MODE_GCM\)/,
    /setUserAuthenticationRequired\(true\)/,
    /setUserAuthenticationParameters\(0, KeyProperties\.AUTH_BIOMETRIC_STRONG\)/,
    /setInvalidatedByBiometricEnrollment\(true\)/,
  ]) {
    assert.match(made, rule);
  }
  // Not «only on an unlocked phone»: the Keystore then refused even a new key at once (#167).
  assert.doesNotMatch(code, /setUnlockedDeviceRequired/);
  // Each use waits for the prompt: the cipher goes to Android with it, and is used only after.
  assert.match(code, /BiometricPrompt\.CryptoObject\(cipher\)/);
});

test("the first space's entry not read this once (the store did not answer) leaves it on, and asks the password (#151)", async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  const kept = store.get('erevos.space.0')!;
  store.delete('erevos.space.0');
  await assert.rejects(unlockWithBiometric(phone, PROMPT), (e: unknown) => e instanceof BiometricError && e.reason === 'failed');
  assert.ok(store.get(ENTRY));
  store.set('erevos.space.0', kept);
  assert.deepEqual(opened(await unlockWithBiometric(phone, PROMPT)), { space: 0, key: toHex(real) });
});

test('each outcome waits, with no space open, to be noted in the log of the next space opened (#151)', async () => {
  await locked();
  const phone = new FakePhone();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  const before = lockedNotesWaiting();
  await unlockWithBiometric(phone, PROMPT);
  phone.dropped = true;
  await unlockWithBiometric(phone, PROMPT);
  assert.equal(lockedNotesWaiting(), Math.min(LOCKED_MOST, before + 2));
  for (let i = 0; i < LOCKED_MOST + 5; i++) noteWhileLocked('lock', 'biometric-ok');
  assert.equal(lockedNotesWaiting(), LOCKED_MOST);
});

// #208: his phone, a key made before #167 (with the unlocked-device rule), refused as «user not
// authenticated» at the start after the phone was unlocked by Smart Lock, say.
async function withOldKey(phone: FakePhone) {
  await locked();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  const kept = JSON.parse(store.get(ENTRY)!) as { iv: string; data: string; v?: number };
  assert.equal(kept.v, KEY_VERSION, 'a key made now says it is of the new kind');
  store.set(ENTRY, JSON.stringify({ iv: kept.iv, data: kept.data }));
}

test('an older key the phone refuses as unconfirmed is offered for renewal after the password; a new one never is (#208)', async () => {
  const phone = new FakePhone();
  await withOldKey(phone);
  assert.equal(await biometricRenewWanted(phone), false, 'nothing refused yet');
  phone.unconfirmed = true;
  await unlockWithBiometric(phone, PROMPT).catch(() => undefined);
  assert.equal(await biometricRenewWanted(phone), true);
  await skipBiometricRenew();
  assert.equal(await biometricRenewWanted(phone), false, 'Not now: not again until it is refused again');
  // A new key refused so (the Keystore only missing it) is not offered: renewing would change nothing.
  await locked();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  await unlockWithBiometric(phone, PROMPT).catch(() => undefined);
  assert.equal(await biometricRenewWanted(phone), false);
});

test('renewing seals what the older key held with a new key, in any space, and it opens the first space as before (#208)', async () => {
  const phone = new FakePhone();
  await withOldKey(phone);
  phone.unconfirmed = true;
  await unlockWithBiometric(phone, PROMPT).catch(() => undefined);
  // Now the phone is in use the older key opens: what it held is sealed again, whichever space opened.
  phone.unconfirmed = false;
  const second = await unlock(await loadLockConfig(), 'decoy-2222');
  assert.equal(second?.space, 1);
  assert.equal(await renewBiometric(phone, second!, PROMPT), 'renewed');
  assert.equal(phone.sealed.at(-1), toBase64(real), 'the first space\'s key, not the open space\'s');
  assert.equal((JSON.parse(store.get(ENTRY)!) as { v?: number }).v, KEY_VERSION);
  assert.equal(await biometricRenewWanted(phone), false);
  assert.deepEqual(opened(await unlockWithBiometric(phone, PROMPT)), { space: 0, key: toHex(real) });
});

test('an older key still refused: the first space seals its own key, another keeps things as they were (#208)', async () => {
  const phone = new FakePhone();
  await withOldKey(phone);
  const before = store.get(ENTRY);
  phone.unconfirmed = true;
  const second = await unlock(await loadLockConfig(), 'decoy-2222');
  assert.equal(await renewBiometric(phone, second!, PROMPT), 'kept');
  assert.equal(store.get(ENTRY), before);
  const first = await unlock(await loadLockConfig(), 'real-1111');
  const sealedBefore = phone.sealed.length;
  assert.equal(await renewBiometric(phone, first!, PROMPT), 'renewed');
  assert.equal(phone.sealed.length, sealedBefore + 1);
  assert.equal(phone.sealed.at(-1), toBase64(real));
  phone.unconfirmed = false;
  assert.deepEqual(opened(await unlockWithBiometric(phone, PROMPT)), { space: 0, key: toHex(real) });
});

test('renewing: the first prompt closed changes nothing; the new key refused turns it off (#208)', async () => {
  const phone = new FakePhone();
  await withOldKey(phone);
  const before = store.get(ENTRY);
  const first = await unlock(await loadLockConfig(), 'real-1111');
  phone.closePrompt = true;
  const e = await renewBiometric(phone, first!, PROMPT).then(() => null, (error: unknown) => error);
  assert.ok(e instanceof BiometricError && e.reason === 'cancelled');
  assert.equal(store.get(ENTRY), before);
  phone.closePrompt = false;
  phone.refuseNew = true;
  assert.equal(await renewBiometric(phone, first!, PROMPT), 'off');
  assert.equal(store.get(ENTRY), undefined);
  assert.equal(await biometricOn(phone), false);
});

test('the password screen offers the renewal after the password, before Erevos opens (#208)', () => {
  const gate = readFileSync(join(import.meta.dirname, '../lock/gate.tsx'), 'utf8');
  assert.match(gate, /if \(await biometricRenewWanted\(biometricSealer\)\.catch\(\(\) => false\)\) \{\s*setRenewing\(space\);\s*return;/);
  assert.match(gate, /<Button title=\{t\('Renew the key'\)\} onPress=\{\(\) => void renew\(renewing\)\}/);
  assert.match(gate, /<TextButton title=\{t\('Not now'\)\} onPress=\{\(\) => void notNow\(renewing\)\} \/>/);
  // Whatever renewing did, Erevos then opens the space the password opened.
  assert.match(gate, /setRenewing\(null\);\s*await onUnlock\(open\);\s*\}\s*async function notNow/);
  // No new key, so it went off: the screen says so, and where to turn it on, before Erevos opens.
  // The prompt of the new key is not closed with «Not now», which would read as nothing changing.
  assert.match(gate, /if \(done === 'off'\) \{\s*setBiometric\(false\);\s*setRenewOff\(true\);\s*return;/);
  assert.match(gate, /renewBiometric\(biometricSealer, open, \{ title: named\(t\('Renew fingerprint or face unlock'\)\), cancel: t\('Cancel'\) \}\)/);
  assert.match(gate, /renewOff \? \(\s*<>\s*<Text tone="muted" style=\{styles\.body\}>\s*\{t\('No new key was made, so fingerprint or face unlock is off now\./);
  assert.match(gate, /<Button title=\{t\('Open Erevos'\)\} onPress=\{\(\) => void openAfterOff\(renewing\)\}/);
});

test('the space opens as soon as the fingerprint or face is taken, and the log says where it waited (#220)', () => {
  const kt = readFileSync(join(import.meta.dirname, '../modules/erevos-biometric/android/src/main/java/expo/modules/erevosbiometric/ErevosBiometricModule.kt'), 'utf8');
  // A face seen is not asked to be confirmed with a further tap.
  assert.match(kt, /\.setConfirmationRequired\(false\)/);
  const bio = readFileSync(join(import.meta.dirname, '../lock/biometric.ts'), 'utf8');
  // Clearing the count of unusable tries is not waited for before the space opens.
  assert.match(bio, /void usable\(\)\.catch\(\(\) => undefined\);/);
  assert.doesNotMatch(bio, /sealer\.open\(sealed, prompt\)\);\s*await usable\(\)/);
  assert.match(bio, /noteWhileLocked\('lock', 'biometric-ok', \{ key: kind, ms: Date\.now\(\) - heard \}\)/);
  const layout = readFileSync(join(import.meta.dirname, '../app/_layout.tsx'), 'utf8');
  assert.match(layout, /note\('lock', 'space-open', \{ read: loaded - began, look: Date\.now\(\) - loaded \}\)/);
});

test('the space\'s screens stay behind the password screen, unseen, and show again at once (#220)', () => {
  const layout = readFileSync(join(import.meta.dirname, '../app/_layout.tsx'), 'utf8');
  // Locking leaves only the home screen behind: no chat, camera or recording goes on under it.
  const gate = layout.slice(layout.indexOf('const gate = useCallback('), layout.indexOf('const relock = useCallback('));
  assert.ok(gate.indexOf('router.dismissAll()') > gate.indexOf('setSpaceGated(true);'));
  assert.ok(gate.indexOf('router.dismissAll()') < gate.indexOf('await loadLockConfig()'));
  const shell = layout.slice(layout.indexOf('function Shell('), layout.indexOf('function CurtainEnd('));
  // The same Stack, open or locked, with the same key: kept, not made again.
  assert.match(shell, /if \(phase\.kind === 'locked' && behind === undefined\) \{/);
  assert.match(shell, /const space = locked \? \(behind as number\) : /);
  assert.equal(shell.match(/<Stack\n/g)?.length, 1);
  assert.match(shell, /<Stack\n\s+key=\{`\$\{space\}-\$\{lang\}`\}/);
  // Not drawn, nor reached by touch, the screen reader or the keyboard while locked.
  assert.match(shell, /style=\{\{ flex: 1, display: locked && Platform\.OS === 'web' \? 'none' : 'flex' \}\}\n\s+pointerEvents=\{locked \? 'none' : 'auto'\}\n\s+importantForAccessibility=\{locked \? 'no-hide-descendants' : 'auto'\}\n\s+accessibilityElementsHidden=\{!!locked\}/);
  // Links, notices, the voice message that plays on and the receiver only while open; calls over all, the hidden ring set aside only while locked.
  assert.match(shell, /\) : \(\n\s+<>\n\s+<OpenLink key=\{`link-\$\{space\}-\$\{lang\}`\} \/>\n\s+<Receiver space=\{space\} \/>\n\s+<VoiceHost key=\{`voice-\$\{space\}`\} \/>\n(?:\s*\{\/\*[^\n]*\n)?\s+\{lockState\.only === 'hidden' \? null : <InAppNoticeHost \/>\}\n\s+<\/>\n\s+\)\}/);
  assert.match(shell, /<CallHost key=\{`call-\$\{space\}`\} \/>\n\s+<ReadersWatch \/>\n\s+<VideoSheetHost \/>\n\s+<HiddenRingHost key=\{`ring-\$\{space\}`\} locked=\{!!locked \|\| lockState\.only === 'hidden'\} \/>/);
  const ring = readFileSync(join(import.meta.dirname, '../components/hidden-ring-screen.tsx'), 'utf8');
  assert.match(ring, /useEffect\(\(\) => \{\n\s+if \(!locked\) setAside\(null\);\n\s+\}, \[locked\]\);/);
  // A chat behind it reads, types and tells nothing: it follows whether Erevos shows, not only the phone's state.
  const chat = readFileSync(join(import.meta.dirname, '../app/chat.tsx'), 'utf8');
  assert.match(chat, /const \[appActive, setAppActive\] = useState\(\(\) => showsNow\(\)\);/);
  assert.match(chat, /setAppActive\(showsNow\(\)\);\n\s+return \(hiddenKey \? onPlaceAppShown : onAppShown\)\(setAppActive\);/);
  assert.match(chat, /const showsNow = hiddenKey \? placeAppShown : appShown;/);
  assert.match(layout, /const shown = AppState\.currentState === 'active' && !spaceGated\(\);\n\s+setAppShown\(shown\);/);
});

test('the screens behind the password screen go, stopped, before their space closes, and the pane closes as it locks (#220)', () => {
  const layout = readFileSync(join(import.meta.dirname, '../app/_layout.tsx'), 'utf8');
  // Waited for: Shell shows nothing, ScreensGone says when React has stopped them; a second at most.
  assert.match(layout, /if \(current\.kind !== 'locked' \|\| current\.behind === undefined\) return Promise\.resolve\(\);/);
  assert.match(layout, /const timer = setTimeout\(done, 1000\);\n\s+goneWaits\.current\.push\(done\);\n\s+phaseRef\.current = \{ kind: 'loading' \};\n\s+setPhase\(\{ kind: 'loading' \}\);/);
  assert.match(layout, /<View style=\{\{ flex: 1, backgroundColor: colors\.ground \}\} \/>\n\s+<ScreensGone onGone=\{onGone\} \/>/);
  assert.match(layout, /function ScreensGone\(\{ onGone \}: \{ onGone: \(\) => void \}\) \{\n\s+useEffect\(\(\) => \{\n\s+onGone\(\);/);
  // Before closeSpace, wherever the space behind may close: another space or this one opened anew, or a start.
  // What fails after the password screen went is said, with Try again (fail), never a blank screen.
  assert.match(layout, /if \(behind !== undefined\) \{\n\s+await screensGone\(\);\n\s+await sosBeforeClose\(\);\n\s+closeSpace\(\);\n\s+await openSpace\(space, true, key, only\)\.catch\(fail\);\n\s+return;\n\s+\}/);
  // A start that fails after them ends with the same: every caller catches it with fail.
  for (const call of layout.match(/start\(\)(?!\.catch\(fail\))[^\n]*/g) ?? []) assert.ok(/^start\(\);$/.test(call), call);
  assert.match(layout, /return current\.kind === 'open' && current\.passwordLock \? gate\(current\.space\) : start\(\);/);
  assert.match(layout, /if \(config\.direct !== null \|\| config\.slots\.length === 0\) return start\(\);/);
  const start = layout.slice(layout.indexOf('const start = useCallback('), layout.indexOf('const start = useCallback(') + 600);
  assert.ok(start.indexOf('await screensGone();') > 0 && start.indexOf('await screensGone();') < start.indexOf('closeSpace();'));
  // Only the home screen stays: back to the first screen, then the home screen kept or put in its place.
  assert.match(layout, /if \(router\.canDismiss\(\)\) router\.dismissAll\(\);\n\s+router\.dismissTo\('\/' as Href\);/);
  // On a computer the chat in the home screen's pane closes as it locks.
  const home = readFileSync(join(import.meta.dirname, '../app/index.tsx'), 'utf8');
  assert.match(home, /onSpaceGatedChange\(\(\) => \{\n\s+if \(!spaceGated\(\)\) return;\n\s+setPaneContact\(null\);\n\s+setPaneRoute\(null\);/);
});

test('on a phone the screens stay drawn under the password screen, and each step of a fast unlock is timed (#220)', () => {
  const layout = readFileSync(join(import.meta.dirname, '../app/_layout.tsx'), 'utf8');
  // Covered whole, in the look's ground colour.
  assert.match(layout, /\{locked \? \(\n\s+<View style=\{\{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors\.ground \}\}>\n\s+<ScreenBackdrop>\n\s+<Locked /);
  // How long the password screen's going was waited for first (checks/unlock-redraw.check.ts), then each step.
  assert.match(layout, /note\('lock', 'unlock-steps', \{ wait: waited, gate: gateMs, most: told\.most, heard: told\.n, rest: Date\.now\(\) - at - gateMs \}\);/);
  // Drawn two frames after, with what was drawn, read and done for it (checks/unlock-redraw.check.ts).
  assert.match(layout, /requestAnimationFrame\(\(\) => requestAnimationFrame\(\(\) => note\('lock', 'unlock-drawn', \{ ms: Date\.now\(\) - began, \.\.\.unlockCount\(\) \}\)\)\);/);
  const running = readFileSync(join(import.meta.dirname, '../lib/space-running.ts'), 'utf8');
  assert.match(running, /told = \{ ms: Date\.now\(\) - began, most, n: gateListeners\.size \};/);
});

test('a chat\'s thread shows only once it has found its end, and its last messages rise then (#222)', () => {
  const chat = readFileSync(join(import.meta.dirname, '../app/chat.tsx'), 'utf8');
  assert.match(chat, /useLayoutEffect\(\(\) => \{\n\s+openedAt\.current = Date\.now\(\);\n\s+setSettled\(false\);\n\s+settleSoon\(\);\n\s+const most = setTimeout\(\(\) => setSettled\(true\), SETTLE_MOST_MS\);/);
  assert.match(chat, /\/\/ Not shown yet: it shows once it stays this size a moment \(#222\)\.\n\s+onSizeChange=\{\(\) => \{\n\s+if \(!settled\) settleSoon\(\);/);
  assert.match(chat, /shown=\{settled\}/);
  const list = readFileSync(join(import.meta.dirname, '../components/message-list.tsx'), 'utf8');
  assert.match(list, /style=\{shown \? style : \[style, \{ opacity: 0 \}\]\}/);
  assert.match(list, /<Arrive order=\{index\} rise=\{rise\}/);
  // The staircase's clock starts only once the thread shows.
  const rise = readFileSync(join(import.meta.dirname, '../components/rise.tsx'), 'utf8');
  assert.match(rise, /useEffect\(\(\) => \{\n\s+if \(held\) return;/);
  assert.match(rise, /\}, \[clock, held, moving\]\);/);
});

test('no window of the space\'s screens shows over the password screen (#220)', () => {
  const root = join(import.meta.dirname, '..');
  const behind = readFileSync(join(root, 'components/behind-lock.tsx'), 'utf8');
  assert.match(behind, /export const BehindLock = createContext\(false\);/);
  assert.match(behind, /return <Modal visible=\{!!visible && !behind\} \{\.\.\.rest\} \/>;/);
  const layout = readFileSync(join(root, 'app/_layout.tsx'), 'utf8');
  assert.match(layout, /<BehindLock\.Provider value=\{!!locked\}>\n\s+\{\/\*[^\n]*\*\/\}\n\s+<SpaceScreens /);
  // Every Modal of a screen goes through ScreenModal; only the call screen, over all at the root, is a Modal itself.
  for (const dir of ['app', 'components']) {
    for (const name of readdirSync(join(root, dir))) {
      if (!name.endsWith('.tsx') || name === 'behind-lock.tsx' || name === 'call-host.tsx') continue;
      assert.doesNotMatch(readFileSync(join(root, dir, name), 'utf8'), /<Modal\b/, `${dir}/${name}`);
    }
  }
});

test('a phone that offers no fingerprint now says why, on the lock screen and in Lock, and nothing is turned off (#287)', async () => {
  await locked();
  const phone = new FakePhone();
  const config = await loadLockConfig();
  await turnOffBiometric(phone);
  // Offered: nothing to say.
  assert.equal(biometricAway(phone), null);
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  assert.equal(await biometricAwayWhileOn(phone, config), null);

  phone.bare = true;
  const said = new Set<string>();
  for (const says of ['unset', 'update', 'held-1', 'held-21']) {
    phone.says = says;
    const words = biometricAway(phone);
    assert.ok(words, says);
    said.add(words);
    assert.equal(await biometricAwayWhileOn(phone, config), words);
  }
  assert.equal(said.size, 3);
  // Kept all the while: the button is back as soon as the phone offers one, and it opens.
  assert.equal(await biometricOn(phone), false);
  assert.notEqual(store.get(ENTRY), undefined);
  phone.bare = false;
  assert.equal(await biometricAwayWhileOn(phone, config), null);
  assert.equal(await biometricOffered(phone, config), true);
  assert.equal((await unlockWithBiometric(phone, PROMPT))?.space, 0);

  // No such sensor, or a build that cannot tell: no word, as before.
  phone.bare = true;
  phone.says = 'never';
  assert.equal(biometricAway(phone), null);
  assert.equal(biometricAway({ ...phone, available: () => false, why: undefined } as unknown as BiometricSealer), null);
  // Never turned on: the lock screen says nothing, only Lock does.
  phone.says = 'unset';
  await turnOffBiometric(phone);
  assert.equal(await biometricAwayWhileOn(phone, config), null);
  assert.ok(biometricAway(phone));
});

test('Lock kept behind the password screen turns nothing off as Erevos comes to the front: the button stays, and says it (#287)', async () => {
  await locked();
  const phone = new FakePhone();
  const config = await loadLockConfig();
  await turnOnBiometric(phone, 0, 'real-1111', PROMPT);
  phone.asked = 0;
  // Away to the phone's Settings with none offered, and back once a fingerprint was added there,
  // which has Android drop the key.
  phone.bare = true;
  assert.deepEqual(await biometricAgain(phone), { on: null, away: biometricAway(phone) });
  phone.bare = false;
  phone.dropped = true;
  assert.deepEqual(await biometricAgain(phone), { on: true, away: null });
  assert.deepEqual(await biometricAgain(phone), { on: true, away: null });
  assert.equal(phone.asked, 0);
  assert.notEqual(store.get(ENTRY), undefined);
  // The password screen still has its button; pressing it finds out, and only then is it off.
  assert.equal(await biometricOffered(phone, config), true);
  assert.equal(await unlockWithBiometric(phone, PROMPT), null);
  assert.equal(store.get(ENTRY), undefined);
  assert.deepEqual(await biometricAgain(phone), { on: false, away: null });
  // What the front asks in Lock is that alone, never what may turn it off.
  const lock = readFileSync(join(import.meta.dirname, '../app/security.tsx'), 'utf8');
  const from = lock.indexOf("AppState.addEventListener('change'");
  const front = lock.slice(from, lock.indexOf('front.remove()', from));
  assert.ok(from > 0 && front.includes('biometricAgain('));
  assert.doesNotMatch(front, /biometricOn\(|readBiometric\(|reload\(/);
});

test('both screens say why, and ask the phone again as Erevos comes to the front (#287)', () => {
  for (const [file, words] of [
    ['../lock/gate.tsx', ['biometricAwayWhileOn(biometricSealer, config)', ') : away ? (', "AppState.addEventListener('change', (state) => state === 'active' && look())"]],
    ['../app/security.tsx', ['setAway(biometricAway(biometricSealer))', ') : away ? (', "if (state !== 'active') return;\n      biometricAgain(biometricSealer).then("]],
  ] as const) {
    const source = readFileSync(join(import.meta.dirname, file), 'utf8');
    for (const word of words) assert.ok(source.includes(word), `${file}: ${word}`);
  }
});
