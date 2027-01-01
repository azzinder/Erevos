// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { device } from '../modules/erevos-device';

// Where a voice is put on the phone, when none there speaks a message's language (lib/read-aloud.ts).

/** Whether this phone can open the screen where a voice is put in. */
export const canOpenVoices = (): boolean => typeof device?.readVoices === 'function';

/** Opens it: of the app that reads, or Android's own. False when none opened. */
export function openVoices(): boolean {
  try {
    return device?.readVoices?.() ?? false;
  } catch {
    return false;
  }
}
