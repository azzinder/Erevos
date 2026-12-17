// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { remindPlace } from '../components/chat-writing';
import { readErevosId } from '../components/erevos-id';
import { openLink } from '../components/linked-text';
import { Button, Card, Input, Page, Text } from '../components/ui';
import { hasCore } from '../lib/core';
import { forwardTo } from '../lib/forward';
import { wordsToSend } from '../lib/link-clean';
import { t } from '../lib/i18n';
import { shownName } from '../lib/inbox';
import { writeNote } from '../lib/myself';
import { readQrPhoto } from '../lib/read-qr';
import { scanWhat } from '../lib/scan-result';
import { spaceChats } from '../lib/space-chats';
import { MAX_NOTE_TEXT } from '../lock/myself-data';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

// Scan, on its own (#238, #243): what the Quick Settings tile «Scan» opens, and erevos://scan, which
// any app or page may open. The scanner opens at once (lib/read-qr.ts: Erevos's own, live, where it
// is); what it read shows here, and goes only where the owner sends it: into Chat with myself, or to
// one of their Erevos contacts, in that chat's message field to read and send there, encrypted as
// every message is (#242). Never to another app, a web address, Bluetooth or the like, and nothing
// is kept of it here. An Erevos link opens only a screen that asks first (lib/scan-result.ts); a web
// address asks before it opens, as in a chat. Nothing reaches the screen that opened the link.

type Contact = { identity: string; name: string };

export default function Scan() {
  const colors = useColors();
  const [text, setText] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  async function scan() {
    setNote('');
    try {
      const read = await readQrPhoto('camera');
      if (read === null) {
        if (text === null) router.back();
        return;
      }
      if (!read) {
        setNote(t('No QR code was found in the photo. Take it again closer, with all of the code in it.'));
        return;
      }
      setText(read);
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void scan();
    if (!hasCore()) return;
    let active = true;
    void spaceChats()
      .then((chats) => {
        if (!active) return;
        const list = (chats.e2e.contacts() ?? []).filter((c) => !c.request).map((c) => ({ identity: c.identity, name: shownName(c) }));
        setContacts(list.sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch(() => setContacts([]));
    return () => {
      active = false;
    };
    // Once, as the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const what = text ? scanWhat(text) : null;
  const erevosId = text && what?.kind === 'text' ? readErevosId(text) : null;

  // Chat with myself is there while Erevos's own chats are on.
  const myself = remindPlace('space');

  async function keep() {
    if (!text || busy || !myself) return;
    setBusy(true);
    try {
      await writeNote({ text: wordsToSend(text).slice(0, MAX_NOTE_TEXT) }, myself);
      router.replace('/myself');
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  }

  function sendTo(contact: Contact) {
    if (!text) return;
    forwardTo(`contact:${contact.identity}`, { text, photo: null });
    router.replace(`/chat?contact=${contact.identity}`);
  }

  const q = query.trim().toLowerCase();
  const shown = (contacts ?? []).filter((c) => !q || c.name.toLowerCase().includes(q));

  return (
    <Page>
      <Text variant="title">{t('Scanned code')}</Text>
      {text !== null ? (
        <Card>
          <Text selectable>{text}</Text>
        </Card>
      ) : null}
      {note ? <Text tone="muted">{note}</Text> : null}
      {what?.kind === 'card' ? <Button title={t('Add as a contact')} onPress={() => router.replace(what.href as never)} /> : null}
      {erevosId ? <Button title={t('Add as a contact')} onPress={() => router.replace(`/contact-edit?code=${encodeURIComponent(text ?? '')}` as never)} /> : null}
      {what?.kind === 'erevos' ? <Button title={t('Open')} onPress={() => router.replace(what.href as never)} /> : null}
      {what?.kind === 'web' ? <Button title={t('Open')} onPress={() => openLink(what.url)} /> : null}
      <Button title={t('Scan again')} kind="secondary" onPress={() => void scan()} />
      {text && hasCore() ? (
        <>
          {myself ? <Button title={t('Keep as a note')} kind="secondary" loading={busy} onPress={() => void keep()} /> : null}
          <Text tone="muted" variant="caption">
            {t('What was read goes only where you send it: into Chat with myself, or to one of your Erevos contacts, encrypted. Never to another app or a web address.')}
          </Text>
          <Text variant="bodyStrong">{t('Send to')}</Text>
          {(contacts?.length ?? 0) > 6 ? <Input value={query} onChangeText={setQuery} placeholder={t('Search')} /> : null}
          {shown.map((contact) => (
            <Pressable
              key={contact.identity}
              accessibilityRole="button"
              onPress={() => sendTo(contact)}
              style={({ pressed }) => ({ padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.surfacePressed : colors.surface })}
            >
              <View>
                <Text variant="bodyStrong">{contact.name}</Text>
                <Text variant="caption" tone="muted">
                  {t('Erevos chat')}
                </Text>
              </View>
            </Pressable>
          ))}
        </>
      ) : null}
    </Page>
  );
}
