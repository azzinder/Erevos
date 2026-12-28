// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { CallSignal } from './call-signal';

// Help from someone trusted while a phone's screen is shown in a call: they tap, swipe and write on
// it from afar. Erevos itself cannot do that and does not ask to: «Erevos Help» does (help/), an app
// of its own that holds Android's accessibility permission, has no internet access, and takes words
// only from an Erevos signed with its key. Whoever does not install it has none of this.
//
// Who may ask is chosen before, in Settings, among contacts checked in person (lib/help.ts); the
// owner says yes in each call anew, for a time; and every limit is held by Erevos Help itself: the
// time, where they may not tap (Erevos, installing, permissions, the lock, banks, passwords), the
// owner's finger, Stop over every app. What is here asks, answers and carries, on both phones of a
// call (lib/call.ts); all of it goes in the chat's own encrypted messages, as a call's other signals.

/** What the one who helps does, `x` across and `y` down the screen, 0 to 1. */
export type HelpAct =
  | { do: 'tap' | 'hold'; x: number; y: number }
  | { do: 'swipe'; x: number; y: number; toX: number; toY: number; ms: number }
  | { do: 'back' | 'home' }
  | { do: 'type'; text: string };

/** Why it is not going on: they said no, or not in time; its time is over; the owner stopped it, or the one who
 *  helped did; the phone locked or the screen is no longer shown; or Erevos Help could not start, or went away. */
export type HelpEnd = 'no' | 'late' | 'time' | 'stopped' | 'left' | 'locked' | 'failed';

/** How it goes, as Erevos Help says. `left`: milliseconds. */
export type HelpNow = { left: number; blocked: boolean; waits: boolean };

/** Erevos Help on this phone (lib/help.ts), missing where there can be none. */
export type HelpHand = {
  /** Whether it is installed, signed as Erevos is, and has its permission. */
  ready(): boolean;
  /** Says over whatever app is in front that `who` asks, with a way back to the call. */
  asks(who: string): void;
  /** Nobody asks any more. */
  asksNoMore(): void;
  /** `who` helps for `ms` from now. Told how it goes, and once why it ended: also when it could not begin. */
  begin(who: string, ms: number, told: { now(how: HelpNow): void; ended(why: HelpEnd): void }): void;
  act(act: HelpAct): void;
  end(): void;
};

/** What the owner may say yes to, minutes; Erevos Help itself takes no more than the last. */
export const HELP_MINUTES = [5, 10, 15] as const;
/** How long a question waits for the owner, and how long the one who asked waits to hear, milliseconds. */
export const ASK_WAITS_MS = 60_000;
export const ANSWER_WAITS_MS = 75_000;
/** After a no they may ask again so much later, and after so many in one call no more. */
export const ASK_AGAIN_MS = 30_000;
export const NOS_MOST = 2;
/** What was done on their screen as it was longer ago than this is let go: the screen is another by now. */
export const ACT_LATE_MS = 4_000;
/** The least time between two things done, and how often the owner's phone says how it goes. */
export const ACT_EVERY_MS = 200;
export const SAY_EVERY_MS = 5_000;
/** The one who helps takes it as over when nothing was heard for so long. */
export const SILENT_MS = 20_000;
export const MOST_WRITTEN = 500;

const part = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1;

/** What was done, from an opened message; null for anything else. */
export function checkedAct(value: unknown): HelpAct | null {
  const v = value as Record<string, unknown> | null;
  switch (v?.do) {
    case 'tap':
    case 'hold':
      return part(v.x) && part(v.y) ? { do: v.do, x: v.x, y: v.y } : null;
    case 'swipe':
      return part(v.x) && part(v.y) && part(v.toX) && part(v.toY) && Number.isSafeInteger(v.ms) && (v.ms as number) > 0 && (v.ms as number) <= 5_000
        ? { do: 'swipe', x: v.x, y: v.y, toX: v.toX, toY: v.toY, ms: v.ms as number }
        : null;
    case 'back':
    case 'home':
      return { do: v.do };
    case 'type':
      return typeof v.text === 'string' && v.text.length > 0 && v.text.length <= MOST_WRITTEN ? { do: 'type', text: v.text } : null;
    default:
      return null;
  }
}

const ENDS: HelpEnd[] = ['no', 'late', 'time', 'stopped', 'left', 'locked', 'failed'];
export const isHelpEnd = (value: unknown): value is HelpEnd => ENDS.includes(value as HelpEnd);

/** What of the call it needs. */
export type HelpHost = {
  id: string;
  say(signal: CallSignal): void;
  changed(): void;
  /** Our screen is shown to them; Erevos is in front of it, so they see black. */
  sharing(): boolean;
  covered(): boolean;
  /** Their screen is shown to us; they are in Erevos. */
  watching(): boolean;
  theyCovered(): boolean;
  /** What they were told of our screen is another now: whether they may ask. */
  sayScreen(): void;
  /** The name of the one in the call if the owner let them ask, and their key was checked in person; else null. */
  helper?(): Promise<string | null>;
  hand?: HelpHand;
};

