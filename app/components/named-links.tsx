// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { QrCode } from './QrCode';
import { Button, Field, Input, Row, Sheet, Text, TextButton } from './ui';
import { confirm } from '../lib/alert';
import { contactLink, contactPageLink } from '../lib/contact-code';
import { toBase64Url } from '../lib/crypto';
import type { E2E, NamedLinkInfo } from '../lib/e2e';
import { plainError } from '../lib/error-text';
import { plural, t } from '../lib/i18n';
import { laterDay } from '../lib/later';
import type { QueueMove } from '../lib/queue-move';
import type { Relay } from '../lib/relay';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

// Links with a name (lib/e2e.ts addNamedLink, #305), under this phone's own on My link: one for an
// advert, one for a club, each with an identity and a queue of its own, to share, show as a QR code
// and delete without touching the others. The name stays on this phone. Only in the space's own
// chats, on the phone that holds them.

/** A named link as it is given: no name, no word of this phone's own queue or devices. Null when it works no more. */
export function namedLinkText(link: NamedLinkInfo, relay: string, relayKey: string): string | null {
  return link.sender ? contactLink({ senderHex: link.sender, relayUrl: relay, key: toBase64Url(link.bundle), relayKey: relayKey || undefined, d: false }) : null;
}

export function NamedLinks({ e2e, mover, relay, relayKey, nameOf, onNote, onChange }: {
  e2e: E2E;
  mover: QueueMove;
  relay: Relay;
  /** The server's key, said in the link, or ''. */
  relayKey: string;
  /** What a contact is called here. */
  nameOf: (identity: string) => string;
  onNote: (note: string) => void;
  /** A link was deleted: the chats that came by it say so. */
  onChange: () => void;
}) {
  const colors = useColors();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [, again] = useState(0);
  const links = e2e.namedLinks(relay.url);
  const shown = links.find((l) => l.id === open);
  const text = shown ? namedLinkText(shown, relay.url, relayKey) : null;

  async function make() {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const id = await mover.newNamed(relay, name);
      setNaming(false);
      setName('');
      setOpen(id);
    } catch (error) {
      onNote(plainError(error));
    } finally {
      setBusy(false);
    }
  }

  async function share(link: string) {
    // Any app lets this one be tapped; what follows # stays on the phone that opens it.
    const page = contactPageLink(link) ?? link;
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(page);
        onNote(t('Contact link copied.'));
        return;
      }
      await Share.share({ message: page });
    } catch (error) {
      onNote(plainError(error));
    }
  }

  async function remove(link: NamedLinkInfo) {
    const sure = await confirm(
      t('Delete the link {name}?', { name: link.name }),
      link.chats > 0
        ? t('No one can write to you with it any more, wherever you put it. The chats that came by it stay, and so do your other links.')
        : t('No one can write to you with it any more, wherever you put it. Your other links stay.'),
      t('Delete'),
    );
    if (!sure) return;
    try {
      await mover.dropNamed(relay, link.id);
      setOpen(null);
      onChange();
      onNote(t('The link {name} is deleted.', { name: link.name }));
    } catch (error) {
      onNote(plainError(error));
    }
    again((n) => n + 1);
  }

  return (
    <View style={[styles.card, { borderRadius: radius.lg, backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text variant="heading">{t('Links with a name')}</Text>
      <Text variant="caption" tone="muted">
        {t('For an advert, a club or a site: each has an identity of its own, so two people with two of them cannot tell you are the same person. Delete one whenever you want; the rest stay.')}
      </Text>
      {links.map((link) => (
        <Pressable
          key={link.id}
          onPress={() => setOpen(link.id)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.row, { borderRadius: radius.md, backgroundColor: withAlpha(colors.accentText, pressed ? 0.18 : 0.08) }]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {link.name}
            </Text>
            <Text variant="caption" tone="muted">
              {link.sender ? [link.chats > 0 ? plural(link.chats, '{n} chat came by it', '{n} chats came by it') : t('No one wrote yet'), t('since {day}', { day: laterDay(link.at) })].join(' · ') : t('It works no more')}
            </Text>
          </View>
          <Text variant="label" color={colors.accentText}>
            {t('Open')}
          </Text>
        </Pressable>
      ))}
      {naming ? (
        <>
          <Field label={t('What is it for?')} hint={t('Only you see this name.')}>
            <Input value={name} onChangeText={setName} placeholder={t('Advert')} maxLength={40} autoFocus onSubmitEditing={() => void make()} />
          </Field>
          <Row wrap>
            <Button title={t('Make the link')} compact loading={busy} disabled={!name.trim()} onPress={() => void make()} />
            <TextButton title={t('Cancel')} onPress={() => setNaming(false)} />
          </Row>
        </>
      ) : (
        <Row wrap>
          <Button title={t('New link with a name')} kind="secondary" compact onPress={() => setNaming(true)} />
        </Row>
      )}
      <Sheet visible={!!shown} onClose={() => setOpen(null)} title={shown?.name ?? ''}>
        {shown ? (
          <View style={styles.sheet}>
            {text ? (
              <>
                <View style={styles.qr}>
                  <QrCode text={text} size={220} />
                </View>
                <Text variant="caption" tone="muted">
                  {t('Whoever writes with it comes as a message request. They do not get your name or your number, and cannot be in a group with you from that chat.')}
                </Text>
                <Text variant="caption" tone="muted">
                  {t('On SPEED, a call or an open chat can show each of them the same internet address of yours. On ANONYMOUS it does not.')}
                </Text>
              </>
            ) : (
              <Text tone="muted">{t('This link works no more: the server that had it is not yours now, or it lost it. Delete it, and make a new one.')}</Text>
            )}
            {shown.also.map((identity) => (
              <Text key={identity} variant="caption">
                {t('{name}, whom you already have, wrote with another link of yours too. It was not taken, so they do not learn that both are you: write to them in the chat you have.', { name: nameOf(identity) })}
              </Text>
            ))}
            <Row wrap>
              {text ? <Button title={Platform.OS === 'web' ? t('Copy the link') : t('Share the link')} compact onPress={() => void share(text)} /> : null}
              <Button title={t('Delete the link')} kind="danger" compact onPress={() => void remove(shown)} />
            </Row>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm + 2 },
  sheet: { gap: space.md },
  qr: { alignItems: 'center' },
});
