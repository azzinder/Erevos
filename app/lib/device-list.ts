// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { isRelay, isRelayKey, type ListPq, type OwnList } from '../lock/e2e-data';
import * as core from './core';
import { fromBase64, fromBase64Url, randomBytes, toBase64Url, toHex, utf8Decode, utf8Encode } from './crypto';
import { withSecret } from './wipe';

// The account's device list (docs/multi-device.md): the endpoint of each of its linked devices, a
// core account the device made for itself, by its bundle, signed by the account's own identity key
// (lib/core.ts accountSign). The phone that holds the account (the primary) alone signs it, again
// each time a device says its endpoint, is unlinked or is gone, each time with a higher `n`. The
// account's own devices take it from the phone, over their links (lib/devices.ts), and contacts
// inside their conversation with the account (lib/e2e.ts), to write to each endpoint it names.
//
// Its body is JSON in one form only, keys in a fixed order and the endpoints sorted by identity, so
// the same list is always the same bytes, and a body in any other form is refused. It names no
// device and says nothing of one but its endpoint's bundle and what it takes (`f`). With PAD_LIST it
// always names MAX_LISTED endpoints: the places no device takes hold endpoints made only for the
// list, whose secrets are thrown away at once, so the list does not say how many devices there are.
// Only the primary knows which are its devices' (E2EData.list, `real`), and tells its own devices.
// Each list keeps the filling endpoints of the one before, but one for each device that takes a
// place, so linking a device and unlinking one look the same in it: an endpoint goes, another comes.

/** The most endpoints one list names: as many devices as an account links. */
export const MAX_LISTED = 4;

/** Whether every list names MAX_LISTED endpoints, the places no device takes filled with endpoints made only for it. */
export const PAD_LIST = true;

/** What the account signs a list as (lib/core.ts accountSign). */
export const LIST_CONTEXT = 'devices';

// What each endpoint takes from contacts directly (1 messages, 2 calls, 4 a group's): messages, as
// contacts write to each endpoint. The places no device takes say the same, and so does a device of
// the version before, which says no key for contacts and takes nothing from them: it reads where a
// place no device takes does (lib/devices.ts routeList), so no entry says it is a device.
const FLAGS = 1;
// A bundle is about 1800 characters, and a list's body about four of them.
const MAX_BUNDLE = 4096;
const MAX_BODY = 24 * 1024;

/** One endpoint as a list names it: its identity (hex), its bundle (base64url), and what it takes. */
export type Entry = { i: string; b: string; f: number };

/** What a list says: whose it is (the account's identity, hex), which it is (`n`, higher each time), and the endpoints. */
export type Body = { a: string; n: number; d: Entry[] };

/** Where an endpoint reads: its queue's sender id (hex), its relay, that relay's key (base64url, or empty), and the key what is sent it is sealed with for the relay (base64url, lib/sealed-packet.ts): as a contact is given it, theirs alone; as the primary keeps it, what each contact's is drawn from (entryKey). */
export type Route = { s: string; relay: string; rk: string; pk?: string };

/** A list as it travels: its body and the account's signature of it, base64url, and, not signed, where each endpoint reads (by identity). */
export type DeviceList = { b: string; s: string; r?: Record<string, Route> };

const isText = (v: unknown): v is string => typeof v === 'string';
const isHex = (v: unknown, length: number): v is string => isText(v) && v.length === length && /^[0-9a-f]+$/.test(v);
const isBase64Url = (v: unknown, most: number): v is string => isText(v) && v.length > 0 && v.length <= most && /^[A-Za-z0-9_-]+$/.test(v);
const isFlags = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 255;
const byIdentity = (x: Entry, y: Entry) => (x.i < y.i ? -1 : x.i > y.i ? 1 : 0);

/** A list's body as the account signs it: its keys in their order, the endpoints sorted by identity. */
export function bodyBytes({ a, n, d }: Body): Uint8Array {
  const sorted = [...d].sort(byIdentity).map(({ i, b, f }) => ({ i, b, f }));
  return utf8Encode(JSON.stringify({ t: 'erevos devices', v: 1, a, n, d: sorted }));
}

