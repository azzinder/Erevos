// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What a look tells the contacts one by one (marks that their messages came or were read, that
// Erevos opened, new prekeys: lib/receiver.ts, app/chat.tsx) is a message for each, each on a
// connection of its own: with many contacts, or as a linked device brings a backlog, minutes in
// which the look reads nothing, and a call that came to the own queue does not ring. So one look
// tells them for TELL_FOR at most, and the next, at once, reads what came and goes on with the rest.

/** How long one look goes on telling contacts, one after another, before it reads again, milliseconds. */
export const TELL_FOR = 3000;

/** Whose turn it is among contacts told one by one, over several looks. */
export class Turns {
  // When each was last told, counted: whoever was told longest ago, or never, goes first.
  private readonly told = new Map<string, number>();
  private count = 0;

  /**
   * Runs `tell` for each of `ids`, one after another, those told longest ago first, until
   * `tellFor` milliseconds went by; at least one. `tell` says whether it went. True when some are left that the
   * next look should tell at once: not when none of these went, as with contacts whose server is
   * silent, whose telling waits for the look's own pace as before. One
   * whose telling always takes long, and fails, holds back no other: the next look starts with them.
   */
  async each(ids: Iterable<string>, tell: (id: string) => Promise<boolean>, tellFor = TELL_FOR): Promise<boolean> {
    const at = (id: string) => this.told.get(id) ?? 0;
    const all = [...new Set(ids)].sort((a, b) => at(a) - at(b));
    const began = Date.now();
    let some = false;
    let went = false;
    for (const id of all) {
      if (some && Date.now() - began >= tellFor) return went;
      this.told.set(id, ++this.count);
      some = true;
      if (await tell(id)) went = true;
    }
    return false;
  }
}

/** Waits for `sends` to end, or TELL_FOR at most: they go on by themselves, and the look goes on to read. */
export async function notLong(sends: Promise<unknown>, ms = TELL_FOR): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([sends.catch(() => undefined), new Promise((done) => (timer = setTimeout(done, ms)))]);
  clearTimeout(timer);
}
