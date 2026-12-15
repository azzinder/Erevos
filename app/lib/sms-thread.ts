// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The rows of an SMS conversation for its one message list (components/message-list.tsx), the
// oldest first, as in a contact's chat (lib/thread-rows.ts): first how it is protected (and who the
// number may be), then that earlier ones are in the Trash, the SMS and MMS themselves, an MMS still
// at the phone company, those that go later, and those that go in a few seconds unless taken back.
// Each has a key that stays its own as more come: an SMS by its id (sms:…, mms:…), which is what
// goes to it (a pin, one found, a starred one) uses.

export type SmsThreadRow<M, W, L, G> =
  | { kind: 'head'; key: string }
  | { kind: 'trash'; key: string }
  | { kind: 'sms'; key: string; index: number; message: M }
  | { kind: 'carrier'; key: string; carrier: W }
  | { kind: 'later'; key: string; later: L }
  | { kind: 'going'; key: string; going: G };

export function smsThreadRows<M, W extends { location: string }, L extends { id: string | number }, G extends { item: { id: string | number } }>({
  messages,
  idOf,
  trash,
  carrier,
  later,
  going,
}: {
  messages: readonly M[];
  idOf: (message: M) => string;
  /** Whether a line says that the messages before are in the Trash. */
  trash: boolean;
  carrier: readonly W[];
  later: readonly L[];
  going: readonly G[];
}): SmsThreadRow<M, W, L, G>[] {
  const rows: SmsThreadRow<M, W, L, G>[] = [{ kind: 'head', key: 'head' }];
  if (trash) rows.push({ kind: 'trash', key: 'trash' });
  messages.forEach((message, index) => rows.push({ kind: 'sms', key: idOf(message), index, message }));
  for (const w of carrier) rows.push({ kind: 'carrier', key: `carrier:${w.location}`, carrier: w });
  for (const l of later) rows.push({ kind: 'later', key: `later:${l.id}`, later: l });
  for (const g of going) rows.push({ kind: 'going', key: `going:${g.item.id}`, going: g });
  return rows;
}
