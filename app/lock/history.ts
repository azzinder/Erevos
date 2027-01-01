// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { tellAppointed, type Appointed } from '../lib/appointment';
import { busy } from '../lib/busy';
import { checkedAir, checkedCard, checkedChoices, checkedPlace, checkedPoll, checkedPreview, editableWords, isStickerName, PING_STICKER, previewAfterEdit, type Air, type Place, type Poll, type Preview } from '../lib/chat-parts';
import { decryptBytes, encryptBytes, randomBytes, toHex, utf8Decode, utf8Encode } from '../lib/crypto';
import { readBytes, writeBytes } from '../lib/files';
import { checkedPay, type Pay } from '../lib/pay';
import { isRelayAddress, type HeldAt } from '../lib/relay';
import { isSafetyHours } from '../lib/safety';

import { deleteChunks, isFileRef, type FileRef } from './attachment-files';
import { fileDamaged, fileSound, pageOwner } from './damaged-files';
import { letGoOfPages, PAGE, PAGE_PREFIX, sealedFile, sealedSize, type Holder } from './sealed-file';
import { deleteClip, isVoiceRef, type VoiceRef } from './voice-clips';
import { notGone, type StoreKey } from '../lib/store-key';

// The messages each chat keeps on the phone, a space's own chat and its hidden chats, with no limit
// but the phone's room. They are kept in pages: files of PAGE bytes (or a few PAGEs, for a page
// with one very long message), each sealed with the key of the chat it belongs to and named by a
// random id after PAGE_PREFIX. The pages of every space and every hidden chats lie together, alike,
// so they tell how much the phone keeps in all, but not whose, nor whether any are hidden chats'.
// Which pages are a chat's is kept in its sealed value of FILE (sealed-file.ts), exactly SIZE
// bytes, used or not. A new message is written to the chat's last page, or a new one once that is
// full; a change to an older message rewrites only its page, and a page left empty is deleted.
// Messages kept in FILE itself, as before there were pages, move into pages when the chat opens.
//
// Only chats with contacts are kept, whether their messages came through the relay or nearby
// (lib/nearby.ts): both are a contact's, end-to-end encrypted.
//
// Each message keeps its mark: ours, whether it came to their phone and was read there (lib/e2e.ts
// carries what their phone says), or that it waits to go (lib/waiting.ts); theirs, whether it was
// read here.
//
// A disappearing message (lib/e2e.ts carries the chat's timer) waits, with how long it lasts,
// until it is read: theirs when it shows here, ours when their phone says it read it. From then
// on it is kept with the time it goes, and `expire` deletes it once that has passed: while the
// chat is open, or when it next opens.
//
// A voice message keeps where its sound is (lock/voice-clips.ts), and a photo or file where its
// chunks are (lock/attachment-files.ts). When a message leaves the history, however it goes, its
// sound's file or its chunks are deleted.

/**
 * Ours: it waits, as nothing could take it yet (-1, WAITING), the relay or their phone nearby took
 * it (0), it came to their phone (1), they read it (2). Theirs: read here (2) or not (0).
 */
export type Mark = -1 | 0 | 1 | 2;

export const WAITING = -1;

/**
 * One message: when (milliseconds), whether this phone sent it, its text, its tag, when it
 * disappears (milliseconds, 0 if not, or not yet), how long it lasts once read (seconds, 0 if it
 * does not disappear or its time has started), its mark, where its sound is if it is a voice
 * message, where its file is if it is a photo or file, and what more is said of ours (More). What
 * is empty at the end is left out.
 */
export type Kept = [
  at: number,
  mine: 0 | 1,
  text: string,
  tag: string,
  until?: number,
  lasts?: number,
  mark?: Mark,
  voice?: VoiceRef | 0,
  file?: FileRef | 0,
  more?: More,
];

/**
 * Of ours: `h`, the id a relay holds it by, sent for later, and `r` that relay (lib/relay.ts,
 * sendMessageLater), so it can still be taken back before it goes, and `g` the contact's queue it
 * was held for (their sender id), so it is held again should they read elsewhere first; `q` 1 when
 * it goes without sound, kept while it waits, or, of theirs, when it came without sound before its
 * time, for its notice then. Of either, its Parts: `p`, the tag of the message it
 * answers; `y`, our reaction to it, and `o`, theirs; `n`, when it was pinned to the top of the
 * chat; `f` 1 when it is starred, on this phone only; `s`, the name of the sticker it is (its text
 * is the sticker's emoji); `l`, the place it is (its text says where); `k`, the poll it is (its
 * text asks it), with `a`, the options we chose, and `b`, theirs; `w`, the preview of the link in
 * its words, as its sender made it; `d` 1 when it was forwarded from another chat; `t` 1 when it
 * came or went through Nostr (lib/nostr-chats.ts), on this phone only; `e`, when its words were
 * last edited (this phone's clock); `v`, the way it went or came, where that was not Nostr; `m`, the
 * payment request it is (lib/pay.ts; its text says it), with `u`, when it was marked paid; `x`,
 * when its sender ended the poll it is (this phone's clock); `j`, the contact card it is (a vCard,
 * lib/card-share.ts; its text says it); `P` 1 when its sticker, the bell, came or went as a nudge (#192);
 * `A`, the radio station or TV channel it is (lib/air.ts; its text is its name and link).
 */
type More = { h?: string; r?: string; g?: string; q?: 1; p?: string; y?: string; o?: string; n?: number; f?: 1; s?: string; l?: Place; k?: Poll; a?: number[]; b?: number[]; w?: Preview; d?: 1; t?: 1; e?: number; v?: Route; z?: number; c?: Resend; m?: Pay; u?: number; x?: number; j?: string; i?: number; O?: 1; L?: LoraLater; P?: 1; S?: 1; C?: 1; A?: Air };

/**
 * A safety message as sealed once (lib/safety.ts): the packets and where they go (the contact's
 * queue `s` on relay `r`, whose key is `k`), with their mark `m`, so that it is held anew as it is,
 * never sealed again, which would spend a key of the conversation each time.
 */
export type Resend = { s: string; r: string; k: string; p: string[]; m?: 'quiet' };

const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
/** Whether `value`, as kept, is a Resend: a few packets, each a message's size at most. */
export function isResend(value: unknown): value is Resend {
  const v = value as Partial<Resend> | null;
  return (
    !!v &&
    typeof v.s === 'string' &&
    /^[0-9a-f]{48}$/.test(v.s) &&
    typeof v.r === 'string' &&
    isRelayAddress(v.r) &&
    typeof v.k === 'string' &&
    v.k.length <= 256 &&
    Array.isArray(v.p) &&
    v.p.length > 0 &&
    v.p.length <= 4 &&
    v.p.every((p) => typeof p === 'string' && p.length <= 90_000 && B64.test(p)) &&
    (v.m === undefined || v.m === 'quiet')
  );
}

/**
 * Ours, a text that went through the server or Nostr, while no word came that it reached their
 * phone (lib/lora-later.ts): its packets `p`, to go over LoRa too, how many times they went `n`, and
 * when they first did `f` (this phone's clock), counted for the hour's most after `p` is let go.
 */
/** `s`: the contact is set Over LoRa too (#147), so it goes as soon as a radio is linked, not ten minutes on. */
export type LoraLater = { p?: string[]; n: number; f?: number; s?: 1 };

/** Whether `value`, as kept, is a LoraLater: at most two packets, each LoRa's size at most. */
export function isLoraLater(value: unknown): value is LoraLater {
  const v = value as Partial<LoraLater> | null;
  return (
    !!v &&
    typeof v.n === 'number' &&
    Number.isInteger(v.n) &&
    v.n >= 0 &&
    v.n <= 2 &&
    (v.f === undefined || (typeof v.f === 'number' && Number.isFinite(v.f) && v.f > 0)) &&
    (v.s === undefined || v.s === 1) &&
    (v.p === undefined || (Array.isArray(v.p) && v.p.length > 0 && v.p.length <= 2 && v.p.every((p) => typeof p === 'string' && p.length <= 4200 && B64.test(p)))) &&
    (v.p !== undefined || v.f !== undefined)
  );
}