/** What a list's body says: null when it is not one, or not in the one form the account signs. */
export function readBody(bytes: Uint8Array): Body | null {
  let value: unknown;
  try {
    value = JSON.parse(utf8Decode(bytes));
  } catch {
    return null;
  }
  const v = (value ?? {}) as Partial<Record<'t' | 'v' | 'a' | 'n' | 'd', unknown>>;
  if (v.t !== 'erevos devices' || v.v !== 1 || !isHex(v.a, 64) || !Number.isSafeInteger(v.n) || (v.n as number) <= 0 || !Array.isArray(v.d)) return null;
  const d: Entry[] = [];
  for (const e of v.d as unknown[]) {
    const entry = (e ?? {}) as Partial<Record<keyof Entry, unknown>>;
    if (!isHex(entry.i, 64) || !isBase64Url(entry.b, MAX_BUNDLE) || !isFlags(entry.f)) return null;
    d.push({ i: entry.i, b: entry.b, f: entry.f });
  }
  const body = { a: v.a, n: v.n as number, d };
  // Any other form of the same list, its keys in another order, more of them, or its endpoints not sorted, is not taken.
  const again = bodyBytes(body);
  return again.length === bytes.length && again.every((byte, at) => byte === bytes[at]) ? body : null;
}

/** The body of a list as it travels or is kept, or null. */
export function bodyOf(list: Pick<DeviceList, 'b'>): Body | null {
  return readBody(fromBase64Url(list.b));
}

/**
 * Whether a contact's newer list replaced an endpoint of the one held before (#187): they linked a
 * device, unlinked one, or one said a new endpoint. The list is padded (PAD_LIST), so which of these
 * it was is not known, only that one happened. No list held before (a first one, or after a
 * backup) is no change: there is nothing to compare with.
 */
export function devicesChanged(held: Pick<DeviceList, 'b'> | undefined, next: Body): boolean {
  const before = held ? bodyOf(held) : null;
  if (!before) return false;
  const was = new Set(before.d.map((e) => e.i));
  return next.d.some((e) => !was.has(e.i)) || before.d.length !== next.d.length;
}

/** How much later than this phone first heard a contact speak of devices their first list must be signed to count as a device linked since (#187): room for clocks that differ. */
export const FIRST_LIST_AFTER = 5 * 60_000;

/**
 * Whether a contact's first list here is a first device linked since this phone knew them (#187),
 * and not the list they already had when the chat began: a contact who has devices gives the list
 * in a message of its own, after their first one, so «no list held» alone does not tell. A list's
 * `n` is at least the clock it was signed at (nextN), so one signed well after `knownAt`, when this
 * phone first heard them speak of devices, was made since; one signed before, or with no `knownAt`
 * (a contact from before this was kept), is no change.
 */
export function firstListIsNew(knownAt: number | undefined, n: number): boolean {
  return knownAt !== undefined && n > knownAt + FIRST_LIST_AFTER;
}

/**
 * When this phone first heard a contact speak of devices, for firstListIsNew: `now` the first time
 * they do, and also for a contact from before this was kept (they speak of devices, hold no time
 * and no list yet), so that the first device they link after the update is still seen (FABLE! φ1).
 * A device they had already then is signed before `now`, and is no change. Kept as it is otherwise.
 */
export function knownSince(contact: { dv?: number; dvAt?: number; list?: unknown }, now: number): number | undefined {
  return contact.dv === undefined || (contact.dvAt === undefined && !contact.list) ? now : contact.dvAt;
}

/**
 * The contacts with those from before this was kept measured from `now` on: each that speaks of
 * devices and holds neither a time nor a list is given `now`. Done once when the chats open after
 * the update and kept, not at their next message: one who is quiet, links a device and then writes
 * brings the list in that first message, and it must find the time already there (FABLE! φ1b).
 * Null when none needed it.
 */
export function stampKnown<T extends { dv?: number; dvAt?: number; list?: unknown }>(contacts: T[], now: number): T[] | null {
  let any = false;
  const next = contacts.map((c) => {
    if (c.dv === undefined || c.dvAt !== undefined || c.list) return c;
    any = true;
    return { ...c, dvAt: now };
  });
  return any ? next : null;
}

