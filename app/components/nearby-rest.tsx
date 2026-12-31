// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { View } from 'react-native';

import { ask } from '../lib/alert';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { farBluetooth, rest, REST_MS, useRest } from '../lib/nearby-rest';
import { usePhoneFlag } from '../lib/phone-flag';
import { canFar } from '../lib/radio';
import { space } from '../theme/colors';
import { SwitchLine } from './chat-rules';
import { Button, Row, Text } from './ui';

/** Under Look for phones nearby: a rest from it for a while, and Bluetooth's long range where the phone has it. */
export function NearbyRest() {
  const until = useRest();
  const far = usePhoneFlag(farBluetooth);
  const [hasFar] = useState(canFar);
  return (
    <View style={{ gap: space.sm, paddingVertical: space.sm }}>
      {until ? (
        <Row>
          <Text style={{ flex: 1 }}>{t('Resting until {time}', { time: new Date(until).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) })}</Text>
          <Button title={t('Look again now')} kind="secondary" compact onPress={() => rest(0)} />
        </Row>
      ) : (
        <Row>
          <Text style={{ flex: 1 }}>{t('Rest for a while')}</Text>
          <Button title={t('15 min')} kind="secondary" compact onPress={() => rest(REST_MS[0])} />
          <Button title={t('1 hour')} kind="secondary" compact onPress={() => rest(REST_MS[1])} />
        </Row>
      )}
      <Text variant="caption" tone="muted">
        {until
          ? t('No phone nearby is looked for until then, which spares the battery. Then Erevos looks again by itself.')
          : t('Spares the battery where no one is near. With Android’s Battery Saver on, Erevos looks less often by itself.')}
      </Text>
      {hasFar ? (
        <SwitchLine
          title={t('Bluetooth, long range')}
          on={far}
          note={t('Reaches phones farther off, more slowly, while Erevos is on the screen. The other phone needs it on too. It takes more battery.')}
          onPress={() => void farBluetooth.save(!far).catch((error) => ask(t('Bluetooth, long range'), t('Not saved. {error}', { error: plainError(error) }), [{ text: t('OK') }]))}
        />
      ) : null}
    </View>
  );
}
