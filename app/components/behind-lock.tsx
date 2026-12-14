// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useContext, useEffect, useRef } from 'react';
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

/**
 * Runs `run` as the password screen comes in front of the space's screens: for what a screen must
 * let go then, as it stays drawn behind with all it held (what was typed into the home screen's
 * search, #225). A child of its own, drawn only while there is something to let go: the screen
 * that has it does not read BehindLock itself, so it is not drawn again as the password screen
 * comes or goes (#220).
 */
export function AtLock({ run }: { run: () => void }) {
  const behind = useContext(BehindLock);
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    if (behind) latest.current();
  }, [behind]);
  return null;
}
