// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { readOffer, type FileOffer } from '../lib/attachments';
import { isGroupId } from '../lib/group-signal';
import { checkedGiven, checkedPlace, checkedSeat, checkedSynced, type GivenAccounts, type GroupSeat, type Place, type Synced } from '../lib/link-wire';
import type { GoneBye, GoneDevice } from '../lib/lost-device';
import { checkedErased, checkedMissed, checkedRemoved, checkedSiblings, type Missed, type Siblings } from '../lib/siblings';

import { isIdList } from './attachment-files';
import { readSpan, readSpans, type Span } from './spans';
import { isRelayKey, MAX_BACK, type Endpoint } from './e2e-data';
import { sealedFile, type Holder } from './sealed-file';
import type { StoreKey } from '../lib/store-key';

// What each space keeps of its links to the account's other devices (lib/devices.ts): on the phone
// that holds the account (the primary), each linked device; on a linked device, the primary. For
// each, the conversation of the link, where it reads, and what waits to go to it; on a linked device,
// the account's other linked devices it reaches directly too (lib/siblings.ts). Kept sealed with the
// space's key in FILE, one value for each space (sealed-file.ts), in blocks of BLOCK bytes. Each
// hidden place links on its own (docs/multi-device.md, phase 5), and keeps its links the same way,
// in a value of its own sealed with its key: every place of every space has one in the file,
// written or not, of the same size, so neither the file nor the space's value says which places
// link. The file is there whichever do: each space writes its own value again as it opens
// (keepDevicesFile), so neither its being there nor its time says that anything links. A backup leaves
// this file out, as it holds the links' conversations, and restoring one deletes it: what the phone
// needs to ask each device to link again, and never a key of a link's conversation, the backup
// carries with the chat (lock/e2e-data.ts Relinks), and the devices are linked again from that.

/** What of the history still goes to a device: from `since` (milliseconds, 0 for all of it) up to `upTo`, photos and files too or not, and how many of those messages went. `start`: where it began, once some went; `from`: where the last pack sent ended; `again`: brought again by the owner. */
export type Job = { since: number; files: boolean; upTo: number; done: number; start?: number; from?: number; again?: true };

/**
 * On the primary: what a device was last told of a group: a mark of what it said of it
 * (lib/link-wire.ts, mirrorMark), its last message told and when that came, and a mark of what was
 * done to its messages as told (marksDigest; empty when not known).
 */
export type Told = { meta: string; last: string; at: number; marks: string };

/**
 * How a packet in a device's outbox goes to the relay when it is not quiet word between the
 * devices (lib/relay.ts, Mark): as a message someone reads, counted in a web app's notice, as a
 * call that rings, or, kept by an Erevos from before calls rang so, with no mark.
 */
export type OutMark = 'message' | 'ring' | 'none';

