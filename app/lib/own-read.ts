// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// When the phone last read its own queue to the end, by the space's chats (lib/receiver.ts): all
// a linked device sent it before then was taken. Only so is a device that says it is there now and
// then taken as away (#124, lib/siblings.ts isAway): a phone that was off, or with no internet, did
// not hear its devices, which is no sign they were away. In memory only: after a start nothing is
// away until the first read to the end.

const readAt = new WeakMap<object, number>();

/** The phone read its own queue to the end, now. */
export function ownQueueRead(of: object, now = Date.now()): void {
  readAt.set(of, now);
}

/** When the phone last read its own queue to the end; 0 for not since the start. */
export function ownQueueReadAt(of: object): number {
  return readAt.get(of) ?? 0;
}
