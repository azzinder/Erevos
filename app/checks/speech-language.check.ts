// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The language speech is written out in (lib/speech-language.ts): the one heard unless one is
// chosen, kept apart for what the owner says and for what others send, by each space and each
// hidden place; a store that is slow or fails, a space that closes; the names and the search of the list; and that both sheets ask for it as they write out.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { LANGUAGES, languagesWith, namedLanguages, readSpeechLanguage } from '../lib/speech-language';
import { setCurrentSpace } from '../lock/keys';
import { loadHiddenData, loadSpaceData, updateHiddenData, updateSpaceData } from '../lock/space-data';
import { device } from '../modules/erevos-device';
import { slow, store } from './secure-memory';

type Kept = typeof import('../lib/speech-language');
let opened = 0;
/** The module as Erevos opens anew, with nothing read yet. */
const anew = (): Promise<Kept> => import(`../lib/speech-language.ts?opened=${++opened}`) as Promise<Kept>;

const key = randomBytes(32);
/** A hidden place of the space open in these checks. */
const hidden = { space: 4, pocket: 1, key: randomBytes(32) };

beforeEach(() => {
  store.clear();
  slow.set = 0;
  slow.get = undefined;
  setCurrentSpace(4, key);
});

/** The store fails each write while `run` goes. */
async function writesFail(run: () => Promise<void>): Promise<void> {
  Object.defineProperty(slow, 'set', { configurable: true, get: () => { throw new Error('the keystore is gone'); }, set: () => undefined });
  try {
    await run();
  } finally {
    Object.defineProperty(slow, 'set', { configurable: true, writable: true, value: 0 });
  }
}

test('the languages are those the model knows, each once', () => {
  // OpenAI's whisper-small, the tokens between <|startoftranscript|> and <|translate|>.
  const model =
    'en zh de es ru ko fr ja pt tr pl ca nl ar sv it id hi fi vi he uk el ms cs ro da hu ta no th ur hr bg lt la mi ml cy sk te fa lv bn sr az sl kn et mk br eu is hy ne mn bs kk sq sw gl mr pa si km sn yo so af oc ka be tg sd gu am yi lo uz fo ht ps tk nn mt sa lb my bo tl mg as tt haw ln ha ba jw su';
  assert.deepEqual(LANGUAGES.map(([code]) => code).sort(), model.split(' ').sort());
  for (const [code, own, english] of LANGUAGES) assert.ok(own && english, code);
});

test('nothing kept, or something the model does not know, is the language heard', async () => {
  for (const raw of [null, undefined, '', 'xx', 'EL', 'el ', '{"a":1}']) assert.equal(readSpeechLanguage(raw), '');
  assert.equal(readSpeechLanguage('el'), 'el');
  assert.equal(await (await anew()).speechLanguage('voice', null), '');
  await updateSpaceData(4, key, { speechVoice: 'xx', speechWrite: 7 as unknown as string });
  assert.equal(await (await anew()).speechLanguage('voice', null), '');
  assert.equal('speechWrite' in (await loadSpaceData(4, key)), false);
  // One a test build kept for the whole phone is no space's, and goes.
  store.set('erevos.speech-language', 'el');
  store.set('erevos.dictate-language', 'el');
  assert.equal(await (await anew()).speechLanguage('voice', null), '');
  assert.deepEqual([...store.keys()], ['erevos.space.4']);
});

for (const [whose, place] of [['a space', null], ['a hidden place', hidden]] as const) {
  test(`a choice of ${whose} is kept after Erevos closes, one for what others send and one for what the owner says`, async () => {
    const before = await anew();
    // Both at once: neither undoes the other.
    await Promise.all([before.setSpeechLanguage('write', 'el', place), before.setSpeechLanguage('voice', 'de', place)]);
    const after = await anew();
    assert.equal(await after.speechLanguage('write', place), 'el');
    assert.equal(await after.speechLanguage('voice', place), 'de');
    // Automatic again, twice over: nothing of the choice stays.
    await after.setSpeechLanguage('voice', '', place);
    await after.setSpeechLanguage('voice', '', place);
    const last = await anew();
    assert.equal(await last.speechLanguage('voice', place), '');
    assert.equal(await last.speechLanguage('write', place), 'el');
    const data = place ? await loadHiddenData(4, 1, place.key) : await loadSpaceData(4, key);
    assert.equal('speechVoice' in data, false);
  });
}