export type Peer = {
  /** The identity of its link key, hex. */
  id: string;
  /** What it is called. */
  name: string;
  /** The link's conversation, base64. */
  conversation: string;
  /** Where it reads. */
  at: Place;
  /** When it was linked, and when last heard from, milliseconds. */
  since: number;
  heard: number;
  /** On the primary: whether the device said the codes match. Nothing but the first message goes to it before. */
  linked: boolean;
  /** Packets for it, base64, oldest first, that the relay has not taken yet. */
  outbox: string[];
  /** On the primary: those of its outbox that are not quiet, by packet, and how each goes. Missing: all quiet. */
  marks?: Record<string, OutMark>;
  /** Where this side's queue was last said to it, as JSON, so a new one is said at once. */
  told: string;
  /** On the primary: what of the history still goes to it, whether photos and files were chosen to go, and since when the outbox had no room for it (0 if it had). */
  history: Job | null;
  files: boolean;
  behind: number;
  /** On the primary, while it is being linked: whether the space's Matrix, XMPP and Nostr accounts go to it once the codes match (lib/linked-accounts.ts). */
  accounts?: true;
  /** On the primary: what it was last told of each group, by id. */
  groups: Record<string, Told>;
  /** The linked device's own endpoint (docs/multi-device.md), as said in this link: its identity,
   *  hex, and bundle, base64url, and what the key each contact seals for it with is drawn from
   *  (lib/sealed-packet.ts entryKey), which a device that takes
   *  nothing from contacts does not say. On the primary, the device's; on a linked device, its own
   *  as it said it to the phone. Missing for a device from before it, which the list does not name. */
  endpoint?: Endpoint;
  /** On the primary: the digest of what it was last told of the devices of each contact's account (lib/link-wire.ts `way`; lib/devices.ts wayDigest), by identity. */
  ways?: Record<string, string>;
  /** On the primary: the `n` of the device list it was last told, and where the other devices it names read, as told with it (JSON). */
  listed?: number;
  routed?: string;
  /** On the primary: until when the pass it was last given with the list is good (ms, lib/device-list.ts Pass), with the account's word that its bundle is its own (`ab`, S5). */
  passed?: number;
  /** On the primary: where that pass says the account reads (JSON), so a new one goes once that moves. */
  passTo?: string;
  /** On the primary: the device said it can hold the groups (`can`, docs/sync.md S6): a version from before cannot. */
  canHold?: true;
  /** The key this side gave it for the packets it sends here, and the one it gave this side (lib/sealed-packet.ts), base64url. Missing while not said: a version from before says none, and is sealed nothing. */
  key?: string;
  sealTo?: string;
  /** Chat with myself (lock/myself-data.ts): whether it said it takes the notes (a version from before says nothing of them), whether this side said so to it, and the stamp they were told to it up to. */
  notesHeard?: true;
  notesSaid?: true;
  notesTold?: number;
  /** The key to ask a device to link again with (lib/link-again.ts), base64url, which the device
   *  makes and gives the phone in their link: on the primary the device's, which a backup carries
   *  (lock/e2e-data.ts Relink); on a linked device its own. Missing while not given: a version from
   *  before gives none. */
  relink?: string;
  /** On the primary, while it is behind: what of the chats was erased that it was not told of (lib/siblings.ts Missed), told once its outbox drains. */
  missed?: Missed;
  /** On the primary: the device says it is there now and then (`beat`): one not heard for AWAY is caught up on once back, not sent each step meanwhile. */
  beats?: true;
  /** On the primary (My devices, 12-13): the last ask whether it has all (`here` with `p`), the
   *  last one it answered (`had`) and when, and whether anything was sealed for it after the ask
   *  (`after`). On a linked device, `hadAt`: when the phone last asked, so all it sent before came. */
  probe?: number;
  had?: number;
  hadAt?: number;
  after?: true;
  /** On the primary: behind because its outbox was full, not only away; cleared as it is caught up on. */
  full?: true;
};

/**
 * On the primary: a photo or file that came, passed on to devices, or a copy of one put on the relay
 * for them, left there until each device it went to took it (`devices`, by id) and, if it is still
 * to, this phone (`phone`): where it is (as FileRef's `from`), and when it was left.
 */
export type Left = { relay: string; ids: string; at: number; phone: boolean; devices: string[] };

/**
 * On a linked device: the accounts it brought of those the phone gave (lib/linked-accounts.ts),
 * which it lets go of once unlinked: a Matrix device, an XMPP account and a Nostr key, as
 * `@user:server` and its device, a bare JID, and the key's public half, hex.
 */
export type Brought = { matrix?: { userId: string; deviceId: string }; xmpp?: string; nostr?: string };

/** A device being linked: the key its code shows (its secret, base64), the code's secret, its name, and when it was made. */
export type Offer = { account: string; secret: string; name: string; made: number };

/** A device being linked, once a phone answered: the phone, the account's identity, and the code to compare. */
export type Answer = { peer: Peer; account: string; code: string };

/**
 * On a phone a backup was put back on: a device of the phone it was made on, asked to link again
 * (lib/devices.ts askAgain): its endpoint's identity (as lock/e2e-data.ts Relink names it), the
 * conversation this phone started with it as the account, what waits to go in it and where the
 * device reads, the keys of the packets each sends the other, when it was asked, and once it said
 * yes, the id of the new link made with it (`link`).
 */
export type Asked = { id: string; conversation: string; outbox: string[]; told: string; behind: number; key?: string; sealTo?: string; at: Place; made: number; link?: string };

/**
 * On a linked device: its phone, put back from a backup, asking it to link again (lib/devices.ts
 * linkAgain): the conversation that phone started with this device's endpoint as the account, what
 * waits to go in it and where the phone reads, the keys of the packets each sends the other, the
 * phone's name and when it asked; once the owner said yes here, the key made for the new link
 * (`offer`), and, each until the other comes, the phone's first word on it (`answer`) and the code
 * the phone said for it (`match`).
 */
