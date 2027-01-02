// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Named links (lib/e2e.ts addNamedLink, #305) with the real core: two strangers who came by two of
// Alice's links find nothing, in the links or in what comes to them, that says both are one
// person's; each link goes on its own, with its queue, and the chats it brought stay; who she knows
// already is not answered as someone new; and all of it holds once the app is opened again, a
// backup is put back, a chat moves into hidden chats, the server loses the queue, or cannot be reached.
// Skipped, with a note, when the core or the relay is not built.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { contactLink, parseContact } from '../lib/contact-code';
import { setCore, type Core } from '../lib/core';
import { randomBytes, toHex } from '../lib/crypto';
import { E2E, PREKEYS_EVERY, toBase64Url, type Received } from '../lib/e2e';
import { checkedSynced, mirrorOf, syncedOf } from '../lib/link-wire';
import { QueueMove, tookOf } from '../lib/queue-move';
import { createQueue, fromHex, isQueueNotFound, receiveMessage, receiveOnRead, sendMessage } from '../lib/relay';
import type { SpareStore } from '../lib/spare';
import { loadE2EData, MAX_NAMED, saveE2EData } from '../lock/e2e-data';
import { History } from '../lock/history';
import { moveChat } from '../lock/move-chat';
import { spaceQueues } from '../lock/queues-data';
import { markRestore } from '../lock/restored';
import { loadSpaceData, updateSpaceData } from '../lock/space-data';
import { files } from './files-memory';
import { ready as relayReady, relayNote, startRelay } from './real-relay';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const ready = existsSync(built);
if (ready) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the named link checks: build the core first with node checks/build-core.mjs');
}
relayNote('the named link checks');

const URL_HERE = 'wss://relay.example';
const at = { relay: URL_HERE, relayKey: '' };
const hex24 = () => toHex(randomBytes(24));
const queue = (u = URL_HERE) => ({ r: hex24(), s: hex24(), u });
const message = (r: Received) => {
  assert.equal(r.kind, 'message', JSON.stringify(r));
  return r as Extract<Received, { kind: 'message' }>;
};
const t = (name: string, fn: () => Promise<void>) =>
  test(name, { skip: !ready }, async () => {
    files.clear();
    await fn();
  });

const OWN = hex24();
/** Alice, whose own queue is OWN, with a name, a number and a backup queue every contact of hers is told. */
async function alices(key = randomBytes(32)) {
  const e2e = await E2E.open('space', 0, key);
  e2e.setQueueAge(1_700_000_000_000, OWN);
  e2e.useContactQueues(true, URL_HERE);
  e2e.setSpare({ sender: hex24(), relay: 'wss://backup.example', relayKey: '' });
  await e2e.setMyName('Alice A');
  await e2e.setMyPhone({ n: '+306900000000', s: false });
  return { e2e, key };
}
const linkOf = (e2e: E2E, id: string) => {
  const link = e2e.namedLinks(URL_HERE).find((l) => l.id === id)!;
  return contactLink({ senderHex: link.sender!, relayUrl: URL_HERE, key: toBase64Url(link.bundle), d: false });
};
/** Someone with `link`, who writes `text`; and what Alice's phone made of it. */
async function stranger(space: number, alice: E2E, link: string, text = 'hello') {
  const e2e = await E2E.open('space', space, randomBytes(32));
  const from = hex24();
  const { identity } = await e2e.addContact(parseContact(link)!, from, at);
  const first = await alice.receive(e2e.pending()[0].first, { onMine: 'x' });
  await e2e.firstSent(identity);
  const write = async (words: string) => alice.receive((await e2e.seal(identity, words, from, { at })).packet, { onMine: 'x' });
  const got = first.kind === 'message' ? await write(text) : first;
  return { e2e, from, identity, id: toHex(e2e.identity), first, got, write, knows: () => e2e.record(identity)! };
}
/** What Alice's phone gives a contact by itself: her newest keys, name and number, where due. */
async function gives(alice: E2E, to: { e2e: E2E; id: string }) {
  for (let i = 0; i < 4 && alice.keysDue().includes(to.id); i++) {
    await to.e2e.receive((await alice.seal(to.id, '', OWN, { at, keys: true })).packet);
    await alice.keysGiven(to.id);
  }
}

