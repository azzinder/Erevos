// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { fromBase64, randomBytes, toBase64 } from '../lib/crypto';
import { noteWhileLocked } from '../lib/debug-log';
import { t } from '../lib/i18n';
import { secureDelete, secureGet, secureSet } from '../lib/secure';

import { isPasswordLocked, loadLockConfig, ownSpaceKey, type LockConfig, type Unlocked } from './config';
import { opensSpace, spaceEntryRead } from './space-data';
import { keepKey, keyBytes, sameKey, type StoreKey } from '../lib/store-key';

// Unlocking with a fingerprint or face, on Android 11 and later (modules/erevos-biometric). Off
// unless turned on in Lock, and turning it on asks for the password of the space it is turned on
// in. The first space's key is then sealed by a key in the Android Keystore that only a strong
// fingerprint or face check opens, for each single use, and that Android drops when fingerprints
// or faces change. What it seals is kept here, in one keystore entry. The password always works
// too, and its wrong tries are counted as before (tries.ts): a fingerprint changes nothing there.
//
// Only the space of the first password ever opens this way. Turned on in any other space (one a
// second password opens), it seals a random key that opens nothing, in the same entry and the
// same shape, so what is stored does not show which space it was turned on in. It never touches
// hidden chats, whose PINs are kept apart (hidden.ts). The setting shows the same in every space:
// on while there is a sealed key and Android still has its own. When what a fingerprint opens is
// not the first space's key, or Android has dropped its key, it turns itself off, the same way in
// both cases, and the password opens Erevos.

// The password screen's button (biometricOffered) asks nothing of the Keystore: it shows while a
// sealed key is kept, the phone can check a fingerprint or face, and the lock is on. Whether
// Android still has its key, and whether it still works, is found out as the button is pressed,
// which turns it off and says so (unlockWithBiometric), and where the setting shows (biometricOn).
// Asking the Keystore whether the key works starts a use of it, which takes a while (seconds where
// an older Erevos made the key in the phone's separate security chip), and only a few may be
// started at once: asked each time the password screen showed, the button came late, and the
// prompt after it.
//
// 'unknown': it cannot be told now (the phone itself is locked, as when an Erevos call shows over
// its lock screen, or the Keystore did not answer). That never turns it off by itself.
//
// A key broken in a way Android does not call invalidated stays 'unknown', and never gets better:
// each use only says that the key could not be used on an unlocked phone ('unusable'), as it also
// does when the Keystore merely did not answer. Those are counted when unlocking: UNUSABLE_MOST in
// a row, with no use of the key in between, turn it off as a dropped key does, so the button does
// not stay to fail for ever. Not counted: the phone itself locked, where the key cannot work, and
// Android's prompt saying no or being closed, where the key was ready.
export type KeyState = 'none' | 'valid' | 'invalidated' | 'unknown';

/** How many times in a row the key may be unusable on an unlocked phone before unlocking turns itself off. */
export const UNUSABLE_MOST = 3;

/** What the Keystore key sealed: its IV and the sealed data, base64. */
export interface Sealed {
  iv: string;
  data: string;
}

/** Android's prompt: its title and the button that closes it. */
export interface BiometricPrompt {
  title: string;
  cancel: string;
}

/** The phone's side (modules/erevos-biometric), or a stand-in for checks. */
export interface BiometricSealer {
  /** Android 11 or later, with a strong fingerprint or face set up. */
  available(): boolean;
  /** Why it is not available, as the phone says it: 'unset', 'update', 'held-<number>', or 'never' where nothing can be done. Null when it is, or it cannot tell. */
  why?(): string | null;
  /** Whether the Keystore key is there, and still works, or 'unknown' when that cannot be told now. The phone answers off the app's own thread. */
  keyState(): KeyState | Promise<KeyState>;
  /** Makes a new Keystore key, asks for a fingerprint or face and seals `data` (base64). */
  seal(data: string, prompt: BiometricPrompt): Promise<Sealed>;
  /** Asks for a fingerprint or face and opens what `seal` gave, as base64. */
  open(sealed: Sealed, prompt: BiometricPrompt): Promise<string>;
  /** Removes the Keystore key. */
  forget(): void;
}