export type Asking = { conversation: string; outbox: string[]; told: string; behind: number; key?: string; sealTo?: string; at: Place; name: string; made: number; offer?: Offer; answer?: Answer; match?: string };

/** The most first packets of asks kept as taken on a linked device, so the relay cannot replay one. */
export const MAX_ASKS_SEEN = 16;

export type DevicesData = {
  /** On the primary: its linked devices, and those still being linked. */
  devices: Peer[];
  /** On a linked device: the phone that holds the account. */
  primary: Peer | null;
  /** On a linked device: the account's identity, hex. */
  account: string;
  /** The account's contact link: on the primary as last said, on a linked device as last heard. */
  link: string;
  offer: Offer | null;
  answer: Answer | null;
  /** What of each contact was last said between the devices, by identity, so only what changed goes. */
  synced: Record<string, Synced>;
  /** On a linked device: packs of the history the primary put on the relay, still to take. */
  packs: FileOffer[];
  /** On the primary: photos and files left on the relay for devices still to take them. */
  left: Left[];
  /** On a linked device: the members of each of the account's groups, by the group's id, as the phone said them. */
  members: Record<string, GroupSeat[]>;
  /** In a space whose chats are a linked device's copy, from its backup (lib/devices.ts, copied): whether that was said. */
  copySaid: boolean;
  /** On a linked device: the account's other linked devices, reached directly (lib/siblings.ts). */
  siblings?: Siblings;
  /** On a linked device: when each contact was removed, by identity, and the tags erased in each chat, by its peer, so a late word of them does not bring them back. */
  removed?: Record<string, number>;
  erased?: Record<string, string[]>;
  /** On the primary, after its own queue moved for a contact deleted or blocked (lib/devices.ts
   *  movedFor): since when a new device list is due, signed at most once an hour (`resignedAt`, when
   *  the last was), and until when a device's new place is one it was asked to move to (`moving`). */
  resign?: number;
  resignedAt?: number;
  moving?: number;
  /** On a linked device: what of the accounts the phone gave it is still to bring, and what it brought (lib/linked-accounts.ts). */
  given?: GivenAccounts;
  brought?: Brought;
  /** On a linked device (#135): the messages of the history taken in so far (`n`), and whether the
   *  phone said its last pack (`last`), for the screen that shows them coming. `lost`: the times
   *  whose messages did not come, as a pack was gone, damaged or never said, until they are brought
   *  again. `whole` and `to`: what is brought this time, and up to where its packs were said;
   *  `spans`: what each pack still to take covers, by its offer's ids. Missing before any. */
  came?: Came;
  /** On the primary (#137): the devices unlinked lately, by id, name and when, newest last, only to
   *  show in Linked devices that they were (lib/lost-device.ts, MAX_GONE). Missing before any. */
  gone?: GoneDevice[];
  /** On the primary: the linked device the groups are held on (docs/sync.md, S6), by its id; none
   *  while they are on this phone. And where they are to go next once that device gave them back
   *  (`moveTo`: a device's id, '' for this phone). */
  holder?: string;
  moveTo?: string;
  /** On a linked device: the groups are held here, their MLS state with them (S6). */
  holds?: true;
  /** Where the groups' state handed on from here waits on the relay (lib/groups.ts handed), and when
   *  the other device was last told of it: told again till it says it took it. */
  handing?: { offer: FileOffer; at: number };
  /** The state last taken here, by its file's first piece (lib/link-wire.ts heldMark): told again,
   *  it is said taken again. */
  tookHold?: string;
  /** On a phone a backup was put back on: the devices of the phone it was made on, asked to link again. */
  asked?: Asked[];
  /** On a linked device: its phone asking it to link again, and the first packets of asks taken (their ids, hex). */
  asking?: Asking;
  asksSeen?: string[];
  /** Whether it was said once, on the space's first screen: on a phone, that devices of the backup
   *  put back can be asked to link again; on a linked device, that its phone asks it to, by when it asked. */
  backSaid?: true;
  askSaid?: number;
  /** Set in every file saved since packets said what they carry: in one from before (0.1.16), what
   *  waited for a device was kept with no marks, and goes with none (lib/relay.ts, Mark). */
  marked?: true;
};

