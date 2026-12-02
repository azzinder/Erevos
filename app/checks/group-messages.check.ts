// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What a group's messages do beyond words and files (lib/group-parts.ts, lib/groups.ts): replies,
// stickers, places, polls and previews in a message's fields, and reactions, votes, pins and
// deleting for everyone as kinds of their own, with the real core built to WebAssembly by
// checks/build-core.mjs (skipped, with a note, without it); and what lock/group-data.ts keeps of them.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { randomBytes, toHex } from '../lib/crypto';
import { decodeGroup, encodeGroup, type GroupSignal } from '../lib/group-signal';
import { asChatMessage, groupPartsOf, markedOf, MAX_SEEN_TAGS, seenMark, seenOf, withMarked, withSeen } from '../lib/group-parts';
import { Groups, laterDesc, MAX_GROUP_DESC, type GroupTransport } from '../lib/groups';
import { groupFindables, searchMessages, starredOf } from '../lib/message-search';
import { cleanGroupDesc, EMPTY_GROUPS, loadGroupData, saveGroupData, type About, type GroupData, type GroupMessage } from '../lock/group-data';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
if (existsSync(built)) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the group message checks with the core: build it first with node checks/build-core.mjs');
}

const A = 'aa'.repeat(32);
const B = 'bb'.repeat(32);

test('a member’s message carries what it answers and what it is, each checked', () => {
  const poll = { q: 'Tea?', o: ['Yes', 'No'] };
  assert.deepEqual(groupPartsOf({ re: '0123456789ab', sticker: 'moon-smile', poll, forwarded: true }, true), {
    re: '0123456789ab',
    sticker: 'moon-smile',
    poll,
    forwarded: true,
  });
  // A file carries no sticker nor poll, and what is not of its shape is none.
  assert.deepEqual(groupPartsOf({ re: '0123456789ab', sticker: 'moon-smile', poll }, false), { re: '0123456789ab' });
  assert.deepEqual(groupPartsOf({ re: 'x', sticker: 'Big Sticker', place: { lat: 200, lon: 0 }, forwarded: 'yes' }, true), {});
  assert.deepEqual(markedOf({ t: 'react', tag: '0123456789ab', emoji: '👍' }), { t: 'react', tag: '0123456789ab', emoji: '👍' });
  assert.deepEqual(markedOf({ t: 'react', tag: '0123456789ab', emoji: 'nice' }), null);
  assert.deepEqual(markedOf({ t: 'pin', tag: '0123456789ab', on: 'yes' }), null);
  assert.deepEqual(markedOf({ t: 'vote', tag: '0123456789ab', chose: [1, 1] }), { t: 'vote', tag: '0123456789ab', chose: [1] });
  assert.deepEqual(markedOf({ t: 'erase', tag: 'nope' }), null);
  assert.deepEqual(markedOf({ t: 'text', tag: '0123456789ab' }), null);
});

test('reactions and votes are each member’s own, a pin is everyone’s, and only the sender deletes for everyone', () => {
  const tag = '0123456789ab';
  const poll = { q: 'Which?', o: ['a', 'b', 'c'] };
  let messages: GroupMessage[] = [
    { at: 1, from: '', text: 'joined', tag: '', note: true },
    { at: 2, from: A, text: '📊 Which?', tag, poll },
  ];
  messages = withMarked(messages, '', { t: 'react', tag, emoji: '👍' }, 5)!;
  messages = withMarked(messages, B, { t: 'react', tag, emoji: '❤️' }, 6)!;
  assert.equal(withMarked(messages, B, { t: 'react', tag, emoji: '❤️' }, 7), null, 'the same again changes nothing');
  messages = withMarked(messages, '', { t: 'react', tag, emoji: '' }, 8)!;
  assert.deepEqual(messages[1].reactions, { [B]: '❤️' });
  messages = withMarked(messages, B, { t: 'vote', tag, chose: [0, 2] }, 9)!;
  assert.deepEqual(messages[1].votes, { [B]: [0] }, 'one choice only, as the poll allows');
  messages = withMarked(messages, B, { t: 'vote', tag, chose: [] }, 10)!;
  assert.equal(messages[1].votes, undefined);
  messages = withMarked(messages, B, { t: 'pin', tag, on: true }, 11)!;
  assert.equal(messages[1].pinned, 11);
  messages = withMarked(messages, '', { t: 'pin', tag, on: false }, 12)!;
  assert.equal('pinned' in messages[1], false);
  assert.equal(withMarked(messages, B, { t: 'erase', tag }, 13), null, 'not hers to delete');
  assert.equal(withMarked(messages, A, { t: 'erase', tag: 'ffffffffffff' }, 13), null);
  assert.deepEqual(withMarked(messages, A, { t: 'erase', tag }, 13), [messages[0]]);
  assert.equal(withMarked([{ at: 1, from: A, text: 'x', tag }], A, { t: 'vote', tag, chose: [0] }, 1), null, 'a vote only on a poll');
});

