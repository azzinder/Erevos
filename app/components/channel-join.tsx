// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { LAST_POSTS } from '../lib/channels';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { pastedLink } from '../lib/open-link';
import { readQrPhoto } from '../lib/read-qr';
import { useWall } from '../lib/use-wall';
import { bundleHue } from '../lib/wall-hue';
import { channelLink, parseChannelLink, parsePublicLink, publicLink, type ChannelLink } from '../lib/wall-items';
import { MAX_NAME } from '../lock/e2e-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { ChannelFace } from './channel-face';
import { FactRow } from './choice-rows';
import { EyeIcon, LockIcon, PersonIcon } from './icons';
import { wallIpGate } from './wall-gate';
import { SettingsCard } from './settings-list';
import { Button, Card, Field, Input, Page, Text, TextButton } from './ui';

// Following a private channel: first who sees whom is said, then it is asked for. Its picture and
// description come once it lets this phone in, as the link holds only its name.

export function ChannelJoin({ link, onIn }: { link: ChannelLink; onIn: (id: string) => void }) {
  const colors = useColors();
  const { it } = useWall();
  const [name, setName] = useState('');
  const [named, setNamed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const follow = async () => {
    if (!it || !(await wallIpGate())) return;
    setBusy(true);
    setNote('');
    try {
      onIn(await it.channels.follow(link, named ? name : ''));
    } catch (error) {
      setNote(plainError(error));
      setBusy(false);
    }
  };

  return (
    <Page>
      <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
        <ChannelFace id={bundleHue(link.bundle)} name={link.name} size={96} />
        <Text variant="title" style={{ textAlign: 'center' }}>
          {link.name || t('Channel')}
        </Text>
        <Text tone="muted">{t('Private channel')}</Text>
      </View>
      <SettingsCard inset={space.lg}>
        <FactRow icon={<EyeIcon color={colors.accentText} crossed />} title={t('The other readers do not see you')} line={t('Nor do you see them.')} />
        <FactRow
          icon={<PersonIcon color={colors.accentText} size={22} />}
          title={named ? t('You come in with a name') : t('You come in without a name')}
          line={named ? t('Only whoever writes the channel sees it.') : t('Whoever writes it sees a reader with no name, and which posts that reader read.')}
          end={<TextButton title={named ? t('No name') : t('Give a name')} onPress={() => setNamed(!named)} />}
        />
        <FactRow icon={<LockIcon color={colors.accentText} size={22} />} title={t('Encrypted')} line={t('The server does not read what is written.')} />
      </SettingsCard>
      {named ? (
        <Field label={t('Your name in the channel')}>
          <Input value={name} onChangeText={setName} maxLength={MAX_NAME} autoFocus />
        </Field>
      ) : null}
      <Text variant="caption" tone="muted">
        {link.asks ? t('Its owner lets each reader in: it shows on your wall once they say yes.') : t('You may also see its last {n} posts. It makes no sound unless you ask for it.', { n: LAST_POSTS })}
      </Text>
      {note ? <Text color={colors.danger}>{note}</Text> : null}
      <Button title={link.asks ? t('Ask to follow') : t('Follow')} onPress={() => void follow()} disabled={!it || busy || (named && !name.trim())} loading={busy} />
    </Page>
  );
}

/** Where a channel's link is put: pasted, or read from its QR code. */
export function ChannelLinkAsk() {
  const colors = useColors();
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const open = (from: string) => {
    const pasted = pastedLink(from);
    const found = parsePublicLink(pasted);
    if (found) return router.replace(`/channel?${publicLink(found).split('?')[1]}` as '/channel');
    const link = parseChannelLink(pasted);
    if (!link) return setNote(t('That is not a channel’s link. It starts with erevos://channel'));
    const query = channelLink(link).split('?')[1];
    router.replace(`/channel?${query}` as '/channel');
  };
  const scan = async () => {
    setNote('');
    try {
      const read = await readQrPhoto('camera');
      if (read === null) return;
      if (read) open(read);
      else setNote(t('No QR code was found in the photo. Take it again closer, with all of the code in it.'));
    } catch (error) {
      setNote(plainError(error));
    }
  };
  return (
    <Page>
      <Text variant="title">{t('Follow with a link')}</Text>
      <Text tone="muted">{t('Whoever writes a channel gives you its link or its QR code. You see what it is before you follow it.')}</Text>
      <Card>
        <Input value={text} onChangeText={setText} placeholder="erevos://channel?…" accessibilityLabel={t('The channel’s link')} autoCapitalize="none" autoCorrect={false} />
        <Button title={t('Open the link')} onPress={() => open(text)} disabled={!text.trim()} />
        <Button title={t('Scan a QR code')} kind="secondary" onPress={() => void scan()} />
      </Card>
      {note ? <Text color={colors.danger}>{note}</Text> : null}
    </Page>
  );
}
