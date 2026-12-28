// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { device } from '../modules/erevos-device';
import { currentSpace, onSpaceChange } from '../lock/keys';
import { loadHiddenData, loadSpaceData, updateHiddenData, updateSpaceData, type SpaceData } from '../lock/space-data';
import { secureDelete } from './secure';
import { keyName, type StoreKey } from './store-key';

// The language the speech model writes in (lib/speech.ts): the one it hears by itself, unless the
// owner chose one (components/speech-language.tsx). What the owner says and what others say are
// often not in the same language, so each has its own choice: 'write' for Speak to write, 'voice'
// for a voice message in words. Each space keeps its own two, encrypted with its data
// (lock/space-data.ts), and so does each hidden place, for all its chats: a language chosen in
// hidden chats shows nowhere else, as it would tell of them. They go into a backup with that data,
// and to no linked device. No language needs a download of its own: the one model knows all.

export type SpeechUse = 'voice' | 'write';

/** '' for the language heard, or the code of one of LANGUAGES. */
export type SpeechLanguage = string;

/**
 * The languages the model knows (OpenAI's whisper/tokenizer.py): the code it knows each by, its
 * name in itself, and in English.
 */
export const LANGUAGES: readonly (readonly [code: string, own: string, english: string])[] = [
  ['af', 'Afrikaans', 'Afrikaans'],
  ['am', 'አማርኛ', 'Amharic'],
  ['ar', 'العربية', 'Arabic'],
  ['as', 'অসমীয়া', 'Assamese'],
  ['az', 'Azərbaycanca', 'Azerbaijani'],
  ['ba', 'Башҡортса', 'Bashkir'],
  ['be', 'Беларуская', 'Belarusian'],
  ['bg', 'Български', 'Bulgarian'],
  ['bn', 'বাংলা', 'Bengali'],
  ['bo', 'བོད་སྐད', 'Tibetan'],
  ['br', 'Brezhoneg', 'Breton'],
  ['bs', 'Bosanski', 'Bosnian'],
  ['ca', 'Català', 'Catalan'],
  ['cs', 'Čeština', 'Czech'],
  ['cy', 'Cymraeg', 'Welsh'],
  ['da', 'Dansk', 'Danish'],
  ['de', 'Deutsch', 'German'],
  ['el', 'Ελληνικά', 'Greek'],
  ['en', 'English', 'English'],
  ['es', 'Español', 'Spanish'],
  ['et', 'Eesti', 'Estonian'],
  ['eu', 'Euskara', 'Basque'],
  ['fa', 'فارسی', 'Persian'],
  ['fi', 'Suomi', 'Finnish'],
  ['fo', 'Føroyskt', 'Faroese'],
  ['fr', 'Français', 'French'],
  ['gl', 'Galego', 'Galician'],
  ['gu', 'ગુજરાતી', 'Gujarati'],
  ['ha', 'Hausa', 'Hausa'],
  ['haw', 'ʻŌlelo Hawaiʻi', 'Hawaiian'],
  ['he', 'עברית', 'Hebrew'],
  ['hi', 'हिन्दी', 'Hindi'],
  ['hr', 'Hrvatski', 'Croatian'],
  ['ht', 'Kreyòl ayisyen', 'Haitian Creole'],
  ['hu', 'Magyar', 'Hungarian'],
  ['hy', 'Հայերեն', 'Armenian'],
  ['id', 'Bahasa Indonesia', 'Indonesian'],
  ['is', 'Íslenska', 'Icelandic'],
  ['it', 'Italiano', 'Italian'],
  ['ja', '日本語', 'Japanese'],
  ['jw', 'Basa Jawa', 'Javanese'],
  ['ka', 'ქართული', 'Georgian'],
  ['kk', 'Қазақша', 'Kazakh'],
  ['km', 'ខ្មែរ', 'Khmer'],
  ['kn', 'ಕನ್ನಡ', 'Kannada'],
  ['ko', '한국어', 'Korean'],
  ['la', 'Latina', 'Latin'],
  ['lb', 'Lëtzebuergesch', 'Luxembourgish'],
  ['ln', 'Lingála', 'Lingala'],
  ['lo', 'ລາວ', 'Lao'],
  ['lt', 'Lietuvių', 'Lithuanian'],
  ['lv', 'Latviešu', 'Latvian'],
  ['mg', 'Malagasy', 'Malagasy'],
  ['mi', 'Māori', 'Maori'],
  ['mk', 'Македонски', 'Macedonian'],
  ['ml', 'മലയാളം', 'Malayalam'],
  ['mn', 'Монгол', 'Mongolian'],
  ['mr', 'मराठी', 'Marathi'],
  ['ms', 'Bahasa Melayu', 'Malay'],
  ['mt', 'Malti', 'Maltese'],
  ['my', 'မြန်မာ', 'Burmese'],
  ['ne', 'नेपाली', 'Nepali'],
  ['nl', 'Nederlands', 'Dutch'],
  ['nn', 'Norsk nynorsk', 'Norwegian Nynorsk'],
  ['no', 'Norsk', 'Norwegian'],
  ['oc', 'Occitan', 'Occitan'],
  ['pa', 'ਪੰਜਾਬੀ', 'Punjabi'],
  ['pl', 'Polski', 'Polish'],
  ['ps', 'پښتو', 'Pashto'],
  ['pt', 'Português', 'Portuguese'],
  ['ro', 'Română', 'Romanian'],
  ['ru', 'Русский', 'Russian'],
  ['sa', 'संस्कृतम्', 'Sanskrit'],
  ['sd', 'سنڌي', 'Sindhi'],
  ['si', 'සිංහල', 'Sinhala'],
  ['sk', 'Slovenčina', 'Slovak'],
  ['sl', 'Slovenščina', 'Slovenian'],
  ['sn', 'chiShona', 'Shona'],
  ['so', 'Soomaali', 'Somali'],
  ['sq', 'Shqip', 'Albanian'],
  ['sr', 'Српски', 'Serbian'],
  ['su', 'Basa Sunda', 'Sundanese'],
  ['sv', 'Svenska', 'Swedish'],
  ['sw', 'Kiswahili', 'Swahili'],
  ['ta', 'தமிழ்', 'Tamil'],
  ['te', 'తెలుగు', 'Telugu'],
  ['tg', 'Тоҷикӣ', 'Tajik'],
  ['th', 'ไทย', 'Thai'],
  ['tk', 'Türkmençe', 'Turkmen'],
  ['tl', 'Tagalog', 'Tagalog'],
  ['tr', 'Türkçe', 'Turkish'],
  ['tt', 'Татарча', 'Tatar'],
  ['uk', 'Українська', 'Ukrainian'],
  ['ur', 'اردو', 'Urdu'],
  ['uz', 'Oʻzbekcha', 'Uzbek'],
  ['vi', 'Tiếng Việt', 'Vietnamese'],
  ['yi', 'ייִדיש', 'Yiddish'],
  ['yo', 'Yorùbá', 'Yoruba'],
  ['zh', '中文', 'Chinese'],
];

