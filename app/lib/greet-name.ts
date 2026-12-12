// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home's greeting with the space's own name (#166, his word on APK 128: «Καλημέρα Νεκτάριε»):
// the first word of My name (Settings), in Greek called as one calls a person (the vocative) where
// the ending says how; none when no name is set.

import { lang, t } from './i18n';

const GREEK = /^[Ͱ-Ͽἀ-῿]+$/;
const ACCENTED = /[άέήίΐόύΰώ]/;
// A vowel or a pair said as one (αι, ει, οι, ου, αυ, ευ), each one syllable's heart.
// Names whose ending the spelling alone does not tell: longer ones stressed on the second from the
// end that still take -ε, and two-syllable -ιος said as one sound that take -ο.
const CALLED: Record<string, string> = {
  κωνσταντίνος: 'Κωνσταντίνε',
  αυγουστίνος: 'Αυγουστίνε',
  στέλιος: 'Στέλιο',
  μανώλιος: 'Μανώλιο',
  σωτήριος: 'Σωτήριε',
};
const SOUNDS = /(αι|αί|ει|εί|οι|οί|ου|ού|αυ|αύ|ευ|εύ|ι(?=[αάεέοόωώ])|[αάεέηήιίϊΐοόυύϋΰωώ])/g;

/** The Greek vocative of a first name, as said to the person: Νεκτάριος → Νεκτάριε, Γιώργος → Γιώργο, Κώστας → Κώστα. */
export function greekCalled(name: string): string {
  if (!GREEK.test(name) || name.length < 3) return name;
  // All in capitals (his choice on APK 130: «ΝΕΚΤΑΡΙΕ»): called in capitals where the ending alone
  // says how; -ος, whose ending hangs on the stress capitals do not show, stays as written.
  if (name === name.toUpperCase()) return capitalsCalled(name);
  const low = name.toLowerCase();
  if (CALLED[low]) return CALLED[low];
  // -ιος, -ειος (Νεκτάριος, Δημήτριος, Βασίλειος): -ιε.
  if (/ι(ο|ό)ς$/.test(low)) return name.slice(0, -2) + (low.endsWith('ός') ? 'έ' : 'ε');
  if (/(ος|ός)$/.test(low)) {
    // Stressed on the third syllable from the end (Νικόλαος, Αλέξανδρος, Άγγελος): -ε; else -ο (Γιώργος, Νίκος).
    const sounds = low.match(SOUNDS) ?? [];
    const stressed = sounds.findIndex((one) => ACCENTED.test(one));
    const fromEnd = stressed < 0 ? 0 : sounds.length - stressed;
    if (low.endsWith('ός')) return name.slice(0, -2) + 'έ';
    return name.slice(0, -2) + (fromEnd >= 3 ? 'ε' : 'ο');
  }
  // -ης, -ας, -ής, -άς (Γιάννης, Κώστας, Θωμάς): the ς goes.
  if (/(ης|ής|ας|άς)$/.test(low)) return name.slice(0, -1);
  return name;
}

/** A name in capitals, called: ΝΕΚΤΑΡΙΟΣ → ΝΕΚΤΑΡΙΕ, ΓΙΑΝΝΗΣ → ΓΙΑΝΝΗ, ΚΩΣΤΑΣ → ΚΩΣΤΑ; ΓΙΩΡΓΟΣ stays. */
function capitalsCalled(name: string): string {
  const plain = (word: string) => word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const low = plain(name);
  const known = Object.keys(CALLED).find((key) => plain(key) === low);
  if (known) return plain(CALLED[known]).toUpperCase();
  if (/ιος$/.test(low)) return name.slice(0, -2) + 'Ε';
  if (/ος$/.test(low)) return name;
  if (/(ης|ας)$/.test(low)) return name.slice(0, -1);
  return name;
}

/** What follows the greeting: the first word of My name, called in Greek, or '' with none. */
export function greetedName(myName: string, lang: string): string {
  const first = myName.trim().split(/\s+/)[0] ?? '';
  if (!first) return '';
  return lang === 'el' ? greekCalled(first) : first;
}

/**
 * To whom a message is written, in Greek, with the article as one says it (12-12, the field of a chat:
 * «Γράψε στην Άννα», «Γράψε στον Γιώργο»): a name in Greek letters whose first word's ending tells
 * a man's (-ος, -ης, -ας: στον, each word in the accusative) or a woman's (-α, -η, -ω: στην); null
 * when the ending does not tell, or the name is not in Greek letters, for the plain words instead.
 */
export function greekTo(name: string): string | null {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length || !words.every((word) => GREEK.test(word))) return null;
  const low = words[0].toLowerCase();
  if (low.length < 2 || /(ες|ές)$/.test(low)) return null;
  if (/(ος|ός|ης|ής|ας|άς)$/.test(low)) {
    // A man's name: the ς of each word goes (Γιώργος Παππάς → Γιώργο Παππά).
    const shown = words.map((word) => (/(ος|ός|ης|ής|ας|άς|ΟΣ|ΗΣ|ΑΣ)$/.test(word) ? word.slice(0, -1) : word));
    return `στον ${shown.join(' ')}`;
  }
  // στην before a vowel and κ, π, τ, ξ, ψ, μπ, ντ, γκ, τσ, τζ (Άννα, Κατερίνα); στη before the rest (Μαρία).
  if (/[αάηήωώ]$/.test(low)) return `${/^([αάεέηήιίοόυύωώκπτξψ]|μπ|ντ|γκ|τσ|τζ)/.test(low) ? 'στην' : 'στη'} ${words.join(' ')}`;
  return null;
}

/** The field of a chat with a person: «Γράψε στην Άννα» in Greek where the name tells how, else «Message Anna». */
export function messageTo(name: string): string {
  const to = lang() === 'el' ? greekTo(name) : null;
  return to ? t('Write {to}', { to }) : t('Message {name}', { name });
}
