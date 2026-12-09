// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The card at the top of Backups (lib/backup-health.ts, components/backup-health.tsx): the last
// automatic backup known to be there, whether it is late, what failed, and the restore test.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { Checked } from '../lib/backup-check';
import { backupHealth, coverageLine, lateAfter, type BackupPlace } from '../lib/backup-health';
import { setLang } from '../lib/i18n';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const NOW = 100 * DAY;
const whole = (at: number): Checked => ({ at, parts: 4, read: 2, missing: 0, damaged: 0, opened: true, error: '' });
const place = (where: BackupPlace['where'], last: number, checked: Checked | null = null, error = ''): BackupPlace => ({ where, last, error, checked });

test('off with no automatic backups; none before the first', () => {
  assert.deepEqual(backupHealth(null, [], NOW), { kind: 'off' });
  assert.deepEqual(backupHealth({ every: 1, error: '' }, [place('folder', 0)], NOW), { kind: 'none', at: 0, where: null, problem: '' });
});

test('the newest backup of every place is the one said, with its place', () => {
  const health = backupHealth({ every: 1, error: '' }, [place('folder', NOW - 5 * HOUR, whole(NOW - 5 * HOUR)), place('server', NOW - 2 * HOUR), place('drive', NOW - 9 * HOUR)], NOW);
  assert.deepEqual(health, { kind: 'ok', at: NOW - 2 * HOUR, where: 'server', problem: '' });
});

test('late once older than twice what was chosen, a day at least', () => {
  assert.equal(lateAfter(0.25), DAY);
  assert.equal(lateAfter(1), 2 * DAY);
  assert.equal(lateAfter(7), 14 * DAY);
  const at = (every: number, age: number) => backupHealth({ every, error: '' }, [place('folder', NOW - age)], NOW).kind;
  assert.equal(at(0.25, DAY), 'ok');
  assert.equal(at(0.25, DAY + 1), 'late');
  assert.equal(at(1, 2 * DAY), 'ok');
  assert.equal(at(1, 2 * DAY + 1), 'late');
  assert.equal(at(7, 13 * DAY), 'ok');
});

test('a backup whose check since did not find it whole is not confirmed, and the check says why', async () => {
  await setLang('en');
  const cut: Checked = { at: NOW - HOUR, parts: 9, read: 2, missing: 2, damaged: 1, opened: true, error: '' };
  const health = backupHealth({ every: 1, error: '' }, [place('folder', NOW - 3 * HOUR, whole(NOW - 3 * HOUR)), place('server', NOW - 2 * HOUR, cut)], NOW);
  assert.equal(health.kind, 'failed');
  assert.equal(health.at, NOW - 3 * HOUR);
  assert.equal(health.where, 'folder');
  assert.equal(health.problem, 'The check after it found 2 of its 9 parts missing and 1 damaged.');
  // A newer backup than that check counts again.
  const sent = backupHealth({ every: 1, error: '' }, [place('server', NOW - HOUR / 2, { ...cut, at: NOW - HOUR })], NOW);
  assert.ok(sent.kind !== 'off');
  assert.equal(sent.at, NOW - HOUR / 2);
});

test('the last one that failed says why, whichever place it was, before any check', async () => {
  await setLang('en');
  const run = backupHealth({ every: 1, error: 'The folder is gone.' }, [place('folder', NOW - HOUR)], NOW);
  assert.deepEqual(run, { kind: 'failed', at: NOW - HOUR, where: 'folder', problem: 'The last one failed: The folder is gone. Erevos tries again next time it opens.' });
  const server = backupHealth({ every: 1, error: '' }, [place('folder', NOW - HOUR), place('server', 0, null, 'Could not reach the server.')], NOW);
  assert.equal(server.kind, 'failed');
  assert.ok(server.problem.includes('Could not reach the server.'));
});

test('what a backup holds: the phone’s SMS and calls only where they go in', async () => {
  await setLang('en');
  assert.equal(coverageLine(false, false), 'It holds every space, with its chats, photos and files.');
  assert.equal(coverageLine(true, false), 'It holds every space, with its chats, photos and files, and the phone’s SMS.');
  assert.equal(coverageLine(false, true), 'It holds every space, with its chats, photos and files, and the phone’s calls.');
  assert.equal(coverageLine(true, true), 'It holds every space, with its chats, photos and files, and the phone’s SMS and calls.');
  await setLang('el');
  assert.match(coverageLine(true, true), /τα SMS και τις κλήσεις του τηλεφώνου\.$/);
  await setLang('en');
});

