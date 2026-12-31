// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { View } from 'react-native';

import { whenWords } from '../lib/appointment-words';
import { leaveChange, sendChange, stopFollowing, type Change, type Missing, type SendChange } from '../lib/calendar-changes';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import type { NotesPlace } from '../lock/myself-data';
import { space } from '../theme/colors';
import { Button, Card, Row, Text } from './ui';

// What the owner is asked of the events of other calendars they sent to chats (lib/calendar-changes.ts):
// whether to tell a chat that one gone from its calendar is cancelled, and, in hidden chats, whether
// to send a change of one. Over the Agenda (components/agenda.tsx) and over the hidden chats
// (app/chat.tsx). Nothing goes before Yes.

export type Asks = { changed: Change[]; missing: Missing[] };
export const NO_ASKS: Asks = { changed: [], missing: [] };

const keyOf = (one: Missing) => `${one.of}|${one.c}|${one.m}`;

export function CalendarAsks({ asks, place, nameOf, send, cancel, onAsks, onSaid }: {
  asks: Asks;
  place: NotesPlace;
  nameOf: (chat: string) => string | undefined;
  send: SendChange;
  /** Tells the chat that it is cancelled; false when it is no longer there. */
  cancel: (chat: string, i: string) => Promise<boolean>;
  onAsks: (change: (was: Asks) => Asks) => void;
  onSaid: (text: string, error?: boolean) => void;
}) {
  // One at a time, and each once however often it is pressed.
  const [busy, setBusy] = useState<string | null>(null);
  const act = (one: Missing, what: () => Promise<void>) => {
    if (busy) return;
    setBusy(keyOf(one));
    what()
      .then(() => onAsks((was) => ({ changed: was.changed.filter((c) => keyOf(c.one) !== keyOf(one)), missing: was.missing.filter((m) => keyOf(m) !== keyOf(one)) })))
      .catch((error: unknown) => onSaid(t('Not sent. {error}', { error: plainError(error) }), true))
      .finally(() => setBusy(null));
  };
  const tellGone = (one: Missing, tell: boolean) =>
    act(one, async () => {
      const there = tell ? await cancel(one.c, one.m) : true;
      await stopFollowing(place, one);
      if (!there) onSaid(t('It is no longer in the chat, so nothing was sent. Write to them yourself.'), true);
      else if (tell) onSaid(t('They were told that it is cancelled.'));
    });
  const tellChange = (change: Change) =>
    act(change.one, async () => {
      await sendChange(place, change, send);
      onSaid(t('The change is in their chat.'));
    });
  if (asks.changed.length + asks.missing.length === 0) return null;
  return (
    <View style={{ gap: space.sm, paddingBottom: space.sm }}>
      {asks.changed.map((change) => {
        const { one, w } = change;
        const when = whenWords(w.at, w.l, !!w.a);
        return (
          <Card key={keyOf(one)}>
            <Text variant="bodyStrong">{t('“{title}” changed in your calendar', { title: one.t ?? (one.said.title || t('No title')) })}</Text>
            <Text>{[w.t !== (one.t ?? one.said.title) ? w.t : '', when, w.p ?? ''].filter(Boolean).join(' · ')}</Text>
            <Text tone="muted">{t('You sent it to {name}. Send them the change?', { name: nameOf(one.c) ?? t('a chat') })}</Text>
            <Row wrap>
              <Button title={t('Yes, send it')} compact loading={busy === keyOf(one)} onPress={() => tellChange(change)} />
              <Button title={t('Do not send')} kind="secondary" compact onPress={() => act(one, async () => void (await leaveChange(place, change)))} />
            </Row>
          </Card>
        );
      })}
      {asks.missing.map((one) => (
        <Card key={keyOf(one)}>
          <Text variant="bodyStrong">{t('“{title}” is no longer in your calendar', { title: one.t ?? (one.said.title || t('No title')) })}</Text>
          <Text tone="muted">{t('You sent it to {name}. Tell them that it is cancelled?', { name: nameOf(one.c) ?? t('a chat') })}</Text>
          <Row wrap>
            <Button title={t('Tell them')} compact loading={busy === keyOf(one)} onPress={() => tellGone(one, true)} />
            <Button title={t('Do not tell')} kind="secondary" compact onPress={() => tellGone(one, false)} />
          </Row>
        </Card>
      ))}
    </View>
  );
}
