// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { checkedAir, checkedCard, checkedChoices, checkedPlace, checkedPoll, checkedPreview, isStickerName, type Air, type Place, type Poll, type Preview } from '../lib/chat-parts';
import { isGroupId, isPiece } from '../lib/group-signal';
import type { Mark } from '../lib/relay';
import { isFileRef, isIdList, type FileRef } from './attachment-files';
import { checkedChatNotify, type ChatNotify } from './chat-notify';
import { checkedChatPin, type ChatPin } from './chat-pin';
import { cleanName, isRelay, isRelayKey } from './e2e-data';
import { isReactionEmoji, isTag } from './history';
import { sealedFile, type Holder } from './sealed-file';
import { checkedPersonColours, type PersonColours } from '../lib/person-colour';
import { checkedLook, type Look } from '../theme/look';
import type { StoreKey } from '../lib/store-key';

// What each space keeps for its group chats (lib/groups.ts): its MLS state (the Rust core's, with
// its signing key and every group it is in), the secret that opens group messages sealed to this
// phone, and each group with its messages. Kept sealed in FILE, one value for each space
// (sealed-file.ts), in blocks of BLOCK bytes. Hidden chats have no groups yet. A photo, file or
// voice message keeps where its chunks are (lock/attachment-files.ts), as a chat's do.

/** Where a member's group messages go, and the key they are sealed to: what it says about itself. */
export type About = {
  /** Its identity key in its chats, hex: who it is. */
  id: string;
  /** The relay sender id that reaches its queue, hex. */
  sender: string;
  /** The relay its queue is on, and that relay's key for sealed sends. */
  relay: string;
  relayKey: string;
  /** The public key group messages to it are sealed to, base64url. */
  seal: string;
  /** The name it goes by in its groups (lock/e2e-data.ts E2EData.myName), cleaned as names are
   *  kept. Missing while it has none, and from an Erevos before, which leaves it out. */
  name?: string;
};

/** A message in a group: `from` is the sender's identity, empty for this phone's own. A `note`
 *  says what happened in the group, such as who joined. */
export type GroupMessage = { at: number; from: string; text: string; tag: string; note?: boolean } & GroupMedia & GroupParts & GroupMarks;

/** What a message is or carries beyond its words or its file, as its sender sent it (lib/group-parts.ts):
 *  the tag of the message it answers, a sticker, a place, a poll, a contact card (a vCard,
 *  lib/card-share.ts), a link's preview, or that it was forwarded, and the members its words name
 *  with @ (`named`, lib/mentions.ts). A sticker's, a place's, a poll's or a card's words are its
 *  text, for an Erevos from before. */
export type GroupParts = { re?: string; sticker?: string; place?: Place; poll?: Poll; card?: string; air?: Air; preview?: Preview; forwarded?: true; named?: string[] };

/** What was done to a message since: each member's reaction and vote, by identity ('' for this
 *  phone's), when it was pinned for everyone, when its sender last edited its words or ended its
 *  poll (`closed`), and, on this
 *  phone only, its star. Of our own photo, file or voice message, `put` is its chunks' ids on our
 *  relay, to take them off when it is deleted for everyone. On a linked device (lib/devices.ts),
 *  `unsent` marks one of ours that the phone could not send. Of our own, each member's phone says
 *  when it came (`got`) and when it was read (`read`), by identity, as this phone heard it (lib/group-parts.ts
 *  withSeen): a member is in one of them at most. */
export type GroupMarks = {
  reactions?: Record<string, string>;
  /** When each reaction came, as this phone heard it (#145 Ν): only those since this was kept. */
  reactedAt?: Record<string, number>;
  votes?: Record<string, number[]>;
  pinned?: number;
  edited?: number;
  closed?: number;
  starred?: true;
  put?: string;
  unsent?: true;
  /** On this phone only, of our own: since when it is being sent (ms). It is kept before it goes,
   *  so the chat shows it at once and it is not lost should Erevos stop meanwhile, and the mark goes
   *  once it went (lib/groups.ts sendNow; 12-21 AI-assisted security review). */
  sending?: number;
  got?: Record<string, number>;
  read?: Record<string, number>;
  /** On this phone only: a photo to see once whose file it let go of (lib/see-once.ts), ours as it went, theirs once seen. */
  seenOnce?: number;
  /** With seenOnce: it was a voice message to hear once. */
  onceVoice?: true;
};

