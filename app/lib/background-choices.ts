// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The choices of receiving in the background that the Android watcher keeps to too (lib/shell-watch.ts):
// the messages notice and the quiet hours. Kept here, apart from lib/background.ts, which needs the
// phone's own pieces; lib/background.ts gives them on as before.

import { secureGet, secureSet } from './secure';
import { readQuietHours, type QuietHours } from './quiet-hours';

const NOTICES_KEY = 'erevos.message-notices';
const QUIET_KEY = 'erevos.quiet-hours';

const changes = new Set<() => void>();

/** Calls `listener` each time the messages notice or the quiet hours change. Returns how to stop. */
export function onBackgroundChoices(listener: () => void): () => void {
  changes.add(listener);
  return () => {
    changes.delete(listener);
  };
}

function changed(): void {
  changes.forEach((change) => change());
}

/** Whether a notice says that messages came, while Erevos shows too: on unless turned off. */
export async function loadMessageNotices(): Promise<boolean> {
  const kept = await secureGet(NOTICES_KEY).catch(() => null);
  return kept !== 'off';
}

export async function keepMessageNotices(on: boolean): Promise<void> {
  await secureSet(NOTICES_KEY, on ? 'on' : 'off');
  changed();
}

// The quiet hours (lib/quiet-hours.ts), as last read or set here: what tells of a message cannot wait for them.
let quietHours: QuietHours | null = null;

/** The quiet hours as last read or set. */
export function quietHoursKnown(): QuietHours | null {
  return quietHours;
}

export async function loadQuietHours(): Promise<QuietHours | null> {
  quietHours = readQuietHours(await secureGet(QUIET_KEY).catch(() => null));
  return quietHours;
}

export async function saveQuietHours(hours: QuietHours | null): Promise<void> {
  quietHours = hours;
  await secureSet(QUIET_KEY, hours ? `${hours.from}-${hours.to}` : 'off');
  changed();
}
