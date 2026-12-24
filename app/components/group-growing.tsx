// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { MOST_PQ_MEMBERS } from '../lib/groups';
import { t } from '../lib/i18n';
import { MOST_MEMBERS } from '../lib/public-rules';
import { Button, Card, Row, Text } from './ui';

// A post-quantum group that is to grow past the members such a group holds (lib/groups.ts `grow`):
// what its admin is asked, and how far the members' phones are with their answers.

/** What growing means, before its admin says yes. */
export const GROW_ASK = () =>
  t('A post-quantum group has {count} members at most. It can grow up to {most}, but then it is not post-quantum: a quantum computer built later could open what is written from then on. What was written before stays protected. This cannot be undone.', {
    count: MOST_PQ_MEMBERS,
    most: MOST_MEMBERS,
  });

export function GrowingCard({ answered, waits, busy, onStay }: { answered: number; waits: string[]; busy: boolean; onStay: () => void }) {
  return (
    <Card>
      <Text variant="bodyStrong">{t('The group is about to grow')}</Text>
      <Text tone="muted">
        {t('It grows once every member’s phone answered: {n} of {of} did. Until then it stays post-quantum.', { n: answered, of: answered + waits.length })}
      </Text>
      {waits.length > 0 ? <Text tone="muted">{t('Waiting for: {names}. Each needs Erevos open, and up to date. Or take them out.', { names: waits.join(', ') })}</Text> : null}
      <Row>
        <Button title={t('Stay post-quantum')} kind="secondary" compact disabled={busy} onPress={onStay} />
      </Row>
    </Card>
  );
}