/** A photo or file in a group's message: where it is, or where to take it from. With `ms`, it is
 *  a voice message's sound, and lasts that long, milliseconds. */
export type GroupMedia = { file?: FileRef; ms?: number };

export type Group = {
  /** The group's id, hex. */
  id: string;
  name: string;
  /** This phone made the group, and so adds and takes out members. */
  admin: boolean;
  /** In the group, asked to leave and waiting for the admin, or out of it (read only). */
  status: 'in' | 'leaving' | 'out';
  /** Contacts the admin asked for a key package, by identity, not answered yet. */
  asked: string[];
  /** Group messages from an epoch not reached yet, base64: tried again after the next commit. */
  later: string[];
  /** Group messages the relay did not take yet, sealed for their member, base64, with what each
   *  says it carries (lib/relay.ts, Mark): none for what rings, and for what was kept before marks. */
  outbox: { to: About; packet: string; mark?: Mark }[];
  /** Oldest first. */
  messages: GroupMessage[];
  /** Until when this phone read the group, milliseconds. */
  readAt: number;
  /** When this phone's keys in the group were last new (lib/groups.ts RENEW_EVERY), ms. Missing in
   *  what was kept before it, and so due. */
  keysAt?: number;
  /** When this phone last asked the keeper for new keys, ms, while it waits for the welcome. */
  renewing?: number;
  /** Until when this phone told the members whose messages it read that it read them, ms. Missing
   *  in what was kept before it: then as `readAt`. */
  seenAt?: number;
  /** How many group messages this phone sent to some members only since it last sent one to all
   *  (lib/groups.ts): the others skip as many of its keys. Missing when none. */
  apart?: number;
  /** Members this phone asked for their contact link (lib/groups.ts `askContact`), by identity, and
   *  when: their answer is taken while the ask is fresh. Missing when none. */
  wants?: { id: string; at: number }[];
  /** Members who asked this phone for its contact link, by identity, when, and the keys they gave,
   *  base64url: the card to Send or not. An empty key is one turned down, kept so that member asks
   *  no more for a while. Missing when none. */
  asks?: { id: string; at: number; key: string }[];
  /** Members not to suggest as contacts here (Not needed, or a chat with them moved into hidden
   *  chats): their row asks for no contact link. By identity. Missing when none. */
  quiet?: string[];
  /** The PIN the group opens with here, when locked with one of its own (lock/chat-pin.ts), as kept.
   *  Missing when it has none. Only this phone knows it. */
  pin?: ChatPin;
  /** The group's own notifications here (lock/chat-notify.ts): muted, its own sounds. Missing while
   *  it has none. Kept on this phone only, as its PIN. */
  notify?: ChatNotify;
  /** The group's own look here (theme/look.ts, theme/chat-theme.tsx), on this phone only too.
   *  Missing while it takes the space's. */
  look?: Look;
  /** The colours chosen here for members' bubbles (lib/person-colour.ts), by identity, on this phone
   *  only too. Missing while none was chosen. */
  colours?: PersonColours;
  /** What the group is about, as its admin last said it (lib/groups.ts `describe`), and when, by
   *  the admin's clock: an empty text is one taken off. Missing while none was said. */
  desc?: { text: string; at: number };
  /** Who sends photos and videos, as its admin last said it (lib/groups.ts `allowPhotos`), and
   *  when, by the admin's clock. Missing while none was said: everyone. */
  rules?: GroupRules;
  /** Post-quantum (#228, crates/erevos-group): made so, or moved from a classic group. Missing
   *  while classic. */
  pq?: true;
  /** On the admin's phone: when it last asked the members for post-quantum key packages, to move
   *  the classic group with (lib/groups.ts `askPq`). */
  pqAsked?: number;
  /** On the admin's phone: the key packages of the other kind members gave to move the group with,
   *  base64, by identity, till every member gave one: post-quantum ones in a classic group, classic
   *  ones in a post-quantum group that is to grow. Missing when none. */
  pqKeys?: Record<string, string>;
  /** Those of them who can be in a post-quantum group of more than 15 (lib/group-signal.ts `big`).
   *  Missing when none. */
  pqBig?: string[];
  /** On a member's phone: when it last gave the admin a key package to move the group with. */
  pqGiven?: number;
  /** When the group moved to a post-quantum one, while the classic one it moved from is kept to
   *  open what members wrote there before they moved (lib/groups.ts SETTLE_AFTER). */
  movedAt?: number;
  /** On a member's phone: the welcome to the post-quantum group the admin moved the group to, base64,
   *  kept while it does not fit the group here yet (a commit of the classic group still to come), and
   *  tried again after each (lib/groups.ts `moved`). */
  movedWelcome?: string;
  /** Once the group said in its chat that it is not post-quantum, and why: too many members, or
   *  public (lib/groups.ts `sayClassic`). Said once. */
  classicSaid?: true;
  /** Classic because it grew: it was post-quantum, and its admin let it have more members than such
   *  a group holds (lib/groups.ts `grow`). It is not moved back. */
  grown?: true;
  /** On the admin's phone, in a post-quantum group: it is to grow, once every member gave a classic
   *  key package (`pqKeys`, asked for at `pqAsked`). Missing otherwise. */
  growing?: true;
  /** On the admin's phone: contacts to ask once the group grew, by identity. Missing when none. */
  after?: string[];
};

