// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { ChatScreen } from '../components/chat-look';
import { MyselfChat } from '../components/myself-chat';
import { ask } from '../lib/alert';
import { t } from '../lib/i18n';
import { laterLabel } from '../lib/later';
import { everyLabel, writeNote } from '../lib/myself';
import { linkNote, linkNoteKey, type LinkNote } from '../lib/note-link';
import type { ChatLook } from '../theme/chat-theme';
import { plainError } from '../lib/error-text';

// Chat with myself, the open space's (components/myself-chat.tsx), in its own look or the space's
// (components/chat-look.tsx): its row is always at the top of the chats (app/index.tsx), and a
// reminder's notice opens it.
//
// Another app on the phone, as Fasouli for a payment to come, can open it with a note to add
// (lib/note-link.ts): Erevos asks first, as nothing tells which app sent the link.
// The home screen's search opens it at a note it found (`show`, the note's id, #231), and the quick
// note widget (modules/erevos-widget NoteWidget.kt) with an empty note to write (`write=1`,
// each press by its `opened`, lib/open-link.ts linkOnce).
let asked = '';

export default function MyselfScreen() {
  const params = useLocalSearchParams<{ note?: string; due?: string; every?: string; show?: string; part?: string; write?: string; opened?: string }>();
  const note = linkNote(params);
  const key = note ? linkNoteKey(note) : '';
  const [look, setLook] = useState<ChatLook | null>(null);
  useEffect(() => {
    if (!note || key === asked) return;
    asked = key;
    router.setParams({ note: undefined, due: undefined, every: undefined });
    offer(note);
    // Asked once for each request: `note` comes from `key`.
  }, [key]);
  return (
    <ChatScreen chat={look}>
      <MyselfChat onLook={setLook} agenda={params.part === 'agenda'} show={typeof params.show === 'string' && /^[0-9a-f]{16}$/.test(params.show) ? params.show : undefined} write={params.write === '1' ? (params.opened ?? '1') : undefined} />
    </ChatScreen>
  );
}

function offer(note: LinkNote): void {
  const message =
    note.due !== undefined
      ? t('An app on this phone asks to keep this note in Chat with myself, reminding you on {when}:\n\n{text}', { when: laterLabel(note.due), text: note.text })
      : t('An app on this phone asks to keep this note in Chat with myself:\n\n{text}', { text: note.text });
  const again = note.every ? `\n\n${everyLabel(note.every)}` : '';
  ask(t('Keep this note?'), message + again, [
    { text: t('Cancel'), style: 'cancel' },
    {
      text: t('Add'),
      onPress: () => {
        writeNote({ text: note.text, ...(note.due !== undefined ? { due: note.due } : {}), ...(note.every ? { every: note.every } : {}) }).catch((error: unknown) =>
          ask(t('Keep this note?'), t('Not kept. {reason}', { reason: plainError(error) }), [{ text: t('OK') }]),
        );
      },
    },
  ]);
}
