// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The language speech is written out in (lib/speech-language.ts): the one heard unless one is
// chosen, kept apart for what the owner says and for what others send; a store that is slow or
// fails; the names and the search of the list; and that both sheets ask for it as they write out.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, test } from 'node:test';

import { LANGUAGES, languagesWith, namedLanguages, readSpeechLanguage } from '../lib/speech-language';
import { device } from '../modules/erevos-device';
import { slow, store } from './secure-memory';

type Kept = typeof import('../lib/speech-language');
let opened = 0;
/** The module as Erevos opens anew, with nothing read yet. */
const anew = (): Promise<Kept> => import(`../lib/speech-language.ts?opened=${++opened}`) as Promise<Kept>;

beforeEach(() => {
  store.clear();
  slow.set = 0;
  slow.get = undefined;
});

test('the languages are those the model knows, each once', () => {
  // OpenAI's whisper-small, the tokens between <|startoftranscript|> and <|translate|>.
  const model =
    'en zh de es ru ko fr ja pt tr pl ca nl ar sv it id hi fi vi he uk el ms cs ro da hu ta no th ur hr bg lt la mi ml cy sk te fa lv bn sr az sl kn et mk br eu is hy ne mn bs kk sq sw gl mr pa si km sn yo so af oc ka be tg sd gu am yi lo uz fo ht ps tk nn mt sa lb my bo tl mg as tt haw ln ha ba jw su';
  assert.deepEqual(LANGUAGES.map(([code]) => code).sort(), model.split(' ').sort());
  for (const [code, own, english] of LANGUAGES) assert.ok(own && english, code);
});

test('nothing kept, or something the model does not know, is the language heard', async () => {
  for (const raw of [null, '', 'xx', 'EL', 'el ', '{"a":1}']) assert.equal(readSpeechLanguage(raw), '');
  assert.equal(readSpeechLanguage('el'), 'el');
  store.set('erevos.speech-language', 'klingon');
  assert.equal(await (await anew()).speechLanguage('voice'), '');
});

test('a choice is kept after Erevos closes, one for what others send and one for what the owner says', async () => {
  const before = await anew();
  await before.setSpeechLanguage('write', 'el');
  await before.setSpeechLanguage('voice', 'de');
  const after = await anew();
  assert.equal(await after.speechLanguage('write'), 'el');
  assert.equal(await after.speechLanguage('voice'), 'de');
  // Automatic again, twice over: nothing of the choice stays.
  await after.setSpeechLanguage('voice', '');
  await after.setSpeechLanguage('voice', '');
  const last = await anew();
  assert.equal(await last.speechLanguage('voice'), '');
  assert.equal(await last.speechLanguage('write'), 'el');
});

test('words are not written out before what was kept is read', async () => {
  store.set('erevos.speech-language', 'el');
  slow.get = () => 20;
  assert.equal(await (await anew()).speechLanguage('voice'), 'el');
});

test('a language chosen while what was kept is still being read stands', async () => {
  store.set('erevos.speech-language', 'el');
  slow.get = () => 20;
  const kept = await anew();
  const reading = kept.speechLanguage('voice');
  void kept.setSpeechLanguage('voice', 'fr');
  assert.equal(await reading, 'fr');
  assert.equal(await kept.speechLanguage('voice'), 'fr');
});

test('a store that fails leaves the language heard, and a choice holds till Erevos closes', async () => {
  const get = slow.get;
  slow.get = () => {
    throw new Error('the keystore is gone');
  };
  const kept = await anew();
  assert.equal(await kept.speechLanguage('voice'), '');
  Object.defineProperty(slow, 'set', { configurable: true, get: () => { throw new Error('the keystore is gone'); }, set: () => undefined });
  try {
    await kept.setSpeechLanguage('voice', 'el');
    assert.equal(await kept.speechLanguage('voice'), 'el');
  } finally {
    Object.defineProperty(slow, 'set', { configurable: true, writable: true, value: 0 });
    slow.get = get;
  }
});

test('the list has the names the phone gives, the app language first, and its own where the phone has none', () => {
  const phone = device as unknown as { languageNames?: (codes: string[], into: string) => string[] };
  const was = phone.languageNames;
  try {
    let asked: string[] = [];
    phone.languageNames = (codes) => {
      asked = codes;
      return codes.map((code) => ({ el: 'Ελληνικά', de: 'Γερμανικά', sq: 'αλβανικά' })[code] ?? code);
    };
    const list = namedLanguages('el');
    assert.ok(asked.includes('jv') && !asked.includes('jw'));
    assert.equal(list.length, LANGUAGES.length);
    assert.equal(list[0].code, 'el');
    const name = (code: string) => list.find((l) => l.code === code)?.name;
    assert.equal(name('de'), 'Γερμανικά');
    assert.equal(name('sq'), 'Αλβανικά');
    assert.equal(name('jw'), 'Basa Jawa');
    assert.equal(name('haw'), 'ʻŌlelo Hawaiʻi');
    // Found by the name in the app's language, its own or English, without accents or case.
    for (const words of ['γερμαν', 'DEUTSCH', ' german ']) assert.deepEqual(languagesWith(list, words).map((l) => l.code), ['de'], words);
    assert.deepEqual(languagesWith(list, 'ελληνικα').map((l) => l.code), ['el']);
    assert.equal(languagesWith(list, 'klingon').length, 0);
    assert.equal(languagesWith(list, '  ').length, list.length);

    // A phone that fails, or a build before it: every language still there to choose.
    phone.languageNames = () => {
      throw new Error('no names');
    };
    assert.equal(namedLanguages('el').find((l) => l.code === 'de')?.name, 'Deutsch');
    phone.languageNames = undefined;
    assert.equal(namedLanguages('en').find((l) => l.code === 'de')?.name, 'German');
  } finally {
    phone.languageNames = was;
  }
});

test('each sheet writes out in its own choice, and the core is told it', () => {
  const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8');
  for (const [sheet, use] of [['speech-sheet', 'voice'], ['dictate-sheet', 'write']]) {
    const code = read(`../components/${sheet}.tsx`);
    assert.ok(code.includes(`await speechLanguage('${use}'))`), sheet);
    assert.ok(code.includes(`<SpeechLanguageRow use="${use}"`), sheet);
  }
  assert.ok(read('../lib/speech.ts').includes('read.subarray(0, 4), utf8(language))'));
});