// Why a fingerprint did not open anything: the prompt was closed, the key is gone or opens
// nothing, the key could not be used though the phone is unlocked, or Android said no (too many
// tries, say, or the phone itself locked), in its own words.
// 'unconfirmed': the prompt said yes and the phone's Keystore did not take it (#167), which says
// nothing of the key, so it never counts towards turning unlocking off.
export type BiometricReason = 'cancelled' | 'invalidated' | 'unusable' | 'unconfirmed' | 'failed';

export class BiometricError extends Error {
  reason: BiometricReason;
  /** The kind of Android's error, for the debug log only (no words of the user's). */
  kind?: string;

  constructor(reason: BiometricReason, message?: string, kind?: string) {
    super(message ?? reason);
    this.reason = reason;
    this.kind = kind;
  }
}

// What the screens say when the phone's Keystore would not take the fingerprint (#167), in the
// user's language in place of Android's English («User not authenticated»).
export function biometricWords(reason: 'unconfirmed' | 'unusable'): string {
  return reason === 'unconfirmed'
    ? t('The phone did not let Erevos use the fingerprint or face key. Try again; if it keeps happening, restart the phone, or open with your password and turn fingerprint or face unlock off and on once, under Settings → Privacy and security → Lock and second password.')
    : t('The phone could not use the fingerprint or face key this time. Try again; if it keeps happening, restart the phone.');
}

/**
 * The kind as the debug log keeps it: small letters, digits and dashes, at most 40 (lib/debug-log.ts
 * turns anything else into «?», which hid the kind on build 130, #167).
 */
export function logKind(said: string): string {
  return said
    .replace(/Exception/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 40)
    .replace(/-+$/, '');
}

const ENTRY = 'erevos.biometric';
// Kept with what is sealed: which kind of Keystore key sealed it (#208). 2: made since #167 (3.1.0
// test build 131, 2026-12-11), which needs only the fingerprint or face. None: made before, which
// also needs the phone counted as unlocked by a strong way, and is refused when it was unlocked by
// Smart Lock, say, as «user not authenticated» at the start (start-usernotauthenticated).
export const KEY_VERSION = 2;
// Set when an older key was refused so: after the password, the screen offers to renew it.
const RENEW = 'erevos.biometric-renew';
// How many times in a row the key was unusable: a number only, the same whichever space is open.
const UNUSABLE = 'erevos.biometric-unusable';

async function unusableSoFar(): Promise<number> {
  const n = Number(await secureGet(UNUSABLE).catch(() => null));
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/** The key did its work, or was ready to: nothing counted stays. */
async function usable(): Promise<void> {
  if ((await secureGet(UNUSABLE).catch(() => null)) !== null) await secureDelete(UNUSABLE);
}

/** What is kept: the sealed key, and the kind of the Keystore key that sealed it (none: an older one). */
interface Kept extends Sealed {
  v?: number;
}

// The key as the Keystore takes it: its bytes are here for that only.
function base64Of(key: StoreKey): string {
  const bytes = keyBytes(key);
  const text = toBase64(bytes);
  bytes.fill(0);
  return text;
}

function parse(raw: string | null): Kept | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Kept> | null;
    if (!v || typeof v.iv !== 'string' || typeof v.data !== 'string') return null;
    return typeof v.v === 'number' ? { iv: v.iv, data: v.data, v: v.v } : { iv: v.iv, data: v.data };
  } catch {
    return null;
  }
}

/** For the log: whether the Keystore key is of the kind made since #167 ('new') or older ('old'). */
function keyKind(kept: Kept): 'new' | 'old' {
  return kept.v === KEY_VERSION ? 'new' : 'old';
}

async function keep(sealed: Sealed): Promise<void> {
  await secureSet(ENTRY, JSON.stringify({ iv: sealed.iv, data: sealed.data, v: KEY_VERSION }));
}

// Whether the button showed the last time it was asked for, while Erevos runs: the password screen
// shows it with that from its first picture, and what it reads then puts it right.
let offeredLast = false;

/** Whether the password screen's button showed when last asked: what the screen starts with. */
export function biometricOfferedBefore(): boolean {
  return offeredLast;
}