/** What came of the history to a linked device (DevicesData.came). */
export type Came = { n: number; last: boolean; lost?: Span[]; whole?: Span; to?: number; spans?: Record<string, Span> };

function checkedCame(value: unknown): Came | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<keyof Came, unknown>;
  if (!Number.isSafeInteger(v.n) || (v.n as number) < 0) return null;
  const lost = readSpans(v.lost);
  const whole = readSpan(v.whole);
  const spans = Object.entries(v.spans && typeof v.spans === 'object' ? v.spans : {}).flatMap(([ids, one]): [string, Span][] => {
    const span = readSpan(one);
    return span ? [[ids, span]] : [];
  });
  return {
    n: v.n as number,
    last: v.last === true,
    ...(lost.length > 0 ? { lost } : {}),
    ...(whole ? { whole } : {}),
    ...(whole && Number.isSafeInteger(v.to) ? { to: v.to as number } : {}),
    ...(spans.length > 0 ? { spans: Object.fromEntries(spans) } : {}),
  };
}

export const EMPTY_DEVICES: DevicesData = { devices: [], primary: null, account: '', link: '', offer: null, answer: null, synced: {}, packs: [], left: [], members: {}, copySaid: false, marked: true };

export const FILE = 'erevos-devices';
const BLOCK = 16 * 1024;
/** The most packets that wait for one device: once there are as many, nothing more is sealed for it until they went. */
export const MAX_OUTBOX = 300;
/** The most photos and files kept track of as left on the relay for devices: the oldest are let go, to expire there. */
export const MAX_LEFT = 1000;

const isText = (v: unknown): v is string => typeof v === 'string';
const isBase64 = (v: unknown): v is string => isText(v) && /^[A-Za-z0-9+/]*={0,2}$/.test(v);
const isHex = (v: unknown, length: number): v is string => isText(v) && v.length === length && /^[0-9a-f]+$/.test(v);
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function checkedJob(value: unknown): Job | null {
  const v = value as Partial<Record<keyof Job, unknown>> | null;
  if (!v || typeof v !== 'object' || !isTime(v.since) || !isTime(v.upTo) || !isTime(v.done)) return null;
  return { since: v.since, files: v.files === true, upTo: v.upTo, done: v.done, ...(isTime(v.start) ? { start: v.start } : {}), ...(isTime(v.from) ? { from: v.from } : {}), ...(v.again === true ? { again: true as const } : {}) };
}

function checkedLeft(value: unknown): Left | null {
  const v = (value ?? {}) as Partial<Record<keyof Left, unknown>>;
  if (!isText(v.relay) || !isText(v.ids) || !isIdList(v.ids) || !isTime(v.at)) return null;
  const devices = Array.isArray(v.devices) ? v.devices.filter((id): id is string => isHex(id, 64)) : [];
  return { relay: v.relay, ids: v.ids, at: v.at, phone: v.phone === true, devices };
}

function checkedTold(value: unknown): Record<string, Told> {
  const told: Record<string, Told> = {};
  if (!value || typeof value !== 'object') return told;
  for (const [id, t] of Object.entries(value)) {
    const v = (t ?? {}) as Partial<Record<keyof Told, unknown>>;
    if (isGroupId(id) && isText(v.meta) && isText(v.last)) told[id] = { meta: v.meta, last: v.last, at: isTime(v.at) ? v.at : 0, marks: isText(v.marks) ? v.marks : '' };
  }
  return told;
}

function checkedEndpoint(value: unknown): Endpoint | null {
  const v = (value ?? {}) as Partial<Record<keyof Endpoint, unknown>>;
  if (!isHex(v.id, 64) || !isText(v.bundle) || v.bundle.length > 4096 || !/^[A-Za-z0-9_-]+$/.test(v.bundle)) return null;
  return { id: v.id, bundle: v.bundle, ...(isRelayKey(v.ek) ? { ek: v.ek } : {}), ...(isText(v.qk) && v.qk.length === 2603 && /^[A-Za-z0-9_-]+$/.test(v.qk) ? { qk: v.qk } : {}) };
}

// The marks of the packets still in `outbox`; null when none is not quiet.
function checkedMarks(value: unknown, outbox: string[]): Record<string, OutMark> | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const marks: Record<string, OutMark> = {};
  for (const packet of outbox) {
    const mark = Object.prototype.hasOwnProperty.call(v, packet) ? v[packet] : undefined;
    if (mark === 'message' || mark === 'ring' || mark === 'none') marks[packet] = mark;
  }
  return Object.keys(marks).length > 0 ? marks : null;
}

