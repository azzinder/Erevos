// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useLayoutEffect } from 'react';

import { busyFrom } from './busy';

/**
 * Counts each drawing of the screen that calls it, with what is drawn in it, as drawing, for the
 * log for testing (lib/busy.ts): from here until React put it in place. Called first in the screen.
 */
export function useDrawCounted(): void {
  const drawn = busyFrom('draw');
  useLayoutEffect(drawn);
}
