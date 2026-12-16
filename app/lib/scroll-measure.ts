// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { debugLogOn, noteAt, notePlace, type NotePlace } from './debug-log';

// How smooth a chat's list is on a real phone, in the log for testing (lib/debug-log.ts), only while
// it is on: how long a chat took to show its messages, and for each scroll with a finger (with the
// glide after it) how many frames a second it drew, its slowest frame and how many were slow, with
// how many rows the chat has. Numbers only: never which chat. Where it is noted is asked as it
// begins (notePlace), so a hidden chat's list leaves nothing, as nothing else of hidden chats does.

/** A frame slower than this (ms) counts as slow: about two frames missed at 60 a second. */
export const SLOW_FRAME_MS = 34;
/** A scroll ends once the list has not moved for this long (ms). */
export const SCROLL_IDLE_MS = 250;
/** A scroll shorter than this (ms) is not noted: a tap, not a scroll. */
export const SCROLL_LEAST_MS = 300;

/** The clock and the frames: the app's own, or a test's. */
export type FrameClock = { now(): number; frame(run: () => void): number; cancel(id: number): void };

const appClock: FrameClock = {
  now: () => Date.now(),
  frame: (run) => requestAnimationFrame(run),
  cancel: (id) => cancelAnimationFrame(id),
};

/** One scroll as measured. */
export type ScrollMeasured = { fps: number; worst: number; slow: number; ms: number };

/**
 * Measures scrolls: `begin` as a finger starts one, `moved` at each move (the glide after it too).
 * Each frame is counted until it has not moved for SCROLL_IDLE_MS; then `told` is told, for one of
 * SCROLL_LEAST_MS or more. `stop` ends it, telling nothing.
 */
export function scrollMeasure(told: (measured: ScrollMeasured) => void, clock: FrameClock = appClock) {
  let running = false;
  let start = 0;
  let last = 0;
  let lastMove = 0;
  let frames = 0;
  let worst = 0;
  let slow = 0;
  let id = 0;
  // Counted only while it moves: the frames after it stopped, quick as nothing is drawn, say nothing.
  let moving = { frames: 0, at: 0, worst: 0, slow: 0 };
  const loop = () => {
    const at = clock.now();
    if (at - lastMove > SCROLL_IDLE_MS) {
      running = false;
      const ms = lastMove - start;
      if (ms >= SCROLL_LEAST_MS && moving.frames > 1) told({ fps: Math.round((moving.frames / (moving.at - start || 1)) * 1000), worst: Math.round(moving.worst), slow: moving.slow, ms: Math.round(ms) });
      return;
    }
    const gap = at - last;
    if (frames > 0) {
      worst = Math.max(worst, gap);
      if (gap > SLOW_FRAME_MS) slow += 1;
    }
    frames += 1;
    last = at;
    id = clock.frame(loop);
  };
  return {
    begin() {
      lastMove = clock.now();
      if (running) return;
      running = true;
      start = last = lastMove;
      frames = 0;
      worst = 0;
      slow = 0;
      moving = { frames: 0, at: start, worst: 0, slow: 0 };
      id = clock.frame(loop);
    },
    moved() {
      if (!running) return;
      lastMove = clock.now();
      moving = { frames, at: last, worst, slow };
    },
    stop() {
      if (running) clock.cancel(id);
      running = false;
    },
  };
}

/** The list's measures, noted in the log for testing while it is on: its opening, and its scrolls. */
export function listMeasures(clock: FrameClock = appClock) {
  let opened: { at: number; place: NotePlace; told: boolean } = { at: clock.now(), place: notePlace(), told: false };
  let rows = 0;
  let place: NotePlace = opened.place;
  const scrolls = scrollMeasure((m) => noteAt(place, 'list', 'scroll', { ...m, rows }), clock);
  return {
    /** Another chat in the same list: its opening is measured from now. */
    opening() {
      opened = { at: clock.now(), place: notePlace(), told: false };
    },
    /** Its messages show now, `count` rows: how long that took is noted, once for each opening. */
    shown(count: number) {
      if (opened.told) return;
      opened.told = true;
      if (debugLogOn()) noteAt(opened.place, 'list', 'open', { ms: Math.round(clock.now() - opened.at), rows: count });
    },
    /** A finger starts to scroll it, with `count` rows. Nothing is measured while the log is off. */
    begin(count: number) {
      if (!debugLogOn()) return;
      rows = count;
      place = notePlace();
      scrolls.begin();
    },
    moved: () => scrolls.moved(),
    stop: () => scrolls.stop(),
  };
}
