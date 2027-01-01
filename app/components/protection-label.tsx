// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { t } from '../lib/i18n';
import { devicesTold, pqTold, PROTECTION_TONE, protectionLabel, protectionTold, type Protection } from '../lib/protection';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { LockIcon, ShieldIcon } from './icons';
import { Button, Sheet, Text } from './ui';

// The chat's protection, the same in every chat (#136, lib/protection.ts): a small label in words and
// a colour; tapped, what it keeps from whom and what it does not, with Verify contact where a chat
// can be checked.

// The most letters of it that fit beside the call buttons on a phone.
const MOST_LETTERS = 24;

export function ProtectionLabel({ level, name, short = false, onVerify, devicesAt = 0, pq, onCall = false }: {
  level: Protection;
  /** Fewer words, beside a status; the sheet says it all. */
  short?: boolean;
  /** Who the chat is with, for the words. */
  name: string;
  /** Where the chat can be checked: opens that. */
  onVerify?: () => void;
  /** When their devices changed and this phone has not taken it in (#187), ms; 0 for none. The
   *  label then says so, in the warning colour, whatever it said before. */
  devicesAt?: number;
  /** Whether the chat's messages are post-quantum now (lib/e2e.ts pqWith): true adds «PQ» to the label,
   *  and tapped, either says so, with why not; null or none while it is not known, or a chat of
   *  another network, says nothing of it. */
  pq?: boolean | null;
  /** Checked by the pictures of a call (lib/call-check.ts), not in person. */
  onCall?: boolean;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const changed = devicesAt > 0;
  const tone = changed ? 'warning' : PROTECTION_TONE[level];
  const color = tone === 'muted' ? colors.textMuted : colors[tone];
  const told = protectionTold(level, name, onCall);
  if (changed) told.bad.unshift(devicesTold(name, devicesAt));
  const quantum = pqTold(pq);
  told.good.push(...quantum.good);
  told.bad.push(...quantum.bad);
  // Post-quantum now: said in two letters beside it, and read out in words.
  const pqMark = pq === true && !changed && level !== 'server' && level !== 'none';
  // A longer language says the part that matters, whether it was verified, rather than be cut before it.
  const fewer = short || protectionLabel(level).length > MOST_LETTERS;
  const label = changed ? (fewer ? t('New device') : t('Encrypted · New device')) : protectionLabel(level, fewer);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={changed ? t('Encrypted · New device') : pqMark ? t('{label}, post-quantum', { label: protectionLabel(level) }) : protectionLabel(level)}
        accessibilityHint={t('How this chat is protected')}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          // In a longer language it is cut short, never drawn under the call buttons beside it.
          flexShrink: 1,
          maxWidth: '100%',
          gap: 4,
          paddingHorizontal: 7,
          paddingVertical: 2,
          borderRadius: radius.chip,
          backgroundColor: tone === 'muted' ? colors.surfaceAlt : withAlpha(color, 0.16),
          opacity: pressed ? 0.7 : 1,
        })}
      >
        {level === 'server' || level === 'none' ? <LockIcon color={color} size={11} /> : <ShieldIcon color={color} size={11} />}
        <Text variant="caption" numberOfLines={1} color={color} style={{ fontWeight: '700', flexShrink: 1 }}>
          {label}
        </Text>
        {pqMark ? (
          <Text variant="caption" color={color} style={{ fontWeight: '800', letterSpacing: 0.4 }} accessible={false}>
            PQ
          </Text>
        ) : null}
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('How this chat is protected')}>
        <View style={{ gap: space.sm }}>
          {told.good.map((line) => (
            <Text key={line}>{`✓  ${line}`}</Text>
          ))}
          {told.bad.map((line) => (
            <Text key={line} color={level === 'none' ? colors.danger : colors.warning}>{`!  ${line}`}</Text>
          ))}
          {onVerify && (level === 'unverified' || changed) ? (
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
