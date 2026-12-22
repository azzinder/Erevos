// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { fromBase64Url, randomBytes, toBase64Url, utf8Encode } from './crypto';
import type { Extra } from './e2e';
import { distanceTo, NET_QUIET_AFTER, NET_QUIET_EVERY, takenAt } from './live-place';
import type { Place } from './chat-parts';
import { checkedGive, type Give } from './outing-give';
import { MAX_SMALL_TEXT, randomNumber, sealSmall, type Opened, type Small, type SmallKey } from './small-packet';
import type { SmallLevel } from './lora';

// An outing (#10): a few people out where there is no internet, each seeing where the others are,
// over LoRa radios and phones nearby. The leader chooses the contacts, for how long, and the maps;
// each gets the invite, end-to-end encrypted, while there is still internet, with the outing's own
// key, made before leaving; each who taps "I'm in" says the number it goes by under that key. Then
// where each is goes in small packets (lib/small-packet.ts) sealed with it: over LoRa every few
// minutes, through the internet each minute to the members who are contacts, while there is any,
// and a phone that hears one carries it on the other way, should it be the leader's or the bridge's
// (a phone left at the base with a radio and internet). Members with no radio see the others
// through those who have. SOS: where one is, again every half a minute until someone says they saw
// it. One not heard for three rounds is said lost; one further than the outing's distance, said far.
// Short texts (160 letters at most) and quick replies, "Ready?" before setting off, and more time.

/** What an outing's messages carry over the internet (Carried.outing). */
export type OutingSignal =
  | { o: string; invite: { name: string; key: string; until: number; members: { i: string; n: string }[]; maps: string[]; far: number } }
  | { o: string; join: number }
  | { o: string; no: true }
  | { o: string; roster: { i: string; n: string; m: number }[]; until: number }
  | { o: string; s: string }
  | { o: string; end: true }
  | { o: string; give: Give };

/** A member of an outing: their identity ('' for this phone, or for the leader in the leader's own roster), their name, their number under the key. */
export type Member = { i: string; n: string; m: number };

/** An outing this phone is in, or was invited to. */
export type Outing = {
  id: string;
  name: string;
  /** The outing's key (base64url), and this phone's number under it and how many it sealed. */
  key: string;
  me: number;
  count: number;
  /** The leader's identity; '' when it is this phone. */
  leader: string;
  until: number;
  /** Invited, with their names; and those who are in, with their numbers. */
  invited: { i: string; n: string }[];
  roster: Member[];
  maps: string[];
  /** Further than this from this phone, a member is said far (metres); 0: never. */
  far: number;
  /** 'invited' until this phone said I'm in, or no. */
  state: 'invited' | 'in' | 'ended';
  /** This phone carries between LoRa and the internet (the base's phone). */
  bridge?: boolean;
  /**
   * I'm fine on a timer (#129), this phone's own: how often (ms), by when next, and, once it was
   * not said in time, when the others were last told and how many times.
   */
  check?: { every: number; due: number; late?: { last: number; times: number } };
};

/** Where a member was last, and how it came. */
export type Heard = { place: Place & { alt?: number }; at: number; came: number; way: 'lora' | 'net' | 'radio'; snr?: number; battery?: number; node?: number };

/** A cry for help heard: from whom, where, when, and whether this phone said it saw it. */
export type Sos = { outing: string; from: number; count: number; place: Place | null; at: number; seen: boolean };

/** A text in the outing. */
export type OutingText = { outing: string; from: number; text: string; at: number };

/** What an outing needs of the rest of Erevos, while a space is open. */
export type OutingWays = {
  /** Sends to a contact what a message carries, quiet. Throws when nothing took it. */
  tell(identity: string, extra: Extra, text?: string): Promise<void>;
  /** Sends sealed bytes over LoRa; false when they did not go. */
  sendSealed(bytes: Uint8Array, level: SmallLevel): boolean;
  /** Takes in small packets that came over the internet, as the radio's are (lib/small-way.ts came). */
  takeIn(bytes: Uint8Array, node: number): void;
  /** Whether the identity is a contact of the space. */
  isContact(identity: string): boolean;
  /** A contact's name, by identity; '' when not a contact. For the notices, which have no screen to ask. */
  nameOfContact?(identity: string): string;
  /** How much of the hour's air the radio used (0 to 1), and its battery. */
  air(): number;
  /** A number from 0 to 1, by chance (Math.random unless given, as checks do). */
  random?(): number;
  /** Whether a LoRa radio is linked now. */
  radioUp?(): boolean;
  battery?(): number | undefined;
  /** Tells this phone's radio where the phone is, to keep (the black box). */
  tellRadio?(place: Place & { alt?: number; at: number }): void;
  /** This phone's own radio's node, while one is linked; 0 or undefined when none. */
  radioNode?(): number;
  /** Sends a plain text on the radios' open channel, to any Meshtastic app: an SOS to all. False when it did not go. */
  sendPublic?(text: string): boolean;
  /** Asks a member's radio, on the outing's channel, where it is: what it was last told. */
  askRadio?(node: number, outing: Outing): Promise<(Place & { alt?: number; at: number }) | null>;
};

/** The node a small packet came from when it came through the internet, or from a phone nearby, not a radio. */
export const NET_NODE = 0;
export const NEAR_NODE = 1;
/** How often where this phone is goes over LoRa, and through the internet, in an outing (ms). */
export const OUTING_LORA_EVERY = 3 * 60_000;
export const OUTING_NET_EVERY = 60_000;
/** A member heard through the internet within this is taken to hear the others there too: nothing is carried onto LoRa for them. */
const CARRY_NET_FRESH = 3 * 60_000;
/** Half of the air used: places go half as often. */
const BUSY_AIR = 0.5;
/**
 * Over LoRa a place goes when the phone moved: past this many metres from the last that went (or
 * twice its accuracy, if more), at most this often (twice as long with the air half used); and,
 * still, an "I am here" this often, never less, so a member not heard for three of them is lost.
 * Each wait a little random (a fifth), so the radios do not keep speaking at the same moment.
 */
