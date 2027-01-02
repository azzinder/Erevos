// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Public channels (lib/public-channels.ts, docs/channels.md): phones with the real core built to
// WebAssembly by checks/build-core.mjs, each on one of two real relays (crates/erevos-relay) that
// keep them. What one writes is found in the catalogue and read by anyone, and once; the relay can
// change nothing of it; cut off anywhere, sending goes on. Skipped, with a note, without the core or
// the relay.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

import { ready, relayNote, startRelay, stopRelay } from './real-relay';
import { deleteChunk, fromHex, getChunk, lookAtPublic, NoChannelsError, RelaySession, relayKey } from '../lib/relay';
import { bytesSource, dropFile, sendFile } from '../lib/attachments';
import { setCore, type Core } from '../lib/core';
import { fromBase64, setBase64, toBase64Url, utf8Encode } from '../lib/crypto';
import { setLang } from '../lib/i18n';
import { findChannels, PublicChannels, readHead, readPost, signedBy, type Listed } from '../lib/public-channels';
import { forgetWallPosts, onWallPosts, wallPostCame } from '../lib/wall-notices';
import { fromChannel, fromOwn, Wall } from '../lib/wall';
import { parsePublicLink } from '../lib/wall-items';
import { EMPTY_PUBLIC, loadPublicChannels, savePublicChannels, type PublicChannelsData } from '../lock/public-channels-data';
import { EMPTY_WALL, type WallData } from '../lock/wall-data';

setBase64({ encode: (bytes) => Buffer.from(bytes).toString('base64'), decode: (text) => new Uint8Array(Buffer.from(text, 'base64')) });
setLang('en');

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
if (existsSync(built)) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the public channel checks: build the core first with node checks/build-core.mjs');
}
relayNote('the public channel checks');
const live = { skip: !existsSync(built) || !ready };

