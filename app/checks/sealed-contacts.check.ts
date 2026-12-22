// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Contacts kept only in Erevos (lib/sealed-contacts.ts, lock/contacts-data.ts): sealed in their
// space or hidden chats, each seen only with its own key, the names they give numbers, and backups.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { callNumber, EMPTY_FIELDS, type Fields } from '../lib/contacts';
import { randomBytes, setHardCost, setPbkdf2, webCryptoPbkdf2 } from '../lib/crypto';
import { setOpenHiddenPlace } from '../lib/hidden-contacts';
import { importSealed, linkCard, linkedContact, linkPhoneContact, linkSealed, loadPlace, placeOf, removeSealed, saveSealed, sealedNames, setSealedPhoto, spacePlace, starSealed } from '../lib/sealed-contacts';
import { loadPhoto } from '../lock/avatar-photos';
import { backupKey, makeBackup, openBackup } from '../lock/backup';
import { FILE, loadContactsData } from '../lock/contacts-data';
import { setCurrentSpace } from '../lock/keys';
import { blobs, files } from './files-memory';
import { store } from './secure-memory';
import { useWasmCore } from './wasm-core';
import { ROOT } from './words';

useWasmCore();
// Argon2id at a small cost, so the many unlocks here run quick; its full cost has its own check.
setHardCost({ m: 64, t: 1 });

setPbkdf2(webCryptoPbkdf2()!);

const t = (name: string, fn: () => Promise<void>) =>
  test(name, async () => {
    store.clear();
    files.clear();
    blobs.clear();
    setOpenHiddenPlace(null);
    setCurrentSpace(null);
    await fn();
  });

const person = (given: string, number = ''): Fields => ({ ...EMPTY_FIELDS, given, phones: number ? [{ value: number, kind: 'mobile', label: '' }] : [] });

const hiddenPlace = (key: Uint8Array) => ({ space: 0, pocket: 1, key, erevos: () => [], messages: () => [], open: () => undefined, takeName: async () => '' });

const IDENTITY = 'ab'.repeat(32);
// A phone with no photos, files or voice messages: a backup of it has no parts.
const noParts = async (): Promise<string> => assert.fail('no parts');

t('a contact is kept sealed in its space, and changed in place', async () => {
  const key = randomBytes(32);
  setCurrentSpace(0, key);
  const id = await saveSealed(spacePlace(), null, person('Eleni', '+30 691 234 5678'));
  await starSealed(spacePlace(), id, true);
  await saveSealed(spacePlace(), id, { ...person('Eleni'), family: 'Papadopoulou' });
  const { contacts } = await loadPlace(spacePlace());
  assert.equal(contacts.length, 1);
  assert.equal(contacts[0].family, 'Papadopoulou');
  assert.deepEqual(contacts[0].phones, []);
  assert.equal(contacts[0].starred, true, 'a change keeps its star');
  assert.ok(!files.get(FILE)?.includes('Eleni'), 'nothing of it is in the file unsealed');
});

t('a contact without a name, number or email is not kept', async () => {
  setCurrentSpace(0, randomBytes(32));
  await assert.rejects(saveSealed(spacePlace(), null, { ...EMPTY_FIELDS, note: 'only a note' }));
  assert.equal((await loadPlace(spacePlace())).contacts.length, 0);
});

t('another space, and the hidden chats, see only their own', async () => {
  const key = randomBytes(32);
  const hiddenKey = randomBytes(32);
  setCurrentSpace(0, key);
  await saveSealed(spacePlace(), null, person('Space'));
  const hidden = placeOf(hiddenPlace(hiddenKey));
  await saveSealed(hidden, null, person('Hidden'));
  assert.deepEqual((await loadPlace(spacePlace())).contacts.map((c) => c.given), ['Space']);
  assert.deepEqual((await loadPlace(hidden)).contacts.map((c) => c.given), ['Hidden']);
  assert.equal((await loadContactsData('space', 1, randomBytes(32))).contacts.length, 0, 'another space finds none');
  assert.equal((await loadContactsData('hidden1', 0, key)).contacts.length, 0, "the space's key opens nothing of the hidden chats");
});

t('the names numbers have: the space, and the hidden chats only while open', async () => {
  const key = randomBytes(32);
  const hiddenKey = randomBytes(32);
  assert.deepEqual(await sealedNames(), {}, 'none while no space is open');
  setCurrentSpace(0, key);
  await saveSealed(spacePlace(), null, person('Eleni', '+30 (691) 234-5678'));
  await saveSealed(placeOf(hiddenPlace(hiddenKey)), null, person('Nikos', '6970000000'));
  assert.deepEqual(await sealedNames(), { '+306912345678': 'Eleni' });
  setOpenHiddenPlace(hiddenPlace(hiddenKey));
  assert.deepEqual(await sealedNames(), { '+306912345678': 'Eleni', '6970000000': 'Nikos' });
  setOpenHiddenPlace(null);
  assert.deepEqual(await sealedNames(), { '+306912345678': 'Eleni' });
});

