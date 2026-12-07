// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { linkKind } from '../lib/link-kind';
import { randomBytes } from '../lib/crypto';
import { chatsNoted, cleanError, debugLogEntries, debugLogHidden, debugLogOn, debugLogText, FILE, moreText, note, noteError, openDebugLog, setDebugLog } from '../lib/debug-log';
import { readFile } from '../lib/files';
import { setCurrentSpace } from '../lock/keys';

// The log for testing (lib/debug-log.ts): off unless turned on, the open space's own, nothing of
// what a message says, nor names, numbers, addresses or links, and nothing while hidden chats are open.

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

async function openSpace(space: number, key: Uint8Array): Promise<() => void> {
  setCurrentSpace(space, key);
  const close = openDebugLog();
  await settle();
  return () => {
    close();
    setCurrentSpace(null);
  };
}

test('what is said beside a note: numbers, yes or no and short lowercase words only', () => {
  assert.equal(moreText({ count: 3, ok: true, way: 'relay-lora', none: null }), 'count=3 ok=yes way=relay-lora none=-');
  assert.equal(moreText({ host: 'erevos.lphl.nekten.eu', mail: 'a@b', name: 'Nikos', path: 'content/x', long: 'a'.repeat(41) }), 'host=? mail=? name=? path=? long=?');
  assert.equal(moreText({ 'Bad Name': 1 }), undefined);
  assert.equal(moreText(undefined), undefined);
});

test('an error keeps no address, link, quoted text, long number or key', () => {
  const said = cleanError(new Error('Cannot reach wss://erevos.lphl.nekten.eu:443/queue for "Maria" at 62.83.139.124, user nekten@example.org, phone 6912345678, key 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822c'));
  for (const gone of ['erevos', 'lphl', 'Maria', '62.83', 'nekten', '6912345678', '9f86d081']) assert.ok(!said.includes(gone), `${gone} in ${said}`);
  assert.ok(said.startsWith('Error: Cannot reach'), said);
  const typed = new TypeError('Network request failed');
  assert.equal(cleanError(typed), 'TypeError: Network request failed');
  assert.equal(cleanError('plain words'), 'Error: plain words');
  assert.ok(cleanError(new Error('x '.repeat(500))).length <= 170);
  // Names, other languages, phone numbers and host names are not ours to trust.
  assert.equal(cleanError(new Error('No contact Maria Papadopoulou in group Οικογένεια')), 'Error: No contact … in group …');
  assert.equal(cleanError(new Error('call to +30 694 123 456 failed')), 'Error: call to … 694 … failed');
  assert.equal(cleanError(new Error('Αποτυχία για τον Γιώργο')), 'Error: …');
  assert.equal(cleanError(new Error('Unable to resolve host erevos-lphl: No address')), 'Error: Unable to resolve host … address');
  assert.equal(cleanError(new Error('Server said 423, try again in 30 s.')), 'Error: Server said 423, try again in 30 s.');
});

test('off unless turned on, then the open space notes; turned off, all of it goes', async () => {
  const key = randomBytes(32);
  const close = await openSpace(0, key);
  try {
    assert.equal(debugLogOn(), false);
    note('app', 'front');
    assert.deepEqual(debugLogEntries(), []);
    await setDebugLog(true);
    assert.equal(debugLogOn(), true);
    note('collection', 'delete-said', { outcome: 'deleted' });
    noteError('backup', new Error('Server said 423 for https://cloud.example.org/x'));
    const entries = debugLogEntries();
    assert.deepEqual(
      entries.map(([, area, what, more]) => [area, what, more]),
      [
        ['log', 'on', undefined],
        ['collection', 'delete-said', 'outcome=deleted'],
        ['backup', 'error', 'Error: Server said 423 for …'],
      ],
    );
    assert.match(debugLogText('head'), /^head\n.* log on\n.* collection delete-said outcome=deleted\n/);
    // Words that are not short lowercase ones are never noted.
    note('Bad Area', 'x');
    note('app', 'with space');
    assert.equal(debugLogEntries().length, 3);
    await setDebugLog(false);
    assert.equal(debugLogOn(), false);
    assert.deepEqual(debugLogEntries(), []);
  } finally {
    close();
  }
});

