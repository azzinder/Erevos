// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, Pressable, View } from 'react-native';

import { canRingInBackground, loadRingInBackground } from '../lib/background';
import { t } from '../lib/i18n';
import { HAS_CHECKS, readChecks } from '../lib/permissions';
import { missingLine, receiveReady, type ReceiveReady } from '../lib/receive-ready';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

import { checkTitle } from './check-card';
import { ChevronIcon } from './icons';
import { Button, fontStyle, Text } from './ui';

// The line on home, above the chats, that says whether this phone is ready to receive calls and
// messages while Erevos is closed (lib/receive-ready.ts): in one quiet line when it is, a tap from
// Permissions; or, standing out, that something is missing for it, what by name, and Fix, which opens
// Permissions; or, when receiving in the background is turned off, that they come only while Erevos
// shows, a tap from that setting. Ready is said only where Erevos has a server (`served`), or is not
// the part that receives: with none yet, the line above it says what is needed first. Read again each
// time home shows, and back from Android's settings. What it reads is the phone's, the same in every
// space. Only on an Android phone.

/** Whether this phone has the line: Android, where Erevos keeps running to receive. */
export const RECEIVE_LINE = HAS_CHECKS && canRingInBackground;

/**
 * Whether this phone is ready to receive with Erevos closed, read again each time the screen shows
 * and back from Android's settings; null until read, where the phone has no such line, or while `on`
 * is false (Clear view reads it for its one card, Κ6; the line below reads it for itself).
 */
export function useReceiveReady(on = true): ReceiveReady | null {
  const [ready, setReady] = useState<ReceiveReady | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!RECEIVE_LINE || !on) return;
      let active = true;
      const read = () => {
        void Promise.all([loadRingInBackground(), readChecks()])
          .then(([rings, checks]) => {
            if (active) setReady(receiveReady(rings, checks));
          })
          .catch(() => undefined);
      };
      read();
      // Back from Android's question or settings: what it allows now.
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') read();
      });
      return () => {
        active = false;
        subscription.remove();
      };
    }, [on]),
  );
  return RECEIVE_LINE && on ? ready : null;
}

export function ReceiveReadyLine({ served }: { served: boolean }) {
  const colors = useColors();
  const ready = useReceiveReady();
  if (!RECEIVE_LINE || !ready) return null;
  // With no server yet, the line above says so: ready would say little, while what is missing, or off, still holds.
  if (ready.kind === 'ready' && !served) return null;

  if (ready.kind === 'needs') {
    return (
      <View style={{ gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: withAlpha(colors.warning, 0.12) }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 5, backgroundColor: colors.warning }} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="caption" style={fontStyle('600')}>
              {t('Something is missing to receive with Erevos closed')}
            </Text>
            <Text variant="caption" tone="muted">
              {missingLine(ready.missing.map(checkTitle))}
            </Text>
          </View>
        </View>
        <Button title={t('Fix')} compact onPress={() => router.push('/permissions')} style={{ alignSelf: 'flex-start', marginLeft: 8 + space.sm }} />
      </View>
    );
  }

  const off = ready.kind === 'off';
  const said = off ? t('You receive only while Erevos shows') : t('Ready to receive, even with Erevos closed');
  return (
    <Pressable
      onPress={() => router.push(off ? '/security?part=background' : '/permissions')}
      accessibilityRole="button"
      accessibilityLabel={said}
      hitSlop={6}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={off ? { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: colors.textFaint } : { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }} />
      <Text variant="caption" tone="muted" style={{ flex: 1, fontSize: 12 }}>
        {said}
      </Text>
      <ChevronIcon color={colors.textFaint} size={12} />
    </Pressable>
  );
}
