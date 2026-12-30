// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { CallSignal } from './call-signal';
import { CallTape, type Taped } from './call-tape';
import { randomBytes } from './crypto';

// The recording of a call's sound, on either side of it (lib/call.ts).
//
// Nothing is recorded before the other side says yes on its own screen, to that very asking: in many
// places recording someone who did not agree is a crime, and an Erevos that let it happen quietly would
// be a danger to whoever trusts it. Both screens say it the whole time, either side stops it with one
// tap, and it ends with the call. An Erevos from before cannot be asked, so a call with it is not recorded.
//
// The one who records asks (`tape` ask), and says as it begins and ends (on, off), on again now and
// then, as one word lost on the way would leave the other side not told. The other side says yes or no
// (`tapeok`) to the asking by its number, and no later stops it. Each word is counted, so one that comes
// late or twice is not taken.
//
// The sound is taken where its frames are encrypted (lib/call-tape.ts), kept in memory alone, and handed
// over in pieces of PIECE_MS to be kept encrypted (CallHands.keep): what a phone that dies in the middle
// of a long call loses is the last piece.

/** How long their yes or no is waited for, and how long our own screen asks: less, so a late yes is not one to nothing, milliseconds. */
export const TAPE_WAIT_MS = 60_000;
export const TAPE_ASK_MS = 50_000;
/** How long their asking is on our screen before a yes counts: a finger on its way to something else is no yes, milliseconds. */
export const TAPE_SEEN_MS = 1_000;
/** How often the one who records says so again, milliseconds. */
export const TAPE_AGAIN_MS = 20_000;
/** How often what was taken is fetched, milliseconds. */
export const TAPE_TAKE_MS = 2_000;
/** The longest piece, milliseconds: a longer recording is kept in several. */
export const PIECE_MS = 30 * 60_000;
/** A shorter one was stopped before anything was said, milliseconds. */
export const MIN_TAPE_MS = 1_000;
/** How many times one call may ask: a no is a no. */
export const MOST_TAPE_ASKS = 3;
// How long the phone's core or the page's worker may take to answer.
const HAND_WAIT_MS = 5_000;
/** The longest an ended recording holds the lock while it is kept (CallRecording.busy), milliseconds. */
export const KEEP_WAIT_MS = 30_000;
// How many times in a row it may fail before the recording ends.
const MOST_FAILS = 3;

/** What takes a call's sound where its frames are encrypted: the phone's core, or the page's worker. */
export interface TapeHand {
  /** Begins taking. False when it cannot. */
  start(): Promise<boolean>;
  /** What came since the last time (lib/call-tape.ts), or null when it is no longer taken. */
  take(): Promise<Uint8Array | null>;
  /** Ends it, with what came last. */
  stop(): Promise<Uint8Array | null>;
}

/** Why our recording is no longer, or never was: stopped here; by them; they said no, or nothing; it could not be made; the call ended. */
export type TapeEnd = 'here' | 'theirs' | 'no' | 'unanswered' | 'failed' | 'call';

export type RecordHands = {
  id: string;
  say(signal: CallSignal): void;
  changed(): void;
  /** The call is connected. */
  live(): boolean;
  /** Their Erevos can be asked. */
  takes(): boolean;
  /** What takes the sound of this call; undefined where nothing can. */
  hand(): TapeHand | undefined;
  /** Keeps a piece, encrypted. Rejects when it could not. */
  keep(piece: Taped): Promise<void>;
};

const serial = () => {
  const [a, b, c, d] = randomBytes(4);
  return (a! | (b! << 8) | (c! << 16) | (d! << 24)) >>> 0;
};

const within = <T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });

export class CallRecording {
  /** Ours: not, waiting for their yes, on its way to begin, or going on. */
  ours: 'no' | 'asking' | 'starting' | 'on' = 'no';
  /** When ours began, milliseconds, or 0. */
  since = 0;
  /** Why ours last ended; and whether anything of it was kept, or could not be. */
  ended: TapeEnd | null = null;
  kept: 'no' | 'yes' | 'failed' = 'no';
  /** Theirs: not, asking us, or with our yes. */
  theirs: 'no' | 'asks' | 'on' = 'no';
  /** Their asking was on our screen long enough for a yes to be meant (TAPE_SEEN_MS). */
  seen = false;

  /** An ended recording is being kept now: its chat's space, or hidden chats, do not close until it is,
   *  for KEEP_WAIT_MS at most (lib/calls.ts tapeKeeping). */
  busy = false;

