// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { fromBase64Url, randomBytes, toBase64Url, utf8Encode } from './crypto';
import type { Extra } from './e2e';
import { distanceTo } from './live-place';
import type { Place } from './chat-parts';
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
  | { o: string; end: true };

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
};

/** Where a member was last, and how it came. */
export type Heard = { place: Place & { alt?: number }; at: number; came: number; way: 'lora' | 'net' | 'radio'; snr?: number; battery?: number; node?: number };

/** A cry for help heard: from whom, where, when, and whether this phone said it saw it. */
export type Sos = { outing: string; from: number; count: number; place: Place; at: number; seen: boolean };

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
  /** How much of the hour's air the radio used (0 to 1), and its battery. */
  air(): number;
  /** Whether a LoRa radio is linked now. */
  radioUp?(): boolean;
  battery?(): number | undefined;
  /** Tells this phone's radio where the phone is, to keep (the black box). */
  tellRadio?(place: Place & { alt?: number; at: number }): void;
  /** Asks a member's radio, on the outing's channel, where it is: what it was last told. */
  askRadio?(node: number, outing: Outing): Promise<(Place & { alt?: number; at: number }) | null>;
};

/** The node a small packet came from when it came through the internet, or from a phone nearby, not a radio. */
export const NET_NODE = 0;
export const NEAR_NODE = 1;
/** How often where this phone is goes over LoRa, and through the internet, in an outing (ms). */
export const OUTING_LORA_EVERY = 3 * 60_000;
export const OUTING_NET_EVERY = 60_000;
/** Half of the air used: places go half as often. */
const BUSY_AIR = 0.5;
/** How often an SOS goes again until seen, and how many times at that pace before it slows. */
export const SOS_EVERY = 30_000;
const SOS_FAST = 20;
const SOS_SLOW = 2 * 60_000;
/** Rounds missed before a member is said lost. */
export const LOST_ROUNDS = 3;
/** Texts that say something to the outing's phones rather than to the people: Ready? and Ready. */
export const READY_ASK = '[ready?]';
export const READY_SAID = '[ready]';
/** The quick replies offered. */
export const QUICK = ["I'm fine", 'Wait for me', 'Going back', 'I need help', 'Here'] as const;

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
    const members = (i.members as { i?: unknown; n?: unknown }[]).filter((m) => m && isIdentity(m.i) && isName(m.n)).map((m) => ({ i: m.i as string, n: m.n as string }));
    const maps = (i.maps as unknown[]).filter((m): m is string => typeof m === 'string' && /^[a-z0-9-]{1,40}$/.test(m));
    const far = typeof i.far === 'number' && Number.isFinite(i.far) && i.far >= 0 && i.far < 1e6 ? Math.round(i.far) : 0;
    return { o, invite: { name: i.name, key: i.key, until: i.until, members, maps, far } };
  }
  if (isNumber(v.join)) return { o, join: v.join };
  if (v.no === true) return { o, no: true };
  if (Array.isArray(v.roster) && v.roster.length <= 33 && isTime(v.until)) {
    const roster = (v.roster as { i?: unknown; n?: unknown; m?: unknown }[]).filter((m) => m && (m.i === '' || isIdentity(m.i)) && isName(m.n) && isNumber(m.m)).map((m) => ({ i: m.i as string, n: m.n as string, m: m.m as number }));
    return { o, roster, until: v.until };
  }
  if (typeof v.s === 'string' && v.s.length <= 400 && /^[A-Za-z0-9_-]+$/.test(v.s)) return { o, s: v.s };
  if (v.end === true) return { o, end: true };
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
export class Outings {
  private readonly all = new Map<string, Outing>();
  private readonly heard = new Map<string, Map<number, Heard>>();
  private readonly sos: Sos[] = [];
  private readonly texts: OutingText[] = [];
  private readonly sent = new Map<string, { net: number; lora: number }>();
  // When each member was last heard over LoRa, by outing and number.
  private readonly overLora = new Map<string, number>();
  // This phone's own cries for help: the outing, and when it last went.
  private mySos = new Map<string, { since: number; last: number; times: number; seen: boolean }>();
  private readonly listeners = new Set<() => void>();
  private ways: OutingWays | null = null;
  private here: (Place & { alt?: number; at: number }) | null = null;
  /** Keeps the outings when they change: given while a space is open (lib/outing-run.ts). */
  keep: ((all: Outing[]) => void) | null = null;
  /** Says a member lost, far, a cry for help or a text, to the owner (a notice). */
  alarm: ((what: { kind: 'lost' | 'far' | 'sos' | 'text' | 'ready'; outing: Outing; name: string; text?: string }) => void) | null = null;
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
      // should Erevos have stopped after sealing and before keeping.
      if (outing.state !== 'ended' && outing.until > now) this.all.set(outing.id, { ...outing, count: outing.count + 64 });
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
    this.mySos.clear();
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
    await this.sendRoster(next);
  }

  /** Ends an outing here; the leader's ends it for all. */
  async end(id: string): Promise<void> {
    const outing = this.all.get(id);
    if (!outing) return;
    this.all.delete(id);
    this.heard.delete(id);
    this.mySos.delete(id);
    this.kept();
    if (outing.leader === '') for (const member of outing.roster) if (member.i) await this.ways?.tell(member.i, { more: { outing: { o: id, end: true } } }).catch(() => undefined);
  }

  /** Whether this phone carries between LoRa and the internet for an outing. */
  setBridge(id: string, on: boolean): void {
    const outing = this.all.get(id);
    if (!outing) return;
    this.all.set(id, { ...outing, bridge: on || undefined });
    this.kept();
  }

  /** What an outing's message carried, from a contact. */
  came(identity: string, signal: OutingSignal, nearby = false): void {
    const node = nearby ? NEAR_NODE : NET_NODE;
    const outing = this.all.get(signal.o);
    if ('invite' in signal) {
      if (outing) return;
      const me = randomNumber();
      this.all.set(signal.o, { id: signal.o, name: signal.invite.name, key: signal.invite.key, me, count: 0, leader: identity, until: signal.invite.until, invited: signal.invite.members, roster: [], maps: signal.invite.maps, far: signal.invite.far, state: 'invited' });
      this.kept();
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
    // From here on, only the leader speaks for the outing.
    if (identity !== outing.leader) {
      if ('s' in signal) this.ways?.takeIn(fromBase64Url(signal.s), node);
      return;
    }
    if ('roster' in signal) {
      // The leader's own entry has no identity in the roster: it is theirs.
      const roster = signal.roster.map((m) => (m.i === '' ? { ...m, i: identity } : m));
      this.all.set(outing.id, { ...outing, roster, until: signal.until });
      this.kept();
    } else if ('end' in signal) {
      this.all.delete(outing.id);
      this.heard.delete(outing.id);
      this.kept();
    } else if ('s' in signal) {
      this.ways?.takeIn(fromBase64Url(signal.s), node);
    }
  }

  /** The keys to open small packets with (lib/small-way.ts addKeys). */
  keys(): { key: Uint8Array; of: string }[] {
    return this.active().map((o) => ({ key: fromBase64Url(o.key), of: o.id }));
  }

  /** A member's name, by their number; their identity, if a contact. */
  memberOf(outing: Outing, number: number): Member | null {
    return outing.roster.find((m) => m.m === number) ?? null;
  }

  nameOf(outing: Outing, number: number, nameOfContact: (identity: string) => string = () => ''): string {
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
    if (small.kind === 'place' || small.kind === 'sos') {
      const members = this.heard.get(outing.id) ?? new Map<number, Heard>();
      const last = members.get(opened.from);
      if (!last || small.at > last.at) {
        members.set(opened.from, { place: { lat: small.lat, lon: small.lon, ...(small.acc !== undefined ? { acc: small.acc } : {}), ...('alt' in small && small.alt !== undefined ? { alt: small.alt } : {}) }, at: small.at, came: now, way, ...(snr !== undefined ? { snr } : {}), ...(small.battery !== undefined ? { battery: small.battery } : {}), ...(way === 'lora' ? { node } : last?.node !== undefined ? { node: last.node } : {}) });
        this.heard.set(outing.id, members);
        this.said.delete(`lost:${outing.id}:${opened.from}`);
      }
      if (small.kind === 'sos') {
        const was = this.sos.find((s) => s.outing === outing.id && s.from === opened.from && !s.seen);
        if (!was) {
          this.sos.push({ outing: outing.id, from: opened.from, count: opened.count, place: { lat: small.lat, lon: small.lon }, at: small.at, seen: false });
          this.alarm?.({ kind: 'sos', outing, name: this.nameOf(outing, opened.from) });
        } else was.count = opened.count;
      }
    } else if (small.kind === 'seen') {
      if (small.of === outing.me) {
        const mine = this.mySos.get(outing.id);
        if (mine) mine.seen = true;
      }
      // Whoever saw it, the others need not say it again.
      for (const s of this.sos) if (s.outing === outing.id && s.from === small.of) s.seen = true;
    } else if (small.kind === 'text') {
      if (small.text === READY_ASK) this.alarm?.({ kind: 'ready', outing, name: this.nameOf(outing, opened.from) });
      this.texts.push({ outing: outing.id, from: opened.from, text: small.text, at: small.at });
      if (this.texts.length > 200) this.texts.shift();
      if (small.text !== READY_ASK && small.text !== READY_SAID) this.alarm?.({ kind: 'text', outing, name: this.nameOf(outing, opened.from), text: small.text });
    }
    // The leader's phone, and the base's, carry what they hear on to the other way; and a phone
    // with a radio carries onto LoRa what a member with none, beside it, sent it (no LoRa heard of them lately).
    const loraKey = `${outing.id}:${opened.from}`;
    if (way === 'lora') this.overLora.set(loraKey, now);
    const neighbour = node === NEAR_NODE && !!this.ways?.radioUp?.() && now - (this.overLora.get(loraKey) ?? 0) > 2 * OUTING_LORA_EVERY;
    if (outing.leader === '' || outing.bridge || neighbour) this.carry(outing, bytes, way === 'net' ? 'lora' : 'net', opened.from);
    this.changed();
  }

  private carry(outing: Outing, bytes: Uint8Array, to: 'lora' | 'net', from: number) {
    const ways = this.ways;
    if (!ways) return;
    if (to === 'lora') {
      ways.sendSealed(bytes, 'place');
      return;
    }
    const s = toBase64Url(bytes);
    for (const member of outing.roster) {
      if (!member.i || member.m === from || !ways.isContact(member.i)) continue;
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
    const went = lora ? ways.sendSealed(bytes, level) : false;
    if (net) this.carry(this.all.get(outing.id)!, bytes, 'net', outing.me);
    return went;
  }

  /** Where this phone is now: it goes to each outing, over LoRa every few minutes, through the internet each minute. */
  moved(place: Place & { alt?: number; at: number }, now = Date.now()): void {
    this.here = place;
    const ways = this.ways;
    if (!ways) return;
    for (const outing of this.active(now)) {
      const sent = this.sent.get(outing.id) ?? { net: 0, lora: 0 };
      const every = ways.air() >= BUSY_AIR ? OUTING_LORA_EVERY * 2 : OUTING_LORA_EVERY;
      const lora = now - sent.lora >= every;
      const net = now - sent.net >= OUTING_NET_EVERY;
      if (lora || net) {
        const battery = ways.battery?.();
        const small: Small = { kind: 'place', at: place.at, lat: place.lat, lon: place.lon, ...(place.alt !== undefined ? { alt: place.alt } : {}), ...(place.acc !== undefined ? { acc: place.acc } : {}), ...(battery !== undefined ? { battery } : {}) };
        if (this.out(outing, small, 'place', lora, net) && lora) sent.lora = now;
        // The radio keeps it too, to say when asked should this phone go quiet (the black box).
        if (lora) ways.tellRadio?.(place);
        if (net) sent.net = now;
        this.sent.set(outing.id, sent);
      }
      this.sosAgain(outing, now);
    }
    this.watch(now);
  }

  /** Cries for help from this phone: where it is, now, then every half a minute until someone saw it. */
  sendSos(id: string, now = Date.now()): boolean {
    const outing = this.all.get(id);
    if (!outing || !this.here) return false;
    this.mySos.set(id, { since: now, last: 0, times: 0, seen: false });
    this.sosAgain(outing, now);
    this.changed();
    return true;
  }

  /** Stops this phone's cry for help. */
  stopSos(id: string): void {
    this.mySos.delete(id);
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
    if (!mine || mine.seen || !here) return;
    const every = mine.times < SOS_FAST ? SOS_EVERY : SOS_SLOW;
    if (now - mine.last < every) return;
    mine.last = now;
    mine.times += 1;
    const battery = this.ways?.battery?.();
    this.out(outing, { kind: 'sos', at: here.at, lat: here.lat, lon: here.lon, ...(here.acc !== undefined ? { acc: here.acc } : {}), ...(battery !== undefined ? { battery } : {}) }, 'sos');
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
  members(id: string, now = Date.now()): { member: Member; heard: Heard | null; lost: boolean; far: boolean; metres: number | null }[] {
    const outing = this.all.get(id);
    if (!outing) return [];
    const heard = this.heard.get(id) ?? new Map<number, Heard>();
    const numbers = new Set([...outing.roster.map((m) => m.m), ...heard.keys()]);
    numbers.delete(outing.me);
    return [...numbers].map((m) => {
      const member = this.memberOf(outing, m) ?? { i: '', n: '', m };
      const last = heard.get(m) ?? null;
      const metres = last && this.here ? distanceTo(this.here, last.place).metres : null;
      const lost = !!last && now - last.came > LOST_ROUNDS * OUTING_LORA_EVERY * 2;
      const far = outing.far > 0 && metres !== null && metres > outing.far;
      return { member, heard: last, lost, far, metres };
    });
  }

  /** Says once each member newly lost or far. */
  private watch(now: number) {
    for (const outing of this.active(now)) {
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

  herePlace(): (Place & { alt?: number; at: number }) | null {
    return this.here;
  }

  /**
   * Asks a member's radio where it is, on the outing's channel: what their phone last told it, or
   * its GPS found, should their phone have gone quiet (the black box). Whether an answer came.
   */
  async askRadio(id: string, number: number, now = Date.now()): Promise<boolean> {
    const outing = this.all.get(id);
    const node = this.heard.get(id)?.get(number)?.node;
    if (!outing || node === undefined || !this.ways?.askRadio) return false;
    const place = await this.ways.askRadio(node, outing);
    if (!place) return false;
    const members = this.heard.get(id) ?? new Map<number, Heard>();
    const last = members.get(number);
    // Taken only when newer than what came from their phone.
    if (last && place.at <= last.at) return true;
    members.set(number, { place: { lat: place.lat, lon: place.lon, ...(place.alt !== undefined ? { alt: place.alt } : {}) }, at: place.at || now, came: now, way: 'radio', node, ...(last?.battery !== undefined ? { battery: last.battery } : {}) });
    this.heard.set(id, members);
    this.changed();
    return true;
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
