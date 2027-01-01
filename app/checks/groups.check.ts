// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Group chats (lib/groups.ts) with the real core built to WebAssembly by checks/build-core.mjs:
// three phones, each with its own state, joined by an in-memory relay that keeps each queue in
// order but lets the queues run at their own pace. Skipped, with a note, without the core. Phones
// made from an account have the keys it says, and contacts kept in memory, to ask members for
// their contact links, and those blocked, whose links add no one. An admin's new keys are followed
// only while they say the same admin.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { mock, test } from 'node:test';

import { accountBundle, accountIdentity, canPqGroups, closeVaults, group as coreGroup, groupKeys, isSealedState, newAccount, openVault, pqGroup, setCore, type Core } from '../lib/core';
import { fromBase64, fromHex, randomBytes, setBase64, toBase64, toHex, utf8Encode } from '../lib/crypto';
import { fromBase64Url, toBase64Url } from '../lib/e2e';
import { decodeGroup, encodeGroup, MOST_PIECES, piecesOf, whole, type GroupSignal } from '../lib/group-signal';
import { ASK_AGAIN, ASK_KEPT, Groups, isGroupPacket, MAX_ASKS, memberName, MOST_PQ_MEMBERS, noteText, PQ_GIVE_AGAIN, RENEW_EVERY, SETTLE_AFTER, WANT_KEPT, type GroupMember, type GroupTransport } from '../lib/groups';
import type { Mark } from '../lib/relay';
import { checkedGroup, checkedGroupData, EMPTY_GROUPS, MAX_CONTACT_KEY, MAX_GATHERING, MAX_GATHERING_EACH, MAX_MOVED_WELCOME, MAX_PQ_KEY, type About, type GroupData } from '../lock/group-data';

// A native base64, as the app has on a phone: a large group's state is read and written often.
setBase64({ encode: (bytes) => Buffer.from(bytes).toString('base64'), decode: (text) => new Uint8Array(Buffer.from(text, 'base64')) });

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
let real: Core | null = null;
if (existsSync(built)) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  real = Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core;
  setCore(real);
} else {
  console.log('Skipping the group checks: build the core first with node checks/build-core.mjs');
}

type Phone = {
  name: string;
  identity: string;
  /** The id it says of itself in its groups: its own, but on a phone made to claim another's. */
  says: string;
  /** The name it goes by in its groups (About.name), '' for none. */
  myName?: string;
  sender: string;
  groups: Groups;
  queue: Uint8Array[];
  transport: GroupTransport;
  /** Its account's public keys, base64url, as its contacts give them; empty for a phone with no account. */
  bundle: string;
  /** Its contacts, by identity, those that are message requests, and each member it added from a
   *  group, with the keys it gave. */
  known: Set<string>;
  requests: Set<string>;
  added: { about: About; key: string }[];
  /** Those it blocked, by identity. */
  blocked: Set<string>;
  /** How many times a member's message, or an ask for its contact link, came in a group. */
  heard: number;
  /** What each packet it posted told the relay it carries (lib/relay.ts, Mark), in turn. */
  marks: (Mark | undefined)[];
  /** Its groups as last kept, and how to put back what was kept once, as a backup does. */
  kept: GroupData;
  putBack: (data: GroupData) => void;
};

type Account = { identity: string; bundle: string };

/** A new account's identity and public keys, as its phone has them. */
async function account(): Promise<Account> {
  const made = await newAccount();
  return { identity: toHex(await accountIdentity(made)), bundle: toBase64Url(await accountBundle(made)) };
}

// Phones, each with its own state. One made from an `account` has contacts, and can be asked for its
// contact link, unless it is `old` (an Erevos from before that); with `claims`, it says that id of
// itself in its groups instead of its own.
function network() {
  const phones = new Map<string, Phone>();
  const signals: { from: string; to: string; signal: GroupSignal }[] = [];
  const phone = (name: string, made?: Account, { old = false, claims, vault = false }: { old?: boolean; claims?: string; vault?: boolean } = {}): Phone => {
    const identity = made?.identity ?? toHex(randomBytes(32));
    const sender = toHex(randomBytes(24));
    const me = async () => ({ id: claims ?? identity, sender, relay: 'wss://relay.example.org', relayKey: '', ...(it.myName ? { name: it.myName } : {}) });
    const store = async (data: GroupData) => void (it.kept = data);
    // With `vault`, its MLS state kept sealed in a vault of its own (docs/vault.md), as a phone's is.
    const vaultKey = randomBytes(32);
    const inVault = (groups: Groups) => vault && void groups.keepInVault(async () => (await openVault(`groups:${name}:${identity}`, vaultKey)) ?? '');
    const groups = new Groups(EMPTY_GROUPS, store, me);
    inVault(groups);
    const transport: GroupTransport = {
      async post(to: About, packet: Uint8Array, mark?: Mark) {
        assert.ok(isGroupPacket(packet));
        it.marks.push(mark);
        assert.equal(to.sender.length, 48);
        phones.get(to.id)!.queue.push(packet);
      },
      async signal(to: string, signal: GroupSignal) {
        // As it travels inside a chat's message.
        signals.push({ from: identity, to, signal: decodeGroup(JSON.parse(JSON.stringify(encodeGroup(signal))))! });
      },
    };
    const putBack = (data: GroupData) => {
      it.groups = new Groups(data, store, me);
      inVault(it.groups);
      it.groups.onMessage(() => it.heard++);
    };
    const it: Phone = { name, identity, says: claims ?? identity, sender, groups, queue: [], transport, bundle: made?.bundle ?? '', known: new Set(), requests: new Set(), added: [], blocked: new Set(), heard: 0, marks: [], kept: EMPTY_GROUPS, putBack };
    if (made && !old) {
      // Each asked as who the phone says it is in its groups.
      const self = (me: string) => assert.equal(me, it.says);
      transport.contacts = {
        bundle: async (me) => (self(me), it.bundle),
        has: async (me, identity) => (self(me), it.known.has(identity) || it.requests.has(identity)),
        accepted: async (me, identity) => (self(me), it.known.has(identity)),
        blocked: async (me, identity) => (self(me), it.blocked.has(identity)),
        async add(me, about, key) {
          self(me);
          it.added.push({ about, key });
          it.requests.delete(about.id);
          it.known.add(about.id);
        },
      };
    }
    groups.onMessage(() => it.heard++);
    phones.set(identity, it);
    return it;
  };
  // Hands on what waits: chats' signals first, then each queue in turn, until nothing waits.
  const settle = async (only?: Phone[]) => {
    for (let round = 0; round < 20; round++) {
      let moved = false;
      while (signals.length > 0) {
        const { from, to, signal } = signals.shift()!;
        const target = phones.get(to)!;
        await target.groups.signal(from, signal, false, target.transport);
        moved = true;
      }
      for (const p of only ?? phones.values()) {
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

const texts = (p: Phone, id: string) => p.groups.messages(id).filter((m) => !m.note).map((m) => m.text);
// What a post-quantum group says it is (#228), made so or moved.
const PQ_MADE = 'The group is post-quantum: not even a quantum computer will open its messages later.';
const CLASSIC_BIG = 'The group is not post-quantum: with those asked to join, it has more than 30 members. A quantum computer built later could open its messages.';
const PQ_MOVED = 'The group is post-quantum now: not even a quantum computer will open its messages later.';

test('three phones make a group, talk, and one is taken out', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');

  const id = await alice.groups.create('  Φίλοι ', [bob.identity, carol.identity], alice.transport);
  assert.deepEqual(alice.groups.list()[0].asked, [bob.identity, carol.identity]);
  await net.settle();
  assert.deepEqual(alice.groups.list()[0].asked, []);
  for (const p of [bob, carol]) {
    const [info] = p.groups.list();
    assert.equal(info.name, 'Φίλοι');
    assert.equal(info.admin, false);
  }
  assert.equal((await alice.groups.members(id)).length, 3);

  await carol.groups.send(id, 'γεια σε όλους', carol.transport);
  await bob.groups.send(id, 'hi', bob.transport);
  await net.settle();
  assert.deepEqual(texts(alice, id), ['γεια σε όλους', 'hi']);
  // Bob's own shows when he wrote it, before Carol's came.
  assert.deepEqual(texts(bob, id), ['hi', 'γεια σε όλους']);
  assert.equal(alice.groups.list()[0].unread, 2);
  await alice.groups.markRead(id);
  assert.equal(alice.groups.list()[0].unread, 0);
  assert.equal(bob.groups.messages(id).find((m) => m.text === 'γεια σε όλους')?.from, carol.identity);

  const names = new Map([[bob.identity, 'Bob']]);
  const notes = alice.groups.messages(id).filter((m) => m.note).map((m) => noteText(m.text, (i) => names.get(i) ?? 'someone'));
  assert.deepEqual(notes, ['You made the group.', PQ_MADE, 'Bob joined.', 'someone joined.']);

  // Bob is taken out: he gets nothing after, and the others see him go.
  const bobLeaf = (await alice.groups.members(id)).find((m) => m.about?.id === bob.identity)!.leaf;
  await alice.groups.remove(id, bobLeaf, alice.transport);
  await net.settle();
  assert.equal(bob.groups.list()[0].status, 'out');
  await alice.groups.send(id, 'without bob', alice.transport);
  await net.settle();
  assert.ok(!texts(bob, id).includes('without bob'));
  assert.ok(texts(carol, id).includes('without bob'));
  assert.equal((await carol.groups.members(id)).length, 2);
  await assert.rejects(bob.groups.send(id, 'still here?', bob.transport));
});

test('a member taken out who never reads the commit cannot write into the group in the epoch before', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  const bobLeaf = (await alice.groups.members(id)).find((m) => m.about?.id === bob.identity)!.leaf;
  await alice.groups.remove(id, bobLeaf, alice.transport);
  // Bob's queue is never looked at: he still holds the epoch before, and seals in it.
  await net.settle([alice, carol]);
  await bob.groups.send(id, 'still here', bob.transport);
  await net.settle([alice, carol]);
  assert.ok(!texts(alice, id).includes('still here'));
  assert.ok(!texts(carol, id).includes('still here'));
  // The members still there are heard as before.
  await carol.groups.send(id, 'only us', carol.transport);
  await net.settle([alice, carol]);
  assert.ok(texts(alice, id).includes('only us'));
});

test('a message written before the commit reached a member waits for it', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity], alice.transport);
  await net.settle();

  // Carol joins and writes, while Bob's queue has not been looked at yet.
  await alice.groups.add(id, [carol.identity], alice.transport);
  await net.settle([alice, carol]);
  await carol.groups.send(id, 'early', carol.transport);
  // Bob's queue now has the commit, then Carol's message: shuffle them, as two relays might.
  bob.queue.reverse();
  await net.settle();
  assert.deepEqual(texts(bob, id), ['early']);
});

