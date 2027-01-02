// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';

import { FoundRow } from '../components/found-row';
import { Page, Text } from '../components/ui';
import { t } from '../lib/i18n';
import { useStarred } from '../lib/use-starred';

// The starred messages of the open space's chats, the latest first, from the home screen's menu: its
// Erevos chats and groups, and its chats on Matrix, XMPP and Nostr and its SMS (lib/stars.ts), each
// with its network beside its chat's name. A tap opens the chat at the message. A message is
// starred, or not, from its menu in the chat (held down), on this device only. A starred message
// deleted, or of a chat left, goes from among them; one only older than what its chat keeps stays,
// and its chat opens where it was. Hidden chats' starred messages, and those of a hidden place's own
// accounts, are in each chat's details.

export default function StarredScreen() {
  const rows = useStarred();
  const now = Date.now();

  return (
    <Page>
      <Text variant="title">{t('Starred messages')}</Text>
      {rows && rows.length === 0 ? <Text tone="muted">{t('No starred messages. Press and hold a message in a chat, then tap Star.')}</Text> : null}
      {(rows ?? []).map((m) => (
        <FoundRow key={m.key} name={m.name} line={m.line} at={m.at} now={now} starred onPress={() => router.push(m.href)} />
      ))}
    </Page>
  );
}
