// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { canRelaySeal, canSealOpen, sealOpen, sealPublic } from '../lib/core';
import { fromHex, sameBytes, utf8Decode, utf8Encode } from '../lib/crypto';
import { oggMs } from '../lib/ogg-opus';
import { keyHkdf, type StoreKey } from '../lib/store-key';
import { withSecret } from '../lib/wipe';
import { tapeFiles } from '../modules/erevos-phone';

import { loadPhoneData, updatePhoneData, type PhoneTape } from './phone-data';
import { deleteClip, loadClip, saveClip } from './voice-clips';

// The phone's calls that were recorded (#301, modules/erevos-phone Tape.kt), on their way into a
// space. The call screen works with Erevos locked, and so does its Record: what it records goes into
// a file of its own, encrypted as it comes (TapeFile.kt), whose key is sealed for the public key of
// the space opened last. Its secret is made from that space's key (tapeSecret), so it is nowhere on the
// phone, as with what the camera takes with Erevos locked (lock/camera-drop.ts). Once that space is
// open, the recording comes in (takeTapes): its sound is kept as a voice message's is, with what it was
// in the space's own data (lock/phone-data.ts), and the file goes. So it is in the space's backups.
//
// A recording for another space stays as it is, for that space. As with the camera's, whoever is
// shown this space and reads the phone's files can tell that there is another one from it. When no
// other space opens any more, they go (discardOthersTapes); so do all of them as a backup is
// restored, as the spaces are the backup's from then on (discardTapes).

type TapeFiles = NonNullable<typeof tapeFiles>;
let files: TapeFiles | null = tapeFiles;

/** For the checks, which have no phone. */
export function setTapeFiles(made: TapeFiles | null): void {
  files = made;
}

// What is sealed says what it is (Tape.kt MARK): nothing else sealed for the same key is read as one.
const MARK = (() => {
  const mark = new Uint8Array(24);
  mark.set(utf8Encode('erevos phone tape v1'));
  return mark;
})();

/** The secret half of a space's key for recordings, X25519 and the seed of ML-KEM-768: made from the space's key, kept nowhere. */
export function tapeSecret(spaceKey: StoreKey): Uint8Array {
  const secret = new Uint8Array(96);
  ['x25519', 'ml-kem d', 'ml-kem z'].forEach((half, i) => {
    const part = keyHkdf(spaceKey, utf8Encode(`erevos phone tape v1 ${half}`));
    secret.set(part, 32 * i);
    part.fill(0);
  });
  return secret;
}

const able = () => canRelaySeal() && canSealOpen();

/** A space opens: from now on the calls recorded are for it. */
export async function publishTapeKey(spaceKey: StoreKey): Promise<void> {
  if (files && able()) files.setKey(await withSecret(tapeSecret(spaceKey), sealPublic));
}

type Note = { key: Uint8Array; at: number; number: string; out: boolean; part: number };

// What a file's note holds: null when it is for another space, or does not read, which look the same.
async function openNote(from: TapeFiles, name: string, spaceKey: StoreKey): Promise<Note | 'broken' | null> {
  const sealed = await from.note(name);
  if (!sealed.length) return null;
  const opened = await withSecret(tapeSecret(spaceKey), (secret) => sealOpen(secret, sealed)).catch(() => null);
  if (!opened) return null;
  try {
    if (!sameBytes(opened.senderId, MARK)) return 'broken';
    const v = JSON.parse(utf8Decode(opened.message)) as Record<string, unknown>;
    if (typeof v.key !== 'string' || !/^[0-9a-f]{64}$/.test(v.key) || !Number.isSafeInteger(v.at)) return 'broken';
    return {
      key: fromHex(v.key),
      at: v.at as number,
      number: typeof v.number === 'string' ? v.number.slice(0, 64) : '',
      out: v.out === true,
      part: Number.isSafeInteger(v.part) && (v.part as number) >= 1 ? (v.part as number) : 1,
    };
  } catch {
    return 'broken';
  } finally {
    opened.message.fill(0);
  }
}

