// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { FileRef } from '../lock/attachment-files';
import { MAX_IN_LIST, MAX_LISTS, type PeopleList } from '../lock/channels-data';
import { cleanName } from '../lock/e2e-data';
import type { Post, Up } from '../lock/wall-data';
import { postItem, upOf, type Channels, type PostFile } from './channels';
import { randomBytes, toHex } from './crypto';
import { t } from './i18n';
import { fromPerson, ME, type Wall } from './wall';
import { cleanPost, cleanSay, fitted, MOST_CHAT_ITEM, type WallItem } from './wall-items';

// Posts to one's own contacts (docs/channels.md): chosen ones, lists of them, or all. Each goes to
// each of them inside their chat's own conversation, as a group's signal does, so no one else
// learns of it, nor whom else it went to; but it is kept on the wall, apart from the chat: it makes
// no unread there, and nothing of it shows in it. What they write under it, and how they react,
// comes back to who wrote it alone. An Erevos from before reads nothing in it and says nothing
// back, so its writer sees that it did not come there.
//
// That a contact's post came and was seen is said as it is of a message in a chat: one this space
// appears offline to (Contact.hide) hears it once they are written to, here or in their chat.
//
// The lists are on this phone alone: whom a post went to, and by which list, is said to no one.

/** Who a post is for: every contact, or those of these lists and these ones. */
export type Audience = { all: boolean; lists: string[]; people: string[] };

/** Contacts as posts see them (lib/space-channels.ts): none who asks to chat, or came by a named link. */
export type PeoplePlace = {
  people(): Promise<string[]>;
  /** Whether this space appears offline to them. */
  hides(identity: string): Promise<boolean>;
  send(identity: string, item: WallItem): Promise<void>;
  lift(up: Up): Promise<void>;
};

/** How long a post lasts, in milliseconds: a week unless chosen otherwise, 0 for ever. */
export const DAY = 24 * 3600_000;
export const LASTS = [DAY, 7 * DAY, 30 * DAY, 0];
export const LASTS_MOSTLY = 7 * DAY;

const isMark = (item: WallItem) => item.t === 'got' || item.t === 'seen';

const AT_ONCE = 4;
const RETRY = [5_000, 30_000, 120_000, 600_000, 1800_000];

export class PeoplePosts {
  private readonly wall: Wall;
  private readonly channels: Channels;
  private readonly place: PeoplePlace;
  private readonly postListeners = new Set<(post: Post) => void>();
  private readonly waits = new Map<string, { at: number; times: number }>();
  private sending: Promise<void> | null = null;
  private again = false;
  private closed = false;

  constructor(wall: Wall, channels: Channels, place: PeoplePlace) {
    this.wall = wall;
    this.channels = channels;
    this.place = place;
  }

  close(): void {
    this.closed = true;
    this.postListeners.clear();
  }

  // Lists

  lists(): PeopleList[] {
    return this.channels.kept().lists;
  }

  /** Makes a list, or changes one (`id`). Gives its id. */
  async setList(name: string, people: string[], id = toHex(randomBytes(16))): Promise<string> {
    const clean = cleanName(name);
    if (!clean) throw new Error(t('Give the list a name first.'));
    if (people.length > MAX_IN_LIST) throw new Error(t('A list holds up to {n} people.', { n: MAX_IN_LIST }));
    if (!this.lists().some((l) => l.id === id) && this.lists().length >= MAX_LISTS) throw new Error(t('You have as many lists as Erevos keeps. Delete one first.'));
    const list = { id, name: clean, people: [...new Set(people)] };
    await this.channels.put(({ lists }) => ({ lists: lists.some((l) => l.id === id) ? lists.map((l) => (l.id === id ? list : l)) : [...lists, list] }));
    return id;
  }

  dropList(id: string): Promise<void> {
    return this.channels.put(({ lists }) => ({ lists: lists.filter((l) => l.id !== id) }));
  }