/** Help in one call, on either side of it. */
export class CallHelp {
  // The owner's side.
  /** They ask now, and the owner has not answered. */
  asked = false;
  /** They help now, on this phone. */
  given: HelpNow | null = null;
  /** Why the last help on this phone ended. */
  over: HelpEnd | null = null;
  // The one who helps.
  /** They let us ask: said with their screen. */
  mayAsk = false;
  asking = false;
  /** We help now, on their phone; `until` by our own clock. */
  helping: { until: number; blocked: boolean; waits: boolean } | null = null;
  /** Why our last asking or helping ended. */
  ended: HelpEnd | null = null;

  private readonly host: HelpHost;
  private name: string | null = null;
  private starting = false;
  // The help going on: word of one before it is not taken.
  private turn: object | null = null;
  private nos = 0;
  private noAt = -Infinity;
  private said = 0;
  private heardAsk = 0;
  private heardHelping = 0;
  private heardAct = 0;
  private ahead = Infinity;
  private saidAt = 0;
  private actAt = -Infinity;
  private waiting: ReturnType<typeof setTimeout> | null = null;
  private silent: ReturnType<typeof setTimeout> | null = null;

  constructor(host: HelpHost) {
    this.host = host;
  }

  // --- The owner's side.

  /** Whether they are told with our screen that they may ask. */
  get may(): boolean {
    return this.name !== null && this.host.hand?.ready() === true;
  }

  /** Whether they may ask is looked at anew: as our screen starts, and now and then while it is shown. */
  async look(): Promise<void> {
    const was = this.may;
    this.name = await this.who();
    if (!this.host.sharing()) return;
    // Taken off the list, or their check undone, meanwhile.
    if (!this.name && (this.given || this.asked || this.starting)) this.stop();
    if (was !== this.may) this.host.sayScreen();
  }

  private async who(): Promise<string | null> {
    if (!this.host.hand || !this.host.helper) return null;
    const name = await this.host.helper().catch(() => null);
    return name || null;
  }

  private async askedNow(): Promise<void> {
    if (!this.host.sharing() || this.asked || this.given || this.starting) return;
    this.name = await this.who();
    const hand = this.host.hand;
    // One who may not ask is told nothing.
    if (!hand?.ready() || !this.name || !this.host.sharing() || this.asked || this.given || this.starting) return;
    if (this.nos >= NOS_MOST || Date.now() - this.noAt < ASK_AGAIN_MS) {
      this.sayHelping(false, 'no');
      return;
    }
    this.asked = true;
    this.over = null;
    this.wait(ASK_WAITS_MS, () => this.unasked('late'));
    if (!this.host.covered()) hand.asks(this.name);
    this.host.changed();
  }

  private unasked(why: HelpEnd): void {
    if (!this.asked) return;
    this.asked = false;
    this.wait(0);
    this.host.hand?.asksNoMore();
    this.sayHelping(false, why);
    this.host.changed();
  }

  /** The owner's answer to their question: for so many minutes, or 0 for no. */
  async answer(minutes: number): Promise<void> {
    if (!this.asked) return;
    if (minutes <= 0) {
      this.nos++;
      this.noAt = Date.now();
      this.unasked('no');
      return;
    }
    const hand = this.host.hand;
    this.asked = false;
    this.wait(0);
    this.starting = true;
    this.name = await this.who();
    // Stopped, or taken off the list, while it was looked at.
    if (!this.starting) return;
    this.starting = false;
    hand?.asksNoMore();
    if (!hand?.ready() || !this.name || !this.host.sharing()) {
      this.end('failed');
      return;
    }
    const turn = {};
    this.turn = turn;
    this.over = null;
    this.given = { left: minutes * 60_000, blocked: true, waits: false };
    this.host.changed();
    hand.begin(this.name, minutes * 60_000, {
      now: (how) => {
        if (this.turn !== turn || !this.given) return;
        const was = this.given;
        this.given = how;
        const other = was.blocked !== how.blocked || was.waits !== how.waits;
        if (other || Date.now() - this.saidAt >= SAY_EVERY_MS) this.sayHelping(true);
        this.host.changed();
      },
      ended: (why) => {
        if (this.turn === turn) this.end(why);
      },
    });
    if (this.given) this.sayHelping(true);
  }

  private end(why: HelpEnd): void {
    this.turn = null;
    this.given = null;
    this.over = why;
    this.sayHelping(false, why);
    this.host.changed();
  }

  /** The owner stops it here, or takes back the question; also as the screen is no longer shown. */
  stop(why: HelpEnd = 'stopped'): void {
    if (this.asked) this.unasked(why);
    else if (this.given || this.starting) {
      this.starting = false;
      this.end(why);
      this.host.hand?.end();
    }
  }