/** The longest post-quantum key package kept to move a group with, base64: about 3.6 KB. */
export const MAX_PQ_KEY = 8192;
/** The longest welcome kept to move a group with, base64: a post-quantum group's of 30 members is
 *  about 130 KB. */
export const MAX_MOVED_WELCOME = 200_000;
// The most kept: a post-quantum group's most members (crates/erevos-group MOST_PQ_MEMBERS), less its admin.
const MAX_PQ_KEYS = 29;
/** The most contacts kept to ask once a group grew. */
export const MAX_AFTER = 100;

/** A group's rules, as its admin said them: `photos` 'admin' while only the admin sends photos and videos. */
export type GroupRules = { photos: 'admin' | 'all'; at: number };

export type GroupData = {
  /** The MLS state, base64. Empty until the first group. */
  state: string;
  /** The secret group messages to this phone are sealed to, base64. Empty until the first group. */
  seal: string;
  groups: Group[];
  /** Group messages for a group not here yet (its welcome is on its way), base64. */
  orphans: string[];
  /** Key packages given, as `group:identity`, so a contact cannot make this phone make many. */
  given: string[];
  /** Welcomes that came in pieces, not all here yet: by their name, and who sent them (`from`, a
   *  contact's identity in their chat, '' for a group message), base64 by their order. Missing when none. */
  pieces?: Gathering[];
  /** On the admin's phone: welcomes not yet gone to the contacts put in a group, base64, tried again
   *  with what the relay did not take (lib/groups.ts flush): without one they are in and do not know. */
  welcomes?: { to: string; group: string; data: string }[];
  /** Handed to another device of the account (docs/sync.md, S6): the MLS state as it went, JSON
   *  (lib/groups.ts HeldGroups), kept till that device says it took it, and given back here should
   *  it say it cannot; `to` is that device's id, '' for the phone. Wiped from `state` in the same save. */
  handed?: { to: string; held: string };
  /** The queues this phone said its group messages come to, as they were when the groups were handed
   *  on: their members write to them till their keys are made new, so they are kept a while (S6). */
  left?: { sender: string; at: number }[];
  /** The names members of the private groups go by (About.name), by identity (hex), as their keys
   *  last said: so a member who is no contact shows by it. Missing while none said one. */
  names?: Record<string, string>;
};

export type Gathering = { id: string; from: string; of: number; at: number; got: Record<string, string> };

/** The most welcomes gathered from pieces at a time, those of one contact, so none pushes out
 *  another's, and how long one waits for the rest. */
export const MAX_GATHERING = 16;
export const MAX_GATHERING_EACH = 4;
export const GATHERING_LASTS = 14 * 24 * 3600_000;
// The most of one piece, base64, and of welcomes that wait to go.
const MAX_PIECE = 90_000;
export const MAX_WELCOMES = 60;

/** The largest MLS state handed between devices, as JSON (S6). */
export const MAX_HELD_GROUPS = 64 * 1024 * 1024;
const MAX_LEFT_SENDERS = 50;
/** The most member names kept (GroupData.names): past it, the earliest learned are forgotten. */
export const MAX_MEMBER_NAMES = 1000;

