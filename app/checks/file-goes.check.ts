// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Photos and files show in their chat from the moment they are sent, with how far they are (#308,
// lib/file-goes.ts): several sent together at once and in their order, still there when the chat is
// left and opened again, never twice nor gone for a moment as they become messages; a server that goes
// silent, a cut, or chats that close leave none of them showing. The sending itself against a real
// relay; skipped, with a note, without it.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { after, afterEach, before, mock, test } from 'node:test';

import './files-memory';
import { freePort, ready as relayReady, relayNote, startRelay } from './real-relay';
import { gatherAlbums } from '../lib/albums';
import { bytesSource, room, sendFile } from '../lib/attachments';
import { randomBytes } from '../lib/crypto';
import { dropGoing, farNow, goesFile, goesNow, onFar, onGoing, onGone, startGoing, withGoing } from '../lib/file-goes';

relayNote('the photos that show as they go');

const SPACE = 'space:0';
const HIDDEN = 'hidden:0';
const PIECE = 1024 * 1024;
const photo = (tag: string, al?: string) => goesFile({ name: '', mime: 'image/jpeg', kind: 'photo', w: 4, h: 3, ...(al ? { al } : {}) }, tag);

afterEach(() => dropGoing());

test('three photos sent together show at once, in their order, as one grid with their words, while the first goes', () => {
  const shown = ['t1', 't2', 't3'].map((tag) => startGoing(SPACE, { chat: 'contact:anna', tag, file: photo(tag, 'album'), uri: `file:///${tag}.jpg` }));
  const words = startGoing(SPACE, { chat: 'contact:anna', tag: 'w', text: 'The sea', re: 't1' });
  type M = { tag: string; at: number; al?: string; re?: string; text: string };
  const rows = (messages: M[]) => {
    const going = goesNow(SPACE).map((one) => ({ tag: one.tag, message: { tag: one.tag, at: one.at, al: one.file?.al, re: one.re, text: one.text ?? '' } }));
    const list = withGoing(messages, going, Date.now());
    return gatherAlbums(list.map((message) => ({ key: message.tag, message })), ({ message: m }) => ({ message: m, view: { tag: m.tag, writer: 'me', at: m.at, al: m.al, re: m.re, words: !!m.text } })).rows;
  };
  const grid = (messages: M[]) => rows(messages).map((row) => ({ key: row.key, album: row.album?.map((m) => m.tag), said: row.said?.text }));
  const whole = [{ key: 't1', album: ['t1', 't2', 't3'], said: 'The sea' }];
  assert.deepEqual(grid([]), whole);
  // Each that went is a message, with its tag: the grid stays as it was, none of them twice or missing.
  const went: M[] = [];
  for (const [i, one] of shown.entries()) {
    const message = { tag: one.goes.tag, at: Date.now(), al: 'album', text: '' };
    went.push(message);
    assert.deepEqual(grid(went), whole, `message ${i + 1} there, and not ended yet`);
    one.end(message);
    assert.deepEqual(grid(went), whole, `message ${i + 1} ended`);
  }
  words.end();
  assert.deepEqual(goesNow(SPACE), []);
});

test('what goes stands after the messages there, and before one for later', () => {
  const now = 1000;
  const going = [{ tag: 'g', message: { tag: 'g', at: 500 } }];
  const list = withGoing([{ tag: 'a', at: 400 }, { tag: 'b', at: 900 }, { tag: 'later', at: 5000 }], going, now);
  assert.deepEqual(list.map((m) => m.tag), ['a', 'b', 'g', 'later']);
  // The same list, to the very array, with none going: nothing is drawn again.
  const same = [{ tag: 'a', at: 400 }];
  assert.equal(withGoing(same, [], now), same);
  assert.equal(withGoing(same, [{ tag: 'a', message: { tag: 'a', at: 400 } }], now), same);
});

test('the chat left and opened again shows it still, and hears of the message it became', () => {
  const going = startGoing(SPACE, { chat: 'contact:anna', tag: 't', file: photo('t'), uri: 'file:///t.jpg' });
  const first: unknown[] = [];
  const leave = onGone(SPACE, (_, kept) => first.push(kept));
  going.far(1, 4);
  leave();
  // Opened again: another screen, which asks anew.
  assert.deepEqual(goesNow(SPACE).map((one) => [one.tag, farNow(one.tag)]), [['t', '25%']]);
  const second: unknown[] = [];
  const order: string[] = [];
  const off = onGone(SPACE, (one, kept) => (second.push([one.tag, kept]), order.push('message')));
  const offList = onGoing(SPACE, () => order.push('gone'));
  going.far(3, 4);
  assert.equal(farNow('t'), '75%');
  going.end('the message');
  // The message first: the chat is never drawn without either.
  assert.deepEqual(order, ['message', 'gone']);
  assert.deepEqual([first, second], [[], [['t', 'the message']]]);
  // Ended twice, or said how far after: nothing more.
  going.end('again');
  going.far(4, 4);
  assert.deepEqual([second.length, goesNow(SPACE), farNow('t')], [1, [], '']);
  off();
  offList();
});

test('how far it is redraws only what says it, and a file of one piece says none', () => {
  let list = 0;
  let far = 0;
  const offList = onGoing(SPACE, () => list++);
  const going = startGoing(SPACE, { chat: 'c', tag: 't', file: photo('t') });
  const offFar = onFar('t', () => far++);
  assert.equal(list, 1);
  going.far(1, 1);
  assert.deepEqual([farNow('t'), far], ['', 0]);
  for (let i = 1; i <= 4; i++) going.far(i, 400);
  assert.deepEqual([farNow('t'), far, list], ['1%', 2, 1]);
  offFar();
  offList();
});