test('only the sender edits their words, for every member, marked when', () => {
  const tag = '0123456789ab';
  const preview = { url: 'https://example.org/a', title: 'A page', text: '' };
  const words: GroupMessage = { at: 2, from: A, text: 'see https://example.org/a', tag, preview };
  assert.deepEqual(markedOf({ t: 'edit', tag, text: 'new words' }), { t: 'edit', tag, text: 'new words' });
  assert.equal(markedOf({ t: 'edit', tag, text: '   ' }), null, 'no words is no edit');
  assert.equal(markedOf({ t: 'edit', tag, text: 7 }), null);
  assert.equal(withMarked([words], B, { t: 'edit', tag, text: 'mine now' }, 5), null, 'not his to edit');
  assert.equal(withMarked([words], A, { t: 'edit', tag, text: words.text }, 5), null, 'the same words change nothing');
  const [kept] = withMarked([words], A, { t: 'edit', tag, text: 'still https://example.org/a, said better' }, 5)!;
  assert.deepEqual([kept.text, kept.edited, kept.preview], ['still https://example.org/a, said better', 5, preview], 'the preview stays with its link');
  const [moved] = withMarked([kept], A, { t: 'edit', tag, text: 'no link now' }, 6)!;
  assert.deepEqual([moved.text, moved.edited, 'preview' in moved], ['no link now', 6, false]);
  // A sticker, a place or a poll is what it is, and forwarded words are someone else's.
  for (const what of [{ sticker: 'moon-smile' }, { place: { lat: 1, lon: 2 } }, { poll: { q: 'Tea?', o: ['Yes', 'No'] } }, { forwarded: true as const }]) {
    assert.equal(withMarked([{ at: 2, from: A, text: '🌝', tag, ...what }], A, { t: 'edit', tag, text: 'other' }, 5), null);
  }
});

test('a group keeps its messages’ parts and marks, and drops what is not of their shape', async () => {
  const key = randomBytes(32);
  const tag = '0123456789ab';
  const good: GroupMessage = {
    at: 1,
    from: A,
    text: '📊 Tea?',
    tag,
    re: 'ba9876543210',
    poll: { q: 'Tea?', o: ['Yes', 'No'], m: true },
    votes: { '': [0, 1], [B]: [1] },
    reactions: { [A]: '👍' },
    pinned: 5,
    starred: true,
    forwarded: true,
    edited: 6,
  };
  const odd = { at: 2, from: B, text: 'x', tag: 'ba9876543210', votes: { [B]: [0] }, reactions: { nobody: '👍', [A]: 'nice' }, put: 'ab'.repeat(24), sticker: 'Big' };
  const ours = { at: 3, from: '', text: '', tag: 'aaaaaaaaaaaa', put: 'ab'.repeat(24), got: { [A]: 4 }, read: { [B]: 5 } };
  // Who it came to and who read it: of our own only, each member once (read wins), never this phone.
  const seen = { at: 4, from: '', text: 'x', tag: 'bbbbbbbbbbbb', got: { [A]: 4, [B]: 4, '': 4, nobody: 4 }, read: { [B]: 6, [A]: 'soon' } };
  const theirs = { at: 5, from: A, text: 'y', tag: 'cccccccccccc', got: { [B]: 4 }, read: { [B]: 5 } };
  const data = { ...EMPTY_GROUPS, groups: [{ id: 'cd'.repeat(16), name: 'G', admin: true, status: 'in', asked: [], later: [], outbox: [], messages: [good, odd, ours, seen, theirs], readAt: 0, seenAt: 7, apart: 3 }] };
  await saveGroupData(0, key, data as unknown as GroupData);
  const [kept] = (await loadGroupData(0, key)).groups;
  assert.deepEqual(kept.messages, [
    good,
    { at: 2, from: B, text: 'x', tag: 'ba9876543210' },
    ours,
    { at: 4, from: '', text: 'x', tag: 'bbbbbbbbbbbb', got: { [A]: 4 }, read: { [B]: 6 } },
    { at: 5, from: A, text: 'y', tag: 'cccccccccccc' },
  ]);
  assert.deepEqual([kept.seenAt, kept.apart], [7, 3]);
});

