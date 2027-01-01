// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { straightOffer, type Source } from './attachments';
import { randomBytes, toHex, utf8Encode } from './crypto';
import { MAX_TAGS, type Received } from './e2e';
import { carryPlace, openCarried, unsaidReceipts } from './receiver';
import { spaceChats, type SpaceChats } from './space-chats';
import { chunksTake, MAX_STICK, openingStick, packetTakes, readStick, stickOf, takeFrom, type Carried } from './stick';
import { PART_SIZE } from './voice';
import { goingNow, sealKept } from './waiting';
import { chunksHere, readChunk, type FileRef } from '../lock/attachment-files';
import type { Message } from '../lock/history';
import { loadClip } from '../lock/voice-clips';
import { t } from './i18n';

// Messages carried by hand (#306): what waits for a contact (lib/waiting.ts) written to one file, to
// put on a USB stick or a memory card, and such a file opened in the chats of who it is for. The
// file itself is lib/stick.ts.
//
// What is written stays as it is in the chat, waiting: a stick that is lost loses nothing, as it
// all still goes by itself once a server or their phone can take it. Their phone shows each once,
// by its tag, whichever way it comes first. That it came is said as for any message, and, where
// there is no way at all, by the file they write back: it says which of these came by file, so
// they wait no more here.
//
// Each file seals its messages anew, and one that never gets there is messages their phone never
// sees, of which it can pass over only so many (1000, crates/erevos-core ratchet.rs MAX_SKIP). So
// a file holds FILE_MOST packets at most, and all files since word last came from them that one
// reached them FILES_MOST (Contact.filed): what does not fit waits for that word, or the server.

const CONTACT_PREFIX = 'contact:';
export const FILE_MOST = 400;
export const FILES_MOST = 600;
/** How many of theirs that came by file a file back says came, the newest. */
const SAID_MOST = 2 * MAX_TAGS;
/** About what a packet takes besides its words or its part of a voice message. */
const PACKET_ROOM = 1200;

/**
 * What a file for a contact would hold now: `messages` that wait, oldest first, `bytes` about how
 * large, `got` of theirs to say they came. `later`: how many do not fit in this one; `away`: photos,
 * files and voice messages not on this phone, which cannot go.
 */
export type StickPlan = { messages: Message[]; bytes: number; packets: number; got: string[]; later: number; away: number };

// How many packets a message takes: a voice message one for each of its parts.
async function packetsOf(message: Message): Promise<number | null> {
  if (!message.voice) return 1;
  const audio = await loadClip(message.voice);
  return audio ? Math.max(1, Math.ceil(audio.length / PART_SIZE)) : null;
}

async function isHere({ id, count, from }: FileRef): Promise<boolean> {
  if (from) return false;
  const here = await chunksHere(id);
  for (let i = 0; i < count; i++) if (!here.has(i)) return false;
  return true;
}

/** What a file for the contact would hold, at most `most` bytes: nothing is sealed yet. */
export async function planStick({ e2e, history }: Pick<SpaceChats, 'e2e' | 'history'>, identity: string, most = MAX_STICK, now = Date.now()): Promise<StickPlan> {
  const peer = `${CONTACT_PREFIX}${identity}`;
  const hides = e2e.contacts().some((contact) => contact.identity === identity && contact.hide);
  // A chat that appears offline says what came only with what is written to them (E2E.hold).
  const got = hides ? [] : [...new Set([...history.cameByStick(peer, SAID_MOST), ...unsaidReceipts(identity)])].slice(-SAID_MOST);
  const plan: StickPlan = { messages: [], bytes: 0, packets: Math.ceil(got.length / MAX_TAGS), got, later: 0, away: 0 };
  // And the chat's first packet, which goes along until they answer.
  plan.packets += 1;
  const room = Math.min(FILE_MOST, FILES_MOST - e2e.filed(identity));
  for (const message of history.waiting()) {
    // Sent for later goes at its time, by the server (lib/waiting.ts).
    if (message.peer !== peer || message.at > now) continue;
    const packets = await packetsOf(message);
    if (packets === null || (message.file && !(await isHere(message.file)))) {
      plan.away++;
      continue;
    }
    const bytes = packets * packetTakes(PACKET_ROOM + (message.voice ? PART_SIZE * 1.4 : 0)) + utf8Encode(message.text).length + (message.file ? chunksTake(message.file) : 0);
    // Once one does not fit, none after it goes: they stay in their order.
    if (plan.later > 0 || plan.packets + packets > room || plan.bytes + bytes > most) {
      plan.later++;
      continue;
    }
    plan.messages.push(message);
    plan.packets += packets;
    plan.bytes += bytes;
  }
  return plan;
}

/** Nothing to write: no message waits that can go in a file, and nothing of theirs came by one. */
export const isEmptyPlan = (plan: StickPlan): boolean => plan.messages.length === 0 && plan.got.length === 0;

/** No more files for them until word comes that one reached them (FILES_MOST). */
export const tooManyFiled = (plan: StickPlan): boolean => plan.messages.length === 0 && plan.later > 0;

/** It was not saved: what its sealing held back is held again. */
class NotSavedError extends Error {}

/**
 * Writes the file a plan says with `save`, which is given it a piece at a time and says where it
 * went, or null when the owner went back. Each message is sealed only as its turn comes, so one
 * given up before it began spends no key. While it is written nothing of it goes another way.
 * Nothing of the chat changes: what was written still waits. Says where it went, or null.
 */
