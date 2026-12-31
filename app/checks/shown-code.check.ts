// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The code of 8 digits shown on Near me and on Far away (#295, lib/shown-code.ts,
// components/shown-code.tsx): one at a time, closed as its page is left, also while it only starts,
// and said why when it closes by itself. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import type { PairEnd, Pairing } from '../lib/pair-code';
import { NO_CODE, ShownCode, type ShownState } from '../lib/shown-code';

const read = (...parts: string[]) => readFileSync(join(import.meta.dirname, '..', ...parts), 'utf8');
const settle = () => new Promise((resolve) => setImmediate(resolve));

function later<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function page() {
  const asks: ReturnType<typeof later<boolean>>[] = [];
  const starts: (ReturnType<typeof later<Pairing>> & { code: string })[] = [];
  const links: string[] = [];
  let state: ShownState = NO_CODE;
  let made = 0;
  const code = new ShownCode({
    ask: () => {
      asks.push(later<boolean>());
      return asks.at(-1)!.promise;
    },
    make: () => String(++made).padStart(8, '0'),
    lasts: 600_000,
    start: (digits) => {
      starts.push({ ...later<Pairing>(), code: digits });
      return starts.at(-1)!.promise;
    },
    onChange: (next) => (state = next),
    onLink: (link) => links.push(link),
    errorText: (error) => (error as Error).message,
  });
  return { code, asks, starts, links, state: () => state };
}

function pairing() {
  const end = later<PairEnd>();
  const under = { stopped: 0, done: end.promise, stop: () => { under.stopped += 1; end.resolve({ error: '' }); }, end: end.resolve };
  return under;
}

test('a code shows once its owner goes on, and the phone that typed it is handed over once', async () => {
  const p = page();
  void p.code.show();
  assert.equal(p.state().code, '', 'nothing before the yes');
  p.asks[0].resolve(true);
  await settle();
  assert.equal(p.state().code, '00000001');
  assert.equal(p.state().busy, true);
  const under = pairing();
  p.starts[0].resolve(under);
  await settle();
  under.end({ link: 'theirs' });
  await settle();
  assert.deepEqual(p.links, ['theirs']);
  assert.deepEqual(p.state(), NO_CODE);
});

test('a no shows nothing and starts nothing, and it can be asked again', async () => {
  const p = page();
  void p.code.show();
  p.asks[0].resolve(false);
  await settle();
  assert.equal(p.starts.length, 0);
  assert.deepEqual(p.state(), NO_CODE);
  void p.code.show();
  assert.equal(p.asks.length, 2);
});

test('done twice: a second tap while the first still asks makes no second code', async () => {
  const p = page();
  void p.code.show();
  void p.code.show();
  assert.equal(p.asks.length, 1);
  p.asks[0].resolve(true);
  await settle();
  assert.equal(p.starts.length, 1);
});

test('interrupted: a page left while it asks starts nothing', async () => {
  const p = page();
  void p.code.show();
  p.code.stop();
  p.asks[0].resolve(true);
  await settle();
  assert.equal(p.starts.length, 0);
  assert.deepEqual(p.state(), NO_CODE);
});

test('interrupted: a page left while the code starts, or while it waits, ends it and adds no one', async () => {
  const starting = page();
  void starting.code.show();
  starting.asks[0].resolve(true);
  await settle();
  starting.code.stop();
  const late = pairing();
  starting.starts[0].resolve(late);
  await settle();
  assert.equal(late.stopped, 1, 'one that came up after the page was left is not left taking answers');
  assert.deepEqual(starting.state(), NO_CODE);

  const waiting = page();
  void waiting.code.show();
  waiting.asks[0].resolve(true);
  await settle();
  const under = pairing();
  waiting.starts[0].resolve(under);
  await settle();
  waiting.code.stop();
  await settle();
  assert.equal(under.stopped, 1);
  assert.deepEqual(waiting.links, []);
  assert.deepEqual(waiting.state(), NO_CODE);
});

test('server silent or away: the code closes with why, and a new one takes its place', async () => {
  const p = page();
  void p.code.show();
  p.asks[0].resolve(true);
  await settle();
  const under = pairing();
  p.starts[0].resolve(under);
  await settle();
  under.end({ error: 'No Nostr server could be reached.' });
  await settle();
  assert.equal(p.state().busy, false);
  assert.equal(p.state().note, 'No Nostr server could be reached.');
  void p.code.show();
  p.asks[1].resolve(true);
  await settle();
  assert.equal(p.state().code, '00000002');
  assert.equal(p.state().note, '');
  p.starts[1].reject(new Error('no core'));
  await settle();
  assert.equal(p.state().note, 'no core');
});

test('both pages show the code the same way, and Far away puts it under what it sends', () => {
  const chat = read('app', 'chat.tsx');
  const far = chat.slice(chat.indexOf(") : door === 'far' ? ("), chat.indexOf(") : door === 'done' ? ("));
  // The code is held over the invite, so making another invite does not close it.
  assert.match(far, /<FarCode shown=\{shown\} ownLink=\{ownLink\} canCode=\{canPairWithCode\(\)\} onLink=\{\(link\) => void addPaired\(link\)\}>\n\s+\{\(code\) =>/);
  assert.match(far, /<WelcomeInvite[\s\S]*code=\{code\}[\s\S]*shareMine\(ownLink\)\} \/>\n\s+\{code\}/);
  assert.match(read('components', 'near-me.tsx'), /\{canCode && ownLink \? <CodeShown code=\{code\} \/> : null\}/);
  // On the invite's page under the invite once it is ready, and also while there is none.
  const invite = read('components', 'welcome-invite.tsx');
  assert.match(invite, /t\('Send invite'\)\} style=\{styles\.wide\} onPress=\{\(\) => void share\(made\.link\)\} \/>\n\s+\{code\}\n/);
  assert.equal(invite.match(/^\s+\{code\}$/gm)?.length, 2);
  // Its door says so, where this build has such a code.
  assert.match(chat, /<Doors invites=\{canWelcome\} code=\{!!ownLink && canPairWithCode\(\)\}/);
  // The way it gives for the other phone is by the names that phone's page shows.
  const doors = read('components', 'new-chat-doors.tsx');
  for (const name of ['Paste it', 'Were you given a code or a link?']) {
    assert.ok(doors.includes(`t('${name}')`), name);
    assert.ok(read('components', 'shown-code.tsx').includes(name), name);
    for (const lang of ['de', 'el', 'es', 'fr', 'it', 'pt', 'sh']) {
      const texts = read('i18n', lang, 'new-chat.ts');
      const said = texts.match(new RegExp(`"${name.replace('?', '\\?')}": "(.*)",`))?.[1] ?? '';
      const line = texts.match(/"On their phone: Add a contact, then Paste it[^"]*": "(.*)",/)?.[1] ?? '';
      assert.ok(said && line.includes(said), `${lang}: ${name}`);
    }
  }
});