/**
 * Whether the password screen, or the Collection's, offers a fingerprint or face: a sealed key is
 * kept, the phone can check one, and the lock is on (`config`, when the screen has it already).
 * It asks nothing of the Keystore, and turns nothing off: a key Android dropped is found out as
 * the button is pressed.
 */
export async function biometricOffered(sealer: BiometricSealer, config?: LockConfig): Promise<boolean> {
  let on = false;
  try {
    on = sealer.available() && !!parse(await secureGet(ENTRY)) && isPasswordLocked(config ?? (await loadLockConfig()));
  } finally {
    offeredLast = on;
  }
  return on;
}

/**
 * Why the phone offers no fingerprint or face now, in words, or null where there is nothing to say:
 * it does offer one, or never can (#287). The option used to go from the lock screen and from Lock
 * with no word of why. What was turned on is still kept, and works again once the phone offers it,
 * unless fingerprints or faces changed meanwhile: Android then dropped the key, and the button says so.
 */
export function biometricAway(sealer: BiometricSealer): string | null {
  if (sealer.available()) return null;
  const why = sealer.why?.() ?? null;
  if (why === null || why === 'never') return null;
  if (why === 'unset') return t('The phone says no fingerprint or face that apps can trust is set up on it. Set one up in the phone’s own Settings, then come back here.');
  if (why === 'update') return t('The phone wants a security update before apps can use its fingerprint or face.');
  return t('The phone does not let Erevos use its fingerprint or face now. Look in the phone’s own Settings, where fingerprints are set up, whether apps may use them. If they may already, turn that off and on again.');
}

// What the phone last answered, as the debug log has it.
let awayNoted: string | null = null;

/**
 * What the setting shows as Erevos comes to the front again (#287): `on`, null where the phone offers
 * none, and why it does not. It asks nothing of the Keystore and turns nothing off: Lock may be what
 * is kept behind the password screen, where a key Android dropped meanwhile (a fingerprint added in
 * the phone's Settings) must be left for the button to find out and say. biometricOn does that as
 * the setting is opened.
 */
export async function biometricAgain(sealer: BiometricSealer): Promise<{ on: boolean | null; away: string | null }> {
  if (!sealer.available()) return { on: null, away: biometricAway(sealer) };
  return { on: await biometricOffered(sealer), away: null };
}

/** What the password screen says where a fingerprint or face is turned on and the phone offers none now (#287): null otherwise. Nothing is turned off by asking. */
export async function biometricAwayWhileOn(sealer: BiometricSealer, config: LockConfig): Promise<string | null> {
  const away = biometricAway(sealer);
  if (!away) awayNoted = null;
  if (!away || !parse(await secureGet(ENTRY)) || !isPasswordLocked(config)) return null;
  // Once for each answer of the phone, not at every return to Erevos.
  const why = sealer.why?.() ?? '';
  if (why !== awayNoted) noteWhileLocked('lock', 'biometric-away', { why });
  awayNoted = why;
  return away;
}

/** Whether a fingerprint or face can open Erevos: shown the same in every space. Asks the Keystore whether its key still works, so only where the setting shows. */
export async function biometricOn(sealer: BiometricSealer): Promise<boolean> {
  if (!sealer.available() || !parse(await secureGet(ENTRY))) {
    offeredLast = false;
    return false;
  }
  const state = await sealer.keyState();
  if ((state === 'valid' || state === 'unknown') && isPasswordLocked(await loadLockConfig())) {
    offeredLast = true;
    return true;
  }
  // Android dropped the key, or the lock is off: it is off too.
  await turnOffBiometric(sealer);
  return false;
}

