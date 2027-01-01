// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Button, Card, Page, SectionTitle, Text } from '../components/ui';
import { fileSize } from '../lib/attachments';
import { plainError } from '../lib/error-text';
import { plural, t } from '../lib/i18n';
import { pickPieces, TooLargeError } from '../lib/pick-file';
import { PIECES_MOST, savePieces } from '../lib/save-file';
import { spaceChatsNow } from '../lib/space-chats';
import { MAX_STICK, stickName } from '../lib/stick';
import { isEmptyPlan, openStick, planStick, tooManyFiled, writeStick, type StickOpened, type StickPlan } from '../lib/stick-chats';
import { useColors } from '../theme/context';

// Messages in a file carried by hand, on a USB stick or a memory card (lib/stick-chats.ts). With a
// contact (`contact`, from their chat's "+"): all that waits for them written to one file, in a
// folder picked each time. Without (Contacts → ⋯ → Open messages from a file): such a file opened in
// the chat of who wrote it, if it is for this space.

// A contact with no name yet is called as their chat calls them.
const nameOf = (contacts: readonly { identity: string; name: string }[], identity: string) =>
  contacts.find((c) => c.identity === identity)?.name || t('contact {id}', { id: identity.slice(0, 8) });

type Note = { text: string; bad: boolean };

export default function StickScreen() {
  const { contact } = useLocalSearchParams<{ contact?: string }>();
  return contact ? <WriteStick identity={contact} /> : <ReadStick />;
}

function WriteStick({ identity }: { identity: string }) {
  const colors = useColors();
  const chats = spaceChatsNow();
  const them = chats?.e2e.contacts().find((c) => c.identity === identity && !c.request) ?? null;
  const [plan, setPlan] = useState<StickPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const most = Math.min(MAX_STICK, PIECES_MOST);

  useEffect(() => {
    let here = true;
    if (chats && !chats.e2e.throughPhone()) {
      planStick(chats, identity, most).then(
        (made) => here && setPlan(made),
        (error: unknown) => here && setNote({ text: plainError(error), bad: true }),
      );
    }
    return () => {
      here = false;
    };
  }, [chats, identity, most]);

  async function write() {
    if (!chats || busy) return;
    setBusy(true);
    setNote(null);
    try {
      // As it is now: something may have gone, or been written, since the screen opened.
      const now = await planStick(chats, identity, most);
      setPlan(now);
      if (isEmptyPlan(now)) return;
      const where = await writeStick(chats, identity, now, (pieces) => savePieces(stickName(), pieces));
      if (where) setNote({ text: t('Saved: {name}. Eject the stick or the card in the settings before you take it out, or the file may be cut short.', { name: where }), bad: false });
    } catch (error) {
      setNote({ text: t('Not written: everything still waits in the chat. {error}', { error: plainError(error) }), bad: true });
    } finally {
      setBusy(false);
    }
  }

  const name = nameOf(chats?.e2e.contacts() ?? [], identity);
  if (!them || !chats) {
    return (
      <Page>
        <Text variant="title">{t('Messages on a USB stick')}</Text>
        <Text tone="muted">{t('Only for a contact of this space, not someone who has only asked to add you.')}</Text>
      </Page>
    );
  }

  return (
    <Page>
      <Text variant="title">{t('Messages on a USB stick')}</Text>
      <Text tone="muted">
        {t('Everything that waits for {name}, photos, voice messages and files too, in one end-to-end encrypted file. Save it on a USB stick or a memory card and give it to them by hand. It needs no internet and no server, and only their phone opens it.', { name })}
      </Text>
      {chats.e2e.throughPhone() ? (
        <Text tone="muted">{t('On a linked device this cannot be made: open the chat on the phone.')}</Text>
      ) : !plan ? null : (
        <>
          <SectionTitle title={t('What goes in it')} />
          <Card>
            {plan.messages.length > 0 ? (
              <Text>
                {plural(plan.messages.length, '{n} message that waits for them', '{n} messages that wait for them')}
                {` · ${t('about {size}', { size: fileSize(plan.bytes) })}`}
              </Text>
            ) : tooManyFiled(plan) ? (
              <Text>{t('You have written many messages to files and none is known to have reached {name}. Write another once they answer, or once one of their files comes back to you.', { name })}</Text>
            ) : (
              <Text>{plan.got.length > 0 ? t('Nothing waits for them. The file tells their phone which of their messages came to you in a file.') : t('Nothing waits for them. Write in the chat first: what cannot go now waits there, and goes in the file.')}</Text>
            )}
            {plan.messages.length > 0 && plan.later > 0 ? (
              <Text variant="caption" tone="muted">
                {plural(plan.later, '{n} more does not fit: it goes in another file once they answer, or by itself once there is a way.', '{n} more do not fit: they go in another file once they answer, or by themselves once there is a way.')}
              </Text>
            ) : null}
            {plan.away > 0 ? (
              <Text variant="caption" tone="muted">
                {plural(plan.away, '{n} photo, file or voice message is no longer on this phone and cannot go.', '{n} photos, files or voice messages are no longer on this phone and cannot go.')}
              </Text>
            ) : null}
            <Button title={busy ? t('Writing the file…') : t('Choose where and save')} loading={busy} disabled={busy || isEmptyPlan(plan)} onPress={() => void write()} />
            <Text variant="caption" tone="muted">
              {t('They open it under Contacts → ⋯ → Open messages from a file. Until their phone says they came, the messages also wait here and go by themselves once there is a way: they show once. If the stick is lost, write another.')}
            </Text>
            <Text variant="caption" tone="muted">
              {t('Whoever finds it cannot read it. They see that it holds encrypted messages, how many and how large, not for whom.')}
            </Text>
          </Card>
        </>
      )}
      {note ? <Text style={{ color: note.bad ? colors.danger : colors.text }}>{note.text}</Text> : null}
    </Page>
  );
}

