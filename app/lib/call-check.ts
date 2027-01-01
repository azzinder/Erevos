// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { CallSignal } from './call-signal';
import { fromHex, randomBytes, sha256Bytes, toHex, utf8Encode } from './crypto';
import type { E2E } from './e2e';

// Checking a contact who is far away, in a call (lib/call.ts): both phones show six pictures made
// from the keys each holds for the other, the two read them to each other, and each marks the other
// checked once its owner says they are the same. Someone in between, who gave each phone a key of
// their own, makes the two phones hold different keys, so the pictures differ.
//
// What goes, in the chat's encrypted messages (lib/call-signal.ts `check`):
//   ask    from whoever began: the hash of 32 random bytes, kept back, which names this check
//   share  from the other: 32 random bytes of its own, in the open
//   open   from the first: its random bytes, which must be those it gave the hash of
//   no     it cannot be done there, or is given up
//   same, differ   what its owner said
// The pictures come from both random parts, the call, and the identity keys of the two accounts as
// each phone holds them, whoever began first; with their ML-DSA keys too when both phones hold both.
//
// Why the random parts, and the hash first. Six pictures say only 36 bits. Made from the keys alone,
// they would be the same in each call, and someone in between could look for keys at home until both
// phones showed the same six. As it is, whoever begins is held to its part before it sees the
// other's, and whoever answers gives its part before the first is opened: neither can aim, and each
// check is one try in 2^36. One who began can give up a check whose pictures it does not like, so a
// call takes MOST_CHECKS at most.
//
// What it cannot do: the two must know each other's voice, and hear it. A voice can be imitated, so
// one checked so is said to be «on a call», never «in person», and may not be let to help on this
// phone (lib/e2e.ts mayHelp): someone who talks a person into things on the phone is who that is for.

/** How many pictures both phones show: 6 bits each, as of phones side by side (lib/near-pair.ts). */
export const CHECK_PICTURES = 6;
/** Checks one call takes, ours and theirs together. */
export const MOST_CHECKS = 5;
/** How long the other's part is waited for, milliseconds. */
export const CHECK_WAIT_MS = 30_000;
/** How long the pictures are on our screen before an answer counts, milliseconds: they are to be read first. */
export const CHECK_SEEN_MS = 3_000;

/** The keys of the two accounts as this phone holds them: identity keys, hex, and ML-DSA keys, null for each it has not. */
export type CheckKeys = { own: string; theirs: string; ownPq: Uint8Array | null; theirPq: Uint8Array | null };

/** What the chat of the call does for it (lib/calls.ts CallPlace). */
export interface CheckHand {
  /** Null where a contact cannot be checked: on a linked device, whose mark no one else would know. */
  keys(): Promise<CheckKeys | null>;
  /** The owner said they are the same; `pq`: the ML-DSA keys were in them. Rejects when it could not be kept. */
  passed(pq: boolean): Promise<void>;
  /** Either side says they are not: a mark a check in a call gave goes, this one's or one before it. */
  undone(): Promise<void>;
}

const markers = new Set<() => void>();

/** Calls `listener` once a check in a call marked a contact, or took such a mark off. Returns how to stop. */
export function onCallCheck(listener: () => void): () => void {
  markers.add(listener);
  return () => void markers.delete(listener);
}

/** What a contact's chats do for a check of theirs. `open` gives those chats, or rejects once they are no longer the open ones: nothing is kept in others. */
export function checkHand(open: () => Promise<Pick<E2E, 'checkKeys' | 'markOnCall' | 'unmarkOnCall'>>, identity: string): CheckHand {
  const marked = () => markers.forEach((listener) => listener());
  return {
    keys: async () => (await open()).checkKeys(identity),
    passed: async (pq) => {
      await (await open()).markOnCall(identity, pq);
      marked();
    },
    undone: async () => {
      await (await open()).unmarkOnCall(identity);
      marked();
    },
  };
}