test('each phone’s keys in a group are made new every week, and the others see the same members', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  const notes = (p: Phone) => p.groups.messages(id).filter((m) => m.note).map((m) => m.text);
  const before = [alice, bob, carol].map(notes);
  const due = Date.now() + RENEW_EVERY + 1000;

  // Not due yet: nothing goes.
  await bob.groups.renewKeys(bob.transport);
  assert.equal(alice.queue.length, 0);
  // Bob asks Alice only, who puts him in anew.
  await bob.groups.renewKeys(bob.transport, due);
  assert.equal(alice.queue.length, 1);
  assert.equal(carol.queue.length, 0);
  assert.ok(bob.groups.all()[0].renewing);
  await net.settle();
  assert.equal(bob.groups.all()[0].renewing, undefined);
  // Alice makes her own new, then Carol asks.
  await alice.groups.renewKeys(alice.transport, due);
  await carol.groups.renewKeys(carol.transport, due);
  await net.settle();
  assert.equal(carol.groups.all()[0].renewing, undefined);

  for (const p of [alice, bob, carol]) {
    const members = await p.groups.members(id);
    assert.deepEqual(members.map((m) => m.about?.id).sort(), [alice, bob, carol].map((q) => q.identity).sort());
  }
  assert.deepEqual([alice, bob, carol].map(notes), before, 'no one joined or left');
  await bob.groups.send(id, 'new keys', bob.transport);
  await alice.groups.send(id, 'mine too', alice.transport);
  await net.settle();
  assert.deepEqual(texts(carol, id), ['new keys', 'mine too']);
  assert.deepEqual(texts(bob, id), ['new keys', 'mine too']);
  // Not again until a week has gone by.
  for (const p of [alice, bob, carol]) await p.groups.renewKeys(p.transport);
  assert.deepEqual([alice, bob, carol].map((p) => p.queue.length), [0, 0, 0]);
});

test('a member put back from a backup after its group moved on is put in anew once it asks, and an admin asks nothing', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  const backup = bob.kept;
  // After the backup, Alice and Carol make their keys new: two commits, two epochs on.
  const due = Date.now() + RENEW_EVERY + 1000;
  await alice.groups.renewKeys(alice.transport, due);
  await carol.groups.renewKeys(carol.transport, due);
  await net.settle();
  // Bob's phone is put back as it was: what Carol writes now does not open there.
  bob.putBack(backup);
  await carol.groups.send(id, 'not for the old keys', carol.transport);
  await net.settle();
  assert.deepEqual(texts(bob, id), []);
  // Asked to after the restore, Bob asks Alice, from the epoch he has, and she puts him in anew.
  await bob.groups.renewAgain('group', true);
  await bob.groups.renewKeys(bob.transport);
  await net.settle();
  assert.equal(bob.groups.all()[0].renewing, undefined);
  await carol.groups.send(id, 'readable again', carol.transport);
  await bob.groups.send(id, 'back', bob.transport);
  await net.settle();
  assert.ok(texts(bob, id).includes('readable again'));
  assert.ok(texts(carol, id).includes('back'));
  // An admin makes no commit of its own for it, from an epoch that may be gone by.
  await alice.groups.renewAgain('group', true);
  await alice.groups.renewKeys(alice.transport);
  assert.deepEqual([bob.queue.length, carol.queue.length], [0, 0]);
});

test('a member put in anew before its welcome comes keeps what is written meanwhile', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  const notes = bob.groups.messages(id).filter((m) => m.note).length;

  await bob.groups.renewKeys(bob.transport, Date.now() + RENEW_EVERY + 1000);
  await net.settle([alice, carol]);
  await carol.groups.send(id, 'meanwhile', carol.transport);
  // Bob's queue has the welcome, the commit, then Carol's message: the welcome comes last.
  assert.equal(bob.queue.length, 3);
  bob.queue.push(bob.queue.shift()!);
  await net.settle();
  assert.equal(bob.groups.list()[0].status, 'in');
  assert.deepEqual(texts(bob, id), ['meanwhile']);
  assert.equal(bob.groups.messages(id).filter((m) => m.note).length, notes, 'he never left');
  await bob.groups.send(id, 'back', bob.transport);
  await net.settle();
  assert.deepEqual(texts(alice, id), ['meanwhile', 'back']);
});

test('a member leaves through the admin, and only the admin renames', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();

  await carol.groups.leave(id, carol.transport);
  assert.equal(carol.groups.list()[0].status, 'leaving');
  await net.settle();
  assert.equal(carol.groups.list()[0].status, 'out');
  assert.equal((await bob.groups.members(id)).length, 2);

  await assert.rejects(bob.groups.rename(id, 'mine', bob.transport));
  await alice.groups.rename(id, 'Νέο όνομα', alice.transport);
  await net.settle();
  assert.equal(bob.groups.list()[0].name, 'Νέο όνομα');

  // A welcome nobody asked for joins nothing.
  const eve = net.phone('eve');
  await eve.groups.signal(alice.identity, { group: toHex(randomBytes(16)), kind: 'welcome', data: new Uint8Array([1, 2]), name: 'x' }, false, eve.transport);
  assert.equal(eve.groups.list().length, 0);
  // A message request gets no key package.
  await eve.groups.signal(alice.identity, { group: id, kind: 'ask' }, true, eve.transport);
  await net.settle();
  assert.equal(eve.groups.list().length, 0);
});

test('call signals go to the whole group, or only to the member named', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  const heard: Record<string, string[]> = { bob: [], carol: [], alice: [] };
  for (const p of [alice, bob, carol]) p.groups.onCall((group, from, signal) => heard[p.name].push(`${group === id}:${from.slice(0, 4)}:${signal.kind}`));

  const callId = 'ab'.repeat(8);
  await bob.groups.call(id, { id: callId, kind: 'start', at: Date.now(), video: false }, bob.transport);
  await net.settle();
  await alice.groups.call(id, { id: callId, kind: 'offer', to: bob.identity, sdp: 'v=0\r\nx' }, alice.transport);
  await net.settle();
  const b = bob.identity.slice(0, 4);
  const a = alice.identity.slice(0, 4);
  assert.deepEqual(heard.alice, [`true:${b}:start`]);
  assert.deepEqual(heard.carol, [`true:${b}:start`]);
  assert.deepEqual(heard.bob, [`true:${a}:offer`]);
  // Calls leave no message behind.
  assert.deepEqual(texts(carol, id), []);
  // And the group's messages still open after them.
  await carol.groups.send(id, 'after', carol.transport);
  await net.settle();
  assert.deepEqual(texts(bob, id), ['after']);
});

test('group signals travel as JSON and refuse what is not theirs', () => {
  const group = 'ab'.repeat(16);
  const keys = { group, kind: 'keys' as const, data: new Uint8Array([1, 2, 3]) };
  assert.deepEqual(decodeGroup(JSON.parse(JSON.stringify(encodeGroup(keys)))), keys);
  assert.equal(decodeGroup({ group: 'xyz', kind: 'ask' }), null);
  assert.equal(decodeGroup({ group, kind: 'keys', data: '' }), null);
  assert.equal(decodeGroup({ group, kind: 'nope' }), null);
  assert.equal((decodeGroup({ group, kind: 'welcome', data: 'AQ==', name: 'a\u0000b' }) as { name: string }).name, 'a b');
  assert.ok(!isGroupPacket(new Uint8Array([1, 2, 0])));
  assert.ok(isGroupPacket(new Uint8Array([1, 3, 0])));
  // A post-quantum group's ask, and the key package that answers it, say so; nothing else does.
  const ask = { group, kind: 'ask' as const, pq: true as const };
  assert.deepEqual(decodeGroup(JSON.parse(JSON.stringify(encodeGroup(ask)))), ask);
  assert.deepEqual(decodeGroup(JSON.parse(JSON.stringify(encodeGroup({ ...keys, pq: true })))), { ...keys, pq: true });
  assert.deepEqual(encodeGroup({ group, kind: 'ask' }), { group, kind: 'ask' });
  assert.deepEqual(decodeGroup({ group, kind: 'ask', pq: 'yes' }), { group, kind: 'ask' });
});

// While `run` runs, the core is one from before post-quantum groups (#228): what it makes is classic.
async function classic<T>(run: () => Promise<T>): Promise<T> {
  const { groupKeyPackagePq: _, ...before } = real!;
  setCore(before as Core);
  assert.ok(!canPqGroups());
  try {
    return await run();
  } finally {
    setCore(real!);
  }
}

const groupOf = (p: Phone, id: string) => p.groups.all().find((g) => g.id === id)!;
const isPq = async (p: Phone, id: string) => pqGroup.is(fromBase64(p.kept.state!), fromHex(id));

test('a group made small is post-quantum, and its members are told so; one made bigger stays classic', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const id = await alice.groups.create('g', [bob.identity], alice.transport);
  await net.settle();
  for (const p of [alice, bob]) {
    assert.equal(groupOf(p, id).pq, true);
    assert.ok(await isPq(p, id));
    assert.ok(p.groups.messages(id).some((m) => m.note && m.text === PQ_MADE));
  }
  await bob.groups.send(id, 'κανείς δεν θα το ανοίξει', bob.transport);
  await alice.groups.send(id, 'ούτε αργότερα', alice.transport);
  await net.settle();
  assert.ok(texts(alice, id).includes('κανείς δεν θα το ανοίξει'));
  assert.ok(texts(bob, id).includes('ούτε αργότερα'));
  // Its keys are made new as a classic group's are, and it stays post-quantum.
  const due = Date.now() + RENEW_EVERY + 1000;
  await bob.groups.renewKeys(bob.transport, due);
  await alice.groups.renewKeys(alice.transport, due);
  await net.settle();
  assert.equal(groupOf(bob, id).renewing, undefined);
  assert.ok(await isPq(bob, id));
  await bob.groups.send(id, 'με νέα κλειδιά', bob.transport);
  await net.settle();
  assert.ok(texts(alice, id).includes('με νέα κλειδιά'));
  // It takes no more members than it holds.
  const others = (n: number) => Array.from({ length: n }, () => toHex(randomBytes(32)));
  await assert.rejects(alice.groups.add(id, others(MOST_PQ_MEMBERS - 1), alice.transport), /post-quantum group has 30 members at most/);
  // A group made with more stays classic, as every group was before.
  const big = await alice.groups.create('big', others(MOST_PQ_MEMBERS), alice.transport);
  assert.equal(groupOf(alice, big).pq, undefined);
  assert.ok(!(await isPq(alice, big)));
  assert.ok(!alice.groups.messages(big).some((m) => m.text === PQ_MADE));
  // It says so once, with why; the small group says nothing of the kind.
  const classic = (id: string) => alice.groups.messages(id).filter((m) => m.note && m.text === CLASSIC_BIG).length;
  assert.equal(classic(big), 1);
  assert.equal(groupOf(alice, big).classicSaid, true);
  await alice.groups.renewKeys(alice.transport, due + RENEW_EVERY);
  assert.equal(classic(big), 1);
  assert.equal(classic(id), 0);
  assert.equal(alice.groups.list().find((g) => g.id === id)?.pq, true);
  assert.equal(alice.groups.list().find((g) => g.id === big)?.pq, undefined);
});

test('a contact with an Erevos from before is not put in a post-quantum group, and the admin is told why', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  // Carol's Erevos hears no `pq` in an ask, and answers with a classic key package.
  const signal = alice.transport.signal;
  alice.transport.signal = async (to, s) => signal(to, to === carol.identity && s.kind === 'ask' ? { group: s.group, kind: 'ask' } : s);
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  assert.deepEqual((await alice.groups.members(id)).map((m) => m.about?.id).sort(), [alice.identity, bob.identity].sort());
  assert.deepEqual(groupOf(alice, id).asked, []);
  assert.equal(carol.groups.list().length, 0);
  const notes = notesOf(alice, id).map((n) => noteText(n, named(bob, carol)));
  assert.ok(notes.includes('carol has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.'));
  // Updated, Carol is added again, and joins.
  alice.transport.signal = signal;
  await alice.groups.add(id, [carol.identity], alice.transport);
  await net.settle();
  assert.equal(groupOf(carol, id).pq, true);
  assert.equal((await alice.groups.members(id)).length, 3);
  await carol.groups.send(id, 'ενημερώθηκα', carol.transport);
  await net.settle();
  assert.deepEqual(texts(bob, id), ['ενημερώθηκα']);
});