export const MOVE_METRES = 100;
export const MOVE_EVERY = 2 * 60_000;
export const ALIVE_EVERY = 6 * 60_000;
const JITTER = 0.2;
/** How often an SOS goes again until seen, and how many times at that pace before it slows. */
export const SOS_EVERY = 30_000;
const SOS_FAST = 20;
const SOS_SLOW = 2 * 60_000;
/** Rounds missed before a member is said lost. */
export const LOST_ROUNDS = 3;
/** Texts that say something to the outing's phones rather than to the people: Ready? and Ready. */
export const READY_ASK = '[ready?]';
export const READY_SAID = '[ready]';
/** A cry for help from a phone that has not found where it is: the others take its last place, if any. */
export const SOS_NOWHERE = '[sos]';
/** "I am here" from a phone that has not found where it is: heard, with no place (#126). */
export const HERE_NOWHERE = '[here]';
/** A member's own radio, said by the member, sealed: its node, so the others ask that radio, not one that carried for them. */
const RADIO = /^\[radio:([0-9a-f]{8})\]$/;
/** How often a member says its radio again, besides when it changes. */
const RADIO_EVERY = 30 * 60_000;
/** The leader's more time, over LoRa too, as a text: until when, in minutes since 1970. */
const UNTIL = /^\[until:(\d{1,9})\]$/;
/** After its end, an outing's packets still open this long, so more time, or a cry for help, is heard. */
export const OUTING_AFTER = 2 * 3600_000;
/** A cry for help not seen goes on after the end, this long at most. */
const SOS_AFTER = 24 * 3600_000;
/** How long before the end the owner is told it is near. */
export const ENDING_WARN = 15 * 60_000;
/** A member heard within this long is said heard, in this phone's places (Small heard). */
const HEARD_RECENT = 10 * 60_000;
/** The leader's and the base's mailbox: what is kept to say again, at most, and for how long. */
export const MAIL_MOST = 8;
export const MAIL_KEEP = 60 * 60_000;
/** A member heard over LoRa again after this long quiet gets the mailbox, at most this often. */
export const MAIL_QUIET = 10 * 60_000;
/** An SOS to all on the open channel goes again this often, until stopped. */
export const PUBLIC_SOS_EVERY = 5 * 60_000;
/** The quick replies offered. */
/** The invites kept unanswered at most, and how far ahead an outing may end (three days, and more time after). */
const INVITES_MOST = 8;
const UNTIL_MOST = 7 * 24 * 3600_000;
/** I'm fine on a timer (#129): how often the owner may choose it (minutes), and how long before it is due they are asked. */
export const CHECK_MINUTES = [30, 60, 120] as const;
export const CHECK_WARN = 10 * 60_000;
/**
 * Said by this phone by itself when its owner did not say I'm fine in time, with where it is, at an
 * SOS's level, a few rounds; and, should they say it after, that they are fine. Read by the phones,
 * not shown as texts.
 */
export const LATE = '[late]';
export const FINE = '[fine]';
const LATE_TIMES = 3;
/**
 * By when a member says I'm fine next, in minutes since 1970, said by their phone each time the
 * timer is set or they say it; 0, the timer is off. The other phones keep it and watch it by
 * themselves: a phone that broke, sank, ran out of battery or has no signal cannot say that its
 * owner is late, which is when it matters most (12-21 AI-assisted security review). Before this
 * only the late phone itself told the others.
 */
const FINE_BY = /^\[fine-by:(\d{1,9})\]$/;
/** How long past that the others wait for word of it before they say so by themselves. */
export const FINE_BY_GRACE = 5 * 60_000;

export const QUICK = ["I'm fine", 'Wait for me', 'Going back', 'I need help', 'Here'] as const;

// A name as it is kept: one line, without the marks that turn text around (as lock/e2e-data.ts cleanName,
// not taken from there, which would make a circle of imports).
const cleanName = (text: string) => text.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2028\u2029\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();

// The time as an SOS to all says it: hours and minutes, UTC, as anyone reads it anywhere.
const hourOf = (ms: number) => `${new Date(ms).toISOString().slice(11, 16)}Z`;

const isId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{16}$/.test(v);
const isIdentity = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const isName = (v: unknown): v is string => typeof v === 'string' && v.length <= 64;
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 0xffffffff;
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e14;

/** An outing's signal as it came, checked; null when it is not one. */
export function checkedOuting(value: unknown): OutingSignal | null {
  const v = value as Record<string, unknown> | null;
  if (!v || typeof v !== 'object' || !isId(v.o)) return null;
  const o = v.o;
  if (v.invite && typeof v.invite === 'object') {
    const i = v.invite as Record<string, unknown>;
    if (!isName(i.name) || typeof i.key !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(i.key) || !isTime(i.until)) return null;
    if (!Array.isArray(i.members) || i.members.length > 32 || !Array.isArray(i.maps) || i.maps.length > 8) return null;
    const members = (i.members as { i?: unknown; n?: unknown }[]).filter((m) => m && isIdentity(m.i) && isName(m.n)).map((m) => ({ i: m.i as string, n: cleanName(m.n as string).slice(0, 64) }));
    const maps = (i.maps as unknown[]).filter((m): m is string => typeof m === 'string' && /^[a-z0-9-]{1,40}$/.test(m));
    const far = typeof i.far === 'number' && Number.isFinite(i.far) && i.far >= 0 && i.far < 1e6 ? Math.round(i.far) : 0;
    return { o, invite: { name: cleanName(i.name).slice(0, 64), key: i.key, until: i.until, members, maps, far } };
  }
  if (isNumber(v.join)) return { o, join: v.join };
  if (v.no === true) return { o, no: true };
  if (Array.isArray(v.roster) && v.roster.length <= 33 && isTime(v.until)) {
    const roster = (v.roster as { i?: unknown; n?: unknown; m?: unknown }[]).filter((m) => m && (m.i === '' || isIdentity(m.i)) && isName(m.n) && isNumber(m.m)).map((m) => ({ i: m.i as string, n: cleanName(m.n as string).slice(0, 64), m: m.m as number }));
    return { o, roster, until: v.until };
  }
  if (typeof v.s === 'string' && v.s.length <= 400 && /^[A-Za-z0-9_-]+$/.test(v.s)) return { o, s: v.s };
  if (v.end === true) return { o, end: true };
  // Maps from phone to phone (#130), from any member.
  if (v.give !== undefined) {
    const give = checkedGive(v.give);
    return give ? { o, give } : null;
  }
  return null;
}

/** A text cut to what a small packet holds: 160 bytes, whole letters. */
export function fitText(text: string): string {
  return fitBytes(text.trim());
}

/** A text cut to 160 bytes, whole letters, as it is typed. */
export function fitBytes(text: string): string {
  let out = '';
  let bytes = 0;
  for (const letter of text) {
    const size = utf8Encode(letter).length;
    if (bytes + size > MAX_SMALL_TEXT) break;
    out += letter;
    bytes += size;
  }
  return out;
}

/** The outings of the space open. One for the app (`outings`), more in the checks. */
/** How far past the kept count an outing's small packets go on when Erevos starts: more than it seals while what it keeps may be behind. */
export const COUNT_SKIP = 4096;

