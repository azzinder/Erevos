// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { MAX_FOLLOWS, MAX_OWN } from '../lock/channels-data';
import { checkedPublicAbout, type FollowPublic, type OwnPublic, type PublicAbout, type PublicChannelsData } from '../lock/public-channels-data';
import type { Post, Up } from '../lock/wall-data';
import { accountKeys, vaultAccountKeys, type AccountKeys } from './account-keys';
import { postItem, upOf, type PostFile } from './channels';
import * as core from './core';
import { fromBase64, fromHex, randomBytes, sameBytes, sha256Bytes, toBase64, toHex, utf8Decode, utf8Encode } from './crypto';
import { plainError } from './error-text';
import { t } from './i18n';
import {
  CHANNEL_KEYS,
  channelCatalogue,
  channelHead,
  channelPosts,
  endChannel,
  isQueueNotFound,
  isRemoved,
  isWrong,
  lookAtPublic,
  MAX_LOOK,
  NoChannelsError,
  postToChannel,
  RelayError,
  reportChannel,
  sameRelay,
  setChannel,
  type Relay,
  type SignedPart,
} from './relay';
import { fromChannel, fromOwn, type Wall } from './wall';
import { cleanPost, decodeItem, publicLink, type PublicLink } from './wall-items';

// Public channels (docs/channels.md): what someone writes for everyone. Nothing of them is
// encrypted, and the app says so before it makes one: each post goes once to the relay, which gives
// it to whoever asks, and keeps a catalogue of them, so that people find one with no link. Any
// number may read; who does is known to no one, the writer hears roughly how many.
//
// What the relay cannot do is write in one: a channel is a pair of keys, its id is their hash, and
// all it says is signed with both. Each reader checks it. Each part says when it was signed, and
// one signed before what is here is not taken, so the relay cannot bring back what was changed.
//
// What is written is kept here first, with what is still to go (OwnPublic.due): cut off anywhere,
// it goes again as it was, and the relay, which knows it by its id and time, keeps it once.

const ID_LABEL = utf8Encode('erevos public channel v1\0');
const HEAD = 'public channel head';
const POST = 'public channel post';
/** The most bytes of a post, as the relay takes it, and of what a channel says of itself. */
const MOST_POST = 16_000;
const MOST_HEAD = 12_000;
/** What a channel says of itself is said again this often, to hear how many read it, and signed again this often, as the relay lets go of one not heard of. */
const SAY_AGAIN = 6 * 3600_000;
const SIGN_AGAIN = 7 * 24 * 3600_000;
/** A reader asks again what a channel says of itself this often. */
const ASK_HEAD = 24 * 3600_000;
const DAY = 24 * 3600_000;
/** The relay takes what is signed up to a day ahead of its clock. */
const AHEAD = 20 * 3600_000;
/** Posts stay on the relay about this long (its `days`), and files there this much less past the time they are put with. */
export const PUBLIC_LASTS = 90 * DAY;
const FILE_LASTS = 14 * DAY;
/** When the time of a public post's photos on the relay starts, for them to stay as long as it does. */
export const publicFilesFrom = (now = Date.now()): number => now + PUBLIC_LASTS - FILE_LASTS;
/** Pages of new posts taken at one look. */
const PAGES = 5;
/** Posts put again on a relay that lost a channel. */
const PUT_AGAIN = 20;
const RETRY = [5_000, 30_000, 120_000, 600_000, 1800_000];

/** What a public channel may be about, as the catalogue is narrowed by. */
export const TOPICS = ['local', 'news', 'clubs'] as const;
export type Topic = (typeof TOPICS)[number];

/** Why a channel or a post is reported, as the relay counts them. */
export const WHYS = { spam: 1, scam: 2, violence: 3, sexual: 4, illegal: 5, other: 9 } as const;
export type Why = keyof typeof WHYS;

/** A channel as the catalogue says it. */
export type Listed = { id: string; name: string; about: string; topic: string; lang: string; picture: boolean; rev: number; last: number };

/** What is shown of a channel before it is followed: nothing of it is kept. */
export type Preview = PublicAbout & { id: string; posts: { id: string; at: number; text: string; photos: number }[] };

export type OwnPublicInfo = PublicAbout & { id: string; at: number; link: string; readers: number; due: number; removed: boolean; onServer: boolean };

/** How public channels reach relays (lib/space-channels.ts). */
export type PublicPlace = { own: () => Promise<{ relay: Relay; relayKey: string }>; lift: (up: Up) => Promise<void> };

/** Whether the core can sign and check what public channels say. */
export const canPublic = (): boolean => core.canSign() && core.canSignPq() && core.canVerify();

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');

