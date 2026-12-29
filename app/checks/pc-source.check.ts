// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What of the open space's chats may show on a computer (lib/pc-source.ts): never a chat with a PIN
// of its own or blocked screenshots, a request, or anything that is not a contact's or a group's of
// this space; never what is seen once; and what is written there goes as from the phone.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { GroupMessage } from '../lock/group-data';
import type { FileRef } from '../lock/attachment-files';
import { WAITING, type Message } from '../lock/history';
import type { GroupInfo } from '../lib/groups';
import { AskFirst } from '../lib/pc-chats';
import { pcSource, type PcSourceDeps } from '../lib/pc-source';

const NOW = 1_000_000;
const ID = (c: string) => c.repeat(64);
const file = (more: Partial<FileRef> = {}) => ({ name: 'a.jpg', mime: 'image/jpeg', size: 3, kind: 'photo', ...more }) as FileRef;
let tags = 0;
const msg = (who: string, text: string, more: Partial<Message> = {}): Message => ({ peer: `contact:${ID(who)}`, text, mine: false, tag: `g${++tags}`, at: 1000 + tags, ...more }) as Message;

function phone({ contacts = [] as Record<string, unknown>[], messages = [] as Message[], groups = [] as Partial<GroupInfo>[], groupMessages = [] as Partial<GroupMessage>[], news = [] as string[] } = {}) {
  const it = { contacts: contacts.map((c) => ({ name: '', request: false, locked: false, shots: false, ...c })), messages, groups, now: NOW, waited: 0, files: 0 };
  const did: string[] = [];
  const deps = {
    e2e: { contacts: () => it.contacts, phones: () => [], hold: async () => undefined, devicesNew: (id: string) => news.includes(id) },
    history: {
      messages: () => it.messages,
      add: async (m: Message) => void (it.messages = [...it.messages, m]),
      mark: async () => undefined,
    },
    groups: {
      list: () => it.groups,
      messages: () => groupMessages,
      members: async () => [{ me: false, about: { id: ID('a') } }],
      send: async (id: string, text: string, parts: object) => void did.push(`${id} ${text} ${JSON.stringify(parts)}`),
      markRead: async (id: string) => void did.push(`read ${id}`),
    },
    sendWaiting: async () => void it.waited++,
    changed: () => undefined,
    readFile: async () => (it.files++, new Uint8Array(3)),
    now: () => it.now,
  } as unknown as PcSourceDeps;
  return { it, did, source: pcSource(deps) };
}

test('only accepted contacts and groups one is in show, none with a PIN of its own or blocked screenshots', () => {
  const p = phone({
    contacts: [
      { identity: ID('a'), name: 'Anna' },
      { identity: ID('b'), name: 'Pinned', locked: true },
      { identity: ID('c'), name: 'Blocked', shots: true },
      { identity: ID('d'), name: 'Request', request: true },
    ],
    // Another network's chat, saved notes and one that is not among the contacts are never looked at.
    messages: [msg('a', 'hi'), msg('b', 'secret b'), msg('e', 'secret e'), { ...msg('a', 'secret sms'), peer: 'sms:+30' }, { ...msg('a', 'secret note'), peer: 'saved' }],
    groups: [
      { id: 'g1', name: 'Team', status: 'in', unread: 2 } as never,
      { id: 'g2', name: 'Pinned group', status: 'in', locked: true } as never,
      { id: 'g3', name: 'Invited', status: 'asked' } as never,
    ],
  });
  assert.deepEqual(p.source.chats().map((c) => c.name), ['Anna', 'Team']);
  assert.doesNotMatch(JSON.stringify(p.source.chats()), /secret|Pinned|Blocked|Request|Invited/);
  // Changed meanwhile, at the next look.
  p.it.contacts[0].locked = true;
  p.it.groups = p.it.groups.map((g) => ({ ...g, locked: true }));
  assert.deepEqual(p.source.chats(), []);
});