test('a classic group moves to a post-quantum one once every member can, keeping its id, its members and what they wrote meanwhile', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await classic(async () => {
    const made = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
    await net.settle();
    return made;
  });
  const before = await alice.groups.members(id);
  assert.equal(groupOf(alice, id).pq, undefined);
  assert.ok(!(await isPq(alice, id)));

  // Alice asks for post-quantum key packages; Carol's Erevos is from before and hears nothing of it.
  await alice.groups.renewKeys(alice.transport);
  assert.deepEqual([bob.queue.length, carol.queue.length], [1, 1]);
  carol.queue.length = 0;
  await net.settle();
  assert.deepEqual(Object.keys(groupOf(alice, id).pqKeys ?? {}), [bob.identity]);
  assert.ok(groupOf(bob, id).pqGiven);
  for (const p of [alice, bob, carol]) assert.equal(groupOf(p, id).pq, undefined);
  await carol.groups.send(id, 'ακόμη κλασική', carol.transport);
  await net.settle();
  assert.deepEqual(texts(bob, id), ['ακόμη κλασική']);
  // Not asked again before a week has gone by.
  await alice.groups.renewKeys(alice.transport);
  assert.deepEqual([bob.queue.length, carol.queue.length], [0, 0]);

  // A week on, Carol has updated: asked again, she gives one, Bob his again, and the group moves.
  const due = Date.now() + RENEW_EVERY + PQ_GIVE_AGAIN;
  await alice.groups.renewKeys(alice.transport, due);
  await net.settle([bob, carol]);
  await net.settle([alice]);
  for (const p of [bob, carol]) assert.equal(p.queue.length, 1, 'the move');
  assert.equal(groupOf(alice, id).pq, true);
  assert.equal(groupOf(alice, id).pqKeys, undefined);
  // Bob writes before the move reached him, in the classic group: read all the same.
  await bob.groups.send(id, 'πριν μάθω', bob.transport);
  await net.settle();
  for (const p of [alice, bob, carol]) {
    assert.equal(groupOf(p, id).pq, true);
    assert.ok(await isPq(p, id));
    assert.ok(p.groups.messages(id).some((m) => m.note && m.text === PQ_MOVED));
    assert.deepEqual((await p.groups.members(id)).map((m) => [m.leaf, m.about?.id]), before.map((m) => [m.leaf, m.about?.id]));
  }
  assert.ok(texts(alice, id).includes('πριν μάθω'));
  assert.ok(texts(carol, id).includes('πριν μάθω'));
  await carol.groups.send(id, 'μετακβαντικά', carol.transport);
  await alice.groups.send(id, 'από εδώ και πέρα', alice.transport);
  await net.settle();
  assert.deepEqual(texts(bob, id).slice(-2), ['μετακβαντικά', 'από εδώ και πέρα']);
  // Asked nothing again once moved; the classic group is forgotten once a week has gone by.
  await alice.groups.renewKeys(alice.transport);
  assert.deepEqual([bob.queue.length, carol.queue.length], [0, 0]);
  for (const p of [alice, bob, carol]) await p.groups.renewKeys(p.transport, due + SETTLE_AFTER + 1000);
  await net.settle();
  for (const p of [alice, bob, carol]) assert.equal(groupOf(p, id).movedAt, undefined);
  await bob.groups.send(id, 'μετά από μια εβδομάδα', bob.transport);
  await net.settle();
  assert.ok(texts(carol, id).includes('μετά από μια εβδομάδα'));
});

test('a key package that no longer says where its member reads does not move the group, and the member gives another', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await classic(async () => {
    const made = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
    await net.settle();
    return made;
  });
  await alice.groups.renewKeys(alice.transport);
  carol.queue.length = 0;
  await net.settle();
  // The one Alice keeps of Bob says another queue, as one given before he moved where he reads.
  const about = (await alice.groups.members(id)).find((m) => m.about?.id === bob.identity)!.about!;
  const moved = await coreGroup.setAbout(fromBase64(bob.kept.state!), utf8Encode(JSON.stringify({ ...about, sender: toHex(randomBytes(24)) })));
  const stale = toBase64((await pqGroup.keyPackage(moved)).keyPackage);
  alice.putBack({ ...alice.kept, groups: alice.kept.groups.map((g) => (g.id === id ? { ...g, pqKeys: { [bob.identity]: stale } } : g)) });
  // Carol, updated, gives hers: the group does not move with Bob's, which is dropped. Bob, who gave
  // his today, gives none again.
  const due = Date.now() + RENEW_EVERY + 1000;
  await alice.groups.renewKeys(alice.transport, due);
  await net.settle();
  assert.equal(groupOf(alice, id).pq, undefined);
  assert.deepEqual(Object.keys(groupOf(alice, id).pqKeys ?? {}), [carol.identity]);
  // Asked again a week on, a day after he gave, Bob gives one that fits, and it moves.
  bob.putBack({ ...bob.kept, groups: bob.kept.groups.map((g) => (g.id === id ? { ...g, pqGiven: Date.now() - PQ_GIVE_AGAIN } : g)) });
  await alice.groups.renewKeys(alice.transport, due + RENEW_EVERY + 1000);
  await net.settle();
  for (const p of [alice, bob, carol]) assert.equal(groupOf(p, id).pq, true);
  await bob.groups.send(id, 'από εκεί που διαβάζω', bob.transport);
  await net.settle();
  assert.ok(texts(carol, id).includes('από εκεί που διαβάζω'));
});

test('a welcome to the post-quantum group that comes before a commit it needs waits for it; a newcomer is asked too', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const dave = net.phone('dave');
  const id = await classic(async () => {
    const made = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
    await net.settle();
    return made;
  });
  // Bob gives his; Carol's ask is lost.
  await alice.groups.renewKeys(alice.transport);
  carol.queue.length = 0;
  await net.settle();
  // Dave is added: asked as a newcomer, he gives his, Carol hers, and the group moves, while Bob
  // has not looked at the relay.
  await alice.groups.add(id, [dave.identity], alice.transport);
  await net.settle([alice, carol, dave]);
  assert.equal(groupOf(alice, id).pq, true);
  assert.equal(groupOf(dave, id).pq, true);
  // Bob gets the welcome first: it does not fit before Dave's commit, and waits for it.
  const queue = bob.queue.splice(0);
  bob.queue.push(queue[queue.length - 1], ...queue.slice(0, -1));
  await bob.groups.receive(bob.queue.shift()!, bob.transport);
  assert.equal(groupOf(bob, id).pq, undefined);
  assert.ok(groupOf(bob, id).movedWelcome);
  // A look at once asks the admin for nothing: the commit mostly comes first.
  const asked = alice.queue.length;
  await bob.groups.renewKeys(bob.transport);
  assert.equal(alice.queue.length, asked);
  await net.settle();
  assert.equal(groupOf(bob, id).pq, true);
  assert.equal(groupOf(bob, id).movedWelcome, undefined);
  await dave.groups.send(id, 'καλώς ήρθα', dave.transport);
  await net.settle();
  assert.ok(texts(bob, id).includes('καλώς ήρθα'));
});

test('a member that asked to be put in, then took the welcome to the post-quantum group, is put in anew and stays', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const dave = net.phone('dave');
  const id = await classic(async () => {
    const made = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
    await net.settle();
    return made;
  });
  await alice.groups.renewKeys(alice.transport);
  carol.queue.length = 0;
  await net.settle();
  await alice.groups.add(id, [dave.identity], alice.transport);
  await net.settle([alice, carol, dave]);
  assert.equal(groupOf(alice, id).pq, true);
  // Bob gets the welcome before Dave's commit, and a day on asks to be put in; then the commit comes.
  const queue = bob.queue.splice(0);
  bob.queue.push(queue[queue.length - 1], ...queue.slice(0, -1));
  await bob.groups.receive(bob.queue.shift()!, bob.transport);
  assert.ok(groupOf(bob, id).movedWelcome);
  const before = alice.queue.length;
  await bob.groups.renewKeys(bob.transport, Date.now() + 25 * 60 * 60 * 1000);
  assert.equal(alice.queue.length, before + 1, 'his ask');
  await net.settle();
  // The admin put him in anew with what he asked: he is in, as the others see him.
  assert.equal(groupOf(bob, id).status, 'in');
  assert.equal(groupOf(bob, id).pq, true);
  assert.equal(groupOf(bob, id).movedWelcome, undefined);
  assert.equal((await alice.groups.members(id)).length, 4);
  await dave.groups.send(id, 'όλοι εδώ', dave.transport);
  await net.settle();
  assert.ok(texts(bob, id).includes('όλοι εδώ'));
  await bob.groups.send(id, 'κι εγώ', bob.transport);
  await net.settle();
  for (const p of [alice, carol, dave]) assert.ok(texts(p, id).includes('κι εγώ'), p.name);
});

test('a member whose welcome to the post-quantum group never came is put in it when it next asks for new keys', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await classic(async () => {
    const made = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
    await net.settle();
    return made;
  });
  await alice.groups.renewKeys(alice.transport);
  await net.settle([bob, carol]);
  await net.settle([alice]);
  assert.equal(groupOf(alice, id).pq, true);
  // Bob's welcome is lost: what the group says now waits on his phone, unread.
  bob.queue.length = 0;
  await net.settle();
  await alice.groups.send(id, 'χωρίς τον Bob;', alice.transport);
  await net.settle();
  assert.equal(groupOf(bob, id).pq, undefined);
  assert.deepEqual(texts(bob, id), []);
  // His keys due, he asks from the classic group with a post-quantum key package too, and is put in.
  await bob.groups.renewKeys(bob.transport, Date.now() + RENEW_EVERY + 1000);
  await net.settle();
  assert.equal(groupOf(bob, id).pq, true);
  assert.ok(await isPq(bob, id));
  // What was written before he was put in is not his to read, as for any member put in anew.
  assert.deepEqual(texts(bob, id), []);
  await bob.groups.send(id, 'εδώ είμαι', bob.transport);
  await net.settle();
  assert.ok(texts(carol, id).includes('εδώ είμαι'));
  assert.ok(texts(alice, id).includes('εδώ είμαι'));
});

test('a contact added after the group moved joins it, and a member left behind still gets in after that', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await classic(async () => {
    const made = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
    await net.settle();
    return made;
  });
  await alice.groups.renewKeys(alice.transport);
  await net.settle([bob, carol]);
  await net.settle([alice]);
  assert.equal(groupOf(alice, id).pq, true);
  // Bob's welcome is lost.
  bob.queue.length = 0;
  await net.settle();
  // Dave, asked after the move, joins the post-quantum group by the group's id.
  const dave = net.phone('dave');
  await alice.groups.add(id, [dave.identity], alice.transport);
  await net.settle();
  assert.equal(groupOf(dave, id).status, 'in');
  assert.equal(groupOf(dave, id).pq, true);
  assert.ok(await isPq(dave, id));
  await carol.groups.send(id, 'καλώς ήρθες', carol.transport);
  await net.settle();
  assert.ok(texts(dave, id).includes('καλώς ήρθες'));
  await dave.groups.send(id, 'ευχαριστώ', dave.transport);
  await net.settle();
  assert.ok(texts(alice, id).includes('ευχαριστώ'));
  assert.ok(texts(carol, id).includes('ευχαριστώ'));
  // Bob, whose classic group never saw Dave, is put in all the same once his keys are due.
  assert.equal(groupOf(bob, id).pq, undefined);
  await bob.groups.renewKeys(bob.transport, Date.now() + RENEW_EVERY + 1000);
  await net.settle();
  assert.equal(groupOf(bob, id).pq, true);
  assert.equal(groupOf(bob, id).movedWelcome, undefined);
  await bob.groups.send(id, 'κι εγώ εδώ', bob.transport);
  await net.settle();
  for (const p of [alice, carol, dave]) assert.ok(texts(p, id).includes('κι εγώ εδώ'), p.name);
});

