// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What a restore brings back, starts again and does not bring back, said before Replace everything
// (lib/restore-told.ts, app/backup.tsx).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { EREVOS_MODULES, LITE_MODULES } from '../lib/edition';
import { setLang } from '../lib/i18n';
import { MODULES } from '../lib/modules';
import { restoreText, restoreTold } from '../lib/restore-told';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const plain = { sms: null, calls: null, partsLeft: false, auto: true } as const;

test('the plain Erevos: its chats start anew by themselves, and nothing of another network is said', async () => {
  await setLang('en');
  const told = restoreTold({ ...plain, modules: EREVOS_MODULES });
  assert.deepEqual(told.back, [
    'Every space, with its contacts, chats, photos, files and hidden chats, as they were when the backup was made.',
    'Your settings, such as the language and the notices.',
  ]);
  assert.equal(told.again.length, 5);
  assert.match(told.again[0], /^Chats that went on after the backup start a new encrypted conversation by themselves\./);
  // Linked devices link again, said since the 12-21 review.
  assert.match(told.again[2], /^Linked computers and browsers/);
  assert.match(told.again[3], /^A group you made yourself/);
  assert.match(told.again[4], /^Automatic backups, on another phone/);
  assert.deepEqual(told.gone, ['What was written or received after the backup was made.']);
  assert.doesNotMatch(JSON.stringify(told), /Matrix|XMPP|Nostr/);
  // Erevos Lite says the same; where automatic backups cannot be, their folder is not spoken of.
  assert.deepEqual(restoreTold({ ...plain, modules: LITE_MODULES }), told);
  assert.equal(restoreTold({ ...plain, auto: false, modules: LITE_MODULES }).again.length, 4);
});

test('each other network that is on says what it does, and only then', async () => {
  await setLang('en');
  const told = restoreTold({ ...plain, modules: MODULES });
  assert.ok(told.back.includes('Nostr, if the backup has it: its key and its chats.'));
  assert.ok(told.back.includes('XMPP, if the backup has it: the account, its contacts and its chats.'));
  assert.ok(told.again.includes('Matrix, if the backup has it: the space signs in again, as a new device. Its Security Key opens the messages from before.'));
  assert.ok(told.again.includes('XMPP, if the backup has it: it goes on as a new device, and every encrypted conversation begins again.'));
  assert.ok(told.gone.includes('XMPP, if the backup has it: messages encrypted to the old device after the backup.'));
  const matrix = JSON.stringify(restoreTold({ ...plain, modules: ['matrix'] }));
  assert.match(matrix, /Matrix/);
  assert.doesNotMatch(matrix, /XMPP|Nostr|Chats that went on/);
});

test('the phone’s SMS and calls: back when they go in, not back when Erevos is not their app, unsaid when the backup has none', async () => {
  await setLang('en');
  const put = restoreTold({ ...plain, modules: EREVOS_MODULES, sms: 'put', calls: 'put' });
  assert.ok(put.back.includes('The phone’s SMS.') && put.back.includes('The phone’s calls and blocked numbers.'));
  assert.equal(put.gone.length, 1);
  const left = restoreTold({ ...plain, modules: EREVOS_MODULES, sms: 'left', calls: 'left' });
  assert.equal(left.back.length, 2);
  assert.ok(left.gone.includes('The SMS in the backup: Erevos is not the SMS app.') && left.gone.includes('The calls in the backup: Erevos is not the phone app.'));
});

test('restored without its files: photos and files are not said to come back', async () => {
  await setLang('en');
  const told = restoreTold({ ...plain, modules: EREVOS_MODULES, partsLeft: true });
  assert.equal(told.back[0], 'Every space, with its contacts, chats and hidden chats, as they were when the backup was made.');
  assert.ok(told.gone.includes('The backup’s photos, files and voice messages: you chose to restore without them.'));
});

test('as the question shows it: three headed lists, an empty one left out', async () => {
  await setLang('el');
  const text = restoreText(restoreTold({ ...plain, modules: EREVOS_MODULES }));
  const parts = text.split('\n\n');
  assert.equal(parts.length, 3);
  assert.match(parts[0], /^Τι επανέρχεται\n• /);
  assert.match(parts[1], /^Τι ξεκινά ή συνδέεται ξανά\n• /);
  assert.match(parts[2], /^Τι δεν επανέρχεται\n• Ό,τι γράφτηκε ή ήρθε μετά το αντίγραφο\.$/);
  await setLang('en');
  assert.equal(restoreText({ back: ['a'], again: [], gone: ['b', 'c'] }), 'What comes back\n• a\n\nWhat does not come back\n• b\n• c');
});

test('the restore asks with the lists, from the modules the edition has and what this backup holds', () => {
  const screen = read('../app/backup.tsx');
  // Never from what is on here: a new phone has little on, and the backup replaces it all.
  assert.doesNotMatch(screen, /modulesOn\(/);
  assert.match(screen, /modules: editionModules\(\),\s*sms: sms \? \(putSms \? "put" : "left"\) : null,\s*calls: calls \? \(putCalls \? "put" : "left"\) : null,\s*partsLeft: without,\s*auto: CAN_AUTO_BACKUP,/);
  // Between what the backup says of itself and the last warning, in the one question.
  assert.match(screen, /t\("Replace everything"\),\s*`\$\{held \? `\$\{held\}\\n\\n` : ""\}\$\{told\}\\n\\n\$\{t\(/);
  assert.ok(screen.indexOf('const told = restoreText(') < screen.indexOf('const releaseReceiver = await holdReceiver();'));
});
