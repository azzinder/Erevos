// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams, type Href } from 'expo-router';

import { OtherNetworksCard } from '../components/other-networks';
import { Button, Card, Page, Text } from '../components/ui';
import { t } from '../lib/i18n';
import { isOwner } from '../lock/contacts-data';

// The same person on other networks, for any chat (#141): from a chat held down on home
// (components/chat-actions.tsx), its name for joins (lib/person-links.ts chatKey) and its name.
// A contact's card shows the same on itself (app/contact-card.tsx).

export default function Person() {
  const params = useLocalSearchParams<{ key?: string; name?: string }>();
  const key = typeof params.key === 'string' && isOwner(params.key) ? params.key : '';
  const name = typeof params.name === 'string' ? params.name.slice(0, 200) : '';
  return (
    <Page>
      <Text variant="title">{name || t('Same person elsewhere')}</Text>
      {key ? (
        <OtherNetworksCard keys={[key]} alone={
            <Card>
              <Text tone="muted">{t('Turn on another network in Modules to join this chat to the same person there.')}</Text>
              <Button title={t('Open Modules')} kind="secondary" compact onPress={() => router.push('/modules' as Href)} />
            </Card>
          } />
      ) : (
        <Text tone="muted">{t('This chat cannot be joined to another.')}</Text>
      )}
    </Page>
  );
}