test('only the admin asks to move a group, and a public group stays classic', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const id = await classic(async () => {
    const made = await alice.groups.create('g', [bob.identity], alice.transport);
    await net.settle();
    return made;
  });
  // Bob, no admin, asks nothing.
  await bob.groups.renewKeys(bob.transport);
  assert.equal(alice.queue.length, 0);
  // Bob gives a key package to Alice only, and none to someone who is not the admin.
  await alice.groups.renewKeys(alice.transport);
  await net.settle([bob]);
  assert.equal(alice.queue.length, 1);
  await net.settle();
  assert.equal(groupOf(bob, id).pq, true);
});

// Alice's group of `n`, all put in, each heard say it is post-quantum.
async function crowd(net: ReturnType<typeof network>, n: number) {
  const alice = net.phone('alice');
  const others = Array.from({ length: n - 1 }, (_, i) => net.phone(`m${i}`));
  const id = await alice.groups.create('g', others.map((p) => p.identity), alice.transport);
  await net.settle();
  return { alice, others, id };
}

// What the phones of `net` say to each other in their chats, as `how` lets it through.
function through(phone: Phone, how: (to: string, signal: GroupSignal, send: (signal: GroupSignal) => Promise<void>) => Promise<void>) {
  const signal = phone.transport.signal;
  phone.transport.signal = (to, s) => how(to, s, (one) => signal(to, one));
  return () => void (phone.transport.signal = signal);
}

test('a post-quantum group of the most members: welcomes in pieces, twice, out of order, over a restart, and one lost', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, others, id } = await crowd(net, MOST_PQ_MEMBERS - 2);
  assert.equal((await alice.groups.members(id)).length, MOST_PQ_MEMBERS - 2);
  for (const p of others) assert.equal(groupOf(p, id).pq, true, p.name);
  const late = net.phone('late');
  const held: GroupSignal[] = [];
  const open = through(alice, async (_, s, send) => void (s.kind === 'piece' ? held.push(s) : await send(s)));
  await alice.groups.add(id, [late.identity], alice.transport);
  await net.settle();
  open();
  assert.ok(held.length > 1 && held.length <= MOST_PIECES, `${held.length}`);
  const come = (s: GroupSignal, from = alice) => late.groups.signal(from.identity, s, false, late.transport);
  // From someone else, or damaged: nothing comes of it.
  const [first, ...rest] = [...held].reverse() as Extract<GroupSignal, { kind: 'piece' }>[];
  for (const s of held) await come(s, others[0]);
  assert.equal(late.groups.list().length, 0);
  assert.equal(late.kept.pieces, undefined);
  await come({ ...first, data: first.data.map((b) => b ^ 1) });
  for (const s of rest) await come(s);
  assert.equal(late.groups.list().length, 0, 'not what its name says');
  assert.equal(late.kept.pieces, undefined);
  // In the wrong order, the first twice, Erevos closed in between, and the last lost: not in yet.
  await come(first);
  await come(first);
  late.putBack(checkedGroupData(JSON.parse(JSON.stringify(late.kept)) as unknown));
  for (const s of rest.slice(0, -1)) await come(s);
  assert.equal(late.groups.list().length, 0);
  // It comes: in, and what was written meanwhile opens.
  await alice.groups.send(id, 'καλώς ήρθες', alice.transport);
  await net.settle();
  await come(rest.at(-1)!);
  await net.settle();
  assert.equal(groupOf(late, id).pq, true);
  assert.deepEqual(texts(late, id), ['καλώς ήρθες']);
  assert.equal(late.kept.pieces, undefined);
  // All of it once more, late: nothing.
  for (const s of held) await come(s);
  assert.equal(late.groups.list().length, 1);
  assert.equal(late.kept.pieces, undefined);

  // The last place, with the connection cut after one piece: Alice sends it again, over a restart.
  const last = net.phone('last');
  let left = 1;
  const again = through(alice, async (_, s, send) => {
    if (s.kind === 'piece' && left-- <= 0) throw new Error('cut');
    await send(s);
  });
  await alice.groups.add(id, [last.identity], alice.transport);
  await net.settle();
  assert.equal((await alice.groups.members(id)).length, MOST_PQ_MEMBERS);
  assert.equal(last.groups.list().length, 0);
  assert.deepEqual(alice.kept.welcomes?.map((w) => [w.to, w.group]), [[last.identity, id]]);
  await alice.groups.flush(alice.transport);
  assert.equal(alice.kept.welcomes?.length, 1, 'still cut');
  again();
  alice.putBack(checkedGroupData(JSON.parse(JSON.stringify(alice.kept)) as unknown));
  await alice.groups.flush(alice.transport);
  await net.settle();
  assert.equal(alice.kept.welcomes, undefined);
  assert.equal(groupOf(last, id).pq, true);
  await last.groups.send(id, 'κι εγώ', last.transport);
  await others[3].groups.renewKeys(others[3].transport, Date.now() + RENEW_EVERY + 1000);
  await net.settle();
  assert.equal(groupOf(others[3], id).renewing, undefined);
  await others[3].groups.send(id, 'με νέα κλειδιά', others[3].transport);
  await net.settle();
  for (const p of [alice, ...others.filter((o) => o !== others[3]), late]) assert.deepEqual(texts(p, id).slice(-2), ['κι εγώ', 'με νέα κλειδιά'], p.name);
  await assert.rejects(alice.groups.add(id, [toHex(randomBytes(32))], alice.transport), /30 members at most/);
});

const GREW_NOTE = /^The group is not post-quantum any more/;
const grewNotes = (p: Phone, id: string) => p.groups.messages(id).filter((m) => m.note && GREW_NOTE.test(m.text)).length;

test('pieces from one contact push out no welcome another gathers', { skip: !existsSync(built) }, async () => {
  const net = network();
  const [alice, mallory, late] = [net.phone('alice'), net.phone('mallory'), net.phone('late')];
  // Each asked Late to a group of theirs, and Late answered both; the welcomes are still to come.
  for (const p of [alice, mallory]) through(p, async (_, s, send) => void (s.kind === 'welcome' || (await send(s))));
  const theirs = await mallory.groups.create('m', [late.identity], mallory.transport);
  const id = await alice.groups.create('g', [late.identity], alice.transport);
  await net.settle([late]);
  const piece = (group: string, from: Phone, whole: Uint8Array, n: number) => late.groups.signal(from.identity, { group, kind: 'piece', ...piecesOf(whole, 20)[n], name: 'x' }, false, late.transport);
  await piece(id, alice, randomBytes(40), 0);
  const waits = late.kept.pieces![0].id;
  for (let i = 0; i < 2 * MAX_GATHERING; i++) await piece(theirs, mallory, randomBytes(40), 0);
  assert.ok(late.kept.pieces!.some((p) => p.id === waits && p.from === alice.identity));
  assert.equal(late.kept.pieces!.filter((p) => p.from === mallory.identity).length, MAX_GATHERING_EACH);
});

test('in a group of more than 15, a member whose Erevos takes no pieces keeps its keys, and reads on', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, others, id } = await crowd(net, 17);
  const bob = others[0];
  const leaf = async () => (await alice.groups.members(id)).find((m) => m.about?.id === bob.identity)!.leaf;
  const was = await leaf();
  // His ask for new keys, as an Erevos from before says it.
  const about = utf8Encode(JSON.stringify((await bob.groups.members(id)).find((m) => m.me)!.about));
  const made = await groupKeys.renewal(fromBase64(bob.kept.state), fromHex(id), about);
  const ask = async (said: object) => {
    const sealed = await coreGroup.seal(made.state, fromHex(id), utf8Encode(JSON.stringify({ t: 'renew', kp: toBase64(made.keyPackage), ...said })));
    const seal = (await bob.groups.members(id)).find((m) => m.about?.id === alice.identity)!.about!.seal;
    alice.queue.push(Uint8Array.from([1, 3, ...(await real!.relaySeal!(fromBase64Url(seal), new Uint8Array(24), sealed.message))]));
    await net.settle([alice]);
  };
  const before = others.map((p) => p.queue.length);
  await ask({});
  assert.deepEqual(others.map((p) => p.queue.length), before, 'no commit');
  assert.equal(await leaf(), was);
  await alice.groups.send(id, 'ακόμη μαζί', alice.transport);
  await net.settle();
  assert.ok(texts(bob, id).includes('ακόμη μαζί'));
});

test('a full post-quantum group grows only once its admin says so and every member answered, over a restart, and stays classic', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, others, id } = await crowd(net, MOST_PQ_MEMBERS);
  const [silent, ...rest] = others;
  const more = net.phone('more');
  const later = net.phone('later');
  await assert.rejects(alice.groups.add(id, [more.identity], alice.transport), /30 members at most/);
  await assert.rejects(rest[0].groups.grow(id, true, rest[0].transport), /Only the phone that holds the group/);
  // One member's phone is off: the group stays as it is, and says who answered.
  await alice.groups.grow(id, true, alice.transport, [more.identity]);
  await net.settle([alice, ...rest]);
  const growing = () => alice.groups.list().find((g) => g.id === id)!.growing;
  assert.deepEqual([...growing()!].sort(), rest.map((p) => p.identity).sort());
  assert.equal(await isPq(alice, id), true);
  assert.equal(more.groups.list().length, 0);
  // Its admin thinks again: nothing is left of it, and a late answer moves nothing.
  await alice.groups.grow(id, false, alice.transport);
  await net.settle();
  assert.equal(growing(), undefined);
  assert.equal(await isPq(alice, id), true);
  for (const k of ['growing', 'pqKeys', 'after'] as const) assert.equal(groupOf(alice, id)[k], undefined, k);

  // Again, a day on: Erevos closes on both sides meanwhile, and one more is asked while it waits.
  for (const p of others) p.putBack({ ...p.kept, groups: p.kept.groups.map((g) => ({ ...g, pqGiven: Date.now() - PQ_GIVE_AGAIN })) });
  await alice.groups.grow(id, true, alice.transport, [more.identity]);
  await alice.groups.add(id, [later.identity], alice.transport);
  await net.settle([alice, ...rest]);
  alice.putBack(checkedGroupData(JSON.parse(JSON.stringify(alice.kept)) as unknown));
  await silent.groups.send(id, 'πριν μεγαλώσει', silent.transport);
  // The last answer comes, and what a member wrote just before it moved is read all the same.
  await net.settle([silent]);
  await rest[1].groups.send(id, 'την ίδια ώρα', rest[1].transport);
  await net.settle();
  for (const p of [alice, ...others]) {
    assert.equal(await isPq(p, id), false, p.name);
    assert.equal(groupOf(p, id).pq, undefined, p.name);
    assert.equal(groupOf(p, id).grown, true, p.name);
    assert.equal(grewNotes(p, id), 1, p.name);
    if (p !== rest[1]) assert.ok(texts(p, id).includes('την ίδια ώρα'), p.name);
  }
  assert.ok(texts(alice, id).includes('πριν μεγαλώσει'));
  for (const p of [more, later]) {
    assert.equal(groupOf(p, id).status, 'in', p.name);
    assert.equal(groupOf(p, id).grown, true, p.name);
    assert.equal(grewNotes(p, id), 1, p.name);
  }
  assert.equal((await alice.groups.members(id)).length, MOST_PQ_MEMBERS + 2);
  await more.groups.send(id, 'από τον 31ο', more.transport);
  await net.settle();
  for (const p of [alice, silent, later]) assert.ok(texts(p, id).includes('από τον 31ο'), p.name);

  // Back to 30, a week on: it is not moved back, nor asked to be.
  await alice.groups.remove(id, (await alice.groups.members(id)).find((m) => m.about?.id === more.identity)!.leaf, alice.transport);
  await alice.groups.remove(id, (await alice.groups.members(id)).find((m) => m.about?.id === later.identity)!.leaf, alice.transport);
  await net.settle();
  await alice.groups.renewKeys(alice.transport, Date.now() + RENEW_EVERY + 1000);
  await net.settle();
  assert.equal(await isPq(alice, id), false);
  assert.equal(grewNotes(alice, id), 1);
  await rest[2].groups.send(id, 'ακόμη εδώ', rest[2].transport);
  await net.settle();
  assert.ok(texts(silent, id).includes('ακόμη εδώ'));
});