const folders: string[] = [];
after(() => folders.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
const binary = new URL('../../target/debug/erevos-relay', import.meta.url).pathname;

/** A relay that keeps public channels, with its folder, its settings set before it starts. */
async function relayWith(...settings: string[]): Promise<{ url: string; dir: string }> {
  const dir = mkdtempSync(join(tmpdir(), 'erevos-channels-'));
  folders.push(dir);
  if (settings.length > 0) execFileSync(binary, ['channels', 'set', ...settings], { env: { ...process.env, EREVOS_RELAY_CHANNELS: dir }, stdio: 'ignore' });
  return { url: await startRelay(true, '', false, { EREVOS_RELAY_CHANNELS: dir }), dir };
}

let one = '';
let two = '';
before(async () => {
  if (!ready) return;
  [one, two] = await Promise.all([relayWith('on=1').then((r) => r.url), startRelay(true)]);
});

type Phone = { channels: PublicChannels; wall: Wall; data: PublicChannelsData; posts: WallData; url: string; reopen(): void; saved: ((data: PublicChannelsData) => void) | null };

async function phone(url: string): Promise<Phone> {
  const it = { data: EMPTY_PUBLIC, posts: EMPTY_WALL, url, saved: null } as unknown as Phone;
  const keys = new Map<string, string>();
  it.reopen = () => {
    it.channels?.close();
    it.wall?.close();
    it.wall = new Wall(it.posts, async (next) => void (it.posts = next));
    it.channels = new PublicChannels(
      it.data,
      async (next) => {
        it.saved?.(next);
        it.data = JSON.parse(JSON.stringify(next)) as PublicChannelsData;
      },
      it.wall,
      {
        own: async () => {
          if (!keys.has(it.url)) keys.set(it.url, toBase64Url((await relayKey({ url: it.url }).catch(() => null)) ?? new Uint8Array(32)));
          return { relay: { url: it.url }, relayKey: keys.get(it.url)! };
        },
        lift: async (up) => dropFile({ url: it.url }, { relay: up.relay, ids: up.drop ?? up.ids }),
      },
    );
  };
  it.reopen();
  return it;
}

const about = { name: 'Σύλλογος Ποταμιάς', about: 'Ό,τι γίνεται στο χωριό', picture: '', topic: 'clubs', lang: 'el' };
const linkOf = (p: Phone, id: string) => parsePublicLink(p.channels.own().find((c) => c.id === id)!.link)!;
const texts = (p: Phone, id: string) => p.wall.of(fromChannel(id)).map((x) => x.text);

test('a public channel: made, found in the catalogue, read from another relay too', live, async () => {
  const [anna, nikos, maria] = await Promise.all([phone(one), phone(one), phone(two)]);
  const id = await anna.channels.create(about);
  assert.equal((await nikos.channels.catalogue()).length, 0, 'with no post it is not in the catalogue');
  const now = Date.now();
  await anna.channels.post(id, 'Πρώτο', [], now - 2000);
  await anna.channels.post(id, 'Δεύτερο', [], now - 1000);
  await anna.channels.flush();
  const [found] = await nikos.channels.catalogue();
  assert.deepEqual([found.id, found.name, found.topic, found.lang], [id, about.name, 'clubs', 'el']);
  // Asked again with nothing changed, it is the same list.
  assert.equal(await nikos.channels.catalogue(), await nikos.channels.catalogue());

  const seen = await nikos.channels.preview(await nikos.channels.linkOf(found));
  assert.deepEqual(seen.posts.map((p) => p.text), ['Δεύτερο', 'Πρώτο']);
  assert.equal(nikos.wall.posts().length, 0);

  await nikos.channels.follow(await nikos.channels.linkOf(found));
  // From a relay with no public channels of its own, by its link, asked through that relay.
  await assert.rejects(maria.channels.catalogue(), NoChannelsError);
  await maria.channels.follow(linkOf(anna, id));
  for (const reader of [nikos, maria]) {
    assert.deepEqual(texts(reader, id), ['Δεύτερο', 'Πρώτο']);
    assert.equal(reader.wall.fresh(), 0, 'what was written before is not new');
  }
  const heard: string[] = [];
  maria.channels.onPost((_, post) => heard.push(post.text));
  await anna.channels.post(id, 'Τρίτο');
  await anna.channels.flush();
  for (const reader of [nikos, maria]) {
    await reader.channels.look();
    await reader.channels.look();
    assert.deepEqual(texts(reader, id), ['Τρίτο', 'Δεύτερο', 'Πρώτο']);
    assert.equal(reader.wall.fresh(), 1);
  }
  assert.deepEqual(heard, ['Τρίτο']);

  // The writer hears about how many read it, each once.
  await anna.channels.look(Date.now() + 7 * 3600_000);
  assert.equal(anna.channels.own()[0].readers, 2);
  await assert.rejects(anna.channels.follow(linkOf(anna, id)), /your own/);
});

test('what was changed and deleted is so for its readers; a channel that ended says so', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(one)]);
  const id = await anna.channels.create(about);
  const a = await anna.channels.post(id, 'with a mistke');
  const b = await anna.channels.post(id, 'regretted');
  await anna.channels.flush();
  await nikos.channels.follow(linkOf(anna, id));
  await anna.channels.edit(id, a, 'with no mistake');
  await anna.channels.unpost(id, b);
  await anna.channels.change(id, { ...about, name: 'New name' });
  await anna.channels.flush();
  await nikos.channels.look(Date.now() + 25 * 3600_000);
  assert.deepEqual(texts(nikos, id), ['with no mistake']);
  assert.ok(nikos.wall.of(fromChannel(id))[0].edited);
  assert.equal(nikos.channels.followed(id)?.name, 'New name');

  await anna.channels.end(id);
  assert.equal(anna.data.own.length, 0);
  await nikos.channels.look();
  assert.equal(nikos.channels.followed(id)?.state, 'gone');
  assert.deepEqual(texts(nikos, id), ['with no mistake'], 'what was read stays until it is left');
  assert.ok(!(await nikos.channels.catalogue()).some((r) => r.id === id));
  await nikos.channels.leave(id);
  assert.equal(nikos.wall.posts().length, 0);
});

test('deleting goes though the clock was ahead as it was written', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(one)]);
  const id = await anna.channels.create(about);
  const a = await anna.channels.post(id, 'from tomorrow', [], Date.now() + 3600_000);
  await anna.channels.post(id, 'stays');
  await anna.channels.flush();
  await anna.channels.unpost(id, a);
  await anna.channels.flush();
  assert.equal(anna.channels.due(), false);
  await nikos.channels.follow(linkOf(anna, id));
  assert.deepEqual(texts(nikos, id), ['stays']);
});