export const EMPTY_GROUPS: GroupData = { state: '', seal: '', groups: [], orphans: [], given: [] };

export const FILE = 'erevos-groups';
const BLOCK = 16 * 1024;

export const MAX_GROUP_MESSAGES = 500;
export const MAX_LATER = 100;
export const MAX_OUTBOX = 200;
export const MAX_ORPHANS = 50;
export const MAX_GIVEN = 50;
/** The most of them one contact may hold: past it their asks are let go, and no one else's (12-21
 *  AI-assisted security review: one contact could fill the list and no one could add this phone). */
export const MAX_GIVEN_EACH = 8;
/** The most members a group keeps asked for their contact link, and who asked for this phone's. */
export const MAX_CONTACT_ASKS = 100;
/** Most members kept as not to suggest as contacts in one group (Group.quiet). */
export const MAX_QUIET = 1000;
/** The longest key a member gives with its contact link, base64url: its bundle is about 1.8 KB. */
export const MAX_CONTACT_KEY = 4096;
/** The longest description of a group, in characters. */
export const MAX_GROUP_DESC = 500;

/** A group's description as it is kept: its lines, without the marks that change how text runs, no more than MAX_GROUP_DESC. */
export function cleanGroupDesc(text: string): string {
  const lines = text
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim());
  return [...lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()].slice(0, MAX_GROUP_DESC).join('').trim();
}

// The most members a message keeps a reaction or a vote of.
const MAX_MARKS = 100;

const isText = (v: unknown): v is string => typeof v === 'string';
const isBase64 = (v: unknown): v is string => isText(v) && /^[A-Za-z0-9+/]*={0,2}$/.test(v);
const isHex = (v: unknown, length: number): v is string => isText(v) && v.length === length && /^[0-9a-f]*$/.test(v);
const isMember = (v: unknown): v is string => isHex(v, 64);
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isContactKey = (v: unknown): v is string => isText(v) && v.length <= MAX_CONTACT_KEY && /^[A-Za-z0-9_-]*$/.test(v);

/** What a member says about itself, checked: null when it is not what an Erevos says. */
export function checkedAbout(value: unknown): About | null {
  const v = (value ?? {}) as Partial<Record<keyof About, unknown>>;
  if (!isHex(v.id, 64) || !isHex(v.sender, 48) || !isRelay(v.relay) || !isRelayKey(v.seal)) return null;
  const name = typeof v.name === 'string' ? cleanName(v.name) : '';
  return { id: v.id, sender: v.sender, relay: v.relay, relayKey: isRelayKey(v.relayKey) ? v.relayKey : '', seal: v.seal, ...(name ? { name } : {}) };
}

function checkedMessage(value: unknown): GroupMessage | null {
  const v = (value ?? {}) as Partial<Record<keyof GroupMessage, unknown>>;
  if (!isTime(v.at) || !isText(v.text) || !(v.from === '' || isHex(v.from, 64))) return null;
  return {
    at: v.at,
    from: v.from as string,
    text: v.text,
    tag: isTag(v.tag) ? v.tag : '',
    ...(v.note === true ? { note: true } : {}),
    ...checkedMedia(v),
    ...checkedParts(v as Record<string, unknown>, v.from === ''),
  };
}

// What each member did, by identity ('' for this phone), of what passes `check`; none when empty.
function byMember<T>(value: unknown, check: (v: unknown) => T | null): Record<string, T> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const kept: Record<string, T> = {};
  for (const [who, v] of Object.entries(value).slice(0, MAX_MARKS)) {
    const checked = who === '' || isHex(who, 64) ? check(v) : null;
    if (checked !== null) kept[who] = checked;
  }
  return Object.keys(kept).length > 0 ? kept : undefined;
}