test('a member who does not answer can be taken out for the group to grow; one whose welcome is lost comes back, and twice is once', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, others, id } = await crowd(net, 4);
  const [bob, carol, dave] = others;
  await alice.groups.grow(id, true, alice.transport);
  await net.settle([alice, bob, carol]);
  assert.equal(await isPq(alice, id), true, 'waits for Dave');
  await alice.groups.remove(id, (await alice.groups.members(id)).find((m) => m.about?.id === dave.identity)!.leaf, alice.transport);
  assert.equal(await isPq(alice, id), false);
  // Bob hears the commit that takes Dave out, but never the welcome; Carol gets hers twice.
  const [commit] = bob.queue.splice(0);
  bob.queue.push(commit);
  carol.queue.push(...carol.queue);
  await net.settle();
  assert.equal(groupOf(carol, id).grown, true);
  assert.equal(grewNotes(carol, id), 1);
  assert.equal(groupOf(bob, id).pq, true);
  await carol.groups.send(id, 'μεγαλώσαμε', carol.transport);
  await net.settle();
  assert.ok(texts(alice, id).includes('μεγαλώσαμε'));
  assert.deepEqual(texts(bob, id), []);
  // Bob's keys come due: he says a classic key package too, and is put in the group as it is now.
  await bob.groups.renewKeys(bob.transport, Date.now() + RENEW_EVERY + 1000);
  await net.settle();
  assert.equal(groupOf(bob, id).grown, true);
  assert.equal(await isPq(bob, id), false);
  await bob.groups.send(id, 'γύρισα', bob.transport);
  await net.settle();
  for (const p of [alice, carol]) assert.ok(texts(p, id).includes('γύρισα'), p.name);
});

test('only its admin lets a group grow: asked by anyone else, a member gives nothing', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, others, id } = await crowd(net, 3);
  const [bob, carol] = others;
  // Bob, no admin, asks as an admin would.
  const forged = await coreGroup.seal(fromBase64(bob.kept.state), fromHex(id), utf8Encode(JSON.stringify({ t: 'grow?' })));
  const seal = (await bob.groups.members(id)).find((m) => m.about?.id === carol.identity)!.about!.seal;
  carol.queue.push(Uint8Array.from([1, 3, ...(await real!.relaySeal!(fromBase64Url(seal), new Uint8Array(24), forged.message))]));
  await net.settle([carol]);
  assert.equal(groupOf(carol, id).pqGiven, undefined);
  // An answer no one asked for moves nothing.
  await alice.groups.grow(id, true, alice.transport);
  await net.settle([bob, carol]);
  await alice.groups.grow(id, false, alice.transport);
  await net.settle();
  assert.equal(await isPq(alice, id), true);
  assert.equal(groupOf(alice, id).pqKeys, undefined);
});

test('one taken out before its welcome left is sent none after', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, id } = await crowd(net, 2);
  const carol = net.phone('carol');
  const open = through(alice, async (_, s, send) => {
    if (s.kind === 'welcome') throw new Error('cut');
    await send(s);
  });
  await alice.groups.add(id, [carol.identity], alice.transport);
  await net.settle();
  open();
  const leaf = (await alice.groups.members(id)).find((m) => m.about?.id === carol.identity)!.leaf;
  await alice.groups.remove(id, leaf, alice.transport);
  await alice.groups.flush(alice.transport);
  await net.settle();
  assert.equal(carol.groups.list().length, 0);
});

test('a contact whose Erevos takes no pieces is not put in as the 16th member, and the admin is told', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, id } = await crowd(net, 15);
  const old = net.phone('old');
  const open = through(old, (_, s, send) => {
    if (s.kind === 'keys') delete s.big;
    return send(s);
  });
  await alice.groups.add(id, [old.identity], alice.transport);
  await net.settle();
  assert.equal((await alice.groups.members(id)).length, 15);
  assert.deepEqual(groupOf(alice, id).asked, []);
  assert.ok(notesOf(alice, id).map((n) => noteText(n, named(old))).includes('old has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.'));
  // Updated: it gives another, though it gave one for this group before.
  open();
  old.putBack({ ...old.kept, given: old.kept.given.map((g) => g.replace(/:big$/, ':pq')) });
  await alice.groups.add(id, [old.identity], alice.transport);
  await net.settle();
  assert.equal(groupOf(old, id).pq, true);
  assert.deepEqual(old.kept.given, []);
});

test('a classic group of more than 15 moves only once every member takes pieces, and each piece may come late', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, others, id } = await classic(() => crowd(net, 24));
  // One member's Erevos, as Alice hears it, says nothing of pieces.
  const hears = alice.groups as unknown as { tookPq(id: string, from: string, kp: string, big: boolean, transport: GroupTransport): Promise<void> };
  const took = hears.tookPq;
  hears.tookPq = (id, from, kp, big, transport) => took.call(alice.groups, id, from, kp, big && from !== others[0].identity, transport);
  await alice.groups.renewKeys(alice.transport);
  await net.settle();
  assert.equal(Object.keys(groupOf(alice, id).pqKeys ?? {}).length, 23);
  for (const p of [alice, ...others]) assert.equal(groupOf(p, id).pq, undefined);
  // A week on, updated: asked again, it says so.
  hears.tookPq = took;
  for (const p of others) p.putBack({ ...p.kept, groups: p.kept.groups.map((g) => ({ ...g, pqGiven: 0 })) });
  await alice.groups.renewKeys(alice.transport, Date.now() + RENEW_EVERY + 1000);
  await net.settle(others);
  await net.settle([alice]);
  assert.equal(groupOf(alice, id).pq, true);
  // Bob's come in the wrong order, with what was written after the move before the last of them.
  const bob = others[0];
  assert.ok(bob.queue.length > 1, `${bob.queue.length}`);
  await alice.groups.send(id, 'μετά', alice.transport);
  const [one, ...more] = bob.queue.splice(0);
  for (const packet of more) await bob.groups.receive(packet, bob.transport);
  assert.equal(groupOf(bob, id).pq, undefined);
  bob.putBack(checkedGroupData(JSON.parse(JSON.stringify(bob.kept)) as unknown));
  await bob.groups.receive(one, bob.transport);
  await net.settle();
  for (const p of others) {
    assert.equal(groupOf(p, id).pq, true, p.name);
    assert.deepEqual(texts(p, id), ['μετά'], p.name);
    assert.equal(p.kept.pieces, undefined);
  }
});

test('welcomes gathered from pieces, and those that wait to go, are read back checked', () => {
  const data = randomBytes(100);
  const pieces = piecesOf(data, 40);
  assert.deepEqual(pieces.map((p) => [p.n, p.of, p.data.length]), [[0, 3, 40], [1, 3, 40], [2, 3, 20]]);
  assert.deepEqual(whole(pieces[0].id, pieces.map((p) => p.data)), data);
  assert.equal(whole(pieces[0].id, [pieces[1], pieces[0], pieces[2]].map((p) => p.data)), null);
  const signal = { group: 'ab'.repeat(16), kind: 'piece' as const, ...pieces[0], name: 'g' };
  assert.deepEqual(decodeGroup(JSON.parse(JSON.stringify(encodeGroup(signal)))), signal);
  for (const bad of [{ n: 3 }, { n: -1 }, { n: 0.5 }, { of: 1 }, { of: MOST_PIECES + 1 }, { id: 'x' }, { of: '3' }]) assert.equal(decodeGroup({ ...encodeGroup(signal), ...bad }), null, JSON.stringify(bad));
  const one = { id: pieces[0].id, from: 'a'.repeat(64), of: 3, at: 5, got: { 0: 'AAAA' } };
  const read = (pieces: unknown) => checkedGroupData({ pieces }).pieces;
  assert.deepEqual(read([one, { ...one, from: 'x' }, { ...one, of: 99 }, { ...one, got: null }, null]), [one]);
  assert.deepEqual(read([{ ...one, got: { 0: 'AAAA', 3: 'AAAA', x: 'AAAA', 1: 'not base64!' } }]), [one]);
  assert.equal(read(Array.from({ length: MAX_GATHERING + 3 }, () => one))!.length, MAX_GATHERING);
  const wait = { to: 'a'.repeat(64), group: 'ab'.repeat(16), data: 'AAAA' };
  assert.deepEqual(checkedGroupData({ welcomes: [wait, { ...wait, to: 'x' }, { ...wait, data: '' }, { ...wait, data: 'A'.repeat(MAX_MOVED_WELCOME + 4) }] }).welcomes, [wait]);
  assert.ok(!('pieces' in checkedGroupData({})) && !('welcomes' in checkedGroupData({})));
});

test('what a group keeps of a move to a post-quantum one is read back checked', () => {
  const hex = (c: string) => c.repeat(64);
  const kp = 'A'.repeat(3544);
  const kept = checkedGroup({
    id: 'ab'.repeat(16),
    pq: true,
    pqAsked: 5,
    pqGiven: 6,
    movedAt: 7,
    movedWelcome: 'AAAA',
    pqKeys: { [hex('1')]: kp, 'not hex': kp, [hex('2')]: '', [hex('3')]: 'A'.repeat(MAX_PQ_KEY + 1), [hex('4')]: 'not base64!' },
  })!;
  assert.deepEqual([kept.pq, kept.pqAsked, kept.pqGiven, kept.movedAt, kept.movedWelcome], [true, 5, 6, 7, 'AAAA']);
  assert.deepEqual(Object.keys(kept.pqKeys ?? {}), [hex('1')]);
  const none = checkedGroup({ id: 'ab'.repeat(16), pq: 'yes', pqAsked: -1, movedAt: 'then', pqKeys: [kp], movedWelcome: 'A'.repeat(MAX_MOVED_WELCOME + 1) })!;
  assert.ok(!('pq' in none) && !('pqAsked' in none) && !('movedAt' in none) && !('pqKeys' in none) && !('movedWelcome' in none));
  const many = Object.fromEntries(Array.from({ length: MOST_PQ_MEMBERS + 5 }, (_, i) => [i.toString(16).padStart(64, '0'), kp]));
  assert.equal(Object.keys(checkedGroup({ id: 'ab'.repeat(16), pqKeys: many })!.pqKeys!).length, MOST_PQ_MEMBERS - 1);
});

// A group Alice made with Bob and Carol, each from an account: what members ask each other for
// their contact links in.
async function trio(net: ReturnType<typeof network>, carolIs: { old?: boolean } = {}) {
  const alice = net.phone('alice', await account());
  const bob = net.phone('bob', await account());
  const carol = net.phone('carol', await account(), carolIs);
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  return { alice, bob, carol, id };
}