export class Outings {
  private readonly all = new Map<string, Outing>();
  private readonly heard = new Map<string, Map<number, Heard>>();
  private readonly sos: Sos[] = [];
  private readonly texts: OutingText[] = [];
  private readonly sent = new Map<string, { net: number; lora: number; at?: Place; chance?: number }>();
  // When each member was last heard over LoRa, by outing and number.
  private readonly overLora = new Map<string, number>();
  // When each member's phone was last heard from, by identity, and when places first and last went to it through the internet.
  private readonly answeredAt = new Map<string, number>();
  // When this phone began to watch each outing: a member never heard since is lost too, in time.
  private readonly watching = new Map<string, number>();
  // More time said over LoRa again, a few rounds, as one packet may be lost: how many more, and when last.
  private readonly untilAgain = new Map<string, { left: number; last: number }>();
  // When each member last said, in their place, that they heard this phone.
  private readonly heardMe = new Map<string, number>();
  // The leader's and the base's mailbox, by outing: texts, cries for help not seen, their answers and
  // more time, sealed as they went, said again over LoRa to a member heard again after a quiet while.
  private readonly mail = new Map<string, { bytes: Uint8Array; level: SmallLevel; at: number; from: number; sos: boolean }[]>();
  private readonly mailed = new Map<string, number>();
  // This phone's SOS to all on the open channel, and what came there meanwhile, from anyone.
  private publicSos: { outing: string; last: number } | null = null;
  private readonly publicHeard: { from: number; text: string; at: number }[] = [];
  private readonly netFirst = new Map<string, number>();
  private readonly netLast = new Map<string, number>();
  // Each member's own radio, as they said it, by outing and number; and when this phone said its own.
  private readonly radios = new Map<string, number>();
  private readonly radioSaid = new Map<string, { node: number; at: number }>();
  // When each member was last heard through the internet, and when their place was last carried onto LoRa.
  private readonly overNet = new Map<string, number>();
  private readonly carried = new Map<string, number>();
  // When each member last said "I am here" with no place, by outing and number (#126).
  private readonly alive = new Map<string, number>();
  // Members who did not say I'm fine in time, by outing and number: since when, and when they last
  // said they are fine, so one said again later, or carried late, is not taken for new (#129).
  private readonly late = new Map<string, { since: number | null; fine: number }>();
  // By when each member says I'm fine next, as their phone last said (FINE_BY), and when it said so.
  private readonly fineBy = new Map<string, { outing: string; from: number; by: number; at: number }>();
  // This phone's own cries for help: the outing, and when it last went.
  private mySos = new Map<string, { since: number; last: number; times: number; seen: boolean }>();
  private readonly listeners = new Set<() => void>();
  private ways: OutingWays | null = null;
  private here: (Place & { alt?: number; at: number }) | null = null;
  /** Keeps the outings when they change: given while a space is open (lib/outing-run.ts). */
  keep: ((all: Outing[]) => void) | null = null;
  /** Says a member lost, far, a cry for help or a text, to the owner (a notice). */
  alarm: ((what: { kind: 'lost' | 'far' | 'sos' | 'text' | 'ready' | 'ending' | 'invite' | 'check' | 'unchecked' | 'late' | 'fine'; outing: Outing; name: string; text?: string }) => void) | null = null;
  /** A member gave the outing's maps, from phone to phone (lib/outing-share.ts): set while a space is open. */
  gift: ((outing: Outing, from: number, give: Give) => void) | null = null;
  // The alarms said, so each is said once until it changes.
  private readonly said = new Set<string>();

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private changed() {
    this.listeners.forEach((listener) => listener());
  }

  private kept() {
    this.keep?.([...this.all.values()]);
    this.changed();
  }

  setWays(ways: OutingWays | null): void {
    this.ways = ways;
  }

  load(saved: Outing[] | null, now = Date.now()): void {
    this.all.clear();
    for (const outing of saved ?? []) {
      if (!outing || !isId(outing.id)) continue;
      // The count goes on well past what was kept, so no number is ever sealed twice under the key,
      // should Erevos have stopped after sealing and before keeping, or the keeping have failed for
      // a while, as with a full disk (COUNT_SKIP; 12-21 AI-assisted security review).
      if (outing.state !== 'ended' && outing.until + OUTING_AFTER > now) this.all.set(outing.id, { ...outing, count: outing.count + COUNT_SKIP });
    }
    this.changed();
  }

  clear(): void {
    this.all.clear();
    this.heard.clear();
    this.sos.length = 0;
    this.texts.length = 0;
    this.sent.clear();
    this.overLora.clear();
    this.answeredAt.clear();
    this.watching.clear();
    this.untilAgain.clear();
    this.heardMe.clear();
    this.mail.clear();
    this.mailed.clear();
    this.publicSos = null;
    this.publicHeard.length = 0;
    this.netFirst.clear();
    this.netLast.clear();
    this.overNet.clear();
    this.carried.clear();
    this.radios.clear();
    this.radioSaid.clear();
    this.mySos.clear();
    this.alive.clear();
    this.late.clear();
    this.said.clear();
    this.here = null;
    this.ways = null;
    this.changed();
  }

  list(): Outing[] {
    return [...this.all.values()];
  }

  get(id: string): Outing | null {
    return this.all.get(id) ?? null;
  }

  /** The outings going on, this phone in them. */
  active(now = Date.now()): Outing[] {
    return this.list().filter((o) => o.state === 'in' && o.until > now);
  }

  /**
   * The outings the list shows: those going on, and after their end one whose own SOS still goes here,
   * so it opens again and can be stopped (with the SOS to all beside it).
   */
  listed(now = Date.now()): Outing[] {
    return this.open(now).filter((o) => o.until > now || this.mySos.has(o.id));
  }

  /**
   * The outings whose packets still open and go: those going on, and for a while after their end,
   * so the leader's more time is heard over LoRa too; and while a cry for help of this phone's is not
   * seen, a day at most, so it goes on.
   */
  open(now = Date.now()): Outing[] {
    return this.list().filter((o) => {
      if (o.state !== 'in') return false;
      if (o.until + OUTING_AFTER > now) return true;
      const mine = this.mySos.get(o.id);
      return !!mine && !mine.seen && o.until + SOS_AFTER > now;
    });
  }

  /** The outings this phone is invited to and did not answer. */
  invites(): Outing[] {
    return this.list().filter((o) => o.state === 'invited');
  }

  /** Starts an outing as its leader: makes its key, and invites each member. */
  async create(name: string, minutes: number, members: { i: string; n: string }[], maps: string[], far: number, now = Date.now()): Promise<Outing> {
    const id = Array.from(randomBytes(8), (b) => b.toString(16).padStart(2, '0')).join('');
    const outing: Outing = {
      id,
      name: name.slice(0, 64),
      key: toBase64Url(randomBytes(32)),
      me: randomNumber(),
      count: 0,
      leader: '',
      until: now + minutes * 60_000,
      invited: members.slice(0, 32),
      roster: [],
      maps: maps.slice(0, 8),
      far,
      state: 'in',
    };
    outing.roster = [{ i: '', n: '', m: outing.me }];
    this.all.set(id, outing);
    this.kept();
    const invite: OutingSignal = { o: id, invite: { name: outing.name, key: outing.key, until: outing.until, members: outing.invited, maps: outing.maps, far } };
    for (const member of outing.invited) await this.ways?.tell(member.i, { more: { outing: invite } }).catch(() => undefined);
    return outing;
  }

  /** This phone's answer to an invite: in, with a number of its own under the key, or not. */
  async answer(id: string, yes: boolean): Promise<void> {
    const outing = this.all.get(id);
    if (!outing || outing.state !== 'invited') return;
    if (yes) {
      this.all.set(id, { ...outing, state: 'in' });
      this.kept();
      await this.ways?.tell(outing.leader, { more: { outing: { o: id, join: outing.me } } }).catch(() => undefined);
    } else {
      this.all.delete(id);
      this.kept();
      await this.ways?.tell(outing.leader, { more: { outing: { o: id, no: true } } }).catch(() => undefined);
    }
  }

  /** The leader sends who is in, and until when, to each who is. */
  private async sendRoster(outing: Outing) {
    const signal: OutingSignal = { o: outing.id, roster: outing.roster, until: outing.until };
    for (const member of outing.roster) if (member.i) await this.ways?.tell(member.i, { more: { outing: signal } }).catch(() => undefined);
  }

  /** More time, by the leader: said to each who is in. */
  async extend(id: string, minutes: number): Promise<void> {
    const outing = this.all.get(id);
    if (!outing || outing.leader !== '') return;
    const next = { ...outing, until: Math.max(outing.until, Date.now()) + minutes * 60_000 };
    this.all.set(id, next);
    this.kept();
    this.said.delete(`ending:${id}`);
    // Over LoRa too, where those out there hear it: a text the others' phones read, not show.
    this.out(next, { kind: 'text', at: Date.now(), text: `[until:${Math.floor(next.until / 60_000)}]` }, 'place', true, false);
    this.untilAgain.set(id, { left: 2, last: Date.now() });
    await this.sendRoster(next);
  }