  muted(identity: string): boolean {
    return this.channels.kept().muted.includes(identity);
  }

  /** A contact's posts do not show here from now on, or show again. They are not told. */
  async mute(identity: string, on: boolean): Promise<void> {
    await this.channels.put(({ muted }) => ({ muted: [...muted.filter((m) => m !== identity), ...(on ? [identity] : [])] }));
    if (on) await this.wall.dropAll(fromPerson(identity));
  }

  /** Lets go of what is of contacts who are no more here: removed, or moved to hidden chats. */
  async prune(): Promise<void> {
    const here = new Set(await this.place.people());
    const gone = (identity: string) => !here.has(identity);
    const { lists, muted } = this.channels.kept();
    if (lists.some((l) => l.people.some(gone)) || muted.some(gone)) {
      await this.channels.put((d) => ({ lists: d.lists.map((l) => (l.people.some(gone) ? { ...l, people: l.people.filter((p) => !gone(p)) } : l)), muted: d.muted.filter((m) => !gone(m)) }));
    }
    const over = (p: Post) => p.from.startsWith('p:') && gone(p.from.slice(2));
    const of = (p: Post) => p.from === ME && Object.keys(p.to ?? {}).some(gone);
    if (!this.wall.all().some((p) => over(p) || of(p)) && !this.wall.out().some((o) => gone(o.to))) return;
    await this.wall.change((data) => ({
      posts: data.posts
        .filter((p) => !over(p))
        .map((p) => {
          if (!of(p)) return p;
          const kept = <T>(o: Record<string, T> | undefined) => Object.fromEntries(Object.entries(o ?? {}).filter(([who]) => !gone(who)));
          return { ...p, to: kept(p.to), reacts: kept(p.reacts), seen: p.seen?.filter((who) => !gone(who)), said: p.said.filter((s) => !(s.who && gone(s.who)) && !(s.to && gone(s.to))) };
        }),
      out: data.out.filter((o) => !gone(o.to)),
    }));
  }

  /** The contacts an audience is, now. */
  async whom(audience: Audience): Promise<string[]> {
    const people = await this.place.people();
    if (audience.all) return people;
    const chosen = new Set([...audience.people, ...this.lists().filter((l) => audience.lists.includes(l.id)).flatMap((l) => l.people)]);
    return people.filter((p) => chosen.has(p));
  }

  // Own posts

  /** Writes a post for some contacts. `lasts`: how long until it goes from every phone, 0 for ever. Gives its id. */
  async post(text: string, files: PostFile[], audience: Audience, lasts = LASTS_MOSTLY, now = Date.now()): Promise<string> {
    const clean = cleanPost(text);
    if (!clean && files.length === 0) throw new Error(t('Write something, or add a photo.'));
    const people = await this.whom(audience);
    if (people.length === 0) throw new Error(t('Choose who it is for first.'));
    const post: Post = {
      id: toHex(randomBytes(16)),
      from: ME,
      mine: true,
      at: now,
      came: now,
      text: clean,
      files: files.map((f) => f.ref),
      up: files.map((f) => upOf(f, now)),
      ...(lasts > 0 ? { until: now + lasts } : {}),
      said: [],
      seen: [],
      reacts: {},
      lists: audience.all ? [] : this.lists().filter((l) => audience.lists.includes(l.id)).map((l) => l.name),
      to: Object.fromEntries(people.map((p) => [p, 'due' as const])),
    };
    fitted(postItem(post), MOST_CHAT_ITEM);
    await this.wall.add(post);
    for (const who of people) await this.wrote(who);
    this.flushSoon();
    return post.id;
  }

