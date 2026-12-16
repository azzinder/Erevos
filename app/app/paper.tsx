// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { QrCode } from '../components/QrCode';
import { Button, Card, Field, Input, Page, Row, SectionTitle, Text } from '../components/ui';
import { SealThroughPhoneError, SealTooLargeError } from '../lib/e2e';
import { t } from '../lib/i18n';
import { fitsPaper, MAX_PAPER_TEXT, packetsOfPaper, paperIsNewer, paperLength } from '../lib/paper';
import { qrPng } from '../lib/qr';
import { readQrPhotoBytes } from '../lib/read-qr';
import { CAN_TAKE_PHOTOS } from '../lib/pick-photo';
import { openPaper, sealPaper } from '../lib/receiver';
import { saveBytes } from '../lib/save-file';
import { spaceChatsNow } from '../lib/space-chats';
import { newTag } from '../lock/history';
import { useColors } from '../theme/context';

// A message on paper (lib/paper.ts). With a contact (`contact`, from their chat's "+"): a text to
// them, end-to-end encrypted, made into one QR code to print, keep as a picture or show; it shows in
// their chat as sent. Without (Contacts → ⋯ → Read a paper message): a photo of such a code, opened
// in the chat of the contact who wrote it, if it is for this space.

// On a linked device what is written goes through the phone, sealed for it: a code would hold what the contact cannot open.
const PHONE_ONLY = () => t('A message on paper is made on the phone this device is linked to: from here it would go sealed for the phone, not for them. Nothing was sent.');

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

export default function PaperScreen() {
  const { contact } = useLocalSearchParams<{ contact?: string }>();
  return contact ? <WritePaper identity={contact} /> : <ReadPaper />;
}

function WritePaper({ identity }: { identity: string }) {
  const colors = useColors();
  const chats = spaceChatsNow();
  const them = chats?.e2e.contacts().find((c) => c.identity === identity && !c.request) ?? null;
  const [text, setText] = useState('');
  const [code, setCode] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  const used = paperLength(text);
  // The most text this chat's message can carry on paper: less than MAX_PAPER_TEXT once a try said so
  // (with this space's server, a spare one and more, a message carries more than the words).
  const [most, setMost] = useState(MAX_PAPER_TEXT);

  async function make() {
    if (!chats || !them || busy) return;
    if (!fitsPaper(text) || used > most) {
      setNote({ text: t('Too long for paper: make it shorter.'), bad: true });
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const tag = newTag();
      const words = text.trim();
      const { code: bytes, lasts } = await sealPaper(identity, words, tag);
      // In their chat as sent: that it came comes back as for any message.
      await chats.history.add({ peer: `contact:${identity}`, text: words, mine: true, at: Date.now(), tag, mark: 0, ...(lasts ? { lasts } : {}) });
      setCode(bytes);
      setText('');
      setMost(MAX_PAPER_TEXT);
    } catch (error) {
      if (error instanceof SealThroughPhoneError) {
        setNote({ text: PHONE_ONLY(), bad: true });
        return;
      }
      if (error instanceof SealTooLargeError) {
        if (error.first) {
          setNote({ text: t('{name} has not answered since this chat started again: a message on paper can go to them once they answer. Nothing was sent.', { name: them.name }), bad: true });
          return;
        }
        if (error.room <= 0) {
          setNote({ text: t('This chat has too much to say with its next message for words on paper now. Send a message the usual way first. Nothing was sent.'), bad: true });
          return;
        }
        setMost(Math.min(most, error.room));
        setNote({ text: t('Too long for paper with what this chat carries: at most {count} here. Nothing was sent.', { count: error.room }), bad: true });
        return;
      }
      setNote({ text: t('Not made. {error}', { error: errorText(error) }), bad: true });
    } finally {
      setBusy(false);
    }
  }

  async function savePicture() {
    if (!code) return;
    try {
      const { png } = qrPng(code, 1600);
      const saved = await saveBytes('erevos-paper-message.png', 'image/png', png, true);
      if (saved) setNote({ text: t('Saved as {name}. Print it, or keep it to show.', { name: saved }), bad: false });
    } catch (error) {
      setNote({ text: errorText(error), bad: true });
    }
  }

  if (!them) {
    return (
      <Page>
        <Text variant="title">{t('Message on paper')}</Text>
        <Text tone="muted">{t('Only a contact of this space can get a message on paper, not someone who has only asked to add you.')}</Text>
      </Page>
    );
  }

  return (
    <Page>
      <Text variant="title">{t('Message on paper')}</Text>
      <Text tone="muted">
        {t('Your words to {name}, end-to-end encrypted, in one QR code to print, keep as a picture or show on a screen. Only their phone opens it, from a photo of it, with no internet or server. Whoever finds the paper cannot read it.', { name: them.name })}
      </Text>
      {code ? (
        <Card>
          <QrCode text={code} size={300} />
          <Text variant="caption" tone="muted">
            {t('In your chat with {name} as sent. They open it under Contacts → ⋯ → Read a paper message.', { name: them.name })}
          </Text>
          <Row wrap>
            <Button title={t('Save as a picture')} onPress={() => void savePicture()} />
            <Button kind="secondary" title={t('Write another')} onPress={() => setCode(null)} />
          </Row>
        </Card>
      ) : chats?.e2e.throughPhone() ? (
        <Text tone="muted">{PHONE_ONLY()}</Text>
      ) : (
        <>
          <SectionTitle title={t('What it says')} />
          <Card>
            <Field hint={`${used} / ${most}`}>
              <Input value={text} multiline onChangeText={setText} placeholder={t('Your words')} />
            </Field>
            <Button title={t('Make the code')} disabled={busy || used === 0} onPress={() => void make()} />
          </Card>
        </>
      )}
      {note ? <Text style={{ color: note.bad ? colors.danger : colors.text }}>{note.text}</Text> : null}
    </Page>
  );
}