t("a file's contacts imported into hidden chats are kept with them only, in one change, with their photos", async () => {
  setCurrentSpace(0, randomBytes(32));
  const hidden = placeOf(hiddenPlace(randomBytes(32)));
  await saveSealed(hidden, null, person('Nikos', '6970000000'));
  const done: number[] = [];
  const read = [
    { ...person('Maria', '6971111111'), photo: new Uint8Array([1, 2, 3]) },
    { ...person('Petros'), photo: null },
    { ...EMPTY_FIELDS, note: 'only a note', photo: null },
  ];
  assert.deepEqual(await importSealed(hidden, read, (n) => done.push(n)), { saved: 2, failed: 1 });
  assert.deepEqual(done, [1, 2, 3]);
  const { contacts } = await loadPlace(hidden);
  assert.deepEqual(contacts.map((c) => c.given), ['Nikos', 'Maria', 'Petros']);
  assert.deepEqual(await loadPhoto(contacts[1].photo!), new Uint8Array([1, 2, 3]));
  assert.equal(contacts[2].photo, null);
  assert.equal((await loadPlace(spacePlace())).contacts.length, 0, 'none of them in the space');
});

t("a file's contacts imported only in Erevos are sealed in the space, nowhere else, and unreadable where kept", async () => {
  setCurrentSpace(0, randomBytes(32));
  const hidden = placeOf(hiddenPlace(randomBytes(32)));
  const read = [
    { ...person('Marianthi', '6971111111'), photo: new Uint8Array([7]) },
    { ...person('Petros'), photo: null },
  ];
  assert.deepEqual(await importSealed(spacePlace(), read, () => undefined), { saved: 2, failed: 0 });
  const { contacts } = await loadPlace(spacePlace());
  assert.deepEqual(contacts.map((c) => c.given), ['Marianthi', 'Petros']);
  assert.deepEqual(await loadPhoto(contacts[0].photo!), new Uint8Array([7]));
  assert.equal((await loadPlace(hidden)).contacts.length, 0, 'none of them in the hidden chats');
  for (const text of files.values()) assert.ok(!text.includes('Marianthi') && !text.includes('6971111111'));
});

test("the import keeps a file's contacts only in Erevos as it starts, and each other choice says every app sees them", () => {
  const screen = readFileSync(join(ROOT, 'app/contact-import.tsx'), 'utf8');
  assert.match(screen, /const \[sealed, setSealed\] = useState\(\(\) => space !== null\);/);
  assert.match(screen, /const into = hidden \? place : sealed \? space : null;\s*const outcome = into \? await importSealed\(into, read\.fresh, setDone\) : await importVCards\(read\.fresh, account, setDone\);/);
  // Those past the most kept only in Erevos are said to be left out.
  assert.match(screen, /if \(into && outcome\.failed > 0 && \(await loadPlace\(into\)\)\.contacts\.length >= MAX_SEALED\) setNote\(t\('Erevos keeps \{n\} contacts of its own at most\.', \{ n: MAX_SEALED \}\)\);/);
  assert.match(screen, /\{space \? <Chip label=\{t\('Only in Erevos'\)\} selected=\{sealed\} onPress=\{\(\) => setSealed\(true\)\} \/> : null\}/);
  assert.match(screen, /t\("Encrypted in this space, and not in the phone's contacts: no other app sees them, nor any account the phone syncs with\."\)/);
  assert.equal(screen.match(/every app allowed to read contacts sees them\./g)?.length, 2);
  // Compared with all the space's contacts, the phone's and those only in Erevos, wherever they go.
  assert.match(screen, /const \[phone, own\] = await Promise\.all\(\[phoneHere \? phoneCards\(\) : \[\], space \? sealedCards\(space\) : \[\]\]\);\s*return \[\.\.\.phone, \.\.\.own\];/);
  // A new contact's choice says so too.
  assert.equal(readFileSync(join(ROOT, 'app/contact-edit.tsx'), 'utf8').match(/every app allowed to read contacts sees it\./g)?.length, 2);
});

