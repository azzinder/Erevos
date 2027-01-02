// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home screen as a stack of cards (components/home-stack.tsx), a choice of Appearance beside the
// list and the People map: which cards it has, in what order, and how each looks. Kept with the
// order of the space's chats (lock/chat-list-data.ts `home`), encrypted, as a card names a chat:
// never in the clear, never sent, and none of a hidden place's, whose chats are not among those a
// card can be made of. A chat that moves to hidden chats or is deleted takes its card along
// (lib/chat-list.ts dropChat), and a folder renamed or deleted its own. Self-contained, so it runs
// under plain Node for checks.

/** What a card shows. With `of` (OF_ONE): one network, chat, folder, channel, note, or card or ticket of the Collection. */
export const HOME_KINDS = [
  'unread', 'net', 'chat', 'folder', 'starred',
  'wall', 'channel',
  'calendar', 'myself', 'pinned', 'note', 'reminders',
  'photos', 'videos', 'music', 'files', 'radio', 'tv', 'immich', 'pass', 'tickets',
  'missed', 'favourites',
] as const;
export type HomeKind = (typeof HOME_KINDS)[number];
/** Those that are of one thing: several may be there, each of another. */
export const OF_ONE: ReadonlySet<HomeKind> = new Set<HomeKind>(['net', 'chat', 'folder', 'channel', 'note', 'pass']);
/** Those of the Collection, which asks for its password before it shows anything. */
export const OF_COLLECTION: ReadonlySet<HomeKind> = new Set<HomeKind>(['photos', 'videos', 'music', 'files', 'radio', 'tv', 'immich', 'pass', 'tickets']);

/** A card's colours: those of the Collection's cards (lib/card-face.ts CARD_PAINT), and `plain`, the look's own ground. */
export const HOME_COLOURS = ['plain', 'wine', 'pink', 'violet', 'navy', 'petrol', 'green', 'ochre', 'brick', 'graphite', 'cream'] as const;
export type HomeColour = (typeof HOME_COLOURS)[number];

export type HomeCard = {
  kind: HomeKind;
  /** A network's part (lib/inbox.ts InboxShow), a chat by its row's identity, a folder by its name, a channel's id, a note's id, a Collection file's id. */
  of?: string;
  /** Chosen by the owner; none, the kind's own. */
  colour?: HomeColour;
  /** Open each time home shows. */
  open?: true;
  /** Closed, it shows its name and its number only. */
  quiet?: true;
};

export const MAX_HOME_CARDS = 40;

/** Before the owner chooses. */
export const FIRST_CARDS: readonly HomeCard[] = [{ kind: 'unread' }, { kind: 'calendar' }, { kind: 'myself' }];

export const cardKey = (card: Pick<HomeCard, 'kind' | 'of'>): string => (card.of === undefined ? card.kind : `${card.kind}|${card.of}`);

/** What was kept, anything of the wrong shape, or of a later Erevos, left out; undefined when nothing was chosen. */
export function checkedCards(value: unknown): HomeCard[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>();
  const out: HomeCard[] = [];
  for (const item of value) {
    const c = (item ?? {}) as Record<string, unknown>;
    if (!(HOME_KINDS as readonly unknown[]).includes(c.kind)) continue;
    const kind = c.kind as HomeKind;
    const one = OF_ONE.has(kind);
    if (one && !(typeof c.of === 'string' && c.of.length > 0 && c.of.length <= 600)) continue;
    const card: HomeCard = {
      kind,
      ...(one ? { of: c.of as string } : {}),
      ...((HOME_COLOURS as readonly unknown[]).includes(c.colour) ? { colour: c.colour as HomeColour } : {}),
      ...(c.open === true ? { open: true as const } : {}),
      ...(c.quiet === true ? { quiet: true as const } : {}),
    };
    const key = cardKey(card);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(card);
    if (out.length === MAX_HOME_CARDS) break;
  }
  return out;
}

export const hasCard = (cards: readonly HomeCard[], card: Pick<HomeCard, 'kind' | 'of'>): boolean => cards.some((c) => cardKey(c) === cardKey(card));

/** With one more at the end; null when it is there already or there is no room. */
export const addCard = (cards: readonly HomeCard[], card: HomeCard): HomeCard[] | null => (hasCard(cards, card) || cards.length >= MAX_HOME_CARDS ? null : [...cards, card]);

