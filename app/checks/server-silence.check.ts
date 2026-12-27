// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What stopped backups without a word (#281): a server that takes the connection and never answers
// (lib/server-silence.ts, desktop/server-wait.js), a clock that was ahead (lib/backup-clock.ts), and
// the password of a move that waits, which a wipe takes first (Panic.kt, Move.kt). How automatic
// backups go on after each is in checks/backup.check.ts.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

import { passedSince, toCome } from '../lib/backup-clock';
import { backupHealth } from '../lib/backup-health';
import { LATER, REMIND_AFTER, remindDue } from '../lib/backup-remind';
import { netHttp } from '../lib/net-http';
import { SILENT_MS, SILENT_TOR_MS, SilenceError, SLOWEST, StoppedError, unlessSilent, unlessStopped, waitFor } from '../lib/server-silence';

const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
const desktop = createRequire(import.meta.url)('../../desktop/server-wait.js') as {
  SILENT_MS: number;
  SLOWEST: number;
  waitFor(sent: number): number;
  silence(ms: number, end: () => void): { alive(): void; done(): void };
};
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const DAY = 86_400_000;

let server: Server;
let base = '';
// The paths whose connection the other end closed before an answer was whole.
const closed = new Set<string>();

before(async () => {
  server = createServer((req, res) => {
    const path = req.url ?? '';
    res.on('close', () => {
      if (!res.writableFinished) closed.add(path);
    });
    req.resume();
    if (path === '/slow') {
      // A piece every 40 ms, for longer than the whole silence allowed.
      let left = 10;
      res.writeHead(200);
      const more = () => {
        if (left-- > 0) {
          res.write('x');
          setTimeout(more, 40);
        } else res.end();
      };
      more();
    } else if (path === '/halfway') {
      res.writeHead(200);
      res.write('x');
    }
    // '/never': the connection is taken, and nothing said.
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

test('a server that never answers, or stops halfway, is left, and its connection closed', async () => {
  for (const [method, path, body] of [['PUT', '/never', new Uint8Array(1000)], ['GET', '/halfway', undefined]] as const) {
    await assert.rejects(
      unlessSilent(150, (watch) => netHttp(method, base + path, {}, body, undefined, watch)),
      SilenceError,
    );
    for (let i = 0; i < 50 && !closed.has(path); i++) await pause(10);
    assert.ok(closed.has(path), `${path} is closed`);
  }
});

test('a slow server that goes on answering is waited for, however long it takes', async () => {
  const answer = await unlessSilent(200, (watch) => netHttp('GET', `${base}/slow`, {}, undefined, undefined, watch));
  assert.equal(answer.bytes.length, 10);
});

test('a way that ends silence by itself is left to it, until it is tried another way', async () => {
  assert.equal(
    await unlessSilent(30, async (watch) => {
      watch.bounded();
      await pause(90);
      return 'came';
    }),
    'came',
  );
  await assert.rejects(
    unlessSilent(30, async (watch) => {
      watch.bounded();
      watch.alive();
      await pause(2000);
    }),
    SilenceError,
  );
  // Its own failure stays its own.
  await assert.rejects(unlessSilent(1000, () => Promise.reject(new Error('refused'))), /refused/);
});

test('a file being sent has the time a slow connection takes, on the phone as on a computer', () => {
  assert.equal(waitFor(0, false), SILENT_MS);
  assert.equal(waitFor(0, true), SILENT_TOR_MS);
  // A part of 4 MB: more than ten minutes, as long as Tor gives it.
  assert.ok(waitFor(4 * 1024 * 1024, false) >= 10 * 60_000);
  assert.deepEqual([desktop.SILENT_MS, desktop.SLOWEST], [SILENT_MS, SLOWEST]);
  assert.equal(desktop.waitFor(4 * 1024 * 1024), waitFor(4 * 1024 * 1024, false));
});

test('the desktop app ends a request without a sign of life, and none that is over', async () => {
  let ended = 0;
  const lively = desktop.silence(60, () => ended++);
  for (let i = 0; i < 4; i++) {
    await pause(25);
    lively.alive();
  }
  assert.equal(ended, 0);
  await pause(120);
  assert.equal(ended, 1);
  const over = desktop.silence(20, () => ended++);
  over.done();
  over.alive();
  await pause(60);
  assert.equal(ended, 1);
  const main = read('../desktop/main.js');
  const webdav = main.slice(main.indexOf('async function webdav('), main.indexOf('const windowFile'));
  assert.match(webdav, /silence\(waitFor\(body\?\.length \?\? 0\)/);
  assert.match(webdav, /if \(silent\) return new Response\([^)]*\{ status: 504 \}\)/);
  assert.match(webdav, /finally \{\s+wait\.done\(\);/);
});

test('what is stopped is not waited for, before it begins or as it goes', async () => {
  const stop = new AbortController();
  const never = unlessStopped(new Promise<never>(() => undefined), stop.signal);
  stop.abort();
  await assert.rejects(never, StoppedError);
  await assert.rejects(unlessStopped(Promise.resolve(1), stop.signal), StoppedError);
  assert.equal(await unlessStopped(Promise.resolve(1)), 1);
});

test('a time still to come says nothing of when: due again, never "all is well", and reminded of', () => {
  const now = 1_800_000_000_000;
  assert.equal(passedSince(now - DAY, DAY, now), true);
  assert.equal(passedSince(now - DAY + 1, DAY, now), false);
  assert.equal(passedSince(now + 400 * DAY, DAY, now), true);
  // A clock set right by a moment is no wrong clock.
  assert.equal(passedSince(now + 60_000, DAY, now), false);
  assert.equal(toCome(0, now), false);

  const place = (where: 'folder' | 'server', last: number) => ({ where, last, error: '', checked: null });
  const auto = { every: 1, error: '' };
  assert.deepEqual(backupHealth(auto, [place('folder', now + 400 * DAY)], now), { kind: 'late', at: 0, where: null, problem: '' });
  const other = backupHealth(auto, [place('folder', now + 400 * DAY), place('server', now - 1000)], now);
  assert.deepEqual(other, { kind: 'ok', at: now - 1000, where: 'server', problem: '' });
  assert.equal(backupHealth(auto, [place('folder', 0)], now).kind, 'none');

  const since = now - 30 * DAY;
  assert.equal(remindDue({ made: now + 400 * DAY, since, later: 0 }, now + 400 * DAY, now), 30);
  assert.equal(remindDue({ made: 0, since, later: now + 400 * DAY }, 0, now), 30);
  assert.equal(remindDue({ made: 0, since, later: now + LATER }, 0, now), null);
  assert.equal(remindDue({ made: now - REMIND_AFTER + 1, since, later: 0 }, 0, now), null);
});

test('a wipe takes the password of a move that waits before anything else, and its files before it takes its time', () => {
  const kotlin = 'modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/';
  const panic = read(`${kotlin}Panic.kt`);
  const gone = panic.slice(panic.indexOf('fun keysGone('), panic.indexOf('private fun deleteBackups('));
  const steps = ['Move.forgetPassword(context)', 'keys.deleteEntry(alias)', 'Move.clear(context)'].map((step) => gone.indexOf(step));
  assert.ok(steps.every((at) => at > 0));
  assert.deepEqual([...steps].sort((a, b) => a - b), steps);
  const wipe = panic.slice(panic.indexOf('fun wipe('), panic.indexOf('fun keysGone('));
  assert.ok(wipe.indexOf('keysGone(app)') > 0 && wipe.indexOf('keysGone(app)') < wipe.indexOf('tellAll('));
  // The password is in that note, and nowhere else of the move.
  assert.match(read(`${kotlin}Move.kt`), /fun forgetPassword\(context: Context\): Boolean \{\s+val note = File\(outDir\(context\), NOTE\)\s+return !note\.exists\(\) \|\| note\.delete\(\)/);
  assert.match(read(`${kotlin}ErevosDeviceModule.kt`), /Function\("panicKeys"\) \{[^}]*Panic\.keysGone\(app\)/);
});