// What opening a file came to, in words.
function said(opened: StickOpened, name: string): Note {
  if (opened.cut) return { text: t('The file stopped being there before its end. What had opened is in your chat. Put the stick back in and open it again.'), bad: true };
  if (opened.new === 0 && opened.lost === 0) {
    if (opened.ours > 0) return { text: t('{name} got your messages: the chat shows which ones.', { name }), bad: false };
    if (opened.had > 0 || opened.old) return { text: t('Nothing new: its messages have come already.'), bad: false };
    return { text: t('It does not open here: it is for another space or another phone.'), bad: true };
  }
  const parts = [plural(opened.new, '{n} new message in your chat with {name}.', '{n} new messages in your chat with {name}.', { name })];
  if (opened.had > 0) parts.push(plural(opened.had, '{n} message had come already.', '{n} messages had come already.'));
  if (opened.lost > 0) parts.push(plural(opened.lost, '{n} photo or file could not be taken from it: it comes by itself once there is a way.', '{n} photos or files could not be taken from it: they come by themselves once there is a way.'));
  return { text: parts.join(' '), bad: opened.lost > 0 };
}

function ReadStick() {
  const colors = useColors();
  const [note, setNote] = useState<Note | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const chats = spaceChatsNow();

  async function read() {
    if (busy) return;
    setBusy(true);
    setNote(null);
    setOpened(null);
    try {
      const picked = await pickPieces(MAX_STICK);
      if (!picked) return;
      try {
        const result = await openStick(picked.source);
        const name = nameOf(chats?.e2e.contacts() ?? [], result.identity ?? '');
        setNote(said(result, name));
        setOpened(result.identity);
      } finally {
        picked.close();
      }
    } catch (error) {
      setNote({ text: error instanceof TooLargeError ? t('That is not a file with messages.') : plainError(error), bad: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page>
      <Text variant="title">{t('Messages from a file')}</Text>
      <Text tone="muted">{t('A file with messages a contact gave you on a USB stick or a memory card: it opens in your chat with them, with no internet or server.')}</Text>
      <Card>
        <Button title={busy ? t('Opening the file…') : t('Choose the file')} loading={busy} disabled={busy} onPress={() => void read()} />
      </Card>
      {note ? <Text style={{ color: note.bad ? colors.danger : colors.text }}>{note.text}</Text> : null}
      {opened ? (
        <>
          <Text variant="caption" tone="muted">{t('To tell them it came with no internet, write them a file of your own: it says so by itself.')}</Text>
          <Button kind="secondary" title={t('Open the chat')} onPress={() => router.push({ pathname: '/chat', params: { contact: opened } })} />
        </>
      ) : null}
    </Page>
  );
}
