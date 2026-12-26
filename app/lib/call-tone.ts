// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { ringtoneOf } from '../lock/chat-notify';
import { chatNotify } from './chat-notices';

// The ringtone a call rings with (components/call-host.tsx): the one its chat has for its voice
// calls or for its video calls (lock/chat-notify.ts), found where the call belongs, the space or the
// open hidden chats. A hidden chat's counts only when chosen there, after the warning.

/** Where a call belongs, as far as its ringtone needs it: a hidden place's says its pocket. */
export type TonePlace = { pocket?(): number | null; nameless?: boolean };

// The start of a peer, and of the chat it is, as lib/chat-notices.ts knows chats.
const CHATS: [string, string][] = [
  ['contact:', 'chat:'],
  ['xmpp:', 'xmpp:'],
  ['matrix-voip:', 'matrix:'],
];

/** The chat of a call with `peer` ('' when it is not known, or not to be told), and the hidden place it is in. */
export function chatOfCall(place: TonePlace, peer: string): { chat: string; pocket?: number } {
  const kind = CHATS.find(([start]) => peer.startsWith(start));
  return inPlace(place, kind ? `${kind[1]}${peer.slice(kind[0].length)}` : '');
}

/** The same for a group's call; `chat` is the group's (`group:` or `xmpp:`, and which). */
export function inPlace(place: TonePlace, chat: string): { chat: string; pocket?: number } {
  if (place.nameless) return { chat: '' };
  if (!place.pocket) return { chat };
  const pocket = place.pocket();
  return pocket === null ? { chat: '' } : { chat, pocket };
}

/** What the call rings with: a sound's address, '' for none, or undefined for the phone's ringtone. */
export function callTone(video: boolean, chat: string, pocket?: number): string | undefined {
  return chat ? ringtoneOf(chatNotify(chat, pocket), video, pocket !== undefined) : undefined;
}
