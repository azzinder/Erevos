// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { FileRef } from '../lock/attachment-files';
import {
  MAX_FOLLOWS,
  MAX_OWN,
  MAX_PAST,
  MAX_READERS,
  type ChannelsData,
  type Follow,
  type OwnChannel,
  type Reader,
} from '../lock/channels-data';
import { cleanName } from '../lock/e2e-data';
import type { DoorKept } from '../lock/public-group-data';
import type { Post, Up } from '../lock/wall-data';
import { accountKeys, vaultAccountKeys, type AccountKeys } from './account-keys';
import type { FileOffer } from './attachments';
import * as core from './core';
import { fromBase64, fromBase64Url, fromHex, randomBytes, toBase64, toBase64Url, toHex, utf8Encode } from './crypto';
import { t } from './i18n';
import { isQueueNotFound } from './relay';
import { fromChannel, fromOwn, type Wall } from './wall';
import {
  bundleBytes,
  bundleText,
  channelLink,
  cleanPost,
  cleanSay,
  cleanAbout,
  decodeItem,
  deskOf,
  encodeItem,
  isPicture,
  type ChannelAbout,
  type ChannelLink,
  type Desk,
  type WallItem,
} from './wall-items';

// Private channels (docs/channels.md): one writes, up to MAX_READERS read. A channel is no group:
// each post goes to each reader as a message of its own, in a conversation of the two with the keys
// of any chat, so no reader learns who else reads, nor how many, and each one's messages are as
// post-quantum as a chat's. To the relay they are packets to queues, as any other.
//
// A channel has an account of its own, and two queues: the door, which its link names and requests
// come to, and the desk, which only readers are told of. A new link is a new door; the readers stay.
// A reader makes an account for that channel alone, used once to start the conversation and not
// kept, and a queue of its own: two channels one person follows have nothing in common, and say
// nothing of that person's chats.
//
// Every packet is sealed once more to the key of the queue it goes to, with the sender id of the
// reader's queue inside: the channel finds the conversation by it. Nothing is trusted until the
// conversation opens the packet.
//
// A queue not read for long goes from the relay. A reader whose queue went is a reader no more, but
// who they were is kept a while (OwnChannel.past): back with a new queue, their phone starts anew
// with the proof, and is let in as before.
//
// Sending is a list kept for each reader (Reader.due), and what is on it is sealed as it goes: a
// conversation is kept past the key that sealed a packet before the packet leaves, and the list
// lets go of it once the relay took it. Cut off between the two, it goes again, sealed anew, and
// the reader, who knows the post by its id, keeps it once.
//
// A backup put back holds conversations as they were, which must not seal again (lock/restored.ts):
// they are let go of (`c` empty). A reader starts a new one with the channel's keys, saying the proof
// it gave the first time; a channel asks its readers to do so with a packet that says nothing else.

/** A post's file, kept here and put on the relay: how others take it, and what deletes it there. */
export type PostFile = { ref: FileRef; offer: FileOffer; drop?: string };

/** A queue made for a channel. */
export type QueueMade = { relay: string; relayKey: string; recipient: string; sender: string };

/** How channels reach relays (lib/space-channels.ts). */
export type ChannelNet = {
  open(): Promise<QueueMade>;
  close(door: DoorKept): Promise<void>;
  /** The oldest packet in a queue, taken from it, or null. Throws isQueueNotFound when the queue is gone. */
  take(door: DoorKept): Promise<Uint8Array | null>;
  /** Which of the queues hold something, with one request for many where the relay can. */
  waiting(doors: DoorKept[]): Promise<('none' | 'waiting' | 'gone')[]>;
  send(to: Desk, packet: Uint8Array): Promise<void>;
  /** Puts a file kept here on the relay again. */
  upload(ref: FileRef): Promise<{ offer: FileOffer; drop: string }>;
  /** Takes a file off the relay. */
  lift(up: Up): Promise<void>;
};

/** Newcomers get this many of the last posts. */
export const LAST_POSTS = 10;
/** How many packets go at once. */
const BATCH = 8;
/** Packets taken from one queue at each look. */
const TAKE = 40;
const ASK_AGAIN = 24 * 3600_000;
const NUDGE_AGAIN = 24 * 3600_000;
const ANEW_AGAIN = 3600_000;
/** A deleted channel is kept this long at most for its readers to be told. */
const END_LASTS = 14 * 24 * 3600_000;
/** Files expire on the relay after 14 days: one older than this goes up again for a newcomer. */
const UP_LASTS = 12 * 24 * 3600_000;
const RETRY = [5_000, 30_000, 120_000, 600_000, 1800_000];
const NO_SENDER = new Uint8Array(24);
// What a channel that holds no conversation with a reader any more sends instead of one: sealed to the reader's queue, it says nothing else.
const ANEW = utf8Encode('{"v":1,"t":"anew"}');

export type OwnInfo = ChannelAbout & { id: string; at: number; link: string; asks: boolean; old: boolean; readers: { who: string; name: string; since: number }[]; waiting: { who: string; name: string; since: number }[]; due: number };

type Send = { channel: string; who: string; due: string; to: Desk; packet: Uint8Array };

const isIn = (r: Reader) => !r.waits;
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

export class Channels {
  private data: ChannelsData;
  private readonly store: (data: ChannelsData) => Promise<void>;
  readonly wall: Wall;
  private readonly net: ChannelNet;
  private readonly vault: () => Promise<string | null>;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly listeners = new Set<() => void>();
  private readonly postListeners = new Set<(channel: Follow, post: Post) => void>();
  private sending: Promise<void> | null = null;
  private again = false;
  private closed = false;
  // When a queue that did not take a packet is tried again, and how many times it did not.
  private readonly waits = new Map<string, { at: number; times: number }>();