test('only its sender ends a poll, once, and it takes no votes after', () => {
  const tag = '0123456789ab';
  const poll = { q: 'Tea?', o: ['Yes', 'No'] };
  assert.deepEqual(markedOf({ t: 'close', tag }), { t: 'close', tag });
  assert.equal(markedOf({ t: 'close', tag: 'x' }), null);
  let messages: GroupMessage[] = [{ at: 1, from: A, text: '📊 Tea?', tag, poll }];
  messages = withMarked(messages, B, { t: 'vote', tag, chose: [0] }, 2)!;
  assert.equal(withMarked(messages, B, { t: 'close', tag }, 3), null, 'not his to end');
  assert.equal(withMarked([{ at: 1, from: A, text: 'x', tag }], A, { t: 'close', tag }, 3), null, 'only a poll ends');
  messages = withMarked(messages, A, { t: 'close', tag }, 4)!;
  assert.equal(messages[0].closed, 4);
  assert.equal(withMarked(messages, A, { t: 'close', tag }, 5), null, 'ended once');
  assert.equal(withMarked(messages, B, { t: 'vote', tag, chose: [1] }, 6), null, 'no votes after');
  assert.deepEqual(messages[0].votes, { [B]: [0] });
});

test('a contact card goes in a member’s message, checked, and is kept with it', async () => {
  const card = 'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Lovelace;Ada;;;\r\nFN:Ada Lovelace\r\nTEL;TYPE=CELL:+302101234567\r\nEND:VCARD\r\n';
  assert.deepEqual(groupPartsOf({ card }, true), { card });
  assert.deepEqual(groupPartsOf({ card: 'Ada, +302101234567' }, true), {});
  const key = randomBytes(32);
  const tag = '0123456789ab';
  const messages = [
    { at: 1, from: A, text: '👤 Ada Lovelace', tag, card },
    { at: 2, from: A, text: '📊 Tea?', tag: 'ba9876543210', poll: { q: 'Tea?', o: ['Yes', 'No'] }, closed: 3 },
    { at: 3, from: A, text: 'x', tag: 'aaaaaaaaaaaa', card: 'not a card', closed: 4 },
  ];
  const data = { ...EMPTY_GROUPS, groups: [{ id: 'cd'.repeat(16), name: 'G', admin: true, status: 'in', asked: [], later: [], outbox: [], messages, readAt: 0, desc: { text: 'Tea, Fridays', at: 9 } }] };
  await saveGroupData(0, key, data as unknown as GroupData);
  const [kept] = (await loadGroupData(0, key)).groups;
  assert.deepEqual(kept.messages, [messages[0], messages[1], { at: 3, from: A, text: 'x', tag: 'aaaaaaaaaaaa' }]);
  assert.deepEqual(kept.desc, { text: 'Tea, Fridays', at: 9 });
  await saveGroupData(0, key, { ...data, groups: [{ ...data.groups[0], desc: { text: 'x', at: 'soon' } }] } as unknown as GroupData);
  assert.equal((await loadGroupData(0, key)).groups[0].desc, undefined);
});

