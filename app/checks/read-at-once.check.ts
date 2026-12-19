// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #254: a chat opened and left at once shows read in the lists at once, not only once what its
// account was doing (a send, a sync, a file going out) is done.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Groups } from '../lib/groups';
import { markReadHere, newSinceRead, type MatrixState } from '../lib/matrix';
import { markXmppReadHere, type XmppState } from '../lib/xmpp';
import { EMPTY_GROUPS, type Group } from '../lock/group-data';

test('a group read while something of it is still going out is counted read at once, and stays read once its turn comes', async () => {
  const group: Group = {
    id: 'aa',
    name: 'G',
    admin: false,
    status: 'in',
    asked: [],
    later: [],
    outbox: [],
    readAt: 0,
    messages: [
      { at: 10, from: 'bb', text: 'one', tag: 't1' },
      { at: 20, from: 'bb', text: 'two', tag: 't2' },
    ],
  };
  const kept: number[] = [];
  const groups = new Groups({ ...EMPTY_GROUPS, groups: [group] }, async (data) => void kept.push(data.groups[0].readAt), async () => ({}) as never);
  let changes = 0;
  groups.onChange(() => changes++);
  assert.equal(groups.list()[0].unread, 2);
  // Something of the group's ahead in its queue, as a photo going out through Tor.
  let go = () => undefined as void;
  const ahead = (groups as unknown as { run<T>(call: () => Promise<T>): Promise<T> }).run(() => new Promise<void>((resolve) => (go = resolve)));
  const read = groups.markRead('aa');
  assert.equal(groups.list()[0].unread, 0);
  assert.equal(changes, 1);
  assert.equal(kept.length, 0);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(kept.length, 0);
  go();
  await ahead;
  await read;
  assert.equal(kept.length, 1);
  assert.equal(groups.list()[0].unread, 0);
  // Read once more with nothing new: no change told.
  const before = changes;
  await groups.markRead('aa');
  assert.equal(changes, before + 1);
});

test('a Matrix room read here at once stays read when a sync from before the receipt counts it unread', () => {
  const state = {
    userId: '@me:x',
    rooms: { '!r:x': { id: '!r:x', unread: 2, messages: [{ id: '$1', sender: '@b:x', ts: 100, text: 'hi' }, { id: '$2', sender: '@b:x', ts: 200, text: 'yo' }] } },
  } as unknown as MatrixState;
  markReadHere(state, '!r:x');
  const room = state.rooms['!r:x'];
  assert.equal(room.unread, 0);
  assert.equal(room.readTs, 200);
  assert.equal(newSinceRead(state, room), false);
});

test('an XMPP chat read here at once is read up to its newest message', () => {
  const state = { chats: { 'a@x': { unread: 3, lastAt: 50, messages: [{ at: 40 }, { at: 60 }] } } } as unknown as XmppState;
  markXmppReadHere(state, 'a@x');
  assert.equal(state.chats['a@x'].unread, 0);
  assert.equal(state.chats['a@x'].readAt, 60);
});

test('the stores show a chat read before telling the network, and the SMS lists hear of a conversation read', () => {
  const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const before = (text: string, first: string, then: string) => {
    const a = text.indexOf(first);
    assert.ok(a >= 0 && a < text.indexOf(then, a), `${first} before ${then}`);
  };
  before(source('../lib/matrix-store.ts').slice(source('../lib/matrix-store.ts').indexOf('export function matrixRead(')), 'markReadHere(', 'changeAccount(');
  before(source('../lib/xmpp-store.ts').slice(source('../lib/xmpp-store.ts').indexOf('export function xmppRead(')), 'markXmppReadHere(', 'changeAccount(');
  before(source('../lib/nostr-dm-store.ts').slice(source('../lib/nostr-dm-store.ts').indexOf('export function nostrDmRead(')), 'markRead(it.state, key);', 'changeAccount(');
  assert.match(source('../modules/erevos-sms/index.ts'), /return done\.then\(\(\) => smsReadNow\(address\)\)/);
  for (const list of ['../app/index.tsx', '../components/sms-home.tsx', '../lib/sms-share.ts']) assert.match(source(list), /onSmsRead\(/, list);
});