/** Whose choice: the hidden place's these chats are, or null for the space that is open. */
export type SpeechPlace = { space: number; pocket: number; key: StoreKey } | null;

const FIELD = { voice: 'speechVoice', write: 'speechWrite' } as const satisfies Record<SpeechUse, keyof SpaceData>;

/** What was kept: a language the model knows, and anything else is the one heard. */
export function readSpeechLanguage(raw: string | null | undefined): SpeechLanguage {
  return LANGUAGES.some(([code]) => code === raw) ? raw! : '';
}

// Chosen since Erevos opened, by whose and for what: it counts before what is kept, which may be
// read before the choice is written, or never take it.
const chosen = new Map<string, SpeechLanguage>();
const listeners = new Set<() => void>();

// A test build kept one choice for the whole phone, one made in hidden chats too: it goes.
let older: Promise<unknown> | null = null;
function forgetOlder(): void {
  older ??= Promise.all(['erevos.speech-language', 'erevos.dictate-language'].map((name) => secureDelete(name))).catch(() => (older = null));
}

/** Where the choice of `place` is kept, as it is now: a space that closes meanwhile changes nothing of it. */
function keptAt(use: SpeechUse, place: SpeechPlace) {
  const { space, key } = place ?? currentSpace();
  const pocket = place?.pocket;
  return {
    name: `${use}/${space}/${pocket ?? ''}/${keyName(key)}`,
    load: () => (pocket === undefined ? loadSpaceData(space, key) : loadHiddenData(space, pocket, key)),
    save: (patch: Partial<SpaceData>) => (pocket === undefined ? updateSpaceData(space, key, patch) : updateHiddenData(space, pocket, key, patch)),
  };
}

