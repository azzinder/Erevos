// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardPaddedView } from '../components/keyboard';
import { KeyFace } from '../components/key-face';
import { LinkedText } from '../components/linked-text';
import { PostCard, usePostMenu, writerOf } from '../components/post-card';
import { ReactionsSheet } from '../components/reactions-sheet';
import { ScreenState } from '../components/screen-state';
import { SectionTitle, Text, TextButton } from '../components/ui';
import { useSaid } from '../components/wall';
import { WriteBar } from '../components/write-bar';
import { plainError } from '../lib/error-text';
import { goBack } from '../lib/go-back';
import { plural, t } from '../lib/i18n';
import { rowTime } from '../lib/inbox';
import { sawPosts, sayUnder } from '../lib/space-channels';
import { useWall } from '../lib/use-wall';
import { ME } from '../lib/wall';
import { MAX_SAY_TEXT } from '../lib/wall-items';
import type { Said } from '../lock/wall-data';
import { mineOf } from '../theme/bubbles';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

// One post on its own, with what was written under it. Under another's post it is a talk of two,
// with whoever wrote it; under an own one each answer came to this phone alone, and what is written
// back goes to whom it says above the field.

export default function PostScreen() {
  const { from = '', id = '' } = useLocalSearchParams<{ from?: string; id?: string }>();
  const view = useWall();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { said, say } = useSaid();
  const [text, setText] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [reacts, setReacts] = useState(false);
  const menu = usePostMenu(view, say, () => goBack());
  const { it } = view;
  const post = it?.wall.find(from, id);

  const fresh = !!post && (post.fresh || post.said.some((s) => s.fresh));
  useEffect(() => {
    if (!post || !fresh || !it) return;
    if (post.fresh) void sawPosts([post]).catch(() => undefined);
    void it.wall.seeSaid(from, id).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, from, id]);

  if (!it || !post) {
    return (
      <View style={{ padding: space.lg }}>
        <ScreenState state={view.error ? 'error' : it ? 'empty' : 'loading'} error={view.error} emptyTitle={t('That post is not here any more.')} emptyAction={{ title: t('To the wall'), onPress: () => router.dismissTo('/?show=wall') }} />
      </View>
    );
  }
  const writer = writerOf(post, it, view.person);
  const nameOf = (who: string): string => {
    if (!who) return t('You');
    if (post.from.startsWith('o:')) {
      const channel = post.from.slice(2);
      const number = it.channels.readerNumber(channel, who);
      return it.channels.readerName(channel, who) || (number ? t('Reader {n}', { n: number }) : t('A reader with no name'));
    }
    if (post.from.startsWith('c:')) return writer.name;
    return view.person(who).name;
  };
  // Under an own post: each one who wrote, with what was said back to them, the oldest first.
  const wrote = post.mine ? [...new Set(post.said.filter((s) => s.who).map((s) => s.who))] : [];
  const answers = post.mine ? (wrote.includes(to) ? to : (post.said.filter((s) => s.who).at(-1)?.who ?? '')) : '';
  const talks = post.mine ? wrote.map((who) => ({ who, lines: post.said.filter((s) => s.who === who || (!s.who && s.to === who)) })) : [{ who: '', lines: post.said }];
  const canWrite = post.mine ? !!answers && writer.replies : writer.replies;
  const seenBy = [...(post.seen ?? [])];

  const write = async () => {
    setBusy(true);
    try {
      await sayUnder(post, text, answers);
      setText('');
    } catch (error) {
      say(plainError(error));
    } finally {
      setBusy(false);
    }
  };

  const line = (s: Said) => {
    const mine = !s.who;
    const ground = mine ? mineOf(colors) : null;
    return (
      <View key={s.id} style={{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: space.sm }}>
        {mine ? null : post.from.startsWith('c:') || post.from.startsWith('o:') ? <KeyFace identity={s.who} name={nameOf(s.who)} size={32} /> : <KeyFace identity={s.who} name={nameOf(s.who)} avatar={view.person(s.who).avatar} size={32} />}
        <Pressable
          onPress={post.mine && s.who ? () => setTo(s.who) : undefined}
          disabled={!post.mine || !s.who}
          accessibilityLabel={`${nameOf(s.who)}, ${s.text}, ${rowTime(s.at, Date.now())}`}
          accessibilityHint={post.mine && s.who ? t('Tap to answer them') : undefined}
          style={{ maxWidth: '80%', borderRadius: radius.lg, paddingHorizontal: space.md, paddingVertical: space.sm, backgroundColor: ground?.fill ?? colors.surface, borderWidth: mine ? 0 : 1, borderColor: colors.border }}
        >
          {mine || !post.mine ? null : (
            <Text variant="label" color={colors.accentText}>
              {nameOf(s.who)}
            </Text>
          )}
          <Text color={ground?.ink ?? colors.text}>
            <LinkedText text={s.text} />
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <KeyboardPaddedView inset={insets.bottom} style={{ flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xl, gap: space.md }} keyboardShouldPersistTaps="handled">
        {post.from === ME ? (
          <View>
            <Text variant="heading">{t('Your post')}</Text>
            <Text variant="caption" tone="muted">
              {[...(post.lists ?? []), plural(Object.keys(post.to ?? {}).length, '{n} person', '{n} people')].join(' · ')}
            </Text>
          </View>
        ) : null}
        <PostCard post={post} view={{ ...view, it }} alone onMenu={menu.open} onSaid={say} />
        {post.mine && (Object.keys(post.reacts ?? {}).length > 0 || seenBy.length > 0) && post.from === ME ? (
          <TextButton title={Object.keys(post.reacts ?? {}).length > 0 ? t('Who reacted') : t('Who saw it')} onPress={() => setReacts(true)} />
        ) : null}
        {post.from === ME && Object.values(post.to ?? {}).some((how) => how !== 'got') ? (
          <Text variant="caption" tone="muted">
            {t('It has not reached: {names}. It goes to each as they open Erevos; an older Erevos does not show it.', { names: Object.entries(post.to ?? {}).filter(([, how]) => how !== 'got').map(([who]) => nameOf(who)).join(', ') })}
          </Text>
        ) : null}
        {post.said.length > 0 ? <SectionTitle title={post.mine ? t('Answers, for you alone') : t('Between you two')} /> : null}
        {talks.map(({ who, lines }) => (
          <View key={who || 'me'} style={{ gap: space.sm, paddingBottom: space.sm }}>
            {lines.map(line)}
          </View>
        ))}
      </ScrollView>
      {said ? <View style={{ padding: space.sm }}>{said}</View> : null}
      {canWrite ? (
        <WriteBar
          value={text}
          onChangeText={setText}
          onSend={() => void write()}
          most={MAX_SAY_TEXT}
          busy={busy}
          hint={post.mine ? t('Write only to {name}', { name: nameOf(answers) }) : t('Your answer')}
          line={post.mine ? undefined : t('Only {name} sees it.', { name: writer.name })}
        />
      ) : null}
      {menu.menu}
      <ReactionsSheet
        visible={reacts}
        list={Object.keys(post.reacts ?? {}).length > 0 ? Object.entries(post.reacts ?? {}).map(([who, emoji]) => ({ who, emoji, at: 0 })) : seenBy.map((who) => ({ who, emoji: '👀', at: 0 }))}
        nameOf={nameOf}
        onClose={() => setReacts(false)}
      />
    </KeyboardPaddedView>
  );
}
