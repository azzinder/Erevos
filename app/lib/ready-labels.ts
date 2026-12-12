// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReadyName } from '../theme/readies';
import { mark } from './i18n';

/** The ready-made looks' names (#198), for Appearance and the first start's Theme (#197). Proper names stay as they are; the rest is translated where it is shown. */
export const READY_LABELS: Record<ReadyName, string> = { offset: 'Offset', riso: 'Riso', kraft: 'Kraft', newsprint: mark('Newsprint'), blueprint: mark('Blueprint'), amber: 'Amber', frost: 'Frost', eink: 'E-ink', redroom: mark('Red room') };
