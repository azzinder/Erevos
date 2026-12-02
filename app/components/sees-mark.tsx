// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReactNode } from 'react';
import { View } from 'react-native';

import { withAlpha } from '../theme/colors';
import { EyeIcon } from './icons';

// Who sees this phone's internet address, in a mark, under each of the three modes
// (components/mode-picker.tsx, and the first start's third screen, components/start-steps.tsx):
// one who sees it is a filled mark with an open eye; one who does not is an empty, faint one with a
// crossed eye and a line drawn through its name. The two are told apart by shape, never by a
// palette's colours, which in some looks are nearly the same, nor by the letters' own
// strike-through, which some of the looks' letters do not draw on Android (#101).

/** The colour of a mark's name: `strong` for one who sees the address, `faint` for one who does not. */
export const seesColor = (sees: boolean, strong: string, faint: string) => (sees ? strong : faint);

/** One mark: `children` is the name, written by its screen in seesColor. */
export function SeesMark({ sees, strong, faint, children }: { sees: boolean; strong: string; faint: string; children: ReactNode }) {
  const color = seesColor(sees, strong, faint);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: sees ? 'transparent' : withAlpha(faint, 0.45),
        backgroundColor: sees ? withAlpha(strong, 0.14) : 'transparent',
      }}
    >
      <EyeIcon color={color} size={13} crossed={!sees} />
      <View style={{ justifyContent: 'center' }}>
        {children}
        {sees ? null : <View style={{ position: 'absolute', left: -1, right: -1, height: 1.2, borderRadius: 1, backgroundColor: faint }} />}
      </View>
    </View>
  );
}
