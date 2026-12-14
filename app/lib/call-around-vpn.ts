// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { choose } from './alert';
import { t } from './i18n';
import { callsAroundVpn } from './modes';

// A call that cannot go through the app's VPN (Element Call's window, the other networks' calls)
// while it is on: asked each time, before it is made or answered, as it shows this phone's real
// internet address (his 12-14: «Σε κάθε κλήση»). Only the call goes around the VPN: messages and
// all else stay in it. In INVISIBLE there is no such call (lib/modes.ts callsNone).

/** What the question says. */
export function aroundVpnNote(): string {
  return t('This call does not go through the VPN. The other person and the call server will see your real internet address. Messages and everything else stay in the VPN.');
}

/**
 * Asks, with the app's VPN on, whether to make (or, with `answer`, take) a call around it: true if
 * chosen, or at once when the VPN is off (nothing to ask). Cancel, or the question closed: false.
 */
export function askAroundVpn(answer = false): Promise<boolean> {
  if (!callsAroundVpn()) return Promise.resolve(true);
  return choose(t('Call without the VPN?'), aroundVpnNote(), t('Cancel'), answer ? t('Answer without the VPN') : t('Call without the VPN'));
}
