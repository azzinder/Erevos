// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Posts for one's own contacts (lib/people-posts.ts, docs/channels.md): who gets one, that it comes
// once however often it is sent, what comes back and to whom, and that a server that does not
// answer, or Erevos stopping in the middle, loses nothing and sends nothing twice.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ChannelNet } from '../lib/channels';
import { Channels } from '../lib/channels';
import { setLang } from '../lib/i18n';
import { DAY, PeoplePosts, type Audience } from '../lib/people-posts';
import { fromChannel, fromPerson, ME, Wall } from '../lib/wall';
import { postsTo } from '../lib/space-channels';
import { lookAtPosts } from '../lib/wall-look';
import { decodeItem, encodeItem, type WallItem } from '../lib/wall-items';
import { EMPTY_CHANNELS, type ChannelsData } from '../lock/channels-data';
import { EMPTY_WALL, type WallData } from '../lock/wall-data';

setLang('en');

const all: Audience = { all: true, lists: [], people: [] };
const only = (...people: string[]): Audience => ({ all: false, lists: [], people });

type Phone = { id: string; posts: PeoplePosts; wall: Wall; kept: () => WallData; people: string[]; hides: Set<string>; sent: { to: string; item: WallItem }[]; fail: ((to: string) => boolean) | null; reopen(): void; deliver(to: string): Promise<void> };

/** Phones that know each other; what one sends waits for the other until it is delivered. */
function phones<const Names extends readonly string[]>(...names: Names): { [K in Names[number]]: Phone } & { settle(now?: number): Promise<void> } {
  const made: Record<string, Phone> = {};
  for (const id of names) {
    let data: ChannelsData = EMPTY_CHANNELS;
    let posts: WallData = EMPTY_WALL;
    const it = { id, people: names.filter((n) => n !== id), hides: new Set(), sent: [], fail: null, kept: () => posts } as unknown as Phone;
    it.reopen = () => {
      it.posts?.close();
      it.wall?.close();
      posts = JSON.parse(JSON.stringify(posts)) as WallData;
      it.wall = new Wall(posts, async (next) => void (posts = next));
      const channels = new Channels(data, async (next) => void (data = next), it.wall, {} as ChannelNet);
      it.posts = new PeoplePosts(it.wall, channels, {
        people: async () => it.people,
        hides: async (who) => it.hides.has(who),
        lift: async () => undefined,
        send: async (to, item) => {
          if (it.fail?.(to)) throw new Error('off');
          // As it goes over the wire.
          it.sent.push({ to, item: decodeItem(encodeItem(item))! });
        },
      });
    };
    it.deliver = async (to) => {
      const mine = it.sent.filter((s) => s.to === to);
      it.sent = it.sent.filter((s) => s.to !== to);
      for (const s of mine) await made[to].posts.take(id, s.item);
    };
    it.reopen();
    made[id] = it;
  }
  const settle = async (now = Date.now()) => {
    for (let i = 0; i < 4; i++) {
      for (const p of Object.values(made)) await p.posts.flush(now);
      for (const p of Object.values(made)) for (const to of names) await p.deliver(to);
    }
  };
  return { ...made, settle } as never;
}
const texts = (p: Phone, from: string) => p.wall.of(fromPerson(from)).map((x) => x.text);

test('it goes to those chosen, and to no one else', async () => {
  const { anna, ben, cleo, dan, settle } = phones('anna', 'ben', 'cleo', 'dan');
  const family = await anna.posts.setList('Family', ['ben', 'cleo']);
  const id = await anna.posts.post('For the family', [], { all: false, lists: [family], people: ['cleo'] });
  await settle();
  assert.deepEqual([texts(ben, 'anna'), texts(cleo, 'anna'), texts(dan, 'anna')], [['For the family'], ['For the family'], []]);
  assert.deepEqual(anna.wall.find(ME, id)?.to, { ben: 'got', cleo: 'got' });
  // Neither the list nor who else got it is in what came.
  const came = JSON.stringify(ben.kept());
  assert.ok(!came.includes('Family') && !came.includes('cleo'));
  await anna.posts.post('For all', [], all);
  await settle();
  assert.deepEqual(texts(dan, 'anna'), ['For all']);
  await assert.rejects(anna.posts.post('For no one', [], only()), /Choose who/);
  await assert.rejects(anna.posts.post('   ', [], all), /Write something/);
});

test('an answer and a reaction go to the writer alone, and the writer answers one', async () => {
  const { anna, ben, cleo, settle } = phones('anna', 'ben', 'cleo');
  const id = await anna.posts.post('Hello', [], all);
  await settle();
  await ben.posts.say(fromPerson('anna'), id, 'Hi from Ben');
  await ben.posts.react('anna', id, '❤️');
  await settle();
  const own = anna.wall.find(ME, id)!;
  assert.deepEqual(own.said.map((s) => [s.who, s.text]), [['ben', 'Hi from Ben']]);
  assert.deepEqual(own.reacts, { ben: '❤️' });
  assert.deepEqual(own.seen, ['ben']);
  await anna.posts.say(ME, id, 'Hi Ben', 'ben');
  await settle();
  assert.deepEqual(ben.wall.find(fromPerson('anna'), id)?.said.map((s) => s.text), ['Hi from Ben', 'Hi Ben']);
  assert.deepEqual(cleo.wall.find(fromPerson('anna'), id)?.said, []);
});

