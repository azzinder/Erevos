// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';

import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import type { Why } from '../lib/public-channels';
import { spaceWall } from '../lib/space-channels';
import { useColors } from '../theme/context';
import { Radio } from './choice-rows';
import { SettingsCard } from './settings-list';
import { Button, Input, Sheet, Text } from './ui';

// «Report it»: says to whoever runs the server that a public channel, or one of its posts, should
// not be there (docs/channels.md). Nothing says who reported it.

/** What is reported: a channel on a server, or one of its posts. */
export type Reported = { id: string; relay: string; name: string; post?: string };

const WHY_LINES: [Why, () => string][] = [
  ['spam', () => t('Advertising or spam')],
  ['scam', () => t('A scam, or someone it is not')],
  ['violence', () => t('Hate or threats')],
  ['sexual', () => t('Sexual content')],
  ['illegal', () => t('Something else against the law')],
  ['other', () => t('Another reason')],
];

export function ReportSheet({ of, onClose, onSaid }: { of: Reported | null; onClose: () => void; onSaid: (text: string) => void }) {
  const colors = useColors();
  const [why, setWhy] = useState<Why | null>(null);
  const [words, setWords] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const close = () => {
    setWhy(null);
    setWords('');
    setNote('');
    onClose();
  };
  const send = async () => {
    if (!of || !why) return;
    setBusy(true);
    setNote('');
    try {
      await (await spaceWall()).open.report(of, of.post ?? null, why, words);
      close();
      onSaid(t('Reported. Whoever runs the server will see it.'));
    } catch (error) {
      setNote(plainError(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={!!of} onClose={close} title={of?.post ? t('Report the post') : t('Report the channel')}>
      <SettingsCard>
        {WHY_LINES.map(([key, line]) => (
          <Radio key={key} title={line()} on={why === key} onPress={() => setWhy(key)} />
        ))}
      </SettingsCard>
      <Input value={words} onChangeText={setWords} placeholder={t('More, if you want')} accessibilityLabel={t('More, if you want')} maxLength={200} multiline />
      <Text variant="caption" tone="muted">
        {t('It goes to whoever runs the server, without your name. The channel does not hear of it.')}
      </Text>
      {note ? <Text color={colors.danger}>{note}</Text> : null}
      <Button title={t('Report it')} onPress={() => void send()} disabled={!why || busy} loading={busy} />
    </Sheet>
  );
}