t('a photo is sealed in its own file, and goes with its contact', async () => {
  setCurrentSpace(0, randomBytes(32));
  const id = await saveSealed(spacePlace(), null, person('Eleni'));
  await setSealedPhoto(spacePlace(), id, new Uint8Array([1, 2, 3]));
  const first = (await loadPlace(spacePlace())).contacts[0].photo!;
  assert.deepEqual(await loadPhoto(first), new Uint8Array([1, 2, 3]));
  await setSealedPhoto(spacePlace(), id, new Uint8Array([4, 5]));
  const second = (await loadPlace(spacePlace())).contacts[0].photo!;
  assert.equal(await loadPhoto(first), null, 'the photo before is deleted');
  assert.deepEqual(await loadPhoto(second), new Uint8Array([4, 5]));
  await removeSealed(spacePlace(), id);
  assert.equal(await loadPhoto(second), null);
  assert.equal(blobs.size, 0);
});

t('a phone contact or a sealed one is linked to one Erevos contact, or none', async () => {
  setCurrentSpace(0, randomBytes(32));
  await linkPhoneContact(spacePlace(), 'lookup-1', IDENTITY);
  await linkPhoneContact(spacePlace(), 'lookup-1', 'cd'.repeat(32));
  assert.deepEqual((await loadPlace(spacePlace())).links, [{ lookup: 'lookup-1', identity: 'cd'.repeat(32) }]);
  await linkPhoneContact(spacePlace(), 'lookup-1', '');
  assert.deepEqual((await loadPlace(spacePlace())).links, []);
  const id = await saveSealed(spacePlace(), null, person('Eleni'));
  await linkSealed(spacePlace(), id, IDENTITY);
  assert.equal((await loadPlace(spacePlace())).contacts[0].erevos, IDENTITY);
});

t('an Erevos contact linked by hand to a contact kept here is called on its mobile number', async () => {
  setCurrentSpace(0, randomBytes(32));
  const other = 'cd'.repeat(32);
  const number = async (identity: string) => callNumber((await linkedContact(spacePlace(), identity)).phones);
  assert.deepEqual(await linkedContact(spacePlace(), IDENTITY), { phones: [], lookup: '' });
  const id = await saveSealed(spacePlace(), null, {
    ...person('Eleni'),
    phones: [
      { value: '+30 210 123 4567', kind: 'home', label: '' },
      { value: '+30 691 234 5678', kind: 'mobile', label: '' },
    ],
  });
  assert.equal(await number(IDENTITY), '');
  await linkSealed(spacePlace(), id, IDENTITY);
  assert.equal(await number(IDENTITY), '+30 691 234 5678');
  assert.equal(await number(other), '');
  // A phone contact linked by hand: its number is the phone's to tell (lib/contact-book.ts linkedCardNumber).
  await linkPhoneContact(spacePlace(), 'lookup-1', other);
  assert.deepEqual(await linkedContact(spacePlace(), other), { phones: [], lookup: 'lookup-1' });
  assert.equal(callNumber([{ value: '+30 210 123 4567', kind: 'home', label: '' }]), '+30 210 123 4567');
  assert.equal(callNumber([]), '');
});

t('a contact is connected where it is kept: a phone contact in the space only, never in hidden chats, and its link moves', async () => {
  setCurrentSpace(0, randomBytes(32));
  const other = 'cd'.repeat(32);
  assert.equal(await linkCard(spacePlace(), { phone: { lookup: 'L1' }, sealed: null }, IDENTITY), true);
  assert.deepEqual((await loadPlace(spacePlace())).links, [{ lookup: 'L1', identity: IDENTITY }]);
  assert.equal(await linkCard(spacePlace(), { phone: { lookup: 'L1' }, sealed: null }, other), true);
  assert.deepEqual((await loadPlace(spacePlace())).links, [{ lookup: 'L1', identity: other }], 'it moves');
  const hidden = placeOf(hiddenPlace(randomBytes(32)));
  assert.equal(await linkCard(hidden, { phone: { lookup: 'L2' }, sealed: null }, IDENTITY), false);
  assert.deepEqual((await loadPlace(hidden)).links, []);
  assert.deepEqual((await loadPlace(spacePlace())).links, [{ lookup: 'L1', identity: other }], "the space's are as they were");
  const id = await saveSealed(hidden, null, person('Hidden'));
  assert.equal(await linkCard(hidden, { phone: null, sealed: { id } }, IDENTITY), true);
  assert.equal((await loadPlace(hidden)).contacts[0].erevos, IDENTITY);
});

t('a backup holds the sealed contacts, and leaves the file out when there is none', async () => {
  const key = randomBytes(32);
  setCurrentSpace(0, key);
  store.set('erevos.lock', 'x');
  const password = await backupKey('backup password');
  const before = await openBackup(await makeBackup(password, { parts: noParts }), 'backup password');
  assert.ok(!before.entries.some((e) => e.name === FILE), 'older versions still open it');
  await saveSealed(spacePlace(), null, person('Eleni'));
  const after = await openBackup(await makeBackup(password, { parts: noParts }), 'backup password');
  assert.ok(after.entries.some((e) => e.name === FILE));
});
