// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View, type LayoutChangeEvent } from 'react-native';

import { t } from '../lib/i18n';
import { WAVE_BARS, waveAt, waveOf } from '../lib/voice-wave';
import { voiceDuration } from '../lib/voice';
import { useTheme } from '../theme/context';
import { fontStyle, Text } from './ui';

// A voice message's wave in its bubble (#145 Ν): bars drawn from the message itself, the part
// played lit. While it plays, a tap or a slide along it goes to that point; not playing, the wave
// takes no touch, so a tap on the bubble plays it from the start, a hold opens its menu and a side
// slide replies, as on any message. The speed beside it, while it plays, goes 1× → 1.5× → 2× → 1×. The bars are its look, the same each time for the
// same message, not its sound's loudness, which is never read for this.

export function VoiceWave({ seed, ms, played, rate, ink, onSeek, onSpeed, from, said, round }: {
  seed: string;
  /** Whose it is, said to a screen reader: «Voice message from Anna, 18 seconds» (Clear view, Κ2). */
  from?: string;
  /** What a screen reader says it is, when not a voice message (a call's recording). */
  said?: string;
  ms: number;
  /** How far it played, ms, while it plays; null when it does not. */
  played: number | null;
  rate: number;
  ink: string;
  /** Goes to this part of it, 0 to 1, playing from there. */
  onSeek: (part: number) => void;
  onSpeed: () => void;
  /** In a Thread (12-12): the sign in a round button of this colour, `sign` its own ink. */
  round?: { ground: string; sign: string };
}) {
  const bars = useMemo(() => waveOf(seed), [seed]);
  const width = useRef(0);
  // Where a slide is, shown before it is let go.
  const [sliding, setSliding] = useState<number | null>(null);
  const now = useRef({ onSeek, playing: played !== null });
  now.current = { onSeek, playing: played !== null };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => now.current.playing,
        onMoveShouldSetPanResponder: (_, g) => now.current.playing && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => setSliding(waveAt(e.nativeEvent.locationX, width.current)),
        onPanResponderMove: (e) => setSliding(waveAt(e.nativeEvent.locationX, width.current)),
        onPanResponderRelease: (e) => {
          setSliding(null);
          now.current.onSeek(waveAt(e.nativeEvent.locationX, width.current));
        },
        onPanResponderTerminate: () => setSliding(null),
      }),
    [],
  );
  const part = sliding ?? (played !== null && ms > 0 ? Math.min(1, played / ms) : 0);
  const left = played !== null ? Math.max(0, ms - (sliding !== null ? sliding * ms : played)) : ms;
  // Clear view (Κ4): the sign says itself in words, «▶ Listen» / «■ Stop», framed like a button
  // (a tap on the message plays or stops it, as before), and a line under it says what it is.
  const clear = useTheme().look.clear;
  const row = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: clear ? 'wrap' : 'nowrap' }}>
      {clear ? (
        <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 2, borderColor: ink }}>
          <Text style={[{ color: ink }, fontStyle('700')]}>{played !== null ? `■ ${t('Stop')}` : `▶ ${t('Listen')}`}</Text>
        </View>
      ) : round ? (
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: round.ground, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: round.sign, fontSize: 16 }}>{played !== null ? '■' : '▶'}</Text>
        </View>
      ) : (
        <Text style={{ color: ink, fontSize: 15 }}>{played !== null ? '■' : '▶'}</Text>
      )}
      <View
        onLayout={(e: LayoutChangeEvent) => {
          width.current = e.nativeEvent.layout.width;
        }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={played !== null ? t('Playing, {time}', { time: voiceDuration(left) }) : said ? said : from ? t('Voice message from {name}, {time}', { name: from, time: voiceDuration(ms) }) : t('Voice message, {time}', { time: voiceDuration(ms) })}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onSeek(Math.max(0, Math.min(1, part + (e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1))))}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 2, height: 28, width: WAVE_BARS * 5 }}
        {...pan.panHandlers}
      >
        {bars.map((h, i) => (
          <View
            key={i}
            pointerEvents="none"
            style={{ width: 3, height: Math.round(26 * h), borderRadius: 1.5, backgroundColor: ink, opacity: (i + 0.5) / bars.length <= part ? 1 : 0.4 }}
          />
        ))}
      </View>
      <Text style={{ color: ink, fontSize: 12, fontVariant: ['tabular-nums'] }}>{voiceDuration(left)}</Text>
      {played !== null ? (
        <Pressable onPress={onSpeed} accessibilityRole="button" accessibilityLabel={t('Speed {rate}×', { rate: String(rate) })} hitSlop={8} style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, borderWidth: 1, borderColor: ink }}>
          <Text style={[{ color: ink, fontSize: 12 }, fontStyle('700')]}>{`${rate}×`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
  if (!clear) return row;
  return (
    <View style={{ gap: 6 }}>
      {row}
      <Text style={{ color: ink }}>{t('Voice message, {time}', { time: voiceDuration(ms) })}</Text>
    </View>
  );
}