  private readonly hands: RecordHands;
  private over = false;
  private asks = 0;
  // Our words so far, and the number of our last asking; of theirs, the last taken and their asking.
  private said = 0;
  private asked = 0;
  private heard = 0;
  private theirAsk = 0;
  // Their asking we said yes to.
  private allowed = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private theirTimer: ReturnType<typeof setTimeout> | null = null;
  private seenTimer: ReturnType<typeof setTimeout> | null = null;
  private again: ReturnType<typeof setInterval> | null = null;
  private taking: ReturnType<typeof setInterval> | null = null;
  private hand: TapeHand | null = null;
  private tape: CallTape | null = null;
  private fetching: Promise<void> | null = null;
  private fails = 0;
  // The pieces being kept, one after the other.
  private keeping: Promise<void> = Promise.resolve();
  private busyTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(hands: RecordHands) {
    this.hands = hands;
  }

  /** Whether they can be asked now. */
  get canAsk(): boolean {
    return this.can && this.hands.takes() && this.ours === 'no' && this.asks < MOST_TAPE_ASKS;
  }

  /** Whether this side could record, but their Erevos is too old to be asked. */
  get tooOld(): boolean {
    return this.can && !this.hands.takes();
  }

  private get can(): boolean {
    return !this.over && this.hands.live() && !!this.hands.hand();
  }

  /** Asks them whether the call may be recorded. */
  ask(): void {
    if (!this.canAsk) return;
    this.asks += 1;
    this.ours = 'asking';
    this.ended = null;
    this.kept = 'no';
    this.asked = this.tell('ask');
    this.timer = setTimeout(() => this.withdraw('unanswered'), TAPE_WAIT_MS);
    this.hands.changed();
  }

  /** Asks no more, or records no more: what was recorded is kept. */
  stop(): void {
    if (this.ours === 'asking') this.withdraw('here');
    else void this.finish('here');
  }

  /** Our yes or no to their asking; or no, later, to their recording. */
  answer(yes: boolean): void {
    if (this.theirs === 'no' || (yes && (this.theirs !== 'asks' || !this.hands.live()))) return;
    this.clearTheirs();
    // Said to be recorded from our yes, not from their word that it began, which may be lost.
    this.theirs = yes ? 'on' : 'no';
    this.allowed = yes ? this.theirAsk : 0;
    this.hands.say({ id: this.hands.id, kind: 'tapeok', yes, of: this.theirAsk });
    this.hands.changed();
  }

  /** The Yes on our screen: none until their asking was there long enough to be read (`seen`). */
  agree(): void {
    if (this.seen) this.answer(true);
  }

  /** What they said of it. */
  receive(signal: Extract<CallSignal, { kind: 'tape' | 'tapeok' }>): void {
    if (this.over) return;
    if (signal.kind === 'tapeok') {
      if (signal.of !== this.asked) return;
      if (signal.yes) {
        if (this.ours === 'asking') void this.begin();
        // Too late, as we asked no more: their screen is told it is not recorded.
        else if (this.ours === 'no') this.tell('off');
      } else if (this.ours === 'asking') {
        this.clearOurs();
        this.ours = 'no';
        this.ended = 'no';
        this.hands.changed();
      } else void this.finish('theirs');
      return;
    }
    if (signal.n <= this.heard) return;
    this.heard = signal.n;
    if (signal.do === 'ask') {
      if (!this.hands.live()) return;
      this.clearTheirs();
      this.theirAsk = signal.n;
      this.allowed = 0;
      this.theirs = 'asks';
      this.seenTimer = setTimeout(() => {
        this.seen = true;
        this.hands.changed();
      }, TAPE_SEEN_MS);
      this.theirTimer = setTimeout(() => this.answer(false), TAPE_ASK_MS);
    } else if (signal.do === 'on') {
      this.clearTheirs();
      if (this.allowed) this.theirs = 'on';
      else {
        // Without our yes, or our no was lost: said on our screen all the same, and told no again.
        this.theirs = 'on';
        this.hands.say({ id: this.hands.id, kind: 'tapeok', yes: false, of: this.theirAsk });
      }
    } else {
      this.clearTheirs();
      this.theirs = 'no';
      this.allowed = 0;
    }
    this.hands.changed();
  }

