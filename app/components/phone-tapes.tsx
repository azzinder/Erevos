// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ask } from '../lib/alert';
import { plainError } from '../lib/error-text';
import { tap } from '../lib/haptics';
import { t } from '../lib/i18n';
import { callLength } from '../lib/phone';
import { callClock, dayLabel } from '../lib/phone-log';
import { saveBytes } from '../lib/save-file';
import { pauseVoice, playRun, stopVoice, useVoiceNow } from '../lib/voice-now';
import { currentSpace } from '../lock/keys';
import type { PhoneTape } from '../lock/phone-data';
import { deleteTape, onTapes, tapesOf, tapeSound } from '../lock/phone-tapes';
import { askShizuku, onPhoneEvent, openShizuku, setTape, tapeState, whoIs } from '../modules/erevos-phone';
import { radius, space, type Colors } from '../theme/colors';
import { useStyles, useTheme } from '../theme/context';
import { Button, Card, Row, Sheet, Text } from './ui';

// The phone's calls that were recorded: their list in the Phone (app/phone.tsx), and the card in its
// settings that turns recording on (app/phone-settings.tsx). The recording itself is the call
// screen's (modules/erevos-phone Tape.kt); how it comes into a space, lock/phone-tapes.ts.

// What plays them names its chat; theirs is none of the chats.
const PLAYS = 'phone-tapes';
// A recording is long: a step back or on, ms.
const STEP = 15_000;