  private sayHelping(on: boolean, why?: HelpEnd): void {
    this.saidAt = Date.now();
    this.host.say({
      id: this.host.id, kind: 'helping', on, n: ++this.said,
      ...(on && this.given ? { left: Math.max(0, Math.round(this.given.left)), ...(this.given.blocked ? { blocked: true as const } : {}), ...(this.given.waits ? { waits: true as const } : {}) } : {}),
      ...(on || !why ? {} : { why }),
    });
  }

  // How far their clock is from ours is not known; how much later than the quickest one came is.
  private late(at: number): boolean {
    const behind = Date.now() - at;
    this.ahead = Math.min(this.ahead, behind);
    return behind - this.ahead > ACT_LATE_MS;
  }

  private done(act: HelpAct): void {
    // In Erevos itself only the way out of it.
    if (!this.given || !this.host.sharing() || (this.host.covered() && act.do !== 'home')) return;
    this.host.hand?.act(act);
  }

  // --- The one who helps.

  /** Whether we could ask to help on their phone now. */
  get canAsk(): boolean {
    return this.mayAsk && this.host.watching() && !this.asking && !this.helping;
  }

  ask(): void {
    if (!this.canAsk) return;
    this.asking = true;
    this.ended = null;
    this.host.say({ id: this.host.id, kind: 'helpask', on: true, n: ++this.said, at: Date.now() });
    this.wait(ANSWER_WAITS_MS, () => this.helped('late'));
    this.host.changed();
  }

  /** We ask no more, or help no more. */
  leave(): void {
    if (!this.asking && !this.helping) return;
    this.host.say({ id: this.host.id, kind: 'helpask', on: false, n: ++this.said, at: Date.now() });
    this.helped('left');
  }

  /** Does it on their screen: false when it did not go. */
  act(act: HelpAct): boolean {
    const good = checkedAct(act);
    const now = Date.now();
    if (!good || !this.helping || !this.host.watching() || now - this.actAt < ACT_EVERY_MS || (this.host.theyCovered() && act.do !== 'home')) return false;
    this.actAt = now;
    this.host.say({ id: this.host.id, kind: 'act', n: ++this.said, at: now, act: good });
    return true;
  }

  private helped(why: HelpEnd): void {
    this.asking = false;
    this.helping = null;
    this.ended = why;
    this.wait(0);
    this.hush();
    this.host.changed();
  }

  /** What came with their screen: whether we may ask; or that it is shown no more. */
  screen(on: boolean, may: boolean): boolean {
    const was = this.mayAsk;
    this.mayAsk = on && may;
    if (!on && (this.asking || this.helping)) {
      this.helped('stopped');
      return true;
    }
    return was !== this.mayAsk;
  }

  // --- Both.

  receive(signal: Extract<CallSignal, { kind: 'helpask' | 'helping' | 'act' }>): void {
    if (signal.kind === 'helpask') {
      if (signal.n <= this.heardAsk) return;
      this.heardAsk = signal.n;
      this.late(signal.at);
      if (signal.on) void this.askedNow();
      else this.stop('left');
    } else if (signal.kind === 'act') {
      if (signal.n <= this.heardAct) return;
      this.heardAct = signal.n;
      if (!this.late(signal.at)) this.done(signal.act);
    } else {
      if (signal.n <= this.heardHelping) return;
      this.heardHelping = signal.n;
      if (!signal.on) {
        if (this.asking || this.helping) this.helped(signal.why ?? 'stopped');
        return;
      }
      // Only what we asked for: given up here meanwhile, theirs is told so again.
      if (!this.asking && !this.helping) {
        if (this.host.watching()) this.host.say({ id: this.host.id, kind: 'helpask', on: false, n: ++this.said, at: Date.now() });
        return;
      }
      this.asking = false;
      this.ended = null;
      this.wait(0);
      this.helping = { until: Date.now() + (signal.left ?? 0), blocked: signal.blocked === true, waits: signal.waits === true };
      this.hush();
      this.silent = setTimeout(() => this.helped('stopped'), SILENT_MS);
      this.host.changed();
    }
  }

  /** The call is over: all of it goes, with nothing said. */
  drop(): void {
    const on = this.given || this.starting;
    if (this.asked) this.host.hand?.asksNoMore();
    this.asked = this.asking = this.starting = this.mayAsk = false;
    this.given = this.helping = this.turn = null;
    this.wait(0);
    this.hush();
    if (on) this.host.hand?.end();
  }

  private wait(ms: number, then?: () => void): void {
    if (this.waiting) clearTimeout(this.waiting);
    this.waiting = then ? setTimeout(then, ms) : null;
  }

  private hush(): void {
    if (this.silent) clearTimeout(this.silent);
    this.silent = null;
  }
}