test('kept with the space, read again as it opens, and nothing of it is readable with another key', async () => {
  const key = randomBytes(32);
  let close = await openSpace(1, key);
  await setDebugLog(true);
  note('send', 'went', { way: 'relay' });
  close();
  await settle();
  const raw = await readFile(FILE);
  assert.ok(raw);
  assert.ok(!raw.includes('went') && !raw.includes('relay'));
  close = await openSpace(1, key);
  try {
    assert.equal(debugLogOn(), true);
    assert.ok(debugLogEntries().some(([, area, what]) => area === 'send' && what === 'went'));
  } finally {
    await setDebugLog(false);
    close();
  }
  close = await openSpace(1, randomBytes(32));
  try {
    assert.equal(debugLogOn(), false);
    assert.deepEqual(debugLogEntries(), []);
  } finally {
    close();
  }
});

test('the file is the same size whether a space keeps a log or none does', async () => {
  const key = randomBytes(32);
  const close = await openSpace(2, key);
  try {
    await setDebugLog(false);
    const off = (await readFile(FILE))!.length;
    await setDebugLog(true);
    for (let i = 0; i < 50; i++) note('app', 'front', { i });
    await setDebugLog(true);
    note('app', 'behind');
    close();
    await settle();
    const on = (await readFile(FILE))!.length;
    assert.ok(Math.abs(on - off) < 64, `${off} ${on}`);
  } finally {
    setCurrentSpace(null);
  }
  const again = await openSpace(2, key);
  await setDebugLog(false);
  again();
});

test('nothing a chat does is noted while hidden chats are open, and what pairs stays whole', async () => {
  const close = await openSpace(3, randomBytes(32));
  try {
    await setDebugLog(true);
    note('app', 'behind', undefined, true);
    debugLogHidden(true);
    note('send', 'went', { way: 'relay' });
    noteError('receive', new Error('lost'));
    // What says nothing of a chat is noted all the same, so nothing is missing from a pair.
    note('app', 'front', undefined, true);
    note('app', 'behind', undefined, true);
    // A question asked before hidden chats opened keeps its answer.
    debugLogHidden(false);
    const noted = chatsNoted();
    note('collection', 'delete-ask', { count: 1 }, noted);
    debugLogHidden(true);
    note('collection', 'delete-said', { outcome: 'deleted' }, noted);
    debugLogHidden(false);
    note('app', 'front', undefined, true);
    assert.deepEqual(
      debugLogEntries().map(([, area, what]) => `${area} ${what}`),
      ['log on', 'app behind', 'app front', 'app behind', 'collection delete-ask', 'collection delete-said', 'app front'],
    );
    await setDebugLog(false);
  } finally {
    close();
  }
});

test('a picked file is told by the kind of place it came from, never by its link', () => {
  assert.equal(linkKind('content://media/external/images/media/7'), 'media-images');
  assert.equal(linkKind('content://media/picker/0/com.android.providers.media.photopicker/media/1000000033'), 'photo-picker');
  assert.equal(linkKind('content://com.android.externalstorage.documents/document/primary%3ADCIM%2FCamera%2FIMG_1.jpg'), 'storage-documents');
  assert.equal(linkKind('content://com.android.providers.media.documents/document/image%3A33'), 'media-documents');
  assert.equal(linkKind('content://com.google.android.apps.photos.contentprovider/-1/1/content%3A%2F%2Fmedia'), 'google-photos');
  assert.equal(linkKind('content://com.example.files/x'), 'other-app');
  assert.equal(linkKind('file:///sdcard/x.jpg'), 'file');
  assert.equal(linkKind('nonsense'), 'other');
});