const PART = 32;
const isPart = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);

/** What is said of a check, or null when it is none. */
export function decodeCheck(id: string, v: Record<string, unknown>): CheckSignal | null {
  if (!isPart(v.c)) return null;
  const c = v.c;
  switch (v.do) {
    case 'ask':
      return typeof v.q === 'boolean' ? { id, kind: 'check', do: 'ask', c, q: v.q } : null;
    case 'share':
      return typeof v.q === 'boolean' && isPart(v.r) ? { id, kind: 'check', do: 'share', c, r: v.r, q: v.q } : null;
    case 'open':
      return isPart(v.r) ? { id, kind: 'check', do: 'open', c, r: v.r } : null;
    case 'no':
    case 'same':
    case 'differ':
      return { id, kind: 'check', do: v.do, c };
    default:
      return null;
  }
}

/** `c`: the hash that names the check; `r`: a random part; `q`: this side holds both accounts' ML-DSA keys. */
export type CheckSignal = { id: string; kind: 'check'; c: string } & ({ do: 'ask'; q: boolean } | { do: 'share'; r: string; q: boolean } | { do: 'open'; r: string } | { do: 'no' | 'same' | 'differ' });

// Each part with its length before it, so no two lists of parts are ever the same bytes.
function hashOf(...parts: Uint8Array[]): Uint8Array {
  const all = new Uint8Array(parts.reduce((n, p) => n + 4 + p.length, 0));
  let at = 0;
  for (const part of parts) {
    new DataView(all.buffer).setUint32(at, part.length);
    all.set(part, at + 4);
    at += 4 + part.length;
  }
  return sha256Bytes(all);
}

/** The hash that holds whoever began to its part, and to what it said of the ML-DSA keys. */
export function checkCommit(call: string, part: string, pq: boolean): string {
  return toHex(hashOf(utf8Encode('erevos call check v1 commit'), fromHex(call), fromHex(part), Uint8Array.of(pq ? 1 : 0)));
}

/** One side of a check: its identity key, its ML-DSA key, its random part, and what it said of the ML-DSA keys. */
export type CheckEnd = { identity: string; pqKey: Uint8Array | null; part: string; pq: boolean };

/** The pictures of a check, whoever began first: CHECK_PICTURES numbers from 0 to 63 (lib/sas-emoji.ts). */
export function checkPictures(call: string, began: CheckEnd, other: CheckEnd): number[] {
  const pq = began.pq && other.pq;
  const digest = hashOf(
    utf8Encode('erevos call check v1 pictures'),
    fromHex(call),
    fromHex(began.part),
    fromHex(other.part),
    fromHex(began.identity),
    fromHex(other.identity),
    Uint8Array.of(began.pq ? 1 : 0, other.pq ? 1 : 0),
    ...(pq ? [began.pqKey!, other.pqKey!] : []),
  );
  return Array.from({ length: CHECK_PICTURES }, (_, n) => digest[n]! & 63);
}

export type CheckHands = {
  /** The call's id. */
  id: string;
  /** We made the call: when both begin at once, its maker's goes on. */
  outgoing: boolean;
  say(signal: CallSignal): void;
  changed(): void;
  /** The call is connected. */
  live(): boolean;
  /** Their Erevos takes it. */
  takes(): boolean;
  hand?: CheckHand;
};

/** Why there are no pictures: nothing came in time; it cannot be done on the other device; not here; what came was not what was promised. */
export type CheckFail = 'late' | 'there' | 'here' | 'wrong';

/** `pq`: what we said of the ML-DSA keys; `both`: whether both sides did, and until the pictures are made what they said. */
type Run = { c: string; began: boolean; part: string; keys: CheckKeys; pq: boolean; both: boolean };