  /** Ends an outing here; the leader's ends it for all. */
  async end(id: string): Promise<void> {
    const outing = this.all.get(id);
    if (!outing) return;
    this.all.delete(id);
    this.heard.delete(id);
    this.forgetMembers(id);
    this.mySos.delete(id);
    if (this.publicSos?.outing === id) this.stopPublicSos();
    this.kept();
    if (outing.leader === '') {
      for (const member of outing.roster) if (member.i) await this.ways?.tell(member.i, { more: { outing: { o: id, end: true } } }).catch(() => undefined);
    } else if (outing.state === 'in') {
      // A member who leaves says so to the leader, who takes them off the roster.
      await this.ways?.tell(outing.leader, { more: { outing: { o: id, no: true } } }).catch(() => undefined);
    }
  }

  /** Tells the outing's other members that this phone gives its maps (lib/outing-share.ts), end-to-end encrypted. */
  async tellGive(id: string, give: Give): Promise<void> {
    const outing = this.all.get(id);
    if (!outing) return;
    for (const member of outing.roster) if (member.i && member.m !== outing.me) await this.ways?.tell(member.i, { more: { outing: { o: id, give } } }).catch(() => undefined);
  }

  /** Whether this phone carries between LoRa and the internet for an outing. */
  setBridge(id: string, on: boolean): void {
    const outing = this.all.get(id);
    if (!outing) return;
    this.all.set(id, { ...outing, bridge: on || undefined });
    this.kept();
  }

  /** Something came from a contact, any way: they read their queue, so places go to them each minute again. */
  answered(identity: string, now = Date.now()): void {
    this.answeredAt.set(identity, now);
  }

  // What was heard of an outing's members with no place, or late, goes with it.
  private forgetMembers(id: string) {
    for (const map of [this.alive, this.late]) for (const key of [...map.keys()]) if (key.startsWith(`${id}:`)) map.delete(key);
  }

  /** What an outing's message carried, from a contact. */
  came(identity: string, signal: OutingSignal, nearby = false): void {
    const node = nearby ? NEAR_NODE : NET_NODE;
    const outing = this.all.get(signal.o);
    if ('invite' in signal) {
      // One that ended or ends too far ahead is no outing; and so many unanswered are enough.
      const now = Date.now();
      if (outing || signal.invite.until <= now || signal.invite.until > now + UNTIL_MOST || this.invites().length >= INVITES_MOST) return;
      const me = randomNumber();
      const invited: Outing = { id: signal.o, name: signal.invite.name, key: signal.invite.key, me, count: 0, leader: identity, until: signal.invite.until, invited: signal.invite.members, roster: [], maps: signal.invite.maps, far: signal.invite.far, state: 'invited' };
      this.all.set(signal.o, invited);
      this.kept();
      this.alarm?.({ kind: 'invite', outing: invited, name: '' });
      return;
    }
    if (!outing) return;
    if ('join' in signal || 'no' in signal) {
      if (outing.leader !== '' || !outing.invited.some((m) => m.i === identity)) return;
      const others = outing.roster.filter((m) => m.i !== identity);
      const name = outing.invited.find((m) => m.i === identity)?.n ?? '';
      const next = { ...outing, roster: 'join' in signal ? [...others, { i: identity, n: name, m: signal.join }] : others };
      this.all.set(outing.id, next);
      this.kept();
      void this.sendRoster(next);
      return;
    }
    if ('give' in signal) {
      // Only from a member, of an outing going on, this phone in it.
      const member = outing.roster.find((m) => m.i === identity);
      if (member && outing.state === 'in' && outing.until > Date.now()) this.gift?.(outing, member.m, signal.give);
      return;
    }
    // From here on, only the leader speaks for the outing.
    if (identity !== outing.leader) {
      if ('s' in signal) this.ways?.takeIn(fromBase64Url(signal.s), node);
      return;
    }
    if ('roster' in signal) {
      if (signal.until > Date.now() + UNTIL_MOST) return;
      // The leader's own entry has no identity in the roster: it is theirs.
      const roster = signal.roster.map((m) => (m.i === '' ? { ...m, i: identity } : m));
      this.all.set(outing.id, { ...outing, roster, until: signal.until });
      this.kept();
    } else if ('end' in signal) {
      this.all.delete(outing.id);
      this.heard.delete(outing.id);
      this.forgetMembers(outing.id);
      if (this.publicSos?.outing === outing.id) this.stopPublicSos();
      this.kept();
    } else if ('s' in signal) {
      this.ways?.takeIn(fromBase64Url(signal.s), node);
    }
  }

  /** The keys to open small packets with (lib/small-way.ts addKeys). */
  keys(): { key: Uint8Array; of: string }[] {
    return this.open().map((o) => ({ key: fromBase64Url(o.key), of: o.id }));
  }

  /** A member's name, by their number; their identity, if a contact. */
  memberOf(outing: Outing, number: number): Member | null {
    return outing.roster.find((m) => m.m === number) ?? null;
  }

  nameOf(outing: Outing, number: number, nameOfContact: (identity: string) => string = (i) => this.ways?.nameOfContact?.(i) ?? ''): string {
    const member = this.memberOf(outing, number);
    if (!member) return `#${number.toString(16).slice(0, 4)}`;
    return (member.i && nameOfContact(member.i)) || member.n || `#${number.toString(16).slice(0, 4)}`;
  }

