// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { contrast, mixHex } from '../theme/colors';
import { CARD_COLORS, cardBarcode, type Barcode, type Card, type CardColor, type CardKind } from './collection-card';
import type { Pass, PassBarcode } from './pkpass';

// How a card or a pass of the Collection looks in the list (components/card-list.tsx), at the top
// of the maker and once opened: its colour, its icon, its name, the end of its number, its barcode.
// Only what the list shows is held, never a photo; of an identity card not its number, only its
// end. The lines engraved on it are drawn from its name, never from its number, so a picture of the
// list gives nothing of a number away. Self-contained, so it runs under plain Node for checks.

/** Each colour's ground and the ink that reads on it, 4.5:1 or more on every part of the card (checks/card-face.check.ts). */
export const CARD_PAINT: Record<CardColor, { ground: string; ink: string }> = {
  wine: { ground: '#8E1F3B', ink: '#FFFFFF' },
  pink: { ground: '#B3246B', ink: '#FFFFFF' },
  violet: { ground: '#5B2E91', ink: '#FFFFFF' },
  navy: { ground: '#1E3A7B', ink: '#FFFFFF' },
  petrol: { ground: '#0B5563', ink: '#FFFFFF' },
  green: { ground: '#1F6B3A', ink: '#FFFFFF' },
  ochre: { ground: '#EAB63F', ink: '#1D1503' },
  brick: { ground: '#A63D14', ink: '#FFFFFF' },
  graphite: { ground: '#39414D', ink: '#FFFFFF' },
  cream: { ground: '#EFE6D2', ink: '#221B10' },
};

/** A card's ground from its top to its bottom: a little lighter, itself, a little darker. */
export const cardShades = (ground: string): [string, string, string] => [mixHex(ground, '#FFFFFF', 0.1), ground, mixHex(ground, '#000000', 0.14)];

// A small number from a text, the same each time.
function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return h;
}

/** What a card made before kinds is: with photos and no barcode an identity card, else a membership card. */
export const kindOf = (card: Pick<Card, 'kind' | 'format' | 'front' | 'back'>): CardKind => card.kind ?? (!card.format && (card.front || card.back) ? 'id' : 'member');

/** The colour of a card that has none: always the same for its name; an identity card's graphite. */
export const colorOf = (card: Pick<Card, 'color' | 'name'>, kind: CardKind): CardColor => card.color ?? (kind === 'id' ? 'graphite' : CARD_COLORS[hash(card.name) % (CARD_COLORS.length - 2)]);

/** The icon on a card. */
export type CardIcon = 'bag' | 'book' | 'health' | 'gym' | 'car' | 'ticket' | 'id';

// Words, in the app's languages and without accents, that say what a card is of.
const WORDS: [CardIcon, RegExp][] = [
  ['car', /διπλωμα|αδεια οδηγ|driv(er|ing)|fuhrerschein|permis de conduire|permiso de conducir|carnet de conducir|patente|carta de conducao|vozack|βενζιν|parking|παρκινγκ/],
  ['book', /βιβλι|librar|bibliot|bibliothe|buch|livrari|libreri|knjiz|biblio/],
  ['health', /φαρμακ|pharmac|apothek|farmac|ljekarn|apotek|υγει|health|gesund|salud|sante|salute|saude|zdrav|αμκα|ehic/],
  ['gym', /γυμναστ|\bgym|fitness|fitnes|sportstudio|gimnas|palestra|academia|teretan|κολυμβ/],
];

/** The icon a card shows: what its name says it is of, else its kind's. */
export function cardIcon(kind: CardKind, name: string): CardIcon {
  if (kind === 'ticket') return 'ticket';
  const plain = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return WORDS.find(([, words]) => words.test(plain))?.[0] ?? (kind === 'id' ? 'id' : 'bag');
}

/** The end of a number as the list shows it: four characters, an identity card's three, and never more than half of it; '' for a text that is not a number (a link in a QR code). */
export function numberEnd(number: string, kind: CardKind): string {
  // A ticket's code says nothing to its owner.
  if (kind === 'ticket') return '';
  const clean = number.replace(/[\s-]/g, '');
  if (!clean || clean.length > 40 || !/^[\p{L}\d.$+%*]+$/u.test(clean)) return '';
  const most = Math.min(kind === 'id' ? 3 : 4, Math.floor(clean.length / 2));
  return most > 0 ? clean.slice(-most) : '';
}

