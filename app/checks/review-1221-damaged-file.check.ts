// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A sealed file cut short (as by the phone going off while it was written) is not read as an
// empty one, and nothing is saved over it: its owner is told, and chooses. (12-21 AI-assisted
// security review.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { DAMAGED, damagedFiles, fileDamaged, ownerShown, ownersGone, pageOwner, startDamagedAnew } from '../lock/damaged-files';
import { setOpenHiddenPlace, type OpenHiddenPlace } from '../lib/hidden-contacts';
import { setCurrentSpace } from '../lock/keys';
import { DamagedFileError, sealedFile } from '../lock/sealed-file';
import { files, wipe } from './review-1221-common';

type Data = { words: string[] };
const NAME = 'erevos-review-file';
const make = () => sealedFile<Data>({ name: NAME, empty: { words: [] }, checked: (v) => (v && Array.isArray((v as Data).words) ? (v as Data) : { words: [] }), block: 4096 });

async function cutShort() {
  wipe();
  const a = randomBytes(32);
  const b = randomBytes(32);
  const file = make();
  await file.save('space', 0, a, { words: ['one'] });
  await file.save('space', 1, b, { words: ['two'] });
  const whole = files.get(NAME)!;
  files.set(NAME, whole.slice(0, Math.floor(whole.length / 2)));
  return { a, b, half: files.get(NAME)! };
}

test('a file cut short is not read as empty: the read says it is damaged, and it is named', async () => {
  const { a } = await cutShort();
  await assert.rejects(make().load('space', 0, a), DamagedFileError);
  assert.deepEqual(damagedFiles(), [NAME]);
  await startDamagedAnew();
});

test('nothing is saved over a damaged file: it stays as it was found', async () => {
  const { a, b, half } = await cutShort();
  const again = make();
  await assert.rejects(again.save('space', 0, a, { words: ['new'] }), DamagedFileError);
  assert.equal(files.get(NAME), half);
  assert.equal(await again.opens('space', 1, b), false);
  await startDamagedAnew();
});

test('its owner may start it anew: the damaged one is set aside, not deleted', async () => {
  const { a, half } = await cutShort();
  const again = make();
  await assert.rejects(again.load('space', 0, a), DamagedFileError);
  await startDamagedAnew();
  assert.deepEqual(damagedFiles(), []);
  assert.equal(files.get(NAME + DAMAGED), half);
  assert.deepEqual(await again.load('space', 0, a), { words: [] });
  await again.save('space', 0, a, { words: ['new'] });
  assert.deepEqual(await again.load('space', 0, a), { words: ['new'] });
});

test('a file read whole again, as after a restore, is no longer named', async () => {
  const { a } = await cutShort();
  const again = make();
  await assert.rejects(again.load('space', 0, a), DamagedFileError);
  files.delete(NAME);
  await again.save('space', 0, a, { words: ['back'] });
  await again.load('space', 0, a);
  assert.deepEqual(damagedFiles(), []);
});

test('a damaged page of messages is named only while its owner is open, and no other space can set it aside', async () => {
  ownersGone();
  const key = randomBytes(32);
  // The second space is open; a page of its messages is found damaged.
  setCurrentSpace(1, key);
  files.set('erevos-page-one', 'x');
  fileDamaged('erevos-page-one', true, pageOwner('space', 1));
  assert.deepEqual(damagedFiles(), ['erevos-page-one']);
  // It closes, and the first opens: nothing is named there, and starting anew touches nothing.
  setCurrentSpace(null);
  assert.deepEqual(damagedFiles(), []);
  setCurrentSpace(0, key);
  assert.deepEqual(damagedFiles(), []);
  await startDamagedAnew();
  assert.equal(files.get('erevos-page-one'), 'x');
  assert.equal(files.has('erevos-page-one' + DAMAGED), false);
  // The chats of another space read from here (a chat moves there), and hidden chats read while closed: unnamed.
  fileDamaged('erevos-page-two', true, pageOwner('space', 1));
  fileDamaged('erevos-page-three', true, pageOwner('hidden', 0));
  assert.deepEqual(damagedFiles(), []);
  // The hidden chats open: theirs is named, read before they opened; they close, and it is not.
  setOpenHiddenPlace({ space: 0, pocket: 0 } as unknown as OpenHiddenPlace);
  assert.deepEqual(damagedFiles(), ['erevos-page-three']);
  setOpenHiddenPlace(null);
  assert.deepEqual(damagedFiles(), []);
  setCurrentSpace(null);
  ownerShown(pageOwner('space', 1));
  assert.deepEqual(damagedFiles(), []);
  ownersGone();
});
