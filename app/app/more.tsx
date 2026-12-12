// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { BottomBar, useBarRoom } from '../components/bottom-bar';
import { SettingsCard, SettingsRow } from '../components/settings-list';
import { Page, Text } from '../components/ui';
import { moreItems } from '../lib/bottom-bar';
import { canGroup, canPublicGroup } from '../lib/core';
import { linkedRole } from '../lib/devices';
import { t } from '../lib/i18n';
import { useModules } from '../lib/modules';
import { nearbyOn } from '../lib/nearby-links';
import { HAS_LINKS, HAS_RADIO } from '../lib/radio';
import { knownRelayLine } from '../lib/relay-line';
import { currentSpace } from '../lock/keys';

// The open space, for what home last learned of its server; none for a moment as it closes.
function spaceNow(): number | null {
  try {
    return currentSpace().space;
  } catch {
    return null;
  }
}

/**
 * «Others» (Clear view, Κ2, Κ6): the fourth tab of the bar, with what does not fit in four. First
 * Remind me and Invite someone, which the home screen has no buttons for in Clear view; then the
 * Collection, Devices and Settings; then what the home's «⋯» held, and the guide: each with a line
 * that says what it is for.
 */
export default function More() {
  const modules = useModules();
  const barRoom = useBarRoom();
  const erevos = modules.has('erevos');
  const own = linkedRole() !== 'linked';
  const items = moreItems({
    collection: modules.has('collection'),
    erevos,
    // As on home: an invitation needs the space's server ready, and is the phone's to give, not a linked device's.
    invite: own && knownRelayLine(spaceNow()) === 'ready',
    groups: canGroup() && own,
    publicGroups: canPublicGroup() && own,
    messages: erevos || modules.has('sms') || modules.has('nostr') || modules.has('matrix') || modules.has('xmpp'),
    nearby: HAS_LINKS ? (nearbyOn() ? 'on' : 'off') : null,
    radio: HAS_RADIO,
  });
  return (
    <>
      <Page>
        <Text variant="title">{t('Others')}</Text>
        <SettingsCard>
          {items.map((item) => (
            // Home opens on its reminder, as the bar goes to it.
            <SettingsRow key={item.href} title={t(item.title)} detail={t(item.detail)} onPress={() => (item.href.startsWith('/?') ? router.navigate(item.href as Href) : router.push(item.href as Href))} />
          ))}
        </SettingsCard>
        <View style={{ height: barRoom }} />
      </Page>
      <BottomBar current="more" />
    </>
  );
}
