// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The server panel's phone-add and phone-remove compare a phone's name as text, never as a pattern:
// with home.pc and homeXpc in the file of tokens, removing home.pc keeps homeXpc, and adding
// home.pc again is refused only because home.pc itself is there. phones-remove takes out many at once,
// signed-in and open places' names too, and nothing at all when one of them is not there. And the
// words of deploy/relay/README.md for public channels are ones the panel takes.
// Run with: npm run check
/// <reference types="node" />

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const panel = join(import.meta.dirname, '..', '..', 'deploy', 'relay', 'erevos-panel');
const hash = (c: string) => c.repeat(64);

function place() {
  const dir = mkdtempSync(join(tmpdir(), 'erevos-panel-'));
  const tokens = join(dir, 'tokens');
  writeFileSync(tokens, `${hash('a')} home.pc\n${hash('b')} homeXpc # by the panel on 2026-12-01\n`);
  const env = join(dir, 'relay.env');
  writeFileSync(env, `EREVOS_RELAY_TOKENS=${tokens}\n`);
  // A stand-in for the relay: new-token NAME prints a token and the line for the file.
  const relay = join(dir, 'relay');
  writeFileSync(relay, `#!/bin/sh\necho "token:"\necho "tok-$2"\necho "${hash('c')} $2"\n`);
  chmodSync(relay, 0o755);
  const conf = join(dir, 'panel.conf');
  writeFileSync(conf, `ENV_FILE=${env}\nRELAY_BIN=${relay}\n`);
  const run = (...args: string[]) =>
    // As over SSH: the panel takes what to do from SSH_ORIGINAL_COMMAND, never from its arguments.
    spawnSync('bash', [panel], {
      encoding: 'utf8',
      env: { ...process.env, EREVOS_PANEL_CONF: conf, SSH_ORIGINAL_COMMAND: args.join(' ') },
    });
  return { tokens, run };
}

test('removing home.pc keeps homeXpc', () => {
  const { tokens, run } = place();
  const out = run('phone-remove', 'home.pc');
  assert.equal(out.status, 0, out.stderr);
  const left = readFileSync(tokens, 'utf8');
  assert.ok(!/ home\.pc$/m.test(left), left);
  assert.ok(left.includes(`${hash('b')} homeXpc`), left);
});

test('removing a name only like another one is refused and changes nothing', () => {
  const { tokens, run } = place();
  const before = readFileSync(tokens, 'utf8');
  const out = run('phone-remove', 'homeYpc');
  assert.equal(out.status, 1);
  assert.equal(readFileSync(tokens, 'utf8'), before);
});

test('adding home.pc again is refused, adding home.pd is not', () => {
  const { tokens, run } = place();
  assert.equal(run('phone-add', 'home.pc').status, 2);
  const out = run('phone-add', 'home.pd');
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.stdout.trim(), 'tok-home.pd');
  assert.ok(readFileSync(tokens, 'utf8').includes(`${hash('c')} home.pd # by the panel on `));
});

test('with homeXpc only, adding home.pc is not refused', () => {
  const { tokens, run } = place();
  writeFileSync(tokens, `${hash('b')} homeXpc\n`);
  const out = run('phone-add', 'home.pc');
  assert.equal(out.status, 0, out.stderr);
});

test('phones-remove takes out all the names given and keeps the rest', () => {
  const { tokens, run } = place();
  writeFileSync(
    tokens,
    `${hash('a')} home.pc\n${hash('b')} homeXpc # by the panel on 2026-12-01\n` +
      `${hash('d')} lphl:nekten # signed in with LPHL on 2026-10-21\n` +
      `${hash('e')} open-5f3a9c01 # open place on 2026-11-26\n# a note\n`,
  );
  const out = run('phones-remove', 'home.pc', 'lphl:nekten', 'open-5f3a9c01');
  assert.equal(out.status, 0, out.stderr);
  assert.equal(readFileSync(tokens, 'utf8'), `${hash('b')} homeXpc # by the panel on 2026-12-01\n# a note\n`);
});

test('phones-remove with one name not there removes nothing', () => {
  const { tokens, run } = place();
  const before = readFileSync(tokens, 'utf8');
  const out = run('phones-remove', 'home.pc', 'homeYpc');
  assert.equal(out.status, 1);
  assert.equal(readFileSync(tokens, 'utf8'), before);
});

test('phones-remove refuses a name that is no phone name', () => {
  const { tokens, run } = place();
  const before = readFileSync(tokens, 'utf8');
  assert.equal(run('phones-remove', 'home.pc', '*').status, 2);
  assert.equal(run('phones-remove').status, 2);
  assert.equal(readFileSync(tokens, 'utf8'), before);
});

test('the panel turns public channels on with the words its guide gives', () => {
  const { run } = place();
  const guide = readFileSync(join(panel, '..', 'README.md'), 'utf8');
  const words = [...guide.matchAll(/`ssh erevos-panel@<this machine> (channels [^`]+)`/g)].map((m) => m[1].split(' '));
  assert.ok(words.length > 0);
  for (const args of words) assert.equal(run(...args).status, 0, `${args.join(' ')}: ${run(...args).stderr}`);
  // It takes them only so: given as its own arguments, as on a shell, they say nothing to it.
  assert.ok(!/erevos-panel channels/.test(guide));
  for (const bad of ['on=2', 'on=yes', 'file=/etc/passwd', 'mb=1;id']) assert.equal(run('channels', 'set', bad).status, 2, bad);
});
