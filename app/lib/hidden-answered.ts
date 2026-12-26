// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { HIDDEN_ANSWER_MS } from './hidden-ring';

// Hidden chats opened for one call alone, answered with no PIN (app/chat.tsx `callOnly`): they close
// as that call ends, or once none came in time, having shown nothing. Any call the ring can be of
// counts, a Matrix one in Element Call's window too, or its chats would close under it.

/** How long they wait for the call: as long as an answer waits for it, and a little for it to show. */
export const ANSWERED_WAIT_MS = HIDDEN_ANSWER_MS + 15_000;

export type AnsweredWays = {
  /** Calls the listener as a call of any kind starts, changes or ends. Returns how to stop. */
  onCallChange: (listener: () => void) => () => void;
  inCall: () => boolean;
};

/** Closes the hidden chats (`close`) as said, once. Returns how to stop. */
export function watchAnswered(close: () => void, ways: AnsweredWays): () => void {
  let had = false;
  let closed = false;
  const shut = () => {
    if (closed) return;
    closed = true;
    close();
  };
  const check = () => {
    if (ways.inCall()) had = true;
    else if (had) shut();
  };
  const stop = ways.onCallChange(check);
  check();
  const timer = setTimeout(() => {
    if (!had) shut();
  }, ANSWERED_WAIT_MS);
  return () => {
    stop();
    clearTimeout(timer);
  };
}