test('one it did not go to can say nothing under it, nor delete it', async () => {
  const { anna, ben, cleo, settle } = phones('anna', 'ben', 'cleo');
  const id = await anna.posts.post('For Ben', [], only('ben'));
  await settle();
  await anna.posts.take('cleo', { t: 'say', id, say: 'a'.repeat(32), at: 1, text: 'I see you' });
  await anna.posts.take('cleo', { t: 'react', id, emoji: '👍' });
  await anna.posts.take('cleo', { t: 'seen', ids: [id] });
  await ben.posts.take('cleo', { t: 'gone', id });
  await anna.posts.take('ben', { t: 'gone', id });
  const own = anna.wall.find(ME, id)!;
  assert.deepEqual([own.said, own.reacts, own.seen, own.to], [[], {}, [], { ben: 'got' }]);
  assert.deepEqual(texts(ben, 'anna'), ['For Ben']);
  assert.ok(cleo);
});

test('a server that does not answer: the others get it, and it goes later, once', async () => {
  const { anna, ben, cleo, settle } = phones('anna', 'ben', 'cleo');
  anna.fail = (to) => to === 'ben';
  const id = await anna.posts.post('Hello', [], all);
  await settle();
  assert.deepEqual([texts(ben, 'anna'), texts(cleo, 'anna')], [[], ['Hello']]);
  assert.equal(anna.wall.find(ME, id)?.to?.ben, 'due');
  assert.equal(anna.posts.due(), true);
  anna.fail = null;
  // Not at once again, so that a server that is down is not asked without end.
  await settle();
  assert.deepEqual(texts(ben, 'anna'), []);
  await settle(Date.now() + 3600_000);
  assert.deepEqual([texts(ben, 'anna'), texts(cleo, 'anna')], [['Hello'], ['Hello']]);
  assert.equal(anna.posts.due(), false);
});

test('Erevos stops in the middle: it goes on when opened, and what came twice shows once', async () => {
  const { anna, ben, settle } = phones('anna', 'ben');
  const id = await anna.posts.post('Hello', [], all);
  const before = JSON.parse(JSON.stringify(anna.kept())) as WallData;
  await anna.posts.flush();
  // It went, and that was not kept: the phone still has it as one to send.
  await anna.wall.change(() => before);
  anna.reopen();
  await settle();
  assert.deepEqual(texts(ben, 'anna'), ['Hello']);
  assert.equal(anna.wall.find(ME, id)?.to?.ben, 'got');
  // An answer that comes twice is there once.
  const say: WallItem = { t: 'say', id, say: 'b'.repeat(32), at: 5, text: 'Yes' };
  await anna.posts.take('ben', say);
  await anna.posts.take('ben', say);
  assert.equal(anna.wall.find(ME, id)?.said.length, 1);
});

test('a change that comes late does not take the place of a later one', async () => {
  const wall = new Wall(EMPTY_WALL, async () => undefined);
  const post = (text: string, edited?: number): Extract<WallItem, { t: 'post' }> => ({ t: 'post', id: 'c'.repeat(32), at: 5, text, files: [], ...(edited ? { edited } : {}) });
  await wall.take(fromPerson('ben'), post('first'));
  await wall.take(fromPerson('ben'), post('third', 30));
  await wall.take(fromPerson('ben'), post('second', 20));
  await wall.take(fromPerson('ben'), post('first'));
  assert.deepEqual(wall.all().map((p) => p.text), ['third']);
});

test('deleted: from every phone, also while it is on its way', async () => {
  const { anna, ben, settle } = phones('anna', 'ben');
  const id = await anna.posts.post('Oops', [], all);
  await settle();
  await anna.posts.unpost(id);
  await anna.posts.unpost(id);
  await settle();
  assert.deepEqual(texts(ben, 'anna'), []);

  const second = await anna.posts.post('Oops again', [], all);
  anna.fail = () => {
    anna.fail = null;
    void anna.posts.unpost(second);
    return false;
  };
  await settle();
  assert.equal(anna.wall.find(ME, second), undefined);
  assert.deepEqual(texts(ben, 'anna'), []);
});

test('it goes from both phones after its time, and one that is over is not sent', async () => {
  const { anna, ben, settle } = phones('anna', 'ben');
  await anna.posts.post('A day', [], all, DAY);
  await anna.posts.post('For ever', [], all, 0);
  await settle();
  assert.equal(ben.wall.posts(Date.now()).length, 2);
  for (const p of [anna, ben]) assert.deepEqual(p.wall.posts(Date.now() + DAY + 1).map((x) => x.text), ['For ever']);
  await anna.posts.post('Late', [], all, DAY, Date.now() - 2 * DAY);
  await settle();
  assert.ok(!texts(ben, 'anna').includes('Late'));
});

