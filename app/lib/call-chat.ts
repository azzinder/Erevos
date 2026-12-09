// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The chat over a video call with a contact (#145 Ξ, components/call-chat.tsx): its latest words,
// and a line to send, from the chat screen that holds them (app/chat.tsx gives them while it is
// there). Only 1:1 calls, his choice; a group call has none.

/** A line of the chat as the call shows it. */
export type CallChatLine = { id: number; mine: boolean; text: string; at: number };

export type CallChat = {
  /** The latest lines of the chat with `peer` (`contact:` and the key), oldest first. */
  lines(peer: string): CallChatLine[];
  /** Sends `text` to `peer`, as the chat's Send does. */
  send(peer: string, text: string): Promise<void>;
};

/** The most lines shown over a call. */
export const CALL_CHAT_LINES = 30;

let chat: CallChat | null = null;
const listeners = new Set<() => void>();

/** Gives the call its chat, while the chat screen is there. Returns how to take it back. */
export function setCallChat(given: CallChat): () => void {
  chat = given;
  listeners.forEach((listener) => listener());
  return () => {
    if (chat !== given) return;
    chat = null;
    listeners.forEach((listener) => listener());
  };
}

export const callChatNow = (): CallChat | null => chat;

/** Something in the chat changed: a message came or went. */
export function callChatChanged(): void {
  listeners.forEach((listener) => listener());
}

export function onCallChat(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Of a chat's messages, the latest lines with words for `peer`, oldest first. */
export function lastLines(messages: readonly { id: number; peer: string; mine: boolean; text: string; at: number }[], peer: string, most = CALL_CHAT_LINES): CallChatLine[] {
  const mine = messages.filter((m) => m.peer === peer && m.text.trim().length > 0);
  return mine.slice(-most).map(({ id, mine: ours, text, at }) => ({ id, mine: ours, text, at }));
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