test('the relay can change nothing: what is not signed by the channel, or is older, is not taken', live, async () => {
  const anna = await phone(one);
  const id = await anna.channels.create(about);
  const other = await anna.channels.create({ ...about, name: 'Other' });
  const keys = fromBase64(anna.data.own.find((c) => c.id === id)!.keys);
  const sign = (of: string, context: 'head' | 'post', body: object) =>
    (anna.channels as unknown as { sign(c: object, context: string, body: Uint8Array): Promise<{ signatures: Uint8Array; body: Uint8Array }> }).sign(anna.data.own.find((c) => c.id === of)!, context, utf8Encode(JSON.stringify(body)));
  const body = { v: 1, c: id, id: 'ab'.repeat(16), rev: 5, at: 5, text: 'mine', files: [] };
  const good = await sign(id, 'post', body);
  assert.ok(await readPost(id, keys, good));
  const changed = { ...good, body: utf8Encode(JSON.stringify({ ...body, text: 'not mine' })) };
  assert.equal(await readPost(id, keys, changed), null);
  assert.equal(await readPost(id, keys, await sign(other, 'post', body)), null);
  // One of the two signatures is not enough.
  for (const at of [3, 100]) {
    const signatures = good.signatures.slice();
    signatures[at] ^= 1;
    assert.equal(await signedBy(keys, 'post', { ...good, signatures }), false);
  }
  // A head is no post, and another channel's keys are not this one's.
  const head = await sign(id, 'head', { v: 1, c: id, rev: 9, ...about });
  assert.ok(await readHead(id, { keys, head }));
  assert.equal(await readPost(id, keys, head), null);
  assert.equal(await readHead(other, { keys, head }), null);
  // A head that names this channel, signed well with keys that are not its own; and its own keys with no good signature.
  const theirs = fromBase64(anna.data.own.find((c) => c.id === other)!.keys);
  assert.equal(await readHead(id, { keys: theirs, head: await sign(other, 'head', { v: 1, c: id, rev: 9, ...about }) }), null);
  assert.equal(await readHead(id, { keys, head: { ...head, body: utf8Encode(JSON.stringify({ v: 1, c: id, rev: 9, ...about, name: 'Not it' })) } }), null);
});

test('what a channel said of itself before is not taken back, should the relay give it', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(one)]);
  const id = await anna.channels.create(about);
  await anna.channels.post(id, 'one');
  await anna.channels.flush();
  await nikos.channels.follow(linkOf(anna, id));
  // As if he had a later one already.
  nikos.data = { ...nikos.data, follows: nikos.data.follows.map((f) => ({ ...f, name: 'Later', rev: f.rev + 1000 })) };
  nikos.reopen();
  await nikos.channels.look(Date.now() + 25 * 3600_000);
  assert.equal(nikos.channels.followed(id)?.name, 'Later');
});

test('while the catalogue is searched no picture is asked for, so the relay does not hear what was found', live, async () => {
  const [anna, nikos] = await Promise.all([phone(one), phone(one)]);
  const picture = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');
  const id = await anna.channels.create({ ...about, picture });
  await anna.channels.flush();
  const { url } = nikos;
  // Nothing answers there: what is asked fails.
  nikos.url = 'ws://127.0.0.1:1';
  assert.equal(await nikos.channels.pictureOf(id, true), '');
  await assert.rejects(nikos.channels.pictureOf(id));
  nikos.url = url;
  const seen = await nikos.channels.pictureOf(id);
  assert.equal(seen, picture);
  assert.equal(await nikos.channels.pictureOf(id, true), seen, 'one shown before stays');
  assert.match(readFileSync(new URL('../app/channels.tsx', import.meta.url), 'utf8'), /looking=\{!!words\.trim\(\) \|\| !!topic\}[\s\S]*pictureOf\(row\.id, looking\)/);
});

