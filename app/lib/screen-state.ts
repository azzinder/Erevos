// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';

// The same three states on the screens that matter (#144, components/screen-state.tsx): reading,
// not read (with why and Try again), or nothing there yet; else the screen itself. A screen about
// keys, passwords and backups says only that it could not be read, never the error's own words,
// which can name a file, a setting or a server.

export type ScreenStateKind = 'loading' | 'error' | 'empty' | 'ready';

/** Which state a screen is in: an error first, then reading, then nothing there. */
export function screenStateOf({ loading, error, empty = false }: { loading: boolean; error?: unknown; empty?: boolean }): ScreenStateKind {
  if (error !== undefined && error !== null) return 'error';
  if (loading) return 'loading';
  return empty ? 'empty' : 'ready';
}

/** What the error state says: the error's first line, or on a sensitive screen nothing of it. */
export function screenErrorLine(error: unknown, sensitive: boolean): string {
  if (sensitive) return '';
  const text = (error instanceof Error ? error.message : String(error ?? '')).split('\n')[0].trim();
  return text.length > 200 ? `${text.slice(0, 199)}…` : text;
}

/** The error state's heading. */
export const screenErrorTitle = (): string => t('This could not be read.');