/** The `n` of the list after one whose `n` was `held`: later than it, and than any signed before now. */
export function nextN(held: number, now = Date.now()): number {
  return Math.max(held + 1, now);
}

/** Signs a list with the account's key (`sign`, as lib/e2e.ts E2E.sign). */
export async function signList(sign: (context: string, message: Uint8Array) => Promise<Uint8Array>, body: Body): Promise<DeviceList> {
  const bytes = bodyBytes(body);
  return { b: toBase64Url(bytes), s: toBase64Url(await sign(LIST_CONTEXT, bytes)) };
}

/**
 * Checks a list against the bundle of the account it should be of (`identity`, hex), a bundle that
 * came from inside a conversation with that identity: the bundle's key signed it and is that
 * identity's, the list says it is that account's, and it is later than the one held (`held`, its
 * `n`); each endpoint's bundle holds and names it, none is the account's, none is named twice, and
 * there are at most MAX_LISTED. Returns what it says, 'same' for the one held, or null.
 */
export async function verifyList(bundle: Uint8Array, identity: string, list: Pick<DeviceList, 'b' | 's'>, held = 0): Promise<Body | 'same' | null> {
  const bytes = fromBase64Url(list.b);
  const signer = await core.bundleVerify(bundle, LIST_CONTEXT, bytes, fromBase64Url(list.s));
  if (!signer || toHex(signer) !== identity) return null;
  const body = readBody(bytes);
  if (!body || body.a !== identity || body.n < held) return null;
  if (body.n === held) return 'same';
  if (body.d.length > MAX_LISTED) return null;
  const named = new Set<string>();
  for (const { i, b } of body.d) {
    if (i === identity || named.has(i)) return null;
    named.add(i);
    const of = await core.bundleIdentity(fromBase64Url(b)).then(toHex, () => '');
    if (of !== i) return null;
  }
  return body;
}

// An endpoint made only to fill a place in the list: its secret is thrown away at once, so no one
// ever reads what is written to it.
async function filler(): Promise<Entry> {
  const account = await core.newAccount();
  const [identity, bundle] = await withSecret(account, () => Promise.all([core.accountIdentity(account), core.accountBundle(account)]));
  return { i: toHex(identity), b: toBase64Url(bundle), f: FLAGS };
}

// The entries in an order of chance.
function shuffled(entries: Entry[]): Entry[] {
  const out = [...entries];
  for (let at = out.length - 1; at > 0; at--) {
    const view = new DataView(randomBytes(4).buffer);
    const other = view.getUint32(0) % (at + 1);
    [out[at], out[other]] = [out[other], out[at]];
  }
  return out;
}

/**
 * The account's next list, after the one it signed last (`held`, or null), naming the endpoints of
 * `devices` (at most MAX_LISTED), each as taking messages. With `pad`, the places left hold the
 * filling endpoints of the list before, those a device now takes left out at random, and new ones
 * for the rest. Its `n` is later than any a contact says it holds (`after`), as a phone put back
 * from a backup may hold an older list than they do.
 */
export async function nextList(
  account: string,
  devices: { id: string; bundle: string }[],
  held: OwnList | null,
  { now = Date.now(), pad = PAD_LIST, after = 0 }: { now?: number; pad?: boolean; after?: number } = {},
): Promise<Body> {
  const real: Entry[] = devices.slice(0, MAX_LISTED).map(({ id, bundle }) => ({ i: id, b: bundle, f: FLAGS }));
  const taken = new Set(real.map((e) => e.i));
  const before = held ? bodyOf(held) : null;
  const filling = pad && before?.a === account ? before.d.filter((e) => !held!.real.includes(e.i) && !taken.has(e.i)) : [];
  const d = [...real, ...shuffled(filling).slice(0, MAX_LISTED - real.length).map((e) => ({ ...e, f: FLAGS }))];
  while (pad && d.length < MAX_LISTED) d.push(await filler());
  return { a: account, n: nextN(Math.max(held?.n ?? 0, after), now), d: d.sort(byIdentity) };
}

/** Whether a list says of each endpoint what this version's lists say it takes: one that does not, as one that said a device of the version before takes nothing, is signed again. */
export function flagsHold(list: Pick<DeviceList, 'b'>): boolean {
  return bodyOf(list)?.d.every((e) => e.f === FLAGS) ?? false;
}

