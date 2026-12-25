// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Vibration, View } from 'react-native';

import { CameraIcon, CheckIcon } from './icons';
import { Button, Text } from './ui';
import { t } from '../lib/i18n';
import { openNfcSettings, useNfcTouch, type TouchKind, type Touched, type TouchState } from '../lib/nfc-touch';
import { useReduceMotion } from '../lib/reduce-motion';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

// Touch phones (#216, erevos-ui-preview/nfc-216): the page two phones, Android or Sailfish OS, show
// while they are held back to back (lib/nfc-touch.ts). Waiting: two phones and the waves between them, «Put the
// phones back to back», what the other one taps, and whether NFC is on. Once one way went: «Don't
// move them apart…», with what went and what is still going. NFC off: a button to its setting.
// At the foot: the QR code instead, which works anywhere. Where it ends, its screen says.

/** Two phones side by side, leaning in, and the waves between them; `close` once they met. */
function Phones({ close }: { close: boolean }) {
  const colors = useColors();
  const reduce = useReduceMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse, reduce]);
  const phone = (side: 'left' | 'right') => (
    <View
      style={[
        styles.phone,
        {
          borderColor: colors.text,
          backgroundColor: colors.surface,
          transform: [{ rotate: side === 'left' ? '-8deg' : '8deg' }, { translateX: close ? (side === 'left' ? 14 : -14) : 0 }],
        },
      ]}
    >
      <View style={[styles.speaker, { backgroundColor: withAlpha(colors.text, 0.25) }]} />
    </View>
  );
  const ring = (size: number) => (
    <Animated.View
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: withAlpha(colors.accentText, 0.35),
          opacity: reduce ? 0.6 : pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0.15] }),
          transform: [{ scale: reduce ? 1 : pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.08] }) }],
        },
      ]}
    />
  );
  return (
    <View style={styles.art} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {ring(220)}
      {ring(150)}
      <View style={styles.pair}>
        {phone('left')}
        <View style={styles.waves}>
          {[10, 16, 22].map((size) => (
            <View key={size} style={{ width: size / 2, height: size, borderTopRightRadius: size, borderBottomRightRadius: size, borderWidth: 2, borderLeftWidth: 0, borderColor: colors.accentText, marginLeft: -size / 4 }} />
          ))}
        </View>
        {phone('right')}
      </View>
    </View>
  );
}

function Chip({ ok, label }: { ok: boolean; label: string }) {
  const colors = useColors();
  const ink = ok ? colors.success : colors.textMuted;
  return (
    <View style={[styles.chip, { borderRadius: radius.chip, backgroundColor: withAlpha(ink, 0.12) }]}>
      {ok ? <CheckIcon color={ink} size={14} /> : null}
      <Text variant="caption" color={ink}>
        {label}
      </Text>
    </View>
  );
}

function Step({ done, label }: { done: boolean; label: string }) {
  const colors = useColors();
  return (
    <View style={styles.step} accessible accessibilityLabel={done ? t('{what}: done', { what: label }) : label}>
      <View style={[styles.stepMark, { borderColor: done ? colors.success : colors.border, backgroundColor: done ? withAlpha(colors.success, 0.14) : 'transparent' }]}>
        {done ? <CheckIcon color={colors.success} size={14} /> : <Text variant="caption" tone="muted">…</Text>}
      </View>
      <Text variant="body" style={styles.grow}>
        {label}
      </Text>
    </View>
  );
}

/**
 * The page while two phones touch. `other`: what the other phone taps, in words; `got`/`gave`:
 * which way went already; `mine`/`theirs`: the words for each way; `onQr`: the QR code instead.
 */
