// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ask } from '../lib/alert';
import { showOnScreen } from '../lib/background';
import { copyText } from '../lib/clipboard';
import { dayLabel, newDayAt } from '../lib/day-mark';
import { plainError } from '../lib/error-text';
import { plural, t } from '../lib/i18n';
import { sawPosts } from '../lib/space-channels';
import { readersLine } from '../lib/topic-name';
import { useWall } from '../lib/use-wall';
import { fromChannel, fromOwn, postKey } from '../lib/wall';
import { MAX_POST_TEXT } from '../lib/wall-items';
import { SCREEN_OF_WALL } from '../lib/wall-notices';
import type { Post } from '../lock/wall-data';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';
import { ChannelFace } from './channel-face';
import { IconButton } from './composer';
import { BellIcon, MoreIcon, PersonIcon, PlusIcon } from './icons';
import { KeyboardPaddedView } from './keyboard';
import { PostCard, usePostMenu } from './post-card';
import { ReportSheet, type Reported } from './report-sheet';
import { ScreenState } from './screen-state';
import { Button, Card, OptionList, OptionRow, Sheet, Text } from './ui';
import { useSaid } from './wall';
import { wallIpGate } from './wall-gate';
import { WriteBar } from './write-bar';

// A channel's own page: its posts as cards, the newest first, under the day they were written. Who
// made it writes at the foot, and sees who reads it; a reader has no field there, as one alone writes.

