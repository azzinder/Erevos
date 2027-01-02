// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Private channels (lib/channels.ts, docs/channels.md): phones with the real core built to
// WebAssembly by checks/build-core.mjs, each on one of two real relays (crates/erevos-relay). Posts
// go to each reader on its own, and once; cut off anywhere, sending goes on; a backup put back on
// either side seals nothing again with the old conversations. Skipped, with a note, without the
// core or the relay.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { before, test } from 'node:test';

import { ready, relayNote, startRelay } from './real-relay';
import { relayChannels } from '../lib/channel-net';
import { Channels, LAST_POSTS, type ChannelNet } from '../lib/channels';
import { setCore, type Core } from '../lib/core';
import { setBase64, toBase64Url } from '../lib/crypto';
import { setLang } from '../lib/i18n';
import { dropKeptLines, isQueueNotFound, keptLineCount, relayKey, RelayUnreachableError, sendMessage, fromHex } from '../lib/relay';
import { fromChannel, fromOwn, Wall } from '../lib/wall';
import { channelLink, parseChannelLink } from '../lib/wall-items';
import { EMPTY_CHANNELS, MAX_READERS, loadChannelsData, saveChannelsData, type ChannelsData } from '../lock/channels-data';
import { EMPTY_WALL, loadWallData, saveWallData, type WallData } from '../lock/wall-data';

setBase64({ encode: (bytes) => Buffer.from(bytes).toString('base64'), decode: (text) => new Uint8Array(Buffer.from(text, 'base64')) });
setLang('en');

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
if (existsSync(built)) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the channel checks: build the core first with node checks/build-core.mjs');
}
relayNote('the channel checks');
const live = { skip: !existsSync(built) || !ready };

let one = '';
let two = '';
before(async () => {
  if (!ready) return;
  [one, two] = await Promise.all([startRelay(true), startRelay(true)]);
});

type Phone = {
  channels: Channels;
  wall: Wall;
  data: ChannelsData;
  posts: WallData;
  net: ChannelNet & { sent: number; fail: ((n: number) => boolean) | null };
  /** As if Erevos was stopped and opened again, from what was kept. */
  reopen(from?: { data: ChannelsData; posts: WallData }, restore?: string): Promise<void>;
};

async function phone(url: string): Promise<Phone> {
  const own = { url };
  const key = toBase64Url((await relayKey(own))!);
  const real = relayChannels(async () => ({ own, sends: own, relayKey: key }), 0);
  const net: Phone['net'] = {
    ...real,
    sent: 0,
    fail: null,
    async send(to, packet) {
      net.sent += 1;
      if (net.fail?.(net.sent)) throw new RelayUnreachableError('off');
      await real.send(to, packet);
    },
  };
  const it = { data: EMPTY_CHANNELS, posts: EMPTY_WALL, net } as Phone;
  const open = async (restore: string) => {
    it.channels?.close();
    it.wall?.close();
    it.wall = new Wall(it.posts, async (next) => void (it.posts = next));
    it.channels = new Channels(it.data, async (next) => void (it.data = next), it.wall, net);
    await it.channels.opened(restore);
  };
  it.reopen = async (from, restore = it.data.restore) => {
    // As it is read back from the phone's file.
    if (from) ({ data: it.data, posts: it.posts } = JSON.parse(JSON.stringify(from)) as typeof from);
    await open(restore);
  };
  await open('');
  return it;
}

const settle = async (...phones: Phone[]) => {
  for (let i = 0; i < 6; i++) for (const p of phones) await p.channels.look();
};
const about = { name: 'Sourdough', about: 'Bread, every Sunday', asks: false, old: true, replies: true };
const linkOf = (p: Phone, id: string) => parseChannelLink(p.channels.own().find((c) => c.id === id)!.link)!;
const texts = (p: Phone, id: string) => p.wall.of(fromChannel(id)).map((x) => x.text);