  /** Deletes an own post, here and where it went. */
  async unpost(id: string): Promise<void> {
    const was = this.wall.find(ME, id);
    if (!was) return;
    const told = Object.entries(was.to ?? {}).filter(([, how]) => how !== 'due');
    await this.wall.change((data) => ({
      posts: data.posts.filter((p) => p !== was && !(p.from === ME && p.id === id)),
      out: [...data.out, ...told.map(([to]) => ({ to, item: { t: 'gone' as const, id } }))],
    }));
    for (const up of was.up ?? []) await this.place.lift(up).catch(() => undefined);
    this.flushSoon();
  }

  // Another's, and what goes back

  private tell(to: string, item: WallItem): Promise<void> {
    return this.wall.change((data) => {
      const out = item.t === 'react' ? data.out.filter((o) => o.to !== to || o.item.t !== 'react' || o.item.id !== item.id) : data.out;
      return { ...data, out: [...out, { to, item }].slice(-1000) };
    });
  }

  /** They were written to, here or in their chat, or this space shows to them again: what was held back from them goes. */
  async wrote(identity: string): Promise<void> {
    if (!this.wall.out().some((o) => o.to === identity && isMark(o.item) && o.mark !== 'goes')) return;
    await this.wall.change((data) => ({ ...data, out: data.out.map((o) => (o.to === identity && isMark(o.item) ? { ...o, mark: 'goes' as const } : o)) }));
    this.flushSoon();
  }

  async react(identity: string, post: string, emoji: string): Promise<void> {
    await this.wall.react(fromPerson(identity), post, emoji);
    await this.wrote(identity);
    await this.tell(identity, { t: 'react', id: post, emoji });
    this.flushSoon();
  }

  /** Writes under a contact's post, or, under an own one, to `to`, who wrote there. */
  async say(from: string, post: string, text: string, to?: string, now = Date.now()): Promise<void> {
    const clean = cleanSay(text);
    const who = from === ME ? to : from.slice(2);
    if (!clean || !who) return;
    const say = toHex(randomBytes(16));
    await this.wall.say(from, post, { id: say, who: '', at: now, text: clean, ...(from === ME ? { to: who } : {}) });
    await this.wrote(who);
    await this.tell(who, { t: 'say', id: post, say, at: now, text: clean });
    this.flushSoon();
  }

  /** Contacts' posts just seen: said to each, as a message read in a chat is. */
  async saw(posts: Post[]): Promise<void> {
    const theirs = posts.filter((p) => p.from.startsWith('p:'));
    if (theirs.length === 0) return;
    for (const who of new Set(theirs.map((p) => p.from.slice(2)))) await this.tell(who, { t: 'seen', ids: theirs.filter((p) => p.from.slice(2) === who).map((p) => p.id).slice(0, 50) });
    this.flushSoon(3000);
  }

  onPost(listener: (post: Post) => void): () => void {
    this.postListeners.add(listener);
    return () => {
      this.postListeners.delete(listener);
    };
  }

  /** What came in a contact's conversation (lib/receiver.ts). */
  async take(identity: string, item: WallItem, now = Date.now()): Promise<void> {
    const from = fromPerson(identity);
    // Under an own post only whom it went to says anything.
    const mine = 'id' in item ? this.wall.find(ME, item.id) : undefined;
    const has = (id: string) => this.wall.find(ME, id)?.to?.[identity] !== undefined;
    switch (item.t) {
      case 'post': {
        const until = item.until && item.until > item.at ? item.until : undefined;
        // Said to have come, muted or not: that it does not show here is no one else's matter.
        const fresh = !this.muted(identity) && (await this.wall.take(from, { ...item, until, old: undefined }, now));
        await this.tell(identity, { t: 'got', ids: [item.id] });
        this.flushSoon();
        const post = fresh ? this.wall.find(from, item.id) : undefined;
        if (post) this.postListeners.forEach((listener) => listener(post));
        return;
      }
      case 'gone':
        return this.wall.drop(from, item.id);
      case 'got':
      case 'seen':
        for (const id of item.ids) {
          if (!has(id)) continue;
          if (this.wall.find(ME, id)?.to?.[identity] !== 'got') await this.wall.put(ME, id, (p) => ({ ...p, to: { ...p.to, [identity]: 'got' } }));
          if (item.t === 'seen') await this.wall.seenBy(ME, id, identity);
        }
        return;
      case 'react':
        if (!mine || !has(item.id)) return;
        await this.wall.seenBy(ME, item.id, identity);
        return this.wall.reactBy(ME, item.id, identity, item.emoji);
      case 'say':
        // Under their own post, their answer; under one of this space's, what they wrote.
        return this.wall.say(mine && has(item.id) ? ME : from, item.id, { id: item.say, who: identity, at: Math.min(item.at, now), text: item.text, fresh: true });
      default:
    }
  }