  /** The call is over: what was recorded is kept, with nothing said. */
  drop(): void {
    if (this.over) return;
    this.clearTheirs();
    this.theirs = 'no';
    if (this.ours === 'asking') {
      this.clearOurs();
      this.ours = 'no';
    } else void this.finish('call');
    this.over = true;
  }

  // A word of ours, counted; its number.
  private tell(what: 'ask' | 'on' | 'off'): number {
    this.said += 1;
    this.hands.say({ id: this.hands.id, kind: 'tape', do: what, n: this.said });
    return this.said;
  }

  private clearOurs() {
    if (this.timer) clearTimeout(this.timer);
    if (this.again) clearInterval(this.again);
    if (this.taking) clearInterval(this.taking);
    this.timer = this.again = this.taking = null;
  }

  private clearTheirs() {
    if (this.theirTimer) clearTimeout(this.theirTimer);
    if (this.seenTimer) clearTimeout(this.seenTimer);
    this.theirTimer = this.seenTimer = null;
    this.seen = false;
  }

  private withdraw(why: TapeEnd) {
    if (this.ours !== 'asking') return;
    this.clearOurs();
    this.ours = 'no';
    this.ended = why;
    this.tell('off');
    this.hands.changed();
  }

  // Their yes came.
  private async begin(): Promise<void> {
    this.clearOurs();
    this.ours = 'starting';
    const hand = this.hands.hand();
    this.hands.changed();
    const going = !!hand && (await within(hand.start(), HAND_WAIT_MS, false));
    // Stopped, by either side or with the call, while it was to begin.
    if (this.ours !== 'starting') {
      void hand?.stop().catch(() => undefined);
      return;
    }
    if (!going) {
      void hand?.stop().catch(() => undefined);
      this.ours = 'no';
      this.ended = 'failed';
      this.tell('off');
      this.hands.changed();
      return;
    }
    this.hand = hand;
    this.tape = new CallTape(serial);
    this.fails = 0;
    this.since = Date.now();
    this.ours = 'on';
    this.tell('on');
    this.again = setInterval(() => this.tell('on'), TAPE_AGAIN_MS);
    this.taking = setInterval(() => void this.fetch(), TAPE_TAKE_MS);
    this.hands.changed();
  }

  // One at a time, so what was taken stays in order.
  private fetch(): Promise<void> {
    const hand = this.hand;
    if (!hand) return Promise.resolve();
    this.fetching ??= within(hand.take(), HAND_WAIT_MS, null)
      .then((took) => {
        const tape = this.tape;
        if (!tape) return;
        if (took && tape.add(took)) {
          this.fails = 0;
          // Stopped meanwhile: it is all one piece then, with what comes last.
          if (this.ours === 'on' && tape.ms >= PIECE_MS) this.keep(tape.cut(false));
        } else if (++this.fails >= MOST_FAILS) void this.finish('failed');
      })
      .finally(() => {
        this.fetching = null;
      });
    return this.fetching;
  }

  // Ends ours: no frame is taken from here on, and what there is of it is kept.
  private async finish(why: TapeEnd): Promise<void> {
    if (this.ours !== 'on' && this.ours !== 'starting') return;
    this.clearOurs();
    const { hand, tape } = this;
    this.hand = null;
    this.ours = 'no';
    this.since = 0;
    this.ended = why;
    if (hand && tape) this.hold(true);
    if (why !== 'call') this.tell('off');
    this.hands.changed();
    if (!hand || !tape) return;
    const rest = hand.stop();
    await this.fetching;
    this.tape = null;
    const last = await within(rest, HAND_WAIT_MS, null);
    if (last) tape.add(last);
    this.keep(tape.cut(true));
    await this.keeping;
    this.hold(false);
  }

  private hold(on: boolean) {
    if (this.busyTimer) clearTimeout(this.busyTimer);
    this.busyTimer = on ? setTimeout(() => this.hold(false), KEEP_WAIT_MS) : null;
    if (this.busy === on) return;
    this.busy = on;
    if (!on) this.hands.changed();
  }

  private keep(piece: Taped | null) {
    if (!piece || piece.ms < MIN_TAPE_MS) return;
    this.keeping = this.keeping
      .then(() => this.hands.keep(piece))
      .then(
        () => {
          if (this.kept === 'no') this.kept = 'yes';
        },
        () => {
          this.kept = 'failed';
          // Nothing more would be kept either, as with the phone full: it does not go on as if it were.
          if (this.ours === 'on') void this.finish('failed');
        },
      )
      .then(() => this.hands.changed());
  }
}