/** What the list shows of a card or a pass. */
export type CardFace = {
  kind: CardKind;
  name: string;
  icon: CardIcon;
  ground: string;
  ink: string;
  /** At its right: the end of its number, with dots before it; of a pass when it is for (ms). */
  end: string;
  when: number | null;
  /** Its barcode, for the large cards; null for an identity card, which shows none in the list. */
  barcode: Barcode | PassBarcode | null;
  /** Whether the card opened shows a barcode. */
  scans: boolean;
  /** A pass's first lines (from, to, or the event), shown on the card open at the top. */
  lines: { label: string; value: string }[];
};

/** A card's face. */
export function cardFace(card: Card): CardFace {
  const kind = kindOf(card);
  const paint = CARD_PAINT[colorOf(card, kind)];
  const barcode = cardBarcode(card);
  return { kind, name: card.name, icon: cardIcon(kind, card.name), ...paint, end: numberEnd(card.number, kind), when: null, barcode: kind === 'id' ? null : barcode, scans: barcode !== null && kind !== 'id', lines: [] };
}

/** The ink on an issuer's colour: its own where it reads on every part of the card, else black or white. */
export function inkOn(ground: string, own: string | null): string {
  const shades = cardShades(ground);
  const least = (ink: string) => Math.min(...shades.map((s) => contrast(s, ink)));
  if (own && least(own) >= 4.5) return own;
  return least('#FFFFFF') >= least('#000000') ? '#FFFFFF' : '#000000';
}

export const PASS_GROUND = '#2B2D31';

/** A pass's face, in its issuer's colour. */
export function passFace(pass: Pass): CardFace {
  const ground = pass.colors.background ?? PASS_GROUND;
  const kind: CardKind = pass.style === 'storeCard' || pass.style === 'coupon' ? 'member' : 'ticket';
  const way = pass.style === 'boardingPass' && pass.primary.length === 2 ? pass.primary.map((f) => f.value).join(' – ') : '';
  const name = way || pass.logoText || pass.organization || pass.description;
  return {
    kind,
    name,
    icon: cardIcon(kind, name),
    ground,
    ink: inkOn(ground, pass.colors.foreground),
    end: '',
    when: pass.relevant,
    barcode: pass.barcode,
    scans: pass.barcode !== null,
    lines: (way ? pass.secondary.concat(pass.auxiliary) : pass.primary.concat(pass.secondary)).filter((f) => f.value).slice(0, 3).map(({ label, value }) => ({ label, value })),
  };
}

/** The face of a file not read: not on this device, damaged, or still being read. Its kind only where the file says it: a pass is a ticket. */
export function plainFace(name: string, pass: boolean): CardFace {
  const title = name.replace(/\.(erevoscard|pkpass|pkpasses)$/i, '');
  const kind: CardKind = pass ? 'ticket' : 'member';
  return { kind, name: title, icon: cardIcon(kind, title), ...CARD_PAINT.graphite, end: '', when: null, barcode: null, scans: false, lines: [] };
}

/** The lines engraved on a card, as on banknotes, drawn from `name` as one path on a 384 by 242 card. */
export function engraving(name: string): string {
  let r = hash(name) % 233280;
  const next = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  next();
  const f1 = 0.011 + next() * 0.012;
  const f2 = 0.02 + next() * 0.02;
  const p = next() * 6.28;
  const a = 34 + next() * 30;
  const cy = 95 + next() * 60;
  const tw = 0.05 + next() * 0.1;
  let d = '';
  for (let k = 0; k < 26; k++) {
    for (let x = -4; x <= 392; x += 6) {
      const e = 0.35 + 0.65 * Math.sin((Math.PI * (x + 60)) / 500);
      const y = cy + Math.sin(x * f1 + p + k * tw) * a * e + Math.sin(x * f2 - k * 0.13) * 18 + (k - 13) * 3.6 * Math.cos(x * 0.008 + p);
      d += `${x === -4 ? 'M' : 'L'}${x} ${y.toFixed(1)}`;
    }
  }
  return d;
}