t('two who came by two named links find nothing that says both are one person', async () => {
  const { e2e: alice } = await alices();
  const ad = await alice.addNamedLink('Advert', queue());
  const club = await alice.addNamedLink('Club', queue());
  const [adLink, clubLink] = [linkOf(alice, ad), linkOf(alice, club)];
  // The links: another key and queue each, neither hers, and no word of her devices or her backup queue.
  const codes = [adLink, clubLink].map((l) => parseContact(l)!);
  assert.notEqual(codes[0].key, codes[1].key);
  assert.ok(!codes.some((c) => c.key === toBase64Url(alice.bundle) || c.senderHex === OWN || c.d || c.spare || c.nostr));
  assert.notEqual(codes[0].senderHex, codes[1].senderHex);
  assert.ok(!adLink.includes('Advert'));

  const bob = await stranger(1, alice, adLink);
  const carol = await stranger(2, alice, clubLink);
  assert.ok(message(bob.first).added && message(bob.first).request);
  assert.deepEqual([bob.identity, carol.identity], [ad, club]);
  assert.deepEqual([bob, carol].map((p) => alice.contacts().find((c) => c.identity === p.id)!.link), ['Advert', 'Club']);
  for (const p of [bob, carol]) await alice.acceptRequest(p.id);
  // With no queue made ahead, she says the link's, not the one all others know.
  for (const p of [bob, carol]) {
    assert.equal(message(await p.e2e.receive((await alice.seal(p.id, 'hi', OWN, { at })).packet)).text, 'hi');
    await gives(alice, p);
  }
  assert.deepEqual([bob.knows().sender, carol.knows().sender], codes.map((c) => c.senderHex));
  // And then one of their own, as anyone.
  await alice.addReady([queue(), queue()], URL_HERE);
  for (const p of [bob, carol]) await p.e2e.receive((await alice.seal(p.id, 'again', OWN, { at })).packet);
  for (const p of [bob, carol]) {
    const a = p.knows();
    assert.equal(a.sender, alice.record(p.id)!.mine!.s);
    assert.ok(a.sender !== OWN && !a.said && !a.phoneHeard && !a.spare && !a.list && !a.dv, JSON.stringify(a));
    assert.ok(a.bundle && a.pqKey, 'her newer keys come, as the link');
    assert.ok(Math.abs((a.qa ?? 0) - 1_700_000_000_000) > 1000);
  }
  assert.ok(bob.knows().qa !== carol.knows().qa && bob.knows().pqKey !== carol.knows().pqKey && bob.knows().sealTo !== carol.knows().sealTo);
  // Each checks the number of the one they know.
  for (const p of [bob, carol]) assert.equal(await alice.safetyNumber(p.id), await p.e2e.safetyNumber(p.identity));
  assert.notEqual(await alice.safetyNumber(bob.id), await alice.safetyNumber(carol.id));

  // A linked device of hers keeps whom each knows, so it shows the same number.
  const place = { sender: OWN, relay: URL_HERE, relayKey: '', spare: null } as never;
  const mirrored = (id: string) => mirrorOf(checkedSynced(JSON.parse(JSON.stringify(syncedOf(alice.record(id)!))))!, undefined, place, alice.identityHex()).ownIdentity;
  assert.deepEqual([mirrored(bob.id), mirrored(carol.id)], [ad, club]);

  // Someone with her own link still hears her name, her backup queue and the rest.
  const dave = await stranger(3, alice, contactLink({ senderHex: OWN, relayUrl: URL_HERE, key: toBase64Url(alice.bundle) }));
  await alice.acceptRequest(dave.id);
  await gives(alice, dave);
  assert.ok(dave.knows().said === 'Alice A' && dave.knows().spare && dave.identity === alice.identityHex());
  assert.equal(alice.contacts().find((c) => c.identity === dave.id)!.link, undefined);
  assert.equal(mirrored(dave.id), alice.identityHex());
});

t('with no queue of the link on the server she reads now, whoever came by it is told none, never her own', async () => {
  const { e2e: alice } = await alices();
  const bob = await stranger(1, alice, linkOf(alice, await alice.addNamedLink('Advert', queue())));
  await alice.acceptRequest(bob.id);
  const before = bob.knows().sender;
  alice.useContactQueues(true, 'wss://other.example');
  assert.equal(message(await bob.e2e.receive((await alice.seal(bob.id, 'hi', OWN, { at })).packet)).text, 'hi');
  assert.equal(bob.knows().sender, before);
});

