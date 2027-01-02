// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChannelFace } from '../components/channel-face';
import { EyeIcon, SearchIcon } from '../components/icons';
import { ScreenState } from '../components/screen-state';
import { Button, Chip, Input, Page, Row, Text } from '../components/ui';
import { wallIpGate } from '../components/wall-gate';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { findChannels, TOPICS, type Listed } from '../lib/public-channels';
import { NoChannelsError } from '../lib/relay';
import { canOpenChannels, type SpaceWall } from '../lib/space-channels';
import { topicName } from '../lib/topic-name';
import { useWall } from '../lib/use-wall';
import { publicLink } from '../lib/wall-items';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

// The public channels on this phone's server (docs/channels.md): the whole list comes here, and is
// searched here, so the server does not learn what was looked for: nor by the pictures, which are
// not asked for while the list is narrowed. It proposes none: those that wrote last stand first.

export default function FindChannels() {
  const { it } = useWall(false);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState<Listed[] | null>(null);
  const [error, setError] = useState('');
  const [none, setNone] = useState(false);
  const [words, setWords] = useState('');
  const [topic, setTopic] = useState('');
  const shown = useMemo(() => findChannels(rows ?? [], words, topic), [rows, words, topic]);

  const load = useCallback(async () => {
    if (!it) return;
    setError('');
    setNone(false);
    try {
      if (!(await wallIpGate())) return setError(t('Not asked for.'));
      setRows(await it.open.catalogue());
    } catch (reason) {
      if (reason instanceof NoChannelsError) setNone(true);
      else setError(plainError(reason));
    }
  }, [it]);
  useEffect(() => void load(), [load]);

  if (!canOpenChannels()) return <Page><Text tone="muted">{t('This build of Erevos cannot read public channels yet. Update it.')}</Text></Page>;

  const head = (
    <View style={{ gap: space.md, paddingBottom: space.sm }}>
      <Text variant="title">{t('Find channels')}</Text>
      {none ? null : (
        <>
          <View>
            <Input value={words} onChangeText={setWords} placeholder={t('Search')} accessibilityLabel={t('Search the public channels')} autoCorrect={false} returnKeyType="search" style={{ paddingLeft: 46, borderRadius: radius.pill }} />
            <View pointerEvents="none" style={{ position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
              <SearchIcon color={colors.textMuted} size={20} />
            </View>
          </View>
          <Row wrap>
            <Chip label={t('Everything')} selected={!topic} onPress={() => setTopic('')} />
            {TOPICS.map((one) => (
              <Chip key={one} label={topicName(one)} selected={topic === one} onPress={() => setTopic(one)} />
            ))}
          </Row>
        </>
      )}
    </View>
  );
  const empty = none ? (
    <ScreenState state="empty" emptyTitle={t('Your server has no public channels')} emptyText={t('Whoever runs it has not opened them. You can still follow any channel you have a link for, and make private ones.')} emptyAction={{ title: t('Follow with a link'), onPress: () => router.push('/channel') }} />
  ) : error ? (
    <ScreenState state="error" error={error} onRetry={() => void load()} />
  ) : rows === null ? (
    <ScreenState state="loading" what={t('Reading the list…')} />
  ) : rows.length === 0 ? (
    <ScreenState state="empty" emptyTitle={t('No public channel yet')} emptyText={t('Make the first one: you write, and whoever wants reads.')} emptyAction={{ title: t('Make a channel'), onPress: () => router.push('/channel-new?open=1') }} />
  ) : (
    <ScreenState state="empty" emptyTitle={t('No channel found')} emptyText={t('Try fewer words, or all the topics.')} />
  );
  return (
    <FlatList<Listed>
      style={{ flex: 1, backgroundColor: colors.ground }}
      data={shown}
      removeClippedSubviews={false}
      keyExtractor={(row) => row.id}
      ListHeaderComponent={head}
      ListEmptyComponent={empty}
      ListFooterComponent={
        rows && rows.length > 0 ? (
          <Row style={{ paddingTop: space.lg, alignItems: 'flex-start' }}>
            <EyeIcon color={colors.accentText} crossed size={18} />
            <Text variant="caption" tone="muted" style={{ flex: 1 }}>
              {Platform.OS === 'web' ? t('The search is done in your browser. The server does not learn what you looked for.') : t('The search is done on your phone. The server does not learn what you looked for.')}
            </Text>
          </Row>
        ) : undefined
      }
      contentContainerStyle={{ width: '100%', maxWidth: 760, alignSelf: 'center', padding: space.lg, paddingBottom: insets.bottom + space.xl }}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => (it ? <FoundRow row={item} it={it} looking={!!words.trim() || !!topic} /> : null)}
    />
  );
}

function FoundRow({ row, it, looking }: { row: Listed; it: SpaceWall; looking: boolean }) {
  const colors = useColors();
  const [picture, setPicture] = useState('');
  useEffect(() => {
    if (!row.picture) return;
    let active = true;
    void it.open.pictureOf(row.id, looking).then((got) => active && got && setPicture(got), () => undefined);
    return () => {
      active = false;
    };
  }, [it, row.id, row.picture, looking]);
  const mine = it.open.isOwn(row.id);
  const follows = it.open.followed(row.id)?.state === 'in';
  const open = () =>
    mine || follows
      ? router.push({ pathname: '/channel', params: { id: row.id } })
      : void it.open.linkOf(row).then((link) => router.push(`/channel?${publicLink(link).split('?')[1]}` as '/channel'), () => undefined);
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={[row.name, row.about, mine ? t('Yours') : follows ? t('You follow it') : ''].filter(Boolean).join(', ')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10, paddingHorizontal: space.xs, borderRadius: radius.lg, backgroundColor: pressed ? colors.surfacePressed : 'transparent' })}
    >
      <ChannelFace id={row.id} name={row.name} picture={picture} size={52} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {row.name}
        </Text>
        {row.about ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {row.about}
          </Text>
        ) : null}
      </View>
      <Button title={mine ? t('Yours') : follows ? t('You follow it') : t('See it')} kind={mine || follows ? 'secondary' : 'primary'} compact onPress={open} />
    </Pressable>
  );
}