// `unmarked`: for a device in a file from before marks, whose outbox then goes with none, as a
// message from an older Erevos does: the relay pushes it, but counts nothing.
function checkedPeer(value: unknown, unmarked = false): Peer | null {
  const v = (value ?? {}) as Partial<Record<keyof Peer, unknown>>;
  const at = checkedPlace(v.at);
  if (!isHex(v.id, 64) || !isBase64(v.conversation) || !v.conversation || !at) return null;
  const endpoint = checkedEndpoint(v.endpoint);
  const outbox = Array.isArray(v.outbox) ? v.outbox.filter(isBase64) : [];
  const marks = unmarked && outbox.length > 0 ? Object.fromEntries(outbox.map((p): [string, OutMark] => [p, 'none'])) : checkedMarks(v.marks, outbox);
  return {
    id: v.id,
    name: isText(v.name) ? v.name : '',
    conversation: v.conversation,
    at,
    since: isTime(v.since) ? v.since : 0,
    heard: isTime(v.heard) ? v.heard : 0,
    linked: v.linked === true,
    outbox,
    ...(marks ? { marks } : {}),
    told: isText(v.told) ? v.told : '',
    history: checkedJob(v.history),
    files: v.files === true,
    behind: isTime(v.behind) ? v.behind : 0,
    groups: checkedTold(v.groups),
    ...(endpoint ? { endpoint } : {}),
    ...(isTime(v.listed) && v.listed > 0 ? { listed: v.listed } : {}),
    ...(isText(v.routed) ? { routed: v.routed } : {}),
    ...(isTime(v.passed) && v.passed > 0 ? { passed: v.passed } : {}),
    ...(typeof v.passTo === 'string' && v.passTo.length <= 1024 ? { passTo: v.passTo } : {}),
    ...(v.canHold === true ? { canHold: true as const } : {}),
    ...(isRelayKey(v.key) ? { key: v.key } : {}),
    ...(isRelayKey(v.sealTo) ? { sealTo: v.sealTo } : {}),
    ...(checkedWays(v.ways) ? { ways: checkedWays(v.ways)! } : {}),
    ...(v.accounts === true ? { accounts: true as const } : {}),
    ...(v.notesHeard === true ? { notesHeard: true as const } : {}),
    ...(v.notesSaid === true ? { notesSaid: true as const } : {}),
    ...(isTime(v.notesTold) && v.notesTold > 0 ? { notesTold: v.notesTold } : {}),
    ...(isRelayKey(v.relink) ? { relink: v.relink } : {}),
    ...(checkedMissed(v.missed) ? { missed: checkedMissed(v.missed)! } : {}),
    ...(v.beats === true ? { beats: true as const } : {}),
    ...(isTime(v.probe) && v.probe > 0 ? { probe: v.probe } : {}),
    ...(isTime(v.had) && v.had > 0 ? { had: v.had } : {}),
    ...(isTime(v.hadAt) && v.hadAt > 0 ? { hadAt: v.hadAt } : {}),
    ...(v.after === true ? { after: true as const } : {}),
    ...(v.full === true ? { full: true as const } : {}),
  };
}

function checkedOffer(value: unknown): Offer | null {
  const o = value as Partial<Record<keyof Offer, unknown>> | null;
  return o && typeof o === 'object' && isBase64(o.account) && o.account && isHex(o.secret, 32) ? { account: o.account, secret: o.secret, name: isText(o.name) ? o.name : '', made: isTime(o.made) ? o.made : 0 } : null;
}

function checkedAnswer(value: unknown): Answer | null {
  const a = value as Partial<Record<keyof Answer, unknown>> | null;
  const peer = a && typeof a === 'object' ? checkedPeer(a.peer) : null;
  return a && peer && isHex(a.account, 64) && isText(a.code) ? { peer, account: a.account, code: a.code } : null;
}

