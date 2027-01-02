// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { ask } from '../lib/alert';
import { copyText } from '../lib/clipboard';
import { plainError } from '../lib/error-text';
import { tap } from '../lib/haptics';
import { plural, t } from '../lib/i18n';
import { rowTime } from '../lib/inbox';
import { dropPost, reactTo, spaceWall, type SpaceWall } from '../lib/space-channels';
import type { Person, WallView } from '../lib/use-wall';
import { ME, reactionsOf } from '../lib/wall';
import { DAY } from '../lib/people-posts';
import type { Post } from '../lock/wall-data';
import { radius, shape, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { ChannelFace } from './channel-face';
import { FoldText } from './fold-text';
import { EyeIcon, LaterIcon, MoreIcon } from './icons';
import { KeyFace } from './key-face';
import { LinkedText } from './linked-text';
import { MessageMenu, type MenuAction } from './message-menu';
import { MyselfFace } from './myself-face';
import { PostPhotos } from './post-photos';
import { ReportSheet, type Reported } from './report-sheet';
import { font, Text } from './ui';

// One post as a card, the same on the wall, on a channel's page and on its own (docs/channels.md):
// who wrote it, its photos as wide as the card, its words, and under them what one may do with it.
// What others did with an own one shows to its writer alone.

/** Who a post is from: what its card says at the top, and where that leads. */
export function writerOf(post: Pick<Post, 'from' | 'mine'>, it: SpaceWall, person: (identity: string) => Person): { kind: 'channel' | 'person'; id: string; name: string; picture: string; line: string; href: string; replies: boolean; face: Person | null; open?: true } {
  const id = post.from.slice(2);
  if (post.from === ME) return { kind: 'person', id: '', name: t('You'), picture: '', line: t('To your own people'), href: '', replies: true, face: null };
  if (post.from.startsWith('o:') || post.from.startsWith('c:')) {
    const mine = post.from.startsWith('o:');
    const channel = (mine ? it.open.own() : it.open.follows()).find((c) => c.id === id);
    if (channel) return { kind: 'channel', id, name: channel.name, picture: channel.picture, line: mine ? t('Your public channel') : t('Public channel'), href: `/channel?id=${id}`, replies: false, face: null, open: true };
  }
  if (post.from.startsWith('o:')) {
    const own = it.channels.own().find((c) => c.id === id);
    return { kind: 'channel', id, name: own?.name ?? t('Channel'), picture: own?.picture ?? '', line: t('Your channel'), href: `/channel?id=${id}`, replies: own?.replies ?? false, face: null };
  }
  if (post.from.startsWith('c:')) {
    const followed = it.channels.followed(id);
    return { kind: 'channel', id, name: followed?.name ?? t('Channel'), picture: followed?.picture ?? '', line: t('Channel'), href: `/channel?id=${id}`, replies: !!followed?.replies && followed.state === 'in', face: null };
  }
  const face = person(id);
  return { kind: 'person', id, name: face.name, picture: '', line: t('From your own people'), href: '', replies: true, face };
}

/** The face of whoever wrote a post: a square for a channel, the look's shape for a person. */
export function WriterFace({ writer, size = 40 }: { writer: ReturnType<typeof writerOf>; size?: number }) {
  if (writer.kind === 'channel') return <ChannelFace id={writer.id} name={writer.name} picture={writer.picture} size={size} />;
  if (!writer.id) return <MyselfFace size={size} />;
  return <KeyFace identity={writer.id} name={writer.face?.name ?? writer.name} avatar={writer.face?.avatar} size={size} />;
}

// The first line on its own, short, with more under it, is a title.
function titled(text: string): { title: string; rest: string } {
  const at = text.indexOf('\n');
  if (at < 1 || at > 80 || !text.slice(at).trim()) return { title: '', rest: text };
  return { title: text.slice(0, at), rest: text.slice(at).trim() };
}

/** How long until a post goes, in a word. */
export function goesIn(until: number, now = Date.now()): string {
  const hours = Math.max(1, Math.ceil((until - now) / (DAY / 24)));
  return hours < 24 ? plural(hours, '{n} hour', '{n} hours') : plural(Math.ceil(hours / 24), '{n} day', '{n} days');
}

/** How far an own post went, in a line. */
export function wentLine(post: Post, it: SpaceWall): string {
  if (post.from === ME) {
    const all = Object.values(post.to ?? {});
    const got = all.filter((how) => how === 'got').length;
    return got === all.length ? t('Reached everyone') : t('Reached {n} of {count}', { n: got, count: all.length });
  }
  if (it.open.isOwn(post.from.slice(2))) {
    const waits = it.open.waiting(post.from.slice(2), post.id);
    return !waits ? t('On the server') : waits.why ? t('Not gone yet') : t('Going to the server…');
  }
  const left = it.channels.left(post.from.slice(2), post.id);
  return left > 0 ? plural(left, 'Still to go to {n} person', 'Still to go to {n} people') : t('Went to everyone');
}

function Pill({ label, on, onPress, onLongPress, children }: { label: string; on?: boolean; onPress?: () => void; onLongPress?: () => void; children: ReactNode }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={
        onPress
          ? () => {
              tap();
              onPress();
            }
          : undefined
      }
      onLongPress={onLongPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={label}
      accessibilityState={on === undefined ? undefined : { selected: on }}
      hitSlop={4}
      style={({ pressed }) => ({
        minHeight: 38,
        minWidth: 46,
        paddingHorizontal: 12,
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 19,
        borderWidth: 1,
        borderColor: on ? colors.primary : colors.border,
        backgroundColor: on ? withAlpha(colors.primary, 0.16) : pressed ? colors.surfacePressed : colors.surfaceAlt,
      })}
    >
      {children}
    </Pressable>
  );
}

export function PostCard({ post, view, head = true, alone = false, onMenu, onSaid }: {
  post: Post;
  view: WallView & { it: SpaceWall };
  /** With who wrote it: not on a channel's own page. */
  head?: boolean;
  /** On its own screen: its words unfolded, no way to open it again. */
  alone?: boolean;
  onMenu: (post: Post) => void;
  onSaid: (text: string) => void;
}) {
  const colors = useColors();
  const writer = writerOf(post, view.it, view.person);
  const { title, rest } = titled(post.text);
  const waits = post.said.filter((s) => s.who).length;
  const fresh = post.said.some((s) => s.fresh);
  const open = () => router.push({ pathname: '/post', params: { from: post.from, id: post.id } });
  const react = (emoji: string) => void reactTo(post, post.react === emoji ? '' : emoji).catch((error: unknown) => onSaid(plainError(error)));
  const when = rowTime(post.at, Date.now());
  const reacts = post.mine ? reactionsOf(post) : [];
  const seen = post.seen?.length ?? 0;
  const spot = post.edited ? t('{when}, edited', { when }) : when;
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: Math.max(shape.cardBorder, 1), borderColor: colors.border }}>
      {head ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.md }}>
          <Pressable
            onPress={writer.href ? () => router.push(writer.href as '/channel') : undefined}
            disabled={!writer.href}
            accessibilityRole={writer.href ? 'link' : undefined}
            accessibilityLabel={`${writer.name}, ${writer.line}, ${spot}`}
            style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.md }}
          >
            <WriterFace writer={writer} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {writer.name}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {writer.line} · {spot}
              </Text>
            </View>
          </Pressable>
          <Pressable onPress={() => onMenu(post)} accessibilityRole="button" accessibilityLabel={t('More for this post')} hitSlop={4} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
            <MoreIcon color={colors.textMuted} />
          </Pressable>
        </View>
      ) : null}
      <PostPhotos post={post} onSaid={onSaid} />
      {post.text ? (
        <Pressable onPress={alone ? undefined : open} disabled={alone} onLongPress={() => onMenu(post)} accessible={false} style={{ paddingHorizontal: space.lg, paddingTop: head && post.files.length === 0 ? 0 : space.md, gap: 4 }}>
          {title ? (
            <Text variant="heading">
              <LinkedText text={title} />
            </Text>
          ) : null}
          <FoldText text={rest} open={alone} selectable={alone} style={{ color: colors.text, fontSize: 16, lineHeight: 23 }}>
            <LinkedText text={rest} />
          </FoldText>
        </Pressable>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.md }}>
        {post.mine ? (
          reacts.slice(0, 5).map(({ emoji, count }) => (
            <Pill key={emoji} label={`${emoji} ${count}`}>
              <Text style={{ fontSize: 16, lineHeight: 22 }}>{emoji}</Text>
              <Text variant="label">{count}</Text>
            </Pill>
          ))
        ) : writer.open ? null : (
            <Pill label={post.react ? t('Take back {emoji}', { emoji: post.react }) : t('React with {emoji}', { emoji: HEART })} on={!!post.react} onPress={() => react(post.react ?? HEART)} onLongPress={() => onMenu(post)}>
              <Text style={{ fontSize: 17, lineHeight: 22 }} color={colors.text}>
                {post.react ?? '♡'}
              </Text>
            </Pill>
        )}
        {writer.replies && !alone && (!post.mine || waits > 0) ? (
          <Pill label={post.mine ? plural(waits, '{n} reply', '{n} replies') : t('Reply')} on={fresh ? true : undefined} onPress={open}>
            <Text variant="label">{post.mine ? plural(waits, '{n} reply', '{n} replies') : post.said.length > 0 ? t('Reply · {n}', { n: post.said.length }) : t('Reply')}</Text>
          </Pill>
        ) : null}
        <View style={{ flexGrow: 1, flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', columnGap: space.md, rowGap: 2, paddingRight: space.xs }}>
          {seen > 0 ? (
            <View accessible accessibilityLabel={plural(seen, 'Seen by {n} person', 'Seen by {n} people')} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <EyeIcon color={colors.textMuted} size={15} />
              <Text variant="caption" tone="muted">
                {seen}
              </Text>
            </View>
          ) : null}
          {post.mine ? (
            <Text variant="caption" tone="muted">
              {wentLine(post, view.it)}
            </Text>
          ) : null}
          {post.until ? (
            <View accessible accessibilityLabel={t('Goes in {time}', { time: goesIn(post.until) })} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <LaterIcon color={colors.textMuted} size={15} />
              <Text variant="caption" tone="muted">
                {goesIn(post.until)}
              </Text>
            </View>
          ) : null}
          {head ? null : (
            <Text variant="caption" tone="muted">
              {spot}
            </Text>
          )}
          {head ? null : (
            <Pressable onPress={() => onMenu(post)} accessibilityRole="button" accessibilityLabel={t('More for this post')} hitSlop={10} style={{ paddingHorizontal: 4 }}>
              <MoreIcon color={colors.textMuted} />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const HEART = '❤️';
/** The lines of a post that fit in a menu's head. */
const lineOf = (post: Post) => post.text.split('\n')[0].slice(0, 120) || (post.files.some((f) => f.kind === 'photo') ? t('Photo') : t('File'));

/** What may be done with a post, as a menu: one for all the cards of a screen. */
export function usePostMenu(view: WallView, onSaid: (text: string) => void, onGone?: () => void): { open: (post: Post) => void; menu: ReactNode } {
  const [post, setPost] = useState<Post | null>(null);
  const [shown, setShown] = useState(false);
  const [reported, setReported] = useState<Reported | null>(null);
  const { it } = view;
  const fail = (error: unknown) => onSaid(plainError(error));
  const actions: MenuAction[] = [];
  if (post && it) {
    const writer = writerOf(post, it, view.person);
    const own = !!post.mine;
    if (post.text) {
      actions.push({
        title: t('Copy'),
        onPress: () =>
          void copyText(post.text).then((done) => done && onSaid(t('Copied.')), fail),
      });
    }
    actions.push({ title: post.kept ? t('Let it go with the older ones') : t('Keep it'), onPress: () => void it.wall.keep(post.from, post.id, !post.kept).catch(fail) });
    if (own && post.from.startsWith('o:')) actions.push({ title: t('Edit'), onPress: () => router.push({ pathname: '/post-new', params: { channel: post.from.slice(2), edit: post.id } }) });
    if (writer.open && !own) actions.push({ title: t('Report it'), onPress: () => setReported({ id: writer.id, relay: it.open.followed(writer.id)?.relay ?? '', name: writer.name, post: post.id }) });
    if (writer.kind === 'person' && writer.id) {
      actions.push({ title: t('Open the chat'), onPress: () => router.push({ pathname: '/chat', params: { contact: writer.id } }) });
      actions.push({
        title: t('Do not show {name}’s posts', { name: writer.name }),
        onPress: () =>
          ask(t('Do not show {name}’s posts', { name: writer.name }), t('They are not told. You change it in My people.'), [
            { text: t('Cancel'), style: 'cancel' },
            { text: t('Do not show'), onPress: () => void spaceWall().then((w) => w.people.mute(writer.id, true)).then(onGone, fail) },
          ]),
      });
    }
    actions.push({
      title: own ? t('Delete for everyone') : t('Take it off the wall'),
      danger: true,
      onPress: () => {
        const go = () => void dropPost(post).then(onGone, fail);
        if (!own) return go();
        ask(t('Delete this post?'), t('It goes from here, and from every phone it reached as soon as each opens Erevos.'), [
          { text: t('Cancel'), style: 'cancel' },
          { text: t('Delete'), style: 'destructive', onPress: go },
        ]);
      },
    });
  }
  const reactable = !!post && !!it && !post.mine && !writerOf(post, it, view.person).open;
  const menu = (
    <>
      <MessageMenu
        visible={shown}
        onClose={() => setShown(false)}
        mine={false}
        line={post ? lineOf(post) : ''}
        reaction={post?.react}
        onReact={post && reactable ? (emoji) => void reactTo(post, post.react === emoji ? '' : emoji).catch(fail) : undefined}
        actions={actions}
      />
      <ReportSheet of={reported} onClose={() => setReported(null)} onSaid={onSaid} />
    </>
  );
  return {
    open: (next) => {
      setPost(next);
      setShown(true);
    },
    menu,
  };
}
