// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { tap } from '../lib/haptics';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { Text, Toggle } from './ui';

// Rows of a card (components/settings-list.tsx SettingsCard) to choose by: one of several, or on
// and off, each with a line that says what it means.

function Words({ title, line }: { title: string; line?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
      <Text variant="bodyStrong">{title}</Text>
      {line ? (
        <Text variant="caption" tone="muted">
          {line}
        </Text>
      ) : null}
    </View>
  );
}

const row = (pressed: string, now: boolean) => ({ flexDirection: 'row' as const, alignItems: 'center' as const, gap: space.md, minHeight: 60, paddingHorizontal: space.lg, paddingVertical: space.md, backgroundColor: now ? pressed : 'transparent' });

export function Radio({ title, line, on, onPress, end }: { title: string; line?: string; on: boolean; onPress: () => void; end?: ReactNode }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }} aria-checked={on}
      accessibilityLabel={line ? `${title}, ${line}` : title}
      style={({ pressed }) => row(colors.surfacePressed, pressed)}
    >
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 7 : 2, borderColor: on ? colors.primary : colors.textMuted, backgroundColor: on ? colors.onPrimary : 'transparent' }} />
      <Words title={title} line={line} />
      {end}
    </Pressable>
  );
}

export function SwitchRow({ title, line, on, onChange }: { title: string; line?: string; on: boolean; onChange: (on: boolean) => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={() => {
        tap();
        onChange(!on);
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }} aria-checked={on}
      accessibilityLabel={line ? `${title}, ${line}` : title}
      style={({ pressed }) => row(colors.surfacePressed, pressed)}
    >
      <Words title={title} line={line} />
      <Toggle on={on} />
    </Pressable>
  );
}

/** A line of a card that only says something, with a sign before it. */
export function FactRow({ icon, title, line, end }: { icon: ReactNode; title: string; line?: string; end?: ReactNode }) {
  return (
    <View style={row('transparent', false)}>
      <View style={{ width: 26, alignItems: 'center' }}>{icon}</View>
      <Words title={title} line={line} />
      {end}
    </View>
  );
}
