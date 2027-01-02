// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { plural, t } from './i18n';
import type { Topic } from './public-channels';

/** What a public channel is about, as it is chosen and found by. */
export const topicName = (topic: Topic | ''): string => (topic === 'local' ? t('Local') : topic === 'news' ? t('News') : topic === 'clubs' ? t('Clubs') : t('Something else'));

/** How many read a public channel, in words. */
export const readersLine = (n: number): string => (n === 0 ? t('No readers yet') : plural(n, 'About {n} reader a day', 'About {n} readers a day'));