test('cut off anywhere, or off for a while, what was written goes once', live, async () => {
  const relay = await relayWith('on=1');
  const anna = await phone('ws://127.0.0.1:1');
  // Nothing answers: the channel is kept, and is made there later.
  const id = await anna.channels.create(about);
  assert.equal(anna.channels.own()[0].onServer, false);
  const a = await anna.channels.post(id, 'one');
  await anna.channels.flush();
  assert.ok(anna.channels.waiting(id, a)?.why);
  anna.data = { ...anna.data, own: anna.data.own.map((c) => ({ ...c, relay: relay.url })) };
  anna.url = relay.url;
  // Erevos stops after the relay took each part and before that is kept.
  for (let i = 0; i < 4; i++) {
    anna.reopen();
    const was = anna.data;
    await anna.channels.flush();
    if (i < 3) anna.data = was;
  }
  assert.equal(anna.channels.due(), false);
  const nikos = await phone(relay.url);
  await nikos.channels.follow(linkOf(anna, id));
  assert.deepEqual(texts(nikos, id), ['one']);
  assert.equal(nikos.channels.followed(id)?.older, false);

  // The reader stops after the posts are kept and before how far it read is.
  await anna.channels.post(id, 'two');
  await anna.channels.flush();
  const before = nikos.data;
  await nikos.channels.look();
  nikos.data = before;
  nikos.reopen();
  await nikos.channels.look();
  assert.deepEqual(texts(nikos, id), ['two', 'one']);

  // The relay goes away: what is here stays, and looking fails, to be tried again.
  await stopRelay(relay.url);
  await assert.rejects(nikos.channels.look());
  assert.equal(nikos.channels.followed(id)?.state, 'in');
});

test('a relay that lost the channel is given it again, with its last posts', live, async () => {
  const [was, now] = await Promise.all([relayWith('on=1'), relayWith('on=1')]);
  const anna = await phone(was.url);
  const id = await anna.channels.create(about);
  await anna.channels.post(id, 'one', [], Date.now() - 1000);
  await anna.channels.flush();
  anna.data = { ...anna.data, own: anna.data.own.map((c) => ({ ...c, relay: now.url })) };
  anna.url = now.url;
  anna.reopen();
  await anna.channels.post(id, 'two');
  await anna.channels.flush();
  assert.equal(anna.channels.due(), false);
  const nikos = await phone(now.url);
  await nikos.channels.follow(linkOf(anna, id));
  assert.deepEqual(texts(nikos, id), ['two', 'one']);
});

test('the relay says no: nothing is left of the channel, and why is said', live, async () => {
  const [off, full] = await Promise.all([relayWith(), relayWith('on=1', 'channels=1', 'posts=1')]);
  const [anna, nikos, old] = await Promise.all([phone(off.url), phone(full.url), phone(two)]);
  await assert.rejects(anna.channels.create(about), NoChannelsError);
  await assert.rejects(old.channels.create(about), NoChannelsError);
  assert.deepEqual([anna.data.own, old.data.own], [[], []]);
  const id = await nikos.channels.create(about);
  await assert.rejects(nikos.channels.create(about), /no more public channels/);
  assert.equal(nikos.data.own.length, 1);
  // More posts than a day takes: the rest wait, and go the day after.
  await nikos.channels.post(id, 'one');
  const b = await nikos.channels.post(id, 'two');
  await nikos.channels.flush();
  assert.match(nikos.channels.waiting(id, b)?.why ?? '', /tomorrow/);
});

test('a relay that cannot keep channels where it would runs without them', live, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'erevos-channels-'));
  folders.push(dir);
  // A file where the folder would be: as unwritable as /etc is for the service, whoever runs this.
  writeFileSync(join(dir, 'taken'), '');
  const url = await startRelay(true, '', false, { EREVOS_RELAY_CHANNELS: join(dir, 'taken', 'channels') });
  assert.ok(await relayKey({ url }));
  await assert.rejects((await phone(url)).channels.catalogue(), NoChannelsError);
});