test('what a group is about: the latest said counts, the same on every phone whatever order it came in', () => {
  const first = { text: 'Tea', at: 10 };
  const later = { text: 'Coffee', at: 20 };
  assert.deepEqual(laterDesc(undefined, first), first);
  assert.deepEqual(laterDesc(first, later), later);
  assert.equal(laterDesc(later, first), null);
  assert.equal(laterDesc(later, later), null);
  // Said at once: the words that sort first, on every phone.
  assert.deepEqual(laterDesc({ text: 'b', at: 5 }, { text: 'a', at: 5 }), { text: 'a', at: 5 });
  assert.equal(laterDesc({ text: 'a', at: 5 }, { text: 'b', at: 5 }), null);
  assert.equal(cleanGroupDesc('  Tea‮  on   Fridays \n\n\n\nbring\u0007 cups '), 'Tea on Fridays\n\nbring cups');
  assert.equal(cleanGroupDesc('x'.repeat(MAX_GROUP_DESC + 50)).length, MAX_GROUP_DESC);
});

test('a member says which of our messages came and were read, each member once, and a read one came', () => {
  const tag = '0123456789ab';
  const other = 'ba9876543210';
  assert.deepEqual(seenOf({ t: 'seen', got: [tag, tag, 'nope', 5], read: [] }), { t: 'seen', got: [tag], read: [] });
  assert.equal(seenOf({ t: 'seen', got: [], read: ['x'] }), null, 'saying nothing is nothing');
  assert.equal(seenOf({ t: 'seen', got: tag }), null);
  const many = Array.from({ length: 150 }, (_, i) => (0x100000 + i).toString(16).padStart(12, '0'));
  assert.equal(seenOf({ t: 'seen', got: many, read: many })!.got.length, MAX_SEEN_TAGS);

  let messages: GroupMessage[] = [
    { at: 1, from: '', text: 'joined', tag: '', note: true },
    { at: 2, from: '', text: 'ours', tag },
    { at: 3, from: A, text: 'theirs', tag: other },
  ];
  assert.equal(withSeen(messages, A, { t: 'seen', got: [other], read: [] }, 5), null, 'only of our own');
  assert.equal(withSeen(messages, '', { t: 'seen', got: [tag], read: [] }, 5), null, 'never from this phone');
  messages = withSeen(messages, A, { t: 'seen', got: [tag], read: [] }, 5)!;
  assert.deepEqual(messages[1].got, { [A]: 5 });
  assert.equal(withSeen(messages, A, { t: 'seen', got: [tag], read: [] }, 6), null, 'once');
  assert.equal(seenMark(messages[1], [A, B]), 0, 'not yet at Bob’s');
  messages = withSeen(messages, B, { t: 'seen', got: [], read: [tag] }, 7)!;
  assert.deepEqual([messages[1].got, messages[1].read], [{ [A]: 5 }, { [B]: 7 }]);
  assert.equal(seenMark(messages[1], [A, B]), 1, 'reached both phones');
  messages = withSeen(messages, A, { t: 'seen', got: [], read: [tag] }, 8)!;
  assert.deepEqual([messages[1].got, messages[1].read], [undefined, { [B]: 7, [A]: 8 }]);
  assert.equal('got' in messages[1], false);
  assert.equal(seenMark(messages[1], [A, B]), 2, 'read by both');
  assert.equal(withSeen(messages, A, { t: 'seen', got: [tag], read: [] }, 9), null, 'read stays read');
  assert.equal(seenMark(messages[1], []), 0, 'alone in the group');
  // Who joined after it was sent is not waited for.
  assert.equal(seenMark(messages[1], [A]), 2);
});