export const dropCard = (cards: readonly HomeCard[], key: string): HomeCard[] => cards.filter((c) => cardKey(c) !== key);

/** The card moved to the place `to`. */
export function moveCard(cards: readonly HomeCard[], key: string, to: number): HomeCard[] {
  const card = cards.find((c) => cardKey(c) === key);
  if (!card) return [...cards];
  const rest = dropCard(cards, key);
  rest.splice(Math.max(0, Math.min(rest.length, to)), 0, card);
  return rest;
}

/** The place, among all the cards, next to the one shown after or before it: cards with nothing to show now are passed by. */
export function stepPlace(cards: readonly HomeCard[], shown: readonly string[], key: string, by: 1 | -1): number | null {
  const beside = shown[shown.indexOf(key) + by];
  if (!shown.includes(key) || beside === undefined) return null;
  return cards.findIndex((c) => cardKey(c) === beside);
}

export function changeCard(cards: readonly HomeCard[], key: string, change: { colour?: HomeColour | null; open?: boolean; quiet?: boolean }): HomeCard[] {
  return cards.map((card) => {
    if (cardKey(card) !== key) return card;
    const colour = change.colour === undefined ? card.colour : change.colour;
    return {
      kind: card.kind,
      ...(card.of === undefined ? {} : { of: card.of }),
      ...(colour ? { colour } : {}),
      ...((change.open ?? card.open) ? { open: true as const } : {}),
      ...((change.quiet ?? card.quiet) ? { quiet: true as const } : {}),
    };
  });
}

/** Whether what is not read shows a card for each network. */
export const unreadApart = (cards: readonly HomeCard[]): boolean => cards.some((c) => c.kind === 'net');

/** What is not read in one card, or a card for each of `nets`: where the other was, or first. */
export function splitUnread(cards: readonly HomeCard[], apart: boolean, nets: readonly string[]): HomeCard[] {
  const is = (c: HomeCard) => c.kind === 'unread' || c.kind === 'net';
  const at = cards.findIndex(is);
  const rest = cards.filter((c) => !is(c));
  const made: HomeCard[] = apart && nets.length > 0 ? nets.map((of) => ({ kind: 'net', of })) : [{ kind: 'unread' }];
  rest.splice(Math.max(0, at), 0, ...made);
  return rest.slice(0, MAX_HOME_CARDS);
}

// A small number from a text, the same each time.
function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return h;
}

const OWN: Partial<Record<HomeKind, HomeColour>> = {
  unread: 'plain', starred: 'ochre', wall: 'navy', calendar: 'brick', myself: 'petrol', pinned: 'ochre', reminders: 'green',
  photos: 'violet', videos: 'navy', music: 'pink', files: 'graphite', radio: 'petrol', tv: 'navy', immich: 'violet', pass: 'wine', tickets: 'wine',
  missed: 'graphite', favourites: 'green',
};
const NETS: Record<string, HomeColour> = { erevos: 'graphite', sms: 'green', matrix: 'petrol', xmpp: 'navy', nostr: 'violet' };
// Chats, folders and notes each in one of these, always the same one.
const MANY: readonly HomeColour[] = ['pink', 'navy', 'brick', 'green', 'violet', 'petrol', 'wine'];

/** A card's colour: as chosen, else its own. */
export function colourOf(card: HomeCard): HomeColour {
  if (card.colour) return card.colour;
  if (card.kind === 'net' && card.of && Object.hasOwn(NETS, card.of)) return NETS[card.of];
  return OWN[card.kind] ?? MANY[hash(card.of ?? card.kind) % MANY.length];
}

/** Tickets, the one that comes next first, then those without a time, then those whose day has passed, the latest first. */
export function ticketOrder<T extends { when: number | null }>(tickets: readonly T[], now: number): T[] {
  const DAY = 86_400_000;
  // One of earlier today is still at hand: a train that is late, a show that has begun.
  const turn = ({ when }: T) => (when === null ? 1 : when >= now - DAY / 2 ? 0 : 2);
  return [...tickets].sort((a, b) => turn(a) - turn(b) || (turn(a) === 2 ? b.when! - a.when! : (a.when ?? 0) - (b.when ?? 0)));
}