// What both sides of an ask to link again keep of its conversation.
function checkedAskWay(v: Record<string, unknown>): Omit<Asked, 'id' | 'made'> | null {
  const at = checkedPlace(v.at);
  if (!isBase64(v.conversation) || !v.conversation || !at) return null;
  return {
    conversation: v.conversation,
    outbox: Array.isArray(v.outbox) ? v.outbox.filter(isBase64) : [],
    told: isText(v.told) ? v.told : '',
    behind: isTime(v.behind) ? v.behind : 0,
    ...(isRelayKey(v.key) ? { key: v.key } : {}),
    ...(isRelayKey(v.sealTo) ? { sealTo: v.sealTo } : {}),
    at,
  };
}

function checkedAsked(value: unknown): Asked | null {
  const v = (value ?? {}) as Record<string, unknown>;
  const way = checkedAskWay(v);
  if (!way || !isHex(v.id, 64) || !isTime(v.made)) return null;
  return { id: v.id, ...way, made: v.made, ...(isHex(v.link, 64) ? { link: v.link } : {}) };
}

function checkedAsking(value: unknown): Asking | null {
  const v = (value ?? {}) as Record<string, unknown>;
  const way = checkedAskWay(v);
  if (!way || !isTime(v.made)) return null;
  const offer = checkedOffer(v.offer);
  const answer = checkedAnswer(v.answer);
  return {
    ...way,
    name: isText(v.name) ? v.name : '',
    made: v.made,
    ...(offer ? { offer } : {}),
    ...(answer ? { answer } : {}),
    ...(isText(v.match) && /^[0-9 ]{1,40}$/.test(v.match) ? { match: v.match } : {}),
  };
}

function checkedBrought(value: unknown): Brought | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<Record<keyof Brought, unknown>>;
  const m = (v.matrix ?? null) as { userId?: unknown; deviceId?: unknown } | null;
  const matrix = m && typeof m === 'object' && isText(m.userId) && m.userId.length <= 255 && isText(m.deviceId) && m.deviceId.length <= 255 ? { userId: m.userId, deviceId: m.deviceId } : null;
  const brought: Brought = {
    ...(matrix ? { matrix } : {}),
    ...(isText(v.xmpp) && v.xmpp.length <= 1024 ? { xmpp: v.xmpp } : {}),
    ...(isHex(v.nostr, 64) ? { nostr: v.nostr } : {}),
  };
  return Object.keys(brought).length > 0 ? brought : null;
}

function checkedWays(value: unknown): Record<string, string> | null {
  if (!value || typeof value !== 'object') return null;
  const ways: Record<string, string> = {};
  // One kept whole, by the version before, is no digest: that way is told once more.
  for (const [id, said] of Object.entries(value)) if (isHex(id, 64) && isHex(said, 16)) ways[id] = said;
  return Object.keys(ways).length > 0 ? ways : null;
}

function checkedHanding(value: unknown): DevicesData['handing'] | null {
  const v = (value ?? {}) as { offer?: unknown; at?: unknown };
  const offer = readOffer(v.offer);
  return offer && isTime(v.at) ? { offer, at: v.at } : null;
}