// As TapeFile.kt `open` gives it: the words of its end, with their length first, and the sound.
function split(bytes: Uint8Array): { sound: Uint8Array; heard: number; cut: boolean } {
  const nothing = { sound: new Uint8Array(0), heard: 3, cut: true };
  if (bytes.length < 4) return nothing;
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  if (4 + length > bytes.length) return nothing;
  const sound = bytes.slice(4 + length);
  if (!length) return { ...nothing, sound };
  try {
    const v = JSON.parse(utf8Decode(bytes.subarray(4, 4 + length))) as { heard?: unknown };
    return { sound, heard: typeof v.heard === 'number' ? v.heard & 3 : 3, cut: false };
  } catch {
    return { ...nothing, sound };
  }
}

const listeners = new Set<() => void>();

/** Tells `listen` each time recordings came into a space, or one went. Returns how to stop. */
export function onTapes(listen: () => void): () => void {
  listeners.add(listen);
  return () => void listeners.delete(listen);
}

const tell = () => {
  for (const listen of [...listeners]) listen();
};

let taking: Promise<number> = Promise.resolve(0);

/**
 * The recordings made for the space open now come into it, and their files go. How many came. One at
 * a time: its sound first, then the space's word of it, then the file goes, so that an Erevos closed
 * in the middle finds it again, and does not take it twice. One that cannot be kept stays for the
 * next time.
 */
export function takeTapes(space: number, key: StoreKey): Promise<number> {
  const run = taking.catch(() => 0).then(async () => {
    const from = files;
    if (!from || !able()) return 0;
    let came = 0;
    for (const name of await from.names()) {
      try {
        const note = await openNote(from, name, key);
        if (!note) continue;
        if (note === 'broken' || (await loadPhoneData('space', space, key)).tapes.some((tape) => tape.from === name)) {
          await from.remove(name);
          continue;
        }
        const { sound, heard, cut } = split(await withSecret(note.key, (secret) => from.open(name, secret)));
        const ms = oggMs(sound);
        // Ended before any sound came: nothing to keep.
        if (ms > 0) {
          const clip = await saveClip(sound, ms);
          const tape: PhoneTape = { sound: clip, at: note.at, number: note.number, out: note.out, part: note.part, heard, cut, from: name };
          try {
            await updatePhoneData('space', space, key, (data) => ({ ...data, tapes: [...data.tapes, tape] }));
          } catch (error) {
            await deleteClip(clip.id).catch(() => undefined);
            throw error;
          }
          came++;
        }
        await from.remove(name);
      } catch {
        // It stays, and is tried again as the space opens next.
      }
    }
    if (came) tell();
    return came;
  });
  taking = run;
  return run;
}

/** The space's recordings, newest first; the parts of a long call in their order. */
export async function tapesOf(space: number, key: StoreKey): Promise<PhoneTape[]> {
  return [...(await loadPhoneData('space', space, key)).tapes].sort((a, b) => b.at - a.at || a.part - b.part);
}

/** One's sound, null when its file is gone. */
export const tapeSound = (tape: PhoneTape): Promise<Uint8Array | null> => loadClip(tape.sound);

export async function deleteTape(space: number, key: StoreKey, tape: PhoneTape): Promise<void> {
  await updatePhoneData('space', space, key, (data) => ({ ...data, tapes: data.tapes.filter((one) => one.sound.id !== tape.sound.id) }));
  await deleteClip(tape.sound.id);
  tell();
}

/**
 * The spaces past `space` stopped opening (app/security.tsx, as lib/camera-drops.ts
 * dropsOfClosedSpaces): in the first space, every recording its key does not open is theirs, and goes.
 * In any other it may be for a space before it, which still opens: they stay. How many went.
 */
export async function tapesOfClosedSpaces(space: number, key: StoreKey): Promise<number> {
  const from = files;
  if (space !== 0 || !from || !able()) return 0;
  let gone = 0;
  for (const name of await from.names()) {
    if (!(await from.note(name)).length || (await openNote(from, name, key)) !== null) continue;
    await from.remove(name);
    gone++;
  }
  return gone;
}

/** A backup was restored: what waits is for spaces of before it, and so was the key. The next space that opens gives its own. */
export async function discardTapes(): Promise<void> {
  const from = files;
  if (!from) return;
  from.setKey(new Uint8Array(0));
  for (const name of await from.names()) await from.remove(name).catch(() => false);
}