/** The way a message went or came, as the phone knew it (lib/nearby.ts Delivery): this phone only. */
export type Route = 'straight' | 'relay' | 'relay-lora' | 'nearby' | 'spread' | 'carried' | 'lora' | 'sms' | 'stick';
const ROUTES: readonly string[] = ['straight', 'relay', 'relay-lora', 'nearby', 'spread', 'carried', 'lora', 'sms', 'stick'];
export const isRoute = (v: unknown): v is Route => typeof v === 'string' && ROUTES.includes(v);

/** Each chat's messages, oldest first. */
export type HistoryData = { chats: Record<string, Kept[]> };

/**
 * A message as the chat shows it. Its tag names it on both phones, so either can ask the other
 * to delete it: the sender makes it (newTag) and it travels inside the message.
 */
export type Message = {
  peer: string;
  text: string;
  mine: boolean;
  at: number;
  tag: string;
  until?: number;
  lasts?: number;
  mark?: Mark;
  voice?: VoiceRef;
  file?: FileRef;
  /** Ours sent for later, held by a relay till `at`: its id there, and that relay. */
  held?: HeldAt;
  /** The contact's queue (their sender id) it was held for: missing for one held before this was kept. */
  heldFor?: string;
  /** Ours that waits, to go without sound; or theirs, sent without sound, that waits to show at its time. */
  quiet?: boolean;
} & Parts;

/** What else a message is or carries, beyond its words, on both phones or this one only. */
export type Parts = {
  /** The tag of the message it answers. */
  re?: string;
  /** Our reaction to it, and theirs. */
  myReaction?: string;
  theirReaction?: string;
  /** When it was pinned to the top of the chat, by either phone (milliseconds, this phone's clock). */
  pinned?: number;
  /** Starred, to find again among the starred messages: on this phone only. */
  starred?: boolean;
  /** The sticker it is, by name (lib/stickers.ts). */
  sticker?: string;
  /** The bell sticker, sent as a nudge (#192, lib/chat-parts.ts PING_STICKER). */
  ping?: boolean;
  /** An SOS (lib/sos.ts), whose words sound as an alarm on their phone. */
  sos?: boolean;
  /** Says a screenshot was taken of the chat (lib/shot-told.ts). */
  shot?: boolean;
  /** The place it is, sent once (lib/chat-parts.ts). */
  place?: Place;
  /** The poll it is, and the options we chose on it, and they did; and when its sender ended it (milliseconds, this phone's clock). */
  poll?: Poll;
  myVote?: number[];
  theirVote?: number[];
  closed?: number;
  /** The contact card it is: a vCard of a name, its numbers and emails (lib/card-share.ts). */
  card?: string;
  /** The radio station or TV channel it is, its words its name and link (lib/air.ts). */
  air?: Air;
  /** The preview of the link in its words, made by the phone that sent it (lib/link-preview.ts). */
  preview?: Preview;
  /** Forwarded from another chat: its sender's, or this phone's. */
  forwarded?: boolean;
  /** Came or went through Nostr (lib/nostr-chats.ts), whether through the relay too or not: on this phone only. */
  nostr?: boolean;
  /** The way it went or came, besides Nostr: shown in its menu, on this phone only. */
  route?: Route;
  /** When its sender last edited its words (milliseconds, this phone's clock). */
  edited?: number;
  /** Ours, a safety message (lib/safety.ts): it goes this many hours after Erevos was last opened, held by the relay till then. */
  safety?: number;
  /** Ours, a safety message as sealed once, to hold anew as it is. */
  resend?: Resend;
  /** The payment request it is (lib/pay.ts), and when it was marked paid: by us, theirs, or by them, ours. */
  pay?: Pay;
  paid?: number;
  /** A photo to see once (lib/see-once.ts) whose file this phone let go of: theirs once seen, ours once it reached them (milliseconds). */
  seenOnce?: number;
  /** What was let go of with `seenOnce` was a voice message to hear once, not a photo (lib/see-once.ts). */
  onceVoice?: true;
  /** Ours, a text to go over LoRa too while no word came that it reached them (lib/lora-later.ts). */
  loraLater?: LoraLater;
};

type Fields = Omit<Message, 'peer'>;

/** Ours, a photo to see once or a voice message to hear once, once it reached their phone: this phone lets go of it too, as it is theirs, not ours. */
function letGoOnce<M extends Fields>(m: M, now: number): M {
  if (!m.mine || !m.file?.once || (m.mark ?? 0) < 1) return m;
  const { file: gone, ...rest } = m;
  return { ...rest, seenOnce: now, ...(onceSound(gone) ? { onceVoice: true as const } : {}) } as M;
}

/** Whether a file to see once is a voice message to hear once: a sound file (lib/see-once.ts isHearOnce). */
export const onceSound = (file: Pick<FileRef, 'kind' | 'mime'>): boolean => file.kind === 'file' && /^audio\//.test(file.mime);

// A message's Parts as kept in More, and back.
function moreOf({ re, myReaction, theirReaction, pinned, starred, sticker, ping, sos, shot, place, poll, myVote, theirVote, closed, card, air, preview, forwarded, nostr, route, edited, safety, resend, pay, paid, seenOnce, onceVoice, loraLater }: Parts): More {
  return {
    ...(re ? { p: re } : {}),
    ...(myReaction ? { y: myReaction } : {}),
    ...(theirReaction ? { o: theirReaction } : {}),
    ...(pinned ? { n: pinned } : {}),
    ...(starred ? { f: 1 as const } : {}),
    ...(sticker ? { s: sticker } : {}),
    ...(sticker === PING_STICKER && ping ? { P: 1 as const } : {}),
    ...(sos ? { S: 1 as const } : {}),
    ...(shot ? { C: 1 as const } : {}),
    ...(place ? { l: place } : {}),
    ...(poll ? { k: poll } : {}),
    ...(poll && myVote?.length ? { a: myVote } : {}),
    ...(poll && theirVote?.length ? { b: theirVote } : {}),
    ...(poll && closed ? { x: closed } : {}),
    ...(card ? { j: card } : {}),
    ...(air ? { A: air } : {}),
    ...(preview ? { w: preview } : {}),
    ...(forwarded ? { d: 1 as const } : {}),
    ...(nostr ? { t: 1 as const } : {}),
    ...(route ? { v: route } : {}),
    ...(edited ? { e: edited } : {}),
    ...(safety ? { z: safety } : {}),
    ...(safety && resend ? { c: resend } : {}),
    ...(pay ? { m: pay } : {}),
    ...(pay && paid ? { u: paid } : {}),
    ...(seenOnce ? { i: seenOnce, ...(onceVoice ? { O: 1 as const } : {}) } : {}),
    ...(loraLater ? { L: loraLater } : {}),
  };
}

