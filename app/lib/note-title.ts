// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';
import { foundLineOf } from './note-text';

// What a note of Chat with myself is called in one line, where only that shows: the Agenda
// (components/agenda.tsx) and the Timeline (components/timeline.tsx).

/** Its first words, or what it is when it has none; a locked one never says more. */
export function noteTitle(note: { text: string; pin?: unknown; voice?: unknown; d?: string; file?: { name?: string; kind?: string } }): string {
  if (note.pin) return t('Locked note');
  const words = note.text.split('\n').map(foundLineOf).find(Boolean);
  return words || (note.voice ? t('Voice message') : note.d ? t('Drawing') : note.file?.kind === 'photo' ? t('Photo') : (note.file?.name || t('No title')));
}
