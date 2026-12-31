// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { tap } from '../lib/haptics';
import { t } from '../lib/i18n';
import { lastSign, quietDays, saysWaiting, takes, takesValue, TAKES_AFTER, waitingSays, whenText, type TakesFacts } from '../lib/phone-takes';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';
import { CloseIcon, TimerIcon } from './icons';
import { Button, Sheet, Text } from './ui';

// Whether a contact's phone takes this chat's messages, as this phone knows it (#227,
// lib/phone-takes.ts): a line over where you write while messages of ours wait at the server, what
// it opens, and the rows of a chat's details. Nothing here asks the server or the contact anything.

// The time now, read at each draw, and drawn again once `wake` (ms) has passed, so what waits for a
// time shows by itself. Never a time kept from an earlier draw: a sign that came since would then be
// said as no later than that (whenText).
function useNowAt(wake: number): number {
  const [, drawAgain] = useState(0);
  useEffect(() => {
    const wait = wake - Date.now();
    if (wake <= 0 || wait <= 0) return;
    const timer = setTimeout(() => drawAgain((n) => n + 1), wait + 50);
    return () => clearTimeout(timer);
  }, [wake]);
  return Date.now();
}

/**
 * Over where you write, in a chat with a contact: once messages of ours have stayed at the server
 * for TAKES_AFTER with no word of having come, a line says their phone does not seem to have taken
 * them, and since when it gave no sign. A tap opens why (TakesSheet); ✕ puts the line away for this
 * wait (saysWaiting: `put` here until the contact keeps it, E2E.putTakes, which holds after the
 * chat is left), so one whose phone is off for days does not keep it over where one writes. Never more than two lines each of its words. Nothing while
 * none waits.
 */
export function TakesLine({ facts, put = 0, onPress, onClose }: { facts: TakesFacts | null; put?: number; onPress: () => void; onClose: () => void }) {
  const colors = useColors();
  const now = useNowAt(facts && facts.unheard > 0 ? facts.unheard + TAKES_AFTER : 0);
  if (!facts) return null;
  if (!saysWaiting(facts, now, put)) {
    // Nothing of ours waits, and still no sign of them for a long time: said once, quietly.
    const days = facts.unheard > 0 ? 0 : quietDays(facts, now);
    if (!days) return null;
    return (
      <Text variant="caption" tone="muted" style={{ textAlign: 'center', paddingHorizontal: space.md, paddingBottom: space.sm }}>
        {t('Not seen for {n} days', { n: days })}
      </Text>
    );
  }
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: space.md,
        marginBottom: space.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
      }}
    >
      <Pressable
        onPress={() => {
          tap();
          onPress();
        }}
        accessibilityRole="button"
        style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, paddingLeft: space.md, opacity: pressed ? 0.6 : 1 })}
      >
        <TimerIcon color={colors.primary} size={18} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" numberOfLines={2}>
            {t('Their phone does not seem to have taken them yet')}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {waitingSays(facts, now)}
          </Text>
        </View>
      </Pressable>
      <Pressable
        onPress={() => {
          tap();
          onClose();
        }}
        accessibilityRole="button"
        accessibilityLabel={t('Close')}
        style={({ pressed }) => ({ width: 44, minHeight: 48, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
      >
        <CloseIcon color={colors.textFaint} size={16} />
      </Pressable>
    </View>
  );
}

function Fact({ title, says }: { title: string; says?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text variant="bodyStrong">{title}</Text>
      {says ? (
        <Text variant="caption" tone="muted">
          {says}
        </Text>
      ) : null}
    </View>
  );
}

/** What the line opens: what this phone knows of why the messages have not arrived, and the usual reasons. */
export function TakesSheet({ visible, onClose, facts }: { visible: boolean; onClose: () => void; facts: TakesFacts | null }) {
  const colors = useColors();
  if (!facts) return null;
  const now = Date.now();
  const sign = lastSign(facts);
  return (
    <Sheet visible={visible} onClose={onClose} title={t('Why have they not arrived yet?')}>
      <Text variant="caption" tone="muted">
        {t('This is what your phone knows. The server was not asked, and nothing was sent to your contact.')}
      </Text>
      {facts.unheard > 0 ? (
        <Fact
          title={t('No word yet that your messages came')}
          says={t('The server has had them since {when}, encrypted, and keeps them until their phone takes them. A phone that appears offline takes them without saying so.', { when: whenText(facts.unheard, now) })}
        />
      ) : null}
      {facts.shows ? (
        <Fact
          title={sign > 0 ? t('Last sign from their phone: {when}', { when: whenText(sign, now) }) : t('Their phone has given no sign yet')}
          says={facts.seenAt > 0 ? t('Their Erevos was last open {when}.', { when: whenText(facts.seenAt, now) }) : undefined}
        />
      ) : null}
      {facts.shows ? (
        facts.gotAway > 0 ? (
          <Fact title={t('In the background it has taken messages before')} says={t('It last took one with Erevos closed {when}.', { when: whenText(facts.gotAway, now) })} />
        ) : (
          <Fact title={t('In the background it does not seem to take messages')} says={t('It has not been seen taking a message with Erevos closed yet.')} />
        )
      ) : (
        <Fact title={t('Whether it takes messages in the background does not show')} says={t('One of you has Last seen off, or they appear offline. It stays hidden.')} />
      )}
      <View style={{ padding: space.md, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }}>
        <Text variant="caption" tone="muted">
          {t('Usually it is one of these: the phone is off or has no internet, Android stopped Erevos in the background, or they chose to appear offline, and then their phone does not say that messages came. They arrive as soon as it connects.')}
        </Text>
      </View>
      <Text variant="caption" tone="faint">
        {t('On their phone this is set under Settings → Notifications → In the background.')}
      </Text>
      <Button title={t('OK')} onPress={onClose} />
    </Sheet>
  );
}

/**
 * In a chat's details, under «Their phone»: when their Erevos was last open (or that it shows now),
 * where that shows, and whether their phone takes messages in the background, with what this is made from.
 */
export function TakesDetails({ facts, rule, online }: { facts: TakesFacts | null; rule: ReactNode; online?: boolean }) {
  const now = useNowAt(facts && facts.unheard > 0 ? facts.unheard + TAKES_AFTER : 0);
  const state = takes(facts, now);
  return (
    <>
      {facts?.shows && facts.seenAt > 0 ? (
        <>
          <View style={{ minHeight: 48, paddingVertical: 6, justifyContent: 'center' }}>
            <Text>{t('Last seen')}</Text>
            <Text variant="caption" tone="muted">
              {online ? t('Online') : whenText(facts.seenAt, now)}
            </Text>
          </View>
          {rule}
        </>
      ) : null}
      <View style={{ minHeight: 48, paddingVertical: 6, justifyContent: 'center' }}>
        <Text>{t('Takes messages in the background')}</Text>
        <Text variant="caption" tone="muted">
          {takesValue(state, now)}
        </Text>
      </View>
      <Text variant="caption" tone="muted" style={{ paddingBottom: 6 }}>
        {state.kind === 'hidden'
          ? t('One of you has Last seen off, or they appear offline. It stays hidden.')
          : t('Your phone works this out by itself, from the marks that messages came, which come anyway. Nothing new is sent, to them or to the server. It shows only while both of you have Last seen on.')}
      </Text>
    </>
  );
}
