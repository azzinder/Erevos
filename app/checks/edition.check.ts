// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What the plain Erevos (lib/edition.ts, docs/editions.md) leaves out besides its modules: the
// guide's sections of the networks only Erevos+ has, and, once in each space that had an account
// on one of them, a word that it is kept for Erevos+ (lib/edition-notice.ts). Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { EREVOS_SECTIONS, guideFor, PLUS_SECTIONS } from '../guide/index';
import { guideSourceNow } from '../guide/sources';
import { bigWords } from '../lib/attachments';
import { randomBytes } from '../lib/crypto';
import { editionNote } from '../lib/edition-notice';
import { newNostrDm } from '../lib/nostr-dm';
import { inErevosLite, inLite, whatsNewFor } from '../lib/whats-new';
import { asEdition, editionName, guideNamed, inEdition, named, unmarkKept, withoutNetworks } from '../lib/edition';
import { KEEPS_EREVOS, KEEPS_SOME } from '../lib/edition-keeps';
import { editionSource } from '../lib/guide';
import { editionModules, modulesHere } from '../lib/modules';
import { EL } from '../i18n/el/index';
import { plural, setLang, tFor } from '../lib/i18n';
import { saveNostrDm } from '../lock/nostr-dm-data';
import { useWasmCore } from './wasm-core';
import { blobs, files } from './files-memory';
import { store } from './secure-memory';

useWasmCore();

test('the plain Erevos guide leaves out Matrix, XMPP and the chats with other Nostr apps; Erevos+ has them', () => {
  for (const lang of ['en', 'el'] as const) {
    const plus = guideFor(lang, 'plus')!.map((section) => section.id);
    const lite = guideFor(lang, 'erevos')!.map((section) => section.id);
    for (const id of PLUS_SECTIONS) {
      assert.ok(plus.includes(id), `${lang} ${id}`);
      assert.ok(!lite.includes(id), `${lang} ${id}`);
    }
    // Erevos's own Nostr, which carries its messages, stays.
    assert.ok(lite.includes('nostr'));
    assert.equal(lite.length, plus.length - PLUS_SECTIONS.length);
  }
});

test('the plain Erevos says once in a space that its Nostr account is kept for Erevos+, and nothing in Erevos+', async () => {
  store.clear();
  files.clear();
  blobs.clear();
  const key = randomBytes(32);
  const other = randomBytes(32);
  await saveNostrDm(0, key, await newNostrDm());
  assert.equal(await editionNote(0, key, 'plus'), null);
  const said = await editionNote(0, key, 'erevos');
  assert.ok(said?.includes('Nostr'));
  assert.ok(said?.includes('Erevos+'));
  // Once only in that space.
  assert.equal(await editionNote(0, key, 'erevos'), null);
  // A space with no such account: nothing to say.
  assert.equal(await editionNote(1, other, 'erevos'), null);
  // What is kept shows neither the spaces' keys nor the networks.
  const kept = store.get('erevos.edition-told') ?? '';
  assert.doesNotMatch(kept, /nostr|matrix|xmpp/i);
  assert.equal((JSON.parse(kept) as string[]).length, 2);
});

test("the plain Erevos's What's new leaves out what is of Matrix, XMPP and chats with other Nostr apps, but says they are in Erevos+", () => {
  const plus = whatsNewFor('99.0.0', 'plus');
  const lite = whatsNewFor('99.0.0', 'erevos');
  // Erevos+ folds the plain releases after 7.0.0 into its own (lib/whats-new.ts asPlus): each of its releases is one of the plain Erevos's.
  assert.ok(plus.every((v) => lite.some((w) => w.version === v.version)));
  const all = (list: typeof plus) => list.flatMap((v) => [...v.forYou, ...v.underTheHood]);
  for (const text of all(lite)) {
    if (text.startsWith('**Matrix, XMPP and Nostr chats are in Erevos+**')) continue;
    assert.doesNotMatch(text, /\bMatrix\b|\bXMPP\b|other Nostr apps/, text);
  }
  // What's new started again at 3.0.0-beta.1, so the rule is held on lines of its own kind too.
  assert.equal(inLite('**A simpler field in Matrix and XMPP chats**: …'), false);
  assert.equal(inLite('**Chats with other Nostr apps**: …'), false);
  assert.equal(inLite('**Matrix, XMPP and Nostr chats are in Erevos+**: …'), true);
  // A change of Erevos's own that only names another app in passing stays.
  assert.equal(inLite('**Voice messages in Opus**, as WhatsApp and Signal send them.'), true);
});