function partsOf(more: More | undefined): Parts {
  return {
    ...(more?.p ? { re: more.p } : {}),
    ...(more?.y ? { myReaction: more.y } : {}),
    ...(more?.o ? { theirReaction: more.o } : {}),
    ...(more?.n ? { pinned: more.n } : {}),
    ...(more?.f ? { starred: true } : {}),
    ...(more?.s ? { sticker: more.s } : {}),
    ...(more?.s === PING_STICKER && more.P ? { ping: true } : {}),
    ...(more?.S ? { sos: true } : {}),
    ...(more?.C ? { shot: true } : {}),
    ...(more?.l ? { place: more.l } : {}),
    ...(more?.k ? { poll: more.k } : {}),
    ...(more?.a ? { myVote: more.a } : {}),
    ...(more?.b ? { theirVote: more.b } : {}),
    ...(more?.k && more.x ? { closed: more.x } : {}),
    ...(more?.j ? { card: more.j } : {}),
    ...(more?.A ? { air: more.A } : {}),
    ...(more?.w ? { preview: more.w } : {}),
    ...(more?.d ? { forwarded: true } : {}),
    ...(more?.t ? { nostr: true } : {}),
    ...(more?.v ? { route: more.v } : {}),
    ...(more?.e ? { edited: more.e } : {}),
    ...(more?.z ? { safety: more.z } : {}),
    ...(more?.z && more.c ? { resend: more.c } : {}),
    ...(more?.m ? { pay: more.m } : {}),
    ...(more?.m && more.u ? { paid: more.u } : {}),
    ...(typeof more?.i === 'number' && more.i > 0 ? { seenOnce: more.i, ...(more.O === 1 ? { onceVoice: true as const } : {}) } : {}),
    ...(more?.L ? { loraLater: more.L } : {}),
  };
}

// A photo's small preview (FileMeta.tb) is kept only while it has a use: ours until the message
// went, theirs until the photo is here. After that the photo itself shows, and the preview would
// only make every opening of the space read more.
function lean(file: FileRef, mine: boolean, mark: number): FileRef {
  if (file.tb === undefined || (mine ? mark === WAITING : file.from !== undefined)) return file;
  const { tb: _tb, ...rest } = file;
  return rest;
}

function pack({ at, mine, text, tag, until = 0, lasts = 0, mark = 0, voice, file, held, heldFor, quiet, ...parts }: Fields): Kept {
  const more: More = {
    ...(held ? { h: held.id, r: held.relay, ...(heldFor ? { g: heldFor } : {}) } : {}),
    ...(quiet ? { q: 1 as const } : {}),
    ...moreOf(parts),
  };
  const kept: Kept = [at, mine ? 1 : 0, text, tag, until, until ? 0 : lasts, mark, voice ?? 0, file ? lean(file, mine, mark) : 0, Object.keys(more).length > 0 ? more : undefined];
  while (kept.length > 4 && !kept[kept.length - 1]) kept.pop();
  return kept;
}

function unpack([at, mine, text, tag, until = 0, lasts = 0, mark = 0, voice, file, more]: Kept): Fields {
  return {
    at,
    mine: mine === 1,
    text,
    tag,
    until,
    lasts,
    mark,
    ...(voice ? { voice } : {}),
    ...(file ? { file } : {}),
    ...(more?.h && more.r ? { held: { id: more.h, relay: more.r }, ...(more.g ? { heldFor: more.g } : {}) } : {}),
    ...(more?.q ? { quiet: true } : {}),
    ...partsOf(more),
  };
}

const HELD_ID = /^[0-9a-f]{32}(?:,[0-9a-f]{32}){0,63}$/;
const QUEUE_ID = /^[0-9a-f]{48}$/;

// What is said of ours only is kept of ours only.
function checkedMore(value: unknown, mine: boolean): More | undefined {
  const v = value as { h?: unknown; r?: unknown; g?: unknown; q?: unknown; p?: unknown; y?: unknown; o?: unknown; n?: unknown; f?: unknown; s?: unknown; l?: unknown; k?: unknown; a?: unknown; b?: unknown; w?: unknown; d?: unknown; t?: unknown; e?: unknown; v?: unknown; z?: unknown; c?: unknown ; m?: unknown; u?: unknown; x?: unknown; j?: unknown; i?: unknown; O?: unknown; L?: unknown; P?: unknown; S?: unknown; C?: unknown; A?: unknown } | null;
  if (!v || typeof v !== 'object') return undefined;
  const place = checkedPlace(v.l);
  const poll = checkedPoll(v.k);
  const preview = checkedPreview(v.w);
  const pay = checkedPay(v.m);
  const card = checkedCard(v.j);
  const air = checkedAir(v.A);
  const votes = (chose: unknown) => (poll ? checkedChoices(chose, poll.o.length, !!poll.m) : null);
  const [ours, theirs] = [votes(v.a), votes(v.b)];
  const held = mine && typeof v.h === 'string' && HELD_ID.test(v.h) && typeof v.r === 'string' && isRelayAddress(v.r);
  const more: More = {
    ...(held ? { h: v.h as string, r: v.r as string, ...(typeof v.g === 'string' && QUEUE_ID.test(v.g) ? { g: v.g } : {}) } : {}),
    ...(v.q === 1 ? { q: 1 as const } : {}),
    ...(isTag(v.p) ? { p: v.p } : {}),
    ...(isReactionEmoji(v.y) ? { y: v.y } : {}),
    ...(isReactionEmoji(v.o) ? { o: v.o } : {}),
    ...(count(v.n) ? { n: count(v.n) } : {}),
    ...(v.f === 1 ? { f: 1 as const } : {}),
    ...(isStickerName(v.s) ? { s: v.s } : {}),
    ...(v.s === PING_STICKER && v.P === 1 ? { P: 1 as const } : {}),
    ...(v.S === 1 ? { S: 1 as const } : {}),
    ...(v.C === 1 ? { C: 1 as const } : {}),
    ...(place ? { l: place } : {}),
    ...(poll ? { k: poll } : {}),
    ...(ours?.length ? { a: ours } : {}),
    ...(theirs?.length ? { b: theirs } : {}),
    ...(poll && count(v.x) ? { x: count(v.x) } : {}),
    ...(card ? { j: card } : {}),
    ...(air ? { A: air } : {}),
    ...(preview ? { w: preview } : {}),
    ...(v.d === 1 ? { d: 1 as const } : {}),
    ...(v.t === 1 ? { t: 1 as const } : {}),
    ...(isRoute(v.v) ? { v: v.v } : {}),
    ...(count(v.e) ? { e: count(v.e) } : {}),
    ...(mine && isSafetyHours(v.z) ? { z: v.z, ...(isResend(v.c) ? { c: v.c } : {}) } : {}),
    ...(pay ? { m: pay, ...(count(v.u) ? { u: count(v.u) } : {}) } : {}),
    ...(count(v.i) ? { i: count(v.i), ...(v.O === 1 ? { O: 1 as const } : {}) } : {}),
    ...(mine && isLoraLater(v.L) ? { L: v.L } : {}),
  };
  return Object.keys(more).length > 0 ? more : undefined;
}

// The chats whose list of messages is not the one it was: a change makes a new list for its chat
// and leaves the others' as they are, so only these are looked at when a change is saved.
function changedChats(before: Record<string, Kept[]>, after: Record<string, Kept[]>): string[] {
  const changed: string[] = [];
  for (const [peer, list] of Object.entries(after)) if (before[peer] !== list) changed.push(peer);
  for (const peer of Object.keys(before)) if (after[peer] === undefined) changed.push(peer);
  return changed;
}

// The voice messages' sounds, and each file's chunks by id with how many there are, that the
// messages of `peers` name (of every chat, without `peers`).
function soundsAndFiles(chats: Record<string, Kept[]>, peers: string[] = Object.keys(chats)): { voices: Set<string>; files: Map<string, number> } {
  const voices = new Set<string>();
  const files = new Map<string, number>();
  for (const peer of peers) {
    for (const m of chats[peer] ?? []) {
      if (m[7]) voices.add(m[7].id);
      if (m[8]) files.set(m[8].id, m[8].count);
    }
  }
  return { voices, files };
}

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

const TAG = /^[0-9a-f]{12}$/;

export const newTag = () => toHex(randomBytes(6));
export const isTag = (value: unknown): value is string => typeof value === 'string' && TAG.test(value);