/** The language to write in, once what was kept is read; the one heard where nothing can be read, or no space is open. */
export async function speechLanguage(use: SpeechUse, place: SpeechPlace): Promise<SpeechLanguage> {
  forgetOlder();
  try {
    const at = keptAt(use, place);
    const kept = chosen.has(at.name) ? '' : readSpeechLanguage((await at.load())[FIELD[use]]);
    return chosen.get(at.name) ?? kept;
  } catch {
    return '';
  }
}

/** Keeps the language to write in, '' for the one heard. It holds till Erevos closes even where it cannot be kept. */
export async function setSpeechLanguage(use: SpeechUse, language: SpeechLanguage, place: SpeechPlace): Promise<void> {
  try {
    const at = keptAt(use, place);
    const next = readSpeechLanguage(language);
    chosen.set(at.name, next);
    for (const listener of listeners) listener();
    await at.save({ [FIELD[use]]: next || undefined });
  } catch {
    // It holds till Erevos closes; with no space open there is nothing to choose for.
  }
}

/** The language chosen now, and each change of it; null until what was kept is read. */
export function useSpeechLanguage(use: SpeechUse, place: SpeechPlace): SpeechLanguage | null {
  const [language, setLanguage] = useState<SpeechLanguage | null>(null);
  useEffect(() => {
    let turn = 0;
    const read = () => {
      const mine = ++turn;
      void speechLanguage(use, place).then((now) => mine === turn && setLanguage(now));
    };
    // Another space opens: its own choice, and never the one before it meanwhile. It is told just before it is open.
    const off = onSpaceChange(() => {
      turn++;
      setLanguage(null);
      void Promise.resolve().then(read);
    });
    listeners.add(read);
    setLanguage(null);
    read();
    return () => {
      turn = -1;
      off();
      listeners.delete(read);
    };
  }, [use, place]);
  return language;
}

// Languages a phone may know by another code than the model: Javanese, and on an older Android the three it calls as Java first did.
const OTHER_CODES: Record<string, string> = { jw: 'jv', he: 'iw', id: 'in', yi: 'ji' };

/** A language as the owner picks it: its name in the app's language, or its own where the phone has none, and its own. */
export type NamedLanguage = { code: string; name: string; own: string; english: string };

/** The languages with their names in `lang`, the app's language, by name, but that one first. */
export function namedLanguages(lang: string): NamedLanguage[] {
  let names: string[] = [];
  try {
    // A phone that does not know a language gives its code back.
    names = device?.languageNames?.(LANGUAGES.map(([code]) => (code === 'jw' ? 'jv' : code)), lang) ?? [];
  } catch {
    // Each by its own name.
  }
  const list = LANGUAGES.map(([code, own, english], i) => {
    const said = names[i]?.trim();
    const known = said && said !== code && said !== OTHER_CODES[code] ? said : lang === 'en' ? english : own;
    return { code, name: known.charAt(0).toLocaleUpperCase() + known.slice(1), own, english };
  });
  list.sort((a, b) => Number(b.code === lang) - Number(a.code === lang) || a.name.localeCompare(b.name));
  return list;
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Those of `list` whose name, in the app's language, in their own or in English, has `words`, whatever the case and accents. */
export function languagesWith(list: NamedLanguage[], words: string): NamedLanguage[] {
  const asked = plain(words.trim());
  return asked ? list.filter((l) => [l.name, l.own, l.english].some((name) => plain(name).includes(asked))) : list;
}