// Turns it on in `space`, once `password` is shown to be that space's own: the first space's key
// is sealed, any other space's a random key that opens nothing. Anything turned on before is
// replaced, and stays off if the prompt is closed. False when the password is not this space's.
export async function turnOnBiometric(
  sealer: BiometricSealer,
  space: number,
  password: string,
  prompt: BiometricPrompt,
  now = Date.now(),
): Promise<boolean> {
  const key = await ownSpaceKey(space, password, now);
  if (!key) return false;
  await secureDelete(ENTRY);
  await secureDelete(UNUSABLE);
  await secureDelete(RENEW);
  offeredLast = false;
  let sealed: Sealed;
  try {
    sealed = await sealer.seal(space === 0 ? base64Of(key) : toBase64(randomBytes(32)), prompt);
  } catch (e) {
    // Why turning it on did not work, as the unlocking notes say it: the reason and the kind of
    // Android's error only, never its words (#167: the phone refused even a new key).
    if (e instanceof BiometricError) noteWhileLocked('lock', 'biometric-on-no', { why: e.reason, kind: e.kind ?? '' });
    throw e;
  }
  await keep(sealed);
  offeredLast = true;
  return true;
}

// The first space and its key, opened with a fingerprint or face. Null when that no longer works:
// it is then off. Throws BiometricError when the prompt was closed, Android said no, or the key
// could not be used this time (UNUSABLE_MOST times in a row is "no longer works").
//
// Each outcome is noted in the log for testing (noteWhileLocked: kept until a space opens, as none
// is open here), and why it turned itself off (#151): `invalidated` (Android dropped the key, it
// is gone, or it opened nothing: `no-key`, `bad-tag`), `unusable` the UNUSABLE_MOST'th time in a
// row, `wrong-key` (what it opened is not the first space's key), or `no-entry` (nothing sealed is
// kept). Android's own words go only as cleanError keeps them.
export async function unlockWithBiometric(sealer: BiometricSealer, prompt: BiometricPrompt): Promise<Unlocked | null> {
  const sealed = parse(await secureGet(ENTRY));
  if (!sealed) {
    noteWhileLocked('lock', 'biometric-off', { why: 'no-entry' });
    return null;
  }
  const kind = keyKind(sealed);
  let key: Uint8Array | null = null;
  let why = 'wrong-key';
  let heard = 0;
  // The prompt is asked for now: from here to `biometric-ok` is the phone's prompt and the finger,
  // and before it, since Erevos came to the front, the password screen being made (#220).
  noteWhileLocked('lock', 'biometric-asked', { key: kind });
  try {
    key = fromBase64(await sealer.open(sealed, prompt));
    heard = Date.now();
    // Not waited for: the space opens meanwhile (#220).
    void usable().catch(() => undefined);
  } catch (e) {
    if (!(e instanceof BiometricError)) {
      noteWhileLocked('lock', 'biometric-error');
      throw e;
    }
    if (e.reason === 'unusable') {
      const times = (await unusableSoFar()) + 1;
      noteWhileLocked('lock', 'biometric-unusable', { n: times, most: UNUSABLE_MOST, kind: e.kind ?? '', key: kind });
      if (times < UNUSABLE_MOST) {
        await secureSet(UNUSABLE, String(times));
        throw e;
      }
      why = 'unusable';
    } else {
      // The prompt showed, so the key was ready; the phone locked, or the prompt saying no, says nothing of it.
      if (e.reason === 'cancelled') await usable();
      if (e.reason !== 'invalidated') {
        noteWhileLocked('lock', 'biometric-no', { why: e.reason, kind: e.kind ?? '', key: kind });
        // An older key the phone would not take: after the password, the screen offers a new one (#208).
        if (e.reason === 'unconfirmed' && kind === 'old') await secureSet(RENEW, '1').catch(() => undefined);
        throw e;
      }
      why = e.message === 'No key' ? 'no-key' : /tag/i.test(e.name + e.message) ? 'bad-tag' : 'invalidated';
    }
  }
  if (key && key.length === 32) {
    if (await opensSpace(0, key)) {
      // How long the key took to check after the finger was taken: where a slow unlock waits (#220).
      noteWhileLocked('lock', 'biometric-ok', { key: kind, ms: Date.now() - heard });
      return { space: 0, key: keepKey(key) };
    }
    // The first space's entry not read at all: the store did not answer this time, which says
    // nothing of the key, so it stays on and the password is asked this once (#151).
    if (!(await spaceEntryRead(0).catch(() => false))) {
      noteWhileLocked('lock', 'biometric-no', { why: 'store' });
      throw new BiometricError('failed', t('The phone did not answer this time. Type your password; unlocking with a fingerprint or face stays on.'));
    }
  }
  noteWhileLocked('lock', 'biometric-off', { why, key: kind });
  await turnOffBiometric(sealer);
  return null;
}