test('one this space appears offline to hears that a post came and was seen only once written to', async () => {
  const { anna, ben, settle } = phones('anna', 'ben');
  ben.hides.add('anna');
  const first = await anna.posts.post('One', [], all);
  await settle();
  await ben.posts.saw(await ben.wall.see([{ from: fromPerson('anna'), id: first }]));
  await settle();
  const own = (id: string) => [anna.wall.find(ME, id)?.to?.ben, anna.wall.find(ME, id)?.seen];
  assert.deepEqual(own(first), ['sent', []]);
  // Held over a restart, and nothing is tried again and again for it.
  await ben.wall.change((data) => JSON.parse(JSON.stringify(data)) as WallData);
  ben.reopen();
  await settle();
  assert.deepEqual([own(first), ben.posts.due()], [['sent', []], false]);
  // Written to in the chat (lib/e2e.ts onMarksGo): both words go, though this space still appears offline.
  await ben.posts.wrote('anna');
  assert.equal(ben.posts.due(), true);
  await settle();
  assert.deepEqual([own(first), ben.posts.due()], [['got', ['ben']], false]);

  // The next one's are held again, till an answer under it, which is writing to them as well.
  const second = await anna.posts.post('Two', [], all);
  await settle();
  assert.deepEqual(own(second), ['sent', []]);
  await ben.posts.say(fromPerson('anna'), second, 'Hi');
  await settle();
  assert.equal(own(second)[0], 'got');
  const third = await anna.posts.post('Three', [], all);
  await settle();
  assert.deepEqual(own(third), ['sent', []]);
  // And so is a post that goes to them too.
  await ben.posts.post('Mine', [], all);
  await settle();
  assert.deepEqual([own(third)[0], texts(anna, 'ben')], ['got', ['Mine']]);
});

test('who a post may go to: not one who asks to chat still, nor one of a named link; one this space appears offline to, yes', () => {
  const contact = (identity: string, more: object = {}) => ({ identity, request: false, ...more });
  assert.deepEqual(postsTo([contact('ben'), contact('asks', { request: true }), contact('club', { link: '' }), contact('quiet', { hide: true })]), ['ben', 'quiet']);
});

test('a contact muted, or gone', async () => {
  const { anna, ben, cleo, settle } = phones('anna', 'ben', 'cleo');
  await ben.posts.mute('anna', true);
  const list = await anna.posts.setList('Both', ['ben', 'cleo']);
  const id = await anna.posts.post('Hello', [], all);
  await settle();
  assert.deepEqual(texts(ben, 'anna'), []);
  // Being muted is not told.
  assert.equal(anna.wall.find(ME, id)?.to?.ben, 'got');
  await cleo.posts.say(fromPerson('anna'), id, 'Hi');
  await settle();
  // Cleo moves to the hidden chats: nothing of hers is left on the open wall.
  anna.people = ['ben'];
  await anna.posts.prune();
  assert.ok(!JSON.stringify(anna.kept()).includes('cleo'));
  assert.deepEqual(anna.posts.lists().find((l) => l.id === list)?.people, ['ben']);
});

test('a look at the wall, or at one channel of it: the last ones, what is new, and no one hidden', async () => {
  const wall = new Wall(EMPTY_WALL, async () => undefined);
  const post = (id: string, at: number) => ({ t: 'post', id, at, text: id, files: [] }) as unknown as Extract<WallItem, { t: 'post' }>;
  const now = Date.now();
  await wall.take(fromPerson('ben'), post('ben1', now - 500));
  await wall.take(fromPerson('hidden'), post('no', now - 100));
  for (let n = 1; n <= 4; n++) await wall.take(fromChannel('bakery'), post(`bread${n}`, now - 5000 + n));
  await wall.take(fromChannel('club'), { ...post('club1', now - 9000), old: true } as never);
  const it = {
    wall,
    channels: { own: () => [{ id: 'mine', name: 'Mine', at: now - 20000, waiting: ['x'] }], follows: () => [{ id: 'bakery', name: 'Bakery', at: 1 }], asks: () => 1 },
    open: { own: () => [], follows: () => [{ id: 'club', name: 'Club', at: 1 }] },
  } as never;
  const people = new Set(['ben']);
  const all = lookAtPosts(it, people);
  assert.deepEqual(all.posts.map((p) => p.text), ['ben1', 'bread4', 'bread3']);
  assert.equal(all.fresh, 6);
  assert.deepEqual(all.channels.map((c) => [c.id, c.fresh, c.own, c.open]), [['bakery', 4, false, false], ['club', 0, false, true], ['mine', 1, true, false]]);
  const one = lookAtPosts(it, people, 'club', 2);
  assert.deepEqual([one.posts.map((p) => p.text), one.fresh, one.channel?.name], [['club1'], 0, 'Club']);
  // One that was left: nothing to show, and no other's in its place.
  const gone = lookAtPosts(it, people, 'left');
  assert.deepEqual([gone.posts, gone.fresh, gone.channel], [[], 0, null]);
});