test('the card is the first thing under the title, where automatic backups can be', () => {
  const screen = read('../app/backup.tsx');
  const card = screen.indexOf('<BackupHealthCard');
  assert.ok(card > 0 && card < screen.indexOf('<SectionTitle title={t("Make a backup")} />'));
  assert.match(screen, /\{CAN_AUTO_BACKUP \? \(\s*<BackupHealthCard/);
  assert.match(screen, /const health = backupHealth\(auto && \{ every: auto\.every, error: auto\.error \}, places\);/);
  assert.match(screen, /holds=\{coverageLine\(canBackUpSms\(\) && smsToo, canBackUpCalls\(\) && callsToo\)\}/);
  // Nothing to test before there is a backup.
  assert.match(screen, /onTest=\{auto\?\.hard && health\.kind !== "off" && health\.at \? \(\) => setAsking\(\{ kind: "test" \}\) : null\}/);
});

test('the restore test asks the password as a restore would, then only reads: nothing is written', () => {
  const screen = read('../app/backup.tsx');
  const from = screen.indexOf('if (asking.kind === "test") {');
  const test = screen.slice(from, screen.indexOf('if (asking.kind === "make") {', from));
  assert.ok(from > 0 && test.length > 0);
  // A wrong password stops there, as the sheet says.
  assert.match(test, /if \(\(await isAutoBackupPassword\(password\)\) !== true\) return false;\s*setAsking\(null\);/);
  assert.match(test, /const found = await checkBackupsNow\(\);/);
  assert.match(test, /whole: made\.some\(\(checked\) => checked\.at >= start\) && made\.every\(checkedWhole\)/);
  assert.doesNotMatch(test, /beforeRestore|afterRestore|writeBackup|runAutoBackup|startAutoBackup|saveCloudBackup/);
  // Typed once, with what it is for under the field.
  assert.match(screen, /repeat=\{sheet\?\.kind !== "open" && sheet\?\.kind !== "test"\}/);
  assert.match(read('../components/PasswordSheet.tsx'), /hint=\{repeat \? hint : asks\}/);
});

test('a word on the home screen after two weeks with no backup (#132)', async () => {
  const { remindDue, REMIND_AFTER, LATER } = await import('../lib/backup-remind');
  const since = 1_000 * DAY;
  const fresh = { made: 0, since, later: 0 };
  // A phone just set up is not told at once, only once it counted two weeks.
  assert.equal(remindDue(fresh, 0, since + REMIND_AFTER - 1), null);
  assert.equal(remindDue(fresh, 0, since + REMIND_AFTER), 14);
  // A backup by hand, or one known elsewhere (automatic, server, Drive), counts the same.
  const made = { ...fresh, made: since + 10 * DAY };
  assert.equal(remindDue(made, 0, since + 20 * DAY), null);
  assert.equal(remindDue(made, 0, since + 25 * DAY), 15);
  assert.equal(remindDue(fresh, since + 20 * DAY, since + 30 * DAY), null);
  assert.equal(remindDue(fresh, since + 2 * DAY, since + 30 * DAY), 28);
  // Not now: quiet until then.
  const quiet = { ...fresh, later: since + 30 * DAY + LATER };
  assert.equal(remindDue(quiet, 0, since + 30 * DAY), null);
  assert.equal(remindDue(quiet, 0, since + 33 * DAY), 33);
  // Only on the phone that owns the space, never on a linked device.
  assert.match(read('../app/index.tsx'), /linkedRole\(\) !== 'linked' \? <BackupBanner \/>/);
});

test('#143: a backup that is there is not yet one read back; the test is kept; the rest under More choices', async () => {
  const { readBackSince } = await import('../lib/backup-check');
  const whole: Checked = { at: 200, parts: 3, read: 2, missing: 0, damaged: 0, opened: true, error: '' };
  assert.equal(readBackSince(100, whole), true);
  assert.equal(readBackSince(300, whole), false, 'made after the last check: not read back since');
  assert.equal(readBackSince(100, { ...whole, missing: 1 }), false);
  assert.equal(readBackSince(100, null), false);
  assert.equal(readBackSince(0, whole), false);
  const screen = read('../app/backup.tsx');
  assert.match(screen, /await saveRestoreTest\(test\)/);
  assert.match(screen, /void loadRestoreTest\(\)\.then/);
  assert.match(screen, /\{CAN_CLOUD_BACKUP && showDetails \? \(/);
  assert.match(screen, /\{CAN_DRIVE && CAN_AUTO_BACKUP && showDetails \? \(/);
  assert.match(screen, /const showDetails = details \|\| form === "add"/);
  const card = read('../components/backup-health.tsx');
  assert.match(card, /t\('Back up and check now'\)/);
});

test('Back up and check now reads back only a backup just made; a new password or backups off forget the Restore test', () => {
  const screen = read('../app/backup.tsx');
  assert.match(screen, /if \(!\(await backUpNow\(\)\)\) return;/);
  assert.match(screen, /return !next\?\.error && !sent\?\.error && !went\?\.error/);
  const folder = read('../lib/backup-folder.ts');
  assert.match(folder, /secureSet\(AUTO, JSON\.stringify\(auto\)\);\n\s+await forgetRestoreTest\(\);/);
  assert.match(folder, /secureDelete\(AUTO\);\n\s+await forgetRestoreTest\(\);/);
});
