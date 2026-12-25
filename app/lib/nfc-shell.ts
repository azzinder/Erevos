// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Touch phones on Sailfish OS (lib/nfc-touch.ts): Sailfish WebView has no NFC, so the shell around it
// does it with the phone's own NFC service (sailfish/src/nfclink.cpp), and the page asks for it on
// /__nfc: what to hold for the other phone, and what came from it. A shell that does not answer, or
// answers with an error, is asked again, and after a few times said to have failed, never waited on.
// The shell ends it by itself when the page is silent for long, as when it sleeps behind other apps:
// the page then hears that nothing is held, and starts it again.

import { shellFetch } from './shell';

export type NfcState = 'on' | 'off' | 'none';
type Answer = { state: NfcState; held: boolean; after: number; events: { got?: string; gave?: boolean }[] };
type Ask = (path: string, init?: RequestInit) => Promise<Response>;

// How many times in a row the shell may fail to answer, and how long between.
const TRIES = 3;
const AGAIN_MS = 500;
// Where there was no NFC when last asked, how long before it is asked again.
const ASK_AGAIN_MS = 10_000;

let known: NfcState = 'none';
let askedAt = 0;

/** Asks the shell whether the phone has NFC, and it is on, for `shellNfc` to say. */
export async function askShellNfc(ask: Ask = shellFetch): Promise<NfcState> {
  askedAt = Date.now();
  try {
    const answer = await ask('/__nfc');
    known = answer.status === 200 ? ((await answer.json()) as Answer).state : 'none';
  } catch {
    known = 'none';
  }
  return known;
}

/** Whether the phone has NFC, and it is on, as last heard. Asked at the start; with none then, again now and then. */
export function shellNfc(): NfcState {
  if (known === 'none' && Date.now() - askedAt > ASK_AGAIN_MS) void askShellNfc();
  return known;
}

/** Opens the phone's own NFC settings. */
export function openShellNfcSettings(ask: Ask = shellFetch): void {
  void ask('/__nfc?settings=1', { method: 'POST' }).catch(() => undefined);
}

// What starts and what ends it, one at a time and in order: an end never overtakes the next start.
let turn: Promise<unknown> = Promise.resolve();
const inTurn = <T>(what: () => Promise<T>): Promise<T> => {
  const mine = turn.then(what, what);
  turn = mine.catch(() => undefined);
  return mine;
};

/** Holds `text` for the other phone, and tells what happens, until the function it returns is called. */
export function touchThroughShell(
  text: string,
  tell: { state: (state: NfcState | 'failed') => void; got: (text: string) => void; gave: () => void },
  ask: Ask = shellFetch,
): () => void {
  let stopped = false;
  const quit = new AbortController();
  const hear = ({ state, events }: Answer) => {
    known = state;
    tell.state(state);
    for (const event of events) {
      if (stopped) return;
      if (event.gave) tell.gave();
      if (typeof event.got === 'string') tell.got(event.got);
    }
  };
  const read = async (answer: Response): Promise<Answer> => {
    if (answer.status !== 200) throw new Error(`the shell answered ${answer.status}`);
    return (await answer.json()) as Answer;
  };
  const run = async () => {
    /** From where to hear on, or null when it did not start. */
    const start = async (): Promise<number | null> => {
      try {
        const first = await inTurn(async () => (stopped ? null : read(await ask('/__nfc', { method: 'PUT', body: text }))));
        if (!first || stopped) return null;
        hear(first);
        return first.after;
      } catch {
        if (!stopped) tell.state('failed');
        return null;
      }
    };
    let after = await start();
    if (after === null) return;
    let failed = 0;
    while (!stopped) {
      try {
        const next = await read(await ask(`/__nfc?after=${after}`, { signal: quit.signal }));
        if (stopped) return;
        failed = 0;
        after = next.after;
        hear(next);
        if (!next.held && !stopped) {
          after = await start();
          if (after === null) return;
        }
      } catch {
        if (stopped) return;
        if (++failed >= TRIES) {
          stop();
          tell.state('failed');
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, AGAIN_MS));
      }
    }
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    quit.abort();
    void inTurn(() => ask('/__nfc', { method: 'DELETE' })).catch(() => undefined);
  };
  void run();
  return stop;
}