t('no group, no introduction and no post goes either way with who came by a named link', async () => {
  const { e2e: alice } = await alices();
  const bob = await stranger(1, alice, linkOf(alice, await alice.addNamedLink('Advert', queue())));
  // Nor does what is for the wall (#315): a post would say who each is, and whose contact.
  const post = { t: 'post' as const, id: 'a'.repeat(32), at: 5, text: 'Mine', files: [] };
  // One who only asks to chat reaches no wall, by whichever link they came.
  const asks = await stranger(1, alice, contactLink({ senderHex: OWN, relayUrl: URL_HERE, key: toBase64Url(alice.bundle), d: false }));
  const wall = async (from: E2E, to: string, queue: string, other: E2E) => message(await other.receive((await from.seal(to, '', queue, { at, wall: post })).packet)).wall;
  assert.equal(await wall(asks.e2e, asks.identity, asks.from, alice), undefined);
  await alice.acceptRequest(asks.id);
  assert.deepEqual(await wall(asks.e2e, asks.identity, asks.from, alice), post);
  await alice.acceptRequest(bob.id);
  assert.equal(await wall(bob.e2e, bob.identity, bob.from, alice), undefined);
  assert.equal(await wall(alice, bob.id, OWN, bob.e2e), undefined);
  const group = { group: '0'.repeat(32), kind: 'ask' as const };
  const intro = { intro: { i: '0'.repeat(32), s: 'ask' as const, n: 'Eve' } };
  const came = message(await alice.receive((await bob.e2e.seal(bob.identity, 'join', bob.from, { at, more: intro })).packet));
  assert.equal(came.more.intro, undefined);
  const went = message(await bob.e2e.receive((await alice.seal(bob.id, 'meet', OWN, { at, more: intro })).packet));
  assert.ok(went.text === 'meet' && !went.more.intro);
  assert.equal(message(await alice.receive((await bob.e2e.seal(bob.identity, '', bob.from, { at, group })).packet)).group, null);
  assert.equal(message(await bob.e2e.receive((await alice.seal(bob.id, '', OWN, { at, group })).packet)).group, null);
});

t('a deleted link takes no one new; its chats stay, and its queue until they write elsewhere', async () => {
  const { e2e: alice } = await alices();
  const [q1, q2] = [queue(), queue()];
  const ad = await alice.addNamedLink('Advert', q1);
  const club = await alice.addNamedLink('Club', q2);
  const link = linkOf(alice, ad);
  const bob = await stranger(1, alice, link);
  await alice.acceptRequest(bob.id);
  await alice.deleteNamedLink(ad);
  // Deleted twice, as with two taps: nothing more.
  await alice.deleteNamedLink(ad);
  assert.deepEqual(alice.namedLinks(URL_HERE).map((l) => l.name), ['Club']);
  assert.equal(alice.contacts()[0].link, '');
  const late = await stranger(2, alice, link);
  assert.deepEqual(late.first, { kind: 'refused', reason: 'unknown' });
  // Bob's chat goes on both ways, and still writes to the link's queue: it is read.
  assert.equal(message(await bob.write('still here')).text, 'still here');
  await alice.oldMinesOver();
  assert.ok(alice.contactQueues().some((c) => c.mine.r === q1.r));
  await alice.addReady([queue()], URL_HERE);
  await bob.e2e.receive((await alice.seal(bob.id, 'write here', OWN, { at })).packet);
  const mine = alice.record(bob.id)!.mine!;
  await alice.receive((await bob.e2e.seal(bob.identity, 'ok', bob.from, { at })).packet, { onMine: mine.r });
  await alice.oldMinesOver();
  assert.ok(alice.goneQueues().some((g) => g.r === q1.r && g.until === 0));
  assert.ok(!alice.contactQueues().some((c) => c.mine.r === q1.r));
  assert.equal(message(await bob.write('and after')).text, 'and after');
  // With him gone too nothing of it is kept; the other link is as it was.
  await alice.deleteContact(bob.id);
  assert.equal(alice.moveDue(), 0, 'her own queue does not move: he never knew it');
  await alice.oldMinesOver();
  assert.equal(message((await stranger(3, alice, linkOf(alice, club))).first).request, true);
  // One no one came by goes at once.
  await alice.deleteNamedLink(await alice.addNamedLink('None', queue()));
  assert.equal(alice.namedLinks(URL_HERE).length, 1);
});