test("each edition says its own name, in every language's words", () => {
  assert.equal(editionName('plus'), 'Erevos+');
  assert.equal(editionName('erevos'), 'Erevos');
  assert.equal(named('Καλώς ήρθες στο Erevos', 'plus'), 'Καλώς ήρθες στο Erevos+');
  assert.equal(named('Erevos 7.1.3 ist da.', 'plus'), 'Erevos+ 7.1.3 ist da.');
  assert.equal(named('Erevos+ stays', 'plus'), 'Erevos+ stays');
  assert.equal(named('Willkommen bei Erevos', 'erevos'), 'Willkommen bei Erevos');
  // Names that are more than the app stay: ErevosGram, a repository, a file.
  assert.equal(named('ErevosGram, azzinder/Erevos, Erevos.apk, erevos-web', 'plus'), 'ErevosGram, azzinder/Erevos, Erevos.apk, erevos-web');
  assert.equal(named('Erevos contacts and Erevos.', 'plus'), 'Erevos+ contacts and Erevos+.');
  // Words that speak of the two editions apart, or of whose Erevos is, stay as written.
  assert.equal(asEdition('The next update is the plain Erevos. It installs over Erevos+.', 'plus'), 'The next update is the plain Erevos. It installs over Erevos+.');
  assert.equal(asEdition('Erevos, by azzinder', 'plus'), 'Erevos, by azzinder');
  assert.equal(asEdition('Open Erevos', 'erevos'), 'Open Erevos');
  assert.equal(guideNamed('Erevos+ has Matrix, and\nErevos has not.\n\nErevos opens.', 'plus'), 'Erevos+ has Matrix, and\nErevos has not.\n\nErevos+ opens.');
  assert.equal(guideNamed('Erevos opens.\n- Erevos+ has Matrix; Erevos has not.\n**Erevos, by azzinder.**', 'plus'), 'Erevos+ opens.\n- Erevos+ has Matrix; Erevos has not.\n**Erevos, by azzinder.**');
});

test('the app says Erevos+ in its own words when the checks do not ask for the plain names', () => {
  const flags = globalThis as { __EREVOS_PLAIN_NAMES__?: boolean };
  const was = flags.__EREVOS_PLAIN_NAMES__;
  try {
    flags.__EREVOS_PLAIN_NAMES__ = false;
    assert.equal(tFor('plus', 'Open Erevos'), 'Open Erevos+');
    assert.equal(tFor('erevos', 'Open Erevos'), 'Open Erevos');
    assert.equal(tFor('plus', 'Erevos, by azzinder'), 'Erevos, by azzinder');
    assert.equal(tFor('plus', 'Erevos {version} is out.', { version: '7.0.3' }), 'Erevos+ 7.0.3 is out.');
  } finally {
    flags.__EREVOS_PLAIN_NAMES__ = was;
  }
  assert.equal(tFor('plus', 'Open Erevos'), 'Open Erevos');
});