export class CallCheck {
  /** Not; waiting for the other phone; the pictures show; or how it went. */
  state: 'no' | 'waiting' | 'pictures' | 'same' | 'differ' | 'failed' = 'no';
  pictures: number[] = [];
  failed: CheckFail | null = null;
  /** The pictures were on our screen long enough for an answer to count (CHECK_SEEN_MS). */
  seen = false;
  /** What the other side said of them so far. */
  theirs: 'same' | 'differ' | null = null;
  /** Our yes is not kept yet, or could not be. */
  keeping: 'no' | 'yes' | 'failed' = 'no';

  /** Its good end was put away by the owner: nothing of it shows until another begins, or they say no. */
  hidden = false;

  private readonly hands: CheckHands;
  private run: Run | null = null;
  // The check that waits is ours.
  private mine = false;
  // What a check goes by, so keys that come late for one given up change nothing.
  private turn = 0;
  private readonly known = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private over = false;
  // The mark being written, and being taken off, one after the other.
  private writing: Promise<void> = Promise.resolve();

  constructor(hands: CheckHands) {
    this.hands = hands;
  }

  private get can(): boolean {
    return !this.over && !!this.hands.hand && this.hands.live();
  }

  /** Whether a check can begin now. */
  get canAsk(): boolean {
    return this.can && this.hands.takes() && this.state !== 'waiting' && this.state !== 'pictures' && this.known.size < MOST_CHECKS;
  }

  /** Whether this side could, but their Erevos is too old for it. */
  get tooOld(): boolean {
    return this.can && !this.hands.takes();
  }

  /** Begins a check: the other phone shows the pictures too, by itself. */
  async ask(): Promise<void> {
    if (!this.canAsk) return;
    const turn = this.begin(true);
    const keys = await this.keys();
    if (turn !== this.turn || !this.can) return;
    if (!keys) return this.fail('here');
    const part = toHex(randomBytes(PART));
    const pq = !!keys.ownPq && !!keys.theirPq;
    const c = checkCommit(this.hands.id, part, pq);
    this.known.add(c);
    this.run = { c, began: true, part, keys, pq, both: false };
    this.say({ do: 'ask', c, q: pq });
  }

  /** What the other phone said of a check. */
  receive(signal: CheckSignal): void {
    if (this.over || !this.hands.live()) return;
    if (signal.do === 'ask') return void this.answerAsk(signal.c, signal.q);
    const run = this.run;
    if (!run || run.c !== signal.c) return;
    if (signal.do === 'share') {
      // Once: a second one would be a second try with our part known.
      if (!run.began || this.state !== 'waiting') return;
      this.say({ do: 'open', c: run.c, r: run.part });
      this.show(run, this.ours(run), { identity: run.keys.theirs, pqKey: run.keys.theirPq, part: signal.r, pq: signal.q });
    } else if (signal.do === 'open') {
      if (run.began || this.state !== 'waiting') return;
      if (checkCommit(this.hands.id, signal.r, run.both) !== run.c) return this.giveUp('wrong');
      this.show(run, { identity: run.keys.theirs, pqKey: run.keys.theirPq, part: signal.r, pq: run.both }, this.ours(run));
    } else if (signal.do === 'no') {
      if (this.state === 'waiting' || this.state === 'pictures') this.fail('there');
    } else if (this.state === 'pictures' || this.state === 'same' || this.state === 'differ') {
      // A no stays one: a yes said after it does not take it back. One no is enough, whatever our owner says.
      if (this.theirs === 'differ') return;
      this.theirs = signal.do;
      if (signal.do === 'differ' && this.state !== 'differ') this.differs();
      this.hands.changed();
    }
  }

  /** Our owner says the pictures are the same as those the other reads, or not. */
  answer(same: boolean): void {
    const run = this.run;
    if (!run || this.state !== 'pictures' || !this.seen) return;
    this.say({ do: same ? 'same' : 'differ', c: run.c });
    if (same) {
      const pq = run.both;
      this.state = 'same';
      this.write(() => this.hands.hand!.passed(pq));
    } else this.differs();
    this.hands.changed();
  }