test('a group’s messages are found and starred as a chat’s are, a voice message by none of its words', () => {
  const messages: GroupMessage[] = [
    { at: 1, from: '', text: 'Bob joined', tag: '', note: true },
    { at: 2, from: A, text: 'Coffee at five', tag: '000000000001', starred: true },
    { at: 3, from: '', text: '', tag: '000000000002', file: { name: 'voice', mime: 'audio/mp4', kind: 'file', size: 9, id: 'ab'.repeat(16), key: 'cd'.repeat(32), chunk: 65536, count: 1 }, ms: 4000 },
  ];
  const found = groupFindables('ef'.repeat(16), messages);
  assert.deepEqual(searchMessages(found, 'coffee').map((m) => [m.peer, m.tag, m.mine]), [[`group:${'ef'.repeat(16)}`, '000000000001', false]]);
  assert.deepEqual(searchMessages(found, 'voice'), []);
  assert.deepEqual(starredOf(found).map((m) => m.line), ['Coffee at five']);
  assert.deepEqual(asChatMessage(messages[2]).voice, { ms: 4000 });
});

// Through the core.
type Phone = { identity: string; groups: Groups; queue: Uint8Array[]; transport: GroupTransport };

function network() {
  const phones = new Map<string, Phone>();
  const signals: { from: string; to: string; signal: GroupSignal }[] = [];
  const phone = (): Phone => {
    const identity = toHex(randomBytes(32));
    const sender = toHex(randomBytes(24));
    const groups = new Groups(EMPTY_GROUPS, async () => undefined, async () => ({ id: identity, sender, relay: 'wss://relay.example.org', relayKey: '' }));
    const transport: GroupTransport = {
      async post(to: About, packet: Uint8Array) {
        phones.get(to.id)!.queue.push(packet);
      },
      async signal(to: string, signal: GroupSignal) {
        signals.push({ from: identity, to, signal: decodeGroup(JSON.parse(JSON.stringify(encodeGroup(signal))))! });
      },
    };
    const it = { identity, groups, queue: [], transport };
    phones.set(identity, it);
    return it;
  };
  const settle = async () => {
    for (let round = 0; round < 20; round++) {
      let moved = false;
      while (signals.length > 0) {
        const { from, to, signal } = signals.shift()!;
        const target = phones.get(to)!;
        await target.groups.signal(from, signal, false, target.transport);
        moved = true;
      }
      for (const p of phones.values()) {
        while (p.queue.length > 0) {
          await p.groups.receive(p.queue.shift()!, p.transport);
          moved = true;
        }
      }
      if (!moved) return;
    }
  };
  return { phone, settle };
}

const said = (p: Phone, id: string) => p.groups.messages(id).filter((m) => !m.note);

test('members’ phones tell the sender alone which of its messages came and were read', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone();
  const bob = net.phone();
  const carol = net.phone();
  const id = await alice.groups.create('Friends', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  const others = [bob.identity, carol.identity];

  await alice.groups.send(id, 'Hi', alice.transport);
  await net.settle();
  const hi = () => said(alice, id).at(-1)!;
  assert.equal(seenMark(hi(), others), 0);
  // A while after, each phone says it came, to Alice only.
  await bob.groups.tellGot();
  assert.deepEqual([alice.queue.length, carol.queue.length], [1, 0]);
  // Carol skips that one of Bob's keys, counted until Bob writes to all.
  const apart = () => bob.groups.all().find((g) => g.id === id)!.apart;
  assert.equal(apart(), 1);
  await carol.groups.tellGot();
  await net.settle();
  assert.deepEqual(Object.keys(hi().got ?? {}).sort(), [...others].sort());
  assert.equal(seenMark(hi(), others), 1);

  // Read on Bob's phone, then on Carol's.
  await bob.groups.markRead(id, bob.transport);
  await net.settle();
  assert.deepEqual([Object.keys(hi().got ?? {}), Object.keys(hi().read ?? {})], [[carol.identity], [bob.identity]]);
  assert.equal(seenMark(hi(), others), 1);
  await carol.groups.markRead(id, carol.transport);
  await net.settle();
  assert.equal(seenMark(hi(), others), 2);
  assert.equal(hi().got, undefined);
  // Read again, nothing goes.
  await bob.groups.markRead(id, bob.transport);
  assert.equal(alice.queue.length, 0);

  // Read before the while is up: only that it was read goes.
  await bob.groups.send(id, 'Yo', bob.transport);
  assert.equal(apart(), undefined);
  await net.settle();
  await carol.groups.markRead(id, carol.transport);
  await carol.groups.tellGot();
  assert.deepEqual([bob.queue.length, alice.queue.length], [1, 0]);
  await alice.groups.tellGot();
  await alice.groups.markRead(id, alice.transport);
  await net.settle();
  const yo = said(bob, id).at(-1)!;
  assert.deepEqual([yo.got, Object.keys(yo.read ?? {}).sort()], [undefined, [...[alice.identity, carol.identity]].sort()]);
  // What others' phones say is kept only on the sender's.
  assert.equal(said(carol, id).at(-1)!.read, undefined);
  // Let go of as its space closes, nothing more goes from it.
  await bob.groups.send(id, 'Later', bob.transport);
  await net.settle();
  alice.groups.close();
  await alice.groups.tellGot();
  await alice.groups.markRead(id, alice.transport);
  assert.equal(bob.queue.length, 0);
  for (const p of [alice, bob, carol]) await p.groups.tellGot();
});