/** Whether this can be a reaction: one emoji or a few, no words. */
export const isReactionEmoji = (value: unknown): value is string => typeof value === 'string' && /^[^\sA-Za-z0-9<>&"'`\\]{1,16}$/.test(value);

export const FILE = 'erevos-history';
export const SIZE = 64 * 1024;
// The same pages as those of other values too large for their file (sealed-file.ts), among them.
export { PAGE, PAGE_PREFIX };

const PAGE_ID = /^[0-9a-f]{24}$/;

/** A chat's value in FILE: its pages, in the order they were made, and messages kept before pages. */
type Stored = { pages: string[]; chats: Record<string, Kept[]> };

const EMPTY: Stored = { pages: [], chats: {} };

/** One message in a page, with the chat it belongs to. */
type Entry = [peer: string, kept: Kept];

// A message kept before tags has none: it gets one here, known to this phone only.
function checkedKept(m: unknown): Kept | null {
  if (!Array.isArray(m) || m.length < 3 || typeof m[0] !== 'number' || (m[1] !== 0 && m[1] !== 1) || typeof m[2] !== 'string') {
    return null;
  }
  const mark = m[6] === 1 || m[6] === 2 || (m[6] === WAITING && m[1] === 1) ? m[6] : 0;
  const voice = isVoiceRef(m[7]) ? m[7] : undefined;
  const file = isFileRef(m[8]) ? m[8] : undefined;
  const more = checkedMore(m[9], m[1] === 1);
  const held = more?.h && more.r ? { id: more.h, relay: more.r } : undefined;
  return pack({
    at: m[0],
    mine: m[1] === 1,
    text: m[2],
    tag: isTag(m[3]) ? m[3] : newTag(),
    until: count(m[4]),
    lasts: count(m[5]),
    mark,
    voice,
    file,
    held,
    heldFor: held ? more?.g : undefined,
    quiet: !!more?.q,
    ...partsOf(more),
  });
}

function checkedChats(value: unknown): Record<string, Kept[]> {
  const chats: Record<string, Kept[]> = {};
  if (value && typeof value === 'object') {
    for (const [peer, list] of Object.entries(value)) {
      const kept = Array.isArray(list) ? list.map(checkedKept).filter((m): m is Kept => m !== null) : [];
      if (kept.length > 0) chats[peer] = kept;
    }
  }
  return chats;
}

function checked(value: unknown): Stored {
  const v = value as { pages?: unknown; chats?: unknown } | null;
  const pages = Array.isArray(v?.pages) ? v.pages.filter((id): id is string => typeof id === 'string' && PAGE_ID.test(id)) : [];
  return { pages, chats: checkedChats(v?.chats) };
}

function checkedPage(value: unknown): Entry[] {
  const list = (value as { m?: unknown } | null)?.m;
  if (!Array.isArray(list)) return [];
  return list.flatMap((e): Entry[] => {
    if (!Array.isArray(e) || typeof e[0] !== 'string') return [];
    const kept = checkedKept(e[1]);
    return kept ? [[e[0], kept]] : [];
  });
}

const store = sealedFile({ name: FILE, empty: EMPTY, checked, block: SIZE, fixed: true });

// The bytes a page with `entries` takes once sealed, before padding, as sealedSize({ m: entries })
// says, but from each message's own size, measured once: a page is not written out whole to
// measure it each time a message is put in it.
const keptSizes = new WeakMap<Kept, number>();
const peerSizes = new Map<string, number>();
const PAGE_EMPTY = sealedSize({ m: [] });

function entrySize([peer, kept]: Entry): number {
  let k = keptSizes.get(kept);
  if (k === undefined) {
    k = sealedSize(kept);
    keptSizes.set(kept, k);
  }
  let p = peerSizes.get(peer);
  if (p === undefined) {
    p = sealedSize(peer);
    if (peerSizes.size > 4096) peerSizes.clear();
    peerSizes.set(peer, p);
  }
  // The two in brackets, with a comma between.
  return p + k + 3;
}

/** The bytes a page with `entries` takes once sealed, before padding. */
export function pageSize(entries: Entry[]): number {
  let size = PAGE_EMPTY + Math.max(0, entries.length - 1);
  for (const entry of entries) size += entrySize(entry);
  return size;
}

// The chats a page holds messages of, found once for each page as it is.
const pagePeers = new WeakMap<Entry[], Set<string>>();

function holdsAny(entries: Entry[], peers: Set<string>): boolean {
  let held = pagePeers.get(entries);
  if (!held) {
    held = new Set();
    for (const [peer] of entries) held.add(peer);
    pagePeers.set(entries, held);
  }
  for (const peer of peers) if (held.has(peer)) return true;
  return false;
}

// Each message unpacked once, for as long as it is kept as it is.
const unpacked = new WeakMap<Kept, Message>();

function sealPage(key: StoreKey, entries: Entry[]): Uint8Array {
  const json = busy('data', () => JSON.stringify({ m: entries }));
  const bytes = utf8Encode(json).length;
  return encryptBytes(key, utf8Encode(json + ' '.repeat(Math.max(1, Math.ceil(bytes / PAGE)) * PAGE - bytes)));
}

// Names a message within its chat, to find it again in the pages after a change: its tag and time.
const entryKey = (peer: string, kept: Kept) => `${peer}|${kept[3]}|${kept[0]}`;

/**
 * A message with its mark raised to `mark`, as of `now`: a disappearing one marked read starts its
 * time then. One marked so already stays as it is.
 */
export function withMark<M extends { mark?: Mark; until?: number; lasts?: number }>(m: M, mark: Mark, now: number): M {
  if ((m.mark ?? 0) >= mark) return m;
  const starts = mark === 2 && !m.until && m.lasts;
  return { ...m, mark, ...(starts ? { until: now + m.lasts! * 1000, lasts: 0 } : {}) };
}

/** How long, ms, and for how many messages at most, a mark that came for one of ours not kept yet waits for it (History.markedEarly). */
export const EARLY_LASTS = 10 * 60_000;
const EARLY_MOST = 200;

/** How long, ms, and for how many at most, a message erased before it was kept is not kept once it comes (History.erase, #124). */
export const ERASED_EARLY_LASTS = 24 * 60 * 60_000;
const ERASED_EARLY_MOST = 2000;

/** One chat's history, kept as messages come and go. */
/** A chat's messages that propose an appointment, as lib/appointment.ts weighs them. */
export const appointedIn = (messages: readonly Message[]): Appointed[] =>
  messages.flatMap((m) => (m.poll?.w ? [{ tag: m.tag, at: m.at, from: m.mine ? '' : 'them', w: m.poll.w, mine: m.myVote, theirs: [m.theirVote], closed: m.closed }] : []));

export class History {
  private data: HistoryData = { chats: {} };
  // Marks that came for messages of ours not kept yet, by chat and tag, with when: a chat keeps what
  // it sends once it went, and their phone, which may have it from Nostr before the Nostr relay
  // said it took it, may say it came, or read it, before then. In memory, for a while.
  private readonly early = new Map<string, { mark: Mark; at: number }>();
  // Messages erased before they were kept here, by chat and tag, with when (#124): what says a
  // message is erased can come before the message, by another way (directly and through the phone,
  // LoRa, Nostr), and the message is then never shown. In memory, for a while.
  private readonly erasedEarly = new Map<string, number>();
  // Every message unpacked and in order, made again only after a change: the receiver and an open
  // chat look at them every few seconds. Shared by those who ask, who never change it.
  private all: Message[] | null = null;
  // The pages, in the order they were made, with what each holds.
  private pages: { id: string; entries: Entry[] }[];
  // Writes run one after another, each with the pages as they were when it was asked for.
  private writes: Promise<void> = Promise.resolve();
  // Pages that are there and could not be read when this opened: they stay in the list of pages,
  // untouched, and are tried again the next time, so that a file unreadable for a while, or put
  // back from a backup, gives its messages back (12-21 AI-assisted security review).
  private readonly unread: string[];
  // Pages whose writing failed, as with a full disk, and whether the list of pages' did: the next
  // write takes them along, so nothing kept in memory only stays out of the files for good.
  private readonly owed = new Set<string>();
  private indexOwed = false;

  private readonly holder: Holder;
  private readonly space: number;
  private readonly key: StoreKey;

  private constructor(holder: Holder, space: number, key: StoreKey, pages: { id: string; entries: Entry[] }[], unread: string[] = []) {
    this.unread = unread;
    this.holder = holder;
    this.space = space;
    this.key = key;
    this.pages = pages;
    const chats: Record<string, Kept[]> = {};
    for (const page of pages) for (const [peer, kept] of page.entries) (chats[peer] ??= []).push(kept);
    for (const list of Object.values(chats)) list.sort((a, b) => a[0] - b[0]);
    this.data = { chats };
  }

  /** The space's own chat, or its hidden chats (`holder`), sealed with `key`. */
  static async open(holder: Holder, space: number, key: StoreKey): Promise<History> {
    const stored = await store.load(holder, space, key);
    const pages: { id: string; entries: Entry[] }[] = [];
    const unread: string[] = [];
    for (const id of stored.pages) {
      const sealed = await readBytes(PAGE_PREFIX + id);
      // A page that is not there is gone: set aside by its owner, or never written.
      if (!sealed) continue;
      try {
        pages.push({ id, entries: busy('data', () => checkedPage(JSON.parse(utf8Decode(decryptBytes(key, sealed))))) });
        fileSound(PAGE_PREFIX + id);
      } catch (error) {
        notGone(error);
        // A damaged page: the others stay, and this one is said (damaged-files.ts), left as it is
        // and tried again the next time, never dropped from the list by itself.
        unread.push(id);
        fileDamaged(PAGE_PREFIX + id, true, pageOwner(holder, space));
      }
    }
    const history = new History(holder, space, key, pages, unread);
    // Messages kept before there were pages go into them, and leave FILE.
    if (Object.keys(stored.chats).length > 0 || pages.length + unread.length !== stored.pages.length) {
      const chats = { ...history.data.chats };
      for (const [peer, list] of Object.entries(stored.chats)) chats[peer] = [...list, ...(chats[peer] ?? [])].sort((a, b) => a[0] - b[0]);
      await history.persist({ chats }, true);
    }
    return history;
  }

  /**
   * Puts `data` in the pages: each message stays in the page it is in, changed or not, and the new
   * ones go after the last. Only the pages that changed are written, and FILE when the pages did.
   */
  private persist(data: HistoryData, indexChanged = false): Promise<void> {
    // Only the chats whose messages changed are looked at, and only the pages that hold some of
    // theirs: every other message stays in its page as it is.
    const changed = new Set(changedChats(this.data.chats, data.chats));
    this.data = data;
    if (changed.size === 0 && !indexChanged) return this.writes.catch(() => undefined);
    this.all = null;
    const wanted = new Map<string, Kept[]>();
    const order: Entry[] = [];
    for (const peer of changed) {
      for (const kept of data.chats[peer] ?? []) {
        const k = entryKey(peer, kept);
        const same = wanted.get(k);
        if (same) same.push(kept);
        else wanted.set(k, [kept]);
        order.push([peer, kept]);
      }
    }
    const placed = new Set<Kept>();
    const dirty = new Set<string>();
    const pages = this.pages.map((page) => {
      if (!holdsAny(page.entries, changed)) return page;
      const entries: Entry[] = [];
      let same = true;
      for (const entry of page.entries) {
        const [peer, kept] = entry;
        if (!changed.has(peer)) {
          entries.push(entry);
          continue;
        }
        const next = wanted.get(entryKey(peer, kept))?.shift();
        if (next === undefined) {
          same = false;
          continue;
        }
        if (next === kept) entries.push(entry);
        else {
          entries.push([peer, next]);
          same = false;
        }
        placed.add(next);
      }
      if (same) return page;
      dirty.add(page.id);
      return { id: page.id, entries };
    });
    // A page a change made too large gives its last messages to the end.
    const fresh: Entry[] = [];
    for (const page of pages) {
      if (!dirty.has(page.id)) continue;
      const moved: Entry[] = [];
      let size = pageSize(page.entries);
      while (page.entries.length > 1 && size > PAGE) {
        const last = page.entries.pop()!;
        size -= entrySize(last) + 1;
        moved.unshift(last);
      }
      for (const entry of moved) fresh.push(entry);
    }
    const added = order.filter(([, kept]) => !placed.has(kept)).sort((a, b) => a[1][0] - b[1][0]);
    for (const entry of added) fresh.push(entry);
    const kept = pages.filter((page) => page.entries.length > 0);
    const gone = pages.filter((page) => page.entries.length === 0).map((page) => page.id);
    // The last page as it fills, and its size, measured once and added to with each message.
    let filling: { id: string; entries: Entry[] } | null = null;
    let size = 0;
    for (const entry of fresh) {
      const last = kept[kept.length - 1];
      if (last && filling !== last) {
        // One of the pages as they were is not changed in place: a write asked for before sealed it as it was.
        if (!dirty.has(last.id)) kept[kept.length - 1] = { id: last.id, entries: [...last.entries] };
        filling = kept[kept.length - 1];
        size = pageSize(filling.entries);
      }
      const more = entrySize(entry) + (filling && filling.entries.length > 0 ? 1 : 0);
      if (filling && size + more <= PAGE) {
        filling.entries.push(entry);
        size += more;
        dirty.add(filling.id);
      } else {
        const id = toHex(randomBytes(12));
        filling = { id, entries: [entry] };
        size = pageSize(filling.entries);
        kept.push(filling);
        dirty.add(id);
      }
    }
    const ids = kept.map((page) => page.id);
    const reindex = indexChanged || this.indexOwed || gone.length > 0 || ids.length !== this.pages.length || ids.some((id, i) => id !== this.pages[i].id);
    const index = [...this.unread, ...ids];
    this.pages = kept;
    // What an earlier write could not put in its file goes with this one.
    for (const id of this.owed) dirty.add(id);
    const writes = kept.filter((page) => dirty.has(page.id)).map((page) => ({ id: page.id, sealed: sealPage(this.key, page.entries) }));
    const run = this.writes
      .catch(() => undefined)
      .then(async () => {
        try {
          for (const { id, sealed } of writes) {
            await writeBytes(PAGE_PREFIX + id, sealed);
            this.owed.delete(id);
          }
          if (reindex) {
            await store.save(this.holder, this.space, this.key, { pages: index, chats: {} });
            this.indexOwed = false;
          }
        } catch (error) {
          for (const { id } of writes) this.owed.add(id);
          if (reindex) this.indexOwed = true;
          throw error;
        }
        await letGoOfPages(gone);
      });
    this.writes = run;
    return run;
  }

  /** Whether a chat (`peer`) has a message with this tag: one that came twice, from a contact's account and one of their endpoints, or through the phone and directly, is kept once. */
  has(peer: string, tag: string): boolean {
    // One erased before it came counts as had: it is not kept, nor said in a notice (#124).
    return this.holds(peer, tag) || this.wasErased(peer, tag);
  }

  // Whether the chat holds the message now.
  private holds(peer: string, tag: string): boolean {
    return !!tag && (this.data.chats[peer]?.some((m) => m[3] === tag) ?? false);
  }

  /** Every message, oldest first. The list is shared: not to be changed. */
  messages(): Message[] {
    if (this.all) return this.all;
    // A message kept as it was is the one unpacked before, not unpacked again after each change.
    const all: Message[] = [];
    for (const [peer, list] of Object.entries(this.data.chats)) {
      for (const kept of list) {
        let m = unpacked.get(kept);
        if (!m || m.peer !== peer) {
          m = { peer, ...unpack(kept) };
          unpacked.set(kept, m);
        }
        all.push(m);
      }
    }
    this.all = all.sort((a, b) => a.at - b.at);
    return this.all;
  }

  // Each change is made on what is in memory and saved in turn (sealed-file.ts writes one after
  // another), so changes made close together all land, in order. The sound of a voice message
  // that left, or the chunks of a file, go once the history without it is saved.
  private async save(data: HistoryData): Promise<void> {
    // What the chats that changed named before and name no more; the others are looked through
    // only when there is such a thing, as another chat may name it too (a chat moved, say).
    const changed = changedChats(this.data.chats, data.chats);
    const was = soundsAndFiles(this.data.chats, changed);
    const now = soundsAndFiles(data.chats, changed);
    let gone = [...was.voices].filter((id) => !now.voices.has(id));
    let goneFiles = [...was.files].filter(([id]) => !now.files.has(id));
    if (gone.length > 0 || goneFiles.length > 0) {
      const moved = new Set(changed);
      const others = soundsAndFiles(data.chats, Object.keys(data.chats).filter((peer) => !moved.has(peer)));
      gone = gone.filter((id) => !others.voices.has(id));
      goneFiles = goneFiles.filter(([id]) => !others.files.has(id));
    }
    await this.persist(data);
    await Promise.all(gone.map((id) => deleteClip(id).catch(() => undefined)));
    for (const [id, count] of goneFiles) await deleteChunks(id, count).catch(() => undefined);
  }

  /** Ours, kept: raised to the mark their phone gave it before (markedEarly). */
  async add({ peer, ...message }: Message): Promise<void> {
    if (this.wasErased(peer, message.tag)) return;
    const early = message.mine ? this.markedEarly(peer, message.tag) : null;
    if (early) this.early.delete(`${peer} ${message.tag}`);
    const kept = letGoOnce(early ? withMark(message, early.mark, early.at) : message, Date.now());
    const list = [...(this.data.chats[peer] ?? []), pack(kept)];
    const saved = this.save({ chats: { ...this.data.chats, [peer]: list } });
    // A change of an appointment that follows by itself: the Agenda takes it.
    await (kept.poll?.w?.u ? this.appointed(peer, kept, saved) : saved);
    // A photo to see once that reached them before it was kept here: never kept with its file, so
    // its chunks, written as it went, are deleted here (save deletes only those of files it held).
    const file = message.file;
    if (file?.once && !kept.file && !soundsAndFiles(this.data.chats).files.has(file.id)) await deleteChunks(file.id, file.count).catch(() => undefined);
  }

  /**
   * The mark their phone gave one of ours (`tag`, in `peer`'s chat) before it was kept here, and
   * when it came, which `add` raises it to: null when none came, or long ago (EARLY_LASTS).
   */
  markedEarly(peer: string, tag: string, now = Date.now()): { mark: Mark; at: number } | null {
    const early = tag ? this.early.get(`${peer} ${tag}`) : undefined;
    return early && now - early.at < EARLY_LASTS ? early : null;
  }

  /**
   * Ours to `peer` sent since `since` (ms) with no word of having come, one mark, that the relay or
   * their phone nearby took: marked waiting again, to go again by themselves (lib/waiting.ts) in the
   * conversation their chat sends in now, as one started anew with them since may never have opened
   * them there (lib/e2e.ts sendAgainDue). Each keeps its tag, so their phone shows once one it has.
   * Not one held for later, nor a safety message, which a relay holds as sealed once, nor a photo to
   * see once, whose file went with it. Returns their tags.
   */
  async sendAgain(peer: string, since: number): Promise<string[]> {
    const again: string[] = [];
    const list = (this.data.chats[peer] ?? []).map((kept): Kept => {
      const file = kept[8];
      if (kept[1] !== 1 || (kept[6] ?? 0) !== 0 || kept[0] < since || kept[9]?.h || kept[9]?.z || (file && file.once)) return kept;
      again.push(kept[3]);
      return pack({ ...unpack(kept), mark: WAITING });
    });
    if (again.length > 0) await this.save({ chats: { ...this.data.chats, [peer]: list } });
    return again;
  }

  /**
   * Our message `tag` to `peer`, with a file they say they do not have (lib/straight-files.ts):
   * marked waiting, to go again with its tag, through the server (lib/waiting.ts). Only while no word
   * of it having come did, and never a photo to see once. False when it is not such a one.
   */
  async fileAgain(peer: string, tag: string): Promise<boolean> {
    const list = this.data.chats[peer];
    const kept = list?.find((m) => m[3] === tag);
    if (!list || !kept || kept[1] !== 1 || (kept[6] ?? 0) !== 0 || !kept[8] || kept[8].from || kept[8].once || kept[9]?.h || kept[9]?.z) return false;
    await this.save({ chats: { ...this.data.chats, [peer]: list.map((m) => (m === kept ? pack({ ...unpack(m), mark: WAITING }) : m)) } });
    return true;
  }

  /** Ours a relay holds for later that has not gone by `now`, by its time. */
  heldLater(now: number): Message[] {
    return Object.entries(this.data.chats).flatMap(([peer, list]) => list.filter((m) => m[1] === 1 && m[0] > now && !!m[9]?.h).map((m) => ({ peer, ...unpack(m) })));
  }

  /** Our messages that wait to go, oldest first. */
  waiting(): Message[] {
    // Looked for as kept, so only those that wait are unpacked.
    const out: Message[] = [];
    for (const [peer, list] of Object.entries(this.data.chats)) for (const m of list) if (m[1] === 1 && m[6] === WAITING) out.push({ peer, ...unpack(m) });
    return out.sort((a, b) => a.at - b.at);
  }

  /**
   * A message that waited went: as the relay took it, lasting `lasts` seconds once read, or, sent
   * for later, as a relay holds it till its time (`held`), for the contact's queue `heldFor`. With
   * `bare`, it went without its link's preview (over LoRa, lib/waiting.ts), which it no longer
   * keeps. False if it is gone.
   */
  async sent(peer: string, tag: string, lasts: number, { held, heldFor, bare = false, resend }: { held?: HeldAt; heldFor?: string; bare?: boolean; resend?: Resend } = {}): Promise<boolean> {
    const list = this.data.chats[peer];
    if (!list?.some((m) => m[3] === tag && m[6] === WAITING)) return false;
    const changed = list.map((m) => (m[3] === tag ? pack({ ...unpack(m), mark: 0, lasts, held, heldFor, quiet: false, ...(bare ? { preview: undefined } : {}), ...(resend ? { resend } : {}) }) : m));
    await this.save({ chats: { ...this.data.chats, [peer]: changed } });
    return true;
  }

  /**
   * Ours that was kept as waiting before it went, so that it is not lost should Erevos stop on the
   * way (lib/waiting.ts goingNow), went: with how (`how`) and what it says now. A mark their phone gave it
   * meanwhile stays. False if it is gone.
   */
  async wentNow(peer: string, tag: string, how: Partial<Omit<Message, 'peer' | 'tag' | 'mark' | 'until'>>): Promise<boolean> {
    const list = this.data.chats[peer];
    if (!list?.some((m) => m[3] === tag && m[1] === 1)) return false;
    const changed = list.map((m) => {
      if (m[3] !== tag || m[1] !== 1) return m;
      const was = unpack(m);
      const mark = Math.max(0, was.mark ?? 0) as Mark;
      // Read already, its time runs: it keeps it.
      const { lasts, ...rest } = how;
      return pack({ ...was, quiet: false, ...rest, ...(lasts !== undefined && !was.until ? { lasts } : {}), mark });
    });
    await this.save({ chats: { ...this.data.chats, [peer]: changed } });
    return true;
  }

  /** Resolves once all that was asked to be kept so far is written, and throws when the last of it could not be. */
  written(): Promise<void> {
    return this.writes;
  }

  /**
   * Our safety message is held anew to go at `at` (lib/safety.ts), by `held` now, for the contact's
   * queue `heldFor`, in place of the one held as `was`. False if it is gone, is no longer one, or
   * was held anew meanwhile by another look: then the caller takes its own back.
   */
  rearmed(peer: string, tag: string, at: number, held: HeldAt, heldFor: string, was: string, resend?: Resend): Promise<boolean> {
    const kept = this.data.chats[peer]?.find((m) => m[3] === tag);
    if (!kept || !kept[9]?.z || kept[9]?.h !== was) return Promise.resolve(false);
    return this.change(peer, tag, { at, held, heldFor, ...(resend ? { resend } : {}) });
  }

  /** A waiting safety message (lib/safety.ts) that no relay holds yet is put off to `at`, as the owner looks. False if it is gone, or is not one that waits. */
  putOff(peer: string, tag: string, at: number): Promise<boolean> {
    const kept = this.data.chats[peer]?.find((m) => m[3] === tag);
    if (!kept || !kept[9]?.z || kept[6] !== WAITING || kept[1] !== 1) return Promise.resolve(false);
    return this.change(peer, tag, { at });
  }

  /** Ours with a LoraLater (lib/lora-later.ts), newest first. */
  loraLater(): (Message & { loraLater: LoraLater })[] {
    const out: (Message & { loraLater: LoraLater })[] = [];
    for (const [peer, list] of Object.entries(this.data.chats)) for (const m of list) if (m[1] === 1 && m[9]?.L) out.push({ peer, ...unpack(m) } as Message & { loraLater: LoraLater });
    return out.sort((a, b) => b.at - a.at);
  }

  /** Sets what of ours goes over LoRa too (lib/lora-later.ts), or none; with `route`, the way it went now. False if it is gone. */
  setLoraLater(peer: string, tag: string, later: LoraLater | undefined, route?: Route): Promise<boolean> {
    return this.change(peer, tag, { loraLater: later, ...(route ? { route } : {}) });
  }

  /** Ours that waits was written to a file carried by hand (lib/stick-chats.ts), to last `lasts` seconds once read: kept so, as it may be said to have come before a server ever takes it. False if it is gone. */
  lastsOnce(peer: string, tag: string, lasts: number): Promise<boolean> {
    return this.change(peer, tag, { lasts });
  }

  /** The tags of theirs in a chat that came in a file carried by hand, the newest `most`, oldest first. */
  cameByStick(peer: string, most: number): string[] {
    return (this.data.chats[peer] ?? []).filter((m) => m[1] !== 1 && m[9]?.v === 'stick').slice(-most).map((m) => m[3]);
  }

  /** Ours that another device sent for later, shown as the place's log says it, is all it is (lib/devices.ts, fillDue): its sound, its file, what it answers. False if it is gone. */
  filled(peer: string, tag: string, fields: Pick<Message, 'text' | 'voice' | 'file'> & Parts): Promise<boolean> {
    return this.change(peer, tag, fields);
  }

  /** Ours held for later is held anew (lib/waiting.ts, holdAgain): by `held` now, for the contact's queue `heldFor`. False if it is gone. */
  heldAgain(peer: string, tag: string, held: HeldAt, heldFor: string): Promise<boolean> {
    return this.change(peer, tag, { held, heldFor });
  }

  /**
   * Sets a reaction to a chat's message, by its tag: ours (`ours`) or theirs, an emoji, or none
   * (`''`). False if the message is gone.
   */
  react(peer: string, tag: string, ours: boolean, emoji: string): Promise<boolean> {
    return this.change(peer, tag, ours ? { myReaction: emoji } : { theirReaction: emoji });
  }

  /** Pins a chat's message to the top, by its tag, as of `at` (milliseconds), or takes it down (0). False if the message is gone. */
  pin(peer: string, tag: string, at: number): Promise<boolean> {
    return this.change(peer, tag, { pinned: at || undefined });
  }

  /**
   * Keeps a vote on a chat's poll, by its tag: ours (`ours`) or theirs, the options chosen; none
   * takes it back. False if the poll is gone, or the vote is not one on it.
   */
  vote(peer: string, tag: string, ours: boolean, chose: number[]): Promise<boolean> {
    const kept = this.data.chats[peer]?.find((m) => m[3] === tag);
    const m = kept ? unpack(kept) : null;
    const poll = m?.poll;
    const checked = poll && !m.closed ? checkedChoices(chose, poll.o.length, !!poll.m) : null;
    if (!checked) return Promise.resolve(false);
    return this.appointed(peer, m!, this.change(peer, tag, ours ? { myVote: checked } : { theirVote: checked }));
  }

  /**
   * Ends a chat's poll, by its tag, `at` (milliseconds): ours (`ours`) or theirs, as only its
   * sender ends it. It takes no more votes after. Once: false if the message is gone, is not a poll
   * of that side's, or ended already.
   */
  close(peer: string, tag: string, ours: boolean, at: number): Promise<boolean> {
    const kept = this.data.chats[peer]?.find((m) => m[3] === tag);
    const m = kept ? unpack(kept) : null;
    if (!m?.poll || m.mine !== ours || m.closed || !(at > 0)) return Promise.resolve(false);
    return this.appointed(peer, m, this.change(peer, tag, { closed: Math.round(at) }));
  }

  // Once an answer to an appointment, its end or a change of it is kept, tells the Agenda of this
  // place (lib/appointed.ts), with all of that appointment's messages.
  private async appointed<T>(peer: string, m: Pick<Message, 'poll'>, kept: Promise<T>): Promise<T> {
    const done = await kept;
    const w = m.poll?.w;
    if (w) {
      const chain = this.messages().filter((one) => one.peer === peer && one.poll?.w?.i === w.i);
      tellAppointed({ place: { holder: this.holder, space: this.space, key: this.key }, chat: peer, messages: appointedIn(chain) });
    }
    return done;
  }

  /**
   * Marks a chat's payment request, by its tag, paid `at` (milliseconds): theirs by us (`ours`), or
   * ours by them, as only the one asked marks it. Once: false if the message is gone, is not a
   * request of the other side's, or is marked already.
   */
  paid(peer: string, tag: string, ours: boolean, at: number): Promise<boolean> {
    const kept = this.data.chats[peer]?.find((m) => m[3] === tag);
    const m = kept ? unpack(kept) : null;
    if (!m?.pay || m.mine === ours || m.paid || !(at > 0)) return Promise.resolve(false);
    return this.change(peer, tag, { paid: Math.round(at) });
  }

  /**
   * Gives a chat's message, by its tag, new words, edited `at` (milliseconds): ours (`ours`) or
   * theirs, as only its sender edits it, and only words (lib/chat-parts.ts editableWords). Ours that
   * waits to go (lib/waiting.ts) goes with them as it is, not as edited. Its link's preview stays
   * while the link is still in them. False if the message is gone, is not one, or already says them.
   */
  edit(peer: string, tag: string, ours: boolean, text: string, at: number): Promise<boolean> {
    const kept = this.data.chats[peer]?.find((m) => m[3] === tag);
    const m = kept ? unpack(kept) : null;
    if (!m || m.mine !== ours || !text.trim() || m.text === text || !editableWords(m)) return Promise.resolve(false);
    const edited = ours && m.mark === WAITING ? m.edited : at;
    return this.change(peer, tag, { text, edited, preview: previewAfterEdit(m.preview, text) });
  }

  /** Marks a chat's message, by its tag, as one that went through Nostr. False if the message is gone. */
  throughNostr(peer: string, tag: string): Promise<boolean> {
    return this.change(peer, tag, { nostr: true });
  }

  /** Stars a chat's message, by its tag, or takes the star off. False if the message is gone. */
  star(peer: string, tag: string, on: boolean): Promise<boolean> {
    return this.change(peer, tag, { starred: on || undefined });
  }

  // Changes what is kept of one message of a chat, by its tag. False if the message is gone.
  private async change(peer: string, tag: string, fields: Partial<Fields>): Promise<boolean> {
    const list = this.data.chats[peer];
    if (!list?.some((m) => m[3] === tag)) return false;
    const changed = list.map((m) => (m[3] === tag ? pack({ ...unpack(m), ...fields }) : m));
    await this.save({ chats: { ...this.data.chats, [peer]: changed } });
    return true;
  }

  /** When our message `tag` to `peer` was written (ms), or null when it is not here or not ours: for the log for testing to say how long its word of having come took (lib/debug-log.ts measuredSince). */
  writtenAt(peer: string, tag: string): number | null {
    const kept = this.data.chats[peer]?.find((m) => m[3] === tag && m[1] === 1);
    return kept ? kept[0] : null;
  }

  /** Changes where a message's file is, once it is taken from the relay. False if the message is gone. */
  async setFile(peer: string, tag: string, file: FileRef): Promise<boolean> {
    const list = this.data.chats[peer];
    if (!list?.some((m) => m[3] === tag)) return false;
    const changed = list.map((m) => (m[3] === tag ? pack({ ...unpack(m), file }) : m));
    await this.save({ chats: { ...this.data.chats, [peer]: changed } });
    return true;
  }

  /** Lets go of the file of a photo to see once or a voice message to hear once, theirs, now that it was seen or heard: its chunks are deleted, the message stays. False if the message is gone. */
  async seeOnce(peer: string, tag: string, now: number): Promise<boolean> {
    const list = this.data.chats[peer];
    if (!list?.some((m) => m[3] === tag)) return false;
    const changed = list.map((m) => {
      if (m[3] !== tag) return m;
      const { file, ...rest } = unpack(m);
      return file?.once ? pack({ ...rest, seenOnce: now, ...(onceSound(file) ? { onceVoice: true as const } : {}) }) : m;
    });
    await this.save({ chats: { ...this.data.chats, [peer]: changed } });
    return true;
  }

  /**
   * Deletes one message of a chat, by its tag, as erased (for everyone, or here): one not kept yet
   * is not kept once it comes, for ERASED_EARLY_LASTS (#124).
   */
  erase(peer: string, tag: string, now = Date.now()): Promise<void> {
    if (isTag(tag) && !this.holds(peer, tag)) {
      const key = `${peer} ${tag}`;
      this.erasedEarly.delete(key);
      this.erasedEarly.set(key, now);
      for (const [k, at] of this.erasedEarly) if (this.erasedEarly.size > ERASED_EARLY_MOST || now - at >= ERASED_EARLY_LASTS) this.erasedEarly.delete(k);
      return Promise.resolve();
    }
    return this.remove(peer, tag);
  }

  // Whether a message (by chat and tag) was erased before it came (erase): then it is not kept, nor
  // a copy of it that comes again. In memory only: after a restart, a late copy shows again, as
  // before #124, until the device next catches up.
  private wasErased(peer: string, tag: string | undefined, now = Date.now()): boolean {
    const at = tag ? this.erasedEarly.get(`${peer} ${tag}`) : undefined;
    return at !== undefined && now - at < ERASED_EARLY_LASTS;
  }

  /** Deletes one message of a chat, by its tag. */
  remove(peer: string, tag: string): Promise<void> {
    const list = (this.data.chats[peer] ?? []).filter((m) => m[3] !== tag);
    const { [peer]: _gone, ...others } = this.data.chats;
    return this.save({ chats: list.length > 0 ? { ...others, [peer]: list } : others });
  }

  /**
   * Raises the mark of a chat's messages, ours (`mine`) or theirs, to `mark`: all of them, or
   * those with `tags`. A disappearing one marked read starts its time `now`. Returns the tags of
   * the messages whose mark went up. Ours with a tag not kept yet get it as they are (add).
   */
  async mark(peer: string, mine: boolean, mark: Mark, now: number, tags: string[] | null = null): Promise<string[]> {
    const raised: string[] = [];
    const asked = tags ? new Set(tags) : null;
    const list = (this.data.chats[peer] ?? []).map((kept): Kept => {
      const m = unpack(kept);
      // Theirs that came before its time (lib/later.ts, showsAt) is not read before it shows.
      if (m.mine !== mine || m.mark! >= mark || (asked && !asked.has(m.tag)) || (!mine && m.at > now)) return kept;
      raised.push(m.tag);
      return pack(letGoOnce(withMark(m, mark, now), now));
    });
    if (mine && tags) this.markEarly(peer, tags, mark, now);
    if (raised.length > 0) await this.save({ chats: { ...this.data.chats, [peer]: list } });
    return raised;
  }

  // Keeps the mark that came for those of `tags` no message of ours in `peer`'s chat has, for when
  // it is kept (add): the newest EARLY_MOST, for EARLY_LASTS.
  private markEarly(peer: string, tags: string[], mark: Mark, now: number): void {
    const ours = new Set((this.data.chats[peer] ?? []).filter((m) => m[1] === 1).map((m) => m[3]));
    for (const tag of tags) {
      if (!isTag(tag) || ours.has(tag)) continue;
      const key = `${peer} ${tag}`;
      const was = this.early.get(key);
      this.early.delete(key);
      this.early.set(key, was && was.mark >= mark ? was : { mark, at: now });
    }
    for (const [key, { at }] of this.early) if (this.early.size > EARLY_MOST || now - at >= EARLY_LASTS) this.early.delete(key);
  }

  /** Deletes the messages whose time to disappear is `now` or before. Says whether there were any. */
  async expire(now: number): Promise<boolean> {
    const chats: Record<string, Kept[]> = {};
    let gone = false;
    for (const [peer, list] of Object.entries(this.data.chats)) {
      const kept = list.filter((m) => !(m[4] && m[4] <= now));
      gone ||= kept.length < list.length;
      // A chat that lost none keeps its list, so it is not looked at when this is saved.
      if (kept.length > 0) chats[peer] = kept.length < list.length ? kept : list;
    }
    if (gone) await this.save({ chats });
    return gone;
  }

  /**
   * Takes one chat's messages out, to be put in another history (moving a chat into hidden
   * chats): the sounds and files they name stay on the phone, as they go with them.
   */
  async takeOut(peer: string): Promise<Message[]> {
    const taken = (this.data.chats[peer] ?? []).map((m) => ({ peer, ...unpack(m) }));
    const { [peer]: _gone, ...chats } = this.data.chats;
    await this.persist({ chats });
    return taken;
  }

  /** Puts in messages taken out of another history, after any already here for their chats. */
  putIn(messages: Message[]): Promise<void> {
    const chats = { ...this.data.chats };
    for (const { peer, ...message } of messages) if (!this.wasErased(peer, message.tag)) chats[peer] = [...(chats[peer] ?? []), pack(message)];
    for (const list of Object.values(chats)) list.sort((a, b) => a[0] - b[0]);
    return this.save({ chats });
  }

  /** Deletes one chat's messages from the phone. */
  clear(peer: string): Promise<void> {
    const { [peer]: _gone, ...chats } = this.data.chats;
    return this.save({ chats });
  }
}