test('a channel: made, followed from another relay, read, answered', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(two)]);
  const id = await anna.channels.create(about);
  for (let i = 1; i <= 12; i++) await anna.channels.post(id, `old ${i}`, [], 1000 * i);
  const link = linkOf(anna, id);
  assert.equal(link.name, 'Sourdough');
  assert.deepEqual(parseChannelLink(channelLink(link)), link);

  await nikos.channels.follow(link, 'Nikos');
  assert.equal(nikos.channels.followed(id)?.state, 'asking');
  await settle(anna, nikos);
  const follow = nikos.channels.followed(id)!;
  assert.equal(follow.state, 'in');
  assert.equal(follow.about, 'Bread, every Sunday');
  // The last posts, in their order, none of them new.
  assert.deepEqual(texts(nikos, id), Array.from({ length: LAST_POSTS }, (_, i) => `old ${12 - i}`));
  assert.equal(nikos.wall.fresh(), 0);

  const heard: string[] = [];
  nikos.channels.onPost((_, post) => heard.push(post.text));
  const post = await anna.channels.post(id, 'Fresh bread');
  await settle(anna, nikos);
  assert.deepEqual(heard, ['Fresh bread']);
  assert.equal(nikos.wall.fresh(), 1);
  assert.equal(nikos.wall.fresh('people'), 0);

  const from = fromChannel(id);
  await nikos.channels.saw(await nikos.wall.see([{ from, id: post }]));
  await nikos.channels.react(id, post, '❤️');
  await nikos.channels.say(id, post, 'Which flour?');
  await settle(nikos, anna);
  const mine = anna.wall.find(fromOwn(id), post)!;
  const who = anna.channels.own()[0].readers[0].who;
  assert.deepEqual(mine.seen, [who]);
  assert.deepEqual(mine.reacts, { [who]: '❤️' });
  assert.equal(mine.said[0].text, 'Which flour?');
  assert.equal(anna.channels.readerName(id, who), 'Nikos');
  await anna.channels.answerSaid(id, post, who, 'Spelt');
  await settle(anna, nikos);
  assert.deepEqual(nikos.wall.find(from, post)!.said.map((s) => s.text), ['Which flour?', 'Spelt']);

  await anna.channels.edit(id, post, 'Fresh bread, at ten');
  await settle(anna, nikos);
  assert.equal(nikos.wall.find(from, post)!.text, 'Fresh bread, at ten');
  await anna.channels.unpost(id, post);
  await settle(anna, nikos);
  assert.equal(nikos.wall.find(from, post), undefined);

  await nikos.channels.leave(id);
  await settle(anna);
  assert.equal(anna.channels.own()[0].readers.length, 0);
  assert.equal(nikos.wall.posts().length, 0);
});

test('readers let in one by one, a new link, and one removed', live, async () => {
  const [anna, nikos, eve] = await Promise.all([phone(one), phone(one), phone(one)]);
  const id = await anna.channels.create({ ...about, asks: true, old: false });
  const link = linkOf(anna, id);
  assert.equal(link.asks, true);
  await nikos.channels.follow(link);
  await eve.channels.follow(link, 'Eve');
  await settle(anna, nikos, eve);
  assert.equal(nikos.channels.followed(id)?.state, 'asking');
  const waiting = anna.channels.own()[0].waiting;
  assert.deepEqual(waiting.map((w) => w.name).sort(), ['', 'Eve']);
  await anna.channels.answer(id, waiting.find((w) => !w.name)!.who, true);
  await anna.channels.answer(id, waiting.find((w) => w.name)!.who, false);
  await settle(anna, nikos, eve);
  assert.equal(nikos.channels.followed(id)?.state, 'in');
  assert.equal(eve.channels.followed(id)?.state, 'no');
  assert.equal(anna.channels.own()[0].waiting.length, 0);

  await anna.channels.newLink(id);
  const late = await phone(one);
  await late.channels.follow(link);
  assert.equal(late.channels.followed(id)?.state, 'lost');
  await anna.channels.post(id, 'After the new link');
  await settle(anna, nikos);
  assert.deepEqual(texts(nikos, id), ['After the new link']);

  await anna.channels.remove(id, anna.channels.own()[0].readers[0].who);
  await anna.channels.post(id, 'Not for Nikos');
  await settle(anna, nikos);
  assert.deepEqual(texts(nikos, id), ['After the new link']);
  // Nor does starting anew bring them back.
  await nikos.reopen(undefined, 'a'.repeat(32));
  await settle(nikos, anna, nikos);
  assert.equal(anna.channels.own()[0].readers.length, 0);
});

