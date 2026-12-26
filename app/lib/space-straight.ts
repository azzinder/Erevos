// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { deleteChunks, readChunk, saveChunk, type FileRef } from '../lock/attachment-files';
import { loadCurrentSpaceData } from '../lock/space-data';
import { offerRef, straightOffer, type FileOffer } from './attachments';
import type { Rtc } from './call';
import { callHelpers, linksNow, onDirect } from './direct';
import type { E2E } from './e2e';
import { nearby } from './nearby';
import { holdChunks, releaseChunks } from './pending-chunks';
import { relayFor, sendSealed, spaceChats, spaceChatsNow } from './space-chats';
import { StraightFiles } from './straight-files';
import type { StraightFile, StraightSignal } from './straight-signal';
import type { ChunkChannel } from './sync/lan-chunks';

// Files straight from phone to phone (lib/straight-files.ts) in the open space's chats, and in the
// hidden chats open: each with their own contacts, their steps sent as their own messages go, so one
// never answers for the other. In SPEED only (linksNow), from Android phones that hold the account:
// a computer linked to it, the web app and Sailfish OS send through the server, and say no.

type Ways = { rtc: Rtc; channel: () => ChunkChannel | null; shown: () => boolean };
/** What the chat screen adds: the question before a large file, null when that chat does not show. */
type Ask = (peer: string, file: StraightFile) => Promise<boolean> | null;

let ways: Ways | null = null;
const asks = new Map<boolean, Ask>();

/** The chat screen, of the space's chats or the hidden ones (`hidden`), asks before a large file. Returns how to stop. */
export function asksStraight(ask: Ask, hidden: boolean): () => void {
  asks.set(hidden, ask);
  return () => {
    if (asks.get(hidden) === ask) asks.delete(hidden);
  };
}

type Chats = { e2e: E2E; send: (peer: string, signal: StraightSignal) => Promise<void>; again: (peer: string, tag: string) => Promise<void> };

function filesOf(chats: () => Chats | null, hidden: boolean): StraightFiles {
  const e2e = () => chats()?.e2e ?? null;
  return new StraightFiles({
    rtc: () => ways?.rtc ?? null,
    channel: () => ways?.channel() ?? null,
    store: { read: readChunk, save: saveChunk, drop: deleteChunks },
    allowed(peer) {
      const here = e2e();
      if (!ways || !here || !linksNow() || here.throughPhone() || here.torChat(peer)) return false;
      const contact = here.contacts().find((c) => c.identity === peer);
      return !!contact && !contact.hide && !contact.request;
    },
    online: (peer) => (e2e()?.onlineUntil(peer) ?? 0) > Date.now(),
    mayAnswer(peer) {
      const here = e2e();
      return !!here && !!ways?.shown() && here.tellsOpenNow(peer) && here.onlineUntil(peer) > 0;
    },
    helpers: async () => callHelpers(await loadCurrentSpaceData())[0] ?? [],
    async send(peer, signal) {
      const here = chats();
      if (!here) throw new Error('closed');
      await here.send(peer, signal);
    },
    ask: (peer, file) => asks.get(hidden)?.(peer, file) ?? null,
    hold: holdChunks,
    release: (id) => releaseChunks([id]),
    again: async (peer, tag) => chats()?.again(peer, tag),
  });
}

async function sendInSpace(peer: string, signal: StraightSignal): Promise<void> {
  const { e2e } = await spaceChats();
  const data = await loadCurrentSpaceData();
  const url = data.url.trim();
  const sends = url && data.ownQueue ? (relayFor(url, data.token, data.via, data.viaToken) ?? { url, token: data.token.trim() || undefined }) : null;
  const sealed = await e2e.seal(peer, '', data.ownQueue?.senderHex ?? '', { more: { df: signal } });
  // Quiet: never a notification, never kept to send again.
  const relay = sends && sealed.sender ? () => sendSealed(sends, sealed, [sealed.packet], 'quiet', () => e2e.firstSent(peer)) : null;
  await e2e.copiesAfter(sealed.copies, nearby.deliver(peer, sealed.first ? [sealed.first, sealed.packet] : [sealed.packet], relay));
}

