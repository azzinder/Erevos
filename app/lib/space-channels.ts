// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { deleteChunks, type FileMeta, type FileRef } from '../lock/attachment-files';
import { loadChannelsData, saveChannelsData } from '../lock/channels-data';
import { currentSpace } from '../lock/keys';
import { spaceQueues } from '../lock/queues-data';
import { loadPublicChannels, savePublicChannels } from '../lock/public-channels-data';
import { lastRestore } from '../lock/restored';
import { loadCurrentSpaceData } from '../lock/space-data';
import { loadWallData, saveWallData, type Post, type Up } from '../lock/wall-data';
import { dropFile, sendFile, takeFile, TakeStoppedError, type Source } from './attachments';
import { relayChannels } from './channel-net';
import { Channels, type PostFile } from './channels';
import { canRelaySeal, hasCore } from './core';
import { nearby } from './nearby';
import { PeoplePosts } from './people-posts';
import { canPublic, PublicChannels } from './public-channels';
import { sendSealed, spaceChats } from './space-chats';
import { groupSettings } from './space-groups';
import { ME, Wall } from './wall';
import type { WallItem } from './wall-items';
import { forgetWallPosts, wallPostCame } from './wall-notices';

// The open space's wall (lib/wall.ts), its channels (lib/channels.ts), the public ones
// (lib/public-channels.ts) and its posts to contacts
// (lib/people-posts.ts), opened once while the space is, as its groups are (lib/space-groups.ts).
// lib/space-channels-run.ts looks at the channels' queues. Hidden chats have no wall: a contact's post
// that comes there is let go of, and its writer sees that it did not come.

export type SpaceWall = { wall: Wall; channels: Channels; open: PublicChannels; people: PeoplePosts };

let opened: { of: object; wall: Promise<SpaceWall> } | null = null;
let shown: SpaceWall | null = null;

/** The contacts a post may go to: none who asks to chat still, nor one who came by a named link and would learn who this is. */
export const postsTo = (contacts: { identity: string; request: boolean; link?: unknown }[]): string[] => contacts.filter((c) => !c.request && c.link === undefined).map((c) => c.identity);

/** Whether this build has channels and the wall. */
export const canWall = (): boolean => hasCore() && canRelaySeal();

async function settings() {
  const current = currentSpace();
  return groupSettings(await loadCurrentSpaceData(), spaceQueues(current.space, current.key));
}

// A post for a contact, or what is said about one: in their conversation, to their phone nearby when it is, and through the relay.
async function sendTo(identity: string, item: WallItem): Promise<void> {
  const { e2e } = await spaceChats();
  const place = await settings().catch(() => null);
  const at = place ? { relay: place.own.url, relayKey: place.relayKey } : { relay: '', relayKey: '' };
  const sealed = await e2e.seal(identity, '', place?.senderHex ?? '', { wall: item, at });
  const relay = place && sealed.sender ? () => sendSealed(place.sends, sealed, [sealed.packet], 'quiet', () => e2e.firstSent(identity)) : null;
  await e2e.copiesAfter(sealed.copies, nearby.deliver(identity, sealed.first ? [sealed.first, sealed.packet] : [sealed.packet], relay));
}

/** The open space's wall, opened the first time it is asked for. */
export function spaceWall(): Promise<SpaceWall> {
  const current = currentSpace();
  if (opened?.of !== current) {
    const made = (async () => {
      const { space, key } = current;
      const [data, posts, publics, restore] = await Promise.all([loadChannelsData(space, key), loadWallData(space, key), loadPublicChannels(space, key), lastRestore()]);
      const wall = new Wall(posts, (next) => saveWallData(space, key, next));
      const vault = async () => (await spaceChats()).e2e.vaultName() || null;
      const lift = async (up: Up) => dropFile((await settings()).own, { relay: up.relay, ids: up.drop ?? up.ids });
      const channels = new Channels(data, (next) => saveChannelsData(space, key, next), wall, relayChannels(settings, space), vault);
      const own = async () => {
        const { own: relay, relayKey } = await settings();
        return { relay, relayKey };
      };
      const open = new PublicChannels(publics, (next) => savePublicChannels(space, key, next), wall, { own, lift }, vault);
      await channels.opened(restore);
      const people = new PeoplePosts(wall, channels, {
        async people() {
          const { e2e } = await spaceChats();
          return postsTo(e2e.contacts());
        },
        async hides(identity) {
          const { e2e } = await spaceChats();
          return e2e.contacts().some((c) => c.identity === identity && c.hide);
        },
        send: sendTo,
        lift,
      });
      const it = { wall, channels, open, people };
      channels.onPost((channel) => wallPostCame(channels.followed(channel.id)));
      open.onPost((channel) => wallPostCame(open.followed(channel.id)));
      void spaceChats()
        .then(({ e2e }) => {
          if (currentSpace() !== current) return;
          e2e.onContactRemoved(() => void people.prune().catch(() => undefined));
          e2e.onMarksGo((identity) => void people.wrote(identity).catch(() => undefined));
          return people.prune();
        })
        .catch(() => undefined);
      if (opened?.of === current) shown = it;
      return it;
    })();
    opened = { of: current, wall: made };
    shown = null;
    made.catch(() => {
      if (opened?.wall === made) opened = null;
    });
  }
  return opened.wall;
}