/** The channels of the catalogue that have all the words asked for, of one topic if given; those with them in the name first. */
export function findChannels(rows: Listed[], words: string, topic = ''): Listed[] {
  const asked = plain(words).split(/\s+/).filter(Boolean);
  return rows
    .filter((r) => !topic || r.topic === topic)
    .map((r) => ({ r, name: plain(r.name), all: plain(`${r.name} ${r.about}`) }))
    .filter(({ all }) => asked.every((w) => all.includes(w)))
    .map((x) => ({ ...x, named: asked.every((w) => x.name.includes(w)) }))
    .sort((a, b) => Number(b.named) - Number(a.named) || b.r.last - a.r.last)
    .map(({ r }) => r);
}

function checkedListed(value: unknown): Listed | null {
  const v = (value ?? {}) as Partial<Record<keyof Listed, unknown>>;
  const about = checkedPublicAbout({ ...v, picture: '' });
  if (!about || typeof v.id !== 'string' || !/^[0-9a-f]{64}$/.test(v.id)) return null;
  const time = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : 0);
  return { id: v.id, name: about.name, about: about.about, topic: about.topic, lang: about.lang, picture: v.picture === true, rev: time(v.rev), last: time(v.last) };
}

const bare = (bytes: Uint8Array): Record<string, unknown> | null => {
  try {
    const value = JSON.parse(utf8Decode(bytes)) as Record<string, unknown>;
    return value && typeof value === 'object' && value.v === 1 ? value : null;
  } catch {
    return null;
  }
};

/** A channel's id: the hash of its keys. */
export const publicId = (keys: Uint8Array): string => {
  const all = new Uint8Array(ID_LABEL.length + keys.length);
  all.set(ID_LABEL);
  all.set(keys, ID_LABEL.length);
  return toHex(sha256Bytes(all));
};

// What the core signs as an account (crates/erevos-core/src/pqxdh.rs, signed_statement).
function statement(context: string, body: Uint8Array): Uint8Array {
  const head = utf8Encode(`erevos signed v1\0${context}\0`);
  const all = new Uint8Array(head.length + body.length);
  all.set(head);
  all.set(body, head.length);
  return all;
}

/** Whether both of a channel's keys signed it. */
export async function signedBy(keys: Uint8Array, context: 'head' | 'post', { signatures, body }: SignedPart): Promise<boolean> {
  const name = context === 'head' ? HEAD : POST;
  if (keys.length !== CHANNEL_KEYS) return false;
  return (await core.verifySignature(keys.slice(0, 32), statement(name, body), signatures.slice(0, 64))) && (await core.pqVerify(keys.slice(32), name, body, signatures.slice(64)));
}

type Head = PublicAbout & { rev: number };

/** What a channel says of itself, if it is that channel's and signed by it. */
export async function readHead(id: string, { keys, head }: { keys: Uint8Array; head: SignedPart }): Promise<Head | null> {
  const value = bare(head.body);
  const about = checkedPublicAbout(value);
  if (!value || !about || value.c !== id || publicId(keys) !== id || typeof value.rev !== 'number' || !Number.isSafeInteger(value.rev) || !(await signedBy(keys, 'head', head))) return null;
  return { ...about, rev: value.rev };
}

type Said = { gone: string } | { post: Extract<ReturnType<typeof decodeItem>, { t: 'post' }> };

/** What a channel said about a post, if it signed it: the post, or the id of one it deleted. */
export async function readPost(id: string, keys: Uint8Array, signed: SignedPart): Promise<Said | null> {
  const value = bare(signed.body);
  if (!value || value.c !== id || !(await signedBy(keys, 'post', signed))) return null;
  if (value.gone === true) return typeof value.id === 'string' ? { gone: value.id } : null;
  // No post there goes by itself, nor is said as old by its writer.
  const item = decodeItem({ ...value, t: 'post', until: undefined, old: undefined });
  return item?.t === 'post' ? { post: item } : null;
}

const aboutOf = (c: PublicAbout): PublicAbout => ({ name: c.name, about: c.about, picture: c.picture, topic: c.topic, lang: c.lang });

// A post's bytes as they are signed: without the small previews of its photos when it would not fit with them.
function postBytes(id: string, post: Post): Uint8Array {
  const { t: _t, ...item } = postItem(post);
  const made = (files: typeof item.files) => utf8Encode(JSON.stringify({ v: 1, c: id, rev: post.edited ?? post.at, ...item, files }));
  let bytes = made(item.files);
  if (bytes.length > MOST_POST) bytes = made(item.files.map(({ tb: _tb, ...f }) => f));
  if (bytes.length > MOST_POST) throw new Error(t('That is too much for one post. Take out some of its text or files.'));
  return bytes;
}

export class PublicChannels {
  private data: PublicChannelsData;
  private readonly store: (data: PublicChannelsData) => Promise<void>;
  readonly wall: Wall;
  private readonly place: PublicPlace;
  private readonly vault: () => Promise<string | null>;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly listeners = new Set<() => void>();
  private readonly postListeners = new Set<(channel: FollowPublic, post: Post) => void>();
  private sending: Promise<void> | null = null;
  private again = false;
  private closed = false;
  // By channel: when what did not go is tried again, how many times it did not, and why.
  private readonly waits = new Map<string, { at: number; times: number; why: string }>();
  private list: { home: string; version: number; rows: Listed[] } | null = null;
  // What channels of the catalogue say of themselves, for their pictures: asked once a run.
  private readonly heads = new Map<string, Promise<Head | null>>();