/** The calls recorded, newest first, each to play, to save and to delete. */
export function Recordings({ onCall }: { onCall: (number: string) => void }) {
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  const [tapes, setTapes] = useState<PhoneTape[]>([]);
  const [names, setNames] = useState<Record<string, { name: string; shown: string }>>({});
  const [open, setOpen] = useState<PhoneTape | null>(null);
  const [note, setNote] = useState('');
  const now = useVoiceNow();

  const load = useCallback(async () => {
    const { space: here, key } = currentSpace();
    const found = await tapesOf(here, key);
    setTapes(found);
    const numbers = [...new Set(found.map((tape) => tape.number).filter(Boolean))];
    setNames(Object.fromEntries(await Promise.all(numbers.map(async (number) => [number, await whoIs(number)] as const))));
  }, []);

  useEffect(() => {
    const read = () => void load().catch((error) => setNote(plainError(error)));
    read();
    const stop = onTapes(read);
    return () => {
      stop();
      stopVoice();
    };
  }, [load]);

  const who = (tape: PhoneTape) => names[tape.number]?.name || names[tape.number]?.shown || tape.number || t('Unknown number');
  const playing = (tape: PhoneTape) => now?.chat === PLAYS && now.tag === tape.sound.id;

  async function play(tape: PhoneTape, from = 0) {
    setNote('');
    try {
      // The parts of one call after it follow by themselves.
      const rest = tapes.filter((one) => one.at === tape.at && one.number === tape.number && one.part > tape.part);
      const run = [tape, ...rest].map((one) => ({ tag: one.sound.id, ms: one.sound.ms, load: () => tapeSound(one) }));
      if (!(await playRun({ chat: PLAYS, name: who(tape), hidden: false }, run, from))) setNote(t("This recording's sound is gone."));
    } catch (error) {
      setNote(t('Cannot play it. {error}', { error: plainError(error) }));
    }
  }

  function press(tape: PhoneTape) {
    tap();
    if (now && playing(tape)) pauseVoice(!now.paused);
    else void play(tape);
  }

  const step = (tape: PhoneTape, by: number) => void play(tape, Math.min(Math.max(0, (now?.played ?? 0) + by), Math.max(0, tape.sound.ms - 1000)));

  async function save(tape: PhoneTape) {
    setOpen(null);
    setNote('');
    try {
      const sound = await tapeSound(tape);
      if (!sound) return setNote(t("This recording's sound is gone."));
      const d = new Date(tape.at);
      const two = (n: number) => String(n).padStart(2, '0');
      // The day and time only: the name of a file outside Erevos says nothing of who it was.
      const name = `call-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${tape.part > 1 ? `-${tape.part}` : ''}.ogg`;
      const where = await saveBytes(name, 'audio/ogg', sound, true);
      if (where) setNote(t('Saved in {where}. There it is outside Erevos, not encrypted.', { where }));
    } catch (error) {
      setNote(plainError(error));
    }
  }

  function remove(tape: PhoneTape) {
    setOpen(null);
    ask(t('Delete this recording?'), t('It goes from this phone. A backup made before keeps it until a newer one takes its place.'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Delete'),
        style: 'destructive',
        onPress: () => {
          if (playing(tape)) stopVoice();
          const { space: here, key } = currentSpace();
          deleteTape(here, key, tape).catch((error) => setNote(plainError(error)));
        },
      },
    ]);
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.list}>
        {note ? <Text tone="muted">{note}</Text> : null}
        {tapes.map((tape) => {
          const on = playing(tape);
          const detail = [
            tape.out ? t('Outgoing call') : t('Incoming call'),
            dayLabel(tape.at, Date.now()),
            callClock(tape.at),
            tape.part > 1 || tapes.some((one) => one.at === tape.at && one.part > 1) ? t('Part {n}', { n: tape.part }) : '',
          ]
            .filter(Boolean)
            .join(' · ');
          const lacks = [
            tape.heard === 1 ? t('Only your side is heard: this phone did not give the other.') : '',
            tape.heard === 2 ? t('Only the other side is heard: this phone did not give yours.') : '',
            tape.cut ? t('It was cut short, so its last second may be missing.') : '',
          ].filter(Boolean);
          return (
            <View key={tape.sound.id}>
              <Pressable
                onPress={() => setOpen(tape)}
                accessibilityRole="button"
                accessibilityLabel={`${who(tape)}, ${detail}, ${callLength(tape.sound.ms / 1000)}`}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={styles.body}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {who(tape)}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {detail}
                  </Text>
                  <Text variant="caption" color={on ? colors.primary : undefined} tone="muted">
                    {on && now ? `${callLength(now.played / 1000)} / ${callLength(tape.sound.ms / 1000)}` : callLength(tape.sound.ms / 1000)}
                  </Text>
                  {lacks.map((line) => (
                    <Text key={line} variant="caption" tone="muted">
                      {line}
                    </Text>
                  ))}
                </View>
                <Pressable
                  onPress={() => press(tape)}
                  accessibilityRole="button"
                  accessibilityLabel={on && !now?.paused ? t('Pause') : t('Play')}
                  hitSlop={6}
                  style={({ pressed }) => [styles.play, { backgroundColor: colors.primary, opacity: pressed ? 0.7 : 1 }]}
                >
                  <Text variant="bodyStrong" color={colors.onPrimary}>
                    {on && !now?.paused ? '❚❚' : '▶'}
                  </Text>
                </Pressable>
              </Pressable>
              {on ? (
                <Row style={styles.steps}>
                  <Button title={t('Back 15 s')} kind="secondary" compact onPress={() => step(tape, -STEP)} />
                  <Button title={t('Forward 15 s')} kind="secondary" compact onPress={() => step(tape, STEP)} />
                </Row>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      <Sheet visible={open !== null} onClose={() => setOpen(null)} title={open ? who(open) : undefined}>
        {open?.number ? (
          <>
            <Button
              title={t('Call back')}
              onPress={() => {
                const to = open.number;
                setOpen(null);
                onCall(to);
              }}
            />
            <Button
              title={t('Send an SMS')}
              kind="secondary"
              onPress={() => {
                const to = open.number;
                setOpen(null);
                router.push(`/sms?to=${encodeURIComponent(to)}`);
              }}
            />
          </>
        ) : null}
        {open ? <Button title={t('Save a copy outside Erevos')} kind="secondary" onPress={() => void save(open)} /> : null}
        {open ? <Button title={t('Delete this recording')} kind="secondary" onPress={() => remove(open)} /> : null}
      </Sheet>
    </>
  );
}

// Where Shizuku comes from, for Android 17 too: the one most keep now, which starts by itself again.
const SHIZUKU = 'https://github.com/thedjchi/Shizuku/releases';

/** Turns the recording of phone calls on, and says what it needs: Shizuku, step by step. */
export function TapeCalls() {
  const [state, setState] = useState(tapeState);
  const [note, setNote] = useState('');

  useEffect(() => {
    const look = () => setState(tapeState());
    const changed = onPhoneEvent('onTape', look);
    // Shizuku is started in its own app: looked at again as the owner comes back.
    const again = setInterval(look, 2_000);
    return () => {
      changed?.remove();
      clearInterval(again);
    };
  }, []);

  if (!state.can) return null;

  function turn(on: boolean) {
    setNote('');
    setTape(on);
    setState(tapeState());
    if (on && tapeState().shizuku === 'ask') allow();
  }

  function allow() {
    if (!askShizuku()) setNote(t('Open Shizuku, tap its list of apps, and turn Erevos on there.'));
  }

  const open = () => {
    if (!openShizuku()) setState(tapeState());
  };

  return (
    <Card>
      <Text variant="bodyStrong">{t('Recording calls')}</Text>
      <Text tone="muted">
        {t('A Record button on the call screen, for plain phone calls. A voice says on the line that the call is recorded, and a red line shows on your screen the whole time. The recording is encrypted as it is made, works with Erevos locked too, and is heard only once you unlock it: in the Phone, under Recordings.')}
      </Text>
      <Text tone="muted">{t('Ask the other side first. In Greece and many other countries, recording a call without their yes is against the law.')}</Text>
      <Button title={state.on ? t('Turn call recording off') : t('Turn call recording on')} kind={state.on ? 'secondary' : 'primary'} onPress={() => turn(!state.on)} />
      {state.on && state.shizuku === 'ready' ? <Text variant="bodyStrong">{t('Ready: Shizuku is running.')}</Text> : null}
      {state.on && state.shizuku === 'missing' ? (
        <>
          <Text variant="bodyStrong">{t('It needs Shizuku')}</Text>
          <Text tone="muted">
            {t('Android gives the sound of a call to no app. Shizuku, a free app with open source, lets one small part of Erevos ask for it as the phone itself does. Download the newest .apk from its page, install it, open it and follow its steps to start it.')}
          </Text>
          <Button title={t('Open the page of Shizuku')} onPress={() => void Linking.openURL(SHIZUKU).catch((error) => setNote(plainError(error)))} />
        </>
      ) : null}
      {state.on && state.shizuku === 'stopped' ? (
        <>
          <Text variant="bodyStrong">{t('Shizuku is not running')}</Text>
          <Text tone="muted">{t('It stops each time the phone restarts. Open it and start it with Wireless debugging; its settings may let it start by itself.')}</Text>
          <Button title={t('Open Shizuku')} onPress={open} />
        </>
      ) : null}
      {state.on && state.shizuku === 'old' ? (
        <>
          <Text variant="bodyStrong">{t('This Shizuku is too old')}</Text>
          <Button title={t('Open the page of Shizuku')} onPress={() => void Linking.openURL(SHIZUKU).catch((error) => setNote(plainError(error)))} />
        </>
      ) : null}
      {state.on && state.shizuku === 'ask' ? (
        <>
          <Text variant="bodyStrong">{t('Shizuku asks whether Erevos may use it')}</Text>
          <Button title={t('Allow it')} onPress={allow} />
        </>
      ) : null}
      {note ? <Text tone="muted">{note}</Text> : null}
      <Text variant="caption" tone="faint">
        {t('Erevos uses Shizuku for recording alone, and only while a call is recorded. Shizuku itself keeps Wireless debugging, a door for developers, on: use it only if you want recording, and allow no app in it that you do not know.')}
      </Text>
    </Card>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    list: { paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: space.xl, gap: space.xs },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, paddingHorizontal: space.sm, borderRadius: radius.md },
    pressed: { backgroundColor: colors.surface },
    body: { flex: 1, gap: 2 },
    play: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    steps: { gap: space.sm, paddingHorizontal: space.sm, paddingBottom: space.sm },
  });
