// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { BottomBar, useBarRoom } from '../components/bottom-bar';
import { SettingsCard, SettingsRow } from '../components/settings-list';
import { Page, Text } from '../components/ui';
import { moreItems } from '../lib/bottom-bar';
import { t } from '../lib/i18n';
import { useModules } from '../lib/modules';

/**
 * «Others» (Clear view, Κ2): the fourth tab of the bar, with what does not fit in four. The
 * Collection, Devices, Settings and the guide, each with a line that says what it is for.
 */
export default function More() {
  const modules = useModules();
  const barRoom = useBarRoom();
  return (
    <>
      <Page>
        <Text variant="title">{t('Others')}</Text>
        <SettingsCard>
          {moreItems({ collection: modules.has('collection') }).map((item) => (
            <SettingsRow key={item.href} title={t(item.title)} detail={t(item.detail)} onPress={() => router.push(item.href as Href)} />
          ))}
        </SettingsCard>
        <View style={{ height: barRoom }} />
      </Page>
      <BottomBar current="more" />
    </>
  );
}
