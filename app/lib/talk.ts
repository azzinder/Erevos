// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Entry, ErevosPerson } from './contacts';
import { plainNumber, sameNumber } from './sms-invite';

// Talk in Erevos, on a number or a contact of the phone's (components/talk-in-erevos.tsx): whoever
// has it among the space's Erevos contacts, their chat opens; else an invite by SMS can be written
// (lib/text-invite.ts). Who has a number is looked for on this phone alone, in the space's contacts
// and chats: no server is asked, and the hidden chats' contacts are never looked in, so a number of
// theirs reads as any other that is not in Erevos.

/** Whether a number may be a person's phone: not a sender's name, nor a short number (a bank's, 112). */
export function talkable(number: string): boolean {
  return !/\p{L}/u.test(number) && !/[*#,;]/.test(number) && plainNumber(number).replace('+', '').length >= 7;
}

/**
 * The Erevos contacts that have one of `numbers`: those it is linked to in Erevos first, then those
 * that a contact with it is (`cards`, lib/contact-book.ts withErevos). More than one when people
 * share a number, a home's say: then the owner says who.
 */
export function whoHas(numbers: readonly string[], cards: readonly { phones: Entry[]; erevos: string }[], people: readonly ErevosPerson[]): ErevosPerson[] {
  const has = (number: string) => !!number && numbers.some((n) => sameNumber(n, number));
  const found = new Set(people.filter((p) => has(p.phone)).map((p) => p.identity));
  for (const card of cards) if (card.erevos && card.phones.some((p) => has(p.value))) found.add(card.erevos);
  return [...found].flatMap((identity) => people.find((p) => p.identity === identity) ?? []);
}

/** What the sheet shows: no one has the number (`theirs` empty), or more than one do. */
export type TalkAsk = {
  name: string;
  /** The contact's numbers, and the one an invite goes to. */
  numbers: string[];
  number: string;
  theirs: ErevosPerson[];
  /** The space's Erevos contacts, to say who it is by hand. */
  people: ErevosPerson[];
  /** An invite is being made. */
  making: boolean;
  /** Why none was. */
  failed: unknown;
};

/** What Talk does outside itself (lib/talk-open.ts). */
export type TalkWorld = {
  /** The open space, another object each time one opens; null while none is. */
  space: () => object | null;
  find: (numbers: string[]) => Promise<{ theirs: ErevosPerson[]; people: ErevosPerson[] }>;
  invite: (number: string, name: string) => Promise<string>;
  /** Opens a contact's chat; with `link`, the number is linked to them there. */
  open: (identity: string, link?: string) => void;
  /** Puts an invite's link in an SMS to `number`, for the owner to send or not. */
  write: (number: string, link: string) => void | Promise<void>;
  show: (asked: TalkAsk | null) => void;
  /** The contacts or the chats could not be read. */
  failed: (error: unknown) => void;
};

/**
 * One Talk in Erevos at a time: a newer tap, the sheet closed, the screen left or the space closed
 * ends the one before, so what it was waiting for (the contacts, a slow server) opens nothing later.
 */
export class Talk {
  private readonly world: TalkWorld;
  private turn = 0;
  private asked: TalkAsk | null = null;
  private within: object | null = null;

  constructor(world: TalkWorld) {
    this.world = world;
  }

  async start(numbers: readonly string[], name: string): Promise<void> {
    this.close();
    const mine = this.turn;
    const own = numbers.filter(talkable);
    this.within = this.world.space();
    if (!this.within || own.length === 0) return;
    let found: Awaited<ReturnType<TalkWorld['find']>>;
    try {
      found = await this.world.find(own);
    } catch (error) {
      if (this.still(mine)) this.world.failed(error);
      return;
    }
    if (!this.still(mine)) return;
    if (found.theirs.length === 1) {
      this.world.open(found.theirs[0].identity);
      return;
    }
    this.show({ name: name.trim() || own[0], numbers: own, number: own[0], theirs: found.theirs, people: found.people, making: false, failed: null });
  }

  /** The number the invite goes to, of a contact with several. */
  choose(number: string): void {
    if (this.asked && !this.asked.making && this.asked.numbers.includes(number)) this.show({ ...this.asked, number, failed: null });
  }

  /** The owner says who it is: one of those who have the number, or (`link`) any other, whose number it then is. */
  pick(identity: string, link = false): void {
    const asked = this.asked;
    if (!asked || !this.still(this.turn)) return;
    this.close();
    this.world.open(identity, link ? asked.number : undefined);
  }

  async invite(): Promise<void> {
    const asked = this.asked;
    if (!asked || asked.making || !this.still(this.turn)) return;
    const mine = this.turn;
    // With no name but the number, their chat takes none: the number is linked to it all the same.
    this.show({ ...asked, making: true, failed: null });
    try {
      const link = await this.world.invite(asked.number, /\p{L}/u.test(asked.name) ? asked.name : '');
      if (!this.still(mine)) return;
      await this.world.write(asked.number, link);
      if (this.still(mine)) this.close();
    } catch (error) {
      if (this.still(mine)) this.show({ ...asked, making: false, failed: error });
    }
  }

  close(): void {
    this.turn++;
    if (this.asked) this.show(null);
  }

  private still(turn: number): boolean {
    if (turn !== this.turn) return false;
    if (this.world.space() === this.within) return true;
    this.close();
    return false;
  }

  private show(asked: TalkAsk | null): void {
    this.asked = asked;
    this.world.show(asked);
  }
}