test('a group shows it until its message does, and a moment at most', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const kept: unknown[] = [];
    const off = onGone(SPACE, (_, file) => kept.push(file));
    const going = startGoing(SPACE, { chat: 'group:g|', tag: 't', file: photo('t') });
    going.went({ file: 'f' });
    going.end();
    going.went({ file: 'f' });
    assert.deepEqual([kept, goesNow(SPACE).length], [[{ file: 'f' }], 1]);
    mock.timers.tick(3000);
    assert.deepEqual(goesNow(SPACE), []);
    off();
  } finally {
    mock.timers.reset();
  }
});

test('hidden chats that close, or the space, leave nothing of theirs here; what still goes says no more', () => {
  const here = startGoing(SPACE, { chat: 'c', tag: 's', file: photo('s') });
  const hidden = startGoing(HIDDEN, { chat: 'c', tag: 'h', file: photo('h'), uri: 'file:///h.jpg' });
  hidden.far(1, 2);
  dropGoing(HIDDEN);
  assert.deepEqual([goesNow(HIDDEN), farNow('h'), goesNow(SPACE).length], [[], '', 1]);
  hidden.far(2, 2);
  hidden.change({ re: 'x' });
  assert.deepEqual([goesNow(HIDDEN), farNow('h')], [[], '']);
  hidden.end();
  dropGoing();
  assert.deepEqual(goesNow(SPACE), []);
  here.end();
});

test('every way out of sending takes what shows away', () => {
  const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const chat = src('app/chat.tsx');
  const body = (name: string) => chat.slice(chat.indexOf(`async function ${name}(`), chat.indexOf('\n  }\n', chat.indexOf(`async function ${name}(`)));
  assert.match(body('sendAttachment'), /\} finally \{\n\s+goes\.end\(\);\n\s+picked\.close\?\.\(\);\n\s+\}$/);
  assert.match(body('sendPhotos'), /\} finally \{\n\s+for \(const one of shown\) one\.end\(\);/);
  assert.match(src('components/group-media.tsx'), /\} finally \{\n\s+said\?\.end\(\);\n\s+for \(const one of shown\) one\.end\(\);/);
  assert.match(src('components/group-media.tsx'), /\} finally \{\n\s+shown\?\.end\(\);/);
  // Hidden chats as they close, and all of them as the space does.
  assert.match(chat, /useEffect\(\(\) => \(\) => void \(hiddenKey && dropGoing\(takes\)\), \[takes\]\);/);
  // One on its way opens no menu and no viewer: there is nothing of it here yet to act on.
  assert.match(chat, /menu: \(message\) => \{\n\s+if \(message\.goes\) return;/);
  assert.match(chat, /open: \(message\) => !message\.goes && openFile\(message\),/);
  assert.match(src('app/_layout.tsx'), /stopTakes\(\);\n\s+dropGoing\(\);/);
});

// A line to a relay that can go silent (the connection stays, and nothing comes), or be cut.
const lines: Server[] = [];
async function line(relay: string) {
  const port = await freePort();
  const open = new Set<Socket>();
  let silent = false;
  const server = createServer((here) => {
    const there = connect(Number(new URL(relay).port), '127.0.0.1');
    for (const s of [here, there]) {
      open.add(s);
      s.on('error', () => undefined);
      s.on('close', () => {
        open.delete(s);
        here.destroy();
        there.destroy();
      });
    }
    here.pipe(there);
    there.on('data', (d) => void (silent || here.write(d)));
  });
  await new Promise<void>((done) => server.listen(port, '127.0.0.1', done));
  lines.push(server);
  return { url: `ws://127.0.0.1:${port}`, silent: () => void (silent = true), cut: () => open.forEach((s) => s.destroy()) };
}
let relay = '';
before(async () => {
  if (relayReady) relay = await startRelay();
});
after(() => lines.forEach((s) => s.close()));

const bytes = randomBytes(room(PIECE) * 3 + 777);
// As the chats send one: shown, sent, ended whatever came of it.
async function send(url: string, tag: string, on?: (done: number) => void): Promise<void> {
  const going = startGoing(SPACE, { chat: 'contact:anna', tag, file: photo(tag) });
  try {
    await sendFile({ url }, bytesSource(bytes), { name: 'photo.jpg', mime: 'image/jpeg', kind: 'photo' }, (done, count) => {
      going.far(done, count);
      on?.(done);
    });
  } finally {
    going.end();
  }
}

test('sent to a real server, it says each part that went; the same photo sent twice shows twice, each on its own', { skip: !relayReady }, async () => {
  const said: string[] = [];
  const off = onFar('one', () => said.push(farNow('one')));
  const both = [send(relay, 'one'), send(relay, 'two')];
  assert.deepEqual(goesNow(SPACE).map((one) => one.tag), ['one', 'two']);
  await Promise.all(both);
  off();
  assert.deepEqual(said, ['25%', '50%', '75%', '100%', '']);
  assert.deepEqual(goesNow(SPACE), []);
});

test('a server gone silent leaves it as far as it went, and the line cut takes it away', { skip: !relayReady }, async () => {
  const way = await line(relay);
  const sent = send(way.url, 't', (done) => done === 2 && way.silent());
  const failed = assert.rejects(sent);
  while (farNow('t') !== '50%') await new Promise((done) => setTimeout(done, 5));
  await new Promise((done) => setTimeout(done, 200));
  assert.deepEqual([goesNow(SPACE).length, farNow('t')], [1, '50%']);
  way.cut();
  await failed;
  assert.deepEqual([goesNow(SPACE), farNow('t')], [[], '']);
});