type Again = (peer: string, tag: string) => void;
let toldAgain: Again | null = null;

/** The open space's chat screen hears which file of ours waits to go again, as their phone does not have it. Returns how to stop. */
export function onFileAgain(told: Again): () => void {
  toldAgain = told;
  return () => {
    if (toldAgain === told) toldAgain = null;
  };
}

const spaceFiles = filesOf(() => {
  const now = spaceChatsNow();
  if (!now) return null;
  return {
    e2e: now.e2e,
    send: sendInSpace,
    // The chat screen sends it at once; with none open, the next look at the server does (lib/receiver.ts).
    async again(peer, tag) {
      if (await now.history.fileAgain(`contact:${peer}`, tag)) toldAgain?.(peer, tag);
    },
  };
}, false);

let hiddenNow: Chats | null = null;
let hiddenFiles: StraightFiles | null = null;

/** The hidden chats open send and take files straight, their steps going as their messages do; null as they close. */
export function hiddenStraightFor(chats: Chats | null): void {
  if (hiddenNow?.e2e === chats?.e2e) {
    hiddenNow = chats;
    return;
  }
  hiddenFiles?.end();
  hiddenNow = chats;
  hiddenFiles = chats ? filesOf(() => (hiddenNow?.e2e === chats.e2e ? hiddenNow : null), true) : null;
}

/**
 * Files go straight while the space is open, until the function it gives is called as it closes:
 * `set`, by WebRTC and the fast channel on the same Wi-Fi, while Erevos shows. On Android alone:
 * not called elsewhere, no file is offered, and one offered is refused.
 */
export function startStraight(set: Ways): () => void {
  ways = set;
  spaceFiles.begin();
  return () => spaceFiles.end();
}

onDirect(() => {
  if (linksNow()) return;
  spaceFiles.closeAll();
  hiddenFiles?.closeAll();
});

const filesFor = (hidden: boolean) => (hidden ? hiddenFiles : spaceFiles);

/** A step of a file from a contact of the space, or of the hidden chats open (`hidden`), as it came. */
export function straightSignal(peer: string, signal: StraightSignal, hidden = false): void {
  void filesFor(hidden)?.signal(peer, signal).catch(() => undefined);
}

/** Whether a file of `size` bytes may go straight to `peer` now. */
export function canStraight(peer: string, size: number, hidden = false): boolean {
  return filesFor(hidden)?.can(peer, size) ?? false;
}

/**
 * Gives `ref`, kept here, straight to `peer`: what its message says when all of it came there; else
 * null, with the transfer to name in the message of the file through the server (`str`).
 */
export async function giveStraight(peer: string, ref: FileRef, progress: (done: number, count: number) => void, hidden = false): Promise<{ offer: FileOffer | null; str: string }> {
  const files = filesFor(hidden);
  if (!files) return { offer: null, str: '' };
  const { id, key, size, chunk, count, name } = ref;
  const { i, done } = await files.give(peer, { id, key, size, chunk, count, name }, progress);
  return { offer: done ? straightOffer(ref, i) : null, str: i };
}

/**
 * Where the file of a contact's message is: here already, all of it or some, when it went straight;
 * else on the server. Null for one said to be here that is not: their phone is asked to send it
 * through the server, and the message is not kept, as it comes again with the file.
 */
export function cameRef(peer: string, offer: FileOffer, tag: string, hidden = false): FileRef | null {
  const files = filesFor(hidden);
  const came = offer.str ? (files?.came(peer, offer.str, offer) ?? null) : null;
  if (offer.via !== 'straight') return came ? { ...offerRef(offer), id: came.id } : offerRef(offer);
  if (!came) {
    if (offer.str && tag) void files?.missing(peer, offer.str, tag).catch(() => undefined);
    return null;
  }
  const { relay: _relay, ids: _ids, via: _via, url: _url, x: _x, str: _str, ...meta } = offer;
  return { ...meta, id: came.id, count: came.count };
}
