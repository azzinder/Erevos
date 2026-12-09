// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { t } from '../lib/i18n';
import { PROTECTION_TONE, protectionLabel, protectionTold, type Protection } from '../lib/protection';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { LockIcon, ShieldIcon } from './icons';
import { Button, Sheet, Text } from './ui';

// The chat's protection, the same in every chat (#136, lib/protection.ts): a small label in words and
// a colour; tapped, what it keeps from whom and what it does not, with Verify contact where a chat
// can be checked.

export function ProtectionLabel({ level, name, short = false, onVerify }: {
  level: Protection;
  /** Fewer words, beside a status; the sheet says it all. */
  short?: boolean;
  /** Who the chat is with, for the words. */
  name: string;
  /** Where the chat can be checked: opens that. */
  onVerify?: () => void;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const tone = PROTECTION_TONE[level];
  const color = tone === 'muted' ? colors.textMuted : colors[tone];
  const told = protectionTold(level, name);
  const label = protectionLabel(level, short);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={protectionLabel(level)}
        accessibilityHint={t('How this chat is protected')}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 4,
          paddingHorizontal: 7,
          paddingVertical: 2,
          borderRadius: radius.chip,
          backgroundColor: tone === 'muted' ? colors.surfaceAlt : withAlpha(color, 0.16),
          opacity: pressed ? 0.7 : 1,
        })}
      >
        {level === 'server' || level === 'none' ? <LockIcon color={color} size={11} /> : <ShieldIcon color={color} size={11} />}
        <Text variant="caption" numberOfLines={1} color={color} style={{ fontWeight: '700' }}>
          {label}
        </Text>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('How this chat is protected')}>
        <View style={{ gap: space.sm }}>
          {told.good.map((line) => (
            <Text key={line}>{`✓  ${line}`}</Text>
          ))}
          {told.bad.map((line) => (
            <Text key={line} color={level === 'none' ? colors.danger : colors.warning}>{`!  ${line}`}</Text>
          ))}
          {onVerify && level === 'unverified' ? (
            <Button
              title={t('Verify contact')}
              onPress={() => {
                setOpen(false);
                onVerify();
              }}
            />
          ) : null}
        </View>
      </Sheet>
    </>
  );
}
