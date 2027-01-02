// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FlatList, Pressable, RefreshControl, View, type StyleProp, type ViewStyle } from 'react-native';

import { showOnScreen } from '../lib/background';
import { plainError } from '../lib/error-text';
import { plural, t } from '../lib/i18n';
import { rowTime } from '../lib/inbox';
import { canOpenChannels, canWall, sawPosts, spaceWall, type SpaceWall } from '../lib/space-channels';
import { lookAtChannels } from '../lib/space-channels-run';
import { useWall } from '../lib/use-wall';
import { fromChannel, fromOwn, postKey, shownIn, type WallShow } from '../lib/wall';
import { SCREEN_OF_WALL } from '../lib/wall-notices';
import type { Post } from '../lock/wall-data';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';
import { ChannelFace, SquareFace } from './channel-face';
import { ChevronIcon, PhotoIcon, PlusIcon, ScreenIcon, SearchIcon } from './icons';
import { MyselfFace } from './myself-face';
import { PostCard, usePostMenu } from './post-card';
import { ScreenState } from './screen-state';
import { Button, Card, Chip, Row, SectionTitle, Text } from './ui';

// The wall (docs/channels.md): the posts of every channel followed and of one's own people, newest
// first, apart from the chats. It ends where they end, and proposes nothing. Its own component, so
// that it stands on the home screen (app/index.tsx) or anywhere else.

const SAID_SHOWN = 5000;

