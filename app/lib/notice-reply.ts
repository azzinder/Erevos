// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { AppState } from 'react-native';

import { callAudio } from '../modules/erevos-call';
import { CONTACT_PREFIX } from './calls';
import { chatNotify } from './chat-notices';
import { wordsToSend } from './link-clean';
import { sendQuietly } from './send-quietly';
import { spaceChatsNow } from './space-chats';
import { spaceGroupsNow } from './space-groups';

// Reply from the notice, for the chats the owner chose (lock/chat-notify.ts `sign`). Erevos's notice
// says how many messages came, never from whom, so nobody could answer from it knowing whom they
// answer. A chat with a sign of its own has a second notice, silent, beside that one: the sign its
// owner typed, which says who it is to them alone, how many came, and Reply. Never the name nor the
// words; never for hidden chats, nor for a chat locked with its PIN, whose PIN would be gone around;
// and Android asks for the phone's own lock before it takes the answer.
//
// The answer goes as one written in the chat: kept first, waiting, then sent, so with no connection
// it goes later by itself. When it could not be kept (the space closed meanwhile, the chat has to
// ask something first), the notice says that it was not sent. The phone is told a number made for
// this run in place of the chat, so nothing Android keeps of the notice ties to a contact.

type Came = { id: string; chat: string; n: number };

let signed: Came[] = [];
let listening = false;

const fresh = () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Whether this build shows such notices. */
export const canSign = (): boolean => typeof callAudio?.tellSigned === 'function';

// Whether the chat may be answered now: open in this space, not locked with a PIN of its own.
function answers(chat: string): boolean {
  if (chat.startsWith('chat:')) return !!spaceChatsNow()?.e2e.contacts().some((c) => `chat:${c.identity}` === chat && !c.locked && !c.request);
  return !!spaceGroupsNow()?.list().some((g) => `group:${g.id}` === chat && !g.locked);
}

/** `times` messages came in `chat` of the open space: its own notice, if it has a sign, says so. */
export function signedCame(chat: string, times: number): void {
  if (!canSign()) return;
  const sign = chatNotify(chat)?.sign;
  if (!sign || !answers(chat)) return;
  let one = signed.find((c) => c.chat === chat);
  if (!one) signed.push((one = { id: fresh(), chat, n: 0 }));
  one.n += times;
  try {
    callAudio!.tellSigned!(one.id, sign, one.n);
  } catch {
    // Android refused it: the usual notice says that messages came.
  }
}

/** The chats' own notices go: read, deleted, or the space closed; `chats` missing, all of them. */
export function signedGone(chats?: readonly string[]): void {
  const gone = signed.filter((c) => !chats || chats.includes(c.chat));
  if (!gone.length) return;
  signed = signed.filter((c) => !gone.includes(c));
  for (const { id } of gone) {
    try {
      callAudio?.signedDone?.(id, true);
    } catch {
      // As above.
    }
  }
}

async function answer(chat: string, text: string): Promise<void> {
  const words = wordsToSend(text.trim());
  if (!words) return;
  if (!chatNotify(chat)?.sign || !answers(chat)) throw new Error('Not a chat that answers from its notice.');
  await sendQuietly(chat.startsWith('chat:') ? `${CONTACT_PREFIX}${chat.slice('chat:'.length)}` : chat, words);
}

/** From the start of Erevos: an answer that comes before any notice of this run is said not sent, and the ones left go as it opens. */
export function startReplies(): void {
  if (listening) return;
  listening = true;
  callAudio?.addListener?.('onSigned', ({ id, text }) => {
    const one = signed.find((c) => c.id === id);
    // Not known: from before Erevos started again, or gone meanwhile. Said, not sent somewhere else.
    if (!one) return void callAudio?.signedDone?.(id, false);
    signed = signed.filter((c) => c !== one);
    answer(one.chat, text).then(
      () => callAudio?.signedDone?.(id, true),
      () => callAudio?.signedDone?.(id, false),
    );
  });
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    signedGone();
    try {
      callAudio?.clearSigned?.();
    } catch {
      // As above.
    }
  });
}
