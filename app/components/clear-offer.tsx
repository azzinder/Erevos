// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useWindowDimensions, View } from 'react-native';

import { CLEAR_OFFER_SCALE } from '../theme/clear';
import { space } from '../theme/colors';
import { useTheme } from '../theme/context';
import { t } from '../lib/i18n';
import { Button, Card, Row, Text } from './ui';

/**
 * Easy-read view offered once (Κ1): when the phone's own letters are set large (font scale 1.3 or more),
 * the home screen asks «Would you like Easy-read view?». Either answer is kept, so it never asks again.
 */
export function ClearOffer() {
  const { look, setLook } = useTheme();
  const { fontScale } = useWindowDimensions();
  if (look.clear || look.clearOffered || fontScale < CLEAR_OFFER_SCALE) return null;
  return (
    <Card>
      <View style={{ gap: space.sm }}>
        <Text variant="bodyStrong">{t('Would you like Easy-read view?')}</Text>
        <Text tone="muted">{t('Your phone shows large letters. Easy-read view makes everything here larger and clearer. You can change it in Appearance.')}</Text>
        <Row wrap>
          <Button title={t('Yes, turn it on')} onPress={() => void setLook({ clear: true, clearOffered: true })} />
          <Button title={t('No, thanks')} kind="secondary" onPress={() => void setLook({ clearOffered: true })} />
        </Row>
      </View>
    </Card>
  );
}