t('someone she knows who writes through another link is not answered, and she sees who', async () => {
  const { e2e: alice } = await alices();
  const ad = await alice.addNamedLink('Advert', queue());
  const own = contactLink({ senderHex: OWN, relayUrl: URL_HERE, key: toBase64Url(alice.bundle) });
  const dave = await stranger(1, alice, own);
  await alice.acceptRequest(dave.id);
  const bob = await stranger(2, alice, linkOf(alice, ad));
  for (const [who, link] of [[dave, linkOf(alice, ad)], [bob, own]] as const) {
    const { identity } = await who.e2e.addContact(parseContact(link)!, who.from, at);
    const first = who.e2e.pending().find((p) => p.identity === identity)!.first;
    for (let i = 0; i < 2; i++) assert.equal((await alice.receive(first)).kind, 'refused');
  }
  assert.deepEqual(alice.namedLinks(URL_HERE)[0].also, [dave.id, bob.id]);
  // The chats they have go on as they were.
  assert.equal(message(await dave.write('me')).text, 'me');
  assert.equal(message(await bob.write('me too')).text, 'me too');
  assert.equal(alice.contacts().length, 2);
  // Someone blocked is dropped through every link.
  await alice.deleteContact(bob.id, { block: true });
  const club = await alice.addNamedLink('Club', queue());
  const { identity } = await bob.e2e.addContact(parseContact(linkOf(alice, club))!, bob.from, at);
  assert.deepEqual(await alice.receive(bob.e2e.pending().find((p) => p.identity === identity)!.first), { kind: 'refused', reason: 'blocked' });
});

t('opened again, put back from a backup, and moved into hidden chats, a chat of a named link goes on as it', async () => {
  const { e2e: before, key } = await alices();
  const ad = await before.addNamedLink('Advert', queue());
  const bob = await stranger(1, before, linkOf(before, ad));
  await before.acceptRequest(bob.id);
  await bob.e2e.receive((await before.seal(bob.id, 'hi', OWN, { at })).packet);
  // His newer prekeys, so a new conversation can start with him.
  await before.receive((await bob.e2e.seal(bob.identity, '', bob.from, { at, keys: true })).packet);
  await bob.e2e.keysGiven(bob.identity);
  await bob.e2e.receive(before.pending()[0].first);
  await before.firstSent(bob.id);
  // A month on, the link's prekeys are made new, one kept.
  const data = await loadE2EData('space', 0, key);
  const old = data.links![0].p![0];
  await saveE2EData('space', 0, key, { ...data, links: [{ ...data.links![0], p: [{ ...old, at: old.at - PREKEYS_EVERY }] }] });
  await markRestore();
  const alice = await E2E.open('space', 0, key);
  alice.setQueueAge(1_700_000_000_000, OWN);
  alice.useContactQueues(true, URL_HERE);
  const p = (await loadE2EData('space', 0, key)).links![0].p!;
  assert.ok(p.length === 2 && p[1].secret === old.secret && p[0].at > old.at);
  // The backup put back: a new conversation started with him, as the link.
  const waiting = alice.pending().find((x) => x.identity === bob.id);
  assert.ok(waiting, 'a new conversation');
  assert.equal(message(await bob.e2e.receive(waiting!.first)).identity, bob.identity);
  await alice.firstSent(bob.id);
  assert.equal(message(await bob.e2e.receive((await alice.seal(bob.id, 'back', OWN, { at })).packet)).text, 'back');
  assert.equal(message(await alice.receive((await bob.e2e.seal(bob.identity, 'good', bob.from, { at })).packet)).text, 'good');
  assert.equal(alice.contacts()[0].link, 'Advert');

  const hiddenKey = randomBytes(32);
  const hidden = await E2E.open('hidden', 0, hiddenKey, () => alice.voice());
  await hidden.setMyName('Hidden');
  await moveChat(bob.id, { e2e: alice, history: await History.open('space', 0, key), archive: null }, { e2e: hidden, history: await History.open('hidden', 0, hiddenKey) });
  assert.equal(alice.contacts().length, 0);
  await gives(hidden, bob);
  assert.ok(!bob.knows().said);
  assert.equal(message(await hidden.receive((await bob.e2e.seal(bob.identity, 'there?', bob.from, { at })).packet)).text, 'there?');
  assert.equal(await hidden.safetyNumber(bob.id), await bob.e2e.safetyNumber(bob.identity));
});