  /** A small packet of an outing, opened (lib/small-way.ts): `node` 0 when it came through the internet. */
  heardSmall(opened: Opened<string>, bytes: Uint8Array, node: number, snr: number | undefined, now = Date.now()): void {
    const outing = this.all.get(opened.with);
    if (!outing || opened.from === outing.me) return;
    const small = opened.small;
    const way = node === NET_NODE || node === NEAR_NODE ? 'net' : 'lora';
    // Heard over LoRa again after a quiet while: the mailbox goes to them; and what may be needed
    // later is kept for the others.
    if (way === 'lora') this.mailTo(outing, opened.from, now);
    this.keepMail(outing, bytes, small, opened.from, now);
    if (small.kind === 'place' && small.heard !== undefined) {
      const bit = this.bitOf(outing, outing.me);
      if (bit >= 0 && Math.floor(small.heard / 2 ** bit) % 2 === 1) this.heardMe.set(`${outing.id}:${opened.from}`, now);
    }
    if (small.kind === 'place' || small.kind === 'sos') {
      const members = this.heard.get(outing.id) ?? new Map<number, Heard>();
      const last = members.get(opened.from);
      // A time far ahead of this phone's clock counts as when it came (takenAt), so it never freezes them.
      const at = takenAt(small.at, now);
      if (!last || at > last.at) {
        members.set(opened.from, { place: { lat: small.lat, lon: small.lon, ...(small.acc !== undefined ? { acc: small.acc } : {}), ...('alt' in small && small.alt !== undefined ? { alt: small.alt } : {}) }, at, came: now, way, ...(snr !== undefined ? { snr } : {}), ...(small.battery !== undefined ? { battery: small.battery } : {}), });
        this.heard.set(outing.id, members);
        this.said.delete(`lost:${outing.id}:${opened.from}`);
      }
      if (small.kind === 'sos') this.sosCame(outing, opened.from, opened.count, { lat: small.lat, lon: small.lon }, at);
    } else if (small.kind === 'seen') {
      if (small.of === outing.me) {
        const mine = this.mySos.get(outing.id);
        if (mine) mine.seen = true;
      }
      // Whoever saw it, the others need not say it again.
      for (const s of this.sos) if (s.outing === outing.id && s.from === small.of) s.seen = true;
    } else if (small.kind === 'text') {
      const until = UNTIL.exec(small.text);
      if (until) {
        // More time, said only by the leader.
        const leader = outing.roster.find((m) => m.i === outing.leader && outing.leader !== '');
        if (leader && leader.m === opened.from) {
          const at = Number(until[1]) * 60_000;
          if (at > outing.until && at <= now + UNTIL_MOST) {
            this.all.set(outing.id, { ...outing, until: at });
            this.said.delete(`ending:${outing.id}`);
            this.kept();
          }
        }
        this.carryOn(outing, bytes, node, way, opened.from, now, small);
        this.changed();
        return;
      }
      const radio = RADIO.exec(small.text);
      if (radio) {
        this.radios.set(`${outing.id}:${opened.from}`, parseInt(radio[1], 16));
        this.carryOn(outing, bytes, node, way, opened.from, now, small);
        return;
      }
      if (small.text === HERE_NOWHERE) {
        // Heard, with no place: not lost; where they were last stays as it was.
        this.alive.set(`${outing.id}:${opened.from}`, now);
        this.said.delete(`lost:${outing.id}:${opened.from}`);
        this.carryOn(outing, bytes, node, way, opened.from, now, small);
        this.changed();
        return;
      }
      const fineBy = FINE_BY.exec(small.text);
      if (fineBy) {
        // Their timer, set or said again: kept, and watched here from now (watch). Said again, they
        // are fine, should this phone have said otherwise by itself.
        const key = `${outing.id}:${opened.from}`;
        const at = takenAt(small.at, now);
        if (at > (this.fineBy.get(key)?.at ?? 0)) {
          const by = Number(fineBy[1]) * 60_000;
          if (by > 0) this.fineBy.set(key, { outing: outing.id, from: opened.from, by, at });
          else this.fineBy.delete(key);
          this.lateCame(outing, opened.from, false, at);
        }
        this.carryOn(outing, bytes, node, way, opened.from, now, small);
        this.changed();
        return;
      }
      if (small.text === LATE || small.text === FINE) {
        this.lateCame(outing, opened.from, small.text === LATE, takenAt(small.at, now));
        this.carryOn(outing, bytes, node, way, opened.from, now, small);
        this.changed();
        return;
      }
      if (small.text === SOS_NOWHERE) {
        const last = this.heard.get(outing.id)?.get(opened.from);
        this.sosCame(outing, opened.from, opened.count, last ? { lat: last.place.lat, lon: last.place.lon } : null, small.at);
        this.carryOn(outing, bytes, node, way, opened.from, now, small);
        this.changed();
        return;
      }
      if (small.text === READY_ASK) this.alarm?.({ kind: 'ready', outing, name: this.nameOf(outing, opened.from) });
      this.texts.push({ outing: outing.id, from: opened.from, text: small.text, at: small.at });
      if (this.texts.length > 200) this.texts.shift();
      if (small.text !== READY_ASK && small.text !== READY_SAID) this.alarm?.({ kind: 'text', outing, name: this.nameOf(outing, opened.from), text: small.text });
    }
    this.carryOn(outing, bytes, node, way, opened.from, now, opened.small);
    this.changed();
  }

  // A member did not say I'm fine in time, or said it after: said to the owner once each (#129).
  private lateCame(outing: Outing, from: number, isLate: boolean, at: number) {
    const key = `${outing.id}:${from}`;
    const was = this.late.get(key) ?? { since: null, fine: 0 };
    if (isLate) {
      if (was.since !== null || at <= was.fine) return;
      this.late.set(key, { since: at, fine: was.fine });
      this.alarm?.({ kind: 'late', outing, name: this.nameOf(outing, from) });
    } else {
      if (at <= was.fine || (was.since !== null && at < was.since)) return;
      this.late.set(key, { since: null, fine: at });
      if (was.since !== null) this.alarm?.({ kind: 'fine', outing, name: this.nameOf(outing, from) });
    }
  }

  // A cry for help heard: said to the owner once, until seen.
  private sosCame(outing: Outing, from: number, count: number, place: Place | null, at: number) {
    const was = this.sos.find((s) => s.outing === outing.id && s.from === from && !s.seen);
    if (!was) {
      this.sos.push({ outing: outing.id, from, count, place, at, seen: false });
      this.alarm?.({ kind: 'sos', outing, name: this.nameOf(outing, from) });
    } else {
      was.count = count;
      if (place) was.place = place;
    }
  }

  // The leader's phone, and the base's, carry what they hear on to the other way; and a phone
  // with a radio carries onto LoRa what a member with none, beside it, sent it (no LoRa heard of them lately).
  private carryOn(outing: Outing, bytes: Uint8Array, node: number, way: 'lora' | 'net', from: number, now: number, small?: Small) {
    const loraKey = `${outing.id}:${from}`;
    if (way === 'lora') this.overLora.set(loraKey, now);
    else if (node === NET_NODE) this.overNet.set(loraKey, now);
    const neighbour = node === NEAR_NODE && !!this.ways?.radioUp?.() && now - (this.overLora.get(loraKey) ?? 0) > 2 * OUTING_LORA_EVERY;
    if (outing.leader === '' || outing.bridge || neighbour) this.carry(outing, bytes, way === 'net' ? 'lora' : 'net', from, small, now);
  }

  private carry(outing: Outing, bytes: Uint8Array, to: 'lora' | 'net', from: number, small?: Small, now = Date.now()) {
    const ways = this.ways;
    if (!ways) return;
    if (to === 'lora') {
      // Onto the air only while a member may hear it only there: one not heard through the internet
      // lately. A member's place at most once a round, as their own radio would send it; a cry for
      // help and its answer at their own level, a text at a text's.
      const others = outing.roster.filter((m) => m.m !== from && m.m !== outing.me);
      if (!others.some((m) => now - (this.overNet.get(`${outing.id}:${m.m}`) ?? 0) > CARRY_NET_FRESH)) return;
      const kind = small?.kind ?? 'place';
      if (kind === 'place') {
        const key = `${outing.id}:${from}`;
        if (now - (this.carried.get(key) ?? 0) < OUTING_LORA_EVERY) return;
        if (ways.sendSealed(bytes, 'place')) this.carried.set(key, now);
        return;
      }
      // A text that says something to the phones: an SOS with no place at an SOS's level; more
      // time and a member's radio at a place's, not paced with the member's places.
      const said = small?.kind === 'text' ? small.text : '';
      const level = said === SOS_NOWHERE || said === LATE || kind === 'sos' || kind === 'seen' ? 'sos' : UNTIL.test(said) || RADIO.test(said) || FINE_BY.test(said) || said === HERE_NOWHERE || said === FINE ? 'place' : kind === 'text' ? 'chat' : 'place';
      ways.sendSealed(bytes, level);
      return;
    }
    const s = toBase64Url(bytes);
    for (const member of outing.roster) {
      if (!member.i || member.m === from || !ways.isContact(member.i)) continue;
      // A place to a member not heard from lately goes each quarter of an hour, not each minute:
      // they may not read their queue on their server, which it would fill (as lib/live-place.ts).
      if ((small?.kind ?? 'place') === 'place') {
        const first = this.netFirst.get(member.i) ?? now;
        this.netFirst.set(member.i, first);
        const quiet = now - Math.max(first, this.answeredAt.get(member.i) ?? 0) > NET_QUIET_AFTER;
        if (quiet && now - (this.netLast.get(member.i) ?? 0) < NET_QUIET_EVERY) continue;
        this.netLast.set(member.i, now);
      }
      void ways.tell(member.i, { more: { outing: { o: outing.id, s } } }).catch(() => undefined);
    }
  }