test('a line says what it is, how far it came and what it answers; once photos and voice say only that', () => {
  const first = msg('a', 'question');
  const p = phone({
    contacts: [{ identity: ID('a'), name: 'Anna' }],
    messages: [
      first,
      msg('a', 'answer', { mine: true, mark: WAITING, re: first.tag }),
      msg('a', 'came', { mine: true, mark: 1, edited: 5 } as Partial<Message>),
      msg('a', '', { file: file() }),
      msg('a', '', { file: file({ hidden: true }) }),
      msg('a', '', { file: file(), seenOnce: 1 } as Partial<Message>),
      msg('a', '', { file: file({ kind: 'file' as never, name: 'tax.pdf', mime: 'application/pdf' }) }),
      msg('a', 'goes', { until: NOW + 5 }),
      msg('a', 'gone', { until: NOW }),
      msg('a', 'later', { at: NOW + 1 }),
    ],
  });
  const lines = p.source.lines(`contact:${ID('a')}`);
  assert.deepEqual(lines.map(({ m: _m, at: _at, ...rest }) => rest), [
    { w: 'question' },
    { me: 1, w: 'answer', re: 'question', s: 0 },
    { me: 1, w: 'came', s: 2, e: 1 },
    { w: '', x: 'photo' },
    { w: '', x: 'photo', h: 1 },
    { w: '', x: 'once' },
    { w: 'tax.pdf', x: 'file' },
    { w: 'goes', u: NOW + 5 },
  ]);
  assert.equal(new Set(lines.map((l) => l.m)).size, lines.length);
  // One that disappears leaves by itself, with nothing else changed.
  p.it.now = NOW + 10_001;
  assert.doesNotMatch(JSON.stringify(p.source.lines(`contact:${ID('a')}`)), /"goes"/);
});

test('only a plain photo’s bytes are ever read', async () => {
  const p = phone({
    contacts: [{ identity: ID('a') }],
    messages: [msg('a', '', { file: file() }), msg('a', '', { file: file(), seenOnce: 1 } as Partial<Message>), msg('a', '', { file: file({ kind: 'file' as never }) }), msg('a', 'x')],
  });
  const key = `contact:${ID('a')}`;
  const [photo, ...others] = p.source.lines(key);
  for (const other of [...others.map((l) => l.m), 'nope']) assert.equal(await p.source.photo(key, other), null);
  assert.equal(p.it.files, 0);
  assert.equal((await p.source.photo(key, photo.m))?.mime, 'image/jpeg');
});

test('what is written there waits as any message does and goes; with no connection it stays, once', async () => {
  const p = phone({ contacts: [{ identity: ID('a') }], messages: [msg('a', 'hi')] });
  const key = `contact:${ID('a')}`;
  const [line] = p.source.lines(key);
  await p.source.send(key, 'hello', line.m);
  const sent = p.it.messages.at(-1)!;
  assert.deepEqual([sent.peer, sent.text, sent.mine, sent.mark, sent.re], [key, 'hello', true, WAITING, p.it.messages[0].tag]);
  assert.equal(p.it.messages.length, 2);
  assert.equal(p.it.waited, 1);
  await p.source.send(key, 'no such line', 'tnope');
  assert.equal(p.it.messages.at(-1)!.re, undefined);
});

test('a contact with a new device is asked about on the phone first: nothing is kept or sent', async () => {
  const p = phone({ contacts: [{ identity: ID('a') }], news: [ID('a')] });
  await assert.rejects(p.source.send(`contact:${ID('a')}`, 'hello'), AskFirst);
  assert.equal(p.it.messages.length, 0);
  assert.equal(p.it.waited, 0);
});

test('a group’s lines say who wrote them, and what is sent there names whom it mentions', async () => {
  const p = phone({
    contacts: [{ identity: ID('a'), name: 'Anna' }],
    groups: [{ id: 'g1', name: 'Team', status: 'in', unread: 0 } as never],
    groupMessages: [
      { tag: 'x', from: ID('a'), text: 'hi', at: 1 },
      { tag: 'y', from: '', text: 'mine', at: 2, sending: true, re: 'x' } as never,
    ],
  });
  assert.deepEqual(p.source.lines('group:g1'), [
    { m: 'tx', by: 'Anna', w: 'hi', at: 1 },
    { m: 'my', me: 1, s: 0, w: 'mine', at: 2, re: 'hi' },
  ]);
  await p.source.send('group:g1', 'hey @Anna', 'tx');
  await p.source.read('group:g1');
  assert.match(p.did[0], /^g1 hey @Anna /);
  assert.match(p.did[0], /"re":"x"/);
  assert.ok(p.did[0].includes(ID('a')));
  assert.equal(p.did[1], 'read g1');
});