test("Erevos+ keeps «Erevos» where it speaks of the other person's app or of what both editions share", async () => {
  // Each kept text is one of the app's, with the name in it: none is left over from words that changed.
  for (const text of KEEPS_EREVOS) {
    assert.ok(text in EL, text);
    assert.match(text, /(?<![\w/.-])Erevos(?![\w+/-])/, text);
  }
  for (const [text, keep] of KEEPS_SOME) {
    assert.ok(text in EL && !KEEPS_EREVOS.has(text), text);
    assert.equal(text.match(/(?<![\w/.-])Erevos(?![\w+/-])(?!\.\w)/g)?.length, keep.length, text);
    assert.ok(keep.includes(true) && keep.includes(false), text);
  }
  const flags = globalThis as { __EREVOS_PLAIN_NAMES__?: boolean };
  const was = flags.__EREVOS_PLAIN_NAMES__;
  try {
    flags.__EREVOS_PLAIN_NAMES__ = false;
    const theirs = 'Asked, joining once Erevos is open on their phone: {names}';
    assert.ok(KEEPS_EREVOS.has(theirs));
    assert.equal(tFor('plus', theirs, { names: 'Ann' }), 'Asked, joining once Erevos is open on their phone: Ann');
    // What says a file is over what an older app takes (#273): the words of it are read in the other's app.
    const older = [...KEEPS_EREVOS].filter((text) => /over 100 MB|too large for this version/.test(text));
    assert.equal(older.length, 3);
    assert.equal(bigWords({ size: 150 * 1024 * 1024 }).includes('this version of Erevos.'), true);
    for (const text of older) for (const edition of ['plus', 'lite'] as const) assert.equal(tFor(edition, text), text);
    assert.equal(tFor('plus', 'Open Erevos'), 'Open Erevos+');
    // The wall (#315) reaches contacts whichever their edition.
    const wall = [...KEEPS_EREVOS].filter((text) => /contacts in Erevos|as they open Erevos|each opens Erevos/.test(text));
    assert.equal(wall.length, 4);
    for (const text of wall) assert.equal(tFor('plus', text), text);
    // A text of both: only this app's «Erevos» says Erevos+, in English and in a translation with as many.
    const both = '{number} has Erevos. Messages to that number now go through Erevos, end-to-end encrypted.';
    assert.deepEqual(KEEPS_SOME.get(both), [true, false]);
    assert.equal(tFor('plus', both, { number: '+30' }), '+30 has Erevos. Messages to that number now go through Erevos+, end-to-end encrypted.');
    await setLang('el');
    const greek = tFor('plus', both, { number: '+30' });
    assert.equal((greek.match(/Erevos\+/g) ?? []).length, 1, greek);
    assert.ok(greek.indexOf('Erevos+') > greek.indexOf('Erevos '), greek);
  } finally {
    await setLang('en');
    flags.__EREVOS_PLAIN_NAMES__ = was;
  }
  // The guide: a marked «Erevos» stays, the others in the same paragraph are Erevos+'s, and no mark shows.
  assert.equal(guideNamed('Erevos looks for other {=Erevos} phones.', 'plus'), 'Erevos+ looks for other Erevos phones.');
  assert.equal(guideNamed('Erevos looks for other {=Erevos} phones.', 'erevos'), 'Erevos looks for other Erevos phones.');
  assert.equal(guideNamed('Erevos looks for other {=Erevos} phones.', 'lite'), 'Erevos Lite looks for other Erevos phones.');
  assert.equal(unmarkKept('a {=Erevos} b'), 'a Erevos b');
  // A post deleted goes as the other's app opens, and both sides need this version: two of theirs.
  for (const lang of ['de', 'el', 'en', 'es', 'fr', 'it', 'pt', 'sh'] as const) {
    const wall = readFileSync(new URL(`../guide/${lang}.ts`, import.meta.url), 'utf8').split('{#channels}')[1].split('{#paths}')[0];
    assert.equal(wall.split('\n> ').slice(1).join(' ').match(/\{=Erevos\}/g)?.length, 2, lang);
  }
  for (const lang of ['de', 'el', 'en', 'es', 'fr', 'it', 'pt', 'sh'] as const) {
    for (const section of guideFor(lang, 'plus')!) assert.doesNotMatch(JSON.stringify(section), /\{=/, `${lang} ${section.id}`);
  }
});

test("a file straight from phone to phone needs both to have «Erevos» open, whichever theirs is, and is of its own chats (#275)", async () => {
  const both = [...KEEPS_EREVOS].filter((text) => text.includes('goes straight from phone to phone too'));
  const news = [...KEEPS_SOME.keys()].filter((text) => text.startsWith('**Photos and files straight from phone to phone**'));
  assert.deepEqual([both.length, news.length], [1, 1]);
  const flags = globalThis as { __EREVOS_PLAIN_NAMES__?: boolean };
  const was = flags.__EREVOS_PLAIN_NAMES__;
  try {
    flags.__EREVOS_PLAIN_NAMES__ = false;
    for (const lang of ['de', 'el', 'en', 'es', 'fr', 'it', 'pt', 'sh'] as const) {
      await setLang(lang);
      for (const [edition, name] of [['plus', 'Erevos+'], ['lite', 'Erevos Lite']] as const) {
        const names = (text: string) => text.match(/Erevos(?:\+| Lite)?/g);
        assert.deepEqual(names(tFor(edition, both[0]!)), ['Erevos'], `${lang} ${edition}`);
        assert.deepEqual(names(tFor(edition, news[0]!)), [name, 'Erevos'], `${lang} ${edition}`);
      }
      // The guide's paragraph of it, as its source is.
      const guide = readFileSync(new URL(`../guide/${lang}.ts`, import.meta.url), 'utf8');
      const said = guide.split(/\n(?=- )/).filter((item) => /\*\*SPEED\*\*/.test(item) && /32 M[Bo]/.test(item) && item.includes('ANONYMOUS'));
      assert.equal(said.length, 1, lang);
      assert.equal(said[0]!.split('{+')[0]!.match(/\{=Erevos\}|Erevos/g)?.join(), '{=Erevos}', lang);
      assert.equal(said[0]!.includes('{+'), true, lang);
    }
  } finally {
    await setLang('en');
    flags.__EREVOS_PLAIN_NAMES__ = was;
  }
});

test("Erevos Lite keeps «Erevos» for the other person's app, and its guide names what the app shows as the app does", async () => {
  const flags = globalThis as { __EREVOS_PLAIN_NAMES__?: boolean };
  const was = flags.__EREVOS_PLAIN_NAMES__;
  // The guide's words in bold, a line apart or the first sentence of a longer text of the app's.
  const bold = (text: string) => [...text.matchAll(/\*\*([^*]{1,200}?)\*\*/g)].map((found) => found[1]!.replace(/\s+/g, ' ').replace(/[.:]+$/, ''));
  const first = (text: string) => text.split(/(?<=[^.])[.:;] /)[0]!;
  // Not the app's own: the button of the server's sign-in page, and the app as F-Droid names it.
  const others = new Set(['Open Erevos', 'Erevos from F-Droid']);
  try {
    flags.__EREVOS_PLAIN_NAMES__ = false;
    assert.equal(tFor('lite', 'Their Erevos was last open {when}.', { when: 'today' }), 'Their Erevos was last open today.');
    assert.equal(tFor('lite', 'Asked, joining once Erevos is open on their phone: {names}', { names: 'Ann' }), 'Asked, joining once Erevos is open on their phone: Ann');
    assert.equal(tFor('lite', 'Open Erevos'), 'Open Erevos Lite');
    assert.equal(tFor('erevos', 'Their Erevos was last open {when}.', { when: 'today' }), 'Their Erevos was last open today.');
    const both = '{number} has Erevos. Messages to that number now go through Erevos, end-to-end encrypted.';
    assert.equal(tFor('lite', both, { number: '+30' }), '+30 has Erevos. Messages to that number now go through Erevos Lite, end-to-end encrypted.');
    assert.equal(tFor('erevos', both, { number: '+30' }), '+30 has Erevos. Messages to that number now go through Erevos, end-to-end encrypted.');
    // A code of the other person's newer Erevos, and this app to update.
    assert.equal(tFor('lite', 'That code is from a newer Erevos. Update Erevos, then touch again.'), 'That code is from a newer Erevos. Update Erevos Lite, then touch again.');
    assert.equal(tFor('lite', 'Their Erevos did not take the files; only the messages went'), 'Their Erevos did not take the files; only the messages went');
    assert.equal(tFor('lite', 'No phone with Erevos is near now.'), 'No phone with Erevos is near now.');
    assert.equal(plural(2, 'Ready for {names}. Their phone needs Erevos as its SMS app too.', 'Ready for {names}. Their phones need Erevos as their SMS app too.', { names: 'Ann, Bo' }), 'Ready for Ann, Bo. Their phones need Erevos as their SMS app too.');
    for (const lang of ['de', 'el', 'en', 'es', 'fr', 'it', 'pt', 'sh'] as const) {
      await setLang(lang);
      let held = 0;
      for (const edition of ['lite', 'erevos'] as const) {
        for (const section of guideFor(lang, edition)!) assert.doesNotMatch(JSON.stringify(section), /\{=/, `${lang} ${edition} ${section.id}`);
      }
      // What the app says in Erevos Lite for each of its texts, by what the plain Erevos says for it.
      const says = new Map<string, Set<string>>();
      const say = (plain: string, lite: string) => says.set(plain, (says.get(plain) ?? new Set()).add(lite));
      for (const key of Object.keys(EL)) {
        if (others.has(key)) continue;
        const plain = tFor('erevos', key);
        if (!plain.includes('Erevos')) continue;
        const lite = tFor('lite', key);
        say(plain.replace(/[.:]+$/, ''), lite.replace(/[.:]+$/, ''));
        // A first sentence that is the name alone («Erevos: an outing») is no label of its own.
        if (first(plain) !== plain && /Erevos/.test(first(plain)) && first(plain).includes(' ')) say(first(plain).replace(/[.:]+$/, ''), first(lite).replace(/[.:]+$/, ''));
      }
      // A mark inside words that only some editions have ({~…}, {+…}, {-…}) would end them at its own «}».
      for (const edition of ['lite', 'erevos', 'plus'] as const) {
        const whole = guideSourceNow(lang)!;
        assert.equal(editionSource(whole.replaceAll('{=Erevos}', '\u0001'), edition), editionSource(whole, edition).replaceAll('{=Erevos}', '\u0001'), `${lang} ${edition}`);
      }
      const source = editionSource(guideSourceNow(lang)!, 'lite');
      const plain = bold(unmarkKept(source));
      const lite = bold(guideNamed(source, 'lite'));
      assert.equal(lite.length, plain.length, lang);
      plain.forEach((words, at) => {
        const app = says.get(words);
        if (!app) return;
        held++;
        assert.ok(app.has(lite[at]!), `${lang}: the guide says «${lite[at]}», the app «${[...app].join('» / «')}»`);
      });
      // The rule holds something: every language's guide quotes texts of the app's that name it.
      assert.ok(held >= 30, `${lang} ${held}`);
    }
  } finally {
    await setLang('en');
    flags.__EREVOS_PLAIN_NAMES__ = was;
  }
});

test("Erevos Lite has Erevos's own chats alone, and says its own name", () => {
  assert.deepEqual(editionModules('lite'), ['erevos']);
  assert.deepEqual(modulesHere('android', null, 'lite'), ['erevos']);
  for (const module of ['phone', 'sms', 'collection', 'nostr', 'matrix', 'xmpp'] as const) assert.equal(inEdition(module, 'lite'), false, module);
  assert.equal(withoutNetworks('lite'), true);
  assert.equal(withoutNetworks('erevos'), true);
  assert.equal(withoutNetworks('plus'), false);
  assert.equal(editionName('lite'), 'Erevos Lite');
  assert.equal(named('Open Erevos', 'lite'), 'Open Erevos Lite');
  // Never twice, and names that are more than the app stay.
  assert.equal(named('Erevos Lite opens', 'lite'), 'Erevos Lite opens');
  assert.equal(named('ErevosGram, azzinder/Erevos, Erevos.apk', 'lite'), 'ErevosGram, azzinder/Erevos, Erevos.apk');
  assert.equal(asEdition('Choose Erevos+ or Erevos Lite', 'lite'), 'Choose Erevos+ or Erevos Lite');
});

test("Erevos Lite's guide and What's new leave out the Phone, the SMS and the Collection too", () => {
  for (const lang of ['en', 'el'] as const) {
    const erevos = guideFor(lang, 'erevos')!.map((section) => section.id);
    const lite = guideFor(lang, 'lite')!.map((section) => section.id);
    for (const id of [...PLUS_SECTIONS, ...EREVOS_SECTIONS]) assert.ok(!lite.includes(id), `${lang} ${id}`);
    for (const id of EREVOS_SECTIONS) assert.ok(erevos.includes(id), `${lang} ${id}`);
    assert.ok(lite.includes('relay') && lite.includes('nearby') && lite.includes('updates'));
  }
  const all = whatsNewFor('99.0.0', 'lite').flatMap((v) => [...v.forYou, ...v.underTheHood]);
  for (const text of all) assert.doesNotMatch(text, /\(#(?:phone|sms|collection)\)|\bSMS\b/, text);
  assert.equal(inErevosLite('**Quick texts** for SMS. See [SMS](#sms).'), false);
  assert.equal(inErevosLite('**Speed dial** on the Phone.'), false);
  assert.equal(inErevosLite('**The day stands out in every chat**.'), true);
});

test("Erevos Lite's app has no Camera: its icon among the phone's apps and what it opens leave its manifest", () => {
  type Node = { $: Record<string, string> };
  type Manifest = { manifest: { $: Record<string, string>; application: [Record<string, Node[]> & { $: Record<string, string> }] } };
  const plugin = createRequire(import.meta.url)('../plugins/with-edition-modules.js') as {
    CAMERA_NOT_IN_LITE: Record<'activity' | 'activity-alias', string[]>;
    removing: (manifest: Manifest, names: Record<string, string[]>) => Manifest;
  };
  // Everything the Collection's manifest declares for the camera is named to be removed, and nothing else of it.
  const theirs = readFileSync('modules/erevos-collection/android/src/main/AndroidManifest.xml', 'utf8');
  const declared = (kind: string) =>
    [...theirs.matchAll(new RegExp(`<${kind}\\s+android:name="([^"]+)"`, 'g'))].map((m) => m[1]!).filter((name) => /\.(Camera[A-Z]|ReviewActivity$)/.test(name)).sort();
  // The camera's own, and the one other cameras show what they took with (#230).
  assert.equal(declared('activity').length, 2);
  // Today's form and the nine drawn ones, in the six fixed colours and the theme's 36 (lib/launcher-forms.ts).
  assert.equal(declared('activity-alias').length, 462);
  assert.deepEqual([...plugin.CAMERA_NOT_IN_LITE.activity].sort(), declared('activity'));
  assert.deepEqual([...plugin.CAMERA_NOT_IN_LITE['activity-alias']].sort(), declared('activity-alias'));
  // Each alias has the activity that goes with it for its target, so none is left pointing at nothing.
  for (const target of theirs.matchAll(/android:targetActivity="([^"]+\.Camera[^"]*)"/g)) assert.ok(plugin.CAMERA_NOT_IN_LITE.activity.includes(target[1]!));
  // The app's manifest tells the merge to remove each of them, once however often it is asked, and keeps what it had.
  const app: Manifest = { manifest: { $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' }, application: [{ $: {}, activity: [{ $: { 'android:name': '.MainActivity' } }] } as never] } };
  const made = plugin.removing(plugin.removing(app, plugin.CAMERA_NOT_IN_LITE), plugin.CAMERA_NOT_IN_LITE);
  assert.equal(made.manifest.$['xmlns:tools'], 'http://schemas.android.com/tools');
  const application = made.manifest.application[0];
  const removed = (kind: string) => (application[kind] ?? []).filter((node) => node.$['tools:node'] === 'remove').map((node) => node.$['android:name']).sort();
  assert.deepEqual(removed('activity'), declared('activity'));
  assert.deepEqual(removed('activity-alias'), declared('activity-alias'));
  assert.deepEqual((application.activity ?? []).filter((node) => !node.$['tools:node']).map((node) => node.$['android:name']), ['.MainActivity']);
  // And the Collection, whose camera it is, is no part of Erevos Lite: its card under Launcher icons shows only with it.
  assert.equal(inEdition('collection', 'lite'), false);
  assert.equal(inEdition('collection', 'erevos'), true);
});

test('Element Call is in Erevos+ alone, and every edition keeps web pages from telling Google where they go', () => {
  const plugin = createRequire(import.meta.url)('../plugins/with-edition-modules.js') as {
    NOT_IN_LITE: string[]; NOT_IN_EREVOS: string[]; excluding: (contents: string, names: string[]) => string;
  };
  assert.deepEqual(plugin.NOT_IN_EREVOS, ['erevos-webcall']);
  assert.deepEqual(plugin.NOT_IN_LITE, ['erevos-phone', 'erevos-sms', 'erevos-webcall']);
  assert.equal(inEdition('matrix', 'erevos') || inEdition('matrix', 'lite'), false);
  // Left out before the modules are found, and once, however often it is asked.
  const settings = 'expoAutolinking.useExpoModules()\n';
  const once = plugin.excluding(settings, plugin.NOT_IN_EREVOS);
  assert.match(once, /expoAutolinking\.exclude = \['erevos-webcall'\]\nexpoAutolinking\.useExpoModules\(\)/);
  assert.equal(plugin.excluding(once, plugin.NOT_IN_EREVOS), once);
  // WebView's Safe Browsing and metrics are turned off by a module that no edition leaves out.
  assert.ok(![...plugin.NOT_IN_LITE, ...plugin.NOT_IN_EREVOS].includes('erevos-call'));
  const manifest = readFileSync('modules/erevos-call/android/src/main/AndroidManifest.xml', 'utf8');
  assert.match(manifest, /WebView\.EnableSafeBrowsing" android:value="false"/);
  assert.match(manifest, /WebView\.MetricsOptOut" android:value="true"/);
});

test("the guide's post-quantum calls keep «Erevos» for the other person's app, in every edition", async () => {
  // The other phone may have any edition: the lines say Erevos in Erevos Lite and Erevos+ too.
  const says = ['between two Erevos new enough', 'with an older Erevos on the other side', 'Between two Erevos new enough, its frames', 'between Erevos new enough, post-quantum too'];
  await setLang('en');
  for (const edition of ['lite', 'erevos', 'plus'] as const) {
    const whole = JSON.stringify(guideFor('en', edition));
    for (const line of says) assert.ok(whole.includes(line), `${edition}: ${line}`);
    const wrong = /(two|between) Erevos(\+| Lite) new enough|older Erevos(\+| Lite) on the other side/i.exec(whole);
    assert.equal(wrong && whole.slice(wrong.index - 80, wrong.index + 40), null, edition);
  }
});
