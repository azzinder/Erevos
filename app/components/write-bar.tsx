// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { SendDisc } from './composer';
import { Input, Text } from './ui';

// A bar to write in at the foot of a screen of the wall: words and Send, with what may stand before
// them, and a line above that says who reads it.

export function WriteBar({ value, onChangeText, onSend, hint, line, before, busy = false, most, disabled = !value.trim() }: {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  hint: string;
  line?: ReactNode;
  before?: ReactNode;
  busy?: boolean;
  most: number;
  disabled?: boolean;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: Math.max(space.sm, insets.bottom), gap: space.xs }}>
      {typeof line === 'string' ? (
        <Text variant="caption" tone="muted" style={{ paddingHorizontal: space.xs }}>
          {line}
        </Text>
      ) : (
        line
      )}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
        {before}
        <View style={{ flex: 1 }}>
          <Input value={value} onChangeText={onChangeText} placeholder={hint} accessibilityLabel={hint} maxLength={most} multiline style={{ maxHeight: 140, borderRadius: 22 }} />
        </View>
        <SendDisc onPress={onSend} disabled={disabled || busy} busy={busy} />
      </View>
    </View>
  );
}