test('replies, stickers, polls, reactions, votes, pins, edits and deleting go to every member', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone();
  const bob = net.phone();
  const id = await alice.groups.create('Friends', [bob.identity], alice.transport);
  await net.settle();

  const poll = { q: 'Tea?', o: ['Yes', 'No'] };
  await alice.groups.send(id, '📊 Tea?\n1. Yes\n2. No', alice.transport, { poll });
  await net.settle();
  const asked = said(bob, id)[0];
  assert.deepEqual([asked.from, asked.poll], [alice.identity, poll]);
  await bob.groups.send(id, '🌝', bob.transport, { sticker: 'moon-smile', re: asked.tag });
  await bob.groups.mark(id, { t: 'vote', tag: asked.tag, chose: [1] }, bob.transport);
  await bob.groups.mark(id, { t: 'react', tag: asked.tag, emoji: '👍' }, bob.transport);
  await net.settle();
  const [onAlice, answer] = said(alice, id);
  assert.deepEqual(onAlice.votes, { [bob.identity]: [1] });
  assert.deepEqual(onAlice.reactions, { [bob.identity]: '👍' });
  assert.deepEqual([answer.text, answer.sticker, answer.re], ['🌝', 'moon-smile', asked.tag]);
  // Bob's own show on his phone as ours.
  assert.deepEqual(said(bob, id)[0].votes, { '': [1] });

  await alice.groups.mark(id, { t: 'pin', tag: answer.tag, on: true }, alice.transport);
  await net.settle();
  assert.ok(said(bob, id)[1].pinned);
  // Alice cannot delete Bob's for everyone; Bob can.
  const goneHere: string[] = [];
  const stopGone = alice.groups.onGone((group) => goneHere.push(group));
  assert.equal(await alice.groups.mark(id, { t: 'erase', tag: answer.tag }, alice.transport), null);
  const gone = await bob.groups.mark(id, { t: 'erase', tag: answer.tag }, bob.transport);
  assert.equal(gone?.tag, answer.tag);
  await net.settle();
  assert.deepEqual(said(alice, id).map((m) => m.tag), [asked.tag]);
  assert.deepEqual(said(bob, id).map((m) => m.tag), [asked.tag]);
  // Not read on Alice's phone yet: the messages notice is told it went (lib/background.ts); one read is not.
  assert.deepEqual(goneHere, [id]);
  await bob.groups.send(id, 'Bye', bob.transport);
  await net.settle();
  await alice.groups.markRead(id);
  await bob.groups.mark(id, { t: 'erase', tag: said(bob, id).at(-1)!.tag }, bob.transport);
  await net.settle();
  assert.deepEqual(said(alice, id).map((m) => m.tag), [asked.tag]);
  assert.deepEqual(goneHere, [id]);
  stopGone();

  // Alice edits her words for everyone; Bob cannot edit hers.
  const typed = await alice.groups.send(id, 'Tea at five', alice.transport).then(() => said(alice, id).at(-1)!);
  await net.settle();
  assert.equal(await bob.groups.mark(id, { t: 'edit', tag: typed.tag, text: 'Coffee' }, bob.transport), null);
  await alice.groups.mark(id, { t: 'edit', tag: typed.tag, text: 'Tea at six' }, alice.transport);
  await net.settle();
  const edited = said(bob, id).find((m) => m.tag === typed.tag)!;
  assert.equal(edited.text, 'Tea at six');
  assert.ok(edited.edited);
  await alice.groups.deleteHere(id, typed.tag);
  await bob.groups.deleteHere(id, typed.tag);

  // A star, and deleting here only, stay on this phone.
  await alice.groups.star(id, asked.tag, true);
  assert.equal(said(alice, id)[0].starred, true);
  assert.equal(said(bob, id)[0].starred, undefined);
  await bob.groups.deleteHere(id, asked.tag);
  assert.equal(said(bob, id).length, 0);
  assert.equal(said(alice, id).length, 1);

  // Delete messages (#100): every message of the group goes on this phone, its notes too; the
  // group stays, and the members keep theirs.
  await alice.groups.clearHere(id);
  assert.equal(alice.groups.messages(id).length, 0);
  assert.ok(alice.groups.list().some((g) => g.id === id));
  assert.ok(bob.groups.messages(id).length > 0);
});