const info = (p: Phone, id: string) => p.groups.list().find((g) => g.id === id)!;
const notesOf = (p: Phone, id: string) => p.groups.messages(id).filter((m) => m.note).map((m) => m.text);
const leavesOf = async (p: Phone, id: string, of: Phone) => (await p.groups.members(id)).filter((m) => m.about?.id === of.identity);
// What Bob or Carol is called on the others' phones, for the notes.
const named = (...phones: Phone[]) => (identity: string) => phones.find((p) => p.identity === identity)?.name ?? 'someone';
// What a changed Erevos could send whenever it likes: its keys to `to`, an ask, or with `back` an answer.
const sendContact = async (from: Phone, id: string, to: Phone, back: boolean) => {
  const send = (from.groups as unknown as { sendContact(id: string, leaves: GroupMember[], to: string, back: boolean, transport: GroupTransport, me: string): Promise<void> }).sendContact;
  await send.call(from.groups, id, await leavesOf(from, id, to), to.identity, back, from.transport, from.says);
};

test('a member asked for its contact link is the only one who hears of it', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, bob, carol, id } = await trio(net);
  const alicesBefore = alice.groups.messages(id).length;
  const heard = carol.heard;

  await bob.groups.askContact(id, carol.identity, bob.transport);
  assert.deepEqual([alice.queue.length, bob.queue.length, carol.queue.length], [0, 0, 1], 'one packet, to Carol only');
  await net.settle();

  const carols = info(carol, id);
  assert.deepEqual(carols.asks.map((a) => a.id), [bob.identity]);
  assert.equal(carols.unread, 1);
  assert.equal(carol.heard, heard + 1);
  assert.equal(notesOf(carol, id).at(-1), `${bob.identity}|asks link`);
  assert.equal(noteText(notesOf(carol, id).at(-1)!, named(bob)), 'bob asked for your contact link.');
  assert.deepEqual(info(bob, id).wants.map((w) => w.id), [carol.identity]);
  assert.equal(noteText(notesOf(bob, id).at(-1)!, named(carol)), 'You asked carol for their contact link.');
  assert.equal(alice.groups.messages(id).length, alicesBefore, 'Alice keeps nothing of it');
  assert.equal(info(alice, id).asks.length + info(alice, id).wants.length, 0);
  // Read, the group has nothing unread, but the ask still waits.
  await carol.groups.markRead(id);
  assert.equal(info(carol, id).unread, 0);
  assert.equal(info(carol, id).asks.length, 1);

  // The others skipped a generation of Bob's, and still read what he writes next.
  await bob.groups.send(id, 'after', bob.transport);
  await net.settle();
  assert.deepEqual(texts(alice, id), ['after']);
  assert.deepEqual(texts(carol, id), ['after']);
});

test('Send adds both, each reached where the group says', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  bob.marks.length = 0;
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  // The ask shows as unread on Carol's phone, so its notice counts it; the answer counts none.
  assert.deepEqual(bob.marks, ['message']);

  carol.marks.length = 0;
  await carol.groups.answerContact(id, bob.identity, carol.transport);
  await net.settle();
  assert.deepEqual(carol.marks, ['quiet']);
  assert.equal(bob.added.length, 1);
  assert.equal(carol.added.length, 1);
  const [toCarol] = bob.added;
  assert.deepEqual([toCarol.about.id, toCarol.about.sender, toCarol.about.relay, toCarol.key], [carol.identity, carol.sender, 'wss://relay.example.org', carol.bundle]);
  const [toBob] = carol.added;
  assert.deepEqual([toBob.about.id, toBob.about.sender, toBob.about.relay, toBob.key], [bob.identity, bob.sender, 'wss://relay.example.org', bob.bundle]);
  for (const p of [bob, carol]) assert.deepEqual([info(p, id).wants, info(p, id).asks], [[], []]);
  assert.equal(noteText(notesOf(carol, id).at(-1)!, named(bob)), 'You sent bob your contact link. You are each other’s contacts now.');
  assert.equal(noteText(notesOf(bob, id).at(-1)!, named(carol)), 'carol sent their contact link. You are each other’s contacts now.');
});

test('a contact deleted before the next look at the relay takes its asks for a contact link with it, both ways', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  assert.equal(info(carol, id).asks.length, 1);
  assert.equal(info(bob, id).wants.length, 1);
  // Carol deleted Bob, and Bob's phone Carol, as a contact, before either looked at the relay again.
  await carol.groups.contactRemoved(bob.identity);
  await bob.groups.contactRemoved(carol.identity);
  assert.deepEqual([info(carol, id).asks, info(bob, id).wants], [[], []]);
  // An ask from another member stays.
  await carol.groups.contactRemoved('00'.repeat(32));
  assert.equal(carol.groups.all().length, 1);
});

test('#298: a colour chosen for a member is only this phone\'s, chosen twice is one, and Automatic leaves nothing', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, bob, carol, id } = await trio(net);
  const queued = [alice.queue.length, carol.queue.length];
  await bob.groups.setMemberColour(id, carol.identity, '#e11d48');
  await bob.groups.setMemberColour(id, carol.identity, '#0EA5E9');
  await bob.groups.setMemberColour(id, alice.identity, 'not a colour');
  assert.deepEqual(info(bob, id).colours, { [carol.identity]: '#0EA5E9' });
  // The others hear nothing, and see nothing of it.
  await net.settle();
  assert.deepEqual([alice.queue.length, carol.queue.length], queued);
  assert.equal(info(carol, id).colours, undefined);
  // It stays as messages come and go.
  await carol.groups.send(id, 'hello', carol.transport);
  await net.settle();
  assert.deepEqual(info(bob, id).colours, { [carol.identity]: '#0EA5E9' });
  await bob.groups.setMemberColour(id, carol.identity, '');
  assert.equal(info(bob, id).colours, undefined);
  await assert.rejects(bob.groups.setMemberColour('00'.repeat(16), carol.identity, '#E11D48'), /not here/);
});

test('#213: a member whose chat moved into hidden chats is suggested as a contact in none of the groups, as one turned down by hand', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  assert.equal(info(bob, id).wants.length, 1);
  // Bob moved his chat with Carol into hidden chats: his groups here ask her for nothing more.
  await bob.groups.quietEverywhere(carol.identity);
  assert.deepEqual(info(bob, id).quiet, [carol.identity]);
  assert.deepEqual(info(bob, id).wants, [], 'his ask for her link is let go of');
  await bob.groups.quietEverywhere(carol.identity);
  assert.deepEqual(info(bob, id).quiet, [carol.identity], 'once');
  // Someone in no group of his: nothing changes.
  await bob.groups.quietEverywhere('00'.repeat(32));
  assert.deepEqual(info(bob, id).quiet, [carol.identity]);
  // Not needed by hand looks the same, and is only this phone's: the others hear nothing.
  const queued = [alice.queue.length, carol.queue.length];
  await alice.groups.quietMember(id, bob.identity);
  assert.deepEqual(info(alice, id).quiet, [bob.identity]);
  assert.deepEqual(info(carol, id).quiet, []);
  assert.deepEqual([alice.queue.length, carol.queue.length], queued);
  // Suggest again: the way back, the same for both.
  await alice.groups.quietMember(id, bob.identity, false);
  await bob.groups.quietMember(id, carol.identity, false);
  assert.deepEqual([info(alice, id).quiet, info(bob, id).quiet], [[], []]);
  assert.deepEqual([alice.queue.length, carol.queue.length], queued);
  // Kept as it was saved, and nothing else.
  const kept = checkedGroup({ id: id, quiet: [carol.identity, 'not a key', carol.identity.toUpperCase()] });
  assert.deepEqual(kept?.quiet, [carol.identity]);
  assert.equal('quiet' in checkedGroup({ id })!, false);
});

test('a member blocked here asks for nothing, and nothing adds them, though they were asked from here', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  // Carol blocked Bob: his ask is dropped, and shows nowhere.
  carol.blocked.add(bob.identity);
  const heard = carol.heard;
  const notes = notesOf(carol, id).length;
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  assert.deepEqual([info(carol, id).asks, carol.heard, notesOf(carol, id).length], [[], heard, notes]);
  // Bob, who asked her, blocks her since: her ask, which would have added her at once, adds no one.
  carol.blocked.delete(bob.identity);
  bob.blocked.add(carol.identity);
  await carol.groups.askContact(id, bob.identity, carol.transport);
  await net.settle();
  assert.deepEqual([bob.added.length, carol.added.length, info(bob, id).asks], [0, 0, []]);
});

test('an admin whose new keys say where it reads now is followed; one whose new keys would say it is someone else is refused', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  type Me = { id: string; sender: string; relay: string; relayKey: string };
  const admin = alice.groups as unknown as { me: () => Promise<Me> };
  const was = admin.me;
  const adminOn = async (p: Phone) => (await p.groups.members(id)).find((m) => m.leaf === 0)!.about;
  // Alice's phone says where she reads now, as herself: her members write there.
  const moved = toHex(randomBytes(24));
  admin.me = async () => ({ ...(await was()), sender: moved });
  const due = Date.now() + RENEW_EVERY + 1000;
  await alice.groups.renewKeys(alice.transport, due);
  await net.settle();
  for (const p of [bob, carol]) assert.deepEqual([(await adminOn(p))?.id, (await adminOn(p))?.sender], [alice.identity, moved]);
  // Then as someone else: refused, and kept as it was.
  admin.me = async () => ({ ...(await was()), id: toHex(randomBytes(32)), sender: toHex(randomBytes(24)) });
  await alice.groups.renewKeys(alice.transport, due + RENEW_EVERY + 1000);
  await net.settle();
  for (const p of [bob, carol]) assert.deepEqual([(await adminOn(p))?.id, (await adminOn(p))?.sender], [alice.identity, moved]);
});

test('Don’t tells the asker nothing, and keeps their asks quiet for a while', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();

  await carol.groups.declineContact(id, bob.identity);
  assert.equal(bob.queue.length, 0, 'nothing goes to Bob');
  assert.deepEqual(info(carol, id).asks, []);
  assert.equal(carol.groups.all()[0].asks?.[0].key, '', 'his keys are gone');
  await net.settle();
  assert.deepEqual(info(bob, id).wants.map((w) => w.id), [carol.identity], 'Bob still sees Asked');

  // Again too soon: nothing goes.
  await bob.groups.askContact(id, carol.identity, bob.transport);
  assert.equal(carol.queue.length, 0);
  // After a week it goes, and Carol's phone keeps it quiet.
  const notes = notesOf(carol, id).length;
  const heard = carol.heard;
  const week = Date.now() + ASK_AGAIN + 1000;
  await bob.groups.askContact(id, carol.identity, bob.transport, week);
  assert.equal(carol.queue.length, 1);
  await net.settle();
  assert.deepEqual([info(carol, id).asks, notesOf(carol, id).length, carol.heard], [[], notes, heard]);

  // Once ASK_KEPT has gone by since the Don't, an ask shows again.
  mock.timers.enable({ apis: ['Date'], now: Date.now() + ASK_KEPT + 1000 });
  try {
    await bob.groups.askContact(id, carol.identity, bob.transport, Date.now());
    await net.settle();
    assert.deepEqual(info(carol, id).asks.map((a) => a.id), [bob.identity]);
    assert.equal(carol.heard, heard + 1);
  } finally {
    mock.timers.reset();
  }
});

