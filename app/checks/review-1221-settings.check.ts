// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// An automatic backup under way keeps what it found over the settings as they are when it ends,
// never as it read them when it began: stopped, a new password or another folder set meanwhile stay.
// (12-21 AI-assisted security review.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backupKey } from '../lock/backup';
import { changeAutoBackup, isAutoBackupPassword, loadAutoBackup, runAutoBackup, startAutoBackup, stopAutoBackup } from '../lib/backup-folder';
import { onFolderWrite } from './device-memory';
import { folders, phone, wipe } from './review-1221-common';

const uri = 'content://com.android.externalstorage.documents/tree/primary%3AAuto';
const uri2 = 'content://com.android.externalstorage.documents/tree/primary%3AOther';
const start = new Date(2026, 5, 1, 3, 12).getTime();

async function midRun(act: () => Promise<unknown>) {
  let acted: Promise<unknown> | null = null;
  onFolderWrite.run = () => {
    acted ??= act();
  };
  try {
    const run = await runAutoBackup(false, start);
    assert.ok(acted, 'the owner acted while the backup ran');
    await acted;
    return run;
  } finally {
    onFolderWrite.run = () => undefined;
  }
}

test('automatic backups stopped while one runs stay stopped', async () => {
  wipe();
  folders.set(uri, new Map());
  await phone();
  await startAutoBackup(1, uri, await backupKey('auto-pass'));
  await midRun(() => stopAutoBackup());
  assert.equal(await loadAutoBackup(), null, 'automatic backups came back on by themselves');
});

test('a backup password set while one runs stays the password', async () => {
  wipe();
  folders.set(uri, new Map());
  await phone();
  await startAutoBackup(1, uri, await backupKey('old-pass'));
  const fresh = await backupKey('new-pass');
  await midRun(() => startAutoBackup(1, uri, fresh));
  assert.equal(await isAutoBackupPassword('new-pass'), true, 'the new password was lost, the old one holds again');
});

test('another folder chosen while one runs stays the folder', async () => {
  wipe();
  folders.set(uri, new Map());
  folders.set(uri2, new Map());
  await phone();
  await startAutoBackup(1, uri, await backupKey('auto-pass'));
  await midRun(() => changeAutoBackup({ folder: uri2 }));
  assert.equal((await loadAutoBackup())?.folder, uri2, 'the folder went back to the old one');
});