/** A list as said, its shape checked (not its signature): null when it is not one. Where its endpoints read is left out where it is not that. */
export function checkedList(value: unknown): DeviceList | null {
  const v = (value ?? {}) as Partial<Record<keyof DeviceList, unknown>>;
  if (!isBase64Url(v.b, MAX_BODY) || !isBase64Url(v.s, 128)) return null;
  const routes: Record<string, Route> = {};
  if (v.r && typeof v.r === 'object' && !Array.isArray(v.r)) {
    for (const [id, route] of Object.entries(v.r).slice(0, MAX_LISTED)) {
      const r = (route ?? {}) as Partial<Record<keyof Route, unknown>>;
      if (isHex(id, 64) && isHex(r.s, 48) && isRelay(r.relay)) routes[id] = { s: r.s, relay: r.relay, rk: isRelayKey(r.rk) ? r.rk : '', ...(isRelayKey(r.pk) ? { pk: r.pk } : {}) };
    }
  }
  return { b: v.b, s: v.s, ...(Object.keys(routes).length > 0 ? { r: routes } : {}) };
}

// A device's pass (docs/sync.md, phase S5): the account, with the key that signs its lists, says for
// a while that one endpoint of its list speaks for it to someone new, and where the account reads,
// for them to answer it there. The phone gives each linked device one, and a new one well before it
// runs out, so a device unlinked, lost or stolen starts nothing with anyone new for longer than
// PASS_LASTS: the list it holds may name it still, its pass does not stay good.

/** What the account signs a pass as (lib/core.ts accountSign). */
export const PASS_CONTEXT = 'pass';
/** How long a pass is good for. */
export const PASS_LASTS = 14 * 24 * 60 * 60_000;
/** How long before it runs out the phone gives a device a new one, and so for how long a device unlinked and never told still has one. */
export const PASS_RENEW = 7 * 24 * 60 * 60_000;
/** How long before it runs out a device no longer uses one: someone new takes it a while after it was sent. */
export const PASS_MARGIN = 24 * 60 * 60_000;
// A clock ahead a little on the phone: a pass good for a while past PASS_LASTS is taken still.
const PASS_AHEAD = 24 * 60 * 60_000;
const MAX_PASS = 2048;

/** What a pass says: whose (`a`), for which endpoint (`i`), where the account reads (`s`, its queue's sender id; `r`, its relay; `k`, that relay's key or empty), and until when (`u`, ms). */
export type PassBody = { a: string; i: string; s: string; r: string; k: string; u: number };

/** A pass as it travels: its body and the account's signature of it, base64url. */
export type Pass = { b: string; s: string };

/** A pass's body as the account signs it: one form only, keys in their order. */
export function passBytes({ a, i, s, r, k, u }: PassBody): Uint8Array {
  return utf8Encode(JSON.stringify({ t: 'erevos pass', v: 1, a, i, s, r, k, u }));
}

/** Signs a pass with the account's key (`sign`, as lib/e2e.ts E2E.sign). */
export async function signPass(sign: (context: string, message: Uint8Array) => Promise<Uint8Array>, body: PassBody): Promise<Pass> {
  const bytes = passBytes(body);
  return { b: toBase64Url(bytes), s: toBase64Url(await sign(PASS_CONTEXT, bytes)) };
}

/** What a pass says, its shape and form checked (not its signature): null when it is not one. */
export function readPass(pass: Pick<Pass, 'b'>): PassBody | null {
  let value: unknown;
  try {
    value = JSON.parse(utf8Decode(fromBase64Url(pass.b)));
  } catch {
    return null;
  }
  const v = (value ?? {}) as Partial<Record<'t' | 'v' | keyof PassBody, unknown>>;
  if (v.t !== 'erevos pass' || v.v !== 1 || !isHex(v.a, 64) || !isHex(v.i, 64) || !isHex(v.s, 48) || !isRelay(v.r) || !(v.k === '' || isRelayKey(v.k)) || !Number.isSafeInteger(v.u) || (v.u as number) <= 0) return null;
  const body: PassBody = { a: v.a, i: v.i, s: v.s, r: v.r, k: v.k as string, u: v.u as number };
  // In the one form the account signs only.
  return toBase64Url(passBytes(body)) === pass.b ? body : null;
}