/** A line said under what is done, which goes by itself. */
export function useSaid(): { said: ReactNode; say: (text: string) => void } {
  const colors = useColors();
  const [text, setText] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const say = useCallback((next: string) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = next ? setTimeout(() => setText(''), SAID_SHOWN) : null;
    setText(next);
  }, []);
  const said = text ? (
    <View accessibilityLiveRegion="polite" style={{ alignSelf: 'center', maxWidth: '100%', borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
      <Text variant="caption">{text}</Text>
    </View>
  ) : null;
  return { said, say };
}

/** A row that leads somewhere: a face, a name with a line under it, and at the end when and how many are new. */
export function WallRow({ face, title, line, end, count = 0, onPress }: { face: ReactNode; title: string; line?: string; end?: ReactNode; count?: number; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, line, count ? plural(count, '{n} new post', '{n} new posts') : ''].filter(Boolean).join(', ')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.sm, paddingVertical: 10, borderRadius: radius.lg, backgroundColor: pressed ? colors.surfacePressed : 'transparent' })}
    >
      {face}
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        {line ? (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {line}
          </Text>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        {end}
        {count > 0 ? (
          <View style={{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}>
            <Text variant="caption" color={colors.onPrimary} style={{ fontSize: 12, fontWeight: '700' }}>
              {count > 99 ? '99+' : count}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const lineOf = (post: Post | undefined) => (!post ? '' : post.text.split('\n')[0] || (post.files.some((f) => f.kind === 'photo') ? t('Photo') : t('File')));

// The channels: the ways to have one more, those made here, and those followed.
function ChannelRows({ it, turn }: { it: SpaceWall; turn: number }) {
  const colors = useColors();
  const rows = useMemo(() => {
    const newest = new Map<string, { last: Post; fresh: number }>();
    for (const post of it.wall.posts()) {
      const had = newest.get(post.from);
      const fresh = post.fresh || post.said.some((s) => s.fresh) ? 1 : 0;
      if (had) had.fresh += fresh;
      else newest.set(post.from, { last: post, fresh });
    }
    const own = [...it.channels.own().map((c) => ({ ...c, asked: c.waiting.length })), ...it.open.own().map((c) => ({ ...c, asked: 0 }))]
      .map((c) => ({ ...c, state: 'own' as const, ...newest.get(fromOwn(c.id)) }))
      .sort((a, b) => b.at - a.at);
    const followed = [...it.channels.follows(), ...it.open.follows()]
      .map((f) => ({ ...f, asked: 0, ...newest.get(fromChannel(f.id)) }))
      .sort((a, b) => (b.last?.at ?? b.at) - (a.last?.at ?? a.at));
    return { own, followed };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [it, turn]);
  const now = Date.now();
  const way = (hue: number, icon: ReactNode, title: string, line: string, href: string) => (
    <WallRow face={<SquareFace hue={hue} size={48}>{icon}</SquareFace>} title={title} line={line} end={<ChevronIcon color={colors.accentText} size={18} />} onPress={() => router.push(href as '/channel-new')} />
  );
  const stateLine = (state: string) =>
    state === 'asking' ? t('Waiting to be let in') : state === 'no' ? t('Its owner said no') : state === 'full' ? t('It takes no more readers') : state === 'ended' ? t('Its owner deleted it') : state === 'lost' ? t('Its link works no more') : state === 'gone' ? t('It is not on the server any more') : state === 'removed' ? t('Taken off by whoever runs the server') : '';
  const row = (c: (typeof rows.own)[number] | (typeof rows.followed)[number]) => (
    <WallRow
      key={c.id + c.state}
      face={<ChannelFace id={c.id} name={c.name} picture={c.picture} size={48} />}
      title={c.name}
      line={c.asked > 0 ? plural(c.asked, '{n} asks to read it', '{n} ask to read it') : (c.state !== 'own' && stateLine(c.state)) || lineOf(c.last) || (c.state === 'own' ? t('Write the first post') : t('Nothing written yet'))}
      end={
        c.last ? (
          <Text variant="caption" tone="muted">
            {rowTime(c.last.at, now)}
          </Text>
        ) : undefined
      }
      count={(c.fresh ?? 0) + c.asked}
      onPress={() => router.push({ pathname: '/channel', params: { id: c.id } })}
    />
  );
  return (
    <View style={{ gap: 2 }}>
      {way(250, <PlusIcon color="#FFFFFF" />, t('Make your own channel'), t('You write, whoever wants follows.'), '/channel-new')}
      {canOpenChannels() ? way(150, <SearchIcon color="#FFFFFF" size={22} />, t('Find channels'), t('The public ones on your server.'), '/channels') : null}
      {way(200, <ScreenIcon color="#FFFFFF" />, t('Follow with a link'), t('Paste it, or scan its QR code.'), '/channel')}
      {rows.own.length > 0 ? <SectionTitle title={t('Yours')} /> : null}
      {rows.own.map(row)}
      {rows.followed.length > 0 ? <SectionTitle title={t('You follow')} /> : null}
      {rows.followed.map(row)}
    </View>
  );
}

export function Wall({ style, contentStyle, onScroll }: { style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; onScroll?: React.ComponentProps<typeof FlatList>['onScroll'] }) {
  const view = useWall();
  // What comes while it shows makes no notice, only its sound.
  useFocusEffect(useCallback(() => showOnScreen(SCREEN_OF_WALL), []));
  const colors = useColors();
  const { said, say } = useSaid();
  const [show, setShow] = useState<WallShow>('all');
  const [looking, setLooking] = useState(false);
  const { it, turn } = view;
  const menu = usePostMenu(view, say);
  const posts = useMemo(() => (it ? it.wall.posts().filter((p) => shownIn(show, p)) : []), [it, turn, show]);

  // What has been on the screen is no longer new. Kept from one drawing to the next, as FlatList asks.
  const seen = useRef(({ viewableItems }: { viewableItems: { item: unknown }[] }) => {
    const fresh = viewableItems.map((v) => v.item as Post).filter((p) => p.fresh);
    if (fresh.length > 0) void sawPosts(fresh).catch(() => undefined);
  }).current;
  const look = useRef({ itemVisiblePercentThreshold: 40, minimumViewTime: 600 }).current;

  if (!canWall())
    return (
      <View style={[{ padding: space.lg }, style]}>
        <Card>
          <Text tone="muted">{t('This build of Erevos has no wall yet. Update it to read and make channels.')}</Text>
        </Card>
      </View>
    );

  const chips = (
    <Row wrap>
      <Chip label={t('Everything')} selected={show === 'all'} onPress={() => setShow('all')} />
      <Chip label={t('Channels')} selected={show === 'channels'} onPress={() => setShow('channels')} count={show === 'channels' || !it ? 0 : it.wall.fresh('channels')} />
      <Chip label={t('My people')} selected={show === 'people'} onPress={() => setShow('people')} count={show === 'people' || !it ? 0 : it.wall.fresh('people')} />
    </Row>
  );
  const write = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Pressable onPress={() => router.push('/my-people')} accessibilityRole="button" accessibilityLabel={t('My people')} hitSlop={4}>
        <MyselfFace size={44} />
      </Pressable>
      <Pressable
        onPress={() => router.push('/post-new')}
        accessibilityRole="button"
        accessibilityLabel={t('Write to your own people')}
        style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', borderRadius: 24, paddingHorizontal: space.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.surfacePressed : colors.surface })}
      >
        <Text tone="muted" style={{ flex: 1 }}>
          {t('What is new?')}
        </Text>
        <PhotoIcon color={colors.textMuted} size={22} />
      </Pressable>
    </View>
  );
  const empty = !it ? (
    <ScreenState state={view.error ? 'error' : 'loading'} error={view.error} what={t('Reading the wall…')} />
  ) : show === 'channels' ? null : (
    <Card style={{ gap: space.md }}>
      <Text variant="heading">{show === 'people' ? t('Nothing from your own people yet') : t('Your wall is empty')}</Text>
      <Text tone="muted">
        {show === 'people'
          ? t('What your contacts write for you shows here, apart from your chats. Write something first: you choose who sees it.')
          : t('Here you read the channels you follow and what your own people write for you, apart from your chats. Nothing else ever comes here.')}
      </Text>
      <Row wrap>
        <Button title={t('Write to your own people')} compact onPress={() => router.push('/post-new')} />
        {show === 'all' ? <Button title={t('Channels')} kind="secondary" compact onPress={() => setShow('channels')} /> : null}
      </Row>
    </Card>
  );
  const head = (
    <View style={{ gap: space.md, paddingBottom: space.md }}>
      {chips}
      {show === 'channels' ? it ? <ChannelRows it={it} turn={turn} /> : null : write}
      {said}
      {show === 'channels' && posts.length > 0 ? <SectionTitle title={t('Latest')} /> : null}
    </View>
  );
  return (
    <>
      <FlatList<Post>
        style={style}
        data={posts}
        // As the chats' list (app/index.tsx): Android's clipping of rows closed Erevos on Fabric.
        removeClippedSubviews={false}
        initialNumToRender={5}
        maxToRenderPerBatch={4}
        windowSize={7}
        keyExtractor={postKey}
        ListHeaderComponent={head}
        ListEmptyComponent={empty ?? undefined}
        ListFooterComponent={
          posts.length > 3 ? (
            <Text variant="caption" tone="muted" style={{ textAlign: 'center', paddingTop: space.lg }}>
              {t('You have seen it all.')}
            </Text>
          ) : undefined
        }
        ItemSeparatorComponent={Gap}
        contentContainerStyle={contentStyle}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (it ? <PostCard post={item} view={{ ...view, it }} onMenu={menu.open} onSaid={say} /> : null)}
        extraData={turn}
        onScroll={onScroll}
        scrollEventThrottle={32}
        onViewableItemsChanged={seen}
        viewabilityConfig={look}
        refreshControl={
          <RefreshControl
            refreshing={looking}
            onRefresh={() => {
              setLooking(true);
              lookAtChannels()
                .catch((error: unknown) => say(plainError(error)))
                .finally(() => setLooking(false));
            }}
            tintColor={colors.textMuted}
          />
        }
      />
      {menu.menu}
    </>
  );
}

const Gap = () => <View style={{ height: space.md }} />;

/** How many posts are new on the wall: the number beside it where it is opened from. Draws again only when that changes. */
export function useWallFresh(on: boolean): number {
  const [fresh, setFresh] = useState(0);
  useEffect(() => {
    if (!on || !canWall()) return setFresh(0);
    let stop: (() => void) | null = null;
    let active = true;
    void spaceWall().then(
      ({ wall, channels }) => {
        if (!active) return;
        const read = () => setFresh(wall.fresh() + channels.asks());
        read();
        const stops = [wall.onChange(read), channels.onChange(read)];
        stop = () => stops.forEach((one) => one());
      },
      () => undefined,
    );
    return () => {
      active = false;
      stop?.();
    };
  }, [on]);
  return fresh;
}
