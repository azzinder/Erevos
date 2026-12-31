// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState, type ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { aroundBlur, canBlur, setBlur } from '../lib/around-blur';
import { t } from '../lib/i18n';
import { usePhoneFlag } from '../lib/phone-flag';

function BlurIcon({ color }: { color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
      <Circle cx={12} cy={9.5} r={3.2} />
      <Path d="M6.5 20c.4-3.6 2.6-5.4 5.500-5.400s5.100 1.800 5.500 5.400" />
      <Path d="M3 5h.01M3 9.500h.01M3 14h.01M21 5h.01M21 9.500h.01M21 14h.01M7 3h.01M17 3h.01" strokeWidth={2.4} />
    </Svg>
  );
}

/** The call's button for blurring what is around the owner; `round` draws it as the screen's others. None where it cannot be done. */
export function BlurButton({ round }: { round: (props: { title: string; on: boolean; icon: (color: string) => ReactNode; onPress: () => void }) => ReactNode }) {
  const on = usePhoneFlag(aroundBlur);
  const [failed, setFailed] = useState(false);
  if (!canBlur()) return null;
  return round({
    title: failed ? t('Not blurred') : on ? t('Blurred') : t('Blur around me'),
    on,
    icon: (color) => <BlurIcon color={color} />,
    onPress: () => void setBlur(!on).then(() => setFailed(false), () => setFailed(true)),
  });
}
