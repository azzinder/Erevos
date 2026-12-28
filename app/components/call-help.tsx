// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Call } from '../lib/call';
import { ACT_EVERY_MS, HELP_MINUTES, MOST_WRITTEN, type HelpEnd } from '../lib/call-help';
import { callClock } from '../lib/calls';
import { plural, t } from '../lib/i18n';
import { useColors } from '../theme/context';
import { Button, Chip, Input, Row, Sheet, Text } from './ui';

// Help on a screen shown in a call (lib/call-help.ts), on the call's screen: the question to its
// owner and how the help goes there; and, for the one who helps, how it stands and what to write.

/** The question: who, what they could and could not do, for how long, and that no bank asks for it. */
export function HelpAsked({ call, name }: { call: Call; name: string }) {
  const colors = useColors();
  const [minutes, setMinutes] = useState<number>(HELP_MINUTES[0]);
  const { asked } = call.help;
  // Each question starts from the shortest.
  useEffect(() => {
    if (asked) setMinutes(HELP_MINUTES[0]);
  }, [asked]);
  const no = () => void call.help.answer(0);
  return (
    <Sheet visible={asked} onClose={no} title={t('Let {name} tap on your phone?', { name })}>
      <Text variant="body">{t('They can tap, scroll and write in your other apps too, mail and messages among them, while you see the screen. Touch it yourself and they wait.')}</Text>
      <Text variant="body">{t('They cannot open Erevos, install an app, or change permissions and the lock.')}</Text>
      <View style={[styles.warning, { borderColor: colors.danger }]} accessibilityRole="alert">
        <Text variant="body">{t('Not with your bank open. No bank and no service asks for this. If someone asked you to, end the call.')}</Text>
      </View>
      <Text variant="label">{t('For how long?')}</Text>
      <Row wrap>
        {HELP_MINUTES.map((each) => (
          <Chip key={each} label={plural(each, '{n} minute', '{n} minutes')} selected={minutes === each} onPress={() => setMinutes(each)} />
        ))}
      </Row>
      <Button title={t('Yes, for {n} minutes', { n: minutes })} onPress={() => void call.help.answer(minutes)} />
      <Button title={t('No')} kind="secondary" onPress={no} />
    </Sheet>
  );
}

/** On the phone that is helped, in the call: that they tap on it, how long still, and its stop; or why it ended. */
export function HelpGiven({ call, name }: { call: Call; name: string }) {
  const { given, over } = call.help;
  if (!given) {
    const says = over ? helpOverSays(over) : '';
    return says ? (
      <Text variant="body" color="rgba(255,255,255,0.9)" style={styles.middle}>
        {says}
      </Text>
    ) : null;
  }
  return (
    <View style={styles.given}>
      <Text variant="bodyStrong" color="#FFFFFF" style={styles.middle}>
        {t('{name} can tap on your phone · {time} left', { name, time: callClock(given.left) })}
      </Text>
      <Pressable onPress={() => call.help.stop()} accessibilityRole="button" accessibilityLabel={t('Stop the taps')} style={({ pressed }) => [styles.stop, { opacity: pressed ? 0.7 : 1 }]}>
        <Text variant="label" color="#FFFFFF" style={{ fontSize: 16 }}>
          {t('Stop the taps')}
        </Text>
      </Pressable>
      <Text variant="body" color="rgba(255,255,255,0.9)" style={styles.middle}>
        {t('Leave Erevos and open what you need help with.')}
      </Text>
    </View>
  );
}

/** Why the help ended, on the phone that was helped; '' for nothing to say. */
export function helpOverSays(why: HelpEnd): string {
  switch (why) {
    case 'failed':
      return t('Erevos Help did not start, or stopped. Open it and check its permission. Nobody taps on your phone.');
    case 'time':
      return t('The time is over. Nobody taps on your phone any more.');
    case 'stopped':
    case 'left':
    case 'locked':
      return t('Nobody taps on your phone any more.');
    default:
      return '';
  }
}

/** How asking or helping stands, for the one who helps; '' for nothing to say. */
export function helpingSays(call: Call, now: number): string {
  const { helping, asking, ended } = call.help;
  if (helping) {
    const time = callClock(Math.max(0, helping.until - now));
    return helping.waits ? t('They touched the screen: wait a moment · {time} left', { time }) : t('You tap on their phone · {time} left', { time });
  }
  if (asking) return t('Asked. They answer on their phone…');
  switch (ended) {
    case 'no':
      return t('They said no for now.');
    case 'late':
      return t('They did not answer.');
    case 'time':
      return t('The time is over. You can ask again.');
    case 'stopped':
    case 'locked':
      return t('It was stopped there.');
    case 'failed':
      return t('It did not start on their phone: Erevos Help needs its permission there.');
    default:
      return '';
  }
}

/** How long how it ended is said to the one who helped, milliseconds. */
const SAID_MS = 10_000;

/** What helpingSays has to say now: how it ended only for a while. */
export function useHelpingSays(call: Call, now: number): string {
  const { helping, asking, ended } = call.help;
  const going = !!helping || asking;
  const [old, setOld] = useState(false);
  useEffect(() => {
    setOld(false);
    if (going || !ended) return;
    const timer = setTimeout(() => setOld(true), SAID_MS);
    return () => clearTimeout(timer);
  }, [going, ended]);
  return !going && old ? '' : helpingSays(call, now);
}

/** Over the picture, where they may not tap now. */
export function HelpBlocked() {
  return (
    <View style={styles.blocked} pointerEvents="none" accessibilityLiveRegion="polite">
      <Text variant="bodyStrong" color="#FFFFFF" style={styles.middle}>
        {t('Only the owner taps here')}
      </Text>
      <Text variant="caption" color="rgba(255,255,255,0.85)" style={styles.middle}>
        {t('Erevos, permissions, installing, the lock, banks and passwords do not open from afar.')}
      </Text>
    </View>
  );
}

/** What is written on their phone, where its cursor is. */
export function HelpWrite({ call, visible, onClose }: { call: Call; visible: boolean; onClose: () => void }) {
  const [text, setText] = useState('');
  const [failed, setFailed] = useState(false);
  const close = () => {
    setText('');
    setFailed(false);
    onClose();
  };
  const write = () => {
    // One just after a tap waits its turn.
    const go = () => (call.help.act({ do: 'type', text }) ? close() : setFailed(true));
    if (call.help.act({ do: 'type', text })) close();
    else setTimeout(go, ACT_EVERY_MS);
  };
  return (
    <Sheet visible={visible && !!call.help.helping} onClose={close} title={t('Write on their phone')}>
      <Text variant="body">{t('It goes where the cursor is: tap the field first. Passwords only they can write.')}</Text>
      <Input value={text} onChangeText={setText} maxLength={MOST_WRITTEN} multiline autoFocus accessibilityLabel={t('Write on their phone')} />
      {failed ? <Text variant="caption">{t('It did not go. Try again.')}</Text> : null}
      <Button title={t('Write it there')} disabled={text.length === 0} onPress={write} />
      <Button title={t('Cancel')} kind="secondary" onPress={close} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  warning: { borderWidth: 1.5, borderRadius: 14, padding: 12 },
  middle: { textAlign: 'center' },
  given: { alignSelf: 'stretch', gap: 10 },
  stop: { alignSelf: 'stretch', minHeight: 54, borderRadius: 27, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  blocked: { position: 'absolute', left: 12, right: 12, bottom: 12, padding: 14, gap: 4, borderRadius: 18, backgroundColor: 'rgba(36,33,43,0.94)' },
});
