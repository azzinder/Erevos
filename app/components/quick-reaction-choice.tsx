// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useSyncExternalStore } from 'react';

import { ask } from '../lib/alert';
import { REACTIONS } from '../lib/chat-parts';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { onQuickReaction, quickReaction, saveQuickReaction } from '../lib/quick-reaction';

import { Chip, Row, SectionTitle, Text } from './ui';

// The reaction two quick taps on a message send (lib/quick-reaction.ts), for every space on this
// phone: Settings → Appearance → Messages.
export function QuickReactionChoice() {
  const sign = useSyncExternalStore(onQuickReaction, quickReaction, quickReaction);
  const choose = (next: string) => void saveQuickReaction(next).catch((error) => ask(t('Double tap'), t('Not saved. {error}', { error: plainError(error) }), [{ text: t('OK') }]));
  return (
    <>
      <SectionTitle title={t('Double tap')} />
      <Row wrap>
        {REACTIONS.map((one) => (
          <Chip key={one} label={one} selected={sign === one} onPress={() => choose(one)} />
        ))}
        <Chip label={t('Nothing')} selected={!sign} onPress={() => choose('')} />
      </Row>
      <Text variant="caption" tone="faint">
        {t('Two quick taps on a message send this reaction, and two more take it back. For every space on this phone.')}
      </Text>
    </>
  );
}