test('each space and each hidden place has its own, before and after Erevos closes, and nothing readable outside them', async () => {
  const other = randomBytes(32);
  await updateSpaceData(5, other, {});
  const now = await anew();
  await now.setSpeechLanguage('voice', 'ar', hidden);
  await now.setSpeechLanguage('voice', 'el', null);
  for (const erevos of [now, await anew()]) {
    setCurrentSpace(4, key);
    assert.equal(await erevos.speechLanguage('voice', null), 'el');
    assert.equal(await erevos.speechLanguage('voice', hidden), 'ar');
    assert.equal(await erevos.speechLanguage('voice', { ...hidden, pocket: 2 }), '', 'another hidden place');
    assert.equal(await erevos.speechLanguage('voice', { ...hidden, key: randomBytes(32) }), '', 'a key that does not open it');
    setCurrentSpace(5, other);
    assert.equal(await erevos.speechLanguage('voice', null), '', 'another space');
  }
  assert.equal((await loadSpaceData(4, key)).speechVoice, 'el', "the hidden place's is not in the space's data");
  assert.deepEqual([...store.keys()].filter((name) => /speech|dictate/.test(name)), []);
  // As long as before a choice, so its length tells nothing either.
  await updateHiddenData(4, 2, hidden.key, {});
  assert.equal(store.get('erevos.hidden1.4')!.length, store.get('erevos.hidden2.4')!.length);
});

test('with no space open nothing is chosen, nor kept for the next one to open', async () => {
  const kept = await anew();
  setCurrentSpace(null);
  await kept.setSpeechLanguage('voice', 'de', null);
  assert.equal(await kept.speechLanguage('voice', null), '');
  assert.equal(store.size, 0);
  setCurrentSpace(4, key);
  assert.equal(await kept.speechLanguage('voice', null), '');
});

test('a space that closes while a choice is written: it is kept in that space, not in the next', async () => {
  const other = randomBytes(32);
  const kept = await anew();
  slow.set = 20;
  const writing = kept.setSpeechLanguage('voice', 'el', null);
  setCurrentSpace(5, other);
  await writing;
  assert.equal(await kept.speechLanguage('voice', null), '');
  assert.equal((await loadSpaceData(4, key)).speechVoice, 'el');
  assert.equal(store.has('erevos.space.5'), false);
});

test('words are not written out before what was kept is read', async () => {
  await updateSpaceData(4, key, { speechVoice: 'el' });
  slow.get = () => 20;
  assert.equal(await (await anew()).speechLanguage('voice', null), 'el');
});

test('a language chosen while what was kept is still being read stands', async () => {
  await updateSpaceData(4, key, { speechVoice: 'el' });
  const kept = await anew();
  slow.get = () => 20;
  const reading = kept.speechLanguage('voice', null);
  const writing = kept.setSpeechLanguage('voice', 'fr', null);
  assert.equal(await reading, 'fr');
  await writing;
  assert.equal(await kept.speechLanguage('voice', null), 'fr');
});

test('a choice counts at once while its write is slow, and the last of two stays', async () => {
  await updateSpaceData(4, key, { speechVoice: 'el' });
  const kept = await anew();
  slow.set = 20;
  const first = kept.setSpeechLanguage('voice', 'de', null);
  assert.equal(await kept.speechLanguage('voice', null), 'de', 'not the one still kept');
  const second = kept.setSpeechLanguage('voice', 'fr', null);
  await Promise.all([first, second]);
  assert.equal(await kept.speechLanguage('voice', null), 'fr');
  assert.equal(await (await anew()).speechLanguage('voice', null), 'fr');
});

test('a store that fails leaves the language heard, and a choice holds till Erevos closes', async () => {
  await updateSpaceData(4, key, { speechVoice: 'de' });
  const kept = await anew();
  slow.get = () => {
    throw new Error('the keystore is gone');
  };
  assert.equal(await kept.speechLanguage('voice', null), '');
  slow.get = undefined;
  await writesFail(async () => {
    await kept.setSpeechLanguage('voice', 'el', null);
    assert.equal(await kept.speechLanguage('voice', null), 'el');
  });
  assert.equal(await kept.speechLanguage('voice', null), 'el', 'not the one kept before');
  // Chosen again once the store answers: kept.
  await kept.setSpeechLanguage('voice', 'el', null);
  assert.equal(await (await anew()).speechLanguage('voice', null), 'el');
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

    // An older Android that does not know Hebrew, Indonesian or Yiddish gives back its own old code of each.
    phone.languageNames = (codes) => codes.map((code) => ({ he: 'iw', id: 'in', yi: 'ji' })[code] ?? code);
    const old = namedLanguages('el');
    for (const [code, own] of [['he', 'עברית'], ['id', 'Bahasa Indonesia'], ['yi', 'ייִדיש']]) assert.equal(old.find((l) => l.code === code)?.name, own);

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
    assert.ok(code.includes(`await speechLanguage('${use}', place))`), sheet);
    assert.ok(code.includes(`<SpeechLanguageRow use="${use}"`), sheet);
  }
  // The chats of a hidden place are never shown without saying whose choice counts in them.
  const chats = read('../app/chat.tsx').split('<Chat hiddenKey={hiddenKey}');
  assert.equal(chats.length, 3);
  for (const before of chats.slice(0, -1)) assert.match(before, /<SpeechPlaceProvider value=\{speechPlace\}>\s*$/);
  assert.ok(read('../lib/speech.ts').includes('read.subarray(0, 4), utf8(language))'));
});