export function ChannelPage({ id }: { id: string }) {
  const view = useWall();
  // What comes while it shows makes no notice, only its sound.
  useFocusEffect(useCallback(() => showOnScreen(SCREEN_OF_WALL), []));
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { said, say } = useSaid();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const { it, turn } = view;
  const own = it?.channels.own().find((c) => c.id === id);
  const followed = own ? undefined : it?.channels.followed(id);
  // A public one (lib/public-channels.ts), made here or followed.
  const ownOpen = it?.open.own().find((c) => c.id === id);
  const followedOpen = ownOpen ? undefined : it?.open.followed(id);
  const mine = !!own || !!ownOpen;
  const [reported, setReported] = useState<Reported | null>(null);
  const [older, setOlder] = useState(false);
  const menu = usePostMenu(view, say);
  const from = mine ? fromOwn(id) : fromChannel(id);
  const posts = useMemo(() => it?.wall.of(from) ?? [], [it, turn, from]);

  // On this page all that shows is read: what comes while it is open too.
  const freshKey = posts.filter((p) => p.fresh).map((p) => p.id).join();
  useEffect(() => {
    if (freshKey) void sawPosts(posts.filter((p) => p.fresh)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freshKey]);

  if (!it) return <View style={{ padding: space.lg }}><ScreenState state={view.error ? 'error' : 'loading'} error={view.error} /></View>;
  const channel = own ?? ownOpen ?? followed ?? followedOpen;
  if (!channel) {
    return (
      <View style={{ padding: space.lg }}>
        <ScreenState state="empty" emptyTitle={t('That channel is not here any more.')} emptyAction={{ title: t('To the wall'), onPress: () => router.dismissTo('/?show=wall') }} />
      </View>
    );
  }

  const write = async () => {
    if (!(await wallIpGate())) return;
    setBusy(true);
    try {
      await (ownOpen ? it.open : it.channels).post(id, text);
      setText('');
    } catch (error) {
      say(plainError(error));
    } finally {
      setBusy(false);
    }
  };
  const fail = (error: unknown) => say(plainError(error));
  const over = () => router.dismissTo('/?show=wall');
  const end = () =>
    ask(t('Delete this channel?'), ownOpen ? t('It goes from here and from the server, with all its posts. Whoever read it keeps what they read. This cannot be undone.') : t('Its posts go from here, its readers are told, and its link stops working. This cannot be undone.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Delete'), style: 'destructive', onPress: () => void (ownOpen ? it.open : it.channels).end(id).then(over, fail) },
    ]);
  const drop = () => (followedOpen ? it.open : it.channels).leave(id).then(over, fail);
  const leave = () =>
    ask(t('Stop following {name}?', { name: channel.name }), followedOpen ? t('Its posts go from your wall. You find it again in the list, or with its link.') : t('Its posts go from your wall. To follow it again you need its link.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Stop following'), style: 'destructive', onPress: () => void drop() },
    ]);
  const line = own ? t('Your channel · {n}', { n: plural(own.readers.length, '{n} reader', '{n} readers') }) : ownOpen ? t('Public · {n}', { n: readersLine(ownOpen.readers) }) : followedOpen ? t('Public channel') : t('Channel');
  const reading = followed?.state === 'in' || followedOpen?.state === 'in';
  const notify = followed?.notify ?? followedOpen?.notify ?? false;
  const setNotify = () => void (followedOpen ? it.open : it.channels).setFollow(id, { notify: !notify }).catch(fail);
  const waits = ownOpen && ownOpen.due > 0 ? it.open.whyWaits(id) : '';
  const takeOlder = () => {
    setOlder(true);
    void it.open
      .takeOlder(id)
      .catch(fail)
      .finally(() => setOlder(false));
  };
  const state = followed?.state ?? followedOpen?.state ?? (ownOpen?.removed ? 'off' : 'in');
  const notIn = state === 'in' ? '' : STATE_LINES[state]();

  const head = (
    <View style={{ gap: space.md, paddingBottom: space.sm }}>
      {channel.about ? <Text tone="muted">{channel.about}</Text> : null}
      {notIn ? (
        <Card>
          <Text>{notIn}</Text>
          {state === 'asking' || ownOpen ? null : <Button title={t('Take it off my channels')} kind="secondary" compact onPress={() => void drop()} />}
        </Card>
      ) : null}
      {waits ? (
        <Card>
          <Text>{t('Not all of it went to the server yet. {reason}', { reason: waits })}</Text>
          <Text variant="caption" tone="muted">
            {t('Erevos tries again by itself.')}
          </Text>
        </Card>
      ) : null}
      {own && own.waiting.length > 0 ? (
        <Card>
          <Text variant="bodyStrong">{plural(own.waiting.length, '{n} asks to read it', '{n} ask to read it')}</Text>
          <Button title={t('See who')} compact onPress={() => router.push({ pathname: '/channel-readers', params: { id } })} />
        </Card>
      ) : null}
      {mine && state === 'in' && posts.length === 0 ? (
        <Card>
          <Text variant="bodyStrong">{t('Your channel is ready')}</Text>
          <Text tone="muted">{ownOpen ? t('Write the first post: then it shows in the list, for everyone.') : t('Write the first post, or give its link to whoever you want to read it.')}</Text>
          <Button title={t('Link and readers')} compact onPress={() => router.push({ pathname: '/channel-readers', params: { id } })} />
        </Card>
      ) : null}
      {reading && posts.length === 0 ? <Text tone="muted">{t('Nothing written yet')}</Text> : null}
    </View>
  );

  return (
    <KeyboardPaddedView inset={insets.bottom} style={{ flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.md }}>
        <ChannelFace id={id} name={channel.name} picture={channel.picture} size={46} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="heading" numberOfLines={1} accessibilityRole="header">
            {channel.name}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {line}
          </Text>
        </View>
        {mine ? (
          <IconButton label={t('Link and readers')} onPress={() => router.push({ pathname: '/channel-readers', params: { id } })}>
            <PersonIcon color={colors.text} size={22} />
          </IconButton>
        ) : null}
        <IconButton label={t('More for this channel')} onPress={() => setMore(true)}>
          <MoreIcon color={colors.text} />
        </IconButton>
      </View>
      <FlatList<Post>
        style={{ flex: 1 }}
        data={posts}
        removeClippedSubviews={false}
        initialNumToRender={5}
        windowSize={7}
        keyExtractor={postKey}
        ListHeaderComponent={head}
        ListFooterComponent={followedOpen?.older && reading ? <Button title={t('Older posts')} kind="secondary" compact onPress={takeOlder} disabled={older} loading={older} /> : undefined}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xl, gap: space.md }}
        keyboardShouldPersistTaps="handled"
        extraData={turn}
        renderItem={({ item, index }) => (
          <View style={{ gap: space.md }}>
            {newDayAt(posts[index - 1]?.at, item.at) ? (
              <Text variant="label" tone="muted" style={{ textAlign: 'center' }}>
                {dayLabel(item.at)}
              </Text>
            ) : null}
            <PostCard post={item} view={{ ...view, it }} head={false} onMenu={menu.open} onSaid={say} />
          </View>
        )}
      />
      {said ? <View style={{ padding: space.sm }}>{said}</View> : null}
      {mine && state === 'in' ? (
        <WriteBar
          value={text}
          onChangeText={setText}
          onSend={() => void write()}
          hint={ownOpen ? t('Write for everyone') : t('Write in the channel')}
          most={MAX_POST_TEXT}
          busy={busy}
          before={
            <IconButton label={t('With photos')} onPress={() => router.push({ pathname: '/post-new', params: { channel: id, text } })}>
              <PlusIcon color={colors.text} />
            </IconButton>
          }
        />
      ) : reading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginHorizontal: space.md, marginBottom: Math.max(space.md, insets.bottom), paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.sm, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="bodyStrong">{notify ? t('With sound') : t('Without sound')}</Text>
            <Text variant="caption" tone="muted">
              {t('Only its owner writes here')}
            </Text>
          </View>
          <BellIcon color={colors.textMuted} size={20} />
          <Button title={notify ? t('Without sound') : t('With sound')} kind="secondary" compact onPress={setNotify} />
        </View>
      ) : null}
      {menu.menu}
      <Sheet visible={more} onClose={() => setMore(false)} title={channel.name}>
        <OptionList>
          {mine ? <OptionRow title={t('Link and readers')} onPress={() => go(setMore, () => router.push({ pathname: '/channel-readers', params: { id } }))} /> : null}
          {followedOpen ? <OptionRow title={t('Copy its link')} onPress={() => go(setMore, () => void copyText(it.open.linkOfFollow(id)).then((done) => done && say(t('Copied.')), fail))} /> : null}
          {followedOpen ? <OptionRow title={t('Report it')} onPress={() => go(setMore, () => setReported({ id, relay: followedOpen.relay, name: channel.name }))} /> : null}
          {mine && state === 'in' ? <OptionRow title={t('Change the channel')} onPress={() => go(setMore, () => router.push({ pathname: '/channel-new', params: { id } }))} /> : null}
          {followed ? (
            <OptionRow
              title={followed.tells ? t('Tell it what I read · Yes') : t('Tell it what I read · No')}
              onPress={() => void it.channels.setFollow(id, { tells: !followed.tells }).catch(fail)}
            />
          ) : null}
          {mine ? <OptionRow title={t('Delete the channel')} danger onPress={() => go(setMore, end)} /> : <OptionRow title={t('Stop following')} danger onPress={() => go(setMore, leave)} />}
        </OptionList>
      </Sheet>
      <ReportSheet of={reported} onClose={() => setReported(null)} onSaid={say} />
    </KeyboardPaddedView>
  );
}

// What is chosen in the sheet opens once it has closed.
function go(close: (open: boolean) => void, then: () => void): void {
  close(false);
  setTimeout(then, 250);
}

const STATE_LINES: Record<string, () => string> = {
  asking: () => t('You asked to follow it. It shows here once its owner’s phone answers.'),
  no: () => t('Its owner said no.'),
  full: () => t('It has as many readers as it takes. Ask its owner.'),
  ended: () => t('Its owner deleted this channel. What you have of it stays here until you take it off.'),
  gone: () => t('It is not on its server any more. What you have of it stays here until you take it off.'),
  removed: () => t('Whoever runs its server took it off. What you have of it stays here until you take it off.'),
  off: () => t('Whoever runs the server took this channel off it: no one reads it there any more. You may delete it.'),
  lost: () => t('Its link works no more. Ask its owner for the new one.'),
};