test('asking again while the first ask waits shows nothing new', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  const [first] = info(carol, id).asks;
  const notes = notesOf(carol, id).length;
  const heard = carol.heard;

  await bob.groups.askContact(id, carol.identity, bob.transport, Date.now() + ASK_AGAIN + 1000);
  await net.settle();
  assert.deepEqual(info(carol, id).asks, [first]);
  assert.deepEqual([notesOf(carol, id).length, carol.heard, info(carol, id).unread], [notes, heard, 1]);
  // Send still adds him.
  await carol.groups.answerContact(id, bob.identity, carol.transport);
  await net.settle();
  assert.deepEqual([bob.added.length, carol.added.length], [1, 1]);
});

test('an ask from a member who is a contact already shows nothing, and gets nothing back', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  carol.known.add(bob.identity);
  const notes = notesOf(carol, id).length;
  const heard = carol.heard;

  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  assert.deepEqual([info(carol, id).asks, info(carol, id).unread, notesOf(carol, id).length, carol.heard], [[], 0, notes, heard]);
  assert.deepEqual([bob.added, carol.added], [[], []]);
  assert.deepEqual(info(bob, id).wants.map((w) => w.id), [carol.identity], 'Bob sees only Asked');
});

test('keys that are not the sender’s own are dropped', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, bob, carol, id } = await trio(net);
  bob.bundle = alice.bundle;
  const notes = notesOf(carol, id).length;
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  assert.deepEqual([info(carol, id).asks, notesOf(carol, id).length, carol.added], [[], notes, []]);
});

test('an answer nobody asked for adds no one and shows nothing', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  const notes = notesOf(carol, id).length;
  await sendContact(bob, id, carol, true);
  assert.equal(carol.queue.length, 1);
  await net.settle();
  assert.deepEqual([carol.added, info(carol, id).asks, notesOf(carol, id).length], [[], [], notes]);
});

test('two members who ask each other at once add each other once', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await carol.groups.askContact(id, bob.identity, carol.transport);
  await net.settle();
  assert.deepEqual([bob.added.map((a) => a.about.id), carol.added.map((a) => a.about.id)], [[carol.identity], [bob.identity]]);
  for (const p of [bob, carol]) assert.deepEqual([info(p, id).wants, info(p, id).asks], [[], []]);
});

test('a member who said Don’t can ask after all, and is answered', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  await carol.groups.declineContact(id, bob.identity);

  // Bob's phone still takes her link: it answers with his, and adds her.
  await carol.groups.askContact(id, bob.identity, carol.transport);
  await net.settle();
  assert.deepEqual([bob.added.map((a) => a.about.id), carol.added.map((a) => a.about.id)], [[carol.identity], [bob.identity]]);
  assert.deepEqual(info(bob, id).asks, [], 'no card for Bob');
  assert.equal(noteText(notesOf(bob, id).at(-1)!, named(carol)), 'carol sent their contact link. You are each other’s contacts now.');
});

test('a member who leaves takes its asks with it', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, bob, carol, id } = await trio(net);
  await carol.groups.askContact(id, bob.identity, carol.transport);
  await net.settle();
  assert.equal(info(bob, id).asks.length, 1);

  const leaf = (await leavesOf(alice, id, carol))[0].leaf;
  await alice.groups.remove(id, leaf, alice.transport);
  await net.settle();
  assert.deepEqual(info(bob, id).asks, []);
  assert.equal(bob.groups.all()[0].asks, undefined, 'nothing kept of it');
  await assert.rejects(bob.groups.answerContact(id, carol.identity, bob.transport), /They are not in this group any more\./);
  assert.deepEqual(bob.added, []);
  // Out of the group, Carol's phone keeps no asks either.
  assert.equal(carol.groups.all()[0].wants, undefined);
});

test('a member taken out before its phone heard of it asks for nothing', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, bob, carol, id } = await trio(net);
  const heard = bob.heard;
  await alice.groups.remove(id, (await leavesOf(alice, id, carol))[0].leaf, alice.transport);
  // Carol's phone has not taken the commit yet: her ask comes after it, from the epoch before.
  await carol.groups.askContact(id, bob.identity, carol.transport);
  assert.equal(bob.queue.length, 2);
  await net.settle();
  assert.deepEqual([info(bob, id).asks, info(bob, id).unread, bob.heard], [[], 0, heard]);
  assert.equal(noteText(notesOf(bob, id).at(-1)!, named(carol)), 'carol left.');
  assert.ok(!notesOf(bob, id).some((n) => n.endsWith('|asks link')));
});

test('contacts made in another group leave no ask behind to add them again', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, bob, carol, id } = await trio(net);
  const other = await alice.groups.create('h', [bob.identity, carol.identity], alice.transport);
  await net.settle();

  // Bob asks Carol in one group; before she answers, she asks him in the other, and he sends.
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  await carol.groups.askContact(other, bob.identity, carol.transport);
  await net.settle();
  await bob.groups.answerContact(other, carol.identity, bob.transport);
  await net.settle();
  assert.deepEqual([bob.added.length, carol.added.length], [1, 1]);
  for (const p of [bob, carol]) for (const g of [id, other]) assert.deepEqual([info(p, g).wants, info(p, g).asks], [[], []]);

  // Bob deletes Carol's chat, or moves it into hidden chats. Neither her Send in the first group
  // nor an answer a changed Erevos sends there adds her to his space again.
  bob.known.delete(carol.identity);
  await carol.groups.answerContact(id, bob.identity, carol.transport);
  assert.equal(bob.queue.length, 0, 'nothing goes');
  await sendContact(carol, id, bob, true);
  await net.settle();
  assert.deepEqual([bob.added.length, bob.known.has(carol.identity)], [1, false]);
});

test('a member who became a contact some other way is not added again by an old ask', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();

  // They scan each other's codes: the next look lets go of the ask, both ways.
  bob.known.add(carol.identity);
  carol.known.add(bob.identity);
  for (const p of [bob, carol]) await p.groups.flush(p.transport);
  assert.deepEqual([info(bob, id).wants, info(carol, id).asks, info(carol, id).unread], [[], [], 0]);

  // Bob deletes her chat; what Carol, or a changed Erevos of hers, sends after adds nothing.
  bob.known.delete(carol.identity);
  await carol.groups.answerContact(id, bob.identity, carol.transport);
  await sendContact(carol, id, bob, true);
  await net.settle();
  assert.deepEqual([bob.added, carol.added], [[], []]);
});

test('an answer from a member who is a contact now adds nothing, even before a look', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  bob.known.add(carol.identity);
  const notes = notesOf(bob, id).length;
  const heard = bob.heard;

  // Her Send, as a contact of hers already, sends nothing, and drops the card.
  carol.known.add(bob.identity);
  await carol.groups.answerContact(id, bob.identity, carol.transport);
  assert.deepEqual([bob.queue.length, info(carol, id).asks], [0, []]);
  // An answer from a changed Erevos lets go of Bob's ask, and nothing shows.
  await sendContact(carol, id, bob, true);
  await net.settle();
  assert.deepEqual([info(bob, id).wants, notesOf(bob, id).length, bob.heard, bob.added], [[], notes, heard, []]);
  bob.known.delete(carol.identity);
  await sendContact(carol, id, bob, true);
  await net.settle();
  assert.deepEqual(bob.added, []);
});

test('an answer that comes after the member’s first packet still accepts them', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  await net.settle();
  await carol.groups.answerContact(id, bob.identity, carol.transport);
  // Her chat's first packet comes first: a message request, for which a look keeps the ask.
  bob.requests.add(carol.identity);
  await bob.groups.flush(bob.transport);
  assert.deepEqual(info(bob, id).wants.map((w) => w.id), [carol.identity]);
  await net.settle();
  assert.deepEqual([bob.added.map((a) => a.about.id), bob.requests.size, bob.known.has(carol.identity)], [[carol.identity], 0, true]);
  assert.equal(noteText(notesOf(bob, id).at(-1)!, named(carol)), 'carol sent their contact link. You are each other’s contacts now.');
});

test('a phone does not join a group whose admin says it is someone else', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice', await account());
  const bob = net.phone('bob', await account());
  // Mallory's phone says Bob's id of itself, and makes a group with both.
  const mallory = net.phone('mallory', await account(), { claims: bob.identity });
  const id = await mallory.groups.create('g', [alice.identity, bob.identity], mallory.transport);
  await net.settle();
  for (const p of [alice, bob]) {
    assert.deepEqual(p.groups.list(), []);
    assert.deepEqual(await p.groups.members(id), []);
  }
});

test('two leaves that say one id are neither asked nor heard', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { alice, bob, carol, id } = await trio(net);
  await carol.groups.askContact(id, bob.identity, carol.transport);
  await net.settle();

  // Eve says Bob's id of herself, with his public keys, as any contact of his could. An admin's
  // Erevos from before it checked whose key package a contact gives lets her in.
  const eve = net.phone('eve', await account(), { claims: bob.identity });
  eve.bundle = bob.bundle;
  setCore({ ...real!, groupEpoch: undefined });
  try {
    await alice.groups.add(id, [eve.identity], alice.transport);
    await net.settle();
  } finally {
    setCore(real);
  }
  assert.equal((await leavesOf(carol, id, bob)).length, 2);

  // Asking Bob goes to neither of them.
  const later = Date.now() + ASK_AGAIN + 1000;
  for (const [p, when] of [[carol, later], [alice, Date.now()]] as const) {
    await assert.rejects(p.groups.askContact(id, bob.identity, p.transport, when), /More than one member of this group shows this key/);
  }
  assert.deepEqual([bob.queue.length, eve.queue.length], [0, 0]);
  // Eve answers Carol's ask before Bob does, and asks her too; then Bob sends his: Carol takes none of it.
  await sendContact(eve, id, carol, true);
  await eve.groups.askContact(id, carol.identity, eve.transport);
  await bob.groups.answerContact(id, carol.identity, bob.transport);
  const notes = notesOf(carol, id).length;
  await net.settle();
  assert.deepEqual([carol.added, info(carol, id).asks, notesOf(carol, id).length], [[], [], notes]);
});

test('a linked device asks for no contact link, and no one asks a contact', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net);

  // On a linked device, the phone that holds the account does it.
  bob.groups.useLink({ through: () => true, ask: async () => assert.fail('nothing asked of the phone'), members: () => [], took: () => undefined });
  for (const call of [
    bob.groups.askContact(id, carol.identity, bob.transport),
    bob.groups.answerContact(id, carol.identity, bob.transport),
    bob.groups.declineContact(id, carol.identity),
  ]) {
    await assert.rejects(call, /Ask for contact links on the phone that holds this account\./);
  }
  bob.groups.useLink(null);
  assert.equal(carol.queue.length, 0);

  // A contact already: no-op.
  bob.known.add(carol.identity);
  await bob.groups.askContact(id, carol.identity, bob.transport);
  assert.deepEqual([carol.queue.length, info(bob, id).wants], [0, []]);
});

test('an older Erevos drops an ask for its contact link, and reads on', { skip: !existsSync(built) }, async () => {
  const net = network();
  const { bob, carol, id } = await trio(net, { old: true });
  const notes = notesOf(carol, id).length;
  await bob.groups.askContact(id, carol.identity, bob.transport);
  assert.equal(carol.queue.length, 1);
  await net.settle();
  assert.deepEqual([info(carol, id).asks, notesOf(carol, id).length], [[], notes]);
  await bob.groups.send(id, 'still here', bob.transport);
  await net.settle();
  assert.deepEqual(texts(carol, id), ['still here']);
});

