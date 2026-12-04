// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Why Android last closed Erevos when it was not asked to (#108), in words, for the background
// settings (app/security.tsx), from what Android 11 and later keep (lib/background.ts lastExit).

import type { LastExit } from '../modules/erevos-call';
import { locale, mark, t } from './i18n';

// ApplicationExitInfo's reasons, in words (#108).
const EXIT_WHY: Record<number, string> = {
  2: mark('Android ended it with a signal.'),
  3: mark('The phone was short of memory.'),
  4: mark('Erevos crashed.'),
  5: mark('Erevos crashed.'),
  6: mark('Erevos stopped answering.'),
  7: mark('Erevos could not start.'),
  9: mark('Android found it used too much battery or processor.'),
  12: mark('Something it needs stopped.'),
  14: mark('Android froze it.'),
};

/** What `lastExit` says, in words: when, and why; '' for none or one older than `within` ms. */
export function lastExitText(exit: LastExit | null, now = Date.now(), within = 30 * 86_400_000): string {
  if (!exit || now - exit.at > within) return '';
  const when = new Date(exit.at).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });
  const why = EXIT_WHY[exit.reason] ? t(EXIT_WHY[exit.reason]) : t('Android gave no reason.');
  const said = exit.description ? ` ${t('Android said: {text}', { text: exit.description })}` : '';
  return `${t('Last closed by Android: {when}.', { when })} ${why}${said}`;
}
