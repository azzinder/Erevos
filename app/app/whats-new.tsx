// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { GuideText } from '../components/guide';
import { Card, Chip, Page, Row, Text } from '../components/ui';
import { t } from '../lib/i18n';
import { CURRENT_BUILD } from '../lib/release-look';
import { whatsNewFor } from '../lib/whats-new';
import { setToldOn, toldOn } from '../lib/whats-new-told';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

// What's new (Settings → General → What's new, Updates, and the line above the chats after an update, #191): what each version changed, newest
// first, by its number alone, what changes for you first, then what changed under the hood
// (lib/whats-new.ts).

const VERSION = Constants.expoConfig?.version ?? '0.0.0';

export default function WhatsNewScreen() {
  const colors = useColors();
  // Whether Erevos says at the top of the chats that it was updated (#191, lib/whats-new-told.ts).
  const [told, setTold] = useState<boolean | null>(null);
  useEffect(() => {
    void toldOn().then(setTold, () => undefined);
  }, []);
  const chooseTold = (on: boolean) => {
    setTold(on);
    void setToldOn(VERSION, CURRENT_BUILD, on).catch(() => undefined);
  };
  return (
    <Page>
      <Text variant="title">{t("What's new")}</Text>
      <Text tone="muted">{t('What each version of Erevos changed, the newest first.')}</Text>
      {told === null ? null : (
        <Card>
          <Text variant="label" tone="muted">
            {t('After an update')}
          </Text>
          <Row wrap>
            <Chip label={t('Say it above the chats')} selected={told} onPress={() => chooseTold(true)} />
            <Chip label={t('Say nothing')} selected={!told} onPress={() => chooseTold(false)} />
          </Row>
        </Card>
      )}
      {whatsNewFor(VERSION).map(({ version, forYou, underTheHood }) => (
        <Card key={version ?? 'next'}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
            <Text variant="heading">{version ?? t('Not out yet')}</Text>
            {version === VERSION ? (
              <Text
                variant="label"
                color={colors.accentText}
                style={{ paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: withAlpha(colors.primary, 0.14), overflow: 'hidden' }}
              >
                {t('This version')}
              </Text>
            ) : null}
          </View>
          <Kind title={t('For you')} items={forYou} />
          <Kind title={t('Under the hood')} items={underTheHood} />
        </Card>
      ))}
    </Page>
  );
}

/** One kind of a version's changes, under its name; nothing when the version has none of it. */
function Kind({ title, items }: { title: string; items: string[] }) {
  const colors = useColors();
  if (items.length === 0) return null;
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="label" tone="muted">
        {title}
      </Text>
      {items.map((item) => (
        <View key={item} style={{ flexDirection: 'row', gap: space.sm }}>
          <Text color={colors.accentText} style={{ lineHeight: 24, width: 12 }}>
            •
          </Text>
          <View style={{ flex: 1 }}>
            <GuideText text={t(item)} />
          </View>
        </View>
      ))}
    </View>
  );
}