function checked(value: unknown): DevicesData {
  const v = (value ?? {}) as Partial<Record<keyof DevicesData, unknown>>;
  const offer = checkedOffer(v.offer);
  const answer = checkedAnswer(v.answer);
  const asking = checkedAsking(v.asking);
  const asked = Array.isArray(v.asked) ? v.asked.map(checkedAsked).filter((a): a is Asked => a !== null).slice(-MAX_BACK) : [];
  const asksSeen = Array.isArray(v.asksSeen) ? v.asksSeen.filter((id): id is string => isHex(id, 32)).slice(-MAX_ASKS_SEEN) : [];
  const synced: Record<string, Synced> = {};
  if (v.synced && typeof v.synced === 'object') {
    for (const [id, s] of Object.entries(v.synced)) {
      const one = checkedSynced(s);
      if (one && one.identity === id) synced[id] = one;
    }
  }
  const siblings = checkedSiblings(v.siblings);
  const given = checkedGiven(v.given, true);
  const brought = checkedBrought(v.brought);
  const removed = checkedRemoved(v.removed);
  const erased = checkedErased(v.erased);
  const members: Record<string, GroupSeat[]> = {};
  if (v.members && typeof v.members === 'object') {
    for (const [id, seats] of Object.entries(v.members)) {
      if (isGroupId(id) && Array.isArray(seats)) members[id] = seats.map(checkedSeat).filter((s): s is GroupSeat => s !== null);
    }
  }
  return {
    devices: Array.isArray(v.devices) ? v.devices.map((d) => checkedPeer(d, v.marked !== true)).filter((p): p is Peer => p !== null) : [],
    primary: checkedPeer(v.primary),
    account: isHex(v.account, 64) ? v.account : '',
    link: isText(v.link) ? v.link : '',
    offer,
    answer,
    synced,
    packs: Array.isArray(v.packs) ? v.packs.map((o) => readOffer(o)).filter((o): o is FileOffer => o !== null) : [],
    left: Array.isArray(v.left) ? v.left.map(checkedLeft).filter((l): l is Left => l !== null).slice(-MAX_LEFT) : [],
    members,
    copySaid: v.copySaid === true,
    ...(siblings ? { siblings } : {}),
    ...(Object.keys(removed).length > 0 ? { removed } : {}),
    ...(Object.keys(erased).length > 0 ? { erased } : {}),
    ...(isTime(v.resign) && v.resign > 0 ? { resign: v.resign } : {}),
    ...(isTime(v.resignedAt) && v.resignedAt > 0 ? { resignedAt: v.resignedAt } : {}),
    ...(isTime(v.moving) && v.moving > 0 ? { moving: v.moving } : {}),
    ...(Object.keys(given).length > 0 ? { given } : {}),
    ...(brought ? { brought } : {}),
    ...(checkedCame(v.came) ? { came: checkedCame(v.came)! } : {}),
    ...(checkedGone(v.gone).length > 0 ? { gone: checkedGone(v.gone) } : {}),
    ...(isText(v.holder) && /^[0-9a-f]{1,64}$/.test(v.holder) ? { holder: v.holder } : {}),
    ...(isText(v.moveTo) && /^[0-9a-f]{0,64}$/.test(v.moveTo) ? { moveTo: v.moveTo } : {}),
    ...(v.holds === true ? { holds: true as const } : {}),
    ...(checkedHanding(v.handing) ? { handing: checkedHanding(v.handing)! } : {}),
    ...(isText(v.tookHold) && /^[0-9a-f]{48}$/.test(v.tookHold) ? { tookHold: v.tookHold } : {}),
    ...(asked.length > 0 ? { asked } : {}),
    ...(asking ? { asking } : {}),
    ...(asksSeen.length > 0 ? { asksSeen } : {}),
    ...(v.backSaid === true ? { backSaid: true as const } : {}),
    ...(isTime(v.askSaid) && v.askSaid > 0 ? { askSaid: v.askSaid } : {}),
    marked: true,
  };
}

const store = sealedFile({ name: FILE, empty: EMPTY_DEVICES, checked, block: BLOCK });

/** A space's links, or a hidden place's (`holder`). */
export const loadDevicesData = (space: number, key: StoreKey, holder: Holder = 'space') => store.load(holder, space, key);
export const saveDevicesData = (space: number, key: StoreKey, data: DevicesData, holder: Holder = 'space') => store.save(holder, space, key, data);

/** Writes a space's links again, as `data` has them as it opens, so FILE is there and its time says only that a space was open. */
export async function keepDevicesFile(space: number, key: StoreKey, data: DevicesData): Promise<void> {
  await store.save('space', space, key, data);
}

// The devices unlinked lately, as kept (`gone`): each with an id, a name and a time, five at most.
export function checkedGone(value: unknown): GoneDevice[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((d): d is { id: string; name: string; at: number; bye?: unknown } => !!d && typeof d === 'object' && isText(d.id) && /^[0-9a-f]{1,64}$/.test(d.id) && isText(d.name) && d.name.length <= 200 && isTime(d.at) && d.at > 0)
    .slice(-5)
    .map((d) => {
      const bye = checkedBye(d.bye);
      return { id: d.id, name: d.name, at: d.at, ...(bye ? { bye } : {}) };
    });
}

// What still tells a device it was unlinked (lib/lost-device.ts GoneBye): a few sealed packets and its place.
function checkedBye(value: unknown): GoneBye | null {
  const v = value as { packets?: unknown; at?: unknown } | null;
  if (!v || typeof v !== 'object' || !Array.isArray(v.packets)) return null;
  const packets = v.packets.filter((p): p is string => isText(p) && p.length > 0 && p.length <= 16384).slice(0, 4);
  const at = checkedPlace(v.at);
  return packets.length > 0 && at ? { packets, at } : null;
}
