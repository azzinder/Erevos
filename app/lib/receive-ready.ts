// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';
import { lacking, type Check, type CheckId } from './permission-checks';

// Whether this phone is ready to receive calls and messages while Erevos is closed, for the line on
// home (components/receive-ready.tsx): ready, when receiving in the background is on and Android,
// and the phone maker, allow all that calls and messages need there (NEEDED, lib/permission-checks.ts);
// what is missing, when something of that is not allowed or not looked at; or off, when the owner
// chose to receive only while Erevos shows (Settings → Notifications → In the background), when
// nothing of the rest matters. Only on an Android phone, where Erevos keeps running to receive
// (lib/background.ts). Kept apart from React Native, so it is checked in Node.

export type ReceiveReady = { kind: 'ready' } | { kind: 'off' } | { kind: 'needs'; missing: CheckId[] };

/** How ready this phone is, from whether it receives in the background (`rings`) and the permissions check's `checks`. */
export function receiveReady(rings: boolean, checks: readonly Check[]): ReceiveReady {
  if (!rings) return { kind: 'off' };
  const missing = checks.filter(lacking).map((check) => check.id);
  return missing.length > 0 ? { kind: 'needs', missing } : { kind: 'ready' };
}

/** What is missing, by the names of the checks: "a", "a and b", and from three on "a and 2 more". */
export function missingLine(names: readonly string[]): string {
  const list =
    names.length > 2
      ? t('{names} and {n} more', { names: names[0], n: String(names.length - 1) })
      : names.length === 2
        ? t('{some} and {last}', { some: names[0], last: names[1] })
        : (names[0] ?? '');
  return t('What is missing: {names}.', { names: list });
}
