// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';

import { SwitchLine } from '../components/chat-rules';
import { Card, Page, Text } from '../components/ui';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { usePhoneFlag } from '../lib/phone-flag';
import { canSmallCalls, smallCalls } from '../lib/small-call';
import { canHeadsetCalls, headsetCalls, setHeadsetCalls } from '../lib/system-call';
import { useColors } from '../theme/context';

// Settings → Notifications → Calls: what the calls of Erevos do on this phone, for every space.
export default function CallsScreen() {
  const colors = useColors();
  const headset = usePhoneFlag(headsetCalls);
  const small = usePhoneFlag(smallCalls);
  const [note, setNote] = useState('');
  const keep = (saved: Promise<void>) => {
    setNote('');
    void saved.catch((error) => setNote(t('Not saved. {error}', { error: plainError(error) })));
  };
  return (
    <Page>
      <Text variant="title">{t('Calls')}</Text>
      {note ? <Text color={colors.warning}>{note}</Text> : null}
      {canHeadsetCalls() ? (
        <Card>
          <SwitchLine title={t('From a headset, a watch or the car')} on={headset} onPress={() => keep(setHeadsetCalls(!headset))} note={t('Their button answers, ends and mutes an Erevos call. The phone and what is connected to it learn that an Erevos call is on, never with whom. Calls of hidden chats are left out.')} />
        </Card>
      ) : null}
      {canSmallCalls() ? (
        <Card>
          <SwitchLine title={t('Video call in a small window')} on={small} onPress={() => keep(smallCalls.save(!small))} note={t('Leave Erevos during a video call, and the picture goes on in a corner over the other apps. Never for hidden chats.')} />
        </Card>
      ) : null}
      {canHeadsetCalls() || canSmallCalls() ? null : <Text tone="muted">{t('This phone can do nothing more with calls.')}</Text>}
    </Page>
  );
}