t('a link needs a name, there are at most so many, and one the server lost says so', async () => {
  const { e2e: alice } = await alices();
  await assert.rejects(alice.addNamedLink('  ', queue()));
  const first = await alice.addNamedLink('1', queue());
  assert.ok(alice.namedLinks(URL_HERE)[0].sender);
  assert.equal(alice.namedLinks('wss://other.example')[0].sender, null);
  assert.equal(await alice.renewMine(first, true), false);
  assert.equal(await alice.renewMine(first, true), false);
  assert.equal(alice.namedLinks(URL_HERE)[0].sender, null);
  for (let i = 1; i < MAX_NAMED; i++) await alice.addNamedLink(String(i + 1), queue());
  await assert.rejects(alice.addNamedLink('one more', queue()));
  // The phone a backup came from was lost: it knows them all, so none works any more.
  await alice.moveMines();
  assert.ok(alice.namedLinks(URL_HERE).every((l) => !l.sender));
});

test('a named link has a queue of its own on the server, read with no token, deleted with it; with no server none is made', { skip: !ready || !relayReady, timeout: 60_000 }, async () => {
  files.clear();
  const url = await startRelay();
  const relay = { url };
  const key = randomBytes(32);
  const alice = await E2E.open('space', 0, key);
  const store: SpareStore = { of: {}, load: () => loadSpaceData(0, key), update: (patch) => updateSpaceData(0, key, patch) };
  const pushed: string[] = [];
  const push = { keep: async () => undefined, drop: async () => undefined, add: async (_own: unknown, rs: string[]) => void pushed.push(...rs) };
  const mover = new QueueMove({ e2e: alice, queues: spaceQueues(0, key), data: store, push, contacts: { way: 'contacts-0' } });
  try {
    await assert.rejects(mover.newNamed(relay, 'Advert'), 'no queue of her own yet');
    const own = await createQueue(relay);
    await updateSpaceData(0, key, { url, ownQueue: { recipientHex: toHex(own.recipientId), senderHex: toHex(own.senderId) } });
    const id = await mover.newNamed(relay, 'Advert');
    const [{ sender, bundle }] = alice.namedLinks(url);
    const mine = alice.contactQueues()[0].mine;
    assert.deepEqual(pushed, [mine.r]);
    const bob = await E2E.open('space', 1, randomBytes(32));
    const q = await createQueue(relay);
    await bob.addContact({ senderHex: sender!, relayUrl: url, key: toBase64Url(bundle) }, toHex(q.senderId), { relay: url, relayKey: '' });
    await sendMessage(relay, fromHex(sender!), bob.pending()[0].first);
    const came: Received[] = [];
    await mover.look({
      own: relay,
      found: { taken: 0, junk: 0 },
      take: async () => ({ junk: false }),
      takeMine: async (bytes, r) => {
        came.push(await alice.receive(bytes, { onMine: r }));
        return tookOf(came.at(-1)!);
      },
      tell: async () => undefined,
      shows: true,
    });
    assert.equal(message(came[0]).request, true);
    assert.equal(await receiveMessage(relay, own.recipientId), null, 'nothing on her own');
    // Deleted with the chat it brought: the queue goes from the server at once.
    await alice.deleteContact(alice.contacts()[0].identity);
    await mover.dropNamed(relay, id);
    await assert.rejects(receiveOnRead(relay, fromHex(mine.r), 'check'), (error) => isQueueNotFound(error));
    // A server that does not answer: no link is kept.
    await assert.rejects(mover.newNamed({ url: 'ws://127.0.0.1:1' }, 'Later'));
    assert.equal(alice.namedLinks(url).length, 0);
  } finally {
    mover.stop();
  }
});
