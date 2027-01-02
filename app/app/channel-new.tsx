// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { ChannelFace } from '../components/channel-face';
import { Radio, SwitchRow } from '../components/choice-rows';
import { EyeIcon, PhotoIcon } from '../components/icons';
import { SettingsCard } from '../components/settings-list';
import { Button, Card, Chip, Field, Input, Page, Row, SectionTitle, Text, TextButton } from '../components/ui';
import { wallIpGate } from '../components/wall-gate';
import { LAST_POSTS } from '../lib/channels';
import { toBase64 } from '../lib/crypto';
import { plainError } from '../lib/error-text';
import { goBack } from '../lib/go-back';
import { lang, LANG_LABELS, LANGS, t } from '../lib/i18n';
import { pickSmall } from '../lib/pick-avatar';
import { TOPICS, type Topic } from '../lib/public-channels';
import { canOpenChannels } from '../lib/space-channels';
import { topicName } from '../lib/topic-name';
import { useWall } from '../lib/use-wall';
import { MAX_ABOUT } from '../lib/wall-items';
import { MAX_READERS } from '../lock/channels-data';
import { MAX_NAME } from '../lock/e2e-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';

// A new channel (docs/channels.md), or, with `id`, what one says of itself: a name is enough, the
// rest is chosen already and changes at any time.

export default function ChannelNew() {
  const { id = '', open: opens = '' } = useLocalSearchParams<{ id?: string; open?: string }>();
  const colors = useColors();
  const { it } = useWall();
  const [name, setName] = useState('');
  const [about, setAbout] = useState('');
  const [picture, setPicture] = useState('');
  // Who comes in: whoever has the link, whoever is let in, or everyone.
  const [who, setWho] = useState<'link' | 'asks' | 'all'>(opens === '1' && canOpenChannels() ? 'all' : 'link');
  const [topic, setTopic] = useState<Topic | ''>('');
  const [language, setLanguage] = useState<string>(lang());
  const [old, setOld] = useState(true);
  const [replies, setReplies] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const was = id && it ? it.channels.own().find((c) => c.id === id) : undefined;
  const wasOpen = id && it ? it.open.own().find((c) => c.id === id) : undefined;
  const all = id ? !!wasOpen : who === 'all';

  // Read once, as it opens: what is typed stays.
  const ready = !!it;
  useEffect(() => {
    if (wasOpen) {
      setName(wasOpen.name);
      setAbout(wasOpen.about);
      setPicture(wasOpen.picture);
      setTopic(TOPICS.find((one) => one === wasOpen.topic) ?? '');
      setLanguage(wasOpen.lang);
      return;
    }
    if (!was) return;
    setName(was.name);
    setAbout(was.about);
    setPicture(was.picture);
    setWho(was.asks ? 'asks' : 'link');
    setOld(was.old);
    setReplies(was.replies);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, id]);

  const pick = async () => {
    setNote('');
    try {
      const bytes = await pickSmall();
      if (bytes) setPicture(toBase64(bytes));
    } catch (error) {
      setNote(plainError(error));
    }
  };

  const save = async () => {
    if (!it || (all && !(await wallIpGate()))) return;
    setBusy(true);
    setNote('');
    try {
      const its = { name, about, picture, asks: who === 'asks', old, replies };
      const openly = { name, about, picture, topic, lang: language };
      if (id) {
        await (all ? it.open.change(id, openly) : it.channels.change(id, its));
        goBack();
      } else {
        const made = await (all ? it.open.create(openly) : it.channels.create(its));
        router.replace({ pathname: '/channel', params: { id: made } });
      }
    } catch (error) {
      setNote(plainError(error));
      setBusy(false);
    }
  };

  return (
    <Page>
      <Text variant="title">{id ? t('The channel') : t('New channel')}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Pressable onPress={() => void pick()} accessibilityRole="button" accessibilityLabel={picture ? t('Change the picture') : t('Add a picture')} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
          <ChannelFace id={id || '00de'} name={name || t('Channel')} picture={picture} size={84} />
          <View style={{ position: 'absolute', right: -4, bottom: -4, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
            <PhotoIcon color={colors.text} size={17} />
          </View>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Field label={t('Name')}>
            <Input value={name} onChangeText={setName} maxLength={MAX_NAME} placeholder={t('The corner bakery')} autoFocus={!id} />
          </Field>
        </View>
      </View>
      {picture ? <TextButton title={t('Without a picture')} onPress={() => setPicture('')} /> : null}
      <Field label={t('Description')}>
        <Input value={about} onChangeText={setAbout} maxLength={MAX_ABOUT} placeholder={t('What you will write, in a line')} multiline />
      </Field>

      {wasOpen ? null : (
        <>
          <SectionTitle title={t('Who comes in')} />
          <SettingsCard>
            {[
              <Radio key="link" title={t('Whoever has the link')} line={t('Private, up to {n} readers.', { n: MAX_READERS })} on={who === 'link'} onPress={() => setWho('link')} />,
              <Radio key="asks" title={t('Whoever I accept')} line={t('Private, you are asked for each one.')} on={who === 'asks'} onPress={() => setWho('asks')} />,
              ...(id || !canOpenChannels() ? [] : [<Radio key="all" title={t('Everyone, publicly')} line={t('Public: anyone finds it in the list, and the server can read it.')} on={who === 'all'} onPress={() => setWho('all')} />]),
            ]}
          </SettingsCard>
        </>
      )}

      {all ? (
        <>
          <Card>
            <Row style={{ alignItems: 'flex-start' }}>
              <EyeIcon color={colors.accentText} size={22} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="bodyStrong">{t('What you write here is public')}</Text>
                <Text variant="caption" tone="muted">
                  {t('It is not encrypted: anyone may read it, copy it and pass it on, and whoever runs the server too. Your name, your number and your chats do not show.')}
                </Text>
              </View>
            </Row>
          </Card>
          <SectionTitle title={t('What it is about')} />
          <Row wrap>
            {[...TOPICS, '' as const].map((one) => (
              <Chip key={one || 'other'} label={topicName(one)} selected={topic === one} onPress={() => setTopic(one)} />
            ))}
          </Row>
          <SectionTitle title={t('You write in')} />
          <Row wrap>
            {LANGS.map((one) => (
              <Chip key={one} label={LANG_LABELS[one]} selected={language === one} onPress={() => setLanguage(one)} />
            ))}
          </Row>
        </>
      ) : (
        <>
          <SectionTitle title={t('The readers')} />
          <SettingsCard>
            <SwitchRow title={t('See the last {n} posts', { n: LAST_POSTS })} line={t('Those who come later.')} on={old} onChange={setOld} />
            <SwitchRow title={t('May answer you')} line={t('You alone see the answer.')} on={replies} onChange={setReplies} />
          </SettingsCard>
        </>
      )}

      {note ? <Text color={colors.danger}>{note}</Text> : null}
      <Button title={id ? t('Save') : all ? t('Make the public channel') : t('Make the channel')} onPress={() => void save()} disabled={!it || busy || !name.trim()} loading={busy} />
      {all ? null : (
        <Text variant="caption" tone="muted">
          {t('What you write is encrypted for each reader on their own: the server does not read it, and no reader sees who else reads.')}
        </Text>
      )}
    </Page>
  );
}