test('the operator takes a channel off: its writer and its readers hear of it', live, async () => {
  const relay = await relayWith('on=1');
  const [anna, nikos] = await Promise.all([phone(relay.url), phone(relay.url)]);
  const id = await anna.channels.create(about);
  await anna.channels.post(id, 'one');
  await anna.channels.flush();
  await nikos.channels.follow(linkOf(anna, id));
  const post = nikos.wall.posts()[0];
  await nikos.channels.report({ id, relay: relay.url }, post.id, 'spam', 'ψέματα '.repeat(200));
  const tool = (...args: string[]) => execFileSync(binary, ['channels', ...args], { env: { ...process.env, EREVOS_RELAY_CHANNELS: relay.dir }, encoding: 'utf8' });
  const listed = JSON.parse(tool().split('\n').find((l) => l.startsWith('{'))!) as { reports: number; why: Record<string, number> };
  assert.deepEqual([listed.reports, listed.why], [1, { 1: 1 }]);
  tool('remove', id);
  // It looks at its orders once a minute: started again, at once.
  await stopRelay(relay.url);
  anna.url = nikos.url = await startRelay(true, '', false, { EREVOS_RELAY_CHANNELS: relay.dir });
  for (const p of [anna, nikos]) {
    p.data = JSON.parse(JSON.stringify(p.data).replaceAll(relay.url, p.url)) as PublicChannelsData;
    p.reopen();
  }
  await nikos.channels.look();
  assert.equal(nikos.channels.followed(id)?.state, 'removed');
  await anna.channels.look(Date.now() + 7 * 3600_000);
  assert.equal(anna.channels.own()[0].removed, true);
  await assert.rejects(anna.channels.post(id, 'more'), /took this channel off/);
  await anna.channels.end(id);
  assert.equal(anna.data.own.length, 0);
});

test('a public post’s photo is deleted only by who put it', live, async () => {
  const own = { url: one };
  const { offer, drop } = await sendFile(own, bytesSource(new Uint8Array(5000).fill(7)), { name: 'a.jpg', mime: 'image/jpeg', kind: 'photo' }, undefined, Date.now());
  assert.notEqual(drop, offer.ids);
  const session = await RelaySession.open(own, true);
  assert.equal(await deleteChunk(session, fromHex(offer.ids.slice(0, 48))), false);
  assert.ok(await getChunk(session, fromHex(offer.ids.slice(0, 48))));
  session.close();
  const anna = await phone(one);
  const id = await anna.channels.create(about);
  const post = await anna.channels.post(id, '', [{ ref: { id: 'cd'.repeat(16), key: offer.key, chunk: offer.chunk, count: 1, name: 'a.jpg', mime: 'image/jpeg', kind: 'photo', size: 5000 }, offer, drop }]);
  await anna.channels.flush();
  const nikos = await phone(one);
  await nikos.channels.follow(linkOf(anna, id));
  assert.equal(nikos.wall.posts()[0].files[0].from?.ids, offer.ids);
  await anna.channels.unpost(id, post);
  const again = await RelaySession.open(own, true);
  assert.equal(await getChunk(again, fromHex(offer.ids.slice(0, 48))), null);
  again.close();
  assert.equal(anna.wall.find(fromOwn(id), post), undefined);
});

test('many posts: the last come first, older ones as they are asked for, new ones page by page', live, async () => {
  const relay = await relayWith('on=1', 'posts=100');
  const [anna, nikos] = await Promise.all([phone(relay.url), phone(relay.url)]);
  const id = await anna.channels.create(about);
  const start = Date.now() - 100_000;
  for (let i = 1; i <= 45; i++) await anna.channels.post(id, `n${i}`, [], start + i);
  await anna.channels.flush();
  await nikos.channels.follow(linkOf(anna, id));
  assert.deepEqual([texts(nikos, id).length, texts(nikos, id)[0], nikos.channels.followed(id)?.older], [20, 'n45', true]);
  await nikos.channels.takeOlder(id);
  await nikos.channels.takeOlder(id);
  assert.deepEqual([texts(nikos, id).length, texts(nikos, id).at(-1), nikos.channels.followed(id)?.older], [45, 'n1', false]);
  for (let i = 46; i <= 75; i++) await anna.channels.post(id, `n${i}`, [], start + i);
  await anna.channels.flush();
  await nikos.channels.look();
  assert.equal(texts(nikos, id).length, 75);
  assert.equal(nikos.wall.fresh(), 30);
});

test('taken off the relay with the rest, a channel is made there anew if the space starts again', live, async () => {
  const anna = await phone(one);
  const id = await anna.channels.create(about);
  await anna.channels.post(id, 'one');
  await anna.channels.flush();
  assert.deepEqual(await anna.channels.offRelays(), { done: 1, gone: 0, failed: 0 });
  await assert.rejects(anna.channels.preview(linkOf(anna, id)), /no such channel/);
  assert.equal(anna.wall.posts().length, 1, 'this phone keeps what it has');
  await anna.channels.flush();
  assert.deepEqual((await anna.channels.preview(linkOf(anna, id))).posts.map((p) => p.text), ['one']);
});

