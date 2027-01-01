// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { phoneId, simsHere } from './restored';
import { sealedFile, type Holder } from './sealed-file';
import { isVoiceRef, type VoiceRef } from './voice-clips';
import type { StoreKey } from '../lib/store-key';

// What each space keeps for the phone's calls (app/phone.tsx), sealed like its contacts
// (sealed-file.ts): the SIM chosen for each number called, and the numbers on speed dial. The calls
// themselves stay in the phone's call history, where Android keeps them for every phone app, and
// backups hold them only when the
// owner wants (lib/backup-calls.ts); the calls recorded are here, their sound beside them as a
// voice message's is (lock/voice-clips.ts, lock/phone-tapes.ts); the rules that turn calls away stay
// with Android too (lib/phone-rules.ts), as it applies them while Erevos is locked, and backups
// hold them with the quick replies (lib/backup-native.ts). The SIMs are known by the ids this
// phone gave them, which on another phone may name another SIM: they count only on the phone they
// were chosen on (`simsOn`, lock/restored.ts), as the SMS's do (lock/sms-data.ts).

export type { Holder };

/** The SIM chosen for calls to a number: its account id (modules/erevos-phone PhoneAccount). */
export type NumberAccount = { number: string; account: string };

/** A number on speed dial: held, `key` (2 to 9) on the keypad calls it; `name` as it was chosen. */
export type SpeedDial = { key: string; number: string; name: string };

/**
 * A recorded call, or half an hour of a long one (`part`, from 1): its sound; when the call was
 * recorded; the number, '' when it did not show, and whether we called. `heard` the sides with a
 * sound in it, 1 ours and 2 theirs, as some phones give only one. `cut`: it did not end as it
 * should, and may lack its last second. `from` is the file it came in as, so none comes twice.
 */
export type PhoneTape = { sound: VoiceRef; at: number; number: string; out: boolean; part: number; heard: number; cut: boolean; from: string };

export const SPEED_KEYS = ['2', '3', '4', '5', '6', '7', '8', '9'] as const;

export type PhoneData = {
  sims: NumberAccount[];
  /** Speed dial, one number for each key at most; numbers count on every phone, unlike `sims`. */
  speed: SpeedDial[];
  /** The phone `sims` were chosen on (lock/restored.ts phoneId), '' for those kept before it was said. */
  simsOn: string;
  /** While this space keeps speed dial working with Erevos locked, the `feed` of that copy
   *  (lib/phone-open.ts); '' otherwise. */
  lockedFeed: string;
  /** The calls recorded, oldest first. */
  tapes: PhoneTape[];
};

export const EMPTY_PHONE: PhoneData = { sims: [], speed: [], simsOn: '', lockedFeed: '', tapes: [] };

export const FILE = 'erevos-phone';
const BLOCK = 4 * 1024;
export const MAX_SIMS = 300;

const isText = (v: unknown): v is string => typeof v === 'string';

function checked(value: unknown): PhoneData {
  const v = (value ?? {}) as Partial<Record<keyof PhoneData, unknown>>;
  return {
    sims: (Array.isArray(v.sims) ? v.sims : [])
      .map((item) => (item ?? {}) as Record<string, unknown>)
      .filter((n) => isText(n.number) && n.number.length > 0 && n.number.length <= 32 && isText(n.account) && n.account.length > 0 && n.account.length <= 200)
      .map((n) => ({ number: n.number as string, account: n.account as string }))
      .slice(-MAX_SIMS),
    speed: (Array.isArray(v.speed) ? v.speed : [])
      .map((item) => (item ?? {}) as Record<string, unknown>)
      .filter(
        (n, i, all) =>
          isText(n.key) &&
          (SPEED_KEYS as readonly string[]).includes(n.key) &&
          all.findIndex((m) => m.key === n.key) === i &&
          isText(n.number) &&
          n.number.length > 0 &&
          n.number.length <= 32 &&
          isText(n.name) &&
          n.name.length <= 200,
      )
      .map((n) => ({ key: n.key as string, number: n.number as string, name: n.name as string })),
    simsOn: isText(v.simsOn) && v.simsOn.length <= 64 ? v.simsOn : '',
    lockedFeed: isText(v.lockedFeed) && v.lockedFeed.length <= 64 ? v.lockedFeed : '',
    tapes: (Array.isArray(v.tapes) ? v.tapes : [])
      .map((item) => (item ?? {}) as Record<string, unknown>)
      .filter((n) => isVoiceRef(n.sound) && typeof n.at === 'number' && Number.isSafeInteger(n.at) && isText(n.number) && n.number.length <= 64 && isText(n.from) && n.from.length <= 64)
      .map((n) => ({
        sound: n.sound as VoiceRef,
        at: n.at as number,
        number: n.number as string,
        out: n.out === true,
        part: typeof n.part === 'number' && n.part >= 1 ? n.part : 1,
        heard: typeof n.heard === 'number' ? n.heard & 3 : 3,
        cut: n.cut === true,
        from: n.from as string,
      })),
  };
}

const store = sealedFile({ name: FILE, empty: EMPTY_PHONE, checked, block: BLOCK });

/** The space's data; SIMs chosen on another phone are none of this one's, and left out. */
export async function loadPhoneData(holder: Holder, space: number, key: StoreKey): Promise<PhoneData> {
  const data = await store.load(holder, space, key);
  return (await simsHere(data.simsOn)) ? data : { ...data, sims: [] };
}

let writing: Promise<unknown> = Promise.resolve();

/**
 * Changes the space's data: read anew each time, and one change after the other, as the Phone's
 * screens and a recording that comes in may change it at once, each its own part. Its SIMs are this
 * phone's from then on. Says how it is now.
 */
export function updatePhoneData(holder: Holder, space: number, key: StoreKey, change: (data: PhoneData) => PhoneData): Promise<PhoneData> {
  const run = writing.then(async () => {
    const data = { ...change(await loadPhoneData(holder, space, key)), simsOn: await phoneId() };
    await store.save(holder, space, key, data);
    return data;
  });
  writing = run.catch(() => undefined);
  return run;
}
