// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { View } from 'react-native';

import { icsDue, icsNoteText, type IcsEvent } from '../lib/ics';
import { t } from '../lib/i18n';
import { laterLabel } from '../lib/later';
import { writeNote, type NotesAt } from '../lib/myself';
import { MAX_NOTE_TEXT } from '../lock/myself-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { LaterPicker } from './later-picker';
import { Button, Field, Input, Row, Sheet, Text } from './ui';
import { plainError } from '../lib/error-text';

// The events of a calendar file (lib/ics.ts) as reminders (#115): each shown with when, and added
// to Chat with myself only on the owner's tap, one by one or all; one already past is not offered.
// And a reminder for a contact: what and when, sent as such a file, which they add if they want.

export function IcsSheet({ events, at, onClose, say }: { events: IcsEvent[] | null; at: NotesAt | null; onClose: () => void; say: (note: string) => void }) {
  const colors = useColors();
  const [added, setAdded] = useState<Set<number>>(new Set());
  const now = Date.now();
  const add = async (list: { event: IcsEvent; n: number; due: number }[]) => {
    if (!at) return;
    try {
      for (const { event, n, due } of list) {
        await writeNote({ text: icsNoteText(event).slice(0, MAX_NOTE_TEXT), due }, at);
        setAdded((was) => new Set([...was, n]));
      }
      say(list.length === 1 ? t('Reminds you on {when}.', { when: laterLabel(list[0].due) }) : t('Added to your reminders.'));
    } catch (error) {
      say(t('Not kept. {reason}', { reason: plainError(error) }));
    }
  };
  // Its alarm, or its start once the alarm has gone by.
  const dueOf = (event: IcsEvent) => icsDue(event, now);
  const open = (events ?? []).flatMap((event, n) => {
    const due = dueOf(event);
    return due !== null && !added.has(n) ? [{ event, n, due }] : [];
  });
  return (
    <Sheet visible={events !== null} onClose={onClose} title={t('Add to reminders')}>
      {events && events.length === 0 ? <Text tone="muted">{t('No event with a time was found in this calendar file.')}</Text> : null}
      {!at ? <Text tone="muted">{t('Reminders are in Chat with myself: turn on Erevos chats in Settings → General → Modules to keep them.')}</Text> : null}
      {(events ?? []).map((event, n) => {
        const due = dueOf(event);
        return (
          <View key={n} style={{ gap: space.xs, paddingVertical: space.xs }}>
            <Text variant="bodyStrong">{event.title || '—'}</Text>
            {event.place ? <Text tone="muted">{event.place}</Text> : null}
            {event.zoneUnknown ? <Text variant="caption" color={colors.warning}>{t('This phone does not know the time zone of this event: it is shown in your own. Check the time before you add it.')}</Text> : null}
            <Row>
              <Text variant="caption" tone="muted" style={{ flex: 1 }}>
                {due === null ? t('Already past') : added.has(n) ? t('Added') : t('Reminds you on {when}.', { when: laterLabel(due) })}
              </Text>
              {at && due !== null && !added.has(n) ? <Button compact kind="secondary" title={t('Add')} onPress={() => void add([{ event, n, due }])} /> : null}
            </Row>
          </View>
        );
      })}
      {/* One whose time zone is not known is added only on its own tap, once its time is checked. */}
      {at && open.filter((one) => !one.event.zoneUnknown).length > 1 ? <Button title={t('Add all')} onPress={() => void add(open.filter((one) => !one.event.zoneUnknown))} /> : null}
      <Text variant="caption" tone="muted">
        {t('Read on this phone only. Each goes in Chat with myself, and only says “Reminder” on the phone at that time.')}
      </Text>
    </Sheet>
  );
}

/** A reminder for the contact of a chat: what, and when; `onSend` sends it as a calendar file. */
export function ReminderForSheet({ visible, onClose, onSend }: { visible: boolean; onClose: () => void; onSend: (title: string, at: number) => void }) {
  const [title, setTitle] = useState('');
  const close = () => {
    setTitle('');
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={close} title={t('A reminder for them')}>
      <Field label={t('What')}>
        <Input value={title} onChangeText={setTitle} maxLength={200} placeholder={t('What to remind them of')} />
      </Field>
      {visible && title.trim() ? (
        <LaterPicker
          them
          onPick={(at) => {
            onSend(title.trim(), at);
            close();
          }}
        />
      ) : null}
      <Text variant="caption" tone="muted">
        {t('It goes as a calendar file. It reminds them only if they add it, in Erevos or in their calendar.')}
      </Text>
    </Sheet>
  );
}