function checkedParts(v: Record<string, unknown>, mine: boolean): GroupParts & GroupMarks {
  const place = checkedPlace(v.place);
  const poll = checkedPoll(v.poll);
  const preview = checkedPreview(v.preview);
  const card = checkedCard(v.card);
  const air = checkedAir(v.air);
  const reactions = byMember(v.reactions, (emoji) => (isReactionEmoji(emoji) ? emoji : null));
  // Only for a reaction still there.
  const reactedAt = reactions ? byMember(v.reactedAt, (at) => (isTime(at) && at > 0 ? at : null)) : undefined;
  const reactedKept = reactedAt ? Object.fromEntries(Object.entries(reactedAt).filter(([who]) => who in reactions!)) : {};
  const votes = poll ? byMember(v.votes, (chose) => checkedChoices(chose, poll.o.length, !!poll.m)) : undefined;
  return {
    ...(isTag(v.re) ? { re: v.re } : {}),
    ...(isStickerName(v.sticker) ? { sticker: v.sticker } : {}),
    ...(place ? { place } : {}),
    ...(poll ? { poll } : {}),
    ...(card ? { card } : {}),
    ...(air ? { air } : {}),
    ...(preview ? { preview } : {}),
    ...(v.forwarded === true ? { forwarded: true as const } : {}),
    ...(reactions ? { reactions } : {}),
    ...(Object.keys(reactedKept).length > 0 ? { reactedAt: reactedKept } : {}),
    ...(votes ? { votes } : {}),
    ...(isTime(v.pinned) && v.pinned > 0 ? { pinned: v.pinned } : {}),
    ...(isTime(v.edited) && v.edited > 0 ? { edited: v.edited } : {}),
    ...(poll && isTime(v.closed) && v.closed > 0 ? { closed: v.closed } : {}),
    ...(v.starred === true ? { starred: true as const } : {}),
    ...(isTime(v.seenOnce) && v.seenOnce > 0 ? { seenOnce: v.seenOnce, ...(v.onceVoice === true ? { onceVoice: true as const } : {}) } : {}),
    ...(mine && isText(v.put) && isIdList(v.put) ? { put: v.put } : {}),
    ...(mine && v.unsent === true ? { unsent: true as const } : {}),
    ...(mine && isTime(v.sending) && v.sending > 0 ? { sending: v.sending } : {}),
    ...(mine ? seenBy(v.got, v.read) : {}),
  };
}

// When each member's phone said one of ours came and was read, by identity (not this phone's), each member in one at most.
function seenBy(got: unknown, read: unknown): Pick<GroupMarks, 'got' | 'read'> {
  const when = (at: unknown) => (isTime(at) ? at : null);
  const readBy = byMember(read, when);
  if (readBy) delete readBy[''];
  const gotBy = byMember(got, when);
  if (gotBy) for (const who of ['', ...Object.keys(readBy ?? {})]) delete gotBy[who];
  return {
    ...(gotBy && Object.keys(gotBy).length > 0 ? { got: gotBy } : {}),
    ...(readBy && Object.keys(readBy).length > 0 ? { read: readBy } : {}),
  };
}

function checkedMedia(v: { file?: unknown; ms?: unknown }): GroupMedia {
  if (!isFileRef(v.file)) return {};
  return { file: v.file, ...(isTime(v.ms) ? { ms: v.ms } : {}) };
}