export async function writeStick({ e2e, history }: Pick<SpaceChats, 'e2e' | 'history'>, identity: string, plan: StickPlan, save: (pieces: AsyncIterable<Uint8Array>) => Promise<string | null>): Promise<string | null> {
  // From a linked device it would go encrypted for the phone, which alone could open it.
  if (e2e.throughPhone()) throw new Error(t('On a linked device this cannot be made: open the chat on the phone.'));
  if (isEmptyPlan(plan)) throw new Error(t('Nothing waits for them.'));
  const peer = `${CONTACT_PREFIX}${identity}`;
  const place = carryPlace();
  const going = plan.messages.map((message) => goingNow(message.tag));
  // The copies for the other devices of both, which go by the server, and what the sealing said of
  // theirs as read, wait to hear whether the file was saved.
  let settle: (saved: boolean) => void = () => undefined;
  const saved = new Promise<void>((resolve, reject) => {
    settle = (ok) => (ok ? resolve() : reject(new NotSavedError()));
  });
  saved.catch(() => undefined);
  const after: Promise<unknown>[] = [];
  const lasts = new Map<string, number>();
  const held = { got: e2e.heldGot(identity), read: e2e.heldRead(identity) };

  async function* carried(): AsyncGenerator<Carried> {
    await e2e.addFiled(identity, plan.packets);
    let firstWent = false;
    const take = function* (sealed: { first: Uint8Array | null; copies: number }, packets: Uint8Array[]): Generator<Carried> {
      after.push(e2e.copiesAfter(sealed.copies, saved, true).catch(() => undefined));
      // The same for each message until they answer: once is enough.
      if (sealed.first && !firstWent) yield { packet: sealed.first };
      firstWent ||= !!sealed.first;
      for (const packet of packets) yield { packet };
    };
    for (let i = 0; i < plan.got.length; i += MAX_TAGS) {
      const sealed = await e2e.seal(identity, '', place.senderHex, { at: place.here, got: plan.got.slice(i, i + MAX_TAGS) });
      yield* take(sealed, [sealed.packet]);
    }
    for (const message of plan.messages) {
      const str = toHex(randomBytes(8));
      const { sealed, packets } = await sealKept(e2e, place, identity, message, async (file) => straightOffer(file, str));
      if (sealed.timer && sealed.timer !== message.lasts) lasts.set(message.tag, sealed.timer);
      yield* take(sealed, packets);
      const file = message.voice ? null : message.file;
      for (let index = 0; file && index < file.count; index++) {
        const chunk = await readChunk(file.id, index);
        // Deleted meanwhile: a file with half of it is not written.
        if (!chunk) throw new Error(t('A photo or file in it is no longer on this phone. Nothing was written: try again.'));
        yield { str, index, chunk };
      }
    }
  }

  let where: string | null = null;
  try {
    where = await save(stickOf(carried()));
    return where;
  } finally {
    settle(where !== null);
    for (const done of going) done();
    await Promise.all(after);
    if (where !== null) {
      // A stick may be lost: what it says of theirs is said again by what goes next, which costs nothing.
      if (held.got.length > 0) await e2e.hold(identity, 'got', held.got).catch(() => undefined);
      if (held.read.length > 0) await e2e.hold(identity, 'read', held.read).catch(() => undefined);
      // Word that they came may come by file, before a server ever takes them: they last as sealed.
      for (const [tag, seconds] of lasts) await history.lastsOnce(peer, tag, seconds).catch(() => false);
    }
  }
}

/**
 * What a file opened to: in whose chat (`identity`, null when nothing in it is for this space), how
 * many messages are `new` and how many were there already (`had`), how many photos or files could
 * not be taken from it (`lost`), how many of ours it says came (`ours`), and whether it stopped
 * before its end (`cut`: the stick was pulled out meanwhile). `old`: some of it was for this space and opened
 * before, this file or the same message another way, so nothing says whose it was any more.
 */
export type StickOpened = { identity: string | null; new: number; had: number; lost: number; ours: number; cut: boolean; old: boolean };

/** Opens a file carried by hand: read whole first, so of one that is not whole nothing is opened. Throws StickError. */
export async function openStick(source: Source, progress?: (read: number, of: number) => void): Promise<StickOpened> {
  const index = await readStick(source, progress);
  const { history } = await spaceChats();
  return openCarried(async (open) => {
    const done = openingStick(source, index);
    const opened: StickOpened = { identity: null, new: 0, had: 0, lost: 0, ours: 0, cut: false, old: false };
    const seen = { new: new Set<string>(), had: new Set<string>() };
    try {
      for (const place of index.packets) {
        let packet: Uint8Array;
        try {
          packet = Uint8Array.from(await takeFrom(source, place));
        } catch {
          opened.cut = true;
          break;
        }
        const received: Received | null = await open(packet);
        if (received?.kind === 'refused' && (received.reason === 'replay' || received.theirs)) opened.old = true;
        if (received?.kind !== 'message') continue;
        opened.identity = received.identity;
        opened.ours += received.got.length;
        const { tag } = received;
        if (!tag || !(received.text || received.file || received.voice)) continue;
        // A voice message comes in parts: there once the last of them came.
        if (!history.has(`${CONTACT_PREFIX}${received.identity}`, tag)) {
          if (received.file) opened.lost++;
        } else if (received.twice && !seen.new.has(tag)) seen.had.add(tag);
        else seen.new.add(tag);
      }
    } finally {
      done();
    }
    opened.new = seen.new.size;
    opened.had = seen.had.size;
    return opened;
  });
}