  // Going out

  private timer: ReturnType<typeof setTimeout> | null = null;
  private flushSoon(after = 50): void {
    if (this.timer || this.closed) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush().catch(() => undefined);
    }, after);
    (this.timer as { unref?: () => void }).unref?.();
  }

  /** Whether anything waits to go. */
  due(): boolean {
    return this.wall.out().some((o) => o.mark !== 'held') || this.wall.all().some((p) => p.from === ME && Object.values(p.to ?? {}).includes('due'));
  }

  /** Sends all that waits and may go now: one run at a time. */
  flush(now = Date.now()): Promise<void> {
    if (this.sending) {
      this.again = true;
      return this.sending;
    }
    this.sending = (async () => {
      do {
        this.again = false;
        await this.sendDue(now);
      } while (this.again && !this.closed);
    })().finally(() => {
      this.sending = null;
    });
    return this.sending;
  }

  // Each contact's in order, several contacts at once. Cut off after one went and before that was kept, it goes again: its id says it is the same.
  private async sendDue(now: number): Promise<void> {
    const by = new Map<string, (() => Promise<void>)[]>();
    const add = (who: string, send: () => Promise<void>) => by.set(who, [...(by.get(who) ?? []), send]);
    for (const post of [...this.wall.all()].sort((a, b) => a.at - b.at)) {
      if (post.from !== ME || (post.until && post.until <= now)) continue;
      for (const [who, how] of Object.entries(post.to ?? {})) {
        if (how !== 'due') continue;
        add(who, async () => {
          const still = this.wall.find(ME, post.id);
          if (still?.to?.[who] !== 'due') return;
          await this.place.send(who, fitted(postItem(still), MOST_CHAT_ITEM));
          await this.wall.put(ME, post.id, (p) => (p.to?.[who] === 'due' ? { ...p, to: { ...p.to, [who]: 'sent' } } : p));
          // Deleted while it was on its way: it goes there too.
          if (!this.wall.find(ME, post.id)) {
            await this.tell(who, { t: 'gone', id: post.id });
            this.again = true;
          }
        });
      }
    }
    for (const one of this.wall.out()) {
      if (one.mark === 'held') continue;
      add(one.to, async () => {
        if (isMark(one.item) && one.mark !== 'goes' && (await this.place.hides(one.to))) {
          await this.wall.change((data) => ({ ...data, out: data.out.map((o) => (o === one ? { ...o, mark: 'held' as const } : o)) }));
          return;
        }
        await this.place.send(one.to, one.item);
        await this.wall.change((data) => ({ ...data, out: data.out.filter((o) => o !== one) }));
      });
    }
    const people = [...by].filter(([who]) => (this.waits.get(who)?.at ?? 0) <= now);
    const next = async (): Promise<void> => {
      for (let one = people.shift(); one && !this.closed; one = people.shift()) {
        const [who, sends] = one;
        try {
          for (const send of sends) await send();
          this.waits.delete(who);
        } catch {
          const times = this.waits.get(who)?.times ?? 0;
          this.waits.set(who, { at: now + RETRY[Math.min(times, RETRY.length - 1)], times: times + 1 });
        }
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, next));
  }
}
