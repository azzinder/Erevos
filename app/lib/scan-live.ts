// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Erevos's own QR scanner (#233): a QR code read live from what the back camera sees
// (modules/erevos-collection ScanView.kt, components/qr-scan.tsx), as soon as it is seen, with no
// photo taken and none written anywhere, and no other app's camera. lib/read-qr.ts asks here first
// and takes a photo with the phone's camera only where this is not (the web, a computer, a build
// before it). The scanner shows over whatever screen asked (ScanHost, mounted by app/_layout.tsx);
// what it read comes back to the one that asked, and to nothing else.

/** A code read: its words, its bytes as written, and which one of how many it is (count 0: one alone). */
export type Scanned = { text: string; bytes: Uint8Array; count: number; index: number; id: string };

/** What the scanner answers: the code, null when the owner went back, or 'photo' when they chose a photo instead (the camera would not open). */
export type ScanAnswer = Scanned | null | 'photo';

/** How far gathering a code in parts is (a paper message in 2-4 codes, lib/paper.ts): `have` of `of` read. */
export type ScanSoFar = { have: number; of: number };

/** Takes each code read while gathering parts: the whole once all are in, or how far it is. */
export type ScanGather = (code: Scanned) => Scanned | ScanSoFar;

/** What the scanner is asked: it calls `done` once, with its answer; with `gather`, each code goes there first and the scanner stays until it says the whole. */
export type ScanAsk = { done: (answer: ScanAnswer) => void; gather?: ScanGather };

let host: ((ask: ScanAsk | null) => void) | null = null;
let asking: ScanAsk | null = null;

/** The scanner's host (components/qr-scan.tsx ScanHost) mounts and unmounts with this. */
export function setScanHost(next: ((ask: ScanAsk | null) => void) | null): void {
  if (!next && asking) {
    // The host went (the space closed): whoever waited is told nothing was read.
    const was = asking;
    asking = null;
    was.done(null);
  }
  host = next;
  next?.(asking);
}

/** Whether a code can be read live here now: the scanner is in this build, and its host is mounted. */
export function canScanLive(inBuild: boolean): boolean {
  return inBuild && host !== null;
}

/**
 * Shows the scanner and resolves with the first code it reads, null when the owner went back, or
 * 'photo' when they chose a photo instead. With `gather`, with what it says is whole, read from
 * as many codes as it takes. One at a time: a second ask while one is open ends the first with null.
 */
export function scanLive(gather?: ScanGather): Promise<ScanAnswer> {
  return new Promise((resolve) => {
    if (asking) {
      const was = asking;
      asking = null;
      was.done(null);
    }
    let over = false;
    const ask: ScanAsk = {
      ...(gather ? { gather } : {}),
      done: (code) => {
        if (over) return;
        over = true;
        if (asking === ask) {
          asking = null;
          host?.(null);
        }
        resolve(code);
      },
    };
    asking = ask;
    if (!host) {
      ask.done(null);
      return;
    }
    host(ask);
  });
}
