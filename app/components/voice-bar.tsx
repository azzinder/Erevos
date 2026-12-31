// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect } from 'react';
import { Pressable, View } from 'react-native';

import { currentCall } from '../lib/call';
import { onCallChange } from '../lib/calls';
import { currentGroupCall } from '../lib/group-call';
import { onGroupCallChange } from '../lib/group-calls';
import { inMatrixCall, onMatrixCallChange } from '../lib/matrix-calls';
import { stopReading } from '../lib/read-aloud';
import { t } from '../lib/i18n';
import { voiceDuration } from '../lib/voice';
import { forgetHeard } from '../lib/voice-kept';
import { pauseVoice, speedVoice, stopVoice, useVoiceNow } from '../lib/voice-now';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

import { CloseIcon } from './icons';
import { Text } from './ui';

/**
 * The voice message playing (lib/voice-now.ts), in a bar on the home screen and in any chat but its
 * own (`chat`): whose it is, how much is left, pause, the speed and ✕. A hidden chat's never shows.
 */
export function VoiceBar({ chat }: { chat?: string | null }) {
  const colors = useColors();
  const now = useVoiceNow();
  if (!now || now.hidden || now.chat === chat) return null;
  const button = (label: string, sign: React.ReactNode, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      {sign}
    </Pressable>
  );
  const part = now.ms > 0 ? Math.min(1, now.played / now.ms) : 0;
  return (
    <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: withAlpha(colors.border, 0.6), overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xs }}>
        {button(now.paused ? t('Play') : t('Pause'), <Text style={{ fontSize: 16, color: colors.accentText }}>{now.paused ? '▶' : '❚❚'}</Text>, () => pauseVoice(!now.paused))}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="label" numberOfLines={1}>
            {now.name}
          </Text>
          <Text variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
            {t('Voice message, {time}', { time: voiceDuration(Math.max(0, now.ms - now.played)) })}
          </Text>
        </View>
        {button(t('Speed {speed}×', { speed: String(now.rate) }), <Text variant="label" color={colors.accentText}>{`${now.rate}×`}</Text>, speedVoice)}
        {button(t('Stop'), <CloseIcon color={colors.textMuted} size={18} />, stopVoice)}
      </View>
      <View style={{ height: 2, width: `${part * 100}%`, backgroundColor: colors.primary }} accessible={false} />
    </View>
  );
}

/** With the space's screens, gone as it locks: what plays or is read aloud stops then, and as a call rings or starts, and a recording kept is let go. */
export function VoiceHost() {
  useEffect(() => {
    // A recording kept as the space before it locked, should any be left.
    forgetHeard();
    const quiet = () => {
      if (!currentCall() && !currentGroupCall() && !inMatrixCall()) return;
      stopVoice();
      stopReading();
    };
    const off = [onCallChange(quiet), onGroupCallChange(quiet), onMatrixCallChange(quiet)];
    return () => {
      for (const one of off) one();
      stopVoice();
      stopReading();
      forgetHeard();
    };
  }, []);
  return null;
}