function ReadPaper() {
  const colors = useColors();
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const chats = spaceChatsNow();
  const nameOf = useMemo(() => (identity: string) => chats?.e2e.contacts().find((c) => c.identity === identity)?.name || identity.slice(0, 8), [chats]);

  async function read(from: 'camera' | 'photos') {
    if (busy) return;
    setBusy(true);
    setNote(null);
    setOpened(null);
    try {
      const bytes = await readQrPhotoBytes(from);
      if (bytes === null) return;
      const packets = packetsOfPaper(bytes);
      if (!packets) {
        setNote({
          text: paperIsNewer(bytes)
            ? t('That paper message was made by a newer version. Update, then read it again.')
            : bytes.length === 0
              ? t('No QR code was found in the photo. Take it again closer, with all of the code in it.')
              : t('That QR code is not a message on paper.'),
          bad: true,
        });
        return;
      }
      const results = await openPaper(packets);
      const message = results.findLast((r) => r?.kind === 'message');
      if (message?.kind === 'message') {
        setOpened(message.identity);
        setNote({ text: message.twice ? t('Opened already: it is in your chat with {name}.', { name: nameOf(message.identity) }) : t('Opened in your chat with {name}.', { name: nameOf(message.identity) }), bad: false });
      } else setNote({ text: t('It does not open here: it is for another space, another phone, or it was opened already.'), bad: true });
    } catch (error) {
      setNote({ text: errorText(error), bad: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page>
      <Text variant="title">{t('Read a paper message')}</Text>
      <Text tone="muted">{t('A message a contact gave you on paper or on a screen, as a QR code: it opens in your chat with them, with no internet or server.')}</Text>
      <Card>
        <Row wrap>
          {CAN_TAKE_PHOTOS ? <Button title={t('Take a photo of the QR code')} disabled={busy} onPress={() => void read('camera')} /> : null}
          <Button kind="secondary" title={t('From the photos')} disabled={busy} onPress={() => void read('photos')} />
        </Row>
      </Card>
      {note ? <Text style={{ color: note.bad ? colors.danger : colors.text }}>{note.text}</Text> : null}
      {opened ? <Button kind="secondary" title={t('Open the chat')} onPress={() => router.push({ pathname: '/chat', params: { contact: opened } })} /> : null}
    </Page>
  );
}