/** A group as kept, checked: null when it is not one. */
export function checkedGroup(value: unknown): Group | null {
  const v = (value ?? {}) as Partial<Record<keyof Group, unknown>>;
  if (!isHex(v.id, 32)) return null;
  const list = <T>(items: unknown, check: (item: unknown) => T | null, max: number) =>
    (Array.isArray(items) ? items.map(check).filter((item): item is T => item !== null) : []).slice(-max);
  const wants = list(
    v.wants,
    (i) => {
      const w = (i ?? {}) as { id?: unknown; at?: unknown };
      return isHex(w.id, 64) && isTime(w.at) ? { id: w.id, at: w.at } : null;
    },
    MAX_CONTACT_ASKS,
  );
  const asks = list(
    v.asks,
    (i) => {
      const a = (i ?? {}) as { id?: unknown; at?: unknown; key?: unknown };
      return isHex(a.id, 64) && isTime(a.at) && isContactKey(a.key) ? { id: a.id, at: a.at, key: a.key } : null;
    },
    MAX_CONTACT_ASKS,
  );
  const quiet = list(v.quiet, (i) => (isHex(i, 64) ? i : null), MAX_QUIET);
  return {
    id: v.id,
    name: isText(v.name) ? v.name : '',
    admin: v.admin === true,
    status: v.status === 'leaving' || v.status === 'out' ? v.status : 'in',
    asked: list(v.asked, (i) => (isHex(i, 64) ? i : null), 100),
    later: list(v.later, (i) => (isBase64(i) ? i : null), MAX_LATER),
    outbox: list(
      v.outbox,
      (i) => {
        const o = (i ?? {}) as { to?: unknown; packet?: unknown; mark?: unknown };
        const to = checkedAbout(o.to);
        const mark: { mark?: Mark } = o.mark === 'message' || o.mark === 'quiet' || o.mark === 'ring' ? { mark: o.mark } : {};
        return to && isBase64(o.packet) ? { to, packet: o.packet, ...mark } : null;
      },
      MAX_OUTBOX,
    ),
    messages: list(v.messages, checkedMessage, MAX_GROUP_MESSAGES),
    readAt: isTime(v.readAt) ? v.readAt : 0,
    ...(isTime(v.keysAt) ? { keysAt: v.keysAt } : {}),
    ...(isTime(v.renewing) ? { renewing: v.renewing } : {}),
    ...(isTime(v.seenAt) ? { seenAt: v.seenAt } : {}),
    ...(isTime(v.apart) && v.apart > 0 ? { apart: Math.floor(v.apart) } : {}),
    ...(wants.length > 0 ? { wants } : {}),
    ...(asks.length > 0 ? { asks } : {}),
    ...(quiet.length > 0 ? { quiet } : {}),
    ...(checkedChatPin(v.pin) ? { pin: checkedChatPin(v.pin)! } : {}),
    ...(checkedChatNotify(v.notify) ? { notify: checkedChatNotify(v.notify)! } : {}),
    ...(v.look && typeof v.look === 'object' && !Array.isArray(v.look) ? { look: checkedLook(v.look) } : {}),
    ...(checkedPersonColours(v.colours) ? { colours: checkedPersonColours(v.colours) } : {}),
    ...checkedDesc(v.desc),
    ...checkedRules(v.rules),
    ...(v.pq === true ? { pq: true as const } : {}),
    ...(isTime(v.pqAsked) ? { pqAsked: v.pqAsked } : {}),
    ...checkedPqKeys(v.pqKeys),
    ...(isTime(v.pqGiven) ? { pqGiven: v.pqGiven } : {}),
    ...(isTime(v.movedAt) ? { movedAt: v.movedAt } : {}),
    ...(typeof v.movedWelcome === 'string' && v.movedWelcome.length > 0 && v.movedWelcome.length <= MAX_MOVED_WELCOME && isBase64(v.movedWelcome) ? { movedWelcome: v.movedWelcome } : {}),
    ...(v.classicSaid === true ? { classicSaid: true as const } : {}),
    ...(v.grown === true ? { grown: true as const } : {}),
    ...(v.growing === true ? { growing: true as const } : {}),
    ...(Array.isArray(v.after) && v.after.some(isMember) ? { after: v.after.filter(isMember).slice(0, MAX_AFTER) } : {}),
  };
}

function checkedPqKeys(value: unknown): Pick<Group, 'pqKeys'> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const kept = Object.entries(value as Record<string, unknown>)
    .filter((e): e is [string, string] => isHex(e[0], 64) && isBase64(e[1]) && e[1].length > 0 && e[1].length <= MAX_PQ_KEY)
    .slice(0, MAX_PQ_KEYS);
  return kept.length > 0 ? { pqKeys: Object.fromEntries(kept) } : {};
}

function checkedRules(value: unknown): Pick<Group, 'rules'> {
  const v = (value ?? {}) as { photos?: unknown; at?: unknown };
  return (v.photos === 'admin' || v.photos === 'all') && isTime(v.at) && v.at > 0 ? { rules: { photos: v.photos, at: v.at } } : {};
}

function checkedDesc(value: unknown): Pick<Group, 'desc'> {
  const v = (value ?? {}) as { text?: unknown; at?: unknown };
  return isText(v.text) && isTime(v.at) && v.at > 0 ? { desc: { text: cleanGroupDesc(v.text), at: v.at } } : {};
}

