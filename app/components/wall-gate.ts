// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { throughTor } from '../lib/relay';
import { ipGate } from './ip-warning';

/**
 * Before the first thing this space sends for its wall (a channel made or followed, a post): that
 * the relays which carry it see this phone's internet address is said once, as for a group
 * (components/ip-warning.tsx groupIpGate).
 */
export function wallIpGate(): Promise<boolean> {
  if (throughTor()) return Promise.resolve(true);
  return ipGate({ network: 'Erevos', act: 'send', of: 'wall' });
}