test('sending cut off goes on, and each reader keeps a post once', live, async () => {
  const anna = await phone(one);
  const readers = await Promise.all(Array.from({ length: 12 }, () => phone(one)));
  const id = await anna.channels.create({ ...about, old: false });
  const link = linkOf(anna, id);
  await Promise.all(readers.map((r) => r.channels.follow(link)));
  await settle(anna);
  await Promise.all(readers.map((r) => r.channels.look()));
  assert.equal(anna.channels.own()[0].readers.length, 12);

  // The relay is away for every other packet: what did not go waits, and goes later.
  anna.net.fail = (n) => n % 2 === 0;
  await anna.channels.post(id, 'To all');
  await anna.channels.flush();
  assert.ok(anna.channels.own()[0].due > 0);
  anna.net.fail = null;
  await anna.channels.flush();
  assert.ok(anna.channels.own()[0].due > 0, 'one that failed rests first');
  await anna.channels.flush(Date.now() + 60_000);
  assert.equal(anna.channels.own()[0].due, 0);

  // Erevos stopped after packets left and before it kept that they did: they go twice, and count once.
  await anna.channels.post(id, 'Twice');
  const kept = { data: anna.data, posts: anna.posts };
  await anna.channels.flush();
  await anna.reopen({ data: { ...anna.data, own: anna.data.own.map((c, i) => ({ ...c, readers: c.readers.map((r, j) => ({ ...r, due: kept.data.own[i].readers[j].due })) })) }, posts: anna.posts });
  await anna.channels.flush();
  await Promise.all(readers.map((r) => r.channels.look()));
  for (const r of readers) assert.deepEqual(texts(r, id).sort(), ['To all', 'Twice']);

  // The channel ends: each is told, and its queues go.
  const door = anna.data.own[0].door;
  await anna.channels.end(id);
  await anna.channels.flush();
  await Promise.all(readers.map((r) => r.channels.look()));
  for (const r of readers) assert.equal(r.channels.followed(id)?.state, 'ended');
  assert.equal(anna.data.own.length, 0);
  await assert.rejects(anna.net.take(door), (error) => isQueueNotFound(error));
});

test('a backup put back, on either side, starts anew and loses no post', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(two)]);
  const id = await anna.channels.create(about);
  await nikos.channels.follow(linkOf(anna, id));
  await settle(anna, nikos);
  const old = { nikos: { data: nikos.data, posts: nikos.posts }, anna: { data: anna.data, posts: anna.posts } };
  const first = await anna.channels.post(id, 'First');
  await settle(anna, nikos);
  await nikos.channels.react(id, first, '👍');
  await settle(nikos, anna);

  await nikos.reopen(old.nikos, 'b'.repeat(32));
  assert.equal(nikos.data.follows[0].c, '');
  await settle(nikos, anna, nikos);
  await anna.channels.post(id, 'Second');
  await settle(anna, nikos);
  assert.deepEqual(texts(nikos, id), ['Second', 'First']);

  await anna.reopen(old.anna, 'c'.repeat(32));
  await settle(anna, nikos, anna);
  await anna.channels.post(id, 'Third');
  await settle(anna, nikos);
  assert.equal(texts(nikos, id)[0], 'Third');
  await nikos.channels.react(id, nikos.wall.posts()[0].id, '👍');
  await settle(nikos, anna);
  assert.equal(Object.keys(anna.wall.posts()[0].reacts!).length, 1);
});

test('a queue the relay lost is made again, and its other side hears', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(one)]);
  const id = await anna.channels.create(about);
  await nikos.channels.follow(linkOf(anna, id));
  await settle(anna, nikos);
  await nikos.net.close(nikos.data.follows[0].queue);
  await settle(nikos, anna);
  await anna.channels.post(id, 'To the new queue');
  await settle(anna, nikos);
  assert.deepEqual(texts(nikos, id), ['To the new queue']);
  await anna.net.close(anna.data.own[0].desk);
  await settle(anna, nikos);
  const post = nikos.wall.posts()[0];
  await nikos.channels.react(id, post.id, '👍');
  await settle(nikos, anna);
  assert.equal(Object.keys(anna.wall.posts()[0].reacts!).length, 1);
});