/** What a group store holds, checked, as kept or as handed from another device (lib/groups.ts HeldGroups). */
export function checkedGroupData(value: unknown): GroupData {
  const v = (value ?? {}) as Partial<Record<keyof GroupData, unknown>>;
  return {
    state: isBase64(v.state) ? v.state : '',
    seal: isBase64(v.seal) ? v.seal : '',
    groups: Array.isArray(v.groups) ? v.groups.map(checkedGroup).filter((g): g is Group => g !== null) : [],
    orphans: Array.isArray(v.orphans) ? v.orphans.filter(isBase64).slice(-MAX_ORPHANS) : [],
    given: Array.isArray(v.given) ? v.given.filter(isText).slice(-MAX_GIVEN) : [],
    ...(checkedGathering(v.pieces).length > 0 ? { pieces: checkedGathering(v.pieces) } : {}),
    ...(checkedWelcomes(v.welcomes).length > 0 ? { welcomes: checkedWelcomes(v.welcomes) } : {}),
    ...(checkedHanded(v.handed) ? { handed: checkedHanded(v.handed)! } : {}),
    ...(checkedLeft(v.left).length > 0 ? { left: checkedLeft(v.left) } : {}),
    ...(Object.keys(checkedNames(v.names)).length > 0 ? { names: checkedNames(v.names) } : {}),
  };
}

function checkedGathering(value: unknown): Gathering[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((x): Gathering[] => {
    const v = (x ?? {}) as Partial<Record<keyof Gathering, unknown>>;
    if (!isGroupId(v.id) || typeof v.from !== 'string' || !/^(?:[0-9a-f]{64})?$/.test(v.from) || !isTime(v.at) || !v.got || typeof v.got !== 'object') return [];
    const { id, from, at, of } = v;
    if (typeof of !== 'number' || !isPiece({ id, n: 0, of })) return [];
    const got = Object.fromEntries(Object.entries(v.got).filter((e): e is [string, string] => /^\d$/.test(e[0]) && Number(e[0]) < of && isBase64(e[1]) && e[1].length > 0 && e[1].length <= MAX_PIECE));
    return [{ id, from, of, at, got }];
  }).slice(-MAX_GATHERING);
}

function checkedWelcomes(value: unknown): NonNullable<GroupData['welcomes']> {
  if (!Array.isArray(value)) return [];
  return value
    .map((x) => (x ?? {}) as { to?: unknown; group?: unknown; data?: unknown })
    .filter((x): x is { to: string; group: string; data: string } => typeof x.to === 'string' && /^[0-9a-f]{64}$/.test(x.to) && isGroupId(x.group) && isBase64(x.data) && x.data.length > 0 && x.data.length <= MAX_MOVED_WELCOME)
    .map(({ to, group, data }) => ({ to, group, data }))
    .slice(-MAX_WELCOMES);
}

function checkedNames(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const kept = Object.entries(value as Record<string, unknown>)
    .filter((e): e is [string, string] => /^[0-9a-f]{64}$/.test(e[0]) && typeof e[1] === 'string' && !!cleanName(e[1]))
    .map(([id, name]) => [id, cleanName(name)] as const)
    .slice(-MAX_MEMBER_NAMES);
  return Object.fromEntries(kept);
}

function checkedHanded(value: unknown): GroupData['handed'] | null {
  const v = (value ?? {}) as { to?: unknown; held?: unknown };
  return isText(v.to) && /^[0-9a-f]{0,64}$/.test(v.to) && isText(v.held) && v.held.length > 0 && v.held.length <= MAX_HELD_GROUPS ? { to: v.to, held: v.held } : null;
}

function checkedLeft(value: unknown): { sender: string; at: number }[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((x) => (x ?? {}) as { sender?: unknown; at?: unknown })
    .filter((x): x is { sender: string; at: number } => isText(x.sender) && x.sender.length > 0 && x.sender.length <= 128 && isTime(x.at))
    .map(({ sender, at }) => ({ sender, at }))
    .slice(-MAX_LEFT_SENDERS);
}

const store = sealedFile({ name: FILE, empty: EMPTY_GROUPS, checked: checkedGroupData, block: BLOCK });

/** The groups of a space, or of a hidden place (`holder`, lock/sealed-file.ts hiddenHolder). */
export const loadGroupData = (space: number, key: StoreKey, holder: Holder = 'space') => store.load(holder, space, key);
export const saveGroupData = (space: number, key: StoreKey, data: GroupData, holder: Holder = 'space') => store.save(holder, space, key, data);
