// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { KeyFace } from './key-face';
import { Button, Chip, Row, Sheet, Text } from './ui';
import { ask } from '../lib/alert';
import { handOverNumber } from '../lib/call-handoff';
import { compareNames, type ErevosPerson } from '../lib/contacts';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { makeTextInvite } from '../lib/sms-relay';
import { Talk, type TalkAsk } from '../lib/talk';
import { findTalk, inviteWords, writeInvite } from '../lib/talk-open';
import { currentSpace } from '../lock/keys';
import { radius, space, type Colors } from '../theme/colors';
import { useStyles } from '../theme/context';

// Talk in Erevos, on a number in the Phone, an SMS conversation or a contact (lib/talk.ts): opens
// the chat of whoever has it; for a number no Erevos contact has, this sheet writes them an invite
// by SMS, or takes who it is by hand.

function openSpace(): object | null {
  try {
    return currentSpace();
  } catch {
    return null;
  }
}

const nameOf = (p: ErevosPerson) => p.name || t('contact {id}', { id: p.identity.slice(0, 8) });

/**
 * `talk` opens the chat of whoever has one of the numbers, or asks in `sheet`, which the screen
 * shows. `onWrite` takes the invite's words in place of an SMS opened for them: the conversation
 * with that number, already on the screen.
 */
export function useTalk(onWrite?: (text: string) => void): { talk: (numbers: string[], name: string) => void; sheet: ReactNode } {
  const styles = useStyles(makeStyles);
  const [asked, setAsked] = useState<TalkAsk | null>(null);
  const [choosing, setChoosing] = useState(false);
  const write = useRef(onWrite);
  write.current = onWrite;
  const kept = useRef<Talk | null>(null);
  kept.current ??= new Talk({
    space: openSpace,
    find: findTalk,
    invite: makeTextInvite,
    open: (identity, link) => {
      if (link) handOverNumber(identity, link);
      router.push(`/chat?contact=${identity}`);
    },
    write: (number, link) => (write.current ? write.current(inviteWords(link)) : writeInvite(number, link)),
    show: (next) => {
      setAsked(next);
      if (!next) setChoosing(false);
    },
    failed: (error) => ask(t('Not done'), plainError(error), [{ text: t('OK') }]),
  });
  const now = kept.current;
  useEffect(() => () => now.close(), [now]);

  const people = (list: ErevosPerson[], link: boolean) =>
    [...list]
      .sort((a, b) => compareNames(nameOf(a), nameOf(b)))
      .map((p) => (
        <Pressable key={p.identity} onPress={() => now.pick(p.identity, link)} accessibilityRole="button" style={({ pressed }) => [styles.pick, pressed && styles.pressed]}>
          <KeyFace identity={p.identity} name={p.name} size={36} />
          <View style={styles.grow}>
            <Text>{nameOf(p)}</Text>
          </View>
        </Pressable>
      ));

  const sheet = (
    <Sheet visible={asked !== null} onClose={() => now.close()} title={asked?.name}>
      {!asked ? null : asked.theirs.length > 0 ? (
        <>
          <Text tone="muted">{t('More than one of your Erevos contacts has this number. Who do you want to talk to?')}</Text>
          {people(asked.theirs, false)}
        </>
      ) : choosing ? (
        <>
          <Text tone="muted">{t('Which contact is {number}? Messages to this number will go through Erevos.', { number: asked.number })}</Text>
          {people(asked.people, true)}
        </>
      ) : (
        <>
          <Text>{t('Not in your Erevos chats yet.')}</Text>
          <Text tone="muted">
            {t('No Erevos yet? An SMS with a link: it offers them Erevos, and once they join you are each other’s contacts, end-to-end encrypted. For one person, for two days.')}
          </Text>
          {asked.numbers.length > 1 ? (
            <Row wrap>
              {asked.numbers.map((n) => (
                <Chip key={n} label={n} selected={n === asked.number} onPress={() => now.choose(n)} />
              ))}
            </Row>
          ) : null}
          <Button title={t('Invite by SMS')} loading={asked.making} onPress={() => void now.invite()} />
          {asked.people.length > 0 ? <Button title={t('Choose from my Erevos chats')} kind="secondary" disabled={asked.making} onPress={() => setChoosing(true)} /> : null}
          {asked.failed ? <Text tone="muted">{t('No invite now. {error}', { error: plainError(asked.failed) })}</Text> : null}
          <Text variant="caption" tone="faint">
            {t('Only this phone looked, in your contacts and chats. You see the SMS before it goes.')}
          </Text>
        </>
      )}
      <Button title={t('Cancel')} kind="ghost" onPress={() => now.close()} />
    </Sheet>
  );
  return { talk: (numbers, name) => void now.start(numbers, name), sheet };
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    pick: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.md },
    pressed: { backgroundColor: colors.surfacePressed },
    grow: { flex: 1 },
  });
