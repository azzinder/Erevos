// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { importedTag } from './chat-media';
import { smsLineId, type ChatLine } from './sms-chat';

// The rows of a contact's chat for its one message list (components/message-list.tsx), the oldest
// first: what was imported from another app, with a line above it and «Continued in Erevos» after
// it, then the chat's own messages and the SMS with their number. Each has a key that stays its own
// as more come, and that the jumps to a message use.

export type ThreadRow<M, I> =
  | { kind: 'importedHead'; key: string }
  | { kind: 'imported'; key: string; index: number; message: I }
  | { kind: 'continued'; key: string }
  | { kind: 'line'; key: string; index: number; line: ChatLine<M> };

/** The key of one of the chat's messages, by its id. */
export const messageKey = (id: number): string => `m:${id}`;

/** The key of a line of the chat. An SMS's is its id (sms:…, mms:…), as goTo has it. */
export function lineKey<M extends { id: number }>(line: ChatLine<M>): string {
  return line.kind === 'sms' ? smsLineId(line.sms) : messageKey(line.message.id);
}

export function threadRows<M extends { id: number }, I>(imported: readonly I[], lines: readonly ChatLine<M>[]): ThreadRow<M, I>[] {
  const rows: ThreadRow<M, I>[] = [];
  if (imported.length > 0) {
    rows.push({ kind: 'importedHead', key: 'imported-head' });
    imported.forEach((message, index) => rows.push({ kind: 'imported', key: importedTag(index), index, message }));
    rows.push({ kind: 'continued', key: 'continued' });
  }
  lines.forEach((line, index) => rows.push({ kind: 'line', key: lineKey(line), index, line }));
  return rows;
}

/** The key of the row a tag names: one imported or an SMS by its own tag, a message by its id. */
export function rowKeyOf(tag: string, id: number | undefined): string | null {
  if (tag.startsWith('imported:') || /^(sms|mms):\d+$/.test(tag)) return tag;
  return id === undefined ? null : messageKey(id);
}
