// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { ask } from '../lib/alert';
import { t } from '../lib/i18n';
import type { XmppTie } from '../lib/xmpp-store';
import { useColors } from '../theme/context';

import { Button, Card, Row, Text } from './ui';

// Someone may be between this phone and the XMPP server (lib/xmpp-sasl.ts): what the XMPP screen
// (app/xmpp.tsx) shows then, and once the person chose to sign in all the same; and while it is
// connected, whether the sign-in is tied to its connection.

/** What was found, and «Sign in anyway», which asks first. */
export function XmppBetween({ problem, busy, anyway }: { problem: string; busy: boolean; anyway: () => void }) {
  const colors = useColors();
  return (
    <Card style={{ borderColor: colors.danger }}>
      <Text variant="bodyStrong">{problem}</Text>
      <Text variant="caption" tone="muted">
        {t('Try from another network first, such as mobile data instead of Wi-Fi.')}
      </Text>
      <Row wrap>
        <Button
          title={t('Sign in anyway')}
          kind="secondary"
          compact
          disabled={busy}
          onPress={() =>
            ask(
              t('Sign in anyway?'),
              t('If someone is in between, they can see who you talk with, read what is not encrypted, and act as you on the XMPP server. Choose this only if it says so on every network and you know why, such as a server behind a service that opens its connections.'),
              [
                { text: t('Cancel'), style: 'cancel' },
                { text: t('Sign in anyway'), style: 'destructive', onPress: anyway },
              ],
            )
          }
        />
      </Row>
    </Card>
  );
}

/** The sign-in is not tied to its connection, as the person chose: said, with the way back. */
export function XmppNotTied({ busy, again }: { busy: boolean; again: () => void }) {
  return (
    <Card>
      <Text variant="caption" tone="muted">
        {t('You chose to sign in without checking that no one is between you and the XMPP server.')}
      </Text>
      <Row wrap>
        <Button title={t('Check again')} kind="secondary" compact disabled={busy} onPress={again} />
      </Row>
    </Card>
  );
}

/** Whether the sign-in of the connection open now is tied to it. */
export function XmppTied({ tie }: { tie: XmppTie }) {
  return (
    <Text variant="caption" tone="muted">
      {tie === 'tied'
        ? t('Tied connection: even someone with a false certificate cannot get in between you and the XMPP server.')
        : tie === 'no'
          ? t('Not a tied connection: the XMPP server did not offer it here. Someone in between with a false certificate would not be noticed.')
          : t('Not a tied connection: only Erevos on Android can tie it.')}
    </Text>
  );
}
