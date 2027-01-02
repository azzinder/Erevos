// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #188 the owner's folders of chats (an idea seen in Wire): kept with the list's order, read back
// whole, shown as chips on home, filled from a chat's menu.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { folderName, inFolder } from '../lib/chat-list';
import { checkedChatList, MAX_FOLDER_NAME, MAX_FOLDERS } from '../lock/chat-list-data';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('#188: folders are read back whole, anything of the wrong shape left out, none left out as before', () => {
  assert.deepEqual(checkedChatList({ pinned: [], archived: [] }), { pinned: [], archived: [] });
  const kept = checkedChatList({ pinned: [], archived: [], folders: [{ name: '  Work  ', ids: ['a', 'a', 'group:b', 3] }, { name: '', ids: ['x'] }, { ids: ['y'] }, 'z'] });
  assert.deepEqual(kept.folders, [{ name: 'Work', ids: ['a', 'group:b'] }]);
  const many = checkedChatList({ pinned: [], archived: [], folders: Array.from({ length: 20 }, (_, i) => ({ name: `f${i}`, ids: [] })) });
  assert.equal(many.folders?.length, MAX_FOLDERS);
  assert.equal(folderName(`  a   b ${'x'.repeat(60)}`).length, MAX_FOLDER_NAME);
});

test('#188: a folder shows only its chats; none chosen, or one gone, shows all', () => {
  const rows = [{ identity: 'a' }, { identity: 'b' }, { identity: 'c' }];
  const data = { pinned: [], archived: [], folders: [{ name: 'Work', ids: ['c', 'a'] }] };
  assert.deepEqual(inFolder(rows, data, 0).map((r) => r.identity), ['a', 'c']);
  assert.equal(inFolder(rows, data, null), rows);
  assert.equal(inFolder(rows, data, 4), rows);
});

test('#188: home shows the chips and filters by them; a chat\'s menu fills them, on home only; forgetting a chat takes it out of folders too', () => {
  const index = read('app/index.tsx');
  assert.match(index, /return inFolder\(found\.filter\(\(row\) => showsIn\(row, show\)\), listData, folderOn\);/);
  assert.match(index, /<FolderChips data=\{listData\}/);
  const actions = read('components/chat-actions.tsx');
  assert.match(actions, /if \(!row\.sms && !row\.locked && !row\.person && place\.pocket === undefined\) rows\.push\(\{ label: t\('Folders…'\)/);
  const list = read('lib/chat-list.ts');
  assert.match(list, /\(data\.folders \?\? \[\]\)\.map\(\(f\) => \(\{ \.\.\.f, ids: f\.ids\.filter\(\(x\) => x !== id\) \}\)\)/);
});

test('a folder filters the list only while its chips show (FABLE! φ2)', async () => {
  const { readFileSync } = await import('node:fs');
  const home = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  assert.match(home, /const chipsOn = !archiveOn && !clear && !wallOn;\n\s+const folderOn = chipsOn && folder !== null/);
  assert.match(home, /\{chipsOn \? <FolderChips /);
});
