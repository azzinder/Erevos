// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { View } from 'react-native';

import { STATUS_TONE, statusLabel, type DeviceStatus } from '../lib/lost-device';
import { radius, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { Text } from './ui';

// What a device in Linked devices is now (#137, lib/lost-device.ts), in a word and a colour.
export function DeviceStatusChip({ status }: { status: DeviceStatus }) {
  const colors = useColors();
  const color = colors[STATUS_TONE[status]];
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.chip, backgroundColor: withAlpha(color, 0.16) }}>
      <Text variant="caption" color={color} style={{ fontWeight: '700' }}>
        {statusLabel(status)}
      </Text>
    </View>
  );
}

/** Lines of what is so (✓) and what is not (!), as the protection sheet says them. */
export function ToldLines({ good = [], bad = [] }: { good?: string[]; bad?: string[] }) {
  const colors = useColors();
  return (
    <View style={{ gap: 6 }}>
      {good.map((line) => (
        <Text key={line}>{`✓  ${line}`}</Text>
      ))}
      {bad.map((line) => (
        <Text key={line} color={colors.warning}>{`!  ${line}`}</Text>
      ))}
    </View>
  );
}
