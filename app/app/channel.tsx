// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';

import { ChannelPage } from '../components/channel-page';
import { ChannelJoin, ChannelLinkAsk } from '../components/channel-join';
import { PublicJoin } from '../components/public-join';
import { Page, Text } from '../components/ui';
import { t } from '../lib/i18n';
import { canWall } from '../lib/space-channels';
import { checkChannelLink, checkPublicLink } from '../lib/wall-items';

// A channel (docs/channels.md): the page of one made here or followed (`id`); what one says of
// itself before it is followed, from its link or its scanned QR code, erevos://channel?d=..., or ?p=... for a public one; or,
// with neither, where to put a link. Of a private one nothing is asked before Follow is tapped. What a
// public one says, and its last posts, is asked of its relay as the page opens, once the warning
// about this phone's address was answered (components/wall-gate.ts); no one is told who asked.

export default function Channel() {
  const params = useLocalSearchParams<Record<string, string>>();
  if (!canWall()) {
    return (
      <Page>
        <Text variant="title">{t('Channels')}</Text>
        <Text tone="muted">{t('This build of Erevos has no wall yet. Update it to read and make channels.')}</Text>
      </Page>
    );
  }
  const id = params.id ?? '';
  if (/^[0-9a-f]{64}$/.test(id)) return <ChannelPage key={id} id={id} />;
  const open = (channel: string) => router.replace({ pathname: '/channel', params: { id: channel } });
  const found = checkPublicLink(params);
  if (found) return <PublicJoin key={found.id} link={found} onIn={open} />;
  if (!params.d && !params.b && !params.p) return <ChannelLinkAsk />;
  const link = checkChannelLink(params);
  if (!link) {
    return (
      <Page>
        <Text variant="title">{t('Not a channel’s link')}</Text>
        <Text tone="muted">{t('This link does not hold a channel Erevos can follow. Ask for it again, whole.')}</Text>
      </Page>
    );
  }
  return <ChannelJoin link={link} onIn={open} />;
}