/** A pass as said, its shape checked (not its signature): null when it is not one. */
export function checkedPass(value: unknown): Pass | null {
  const v = (value ?? {}) as Partial<Record<keyof Pass, unknown>>;
  return isBase64Url(v.b, MAX_PASS) && isBase64Url(v.s, 128) && readPass({ b: v.b }) ? { b: v.b, s: v.s } : null;
}

/**
 * Checks a pass against the bundle of the account it should be of (`identity`, hex), a bundle
 * already known to be that identity's (lib/core.ts bundleBound): the bundle's key signed it, it is
 * that account's, for `endpoint`, and good at `now`, and not for far longer than a pass lasts.
 */
export async function verifyPass(bundle: Uint8Array, identity: string, pass: Pass, endpoint: string, now = Date.now()): Promise<PassBody | null> {
  const body = readPass(pass);
  if (!body || body.a !== identity || body.i !== endpoint || body.u <= now || body.u > now + PASS_LASTS + PASS_AHEAD) return null;
  const signer = await core.bundleVerify(bundle, PASS_CONTEXT, fromBase64Url(pass.b), fromBase64Url(pass.s)).catch(() => null);
  return signer && toHex(signer) === identity ? body : null;
}

/** What the account signs a list's endpoint keys as, with ML-DSA (#228). */
export const LIST_PQ_CONTEXT = 'devices pq';

/** An ML-DSA-65 key's length, in bytes. */
export const PQ_KEY_BYTES = 1952;

/**
 * The post-quantum half of a list (#228): its `n`, the ML-DSA key of each endpoint it names, in the
 * order of its body (base64url), and the account's ML-DSA signature of the body and those keys. It
 * goes in a message of its own, after the list (both would not fit in one). A contact who keeps the
 * account's ML-DSA key (Contact.pqKey) takes a later list only with it, and a conversation one of
 * its endpoints starts only signed by that endpoint's key. A place no device takes has a random one.
 */
export { checkedListPq, type ListPq } from '../lock/e2e-data';

// What the ML-DSA signature of a list signs: its body, then each endpoint's key in its order.
function listPqBytes(list: Pick<DeviceList, 'b'>, keys: string[]): Uint8Array {
  const parts = [fromBase64Url(list.b), ...keys.map(fromBase64Url)];
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** A random key, for a place in the list no device takes: one no one holds the secret of. */
export function fillerKey(): string {
  return toBase64Url(randomBytes(PQ_KEY_BYTES));
}

/** Signs the endpoints' keys of a list (`keys`, by endpoint identity) with the account's ML-DSA key (`signPq`, as lib/e2e.ts E2E.signPq). */
export async function signListPq(signPq: (context: string, message: Uint8Array) => Promise<Uint8Array>, list: Pick<DeviceList, 'b'>, keys: Record<string, string>): Promise<ListPq | null> {
  const body = bodyOf(list);
  if (!body) return null;
  const k = body.d.map((e) => keys[e.i]);
  if (k.some((key) => !key || fromBase64Url(key).length !== PQ_KEY_BYTES)) return null;
  return { n: body.n, k, q: toBase64Url(await signPq(LIST_PQ_CONTEXT, listPqBytes(list, k))) };
}

/**
 * Checks a list's post-quantum half against the list (`list`, its body as signed) and the account's
 * ML-DSA key a contact keeps (`key`, base64): the endpoints' keys, by identity, when the account
 * signed them with that body; null when not.
 */
export async function verifyListPq(key: string, list: Pick<DeviceList, 'b'>, pq: ListPq): Promise<Record<string, string> | null> {
  const body = bodyOf(list);
  if (!body || body.n !== pq.n || body.d.length !== pq.k.length) return null;
  const holds = await core.pqVerify(fromBase64(key), LIST_PQ_CONTEXT, listPqBytes(list, pq.k), fromBase64Url(pq.q)).catch(() => false);
  return holds ? Object.fromEntries(body.d.map((e, at) => [e.i, pq.k[at]])) : null;
}
