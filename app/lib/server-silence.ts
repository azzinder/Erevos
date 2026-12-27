// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Watch } from './net-http';

// How long a request to a server of backups, or to Google Drive, is waited for (lib/backup-cloud.ts).
// Android's own requests have no limit in the app, so a server that took the connection and then
// said nothing was waited for with no end, and every backup after it, and a restore, waited behind
// it (#281). Silence is an error now, as a server that cannot be reached is.
//
// What is waited for is a sign of life: the answer beginning, or another piece of it. The phone says
// nothing of how far a file being sent is, so one that goes has, besides, the time its size takes on
// a connection of SLOWEST: about eight minutes more for a backup's part, as long as Tor gives it
// (crates/erevos-tor HTTP_WAIT).

/** How long a server may say nothing before it is taken for silent, milliseconds. */
export const SILENT_MS = 3 * 60_000;
/** The slowest connection a file sent is still waited for on, bytes a second. */
export const SLOWEST = 8 * 1024;
/** As SILENT_MS, for a request that goes only through Tor: Tor may have to start for it first. */
export const SILENT_TOR_MS = 10 * 60_000;

const USUAL = { straight: SILENT_MS, tor: SILENT_TOR_MS, slowest: SLOWEST };
let limits = USUAL;

/** For the checks: how long a silence may last, with no more for what is sent, or as usual again with null. */
export function setSilence(ms: number | null): void {
  limits = ms === null ? USUAL : { straight: ms, tor: ms, slowest: Infinity };
}

/** How long a request with `sent` bytes to send is waited for without a sign of life; `tor`: it goes only through Tor. */
export const waitFor = (sent: number, tor: boolean): number => (tor ? limits.tor : limits.straight) + Math.ceil((sent * 1000) / limits.slowest);

/** The server gave no sign of life for as long as it is waited for. */
export class SilenceError extends Error {}

/**
 * What `go` gives, unless it gives no sign of life for `ms`: then it is ended (its Watch's signal)
 * and SilenceError thrown, whether or not it heeds that.
 */
export function unlessSilent<T>(ms: number, go: (watch: Watch) => Promise<T>): Promise<T> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let over = false;
  const still = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  return new Promise<T>((resolve, reject) => {
    const alive = () => {
      if (over) return;
      still();
      timer = setTimeout(() => {
        over = true;
        timer = null;
        reject(new SilenceError('silent'));
        stop.abort();
      }, ms);
    };
    alive();
    go({ signal: stop.signal, alive, bounded: still }).then(resolve, reject).finally(() => {
      over = true;
      still();
    });
  });
}

/** Why something was left: its owner asked for a restore meanwhile (stopped). */
export class StoppedError extends Error {}

/** What `work` gives, or StoppedError as soon as `stop` says so: what is under way is not waited for. */
export function unlessStopped<T>(work: Promise<T>, stop?: AbortSignal): Promise<T> {
  if (!stop) return work;
  return new Promise<T>((resolve, reject) => {
    const left = () => reject(new StoppedError('stopped'));
    if (stop.aborted) left();
    else stop.addEventListener('abort', left, { once: true });
    work.then(resolve, reject).finally(() => stop.removeEventListener('abort', left));
  });
}