  private seal(outing: Outing, small: Small): Uint8Array {
    const key: SmallKey = { key: fromBase64Url(outing.key), me: outing.me, count: outing.count, until: 0 };
    const bytes = sealSmall(key, small);
    this.all.set(outing.id, { ...outing, count: key.count });
    // Kept before it goes, so no number is sealed twice should Erevos stop.
    this.keep?.([...this.all.values()]);
    return bytes;
  }

  /** Sends one small packet of the outing, both ways: LoRa, and the internet to the members who are contacts. */
  private out(outing: Outing, small: Small, level: SmallLevel, lora = true, net = true): boolean {
    const ways = this.ways;
    if (!ways) return false;
    const bytes = this.seal(outing, small);
    this.keepMail(outing, bytes, small, outing.me, Date.now());
    const went = lora ? ways.sendSealed(bytes, level) : false;
    if (net) this.carry(this.all.get(outing.id)!, bytes, 'net', outing.me, small);
    return went;
  }

  /** Where this phone is now: it goes to each outing, over LoRa every few minutes, through the internet each minute. */
  moved(place: Place & { alt?: number; at: number }, now = Date.now()): void {
    this.here = place;
    const ways = this.ways;
    if (!ways) return;
    for (const outing of this.active(now)) {
      const sent = this.sent.get(outing.id) ?? { net: 0, lora: 0 };
      const lora = this.loraDue(sent, place, now);
      const net = now - sent.net >= OUTING_NET_EVERY;
      if (lora || net) {
        const battery = ways.battery?.();
        const small: Small = { kind: 'place', at: place.at, lat: place.lat, lon: place.lon, ...(place.alt !== undefined ? { alt: place.alt } : {}), ...(place.acc !== undefined ? { acc: place.acc } : {}), ...(battery !== undefined ? { battery } : {}), heard: this.heardMask(outing, now) };
        if (this.out(outing, small, 'place', lora, net) && lora) {
          sent.lora = now;
          sent.at = { lat: place.lat, lon: place.lon };
          sent.chance = ways.random?.() ?? Math.random();
        }
        // The radio keeps it too, to say when asked should this phone go quiet (the black box).
        if (lora) ways.tellRadio?.(place);
        if (net) sent.net = now;
        this.sent.set(outing.id, sent);
        this.sayRadio(outing, now);
      }
      this.sosAgain(outing, now);
    }
    // A cry for help not seen goes on after the end; more time is said again.
    for (const outing of this.open(now)) {
      if (outing.until <= now) this.sosAgain(outing, now);
      this.sayUntilAgain(outing, now);
    }
    this.publicAgain(now);
    this.watch(now);
  }

  // With no place found yet, "I am here" still goes, as often as a place would at the least: so
  // the others hear this phone, with no place, rather than take it for lost (#126).
  private hereNowhere(now: number) {
    if (this.here || !this.ways) return;
    for (const outing of this.active(now)) {
      const sent = this.sent.get(outing.id) ?? { net: 0, lora: 0 };
      const chance = sent.chance ?? 0.5;
      if (now - Math.max(sent.lora, sent.net) < ALIVE_EVERY * (1 - JITTER * chance)) continue;
      this.out(outing, { kind: 'text', at: now, text: HERE_NOWHERE }, 'place');
      this.sent.set(outing.id, { ...sent, net: now, lora: now, chance: this.ways.random?.() ?? Math.random() });
    }
  }

  // Whether a place goes over LoRa now: moved far enough and not too soon, or still for long.
  private loraDue(sent: { lora: number; at?: Place; chance?: number }, place: Place, now: number): boolean {
    if (!sent.lora || !sent.at) return true;
    const since = now - sent.lora;
    const chance = sent.chance ?? 0.5;
    // "I am here" never later than ALIVE_EVERY: its chance only brings it earlier, by up to a fifth.
    if (since >= ALIVE_EVERY * (1 - JITTER * chance)) return true;
    const far = Math.max(MOVE_METRES, 2 * (place.acc ?? 0));
    if (distanceTo(sent.at, place).metres < far) return false;
    const every = (this.ways?.air() ?? 0) >= BUSY_AIR ? MOVE_EVERY * 2 : MOVE_EVERY;
    return since >= every * (1 + JITTER * (2 * chance - 1));
  }

  /** Each quarter of a minute or so, with no new place: a cry for help goes on, and the end comes near. */
  tick(now = Date.now()): void {
    this.hereNowhere(now);
    for (const outing of this.open(now)) {
      this.sosAgain(outing, now);
      this.sayUntilAgain(outing, now);
    }
    this.publicAgain(now);
    this.watch(now);
  }

  // A member's bit in what a place says of whom the phone heard: by the order of their numbers.
  private bitOf(outing: Outing, number: number): number {
    const numbers = outing.roster.map((m) => m.m).sort((a, b) => a - b);
    const at = numbers.indexOf(number);
    return at < 40 ? at : -1;
  }

  // Whom this phone heard lately, any way, as bits.
  private heardMask(outing: Outing, now: number): number {
    let mask = 0;
    for (const [number, last] of this.heard.get(outing.id) ?? []) {
      const bit = this.bitOf(outing, number);
      if (bit >= 0 && number !== outing.me && now - last.came <= HEARD_RECENT) mask += 2 ** bit;
    }
    return mask;
  }

  // Keeps in the mailbox, on the leader's phone and the base's, what is of use later: texts, more
  // time, cries for help and that they were seen; never places, nor a member's radio.
  private keepMail(outing: Outing, bytes: Uint8Array, small: Small, from: number, now: number) {
    if (outing.leader !== '' && !outing.bridge) return;
    const text = small.kind === 'text' ? small.text : null;
    if (small.kind !== 'sos' && small.kind !== 'seen' && (text === null || RADIO.test(text) || text === HERE_NOWHERE)) return;
    let box = (this.mail.get(outing.id) ?? []).filter((m) => now - m.at <= MAIL_KEEP);
    // Seen: that cry for help is no longer said again.
    if (small.kind === 'seen') box = box.filter((m) => !(m.sos && m.from === small.of));
    const sos = small.kind === 'sos' || text === SOS_NOWHERE;
    const level: SmallLevel = sos || small.kind === 'seen' || text === LATE ? 'sos' : text !== null && (UNTIL.test(text) || FINE_BY.test(text) || text === FINE) ? 'place' : 'chat';
    // Of one member's cries for help, only the last.
    if (sos) box = box.filter((m) => !(m.sos && m.from === from));
    box.push({ bytes, level, at: now, from, sos });
    this.mail.set(outing.id, box.slice(-MAIL_MOST));
  }

  // A member heard over LoRa again after a quiet while: what the mailbox holds goes again, theirs
  // not, at most once each quiet while. Those that had it already drop it again (Seen).
  private mailTo(outing: Outing, from: number, now: number) {
    if (outing.leader !== '' && !outing.bridge) return;
    const key = `${outing.id}:${from}`;
    const last = this.overLora.get(key);
    if (last !== undefined && now - last <= MAIL_QUIET) return;
    if (now - (this.mailed.get(key) ?? 0) <= MAIL_QUIET) return;
    const box = (this.mail.get(outing.id) ?? []).filter((m) => now - m.at <= MAIL_KEEP && m.from !== from);
    if (box.length === 0) return;
    this.mailed.set(key, now);
    for (const m of box) this.ways?.sendSealed(m.bytes, m.level);
  }