test('a poll ended, a contact card and what the group is about go to every member, the last from its admin only', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone();
  const bob = net.phone();
  const id = await alice.groups.create('Friends', [bob.identity], alice.transport);
  await net.settle();
  const about = (p: Phone) => p.groups.list().find((g) => g.id === id)?.desc;

  // Bob's poll: only he ends it, for everyone, and no vote counts after.
  await bob.groups.send(id, '📊 Tea?\n1. Yes\n2. No', bob.transport, { poll: { q: 'Tea?', o: ['Yes', 'No'] } });
  await net.settle();
  const poll = said(alice, id)[0];
  assert.equal(await alice.groups.mark(id, { t: 'close', tag: poll.tag }, alice.transport), null);
  await alice.groups.mark(id, { t: 'vote', tag: poll.tag, chose: [0] }, alice.transport);
  await net.settle();
  await bob.groups.mark(id, { t: 'close', tag: poll.tag }, bob.transport);
  await net.settle();
  assert.ok(said(alice, id)[0].closed);
  assert.ok(said(bob, id)[0].closed);
  assert.deepEqual(said(bob, id)[0].votes, { [alice.identity]: [0] });
  assert.equal(await alice.groups.mark(id, { t: 'vote', tag: poll.tag, chose: [1] }, alice.transport), null);

  // A contact card goes with its words.
  const card = 'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Lovelace;Ada;;;\r\nFN:Ada Lovelace\r\nTEL;TYPE=CELL:+302101234567\r\nEND:VCARD\r\n';
  await alice.groups.send(id, '👤 Ada Lovelace\n+302101234567', alice.transport, { card });
  await net.settle();
  assert.deepEqual([said(bob, id).at(-1)!.card, said(bob, id).at(-1)!.text], [card, '👤 Ada Lovelace\n+302101234567']);

  // What it is about: the admin says it, for every member; Bob may not.
  assert.equal(about(bob), '');
  await alice.groups.describe(id, '  Tea on   Fridays ', alice.transport);
  await net.settle();
  assert.deepEqual([about(alice), about(bob)], ['Tea on Fridays', 'Tea on Fridays']);
  await assert.rejects(bob.groups.describe(id, 'Coffee', bob.transport));
  // Said by Bob's phone anyway, as only a changed Erevos could: the others leave it.
  (bob.groups as unknown as { mayDescribe: () => boolean }).mayDescribe = () => true;
  await bob.groups.describe(id, 'Coffee', bob.transport);
  await net.settle();
  assert.equal(about(alice), 'Tea on Fridays');

  // One who joins later reads nothing from before, but is told what the group is about.
  const carol = net.phone();
  await alice.groups.add(id, [carol.identity], alice.transport);
  await net.settle();
  assert.equal(carol.groups.list().find((g) => g.id === id)?.status, 'in');
  assert.equal(about(carol), 'Tea on Fridays');
  await alice.groups.describe(id, '', alice.transport);
  await net.settle();
  assert.deepEqual([about(alice), about(carol)], ['', '']);
});