test('the same backup on two phones: the later word stands', live, async () => {
  const [anna, twin] = await Promise.all([phone(one), phone(one)]);
  const id = await anna.channels.create(about);
  twin.data = JSON.parse(JSON.stringify(anna.data)) as PublicChannelsData;
  twin.reopen();
  await anna.channels.change(id, { ...about, name: 'Second' });
  await anna.channels.flush();
  await twin.channels.look(Date.now() + 7 * 3600_000);
  assert.equal(twin.channels.own()[0].name, 'Second', 'said again, it takes what the relay has');
  await anna.channels.change(id, { ...about, name: 'Third' });
  await anna.channels.flush();
  await twin.channels.change(id, { ...about, name: 'Fourth' }, 5);
  await twin.channels.flush();
  assert.equal((await anna.channels.preview(linkOf(anna, id))).name, 'Fourth');
});

test('the catalogue is searched on the phone: every word, with or without accents, names first', () => {
  const row = (name: string, about: string, topic = '', last = 0): Listed => ({ id: name, name, about, topic, lang: 'el', picture: false, rev: 0, last });
  const rows = [row('Ειδήσεις Νάξου', 'Κάθε πρωί', 'news', 5), row('Καφενείο', 'Τα νέα της Νάξου', 'local', 9), row('Ποδηλάτες', 'Βόλτες', 'clubs', 7)];
  assert.deepEqual(findChannels(rows, 'ναξου').map((r) => r.name), ['Ειδήσεις Νάξου', 'Καφενείο']);
  assert.deepEqual(findChannels(rows, 'ΝΈΑΣ').length, 0);
  assert.deepEqual(findChannels(rows, '').map((r) => r.name), ['Καφενείο', 'Ποδηλάτες', 'Ειδήσεις Νάξου']);
  assert.deepEqual(findChannels(rows, '', 'clubs').map((r) => r.name), ['Ποδηλάτες']);
});

test('what is kept is read back as it was, and nothing odd with it', async () => {
  const key = new Uint8Array(32).fill(9) as never;
  const own = { id: 'a'.repeat(64), account: 'AAAA', keys: 'AAAA', relay: 'wss://r.example', relayKey: '', at: 1, rev: 2, said: 3, readers: 4, due: ['head', `p${'1'.repeat(32)}`, `g${'2'.repeat(32)}`], ...about };
  const follow = { ...about, id: 'b'.repeat(64), keys: 'AAAA', relay: 'wss://r.example', relayKey: '', at: 1, rev: 2, asked: 3, after: 7, first: 2, older: true, begun: true, state: 'in' as const, notify: true, mark: { day: 3, n: '0'.repeat(16) } };
  await savePublicChannels(0, key, { own: [own, { ...own, id: 'nope' }], follows: [follow, { ...follow, relay: 'http://x' }] });
  assert.deepEqual(await loadPublicChannels(0, key), { own: [own], follows: [follow] });
});

test('a look asks of many at once, and says which are not there', live, async () => {
  const anna = await phone(one);
  const id = await anna.channels.create(about);
  await anna.channels.post(id, 'one');
  await anna.channels.flush();
  assert.deepEqual(await lookAtPublic({ url: one }, one, [{ id: new Uint8Array(Buffer.from(id, 'hex')), after: 0, mark: 0n }, { id: new Uint8Array(32), after: 0, mark: 0n }]), ['new', 'gone']);
});

test('only a channel asked to tell makes a notice, and several posts that come together make one', async () => {
  const told: number[] = [];
  const stop = onWallPosts((times) => told.push(times));
  const wait = () => new Promise((done) => setTimeout(done, 700));
  wallPostCame({ notify: false });
  wallPostCame(undefined);
  await wait();
  assert.deepEqual(told, []);
  for (let n = 0; n < 3; n++) wallPostCame({ notify: true });
  await wait();
  assert.deepEqual(told, [3]);
  // The space closed before it was told: nothing is, then or later.
  wallPostCame({ notify: true });
  forgetWallPosts();
  await wait();
  stop();
  wallPostCame({ notify: true });
  await wait();
  assert.deepEqual(told, [3]);
});
