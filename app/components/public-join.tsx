// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { plainError } from '../lib/error-text';
import { plural, t } from '../lib/i18n';
import { rowTime } from '../lib/inbox';
import type { Preview } from '../lib/public-channels';
import { canOpenChannels } from '../lib/space-channels';
import { useWall } from '../lib/use-wall';
import type { PublicLink } from '../lib/wall-items';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { ChannelFace } from './channel-face';
import { FactRow } from './choice-rows';
import { EyeIcon, PencilIcon } from './icons';
import { ReportSheet } from './report-sheet';
import { ScreenState } from './screen-state';
import { SettingsCard } from './settings-list';
import { Button, Card, Page, SectionTitle, Text, TextButton } from './ui';
import { useSaid } from './wall';
import { wallIpGate } from './wall-gate';

// A public channel before it is followed: what it says of itself and its last posts, as its server
// gives them, and who sees what. Following says nothing to it.

const SHOWN = 5;

export function PublicJoin({ link, onIn }: { link: PublicLink; onIn: (id: string) => void }) {
  const colors = useColors();
  const { it } = useWall();
  const { said, say } = useSaid();
  const [seen, setSeen] = useState<Preview | null>(null);
  const [error, setError] = useState('');
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [reports, setReports] = useState(false);
  const known = it ? it.open.isOwn(link.id) || it.open.followed(link.id)?.state === 'in' : false;

  useEffect(() => {
    if (!it || !canOpenChannels()) return;
    // One of one's own, or followed already, opens as it is.
    if (known) return onIn(link.id);
    let active = true;
    setError('');
    void wallIpGate()
      .then((yes) => (yes ? it.open.preview(link) : null))
      .then(
        (preview) => active && (preview ? setSeen(preview) : setError(t('Not asked for.'))),
        (reason) => active && setError(plainError(reason)),
      );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [it, link.id, link.relay, turn]);

  const follow = async () => {
    if (!it) return;
    setBusy(true);
    setNote('');
    try {
      onIn(await it.open.follow(link));
    } catch (reason) {
      setNote(plainError(reason));
      setBusy(false);
    }
  };

  if (!canOpenChannels()) return <Page><Text tone="muted">{t('This build of Erevos cannot read public channels yet. Update it.')}</Text></Page>;
  const name = seen?.name ?? link.name;
  return (
    <Page>
      <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
        <ChannelFace id={link.id} name={name} picture={seen?.picture} size={96} />
        <Text variant="title" style={{ textAlign: 'center' }}>
          {name || t('Channel')}
        </Text>
        {seen?.about ? (
          <Text tone="muted" style={{ textAlign: 'center' }}>
            {seen.about}
          </Text>
        ) : null}
      </View>
      <SettingsCard inset={space.lg}>
        <FactRow icon={<EyeIcon color={colors.accentText} />} title={t('Public channel')} line={t('Anyone may read what it writes, and the server too.')} />
        <FactRow icon={<EyeIcon color={colors.accentText} crossed />} title={t('That you follow it does not show')} line={t('Neither to the channel nor to its readers.')} />
        <FactRow icon={<PencilIcon color={colors.accentText} size={22} />} title={t('Signed')} line={t('No one else can write in its name.')} />
      </SettingsCard>
      {note ? <Text color={colors.danger}>{note}</Text> : null}
      {seen ? <Button title={t('Follow')} onPress={() => void follow()} disabled={busy} loading={busy} /> : null}
      {seen ? null : <ScreenState state={error ? 'error' : 'loading'} error={error} what={t('Asking the server…')} onRetry={() => setTurn((n) => n + 1)} />}
      {seen && seen.posts.length > 0 ? <SectionTitle title={t('Latest')} /> : null}
      {seen?.posts.slice(0, SHOWN).map((post) => (
        <Card key={post.id}>
          {post.text ? <Text numberOfLines={6}>{post.text}</Text> : null}
          <Text variant="caption" tone="muted">
            {[rowTime(post.at, Date.now()), post.photos ? plural(post.photos, '{n} photo', '{n} photos') : ''].filter(Boolean).join(' · ')}
          </Text>
        </Card>
      ))}
      {said}
      {seen ? <TextButton title={t('Report it')} onPress={() => setReports(true)} /> : null}
      <ReportSheet of={reports ? { id: link.id, relay: link.relay, name } : null} onClose={() => setReports(false)} onSaid={say} />
    </Page>
  );
}
