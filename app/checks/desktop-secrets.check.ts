// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The computer app's keystore, kept as it is by a start with --plain-secrets, is sealed with the
// system's keyring at the first start that finds one (desktop/secrets.js, main.js sealKeptPlain):
// all of it or none, never the portable app's. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

type Stored = { encrypted?: boolean; sealed?: string; value: string };
type All = Record<string, Stored>;
const require = createRequire(import.meta.url);
const { hasPlain, sealPlain } = require('../../desktop/secrets.js') as {
  hasPlain: (all: unknown) => boolean;
  sealPlain: (all: unknown, seal: (value: string) => Buffer, open: (bytes: Buffer) => string) => All | null;
};
const main = readFileSync(join(import.meta.dirname, '../../desktop/main.js'), 'utf8');

const b64 = (text: string) => Buffer.from(text, 'utf8').toString('base64');
const plain = (text: string): Stored => ({ encrypted: false, value: b64(text) });
// A keyring for the checks: what it seals shows nothing of the value, and only it opens it.
const seal = (value: string) => Buffer.from([...Buffer.from(`v11${value}`, 'utf8')].map((b) => b ^ 0x5a));
const open = (bytes: Buffer) => Buffer.from([...bytes].map((b) => b ^ 0x5a)).toString('utf8').slice(3);
const sealed = (text: string): Stored => ({ encrypted: true, value: seal(text).toString('base64') });

test('every value kept as it is gets sealed, and the others stay as they were', () => {
  const all = { salt: plain('one'), slot: sealed('two'), words: plain('λέξεις é 🙂'), empty: plain(''), stick: { sealed: 'passphrase', value: 'x' } };
  const before = structuredClone(all);
  const now = sealPlain(all, seal, open)!;
  assert.deepEqual(now, { ...before, salt: sealed('one'), words: sealed('λέξεις é 🙂'), empty: sealed('') });
  assert.deepEqual(all, before);
  assert.equal(hasPlain(now), false);
  // Nothing left to seal: nothing to write.
  assert.equal(sealPlain(now, seal, open), null);
  for (const none of [{}, null, 'text', { a: null }, { a: { value: 'no word of how' } }]) assert.equal(sealPlain(none, seal, open), null);
  // No name is lost on the way.
  const odd = sealPlain(JSON.parse(`{"__proto__":${JSON.stringify(plain('kept'))}}`), seal, open)!;
  assert.equal(JSON.stringify(odd), `{"__proto__":${JSON.stringify(sealed('kept'))}}`);
});

test('a keyring that does not give back what it took seals nothing', () => {
  const all = { a: plain('one'), b: plain('two') };
  assert.throws(() => sealPlain(all, seal, () => 'something else'));
  assert.throws(() => sealPlain(all, seal, () => { throw new Error('closed'); }));
});

// main.js's own function, with a keyring and a folder of the checks.
function atStart(dir: string, over: { store?: string; seal?: typeof seal } = {}) {
  const from = main.indexOf('function sealKeptPlain()');
  const source = main.slice(from, main.indexOf('\n}\n', from) + 2);
  const wrote: string[] = [];
  const asked = { store: 0 };
  const run = new Function('dataPath', 'inTurn', 'readJson', 'hasPlain', 'sealPlain', 'secretStore', 'safeStorage', 'writeWhole', 'console', `${source}; return sealKeptPlain();`);
  const done = run(
    (name: string) => join(dir, name),
    (_: string, work: () => Promise<void>) => work(),
    (file: string) => JSON.parse(readFileSync(file, 'utf8')) as All,
    hasPlain,
    sealPlain,
    () => (asked.store++, over.store ?? 'encrypted'),
    { encryptString: over.seal ?? seal, decryptString: open },
    (file: string, text: string) => (wrote.push(text), writeFileSync(file, text)),
    { error: () => undefined },
  ) as Promise<void>;
  return done.then(() => ({ wrote, asked }));
}

test('at the start: sealed in one write once a keyring is there, left whole when it fails', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'erevos-secrets-'));
  const file = join(dir, 'secrets.json');
  const read = () => JSON.parse(readFileSync(file, 'utf8')) as All;
  const kept = { a: plain('one'), b: plain('two'), c: sealed('three') };
  try {
    writeFileSync(file, JSON.stringify(kept));
    // Still no keyring (the start had --plain-secrets again, or not): as it was.
    for (const store of ['plain', 'no-keyring', 'refused']) assert.equal((await atStart(dir, { store })).wrote.length, 0);
    // One that fails at the second value: nothing written, all still readable.
    let n = 0;
    const failing = (value: string) => {
      if (++n === 2) throw new Error('locked');
      return seal(value);
    };
    assert.equal((await atStart(dir, { seal: failing })).wrote.length, 0);
    assert.deepEqual(read(), kept);
    // The next start seals them.
    assert.equal((await atStart(dir)).wrote.length, 1);
    assert.deepEqual(read(), { a: sealed('one'), b: sealed('two'), c: sealed('three') });
    // From then on nothing is written, and the keyring is not even asked.
    const { wrote, asked } = await atStart(dir);
    assert.equal(wrote.length, 0);
    assert.equal(asked.store, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('it runs before the window opens, and never for the portable app', () => {
  assert.match(main, /if \(!PORTABLE\) await sealKeptPlain\(\);\n    createWindow\(\);/);
  assert.equal((main.match(/sealKeptPlain\(/g) ?? []).length, 2);
});