  private differs() {
    this.state = 'differ';
    this.hidden = false;
    this.write(() => this.hands.hand!.undone());
  }

  /** Puts it away: given up when it still goes on, and its end no longer shown. */
  close(): void {
    if (this.state === 'no') return;
    if (this.run && (this.state === 'waiting' || this.state === 'pictures')) this.say({ do: 'no', c: this.run.c });
    // Once answered it is still listened to: their no may come after.
    if (this.state === 'same') this.hidden = true;
    else {
      this.clear();
      this.state = 'no';
    }
    this.hands.changed();
  }

  /** The call is over. */
  drop(): void {
    this.over = true;
    this.clear();
    this.state = 'no';
  }

  private async answerAsk(c: string, q: boolean): Promise<void> {
    if (this.known.has(c)) return;
    const no = () => this.say({ do: 'no', c });
    if (!this.hands.hand || this.known.size >= MOST_CHECKS) return no();
    if (this.state === 'waiting' && this.mine) {
      // Both began at once: that of whoever made the call goes on, and the other side takes it.
      if (this.hands.outgoing) return;
    } else if (this.state === 'waiting' || this.state === 'pictures') return no();
    this.known.add(c);
    const turn = this.begin(false);
    const keys = await this.keys();
    if (turn !== this.turn || this.over) return;
    if (!keys) {
      no();
      this.clear();
      this.state = 'no';
      this.hands.changed();
      return;
    }
    const pq = !!keys.ownPq && !!keys.theirPq;
    const run: Run = { c, began: false, part: toHex(randomBytes(PART)), keys, pq, both: q };
    this.run = run;
    this.say({ do: 'share', c, r: run.part, q: pq });
  }

  private ours(run: Run): CheckEnd {
    return { identity: run.keys.own, pqKey: run.keys.ownPq, part: run.part, pq: run.pq };
  }

  private async keys(): Promise<CheckKeys | null> {
    return (await this.hands.hand?.keys().catch(() => null)) ?? null;
  }

  private begin(mine: boolean): number {
    this.clear();
    this.mine = mine;
    this.hidden = false;
    this.state = 'waiting';
    this.timer = setTimeout(() => this.giveUp('late'), CHECK_WAIT_MS);
    this.hands.changed();
    return this.turn;
  }

  private show(run: Run, began: CheckEnd, other: CheckEnd) {
    if (this.timer) clearTimeout(this.timer);
    run.both = began.pq && other.pq;
    this.pictures = checkPictures(this.hands.id, began, other);
    this.state = 'pictures';
    this.timer = setTimeout(() => {
      this.seen = true;
      this.hands.changed();
    }, CHECK_SEEN_MS);
    this.hands.changed();
  }

  private giveUp(why: CheckFail) {
    if (this.run) this.say({ do: 'no', c: this.run.c });
    this.fail(why);
  }

  private fail(why: CheckFail) {
    this.clear();
    this.state = 'failed';
    this.failed = why;
    this.hands.changed();
  }

  private clear() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.turn += 1;
    this.run = null;
    this.pictures = [];
    this.failed = null;
    this.seen = false;
    this.theirs = null;
    this.keeping = 'no';
  }

  private write(what: () => Promise<void>) {
    const turn = this.turn;
    this.keeping = 'yes';
    const done = (how: 'no' | 'failed') => {
      if (turn !== this.turn) return;
      this.keeping = how;
      this.hands.changed();
    };
    this.writing = this.writing.then(what).then(
      () => done('no'),
      () => done('failed'),
    );
  }

  private say(what: { c: string } & ({ do: 'ask'; q: boolean } | { do: 'share'; r: string; q: boolean } | { do: 'open'; r: string } | { do: 'no' | 'same' | 'differ' })) {
    this.hands.say({ id: this.hands.id, kind: 'check', ...what });
  }
}
