// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The server panel says that a server or its certificate does not answer only after a second try:
// the answer is kept for ten minutes, so one try that failed showed a fault that was not there.
// Runs slow() of deploy/relay/erevos-status itself, with stand-ins for curl and openssl.
// Run with: npm run check
/// <reference types="node" />

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const script = readFileSync(join(import.meta.dirname, '..', '..', 'deploy', 'relay', 'erevos-status'), 'utf8');

/** The functions of erevos-status, without what the script does when it runs. */
const functions = [...script.matchAll(/^[a-z_]+\(\) \{(?:.*\}|\n[\s\S]*?\n\})$/gm)].map((m) => m[0]).join('\n');

/**
 * What slow() says of one certificate and one server, when the first `fails` tries of each go
 * unanswered and the run began `began` seconds ago; and how many times each was tried.
 */
function look({ fails, code = '200', began = 0 }: { fails: number; code?: string; began?: number }) {
  const dir = mkdtempSync(join(tmpdir(), 'erevos-reach-'));
  try {
    const stand = (name: string, body: string) => {
      writeFileSync(join(dir, name), `#!/bin/sh\n${body}\n`);
      chmodSync(join(dir, name), 0o755);
    };
    // Counts a try, and ends with success once the first ones have failed.
    const tried = (what: string) => `echo x >> '${dir}/${what}.tries'; [ $(wc -l < '${dir}/${what}.tries') -gt ${fails} ]`;
    stand('curl', `if ${tried('server')}; then printf '${code} 0.250'; else printf '000 8.000'; exit 28; fi`);
    stand(
      'openssl',
      `case $1 in
s_client) if ${tried('certificate')}; then echo CERTIFICATE; else exit 1; fi ;;
x509) grep -q CERTIFICATE && echo 'notAfter=Mar  3 06:01:54 2027 GMT' ;;
esac`
    );
    stand('timeout', 'shift; exec "$@"');
    stand('date', `case $1 in -d) echo 2000000000 ;; *) echo 1999913600 ;; esac`);
    stand('sleep', ':');
    stand('apt-get', ':');
    const out = spawnSync('sh', ['-c', `set -eu\n${functions}\ncerts=relay.example\nreach=main=https://main.example/\nnow=$((1999913600 - ${began}))\nprintf '{'; slow; printf '}'`], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}` },
    });
    assert.equal(out.status, 0, out.stderr);
    const said = JSON.parse(out.stdout);
    const tries = (what: string) => (existsSync(join(dir, `${what}.tries`)) ? readFileSync(join(dir, `${what}.tries`), 'utf8').trim().split('\n').length : 0);
    return { days: said.certs[0].days_left, server: said.reach[0], tries: [tries('certificate'), tries('server')] };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('a server that answers is asked once', () => {
  assert.deepEqual(look({ fails: 0 }), { days: 1, server: { name: 'main', ok: true, ms: 250, http: 200 }, tries: [1, 1] });
});

test('an answer that is an error is an answer', () => {
  const { server, tries } = look({ fails: 0, code: '401' });
  assert.deepEqual([server.ok, server.http, tries[1]], [true, 401, 1]);
});

test('one try without an answer is not "does not answer"', () => {
  assert.deepEqual(look({ fails: 1 }), { days: 1, server: { name: 'main', ok: true, ms: 250, http: 200 }, tries: [2, 2] });
});

test('a server that is down says so after two tries', () => {
  assert.deepEqual(look({ fails: 9 }), { days: null, server: { name: 'main', ok: false, ms: null, http: null }, tries: [2, 2] });
});

test('after a minute there is no second try', () => {
  assert.deepEqual(look({ fails: 1, began: 60 }).tries, [1, 1]);
  assert.deepEqual(look({ fails: 1, began: 59 }).tries, [2, 2]);
});
