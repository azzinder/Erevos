// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useContext } from 'react';
import { Modal, type ModalProps } from 'react-native';

// The space's screens stay behind the password screen while it is locked (app/_layout.tsx, #220).
// A Modal is a window of its own, over everything, the password screen too: one a screen of the
// space has open does not show while they are behind it, and shows again once the password opens
// them. Outside the space's screens (the password screen, the call screen) nothing is behind.

/** Whether the screens here are behind the password screen. */
export const BehindLock = createContext(false);

/** A Modal of the space's screens: not shown while they are behind the password screen. */
export function ScreenModal({ visible, ...rest }: ModalProps) {
  const behind = useContext(BehindLock);
  return <Modal visible={!!visible && !behind} {...rest} />;
}
