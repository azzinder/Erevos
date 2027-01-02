// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';

import { FactRow } from '../components/choice-rows';
import { EyeIcon, PersonIcon } from '../components/icons';
import { KeyFace } from '../components/key-face';
import { QrCode } from '../components/QrCode';
import { ScreenState } from '../components/screen-state';
import { SettingsCard } from '../components/settings-list';
import { Button, Card, Input, Page, Row, SectionTitle, Text, TextButton } from '../components/ui';
import { ask } from '../lib/alert';
import { copyText } from '../lib/clipboard';
import { plainError } from '../lib/error-text';
import { goBack } from '../lib/go-back';
import { plural, t } from '../lib/i18n';
import { rowTime } from '../lib/inbox';
import { readersLine } from '../lib/topic-name';
import { useWall } from '../lib/use-wall';
import { MAX_READERS } from '../lock/channels-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';

// An own channel's link and readers: its QR code, a new link, who asks and who reads, to let in or
// take out. This list is on this phone alone.

const FIND_FROM = 12;

export default function ChannelReaders() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const colors = useColors();
  const { it, error } = useWall();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [query, setQuery] = useState('');
  const own = it?.channels.own().find((c) => c.id === id);
  const openly = it?.open.own().find((c) => c.id === id);
  const run = async (action: () => Promise<unknown>, done = '') => {
    setBusy(true);
    setNote('');
    try {
      await action();
      setNote(done);
    } catch (reason) {
      setNote(plainError(reason));
    } finally {
      setBusy(false);
    }
  };
  const share = (link: string) =>
    run(async () => {
      if (Platform.OS !== 'web') return void (await Share.share({ message: link }));
      if (await copyText(link)) setTimeout(() => setNote(t('The link is copied.')), 0);
    });
  if (openly) {
    return (
      <Page>
        <Text variant="title">{t('Link and readers')}</Text>
        <Card style={{ alignItems: 'center', gap: space.md }}>
          <QrCode text={openly.link} size={260} />
          <Button title={Platform.OS === 'web' ? t('Copy the link') : t('Share it')} compact onPress={() => void share(openly.link)} disabled={busy} />
          <Text variant="caption" tone="muted" style={{ textAlign: 'center' }}>
            {t('Anyone finds it in the list too, once it has a post.')}
          </Text>
        </Card>
        {note ? <Text accessibilityLiveRegion="polite">{note}</Text> : null}
        <SettingsCard>
          {[<FactRow key="readers" icon={<PersonIcon color={colors.accentText} size={22} />} title={readersLine(openly.readers)} line={t('Roughly, as the server counts them. Who they are it does not know, and nor do you.')} />]}
        </SettingsCard>
        <TextButton title={t('Back to the channel')} onPress={() => goBack()} />
      </Page>
    );
  }
  if (!it || !own) {
    return (
      <Page>
        <ScreenState state={error ? 'error' : it ? 'empty' : 'loading'} error={error} emptyTitle={t('That channel is not here any more.')} />
      </Page>
    );
  }
  const named = (r: { who: string; name: string }) => r.name || t('Reader {n}', { n: it.channels.readerNumber(id, r.who) });
  const shown = [...own.readers].sort((a, b) => b.since - a.since).filter((r) => named(r).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const fresh = () =>
    ask(t('Make a new link?'), t('The link and QR code you gave stop working. Your readers stay.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('New link'), onPress: () => void run(() => it.channels.newLink(id), t('The new link is ready.')) },
    ]);
  const out = (r: { who: string; name: string }) =>
    ask(t('Take out {name}?', { name: named(r) }), t('Nothing more goes to them, and they are not told. What they already have stays with them.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Take out'), style: 'destructive', onPress: () => void run(() => it.channels.remove(id, r.who)) },
    ]);
  return (
    <Page>
      <Text variant="title">{t('Readers')}</Text>
      <Text tone="muted">{t('{n} of {count}', { n: own.readers.length, count: MAX_READERS })}</Text>
      <Card style={{ alignItems: 'center', gap: space.md }}>
        <QrCode text={own.link} size={280} />
        <Row wrap style={{ justifyContent: 'center' }}>
          <Button title={Platform.OS === 'web' ? t('Copy the link') : t('Share it')} compact onPress={() => void share(own.link)} disabled={busy} />
          <Button title={t('New link')} kind="secondary" compact onPress={fresh} disabled={busy} />
        </Row>
        <Text variant="caption" tone="muted" style={{ textAlign: 'center' }}>
          {own.asks ? t('Whoever has the link asks, and you let them in.') : t('Whoever has the link comes in, up to {n} readers.', { n: MAX_READERS })}
        </Text>
      </Card>
      {note ? <Text accessibilityLiveRegion="polite">{note}</Text> : null}

      {own.waiting.length > 0 ? (
        <>
          <SectionTitle title={t('They ask to read it')} />
          <SettingsCard>
            {own.waiting.map((r) => (
              <View key={r.who} style={{ padding: space.md, gap: space.sm }}>
                <Row>
                  <KeyFace identity={r.who} name={r.name} size={40} />
                  <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                    {r.name || t('Someone with no name')}
                  </Text>
                </Row>
                <Row>
                  <Button title={t('Let in')} compact disabled={busy} onPress={() => void run(() => it.channels.answer(id, r.who, true))} />
                  <Button title={t('No')} kind="secondary" compact disabled={busy} onPress={() => void run(() => it.channels.answer(id, r.who, false))} />
                </Row>
              </View>
            ))}
          </SettingsCard>
        </>
      ) : null}

      <SectionTitle title={t('They read it')} />
      {own.readers.length > FIND_FROM ? <Input value={query} onChangeText={setQuery} placeholder={t('Search')} accessibilityLabel={t('Search')} /> : null}
      {own.readers.length === 0 ? <Text tone="muted">{t('No one yet. Give the link to whoever you want.')}</Text> : null}
      {shown.length > 0 ? (
        <SettingsCard>
          {shown.map((r) => {
            const due = it.channels.dueTo(id, r.who);
            return (
              <View key={r.who} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: 10 }}>
                <KeyFace identity={r.who} name={named(r)} size={40} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {named(r)}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {due > 0 ? plural(due, '{n} post has not gone to them yet', '{n} posts have not gone to them yet') : t('Since {when}', { when: rowTime(r.since, Date.now()) })}
                  </Text>
                </View>
                <TextButton title={t('Take out')} onPress={() => out(r)} />
              </View>
            );
          })}
        </SettingsCard>
      ) : null}
      <FactRow icon={<EyeIcon color={colors.accentText} crossed />} title={t('You alone see this list')} />
      <TextButton title={t('Back to the channel')} onPress={() => goBack()} />
    </Page>
  );
}
