// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The chat over a video call with a contact (#145 Ξ, components/call-chat.tsx): its latest words,
// and a line to send, from the chat screen that holds them (app/chat.tsx gives them while it is
// there). Only 1:1 calls, his choice; a group call has none.

/** A line of the chat as the call shows it. */
export type CallChatLine = { id: number; mine: boolean; text: string; at: number };

export type CallChat = {
  /** Whether `peer` is one of this chat screen's contacts (its space, or its hidden place). */
  has(peer: string): boolean;
  /** Whether the chat with `peer` has a PIN and is not open with it now: then nothing of it shows over the call (FABLE! ξ1). */
  closed(peer: string): boolean;
  /** The latest lines of the chat with `peer` (`contact:` and the key), oldest first. */
  lines(peer: string): CallChatLine[];
  /** Sends `text` to `peer`, as the chat's Send does. */
  send(peer: string, text: string): Promise<void>;
};

/** The most lines shown over a call. */
export const CALL_CHAT_LINES = 30;

// Each chat screen there gives one, by place (FABLE! ξ3): the main space's and a hidden place's
// can both be mounted; a call is answered by the one whose contact it is, the latest first.
const chats: CallChat[] = [];
const listeners = new Set<() => void>();

/** Gives the call its chat, while the chat screen is there. Returns how to take it back. */
export function setCallChat(given: CallChat): () => void {
  chats.push(given);
  listeners.forEach((listener) => listener());
  return () => {
    const at = chats.indexOf(given);
    if (at < 0) return;
    chats.splice(at, 1);
    listeners.forEach((listener) => listener());
  };
}

/** The chat screen that holds the chat with `peer`, if one is there. */
export function callChatNow(peer: string): CallChat | null {
  for (let i = chats.length - 1; i >= 0; i -= 1) if (chats[i].has(peer)) return chats[i];
  return null;
}

/** Something in the chat changed: a message came or went. */
export function callChatChanged(): void {
  listeners.forEach((listener) => listener());
}

export function onCallChat(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** A message as lastLines reads it: what else it is, so that only plain words show. */
type LineOf = {
  id: number;
  peer: string;
  mine: boolean;
  text: string;
  at: number;
  until?: number;
  lasts?: number;
  voice?: unknown;
  file?: unknown;
  place?: unknown;
  poll?: unknown;
  card?: unknown;
  pay?: unknown;
  sticker?: unknown;
  seenOnce?: number;
};

/** Whether a message is plain words, to show over a call: no file, voice, place, poll, card or payment, nothing that disappears or is seen once (FABLE! ξ2). */
export const plainLine = (m: LineOf): boolean =>
  m.text.trim().length > 0 && !m.until && !m.lasts && !m.voice && !m.file && !m.place && !m.poll && !m.card && !m.pay && !m.sticker && !m.seenOnce;

/** Of a chat's messages, the latest plain lines for `peer`, oldest first. */
export function lastLines(messages: readonly LineOf[], peer: string, most = CALL_CHAT_LINES): CallChatLine[] {
  const theirs = messages.filter((m) => m.peer === peer && plainLine(m));
  return theirs.slice(-most).map(({ id, mine: ours, text, at }) => ({ id, mine: ours, text, at }));
}

/** Where the chat lies over the call, and how big. */
export type Panel = { x: number; y: number; w: number; h: number };

export const PANEL_LEAST = { w: 200, h: 160 };

/** The panel kept on the screen (`width` by `height`, `top` and `bottom` kept clear), at least PANEL_LEAST. */
export function keptPanel(panel: Panel, width: number, height: number, top: number, bottom: number): Panel {
  const w = Math.max(PANEL_LEAST.w, Math.min(panel.w, width - 16));
  const h = Math.max(PANEL_LEAST.h, Math.min(panel.h, height - top - bottom - 16));
  const x = Math.max(8, Math.min(panel.x, width - w - 8));
  const y = Math.max(top + 8, Math.min(panel.y, height - bottom - h - 8));
  return { x, y, w, h };
}