test('a contact whose key package says someone else does not join', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice', await account());
  const bob = net.phone('bob', await account());
  const id = await alice.groups.create('g', [bob.identity], alice.transport);
  await net.settle();

  // Eve's phone says Bob's id of itself.
  const eve = net.phone('eve', await account(), { claims: bob.identity });
  await alice.groups.add(id, [eve.identity], alice.transport);
  await net.settle();
  assert.deepEqual(info(alice, id).asked, [eve.identity], 'still asked');
  assert.equal((await alice.groups.members(id)).length, 2);
  assert.equal(eve.groups.list().length, 0);

  const dave = net.phone('dave', await account());
  await alice.groups.add(id, [dave.identity], alice.transport);
  await net.settle();
  assert.deepEqual((await alice.groups.members(id)).map((m) => m.about?.id).sort(), [alice, bob, dave].map((p) => p.identity).sort());
});

test('what a group keeps of contact asks is read back checked', () => {
  const hex = (c: string) => c.repeat(64);
  const key = 'A'.repeat(1795);
  const group = {
    id: 'ab'.repeat(16),
    wants: [{ id: hex('1'), at: 5 }, { id: 'not hex', at: 5 }, { id: hex('2'), at: -1 }, { id: hex('3') }],
    asks: [
      { id: hex('4'), at: 6, key },
      { id: hex('5'), at: 7, key: '' },
      { id: hex('6'), at: 8, key: 'not+base64url' },
      { id: hex('7'), at: 9, key: 'A'.repeat(MAX_CONTACT_KEY + 1) },
      { id: hex('8'), at: 10, key: 'A'.repeat(MAX_CONTACT_KEY) },
    ],
  };
  const kept = checkedGroup(group)!;
  assert.deepEqual(kept.wants, [{ id: hex('1'), at: 5 }]);
  assert.deepEqual(kept.asks?.map((a) => a.id), [hex('4'), hex('5'), hex('8')]);
  // None kept when there are none, and no more than a hundred of each.
  const none = checkedGroup({ id: 'ab'.repeat(16) })!;
  assert.ok(!('wants' in none) && !('asks' in none));
  const many = Array.from({ length: 150 }, (_, i) => ({ id: i.toString(16).padStart(64, '0'), at: i, key }));
  const capped = checkedGroup({ id: 'ab'.repeat(16), wants: many, asks: many })!;
  assert.deepEqual([capped.wants?.length, capped.asks?.length, capped.asks?.[0].at], [100, 100, 50]);
  // The limits hold together: an ask lives longer than the wait to ask again, an ask from here longer than one there.
  assert.ok(ASK_AGAIN < ASK_KEPT && ASK_KEPT < WANT_KEPT && MAX_ASKS <= 100);
});

test('members learn the name each goes by in the group, kept, and shown with the start of its key', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  alice.myName = 'Αλίκη';
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  await bob.groups.members(id);
  assert.equal(bob.groups.saidName(alice.identity), 'Αλίκη');
  assert.equal(bob.groups.saidName(carol.identity), '');
  // Kept with the groups.
  await net.settle();
  assert.equal(bob.kept.names?.[alice.identity], 'Αλίκη');
  const said = (i: string) => bob.groups.saidName(i);
  assert.equal(memberName(alice.identity, [], said), `Αλίκη · ${alice.identity.slice(0, 4)}`);
  // A name given to her as a contact wins; one who said none shows by her key.
  assert.equal(memberName(alice.identity, [{ identity: alice.identity, name: 'Alice' }], said), 'Alice');
  assert.match(memberName(carol.identity, [], said), new RegExp(carol.identity.slice(0, 8)));
  // A new name reaches the others with her next new keys.
  alice.myName = 'Alice B';
  await alice.groups.renewAgain('group');
  await alice.groups.renewKeys(alice.transport);
  await net.settle();
  await carol.groups.members(id);
  assert.equal(carol.groups.saidName(alice.identity), 'Alice B');
});

test('a live place goes to every member of the group, quiet, and leaves no message behind', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  const heard: Record<string, string[]> = { bob: [], carol: [], alice: [] };
  for (const p of [alice, bob, carol]) p.groups.onLive((group, from, live) => heard[p.name].push(`${group === id}:${from.slice(0, 4)}:${'stop' in live ? 'stop' : `${live.lat},${live.lon}`}`));
  await bob.groups.live(id, { lat: 40.08, lon: 22.35, at: Date.now(), until: 0 }, bob.transport);
  await net.settle();
  await bob.groups.live(id, { stop: true }, bob.transport);
  await net.settle();
  const b = bob.identity.slice(0, 4);
  assert.deepEqual(heard.alice, [`true:${b}:40.08,22.35`, `true:${b}:stop`]);
  assert.deepEqual(heard.carol, [`true:${b}:40.08,22.35`, `true:${b}:stop`]);
  assert.deepEqual(heard.bob, []);
  assert.deepEqual(texts(carol, id), []);
  await carol.groups.send(id, 'after', carol.transport);
  await net.settle();
  assert.deepEqual(texts(bob, id), ['after']);
});

test('only being out of a group says so: a message erased unread does not, taken out, leaving and a closed group do', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const dave = net.phone('dave');
  const id = await alice.groups.create('g', [bob.identity, carol.identity, dave.identity], alice.transport);
  await net.settle();
  const out: string[] = [];
  const members: string[] = [];
  for (const p of [alice, bob, carol, dave]) {
    p.groups.onOut((group) => out.push(`${p.name}:${group === id}`));
    p.groups.onMember((group, who, what) => members.push(`${p.name}:${group === id}:${who.slice(0, 4)}:${what}`));
  }
  // Carol erases for everyone a message of hers no one read yet: nothing is out.
  const tag = 'aaaaaaaaaaaa';
  await carol.groups.send(id, 'oops', carol.transport, {}, tag);
  await net.settle();
  await carol.groups.mark(id, { t: 'erase', tag }, carol.transport);
  await net.settle();
  assert.equal(out.length, 0);
  // Bob is taken out: his phone is out, the others hear he left.
  const bobLeaf = (await alice.groups.members(id)).find((m) => m.about?.id === bob.identity)!.leaf;
  await alice.groups.remove(id, bobLeaf, alice.transport);
  await net.settle();
  assert.deepEqual(out, ['bob:true']);
  const b = bob.identity.slice(0, 4);
  assert.ok(members.includes(`alice:true:${b}:left`));
  assert.ok(members.includes(`carol:true:${b}:left`));
  await assert.rejects(bob.groups.live(id, { lat: 1, lon: 2, at: Date.now(), until: 0 }, bob.transport));
  assert.equal(await bob.groups.canLive(id), false);
  // Carol leaves.
  await carol.groups.leave(id, carol.transport);
  await net.settle();
  assert.deepEqual(out, ['bob:true', 'carol:true']);
  // One joins: the others hear of it.
  const eve = net.phone('eve');
  eve.groups.onOut(() => out.push('eve'));
  await alice.groups.add(id, [eve.identity], alice.transport);
  await net.settle();
  assert.ok(members.includes(`dave:true:${eve.identity.slice(0, 4)}:joined`));
  // The admin closes the group: every member left is out.
  await alice.groups.leave(id, alice.transport);
  await net.settle();
  assert.deepEqual(out.sort(), ['alice:true', 'bob:true', 'carol:true', 'dave:true', 'eve'].sort());
});

test('typing goes only to the members named, quiet, and leaves no message behind', { skip: !existsSync(built) }, async () => {
  const net = network();
  const alice = net.phone('alice');
  const bob = net.phone('bob');
  const carol = net.phone('carol');
  const id = await alice.groups.create('g', [bob.identity, carol.identity], alice.transport);
  await net.settle();
  const heard: Record<string, string[]> = { bob: [], carol: [], alice: [] };
  for (const p of [alice, bob, carol]) p.groups.onTyping((group, from) => heard[p.name].push(`${group === id}:${from.slice(0, 4)}`));
  const before = bob.marks.length;
  // Only Alice is told through the server (Carol was told straight, over a link).
  await bob.groups.typing(id, bob.transport, new Set([alice.identity]));
  await net.settle();
  const b = bob.identity.slice(0, 4);
  assert.deepEqual(heard.alice, [`true:${b}`]);
  assert.deepEqual(heard.carol, []);
  assert.deepEqual(heard.bob, []);
  assert.deepEqual(bob.marks.slice(before), ['quiet']);
  assert.deepEqual(texts(alice, id), []);
  // No one to tell, or no member named: nothing goes.
  await bob.groups.typing(id, bob.transport, new Set());
  await bob.groups.typing(id, bob.transport, new Set(['ff'.repeat(32)]));
  assert.equal(bob.marks.length, before + 1);
  // What is said after still opens on every phone.
  await carol.groups.send(id, 'after', carol.transport);
  await net.settle();
  assert.deepEqual(texts(alice, id), ['after']);
  assert.deepEqual(texts(bob, id), ['after']);
});

test('the group calls of a core that needs itself as `this` (a native module) are called on it, not on the vault\'s wrapper', { skip: !existsSync(built) }, async () => {
  const seen: unknown[] = [];
  const own = Object.fromEntries(Object.entries(real!).map(([name, call]) => [name, function (this: unknown, ...args: never[]) {
    seen.push(this);
    return (call as (...a: never[]) => unknown)(...args);
  }])) as unknown as Core;
  setCore(own);
  try {
    const state = await coreGroup.create(utf8Encode('me'));
    await coreGroup.keyPackage(state);
    assert.ok(seen.length >= 2 && seen.every((it) => it === own));
  } finally {
    setCore(real!);
  }
});

test('the MLS state kept in the vault: sealed there, the groups go on as they went, and move as bytes', { skip: !existsSync(built) }, async () => {
  await closeVaults();
  try {
    const net = network();
    const alice = net.phone('alice', undefined, { vault: true });
    const bob = net.phone('bob', undefined, { vault: true });
    // One kept as bytes before the vault: sealed once as its groups open with one.
    const carol = net.phone('carol');

    const id = await alice.groups.create('Vault', [bob.identity, carol.identity], alice.transport);
    await net.settle();
    await carol.groups.send(id, 'one', carol.transport);
    await bob.groups.send(id, 'two', bob.transport);
    await net.settle();
    assert.deepEqual(texts(alice, id), ['one', 'two']);
    assert.deepEqual(texts(carol, id), ['one', 'two']);
    assert.ok(isSealedState(fromBase64(alice.kept.state)));
    assert.ok(isSealedState(fromBase64(bob.kept.state)));
    assert.ok(!isSealedState(fromBase64(carol.kept.state)));
    assert.equal((await alice.groups.members(id)).length, 3);

    // Carol's groups opened again with a vault: kept sealed from then on, and on they go.
    const key = randomBytes(32);
    carol.putBack(carol.kept);
    await carol.groups.keepInVault(async () => (await openVault('groups:carol-again', key)) ?? '');
    assert.ok(isSealedState(fromBase64(carol.kept.state)));
    await alice.groups.send(id, 'three', alice.transport);
    await net.settle();
    assert.deepEqual(texts(carol, id), ['one', 'two', 'three']);

    // Handed on to another device: as bytes, sealed again in the vault where it went.
    await bob.groups.moveOut('dell');
    const handed = JSON.parse(bob.kept.handed!.held) as { state: string };
    assert.ok(!isSealedState(fromBase64(handed.state)));
    assert.equal(bob.kept.state, '');
    await bob.groups.takeBack();
    assert.ok(isSealedState(fromBase64(bob.kept.state)));
    await bob.groups.send(id, 'four', bob.transport);
    await net.settle();
    assert.deepEqual(texts(alice, id), ['one', 'two', 'three', 'four']);

    // Its vault closed (the space closed): the state opens nowhere, and nothing is changed.
    const before = alice.kept.state;
    await closeVaults();
    await assert.rejects(alice.groups.send(id, 'five', alice.transport));
    assert.equal(alice.kept.state, before);
  } finally {
    await closeVaults();
  }
});
