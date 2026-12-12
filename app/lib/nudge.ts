// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform, Vibration } from 'react-native';

import { NUDGE_PATTERN, nudgeFree } from './nudge-rules';

export { NUDGE_EVERY, NUDGE_PATTERN, nudgeContent, nudgeFree, nudgeFresh } from './nudge-rules';

// A nudge (#192, an idea from Wire's ping): one tap in a chat's + panel sends the bell sticker as a
// nudge (lib/chat-parts.ts PING_STICKER), with the bell's emoji as its words. It is a message as any
// other, encrypted, kept in the chat and told as one is; the chat says under the bell who nudged
// whom. As one comes while Erevos shows, the phone vibrates twice, unless the chat is muted, the
// message came without sound, or it was sent more than two minutes ago (it waited on the server). One chat sends one at most every NUDGE_EVERY, and vibrates for one at
// most every NUDGE_EVERY, so a run of them is no alarm.

const sent = new Map<string, number>();
const felt = new Map<string, number>();

/** Whether this chat may send a nudge now; if so, it is counted as sent. */
export function mayNudge(chat: string, now = Date.now()): boolean {
  if (!nudgeFree(sent.get(chat) ?? 0, now)) return false;
  sent.set(chat, now);
  return true;
}

/** A nudge came in this chat while Erevos shows: the phone vibrates, unless `quiet` or too soon after the last. */
export function nudgeCame(chat: string, quiet: boolean, now = Date.now()): void {
  if (quiet || !nudgeFree(felt.get(chat) ?? 0, now)) return;
  felt.set(chat, now);
  if (Platform.OS === 'android' || Platform.OS === 'ios') Vibration.vibrate(NUDGE_PATTERN, false);
}