  /**
   * Starts an SOS to all on the radios' open channel, beside the outing's own: plain, so any
   * Meshtastic app shows it, with where the phone is and the time, never a name; every five minutes
   * while this phone's own SOS of that outing lasts. Only when the owner asks, twice. False when
   * there is no radio, no such outing, or no own SOS in it.
   */
  startPublicSos(id: string, now = Date.now()): boolean {
    if (!this.all.has(id) || !this.mySos.has(id) || !this.ways?.sendPublic || !this.ways.radioUp?.()) return false;
    this.publicSos = { outing: id, last: 0 };
    this.publicHeard.length = 0;
    this.publicAgain(now);
    this.changed();
    return true;
  }

  /** Stops the SOS to all, and says so on the open channel. */
  stopPublicSos(now = Date.now()): void {
    if (!this.publicSos) return;
    this.publicSos = null;
    this.ways?.sendPublic?.(`SOS end ${hourOf(now)}`);
    this.changed();
  }

  /** Whether the SOS to all goes on, for an outing. */
  publicSosOf(id: string): boolean {
    return this.publicSos?.outing === id;
  }

  /** What came on the open channel while the SOS to all went: from anyone, unencrypted, newest last. */
  publicReplies(): { from: number; text: string; at: number }[] {
    return [...this.publicHeard];
  }

  /** A plain text on the open channel (lib/lora.ts onPublicText): kept only while the SOS to all goes. */
  publicCame(from: number, text: string, now = Date.now()): void {
    if (!this.publicSos) return;
    this.publicHeard.push({ from, text: text.slice(0, 240), at: now });
    if (this.publicHeard.length > 50) this.publicHeard.shift();
    this.changed();
  }

  private publicAgain(now: number) {
    const on = this.publicSos;
    if (!on) return;
    // It lives only with the own SOS, in an outing still open here: gone either, it ends, and says so.
    if (!this.mySos.has(on.outing) || !this.open(now).some((o) => o.id === on.outing)) {
      this.stopPublicSos(now);
      return;
    }
    if (now - on.last < PUBLIC_SOS_EVERY) return;
    const here = this.here;
    const where = here ? ` ${here.lat.toFixed(5)},${here.lon.toFixed(5)}` : '';
    if (this.ways?.sendPublic?.(`SOS${where} ${hourOf(now)}`)) on.last = now;
  }

  // The leader's more time, over LoRa again each round, a few times.
  private sayUntilAgain(outing: Outing, now: number) {
    const again = this.untilAgain.get(outing.id);
    if (!again || outing.leader !== '' || now - again.last < OUTING_LORA_EVERY) return;
    this.out(outing, { kind: 'text', at: now, text: `[until:${Math.floor(outing.until / 60_000)}]` }, 'place', true, false);
    if (again.left <= 1) this.untilAgain.delete(outing.id);
    else this.untilAgain.set(outing.id, { left: again.left - 1, last: now });
  }

  // Says this phone's own radio to the others, sealed, when it changes and now and then.
  private sayRadio(outing: Outing, now: number) {
    const node = this.ways?.radioNode?.() ?? 0;
    if (!node) return;
    const said = this.radioSaid.get(outing.id);
    if (said && said.node === node && now - said.at < RADIO_EVERY) return;
    this.radioSaid.set(outing.id, { node, at: now });
    this.out(outing, { kind: 'text', at: now, text: `[radio:${(node >>> 0).toString(16).padStart(8, '0')}]` }, 'place');
  }

  /**
   * Cries for help from this phone: where it is, now, then every half a minute until someone saw it.
   * With no place found yet it goes still, the others taking the last they had of this phone.
   * 'nowhere' then; false when there is no such outing.
   */
  sendSos(id: string, now = Date.now()): 'sent' | 'nowhere' | false {
    const outing = this.all.get(id);
    if (!outing) return false;
    this.mySos.set(id, { since: now, last: 0, times: 0, seen: false });
    this.sosAgain(outing, now);
    this.changed();
    return this.here ? 'sent' : 'nowhere';
  }

  /** Stops this phone's cry for help. */
  stopSos(id: string): void {
    this.mySos.delete(id);
    if (this.publicSos?.outing === id) this.stopPublicSos();
    this.changed();
  }

  /** This phone's cry for help in an outing: since when, whether someone saw it. */
  mySosOf(id: string): { since: number; seen: boolean } | null {
    const mine = this.mySos.get(id);
    return mine ? { since: mine.since, seen: mine.seen } : null;
  }

  private sosAgain(outing: Outing, now: number) {
    const mine = this.mySos.get(outing.id);
    const here = this.here;
    if (!mine || mine.seen) return;
    const every = mine.times < SOS_FAST ? SOS_EVERY : SOS_SLOW;
    if (now - mine.last < every) return;
    mine.last = now;
    mine.times += 1;
    const battery = this.ways?.battery?.();
    if (here) this.out(outing, { kind: 'sos', at: here.at, lat: here.lat, lon: here.lon, ...(here.acc !== undefined ? { acc: here.acc } : {}), ...(battery !== undefined ? { battery } : {}) }, 'sos');
    else this.out(outing, { kind: 'text', at: now, text: SOS_NOWHERE }, 'sos');
  }

  /** Says this phone saw a cry for help: so it stops. */
  sawSos(id: string, from: number): void {
    const outing = this.all.get(id);
    if (!outing) return;
    const sos = this.sos.find((s) => s.outing === id && s.from === from && !s.seen);
    if (!sos) return;
    sos.seen = true;
    this.out(outing, { kind: 'seen', of: from, count: sos.count }, 'sos');
    this.changed();
  }

  /** The cries for help heard, not seen yet. */
  sosHeard(id?: string): Sos[] {
    return this.sos.filter((s) => !s.seen && (id === undefined || s.outing === id));
  }

  /** A short text to the outing (160 letters at most). False when it did not go over LoRa. */
  say(id: string, text: string, now = Date.now()): boolean {
    const outing = this.all.get(id);
    const words = fitText(text);
    if (!outing || !words) return false;
    this.texts.push({ outing: id, from: outing.me, text: words, at: now });
    const went = this.out(outing, { kind: 'text', at: now, text: words }, 'chat');
    this.changed();
    return went;
  }

  /** The outing's texts, oldest first. */
  textsOf(id: string): OutingText[] {
    return this.texts.filter((x) => x.outing === id);
  }

  /** Who said Ready since the leader last asked. */
  ready(id: string): Set<number> {
    const texts = this.textsOf(id);
    const asked = texts.map((x) => x.text).lastIndexOf(READY_ASK);
    return new Set(texts.slice(asked + 1).filter((x) => x.text === READY_SAID).map((x) => x.from));
  }