  constructor(data: ChannelsData, store: (data: ChannelsData) => Promise<void>, wall: Wall, net: ChannelNet, vault: () => Promise<string | null> = async () => null) {
    this.data = data;
    this.store = store;
    this.wall = wall;
    this.net = net;
    this.vault = vault;
  }

  /**
   * What is kept, made ready after a backup was put back (`restore`, lock/restored.ts lastRestore):
   * no conversation in it seals again.
   */
  async opened(restore: string): Promise<void> {
    if (restore === this.data.restore) return;
    await this.run(() =>
      this.save({
        ...this.data,
        restore,
        own: this.data.own.map((c) => ({ ...c, readers: c.readers.map((r) => ({ ...r, c: '', nudged: 0 })) })),
        follows: this.data.follows.map((f) => (f.state === 'in' || f.state === 'asking' ? { ...f, c: '', ask: undefined, askedAt: 0 } : f)),
      }),
    );
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Calls `listener` with each new post of a channel followed, as it comes. */
  onPost(listener: (channel: Follow, post: Post) => void): () => void {
    this.postListeners.add(listener);
    return () => {
      this.postListeners.delete(listener);
    };
  }

  /** The space closed: nothing more is sent or kept from here. */
  close(): void {
    this.closed = true;
    this.listeners.clear();
    this.postListeners.clear();
  }

  private run<T>(call: () => Promise<T>): Promise<T> {
    const next = this.queue.catch(() => undefined).then(call);
    this.queue = next;
    return next;
  }

  private async save(data: ChannelsData): Promise<void> {
    if (this.closed) throw new Error('closed');
    await this.store(data);
    this.data = data;
    this.listeners.forEach((listener) => listener());
  }

  kept(): ChannelsData {
    return this.data;
  }

  /** Keeps what is not a channel's own: lists, contacts muted (lib/people-posts.ts). */
  put(change: (data: ChannelsData) => Partial<Pick<ChannelsData, 'lists' | 'muted'>>): Promise<void> {
    return this.run(() => this.save({ ...this.data, ...change(this.data) }));
  }

  private saveOwn(id: string, change: (channel: OwnChannel) => OwnChannel): Promise<void> {
    return this.save({ ...this.data, own: this.data.own.map((c) => (c.id === id ? change(c) : c)) });
  }

  private saveFollow(id: string, change: (follow: Follow) => Follow): Promise<void> {
    return this.save({ ...this.data, follows: this.data.follows.map((f) => (f.id === id ? change(f) : f)) });
  }

  private ownOf(id: string): OwnChannel {
    const channel = this.data.own.find((c) => c.id === id && !c.ended);
    if (!channel) throw new Error(t('That channel is not here any more.'));
    return channel;
  }

  // Channels made here

  /** The channels made here, the newest first. */
  own(): OwnInfo[] {
    return this.data.own
      .filter((c) => !c.ended)
      .map((c) => ({
        id: c.id,
        name: c.name,
        about: c.about,
        picture: c.picture,
        replies: c.replies,
        at: c.at,
        asks: c.asks,
        old: c.old,
        link: channelLink({ bundle: c.bundle, door: deskOf(c.door), name: c.name, asks: c.asks }),
        readers: c.readers.filter(isIn).map((r) => ({ who: r.who, name: r.name, since: r.since })),
        waiting: c.readers.filter((r) => r.waits && r.due.length === 0).map((r) => ({ who: r.who, name: r.name, since: r.since })),
        due: c.readers.filter((r) => r.due.some((d) => d[0] === 'p')).length,
      }))
      .sort((a, b) => b.at - a.at);
  }

  /** How many wait to be let in, in all the channels made here. */
  asks(): number {
    return this.data.own.reduce((n, c) => n + (c.ended ? 0 : c.readers.filter((r) => r.waits && r.due.length === 0).length), 0);
  }

  private async makeDoor(): Promise<DoorKept> {
    const made = await this.net.open();
    const secret = randomBytes(32);
    return { ...made, secret: toBase64(secret), key: toBase64Url(await core.sealPublic(secret)) };
  }

  private async keysOf(channel: Pick<OwnChannel, 'account'>): Promise<AccountKeys> {
    const account = fromBase64(channel.account);
    if (!core.isSealedState(account)) return accountKeys(account);
    const vault = await this.vault();
    if (!vault) throw new Error('The vault is not open.');
    return vaultAccountKeys(vault, account);
  }

  // A conversation just made, kept as the space keeps those of its chats: sealed in its vault when there is one.
  private async sealedHere(conversation: Uint8Array): Promise<string> {
    const vault = await this.vault();
    const [kept] = (vault ? await core.sealInVault(vault, [conversation]) : null) ?? [conversation];
    return toBase64(kept);
  }

  /** Makes a private channel. Gives its identity. */
  create(about: { name: string; about: string; picture?: string; asks: boolean; old: boolean; replies: boolean }, now = Date.now()): Promise<string> {
    return this.run(async () => {
      const name = cleanName(about.name);
      if (!name) throw new Error(t('Give the channel a name first.'));
      if (this.data.own.filter((c) => !c.ended).length >= MAX_OWN) throw new Error(t('You have as many channels as Erevos keeps. Delete one first.'));
      const account = await core.newAccount();
      const vault = await this.vault();
      const sealed = vault ? await core.accountInVault(vault, account) : null;
      const keys = sealed && vault ? vaultAccountKeys(vault, sealed) : accountKeys(account);
      const [bundle, identity] = [await keys.bundle(), await keys.identity()];
      const door = await this.makeDoor();
      const desk = await this.makeDoor().catch(async (error) => {
        await this.net.close(door).catch(() => undefined);
        throw error;
      });
      const channel: OwnChannel = {
        id: toHex(identity),
        name,
        about: cleanAbout(about.about),
        picture: isPicture(about.picture) ? about.picture : '',
        replies: about.replies,
        account: toBase64(sealed ?? account),
        bundle: bundleText(bundle),
        at: now,
        door,
        desk,
        asks: about.asks,
        old: about.old,
        readers: [],
      };
      await this.save({ ...this.data, own: [...this.data.own, channel] });
      account.fill(0);
      return channel.id;
    });
  }

  /** Changes what a channel says of itself: its readers hear of it. */
  change(id: string, next: Partial<Pick<OwnChannel, 'name' | 'about' | 'picture' | 'replies' | 'asks' | 'old'>>): Promise<void> {
    return this.run(async () => {
      const was = this.ownOf(id);
      const now = {
        ...was,
        ...next,
        name: next.name === undefined ? was.name : cleanName(next.name) || was.name,
        about: next.about === undefined ? was.about : cleanAbout(next.about),
        picture: next.picture === undefined ? was.picture : isPicture(next.picture) ? next.picture : '',
      };
      const said = now.name !== was.name || now.about !== was.about || now.picture !== was.picture || now.replies !== was.replies;
      await this.saveOwn(id, () => (said ? { ...now, readers: now.readers.map((r) => (isIn(r) ? withDue(r, ['hi']) : r)) } : now));
    }).then(() => this.flushSoon());
  }

  /** A new link: the one before finds no one any more. The readers stay. */
  newLink(id: string): Promise<void> {
    return this.run(async () => {
      const was = this.ownOf(id).door;
      const door = await this.makeDoor();
      await this.saveOwn(id, (c) => ({ ...c, door }));
      await this.net.close(was).catch(() => undefined);
    });
  }

  /** Lets in someone who waits, or says no to them. */
  answer(id: string, who: string, yes: boolean): Promise<void> {
    return this.run(async () => {
      const channel = this.ownOf(id);
      if (yes && channel.readers.filter(isIn).length >= MAX_READERS) throw new Error(t('The channel has all the readers it takes: {n}.', { n: MAX_READERS }));
      await this.saveOwn(id, (c) => ({
        ...c,
        readers: c.readers.map((r) => {
          if (r.who !== who || !r.waits) return r;
          if (!yes) return { ...r, due: ['no'] };
          const { waits: _waits, ...on } = r;
          return { ...on, due: this.welcome(c) };
        }),
      }));
    }).then(() => this.flushSoon());
  }

  /** Nothing more goes to this reader. They are not told. */
  remove(id: string, who: string): Promise<void> {
    return this.run(() => this.saveOwn(id, (c) => ({ ...c, readers: c.readers.filter((r) => r.who !== who) })));
  }

  /** Deletes a channel: its readers are told, its posts go from here, and its queues once all were told. */
  async end(id: string, now = Date.now()): Promise<void> {
    await this.run(async () => {
      this.ownOf(id);
      await this.saveOwn(id, (c) => ({ ...c, ended: now, readers: c.readers.filter((r) => r.c).map((r) => ({ ...r, due: ['end'] })) }));
    });
    const posts = this.wall.all().filter((p) => p.from === fromOwn(id));
    await this.wall.dropAll(fromOwn(id));
    for (const up of posts.flatMap((p) => p.up ?? [])) await this.net.lift(up).catch(() => undefined);
    this.flushSoon();
  }

  private welcome(channel: OwnChannel): string[] {
    if (!channel.old) return ['hi'];
    const last = this.wall
      .of(fromOwn(channel.id))
      .slice(0, LAST_POSTS)
      .reverse();
    return ['hi', ...last.map((p) => `o${p.id}`)];
  }

  /**
   * Writes a post in a channel made here: it shows at once, and goes to each reader. `files` are kept
   * here and on the relay already (lib/space-channels.ts). Gives its id.
   */
  async post(id: string, text: string, files: PostFile[] = [], now = Date.now()): Promise<string> {
    const clean = cleanPost(text);
    if (!clean && files.length === 0) throw new Error(t('Write something, or add a photo.'));
    const post: Post = {
      id: toHex(randomBytes(16)),
      from: fromOwn(id),
      mine: true,
      at: now,
      came: now,
      text: clean,
      files: files.map((f) => f.ref),
      up: files.map((f) => upOf(f, now)),
      said: [],
      seen: [],
      reacts: {},
    };
    // Refused here, before anything is kept, when it does not fit a message.
    encodeItem(postItem(post));
    await this.run(async () => {
      this.ownOf(id);
      // The lists first: cut off between the two, a reader has an id on its list that is no post's, which is let go of.
      await this.saveOwn(id, (c) => ({ ...c, readers: c.readers.map((r) => (isIn(r) ? withDue(r, [`p${post.id}`]) : r)) }));
      await this.wall.add(post);
    });
    this.flushSoon();
    return post.id;
  }

  /** Changes the words of a post. */
  async edit(id: string, post: string, text: string, now = Date.now()): Promise<void> {
    const clean = cleanPost(text);
    const was = this.wall.find(fromOwn(id), post);
    if (!was || (!clean && was.files.length === 0)) throw new Error(t('Write something, or add a photo.'));
    encodeItem(postItem({ ...was, text: clean, edited: now }));
    await this.run(async () => {
      this.ownOf(id);
      await this.wall.put(fromOwn(id), post, (p) => ({ ...p, text: clean, edited: now }));
      await this.saveOwn(id, (c) => ({ ...c, readers: c.readers.map((r) => (isIn(r) ? withDue(r, [`p${post}`]) : r)) }));
    });
    this.flushSoon();
  }

  /** Deletes a post, here and on each reader's phone. */
  async unpost(id: string, post: string): Promise<void> {
    const was = this.wall.find(fromOwn(id), post);
    await this.run(async () => {
      this.ownOf(id);
      await this.saveOwn(id, (c) => ({
        ...c,
        // One it never went to needs no word of it.
        readers: c.readers.map((r) => (!isIn(r) ? r : { ...r, due: [...r.due.filter((d) => d.slice(1, 33) !== post), `g${post}`] })),
      }));
      await this.wall.drop(fromOwn(id), post);
    });
    for (const up of was?.up ?? []) await this.net.lift(up).catch(() => undefined);
    this.flushSoon();
  }

  /** Answers a reader under a post of a channel made here: that reader alone. */
  async answerSaid(id: string, post: string, who: string, text: string, now = Date.now()): Promise<void> {
    const clean = cleanSay(text);
    if (!clean) return;
    const say = toHex(randomBytes(16));
    await this.run(async () => {
      this.ownOf(id);
      await this.wall.say(fromOwn(id), post, { id: say, who: '', to: who, at: now, text: clean });
      await this.saveOwn(id, (c) => ({ ...c, readers: c.readers.map((r) => (r.who === who ? withDue(r, [`s${post}${say}`]) : r)) }));
    });
    this.flushSoon();
  }

  /** How many readers a post is still to go to. */
  left(id: string, post: string): number {
    return this.data.own.find((c) => c.id === id)?.readers.filter((r) => r.due.includes(`p${post}`)).length ?? 0;
  }

  /** How many posts are still to go to a reader. */
  dueTo(id: string, who: string): number {
    return this.data.own.find((c) => c.id === id)?.readers.find((r) => r.who === who)?.due.filter((d) => d[0] === 'p').length ?? 0;
  }

  readerName(id: string, who: string): string {
    return this.data.own.find((c) => c.id === id)?.readers.find((r) => r.who === who)?.name ?? '';
  }

  /** Readers with no name are told apart by the order they came in. 0 is one who is not a reader any more. */
  readerNumber(id: string, who: string): number {
    const readers = [...(this.data.own.find((c) => c.id === id)?.readers ?? [])].sort((a, b) => a.since - b.since);
    return readers.findIndex((r) => r.who === who) + 1;
  }

  // Channels followed

  follows(): Follow[] {
    return [...this.data.follows].sort((a, b) => a.name.localeCompare(b.name));
  }

  followed(id: string): Follow | undefined {
    return this.data.follows.find((f) => f.id === id);
  }

  /** Asks to read a channel, by its link, as `name` or as no one. Gives its identity. */
  async follow(link: ChannelLink, name = '', tells = true, now = Date.now()): Promise<string> {
    const bundle = bundleBytes(link);
    const id = toHex(await core.bundleIdentity(bundle));
    await this.run(async () => {
      if (this.data.own.some((c) => c.id === id)) throw new Error(t('That is your own channel.'));
      const had = this.data.follows.find((f) => f.id === id);
      if (had && (had.state === 'in' || had.state === 'asking')) return;
      if (!had && this.data.follows.length >= MAX_FOLLOWS) throw new Error(t('You follow as many channels as Erevos keeps. Leave one first.'));
      const queue = await this.makeDoor();
      const as = cleanName(name);
      const proof = toHex(randomBytes(16));
      const started = await this.start(bundle, { t: 'join', name: as, at: deskOf(queue), proof });
      const follow: Follow = {
        id,
        bundle: link.bundle,
        name: link.name || t('Channel'),
        about: '',
        picture: '',
        replies: false,
        queue,
        who: queue.sender,
        ...started,
        proof,
        as,
        state: 'asking',
        desk: link.door,
        askedAt: 0,
        at: now,
        tells,
        notify: false,
        out: [],
      };
      await this.save({ ...this.data, follows: [...this.data.follows.filter((f) => f.id !== id), follow] });
      if (had) await this.net.close(had.queue).catch(() => undefined);
    });
    await this.flush();
    return id;
  }

  // A conversation with a channel, started by an account made for this alone and let go of.
  private async start(bundle: Uint8Array, join: Extract<WallItem, { t: 'join' }>): Promise<{ c: string; ask: string }> {
    const account = await core.newAccount();
    try {
      const made = await core.startConversation(account, bundle, encodeItem(join));
      return { c: await this.sealedHere(made.conversation), ask: toBase64(made.packet) };
    } finally {
      account.fill(0);
    }
  }

  // The conversation with a channel lost (a backup put back here or there, packets that do not open): a new one, to where it reads.
  private async anew(id: string, now: number, asked = false): Promise<void> {
    const follow = this.data.follows.find((f) => f.id === id);
    if (!follow || (follow.state !== 'in' && follow.state !== 'asking') || (follow.c && !asked && now - follow.askedAt < ANEW_AGAIN)) return;
    const started = await this.start(fromBase64Url(follow.bundle), { t: 'join', name: follow.as, at: deskOf(follow.queue), proof: follow.proof, anew: true });
    await this.saveFollow(id, ({ bad: _bad, ...f }) => ({ ...f, ...started, who: follow.queue.sender, askedAt: 0 }));
  }

  /** Stops following: the channel hears of it if it can be told now. Its posts go from here. */
  async leave(id: string): Promise<void> {
    const follow = this.data.follows.find((f) => f.id === id);
    if (!follow) return;
    await this.run(async () => {
      const now = this.data.follows.find((f) => f.id === id);
      if (now?.state === 'in' && now.c && !now.ask) {
        const packet = await this.sealFor(now, { t: 'bye' }).catch(() => null);
        if (packet) await this.net.send(now.desk, packet).catch(() => undefined);
      }
      await this.save({ ...this.data, follows: this.data.follows.filter((f) => f.id !== id) });
      // Told or not, what it still sends finds no queue, and it lets go of this reader then.
      await this.net.close(follow.queue).catch(() => undefined);
    });
    await this.wall.dropAll(fromChannel(id));
  }

  setFollow(id: string, next: Partial<Pick<Follow, 'tells' | 'notify'>>): Promise<void> {
    return this.run(() => this.saveFollow(id, (f) => ({ ...f, ...next })));
  }

  // Something for a channel followed, on its list; posts seen are said together.
  private tell(id: string, item: WallItem): Promise<void> {
    return this.run(() =>
      this.saveFollow(id, (f) => {
        if (f.state !== 'in') return f;
        const last = f.out[f.out.length - 1];
        if (item.t === 'seen' && last?.t === 'seen' && last.ids.length + item.ids.length <= 50) return { ...f, out: [...f.out.slice(0, -1), { t: 'seen', ids: [...last.ids, ...item.ids] }] };
        const out = item.t === 'react' ? f.out.filter((o) => o.t !== 'react' || o.id !== item.id) : f.out;
        return { ...f, out: [...out, item].slice(-200) };
      }),
    );
  }

  /** Posts of channels followed that were just seen: said to each that is to be told. */
  async saw(posts: Post[]): Promise<void> {
    const by = new Map<string, string[]>();
    for (const post of posts) {
      if (!post.from.startsWith('c:')) continue;
      const id = post.from.slice(2);
      if (this.followed(id)?.tells) by.set(id, [...(by.get(id) ?? []), post.id]);
    }
    for (const [id, ids] of by) for (let at = 0; at < ids.length; at += 50) await this.tell(id, { t: 'seen', ids: ids.slice(at, at + 50) });
    if (by.size > 0) this.flushSoon(3000);
  }

  async react(id: string, post: string, emoji: string): Promise<void> {
    await this.wall.react(fromChannel(id), post, emoji);
    await this.tell(id, { t: 'react', id: post, emoji });
    this.flushSoon();
  }

  async say(id: string, post: string, text: string, now = Date.now()): Promise<void> {
    const clean = cleanSay(text);
    if (!clean || !this.followed(id)?.replies) return;
    const say = toHex(randomBytes(16));
    await this.wall.say(fromChannel(id), post, { id: say, who: '', at: now, text: clean });
    await this.tell(id, { t: 'say', id: post, say, at: now, text: clean });
    this.flushSoon();
  }

  // Coming in

  /** Whether there is any queue to look at, or anything to send. */
  busy(): boolean {
    return this.data.own.length > 0 || this.data.follows.some((f) => f.state === 'in' || f.state === 'asking');
  }

  /** Looks at every queue, takes what came, and sends what it asks for. Says how many packets came. */
  async look(now = Date.now()): Promise<number> {
    const places = [
      ...this.data.own.filter((c) => !c.ended).flatMap((c) => [{ kind: 'door' as const, id: c.id, door: c.door }, { kind: 'desk' as const, id: c.id, door: c.desk }]),
      ...this.data.follows.filter((f) => f.state === 'in' || f.state === 'asking').map((f) => ({ kind: 'follow' as const, id: f.id, door: f.queue })),
    ];
    if (places.length === 0) return 0;
    const found = await this.net.waiting(places.map((p) => p.door));
    let took = 0;
    for (const [i, place] of places.entries()) {
      if (this.closed) break;
      try {
        if (found[i] === 'gone') await this.renew(place.kind, place.id, place.door);
        else if (found[i] === 'waiting') took += await this.takeFrom(place.kind, place.id, place.door, now);
      } catch (error) {
        if (isQueueNotFound(error)) await this.renew(place.kind, place.id, place.door).catch(() => undefined);
      }
    }
    await this.wall.sweep(now);
    await this.flush(now);
    return took;
  }

  // A queue the relay no longer has (it was not read for long, or the relay lost it): a new one, and who writes there is told.
  private renew(kind: 'door' | 'desk' | 'follow', id: string, gone: DoorKept): Promise<void> {
    return this.run(async () => {
      if (kind === 'follow') {
        if (this.followed(id)?.queue.recipient !== gone.recipient) return;
        const queue = await this.makeDoor();
        const follow = this.followed(id)!;
        // It starts from the new one, let in already or not: the channel may have found the old one gone.
        const started = await this.start(fromBase64Url(follow.bundle), { t: 'join', name: follow.as, at: deskOf(queue), proof: follow.proof, ...(follow.state === 'in' ? { anew: true as const } : {}) });
        await this.saveFollow(id, (f) => ({ ...f, ...started, queue, who: queue.sender, askedAt: 0 }));
        return;
      }
      const channel = this.data.own.find((c) => c.id === id);
      if (!channel || channel.ended || channel[kind].recipient !== gone.recipient) return;
      const door = await this.makeDoor();
      await this.saveOwn(id, (c) => ({ ...c, [kind]: door, ...(kind === 'desk' ? { readers: c.readers.map((r) => (isIn(r) ? withDue(r, ['hi']) : r)) } : {}) }));
    });
  }

  private async takeFrom(kind: 'door' | 'desk' | 'follow', id: string, door: DoorKept, now: number): Promise<number> {
    let took = 0;
    while (took < TAKE && !this.closed) {
      const packet = await this.net.take(door);
      if (!packet) break;
      took += 1;
      // Whatever does not read is let go of: it would stand before all that comes after it.
      await this.take(kind, id, packet, now).catch((error) => {
        if (this.closed) throw error;
      });
    }
    return took;
  }

  private async take(kind: 'door' | 'desk' | 'follow', id: string, packet: Uint8Array, now: number): Promise<void> {
    const queue = kind === 'follow' ? this.followed(id)?.queue : this.data.own.find((c) => c.id === id)?.[kind];
    if (!queue) return;
    const { senderId, message } = await core.sealOpen(fromBase64(queue.secret), packet);
    if (kind === 'follow') return this.fromChannel(id, message, now);
    if ((await core.packetKind(message)) === 'first') return this.joins(id, kind, message, now);
    if (kind === 'desk') return this.fromReader(id, toHex(senderId), message, now);
  }

  // Someone asks to read a channel made here, or a reader of it starts anew.
  private joins(id: string, kind: 'door' | 'desk', packet: Uint8Array, now: number): Promise<void> {
    return this.run(async () => {
      const channel = this.data.own.find((c) => c.id === id && !c.ended);
      if (!channel) return;
      const taken = await (await this.keysOf(channel)).accept(packet);
      const item = decodeItem(taken.plaintext);
      if (item?.t !== 'join') return;
      const c = await this.sealedHere(taken.conversation);
      const known = channel.readers.find((r) => r.proof === item.proof);
      if (known) {
        // Theirs, as only they know the proof: a new conversation in place of the old, and the last posts again, should some not have opened.
        const { bad: _bad, nudged: _nudged, ...r } = known;
        const due = known.waits ? known.due : [...this.welcome(channel), ...known.due.filter((d) => d !== 'hi')];
        await this.saveOwn(id, (ch) => ({ ...ch, readers: ch.readers.map((x) => (x === known ? { ...r, at: item.at, by: item.at.sender, c, due: [...new Set(due)] } : x)) }));
        return;
      }
      const past = channel.past?.find((p) => p.proof === item.proof);
      if ((kind === 'desk' && !past) || channel.readers.some((r) => r.who === item.at.sender || r.by === item.at.sender || r.at.sender === item.at.sender)) return;
      const reader: Reader = past ? { ...past, at: item.at, by: item.at.sender, c, due: [] } : { who: item.at.sender, at: item.at, name: item.name, since: now, c, proof: item.proof, due: [] };
      const full = channel.readers.filter(isIn).length >= MAX_READERS;
      const waiting = channel.readers.length - channel.readers.filter(isIn).length;
      // So many wait already: this one asks again by itself (ASK_AGAIN).
      if ((full || (channel.asks && !past)) && waiting >= MAX_READERS) return;
      const made: Reader = full ? { ...reader, waits: true, due: ['full'] } : channel.asks && !past ? { ...reader, waits: true } : { ...reader, due: this.welcome(channel) };
      await this.saveOwn(id, (ch) => ({ ...ch, readers: [...ch.readers, made], ...(past ? { past: ch.past?.filter((p) => p !== past) } : {}) }));
    });
  }

  private async fromReader(id: string, by: string, packet: Uint8Array, now: number): Promise<void> {
    let who = '';
    const item = await this.run(async () => {
      const reader = this.data.own.find((c) => c.id === id)?.readers.find((r) => (r.by ?? r.who) === by);
      if (!reader || !reader.c || !isIn(reader)) return null;
      who = reader.who;
      const change = (next: Partial<Reader>) => this.saveOwn(id, (c) => ({ ...c, readers: c.readers.map((r) => (r.who === who ? { ...r, ...next } : r)) }));
      let opened: core.Opened;
      try {
        opened = await core.open(fromBase64(reader.c), packet);
      } catch {
        // One may be a packet that came twice; more in a row, a conversation that went on without this phone.
        const bad = (reader.bad ?? 0) + 1;
        await change(bad > 1 ? { c: '', bad: undefined } : { bad });
        return null;
      }
      await change({ c: toBase64(opened.conversation), bad: undefined });
      const item = decodeItem(opened.plaintext);
      if (item?.t === 'bye') await this.saveOwn(id, (c) => ({ ...c, readers: c.readers.filter((r) => r.who !== who) }));
      return item;
    });
    if (!item) return;
    const from = fromOwn(id);
    if (item.t === 'seen') for (const post of item.ids) await this.wall.seenBy(from, post, who);
    if (item.t === 'react') {
      await this.wall.seenBy(from, item.id, who);
      await this.wall.reactBy(from, item.id, who, item.emoji);
    }
    if (item.t === 'say' && this.data.own.find((c) => c.id === id)?.replies) {
      await this.wall.seenBy(from, item.id, who);
      await this.wall.say(from, item.id, { id: item.say, who, at: Math.min(item.at, now), text: item.text, fresh: true });
    }
  }

  private async fromChannel(id: string, packet: Uint8Array, now: number): Promise<void> {
    const came = await this.run(async () => {
      if (same(packet, ANEW)) {
        // Only the channel knows the key this was sealed to. Asked already, it has the request to take.
        if (!this.followed(id)?.ask) await this.anew(id, now, true);
        return;
      }
      const follow = this.followed(id);
      if (!follow?.c) return;
      let opened: core.Opened;
      try {
        opened = await core.open(fromBase64(follow.c), packet);
      } catch {
        const bad = (follow.bad ?? 0) + 1;
        await this.saveFollow(id, (f) => ({ ...f, bad }));
        if (bad > 1) await this.anew(id, now);
        return;
      }
      const item = decodeItem(opened.plaintext);
      const from = fromChannel(id);
      // What it says is kept before the conversation moves on: cut off between, the packet comes again and the post is known by its id.
      const fresh = item?.t === 'post' && (await this.wall.take(from, { ...item, until: undefined }, now)) ? item.id : '';
      if (item?.t === 'gone') await this.wall.drop(from, item.id);
      if (item?.t === 'say') await this.wall.say(from, item.id, { id: item.say, who: id, at: Math.min(item.at, now), text: item.text, fresh: true });
      const over = item?.t === 'end' || item?.t === 'no' || item?.t === 'full';
      await this.saveFollow(id, ({ bad: _bad, ...f }) => {
        const next = { ...f, c: toBase64(opened.conversation) };
        if (item?.t === 'hi') {
          const { ask: _ask, ...on } = next;
          return { ...on, ...item.about, desk: item.desk, state: 'in' as const };
        }
        if (item?.t === 'end') return { ...next, state: 'ended' as const, out: [] };
        if (item?.t === 'no' || item?.t === 'full') return { ...next, state: item.t };
        return next;
      });
      if (over) await this.net.close(follow.queue).catch(() => undefined);
      return fresh;
    });
    const channel = this.followed(id);
    const post = came ? this.wall.find(fromChannel(id), came) : undefined;
    if (post && channel) this.postListeners.forEach((listener) => listener(channel, post));
  }

  // Going out

  /** Sends what waits a moment from now, several changes at once. */
  private timer: ReturnType<typeof setTimeout> | null = null;
  private flushSoon(after = 50): void {
    if (this.timer || this.closed) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush().catch(() => undefined);
    }, after);
    (this.timer as { unref?: () => void }).unref?.();
  }

  /** Sends all that waits and may go now. One run at a time: asked again meanwhile, it goes once more. */
  flush(now?: number): Promise<void> {
    if (this.sending) {
      this.again = true;
      return this.sending;
    }
    this.sending = (async () => {
      do {
        this.again = false;
        await this.flushFollows(now ?? Date.now());
        await this.flushOwn(now ?? Date.now());
      } while (this.again && !this.closed);
    })().finally(() => {
      this.sending = null;
    });
    return this.sending;
  }

  private rests(key: string, now: number): boolean {
    return (this.waits.get(key)?.at ?? 0) > now;
  }

  private failed(key: string, now: number): void {
    const times = this.waits.get(key)?.times ?? 0;
    this.waits.set(key, { at: now + RETRY[Math.min(times, RETRY.length - 1)], times: times + 1 });
  }

  // A packet for a channel followed: the conversation is kept past it first.
  private async sealFor(follow: Follow, item: WallItem): Promise<Uint8Array> {
    const sealed = await core.seal(fromBase64(follow.c), encodeItem(item));
    await this.saveFollow(follow.id, (f) => ({ ...f, c: toBase64(sealed.conversation) }));
    return core.relaySeal(fromBase64Url(follow.desk.key), fromHex(follow.who), sealed.packet);
  }

  private async flushFollows(now: number): Promise<void> {
    for (const { id } of this.data.follows) {
      if (this.closed) return;
      if (this.rests(id, now)) continue;
      try {
        // After a restore it speaks anew.
        if (this.followed(id) && !this.followed(id)!.c) await this.run(() => this.anew(id, now));
        const asks = this.followed(id);
        if (asks?.ask && (asks.state === 'asking' || asks.state === 'in') && now - asks.askedAt >= ASK_AGAIN) {
          const packet = await core.relaySeal(fromBase64Url(asks.desk.key), fromHex(asks.who), fromBase64(asks.ask));
          await this.net.send(asks.desk, packet);
          await this.run(() => this.saveFollow(id, (f) => ({ ...f, askedAt: now })));
        }
        for (;;) {
          const packet = await this.run(async () => {
            const follow = this.followed(id);
            return follow?.state === 'in' && follow.c && !follow.ask && follow.out[0] ? { item: follow.out[0], desk: follow.desk, packet: await this.sealFor(follow, follow.out[0]) } : null;
          });
          if (!packet) break;
          await this.net.send(packet.desk, packet.packet);
          await this.run(() => this.saveFollow(id, (f) => (JSON.stringify(f.out[0]) === JSON.stringify(packet.item) ? { ...f, out: f.out.slice(1) } : f)));
        }
        this.waits.delete(id);
      } catch (error) {
        if (this.closed) return;
        // The link changed before it was asked, or the channel is gone.
        if (isQueueNotFound(error) && this.followed(id)?.state === 'asking') await this.run(() => this.saveFollow(id, (f) => ({ ...f, state: 'lost' })));
        else this.failed(id, now);
      }
    }
  }

  // What is next on a reader's list, or null when it is no more: a post deleted since.
  private async dueItem(channel: OwnChannel, due: string): Promise<WallItem | null> {
    if (due === 'hi') return { t: 'hi', about: aboutOf(channel), desk: deskOf(channel.desk) };
    if (due === 'no' || due === 'full' || due === 'end') return { t: due };
    const id = due.slice(1, 33);
    if (due[0] === 'g') return { t: 'gone', id };
    const post = this.wall.find(fromOwn(channel.id), id);
    if (!post) return null;
    if (due[0] === 's') {
      const said = post.said.find((s) => s.id === due.slice(33));
      return said ? { t: 'say', id, say: said.id, at: said.at, text: said.text } : null;
    }
    return { ...postItem(post), ...(due[0] === 'o' ? { old: true as const } : {}) };
  }

  // Files of posts about to go that may have expired on the relay: put there again first, once for all.
  private async freshFiles(now: number): Promise<void> {
    const wanted = new Map<string, { from: string; id: string }>();
    for (const c of this.data.own) for (const r of c.readers) for (const d of r.due) if (d[0] === 'o' || d[0] === 'p') wanted.set(`${c.id}${d.slice(1)}`, { from: fromOwn(c.id), id: d.slice(1) });
    for (const { from, id } of wanted.values()) {
      const post = this.wall.find(from, id);
      if (!post?.up?.some((u) => now - u.at > UP_LASTS)) continue;
      const up = await Promise.all(post.files.map((f) => this.net.upload(f))).catch(() => null);
      if (up) await this.wall.put(from, id, (p) => ({ ...p, up: up.map((o) => upOf(o, now)) }));
    }
  }

  private async flushOwn(now: number): Promise<void> {
    await this.freshFiles(now);
    while (!this.closed) {
      const batch = await this.run(() => this.nextBatch(now));
      if (batch.length === 0) break;
      const results = await Promise.all(batch.map((s) => this.net.send(s.to, s.packet).then(() => 'went' as const, (error) => (isQueueNotFound(error) ? ('gone' as const) : ('later' as const)))));
      await this.run(async () => {
        const own = this.data.own.map((c): OwnChannel => {
          const mine = batch.map((s, i) => ({ ...s, how: results[i] })).filter((s) => s.channel === c.id);
          if (mine.length === 0) return c;
          const lost = c.readers.filter((r) => isIn(r) && mine.some((s) => s.who === r.who && s.how === 'gone'));
          return {
            ...c,
            ...(lost.length > 0 ? { past: [...(c.past ?? []), ...lost.map(({ who, name, since, proof }) => ({ who, name, since, proof }))].slice(-MAX_PAST) } : {}),
            readers: c.readers.flatMap((r): Reader[] => {
              const sent = mine.find((s) => s.who === r.who);
              if (!sent) return [r];
              const key = c.id + sent.who;
              // Their queue is no more: they left, let go of Erevos, or were away for long (`past`).
              if (sent.how === 'gone') return [];
              if (sent.how === 'later') {
                this.failed(key, now);
                return [r];
              }
              this.waits.delete(key);
              if (sent.due === 'anew') return [{ ...r, nudged: now }];
              if (sent.due === 'no' || sent.due === 'full' || sent.due === 'end') return [];
              const at = r.due.indexOf(sent.due);
              return [at < 0 ? r : { ...r, due: [...r.due.slice(0, at), ...r.due.slice(at + 1)] }];
            }),
          };
        });
        await this.save({ ...this.data, own });
      });
    }
    await this.run(async () => {
      const over = this.data.own.filter((c) => c.ended && (c.readers.length === 0 || now - c.ended > END_LASTS));
      if (over.length === 0) return;
      for (const c of over) for (const door of [c.door, c.desk]) await this.net.close(door).catch(() => undefined);
      await this.save({ ...this.data, own: this.data.own.filter((c) => !over.includes(c)) });
    });
  }

  // The next packets, one for each of up to BATCH readers, sealed, with their conversations kept past them.
  private async nextBatch(now: number): Promise<Send[]> {
    const sends: Send[] = [];
    const own: OwnChannel[] = [];
    let changed = false;
    for (const channel of this.data.own) {
      const readers: Reader[] = [];
      for (const reader of channel.readers) {
        let r = reader;
        if (sends.length < BATCH && !this.rests(channel.id + r.who, now)) {
          const key = fromBase64Url(r.at.key);
          if (!r.c) {
            if (now - (r.nudged ?? 0) >= NUDGE_AGAIN) sends.push({ channel: channel.id, who: r.who, due: 'anew', to: r.at, packet: await core.relaySeal(key, NO_SENDER, ANEW) });
          } else {
            while (r.due.length > 0) {
              const due = r.due[0];
              const item = await this.dueItem(channel, due);
              if (!item) {
                r = { ...r, due: r.due.slice(1) };
                continue;
              }
              const sealed = await core.seal(fromBase64(r.c), encodeItem(item));
              r = { ...r, c: toBase64(sealed.conversation) };
              sends.push({ channel: channel.id, who: r.who, due, to: r.at, packet: await core.relaySeal(key, NO_SENDER, sealed.packet) });
              break;
            }
          }
        }
        if (r !== reader) changed = true;
        readers.push(r);
      }
      own.push(readers.some((r, i) => r !== channel.readers[i]) ? { ...channel, readers } : channel);
    }
    if (changed) await this.save({ ...this.data, own });
    return sends;
  }
}

/** A file put on the relay, as a post keeps where it is. */
export const upOf = ({ offer, drop }: Pick<PostFile, 'offer' | 'drop'>, at: number): Up => ({ relay: offer.relay, ids: offer.ids, at, ...(drop && drop !== offer.ids ? { drop } : {}) });

const aboutOf = (c: ChannelAbout): ChannelAbout => ({ name: c.name, about: c.about, picture: c.picture, replies: c.replies });

// Added to what is to go to a reader, once.
function withDue(r: Reader, due: string[]): Reader {
  const more = due.filter((d) => !r.due.includes(d));
  return more.length > 0 ? { ...r, due: [...r.due, ...more] } : r;
}

/** A post as it goes, from how it is kept here. */
export function postItem(post: Post): Extract<WallItem, { t: 'post' }> {
  return {
    t: 'post',
    id: post.id,
    at: post.at,
    text: post.text,
    files: post.files.flatMap((f, i) => {
      const up = post.up?.[i];
      if (!up) return [];
      const { id: _id, count: _count, from: _from, ...shared } = f;
      return [{ ...shared, relay: up.relay, ids: up.ids }];
    }),
    ...(post.edited ? { edited: post.edited } : {}),
    ...(post.until ? { until: post.until } : {}),
  };
}