  constructor(data: PublicChannelsData, store: (data: PublicChannelsData) => Promise<void>, wall: Wall, place: PublicPlace, vault: () => Promise<string | null> = async () => null) {
    this.data = data;
    this.store = store;
    this.wall = wall;
    this.place = place;
    this.vault = vault;
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Calls `listener` with each new post of a channel followed, as it comes. */
  onPost(listener: (channel: FollowPublic, post: Post) => void): () => void {
    this.postListeners.add(listener);
    return () => {
      this.postListeners.delete(listener);
    };
  }

  close(): void {
    this.closed = true;
    this.listeners.clear();
    this.postListeners.clear();
  }

  kept(): PublicChannelsData {
    return this.data;
  }

  private run<T>(call: () => Promise<T>): Promise<T> {
    const next = this.queue.catch(() => undefined).then(call);
    this.queue = next;
    return next;
  }

  private async save(data: PublicChannelsData): Promise<void> {
    if (this.closed) throw new Error('closed');
    await this.store(data);
    this.data = data;
    this.tell();
  }

  private tell(): void {
    this.listeners.forEach((listener) => listener());
  }

  private saveOwn(id: string, change: (channel: OwnPublic) => OwnPublic): Promise<void> {
    return this.save({ ...this.data, own: this.data.own.map((c) => (c.id === id ? change(c) : c)) });
  }

  private saveFollow(id: string, change: (follow: FollowPublic) => FollowPublic): Promise<void> {
    return this.save({ ...this.data, follows: this.data.follows.map((f) => (f.id === id ? change(f) : f)) });
  }

  private ownOf(id: string): OwnPublic {
    const channel = this.data.own.find((c) => c.id === id && !c.ended);
    if (!channel) throw new Error(t('That channel is not here any more.'));
    return channel;
  }

  // The relay a channel made here is on, with this phone's token there.
  private async relayOf(channel: Pick<OwnPublic, 'relay'>): Promise<Relay> {
    const { relay } = await this.place.own();
    return sameRelay(relay.url, channel.relay) ? relay : { url: channel.relay };
  }

  // Channels made here

  own(): OwnPublicInfo[] {
    return this.data.own
      .filter((c) => !c.ended)
      .map((c) => ({
        ...aboutOf(c),
        id: c.id,
        at: c.at,
        link: publicLink({ id: c.id, relay: c.relay, relayKey: c.relayKey, name: c.name }),
        readers: c.readers,
        due: c.due.length,
        removed: !!c.removed,
        onServer: c.said > 0,
      }))
      .sort((a, b) => b.at - a.at);
  }

  isOwn(id: string): boolean {
    return this.data.own.some((c) => c.id === id && !c.ended);
  }

  /** Whether a post of a channel made here is still to go to the relay, and why it did not, if it was tried. */
  waiting(id: string, post: string): { why: string } | null {
    const channel = this.data.own.find((c) => c.id === id);
    return channel?.due.includes(`p${post}`) ? { why: this.waits.get(id)?.why ?? '' } : null;
  }

  /** Why what waits in a channel made here did not go, or ''. */
  whyWaits(id: string): string {
    return this.waits.get(id)?.why ?? '';
  }

  private async keysOf(channel: Pick<OwnPublic, 'account'>): Promise<AccountKeys> {
    const account = fromBase64(channel.account);
    if (!core.isSealedState(account)) return accountKeys(account);
    const vault = await this.vault();
    if (!vault) throw new Error('The vault is not open.');
    return vaultAccountKeys(vault, account);
  }

  private async sign(channel: Pick<OwnPublic, 'account'>, context: 'head' | 'post', body: Uint8Array): Promise<SignedPart> {
    const keys = await this.keysOf(channel);
    const name = context === 'head' ? HEAD : POST;
    const [ed, pq] = [await keys.sign(name, body), await keys.signPq(name, body)];
    const signatures = new Uint8Array(ed.length + pq.length);
    signatures.set(ed);
    signatures.set(pq, ed.length);
    return { signatures, body };
  }

  private headBytes(channel: OwnPublic): Uint8Array {
    const bytes = utf8Encode(JSON.stringify({ v: 1, c: channel.id, rev: channel.rev, ...aboutOf(channel) }));
    if (bytes.length > MOST_HEAD) throw new Error(t('The picture is too large. Choose another.'));
    return bytes;
  }

  /**
   * Makes a public channel on this phone's relay. Gives its id. Refused when the relay says no to
   * it; when it only cannot be reached, the channel is kept and goes there later.
   */
  async create(about: PublicAbout, now = Date.now()): Promise<string> {
    const clean = checkedPublicAbout(about);
    if (!clean) throw new Error(t('Give the channel a name first.'));
    if (this.data.own.filter((c) => !c.ended).length >= MAX_OWN) throw new Error(t('You have as many channels as Erevos keeps. Delete one first.'));
    const { relay, relayKey } = await this.place.own();
    const account = await core.newAccount();
    const vault = await this.vault();
    const sealed = vault ? await core.accountInVault(vault, account) : null;
    const its = sealed && vault ? vaultAccountKeys(vault, sealed) : accountKeys(account);
    const pq = await core.pqKeyOf(await its.identity(), await its.pqKey());
    if (!pq) throw new core.NoCoreError();
    const keys = new Uint8Array(CHANNEL_KEYS);
    // The Ed25519 key stands first in a bundle, after the byte of its version.
    keys.set((await its.bundle()).slice(1, 33));
    keys.set(pq, 32);
    const channel: OwnPublic = { ...clean, id: publicId(keys), account: toBase64(sealed ?? account), keys: toBase64(keys), relay: relay.url, relayKey, at: now, rev: now, said: 0, readers: 0, due: ['head'] };
    this.headBytes(channel);
    this.making.add(channel.id);
    await this.run(() => this.save({ ...this.data, own: [...this.data.own, channel] }));
    account.fill(0);
    await this.flush(now).finally(() => this.making.delete(channel.id));
    const refused = this.refused.get(channel.id);
    if (refused) {
      this.refused.delete(channel.id);
      await this.run(() => this.save({ ...this.data, own: this.data.own.filter((c) => c.id !== channel.id) }));
      throw refused;
    }
    return channel.id;
  }

  // Those being made now, and those the relay said no to as they were.
  private readonly making = new Set<string>();
  private readonly refused = new Map<string, Error>();

  /** Changes what a channel says of itself. */
  async change(id: string, next: PublicAbout, now = Date.now()): Promise<void> {
    const clean = checkedPublicAbout(next);
    if (!clean) throw new Error(t('Give the channel a name first.'));
    await this.run(async () => {
      const was = this.ownOf(id);
      const changed = { ...was, ...clean, rev: Math.max(now, was.rev + 1) };
      this.headBytes(changed);
      await this.saveOwn(id, () => ({ ...changed, due: withDue(was.due, 'head') }));
    });
    this.flushSoon(id);
  }

  /** Writes a post in a channel made here: it shows at once, and goes to the relay. Gives its id. */
  async post(id: string, text: string, files: PostFile[] = [], now = Date.now()): Promise<string> {
    const clean = cleanPost(text);
    if (!clean && files.length === 0) throw new Error(t('Write something, or add a photo.'));
    const post: Post = { id: toHex(randomBytes(16)), from: fromOwn(id), mine: true, at: now, came: now, text: clean, files: files.map((f) => f.ref), up: files.map((f) => upOf(f, now)), said: [], seen: [], reacts: {} };
    postBytes(id, post);
    await this.run(async () => {
      if (this.ownOf(id).removed) throw new Error(t('Whoever runs the server took this channel off it.'));
      // First what is to go: cut off between the two, it is a post there is not, which is let go of.
      await this.saveOwn(id, (c) => ({ ...c, due: withDue(c.due, `p${post.id}`) }));
      await this.wall.add(post);
    });
    this.flushSoon(id);
    return post.id;
  }

  /** Changes the words of a post. */
  async edit(id: string, post: string, text: string, now = Date.now()): Promise<void> {
    const clean = cleanPost(text);
    const was = this.wall.find(fromOwn(id), post);
    if (!was || (!clean && was.files.length === 0)) throw new Error(t('Write something, or add a photo.'));
    // The relay takes only what was signed later than what it has.
    const edited = Math.max(now, (was.edited ?? was.at) + 1);
    postBytes(id, { ...was, text: clean, edited });
    await this.run(async () => {
      this.ownOf(id);
      await this.wall.put(fromOwn(id), post, (p) => ({ ...p, text: clean, edited }));
      await this.saveOwn(id, (c) => ({ ...c, due: withDue(c.due, `p${post}`) }));
    });
    this.flushSoon(id);
  }

  /** Deletes a post, here and on the relay: readers' phones let go of it as they next look. */
  async unpost(id: string, post: string): Promise<void> {
    const was = this.wall.find(fromOwn(id), post);
    await this.run(async () => {
      this.ownOf(id);
      await this.saveOwn(id, (c) => ({ ...c, due: withDue(c.due.filter((d) => d !== `p${post}`), `g${post}`) }));
      await this.wall.drop(fromOwn(id), post);
    });
    for (const up of was?.up ?? []) await this.place.lift(up).catch(() => undefined);
    this.flushSoon(id);
  }

  /** Deletes a channel, here and on the relay. */
  async end(id: string, now = Date.now()): Promise<void> {
    await this.run(async () => {
      this.ownOf(id);
      await this.saveOwn(id, (c) => ({ ...c, ended: now, due: [] }));
    });
    this.waits.delete(id);
    const posts = this.wall.all().filter((p) => p.from === fromOwn(id));
    await this.wall.dropAll(fromOwn(id));
    for (const up of posts.flatMap((p) => p.up ?? [])) await this.place.lift(up).catch(() => undefined);
    await this.flush(now);
  }

  /**
   * Takes every channel made here off its relay, and keeps it here: "Delete me from everywhere"
   * (lib/forget-me.ts). Should the space start again, each is made there anew, with its last posts
   * but those with photos, which are gone from there. Gives how many went, and how many could not.
   */
  async offRelays(now = Date.now()): Promise<{ done: number; gone: number; failed: number }> {
    const count = { done: 0, gone: 0, failed: 0 };
    for (const { id } of [...this.data.own]) {
      const channel = this.data.own.find((c) => c.id === id);
      if (!channel || channel.removed || (!channel.said && !channel.ended)) continue;
      const rev = Math.max(now, channel.rev + 1);
      try {
        await endChannel(await this.relayOf(channel), fromHex(id), await this.sign(channel, 'head', utf8Encode(JSON.stringify({ v: 1, c: id, rev, end: true }))));
        count.done += 1;
      } catch (error) {
        if (!isQueueNotFound(error) && !isRemoved(error)) {
          count.failed += 1;
          continue;
        }
        count.gone += 1;
      }
      const posts = this.wall.of(fromOwn(id)).filter((p) => p.files.length === 0).slice(0, PUT_AGAIN).reverse();
      await this.run(() =>
        channel.ended
          ? this.save({ ...this.data, own: this.data.own.filter((c) => c.id !== id) })
          : this.saveOwn(id, (c) => ({ ...c, rev: rev + 1, said: 0, readers: 0, due: withDue(['head'], ...posts.map((p) => `p${p.id}`)) })),
      );
    }
    return count;
  }

  private flushSoon(id?: string): void {
    // What someone just did is tried at once.
    if (id) this.waits.delete(id);
    void this.flush().catch(() => undefined);
  }

  /** Whether anything is still to go. */
  due(): boolean {
    return this.data.own.some((c) => c.ended || (c.due.length > 0 && !c.removed));
  }

  /** Sends what waits and may go now: one run at a time. */
  flush(now = Date.now()): Promise<void> {
    if (this.sending) {
      this.again = true;
      return this.sending;
    }
    this.sending = (async () => {
      do {
        this.again = false;
        for (const { id } of [...this.data.own]) {
          if (this.closed) return;
          await this.flushOne(id, now);
        }
      } while (this.again && !this.closed);
    })().finally(() => {
      this.sending = null;
    });
    return this.sending;
  }

  private async flushOne(id: string, now: number): Promise<void> {
    if ((this.waits.get(id)?.at ?? 0) > now) return;
    let putAgain = false;
    try {
      for (;;) {
        const channel = this.data.own.find((c) => c.id === id);
        if (!channel || this.closed) return;
        if (channel.ended) return await this.sayEnd(channel);
        if (channel.removed) return;
        const due = channel.due[0];
        // Said again now and then, though nothing of it changed.
        const sayAgain = !due && Math.abs(now - channel.said) > SAY_AGAIN;
        if (!due && !sayAgain) break;
        if (sayAgain || due === 'head') {
          await this.sayHead(channel, now, !!due);
          continue;
        }
        const body = this.dueBytes(channel, due, now);
        if (body) {
          const say = async (bytes: Uint8Array) => postToChannel(await this.relayOf(channel), fromHex(id), await this.sign(channel, 'post', bytes));
          try {
            await say(body);
          } catch (error) {
            if (isQueueNotFound(error) && !putAgain) {
              // The relay lost the channel: it is said again, and its last posts with it.
              putAgain = true;
              const posts = this.wall.of(fromOwn(id)).slice(0, PUT_AGAIN).reverse();
              await this.run(() => this.saveOwn(id, (c) => ({ ...c, due: posts.reduce((all, p) => withDue(all, `p${p.id}`), withDue(['head'], ...c.due)) })));
              continue;
            }
            // It has something later of that post, or it is older than it keeps: nothing more to say.
            if (!isWrong(error)) throw error;
            // But what is to be deleted goes, though this phone's clock was ahead as it was written.
            if (due[0] === 'g')
              await say(this.goneBytes(channel, due.slice(1), now + AHEAD)).catch((again) => {
                if (!isWrong(again)) throw again;
              });
          }
        }
        // A change made meanwhile waits on.
        const still = due[0] === 'p' ? this.wall.find(fromOwn(id), due.slice(1)) : undefined;
        if (still && body && !sameBytes(postBytes(id, still), body)) continue;
        await this.run(() => this.saveOwn(id, (c) => ({ ...c, due: c.due.filter((d) => d !== due) })));
      }
      if (this.waits.delete(id)) this.tell();
    } catch (error) {
      const channel = this.data.own.find((c) => c.id === id);
      if (isRemoved(error)) {
        await this.run(() => this.saveOwn(id, (c) => ({ ...c, removed: true, due: [] })));
        return;
      }
      // Made just now, and the relay answered no: nothing of it is kept (create).
      if (this.making.has(id) && !channel?.said && error instanceof RelayError && error.status !== undefined) this.refused.set(id, error);
      const times = (this.waits.get(id)?.times ?? 0) + 1;
      this.waits.set(id, { at: now + RETRY[Math.min(times, RETRY.length) - 1], times, why: plainError(error) });
      this.tell();
    }
  }

  private goneBytes(channel: OwnPublic, id: string, rev: number): Uint8Array {
    return utf8Encode(JSON.stringify({ v: 1, c: channel.id, id, rev, gone: true }));
  }

  private dueBytes(channel: OwnPublic, due: string, now: number): Uint8Array | null {
    const post = due.slice(1);
    if (due[0] === 'g') return this.goneBytes(channel, post, now);
    const kept = this.wall.find(fromOwn(channel.id), post);
    return kept ? postBytes(channel.id, kept) : null;
  }

  // `changed`: it was changed here, rather than only said again.
  private async sayHead(channel: OwnPublic, now: number, changed: boolean): Promise<void> {
    const relay = await this.relayOf(channel);
    const keys = fromBase64(channel.keys);
    let it = now - channel.rev > SIGN_AGAIN ? { ...channel, rev: now } : channel;
    let readers: number;
    try {
      readers = await setChannel(relay, keys, await this.sign(it, 'head', this.headBytes(it)));
    } catch (error) {
      if (!isWrong(error)) throw error;
      // The relay has a later one, as after an older backup was put back here: it stands, unless this one was changed since.
      const theirs = await readHead(channel.id, await channelHead(relay, channel.relay, fromHex(channel.id)));
      if (!theirs) throw error;
      it = changed ? { ...channel, rev: Math.max(now, theirs.rev + 1) } : { ...channel, ...theirs };
      readers = await setChannel(relay, keys, await this.sign(it, 'head', this.headBytes(it)));
    }
    await this.run(() =>
      this.saveOwn(channel.id, (c) => ({
        ...c,
        // Changed again meanwhile: that is still to go.
        ...(c.rev === channel.rev ? { ...aboutOf(it), rev: it.rev, due: c.due.filter((d) => d !== 'head') } : {}),
        said: now,
        readers,
      })),
    );
  }

  private async sayEnd(channel: OwnPublic): Promise<void> {
    const body = utf8Encode(JSON.stringify({ v: 1, c: channel.id, rev: Math.max(channel.ended ?? 0, channel.rev + 1), end: true }));
    try {
      await endChannel(await this.relayOf(channel), fromHex(channel.id), await this.sign(channel, 'head', body));
    } catch (error) {
      if (isWrong(error)) {
        // A later head is there, from another phone with the same backup: it is said past that one.
        const theirs = await readHead(channel.id, await channelHead(await this.relayOf(channel), channel.relay, fromHex(channel.id))).catch(() => null);
        if (theirs && theirs.rev >= channel.rev) await this.run(() => this.saveOwn(channel.id, (c) => ({ ...c, rev: theirs.rev })));
        throw error;
      }
      if (!isQueueNotFound(error) && !isRemoved(error)) throw error;
    }
    await this.run(() => this.save({ ...this.data, own: this.data.own.filter((c) => c.id !== channel.id) }));
    this.waits.delete(channel.id);
  }

  /** Takes a post's file off the relay. */
  lift(up: Up): Promise<void> {
    return this.place.lift(up);
  }

  // The catalogue

  /** The public channels on this phone's relay, or what was last read of them when nothing changed. Throws NoChannelsError when it has none. */
  async catalogue(): Promise<Listed[]> {
    const { relay } = await this.place.own();
    const had = this.list && sameRelay(this.list.home, relay.url) ? this.list : null;
    // It may change between two pages: it is then read from the start once more.
    for (let tries = 0; ; tries++) {
      const rows: Listed[] = [];
      const first = await channelCatalogue(relay, relay.url, had?.version ?? 0, 0);
      if (had && first.version === had.version) return had.rows;
      let page = first;
      for (let from = 0; ; ) {
        const read = JSON.parse(page.page || '[]') as unknown;
        if (!Array.isArray(read) || read.length === 0) break;
        rows.push(...read.map(checkedListed).filter((r): r is Listed => r !== null));
        from += read.length;
        if (from >= page.count) break;
        page = await channelCatalogue(relay, relay.url, 0, from);
        if (page.version !== first.version) break;
      }
      if (page.version === first.version || tries >= 2) {
        const seen = new Set<string>();
        const once = rows.filter((r) => !seen.has(r.id) && seen.add(r.id));
        this.list = { home: relay.url, version: page.version === first.version ? first.version : 0, rows: once };
        return once;
      }
    }
  }

  /**
   * The picture of a channel in the catalogue, or ''. `looking`: the list is narrowed by words or a
   * topic. Asked for then, pictures would say to the relay which channels were found: only one asked
   * for before is given.
   */
  async pictureOf(id: string, looking = false): Promise<string> {
    if (looking && !this.heads.has(id)) return '';
    const { relay } = await this.place.own();
    const known = this.heads.get(id) ?? channelHead(relay, relay.url, fromHex(id)).then((head) => readHead(id, head));
    this.heads.set(id, known);
    known.catch(() => this.heads.delete(id));
    return (await known)?.picture ?? '';
  }

  private async readPage(keys: Uint8Array, id: string, home: string, after: number, before: number, mark: bigint): Promise<{ said: Said[]; last: number; first: number; more: boolean }> {
    const { relay } = await this.place.own();
    const { posts, more } = await channelPosts(relay, home, fromHex(id), after, before, mark);
    const said: Said[] = [];
    for (const { post } of posts) {
      const read = await readPost(id, keys, post);
      if (read) said.push(read);
    }
    return { said, last: posts[posts.length - 1]?.number ?? 0, first: posts[0]?.number ?? 0, more };
  }

  /** What a channel says of itself and its last posts, before it is followed. */
  async preview(link: PublicLink): Promise<Preview> {
    const { relay } = await this.place.own();
    const given = await channelHead(relay, link.relay, fromHex(link.id));
    const head = await readHead(link.id, given);
    if (!head) throw new Error(t('What the server gave is not signed by that channel.'));
    const { said } = await this.readPage(given.keys, link.id, link.relay, 0, 0, 0n);
    const now = Date.now();
    const posts = said.flatMap((s) => ('post' in s ? [{ id: s.post.id, at: Math.min(s.post.at, now), text: s.post.text, photos: s.post.files.length }] : []));
    return { ...aboutOf(head), id: link.id, posts: posts.reverse() };
  }

  /** The link of a channel in the catalogue of this phone's relay. */
  async linkOf(row: Pick<Listed, 'id' | 'name'>): Promise<PublicLink> {
    const { relay, relayKey } = await this.place.own();
    return { id: row.id, relay: relay.url, relayKey, name: row.name };
  }

  // Channels followed

  follows(): FollowPublic[] {
    return [...this.data.follows].sort((a, b) => a.name.localeCompare(b.name));
  }

  followed(id: string): FollowPublic | undefined {
    return this.data.follows.find((f) => f.id === id);
  }

  linkOfFollow(id: string): string {
    const f = this.followed(id);
    return f ? publicLink({ id, relay: f.relay, relayKey: f.relayKey, name: f.name }) : '';
  }

  /** Follows a channel: its last posts come to the wall. No one is told. */
  async follow(link: PublicLink, now = Date.now()): Promise<string> {
    if (this.isOwn(link.id)) throw new Error(t('That is your own channel.'));
    if (this.followed(link.id)?.state === 'in') return link.id;
    const { relay } = await this.place.own();
    const given = await channelHead(relay, link.relay, fromHex(link.id));
    const head = await readHead(link.id, given);
    if (!head) throw new Error(t('What the server gave is not signed by that channel.'));
    await this.run(async () => {
      const had = this.followed(link.id);
      if (!had && this.data.follows.length >= MAX_FOLLOWS) throw new Error(t('You follow as many channels as Erevos keeps. Leave one first.'));
      const follow: FollowPublic = { ...head, id: link.id, keys: toBase64(given.keys), relay: link.relay, relayKey: link.relayKey, at: now, asked: now, after: 0, first: 0, older: false, begun: false, state: 'in', notify: false, mark: { day: 0, n: '' } };
      await this.save({ ...this.data, follows: [...this.data.follows.filter((f) => f.id !== link.id), had ? { ...follow, at: had.at, after: had.after, first: had.first, older: had.older, begun: had.begun, notify: had.notify } : follow] });
    });
    // What does not come now comes with the next look.
    await this.take(link.id, now).catch(() => undefined);
    return link.id;
  }

  async leave(id: string): Promise<void> {
    await this.run(() => this.save({ ...this.data, follows: this.data.follows.filter((f) => f.id !== id) }));
    // After what was being taken of it, which looks first whether it is still followed.
    await this.run(() => this.wall.dropAll(fromChannel(id)));
  }

  setFollow(id: string, next: Partial<Pick<FollowPublic, 'notify'>>): Promise<void> {
    return this.run(() => this.saveFollow(id, (f) => ({ ...f, ...next })));
  }

  // The number that counts this phone once today among a channel's readers: another each day, and for each channel.
  private async markOf(id: string, now: number): Promise<bigint> {
    const day = Math.floor(now / DAY);
    const had = this.followed(id)?.mark;
    if (had?.day === day && had.n) return BigInt(`0x${had.n}`);
    const n = toHex(randomBytes(8));
    await this.run(() => this.saveFollow(id, (f) => ({ ...f, mark: { day, n } })));
    return BigInt(`0x${n}`);
  }

  // What came in a channel since the last time, page by page.
  private async take(id: string, now: number): Promise<void> {
    for (let pages = 0; pages < PAGES; pages++) {
      const follow = this.followed(id);
      if (!follow || this.closed) return;
      const { said, last, first, more } = await this.readPage(fromBase64(follow.keys), id, follow.relay, follow.after, 0, await this.markOf(id, now));
      if (last === 0) {
        if (!follow.begun) await this.run(() => this.saveFollow(id, (f) => ({ ...f, begun: true })));
        return;
      }
      const began = follow.after === 0;
      const fresh: Post[] = [];
      await this.run(async () => {
        if (!this.followed(id)) return;
        for (const one of said) {
          if ('gone' in one) await this.wall.drop(fromChannel(id), one.gone);
          else if (await this.wall.take(fromChannel(id), follow.begun ? one.post : { ...one.post, old: true }, now)) {
            const post = this.wall.find(fromChannel(id), one.post.id);
            if (post) fresh.push(post);
          }
        }
        // Kept last: cut off before it, the same come again, and are kept once.
        await this.saveFollow(id, (f) => ({ ...f, after: Math.max(f.after, last), ...(began ? { first, older: more } : {}), begun: true }));
      });
      for (const post of fresh) this.postListeners.forEach((listener) => listener(follow, post));
      // The first time, what more there is is older: it is asked for only if someone goes back to it.
      if (began || !more) return;
    }
  }

  /** Brings the posts of a channel followed that are before those here. */
  async takeOlder(id: string): Promise<void> {
    const follow = this.followed(id);
    if (!follow?.older) return;
    const { said, first, more } = await this.readPage(fromBase64(follow.keys), id, follow.relay, 0, follow.first, 0n);
    await this.run(async () => {
      if (!this.followed(id)) return;
      for (const one of said) if ('post' in one) await this.wall.take(fromChannel(id), { ...one.post, old: true });
      await this.saveFollow(id, (f) => ({ ...f, first: first || f.first, older: more && first > 0 }));
    });
  }

  // What a channel says of itself may have changed; or it may be gone.
  private async askHead(id: string, now: number): Promise<void> {
    const follow = this.followed(id);
    if (!follow) return;
    const { relay } = await this.place.own();
    try {
      const head = await readHead(id, await channelHead(relay, follow.relay, fromHex(id)));
      await this.run(() => this.saveFollow(id, (f) => ({ ...f, asked: now, state: 'in', ...(head && head.rev > f.rev ? head : {}) })));
    } catch (error) {
      if (error instanceof NoChannelsError || (!isQueueNotFound(error) && !isRemoved(error))) throw error;
      await this.run(() => this.saveFollow(id, (f) => ({ ...f, asked: now, state: isRemoved(error) ? 'removed' : 'gone' })));
    }
  }

  /** Whether there is anything to look at. */
  busy(): boolean {
    return this.data.follows.length > 0 || this.data.own.length > 0;
  }

  private looking: Promise<void> | null = null;

  /** Takes what came in the channels followed, and sends what waits. Throws when no relay could be reached. */
  look(now = Date.now()): Promise<void> {
    this.looking ??= this.lookOnce(now).finally(() => {
      this.looking = null;
    });
    return this.looking;
  }

  private async lookOnce(now: number): Promise<void> {
    if (this.data.own.length > 0) await this.flush(now);
    const homes = new Map<string, FollowPublic[]>();
    for (const f of this.data.follows) {
      const home = [...homes.keys()].find((url) => sameRelay(url, f.relay)) ?? f.relay;
      homes.set(home, [...(homes.get(home) ?? []), f]);
    }
    let reached = homes.size === 0;
    let failed: unknown = null;
    for (const [home, mine] of homes) {
      try {
        for (let from = 0; from < mine.length; from += MAX_LOOK) {
          const some = mine.slice(from, from + MAX_LOOK);
          const { relay } = await this.place.own();
          const asked = [];
          for (const f of some) asked.push({ id: fromHex(f.id), after: f.after, mark: f.state === 'in' ? await this.markOf(f.id, now) : 0n });
          const said = await lookAtPublic(relay, home, asked);
          for (const [i, f] of some.entries()) {
            if (said[i] === 'gone') {
              if (f.state === 'in') await this.askHead(f.id, now);
              continue;
            }
            if (said[i] === 'new') await this.take(f.id, now);
            if (f.state !== 'in' || Math.abs(now - f.asked) > ASK_HEAD) await this.askHead(f.id, now);
          }
        }
        reached = true;
      } catch (error) {
        // Turned off there for now: what is here stays, and is asked for again later.
        if (error instanceof NoChannelsError) reached = true;
        else failed = error;
      }
    }
    if (!reached) throw failed;
  }

  /** Says to whoever runs the relay that a channel followed or found, or one of its posts, should not be there. */
  async report(link: Pick<PublicLink, 'id' | 'relay'>, post: string | null, why: Why, words: string): Promise<void> {
    const { relay } = await this.place.own();
    await reportChannel(relay, link.relay, fromHex(link.id), post ? fromHex(post) : null, WHYS[why], words);
  }
}

// Added to what is to go, once, and last.
const withDue = (due: string[], ...more: string[]): string[] => [...due, ...more.filter((d) => !due.includes(d))];