test('a reader whose queue went while it was away is let back in, heard, and one taken out is not', live, async () => {
  const [anna, nikos, eve] = await Promise.all([phone(one), phone(one), phone(one)]);
  const id = await anna.channels.create({ ...about, asks: true });
  await nikos.channels.follow(linkOf(anna, id), 'Nikos');
  await settle(anna);
  // His queue goes before he is let in: what he says later is still his.
  await nikos.net.close(nikos.data.follows[0].queue);
  await settle(nikos, anna);
  assert.equal(anna.channels.own()[0].waiting.length, 1);
  const { who } = anna.channels.own()[0].waiting[0];
  await anna.channels.answer(id, who, true);
  await settle(anna, nikos);
  const first = await anna.channels.post(id, 'First');
  await settle(anna, nikos);
  await nikos.channels.react(id, first, '👍');
  await settle(nikos, anna);
  assert.deepEqual(anna.wall.find(fromOwn(id), first)?.reacts, { [who]: '👍' });

  // And again after the channel wrote to a queue that was gone: he is no reader until he is back.
  await nikos.net.close(nikos.data.follows[0].queue);
  const second = await anna.channels.post(id, 'Second');
  await settle(anna);
  assert.equal(anna.channels.own()[0].readers.length, 0);
  await settle(nikos, anna, nikos);
  assert.deepEqual(anna.channels.own()[0].readers.map((r) => [r.who, r.name]), [[who, 'Nikos']]);
  assert.deepEqual(anna.channels.own()[0].waiting, []);
  assert.deepEqual(texts(nikos, id), ['Second', 'First']);
  await nikos.channels.react(id, second, '❤️');
  await settle(nikos, anna);
  assert.deepEqual(anna.wall.find(fromOwn(id), second)?.reacts, { [who]: '❤️' });

  // Taken out, a new queue does not bring him back.
  await anna.channels.remove(id, who);
  await nikos.net.close(nikos.data.follows[0].queue);
  await settle(nikos, anna);
  assert.deepEqual([anna.channels.own()[0].readers, anna.channels.own()[0].waiting], [[], []]);

  // Nor does one come in by the readers' queue who was never let in.
  const desk = anna.data.own[0].desk;
  await eve.channels.follow({ ...linkOf(anna, id), door: { relay: desk.relay, relayKey: desk.relayKey, key: desk.key, sender: desk.sender } });
  await settle(eve, anna);
  assert.deepEqual([anna.channels.own()[0].readers, anna.channels.own()[0].waiting], [[], []]);
});

test('two spaces look at their channels on connections of their own', live, async () => {
  const own = { url: two };
  const place = async () => ({ own, sends: own, relayKey: toBase64Url((await relayKey(own))!) });
  const [a, b] = [relayChannels(place, 0), relayChannels(place, 1)];
  const queue = { ...(await a.open()), secret: '', key: '' };
  dropKeptLines();
  await a.waiting([queue]);
  const one = keptLineCount();
  await a.waiting([queue]);
  assert.equal(keptLineCount(), one);
  await b.waiting([queue]);
  assert.equal(keptLineCount(), one + 1);
});

test('what does not read is let go of, and a full channel says so', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(one)]);
  const id = await anna.channels.create(about);
  const link = linkOf(anna, id);
  const own = { url: one };
  for (let i = 0; i < 3; i++) await sendMessage(own, fromHex(link.door.sender), new Uint8Array(200).fill(i));
  const r = { who: '', at: link.door, name: '', since: 1, c: '', proof: '0'.repeat(32), due: [], nudged: Date.now() };
  const many = Array.from({ length: MAX_READERS }, (_, i) => ({ ...r, who: i.toString(16).padStart(48, '0'), at: { ...r.at, sender: i.toString(16).padStart(48, '0') }, proof: i.toString(16).padStart(32, '0') }));
  await anna.reopen({ data: { ...anna.data, own: anna.data.own.map((c) => ({ ...c, readers: many })) }, posts: anna.posts });
  await nikos.channels.follow(link);
  await settle(anna, nikos);
  assert.equal(nikos.channels.followed(id)?.state, 'full');
  assert.equal(anna.channels.own()[0].readers.length, MAX_READERS);
});

test('channels and posts are kept, and read back as they were', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(one)]);
  const id = await anna.channels.create(about);
  await nikos.channels.follow(linkOf(anna, id));
  await settle(anna, nikos);
  await anna.channels.post(id, 'Kept');
  await settle(anna, nikos);
  const key = new Uint8Array(32).fill(7);
  // A reader with a new queue, one whose queue went, and a word held back from a contact.
  const [c] = anna.data.own;
  const past = [{ who: 'd'.repeat(48), name: 'Eve', since: 5, proof: 'e'.repeat(32) }];
  anna.data = { ...anna.data, own: [{ ...c, past, readers: c.readers.map((r) => ({ ...r, by: 'f'.repeat(48) })) }] };
  anna.posts = { ...anna.posts, out: [{ to: 'a'.repeat(64), item: { t: 'got', ids: ['b'.repeat(32)] }, mark: 'held' }] };
  for (const p of [anna, nikos]) {
    await saveChannelsData(0, key, p.data);
    await saveWallData(0, key, p.posts);
    assert.deepEqual(JSON.parse(JSON.stringify(await loadChannelsData(0, key))), JSON.parse(JSON.stringify(p.data)));
    assert.deepEqual(JSON.parse(JSON.stringify(await loadWallData(0, key))), JSON.parse(JSON.stringify(p.posts)));
  }
});