  /** Each member and where they were last; `lost` when not heard for three rounds, `far` past the outing's distance. */
  members(id: string, now = Date.now()): { member: Member; heard: Heard | null; lost: boolean; far: boolean; metres: number | null; heardMe: number | null; nowhere: number | null; late: number | null }[] {
    const outing = this.all.get(id);
    if (!outing) return [];
    const heard = this.heard.get(id) ?? new Map<number, Heard>();
    const numbers = new Set([...outing.roster.map((m) => m.m), ...heard.keys()]);
    numbers.delete(outing.me);
    return [...numbers].map((m) => {
      const member = this.memberOf(outing, m) ?? { i: '', n: '', m };
      const last = heard.get(m) ?? null;
      const metres = last && this.here ? distanceTo(this.here, last.place).metres : null;
      // Heard since with no place: when, if after their last place (#126).
      const alive = this.alive.get(`${id}:${m}`);
      const nowhere = alive !== undefined && (!last || alive > last.came) ? alive : null;
      const since = nowhere ?? (last ? last.came : this.watching.get(id));
      const lost = since !== undefined && now - since > LOST_ROUNDS * ALIVE_EVERY;
      const far = outing.far > 0 && metres !== null && metres > outing.far;
      return { member, heard: last, lost, far, metres, heardMe: this.heardMe.get(`${id}:${m}`) ?? null, nowhere, late: this.late.get(`${id}:${m}`)?.since ?? null };
    });
  }

  /** Says once each member newly lost or far, and the end near. */
  private watch(now: number) {
    this.checkWatch(now);
    // The others' timers, watched here: one whose time went by with no word from their phone, not
    // even that they are late, is said late by this phone itself.
    for (const [key, due] of this.fineBy) {
      const outing = this.all.get(due.outing);
      if (!outing || outing.state !== 'in' || now > outing.until) {
        this.fineBy.delete(key);
        continue;
      }
      if (now >= due.by + FINE_BY_GRACE) this.lateCame(outing, due.from, true, due.by);
    }
    for (const outing of this.active(now)) {
      if (!this.watching.has(outing.id)) this.watching.set(outing.id, now);
      const ending = `ending:${outing.id}`;
      if (outing.until - now <= ENDING_WARN && !this.said.has(ending)) {
        this.said.add(ending);
        this.alarm?.({ kind: 'ending', outing, name: '' });
      }
      for (const { member, lost, far } of this.members(outing.id, now)) {
        for (const [kind, on] of [['lost', lost], ['far', far]] as const) {
          const said = `${kind}:${outing.id}:${member.m}`;
          if (on && !this.said.has(said)) {
            this.said.add(said);
            this.alarm?.({ kind, outing, name: this.nameOf(outing, member.m) });
          } else if (!on) this.said.delete(said);
        }
      }
    }
  }

  /** I'm fine on a timer (#129): every so many minutes, or off (0). Turned off or changed while late, the others are told this phone is fine. */
  setCheck(id: string, minutes: number, now = Date.now()): void {
    const outing = this.all.get(id);
    if (!outing) return;
    const wasLate = !!outing.check?.late;
    const every = Math.round(minutes) * 60_000;
    this.all.set(id, { ...outing, check: every > 0 ? { every, due: now + every } : undefined });
    this.said.delete(`check:${id}`);
    this.kept();
    if (wasLate) this.out(this.all.get(id)!, { kind: 'text', at: now, text: FINE }, 'place');
    // By when it is said next, for the others' phones to watch by themselves (FINE_BY); 0, no longer.
    if (every > 0 || outing.check) this.out(this.all.get(id)!, { kind: 'text', at: now, text: `[fine-by:${every > 0 ? Math.ceil((now + every) / 60_000) : 0}]` }, 'place');
  }

  /** The owner says I'm fine: the timer begins again; when the others were told otherwise, they are told so. */
  imFine(id: string, now = Date.now()): void {
    const outing = this.all.get(id);
    if (!outing?.check) return;
    this.setCheck(id, outing.check.every / 60_000, now);
  }

  /** This phone's I'm fine timer in an outing: how often (minutes), by when, and whether the others were told it was not said. */
  checkOf(id: string): { minutes: number; due: number; late: boolean } | null {
    const check = this.all.get(id)?.check;
    return check ? { minutes: check.every / 60_000, due: check.due, late: !!check.late } : null;
  }

  // The timer: the owner asked a while before; not said by then, the others told by themselves, with
  // where this phone is (or the last place they had), at an SOS's level, a few rounds.
  private checkWatch(now: number) {
    for (const outing of this.active(now)) {
      const check = outing.check;
      if (!check) continue;
      const asked = `check:${outing.id}`;
      if (!check.late && now >= check.due - CHECK_WARN && !this.said.has(asked)) {
        this.said.add(asked);
        this.alarm?.({ kind: 'check', outing, name: '' });
      }
      if (now < check.due) continue;
      const late = check.late ?? { last: 0, times: 0 };
      if (late.times >= LATE_TIMES || (late.times > 0 && now - late.last < OUTING_LORA_EVERY)) continue;
      this.all.set(outing.id, { ...outing, check: { ...check, late: { last: now, times: late.times + 1 } } });
      this.keep?.([...this.all.values()]);
      const here = this.here;
      if (here) {
        const battery = this.ways?.battery?.();
        this.out(this.all.get(outing.id)!, { kind: 'place', at: here.at, lat: here.lat, lon: here.lon, ...(here.alt !== undefined ? { alt: here.alt } : {}), ...(here.acc !== undefined ? { acc: here.acc } : {}), ...(battery !== undefined ? { battery } : {}), heard: this.heardMask(outing, now) }, 'sos');
      }
      this.out(this.all.get(outing.id)!, { kind: 'text', at: now, text: LATE }, 'sos');
      if (late.times === 0) this.alarm?.({ kind: 'unchecked', outing, name: '' });
      this.changed();
    }
  }

  herePlace(): (Place & { alt?: number; at: number }) | null {
    return this.here;
  }

  /** Whether a member said their own radio, so it can be asked (askRadio). */
  hasRadio(id: string, number: number): boolean {
    return this.radios.has(`${id}:${number}`);
  }

  /**
   * Asks a member's own radio, as they said it, on the outing's channel, where it is: what their
   * phone last told it, or its GPS found, should their phone have gone quiet (the black box).
   * 'newer' when it said a place newer than what came from their phone, taken with the time of its
   * fix; 'older' when what it said was not newer, or had no time; null when nothing answered.
   */
  async askRadio(id: string, number: number, now = Date.now()): Promise<'newer' | 'older' | null> {
    const outing = this.all.get(id);
    const node = this.radios.get(`${id}:${number}`);
    if (!outing || node === undefined || !this.ways?.askRadio) return null;
    const place = await this.ways.askRadio(node, outing);
    if (!place) return null;
    const members = this.heard.get(id) ?? new Map<number, Heard>();
    const last = members.get(number);
    // Taken only with the time of its fix, and when newer than what came from their phone.
    if (!place.at || place.at > now + 60_000 || (last && place.at <= last.at)) return 'older';
    members.set(number, { place: { lat: place.lat, lon: place.lon, ...(place.alt !== undefined ? { alt: place.alt } : {}) }, at: place.at, came: now, way: 'radio', node, ...(last?.battery !== undefined ? { battery: last.battery } : {}) });
    this.heard.set(id, members);
    this.changed();
    return 'newer';
  }
}

/** The name of an outing's channel on the radios (11 letters at most), and its key: both made from the outing's key. */
export function outingChannelOf(key: string): { name: string; psk: Uint8Array } {
  const bytes = fromBase64Url(key);
  const name = 'Ev' + Array.from(hmac(sha256, bytes, utf8Encode('erevos outing channel name')).subarray(0, 5), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 9);
  return { name, psk: hmac(sha256, bytes, utf8Encode('erevos outing channel key')) };
}
/** How every outing's channel name starts. */
export const OUTING_CHANNEL = 'Ev';

/** The app's outings. */
export const outings = new Outings();