/**
 * Whether the password screen, the password just typed, offers to renew the Keystore key (#208):
 * an older one was refused as the phone did not count itself unlocked by a strong way. The same in
 * every space: what is asked of the phone does not say which space opened.
 */
export async function biometricRenewWanted(sealer: BiometricSealer): Promise<boolean> {
  if (!sealer.available() || (await secureGet(RENEW).catch(() => null)) === null) return false;
  const kept = parse(await secureGet(ENTRY).catch(() => null));
  if (kept && keyKind(kept) === 'old') return true;
  await secureDelete(RENEW).catch(() => undefined);
  return false;
}

/** «Not now»: not offered again until an older key is refused again. */
export async function skipBiometricRenew(): Promise<void> {
  await secureDelete(RENEW).catch(() => undefined);
}

/**
 * Seals what the older key sealed again with a new Keystore key (#208), the space `open` just
 * opened with its password. The older key opens it first (one prompt), now the phone is in use;
 * should it still refuse and the first space be the one open, its key is what is sealed. Then a new
 * key seals it (a second prompt). Nothing else changes: what a fingerprint opens stays as it was.
 * 'renewed'; 'kept' when the older key would not open and this space cannot tell what it held
 * (it stays as it was, and turning it off and on in Lock makes a new one); 'off' when the new key
 * could not seal (the older one is gone then, so it is turned off). Throws BiometricError
 * 'cancelled' when the first prompt is closed, with nothing changed.
 */
export async function renewBiometric(sealer: BiometricSealer, open: Unlocked, prompt: BiometricPrompt): Promise<'renewed' | 'kept' | 'off'> {
  const kept = parse(await secureGet(ENTRY));
  await secureDelete(RENEW).catch(() => undefined);
  if (!kept) return 'kept';
  let data: string | null = null;
  try {
    data = await sealer.open(kept, prompt);
  } catch (e) {
    if (e instanceof BiometricError && e.reason === 'cancelled') throw e;
    noteWhileLocked('lock', 'biometric-renew-open-no', { why: e instanceof BiometricError ? e.reason : 'error', kind: e instanceof BiometricError ? (e.kind ?? '') : '' });
  }
  if (data === null && open.space === 0) data = base64Of(open.key);
  if (data === null) {
    noteWhileLocked('lock', 'biometric-renew-kept');
    return 'kept';
  }
  let sealed: Sealed;
  try {
    // A new Keystore key takes the older one's place as the prompt shows.
    sealed = await sealer.seal(data, prompt);
  } catch (e) {
    noteWhileLocked('lock', 'biometric-renew-off', { why: e instanceof BiometricError ? e.reason : 'error' });
    await turnOffBiometric(sealer);
    return 'off';
  }
  await keep(sealed);
  await usable();
  noteWhileLocked('lock', 'biometric-renewed');
  return 'renewed';
}

/** Turns it off: the sealed key and the Keystore key are removed. */
export async function turnOffBiometric(sealer: BiometricSealer): Promise<void> {
  offeredLast = false;
  await secureDelete(ENTRY);
  await secureDelete(UNUSABLE);
  await secureDelete(RENEW);
  sealer.forget();
}

// Whether a fingerprint or face gives `key`, the key of the space open now: to ask again before
// something of that space opens (the Collection). Never turns anything off, so a space whose
// sealed key is the random one (any but the first) only ever says no, and the password is asked.
// Throws BiometricError when the prompt was closed or Android said no.
export async function confirmWithBiometric(sealer: BiometricSealer, prompt: BiometricPrompt, key: StoreKey): Promise<boolean> {
  const sealed = parse(await secureGet(ENTRY));
  if (!sealed) return false;
  let opened: Uint8Array;
  try {
    opened = fromBase64(await sealer.open(sealed, prompt));
  } catch (e) {
    if (e instanceof BiometricError && e.reason === 'invalidated') return false;
    throw e;
  }
  const same = sameKey(opened, key);
  opened.fill(0);
  return same;
}
