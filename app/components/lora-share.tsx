// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { View } from 'react-native';

import { ask } from '../lib/alert';
import { CAN_COPY, copyText } from '../lib/clipboard';
import { t } from '../lib/i18n';
import type { Lora } from '../lib/lora';
import { REGIONS } from '../lib/lora-region';
import { changeTo, radioCode, radioDiffers, readRadioCode } from '../lib/lora-share';
import type { LoraChange } from '../lib/meshtastic';
import { space } from '../theme/colors';
import { QrCode } from './QrCode';
import { Button, Card, Input, Row, Text } from './ui';

/** Same settings as the others (lib/lora-share.ts): this radio's as a code, and another's taken from one, asked first. */
export function LoraShareCard({ lora, change }: { lora: Lora; change: (what: LoraChange) => void }) {
  const [shown, setShown] = useState(false);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const ours = lora.settingsForOthers();
  if (!ours) return null;
  const code = radioCode(ours);

  function take() {
    const theirs = readRadioCode(typed);
    if (!theirs) return setNote(t('No radio settings in it. They start with EREVOS-LORA.'));
    const differs = radioDiffers(ours!, theirs);
    const channel = differs.channel ? t('Their first channel has another name than yours, so they may still not hear each other: make it the same in the Meshtastic app.') : '';
    if (!differs.air && !differs.hops) {
      setTyped('');
      return setNote(`${t('Your radio is set as theirs already.')} ${channel}`.trim());
    }
    const region = REGIONS[theirs.air.region] ?? String(theirs.air.region);
    ask(
      t('Set your radio as theirs?'),
      [
        differs.region
          ? t('Its region changes to {region}. Say yes only if you are in it: sending on another country’s frequencies may be against its law.', { region })
          : t('The region stays {region}.', { region }),
        t('The radio restarts and links again. Radios set as yours was no longer hear it.'),
        channel,
      ].filter(Boolean).join('\n\n'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Set it'),
          onPress: () => {
            setTyped('');
            setNote(channel);
            change(changeTo(ours!, theirs));
          },
        },
      ],
    );
  }

  return (
    <Card>
      <Text variant="bodyStrong">{t('Same settings as the others')}</Text>
      <Text variant="caption" tone="muted">
        {t('Two radios hear each other only with the same settings. Give yours to the others before you go, or take theirs. The code says nothing of you or of the radio’s name.')}
      </Text>
      {shown ? (
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <QrCode text={code} size={180} />
          <Text variant="caption" selectable>
            {code}
          </Text>
        </View>
      ) : null}
      <Row wrap>
        <Button title={shown ? t('Hide') : t('Show mine')} kind="secondary" compact onPress={() => setShown((on) => !on)} />
        {CAN_COPY ? <Button title={t('Copy mine')} kind="secondary" compact onPress={() => void copyText(code).then((done) => setNote(done ? t('Copied. Paste it in a chat.') : t('Not copied.')))} /> : null}
      </Row>
      <Input value={typed} onChangeText={setTyped} placeholder={t('Paste theirs here')} autoCapitalize="none" autoCorrect={false} />
      {typed.trim() ? <Button title={t('Compare with mine')} kind="secondary" compact onPress={take} /> : null}
      {note ? <Text variant="caption" tone="muted">{note}</Text> : null}
    </Card>
  );
}