/** The open space's wall if it is open already, or null. */
export const spaceWallNow = (): SpaceWall | null => shown;

/** Lets go of the wall as the space closes. */
export function forgetSpaceChannels(): void {
  void opened?.wall.then(
    (it) => {
      it.channels.close();
      it.open.close();
      it.people.close();
      it.wall.close();
    },
    () => undefined,
  );
  opened = null;
  shown = null;
  forgetWallPosts();
}

/** What came about a post in a contact's conversation in the space. On a linked device the phone answers. */
export async function takeWallItem(identity: string, item: WallItem): Promise<void> {
  if (!canWall() || (await spaceChats()).e2e.onLinkedDevice()) return;
  await (await spaceWall()).people.take(identity, item);
}

/** The open space's own relay, as its files go and come through it. */
export const wallRelay = async () => (await settings()).own;

/** Puts a post's photo or file on the relay, and keeps it here. Only this phone can delete it there, where the relay can. `from`: when its time there starts. */
export async function putFile(source: Source, meta: Omit<FileMeta, 'size'>, progress?: (done: number, count: number) => void, from = Date.now()): Promise<PostFile> {
  return sendFile((await settings()).own, source, meta, progress, from);
}

/** Lets go of files put for a post that was not written after all. */
export async function dropFiles(files: PostFile[]): Promise<void> {
  const own = await settings().then((s) => s.own, () => null);
  for (const { ref, offer, drop } of files) {
    await deleteChunks(ref.id, ref.count).catch(() => undefined);
    if (own) await dropFile(own, { relay: offer.relay, ids: drop ?? offer.ids }).catch(() => undefined);
  }
}

/** Takes a file of a post that came, and leaves it on the relay for its other readers. Null when its post went meanwhile. */
export async function takePostFile(post: Pick<Post, 'from' | 'id'>, ref: FileRef, itself = false, stop?: AbortSignal, progress?: (done: number, count: number) => void): Promise<FileRef | null> {
  const { wall } = await spaceWall();
  let taken: FileRef;
  try {
    taken = await takeFile((await settings()).own, ref, progress, true, null, itself, undefined, true, stop);
  } catch (error) {
    if (!wall.find(post.from, post.id)) await deleteChunks(ref.id, ref.count).catch(() => undefined);
    throw error;
  }
  if (stop?.aborted) throw new TakeStoppedError();
  if (await wall.setFile(post.from, post.id, taken)) return taken;
  await deleteChunks(taken.id, taken.count).catch(() => undefined);
  return null;
}

/** These posts were on the screen: no longer new here, and said to who wrote them. */
export async function sawPosts(posts: Pick<Post, 'from' | 'id'>[]): Promise<void> {
  const { wall, channels, people } = await spaceWall();
  const fresh = await wall.see(posts);
  if (fresh.length === 0) return;
  await channels.saw(fresh);
  await people.saw(fresh);
}

/** Reacts to a post, '' to take it back. */
export async function reactTo(post: Pick<Post, 'from' | 'id'>, emoji: string): Promise<void> {
  const { channels, people } = await spaceWall();
  if (post.from.startsWith('c:')) await channels.react(post.from.slice(2), post.id, emoji);
  else if (post.from.startsWith('p:')) await people.react(post.from.slice(2), post.id, emoji);
}

/** Whether this build can make and read public channels. */
export const canOpenChannels = (): boolean => canWall() && canPublic();

/** Writes under a post: to who wrote it, or, under an own one, to `to`. */
export async function sayUnder(post: Pick<Post, 'from' | 'id'>, text: string, to = ''): Promise<void> {
  const { channels, people } = await spaceWall();
  if (post.from.startsWith('c:')) await channels.say(post.from.slice(2), post.id, text);
  else if (post.from.startsWith('o:')) await channels.answerSaid(post.from.slice(2), post.id, to, text);
  else await people.say(post.from, post.id, text, to);
}

/** Deletes an own post where it went, or takes another's off this wall. */
export async function dropPost(post: Pick<Post, 'from' | 'id'>): Promise<void> {
  const { wall, channels, open, people } = await spaceWall();
  const id = post.from.slice(2);
  if (post.from.startsWith('o:')) await (open.isOwn(id) ? open : channels).unpost(id, post.id);
  else if (post.from === ME) await people.unpost(post.id);
  else await wall.drop(post.from, post.id);
}
