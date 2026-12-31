// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { PairEnd, Pairing } from './pair-code';

// The code of 8 digits a page shows (components/shown-code.tsx), from the tap that asks for it to
// the other phone's link or why not. One code at a time: a second tap while the first still asks
// does nothing, and a page left ends whatever was under way, also while it was only starting, so
// no code no one sees any more goes on taking answers. Without React, so the checks can run it.

export type ShownState = {
  /** The code, or '' while none shows. */
  code: string;
  /** When it ends, in ms. */
  until: number;
  /** Whether it still waits for the other phone. */
  busy: boolean;
  /** Why it closed, when it did. */
  note: string;
};

export const NO_CODE: ShownState = { code: '', until: 0, busy: false, note: '' };

export class ShownCode {
  private turn = 0;
  private asking = false;
  private pairing: Pairing | null = null;
  private readonly with: {
    /** What is said before the first one, and whether its owner goes on. */
    ask: () => Promise<boolean>;
    make: () => string;
    lasts: number;
    start: (code: string) => Promise<Pairing>;
    onChange: (state: ShownState) => void;
    onLink: (link: string) => void;
    errorText: (error: unknown) => string;
  };

  constructor(using: ShownCode['with']) {
    this.with = using;
  }

  /** Shows a new code, in place of one shown before. */
  async show(): Promise<void> {
    if (this.asking) return;
    const turn = ++this.turn;
    this.asking = true;
    let go = false;
    try {
      go = await this.with.ask();
    } finally {
      if (turn === this.turn) this.asking = false;
    }
    if (!go || turn !== this.turn) return;
    this.end();
    const code = this.with.make();
    const until = Date.now() + this.with.lasts;
    this.with.onChange({ code, until, busy: true, note: '' });
    let how: PairEnd;
    try {
      const under = await this.with.start(code);
      // Left while it started: nothing holds it any more, so it ends here.
      if (turn !== this.turn) return under.stop();
      this.pairing = under;
      how = await under.done;
    } catch (error) {
      how = { error: this.with.errorText(error) };
    }
    if (turn !== this.turn) return;
    this.pairing = null;
    if ('link' in how) {
      this.with.onChange(NO_CODE);
      this.with.onLink(how.link);
    } else this.with.onChange({ code, until, busy: false, note: how.error });
  }

  /** The page is left: the code closes and shows no more. */
  stop(): void {
    this.turn += 1;
    this.asking = false;
    this.end();
    this.with.onChange(NO_CODE);
  }

  private end(): void {
    this.pairing?.stop();
    this.pairing = null;
  }
}