export function TouchPhones({ state, got, gave, other, mine, theirs, onQr, qrLine, onAgain }: {
  state: TouchState;
  got: boolean;
  gave: boolean;
  other: string;
  mine: string;
  theirs: string;
  onQr?: () => void;
  qrLine?: string;
  /** After ten minutes: start again. */
  onAgain?: () => void;
}) {
  const colors = useColors();
  const half = got || gave;
  useEffect(() => {
    if (half) AccessibilityInfo.announceForAccessibility(t('Don’t move them apart…'));
  }, [half]);
  const qr = onQr ? (
    <Pressable
      onPress={onQr}
      accessibilityRole="button"
      style={({ pressed }) => [styles.qr, { borderRadius: radius.lg, backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: withAlpha(colors.border, 0.6) }]}
    >
      <View style={[styles.qrSign, { borderRadius: radius.md, backgroundColor: colors.surfaceAlt }]}>
        <CameraIcon color={colors.accentText} size={20} />
      </View>
      <View style={styles.grow}>
        <Text variant="label">{t('Or scan a QR code')}</Text>
        <Text variant="caption" tone="muted">
          {qrLine ?? t('For an iPhone, a computer, or if NFC does not work.')}
        </Text>
      </View>
    </Pressable>
  ) : null;
  if (state === 'failed' && !half) {
    return (
      <View style={styles.page}>
        <Phones close={false} />
        <Text variant="body" tone="muted" style={styles.center}>
          {t('This phone could not start touching. Use the QR code instead.')}
        </Text>
        {onAgain ? <Button title={t('Try again')} kind="secondary" onPress={onAgain} /> : null}
        {qr}
      </View>
    );
  }
  if (state === 'ended' && !half) {
    return (
      <View style={styles.page}>
        <Phones close={false} />
        <Text variant="body" tone="muted" style={styles.center}>
          {t('Ten minutes went by and touching stopped.')}
        </Text>
        {onAgain ? <Button title={t('Touch again')} onPress={onAgain} /> : null}
        {qr}
      </View>
    );
  }
  if (state === 'off') {
    return (
      <View style={styles.page}>
        <Phones close={false} />
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          {t('NFC is off')}
        </Text>
        <Text variant="body" tone="muted" style={styles.center}>
          {t('To connect by touching, turn on NFC on this phone. The same has to be done on the other one.')}
        </Text>
        <Button title={t('Turn on NFC')} onPress={openNfcSettings} />
        {qr}
      </View>
    );
  }
  return (
    <View style={styles.page}>
      <Phones close={half} />
      <Text variant="title" accessibilityRole="header" style={styles.center}>
        {half ? t('Don’t move them apart…') : t('Put the phones back to back')}
      </Text>
      {half ? (
        <View style={[styles.card, { borderRadius: radius.lg, backgroundColor: colors.surface, borderColor: withAlpha(colors.border, 0.6) }]}>
          <Step done={got} label={mine} />
          <View style={[styles.rule, { backgroundColor: withAlpha(colors.border, 0.6) }]} />
          <Step done={gave} label={theirs} />
        </View>
      ) : (
        <>
          <Text variant="body" tone="muted" style={styles.center}>
            {other}
          </Text>
          <View style={styles.chips}>
            <Chip ok={state === 'on'} label={t('NFC on')} />
            <Chip ok label={t('Screen unlocked')} />
          </View>
        </>
      )}
      {qr}
    </View>
  );
}

// Once theirs came, how long to wait for the other phone to take this one's before going on: the
// phone that was read gets theirs first, and has to stay until the other reads it back.
export const GAVE_WAIT = 6000;

/**
 * Touch phones from start to end: holds `text` while given, and calls `onDone` once with what came
 * of a kind in `want`, as soon as both ways went, or GAVE_WAIT after theirs came (`both` false).
 */
export function TouchFlow({ text, want, onDone, mine, theirs, ...words }: {
  text: string | null;
  want: TouchKind[];
  onDone: (touched: Touched, both: boolean) => void;
  other: string;
  /** The words for each way, with the name the other phone gave, '' when none. */
  mine: (name: string) => string;
  theirs: (name: string) => string;
  onQr?: () => void;
  qrLine?: string;
}) {
  const [round, setRound] = useState(0);
  const { state, got, gave } = useNfcTouch(text, want, round);
  // A short buzz at each way that went, as the phones are held where neither screen shows.
  useEffect(() => {
    if (got) Vibration.vibrate(40);
  }, [got]);
  useEffect(() => {
    if (gave) Vibration.vibrate(40);
  }, [gave]);
  const done = useRef(onDone);
  done.current = onDone;
  const ended = useRef(false);
  useEffect(() => {
    ended.current = false;
  }, [text, round]);
  useEffect(() => {
    if (!got || ended.current) return;
    const end = (both: boolean) => {
      if (ended.current) return;
      ended.current = true;
      done.current(got, both);
    };
    if (gave) {
      end(true);
      return;
    }
    const timer = setTimeout(() => end(false), GAVE_WAIT);
    return () => clearTimeout(timer);
  }, [got, gave]);
  const name = got?.name ?? '';
  return <TouchPhones state={state} got={!!got} gave={gave} mine={mine(name)} theirs={theirs(name)} onAgain={() => setRound((n) => n + 1)} {...words} />;
}

const styles = StyleSheet.create({
  page: { gap: space.md, paddingVertical: space.md },
  art: { height: 230, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 1.5 },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  phone: { width: 70, height: 132, borderWidth: 2.5, borderRadius: 16, alignItems: 'center', paddingTop: 8 },
  speaker: { width: 20, height: 3, borderRadius: 2 },
  waves: { flexDirection: 'row', alignItems: 'center', width: 30, justifyContent: 'center' },
  center: { textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, paddingVertical: 3 },
  card: { borderWidth: StyleSheet.hairlineWidth, padding: space.md, gap: space.sm },
  rule: { height: StyleSheet.hairlineWidth },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepMark: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  qr: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderWidth: StyleSheet.hairlineWidth },
  qrSign: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
