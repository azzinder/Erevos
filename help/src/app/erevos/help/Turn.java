// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package app.erevos.help;

/**
 * One time someone helps: who, until when, and whether the owner's own finger has them wait. Its clock
 * is given (milliseconds since the phone started), so checks/RulesCheck.java runs it on a computer.
 */
final class Turn {
  /** The longest a «yes» lasts, whatever Erevos asks for. */
  static final long MOST_MS = 15 * 60_000;
  /** How long the one who helps waits after the owner's last touch. */
  static final long WAITS_MS = 3_000;

  final String who;
  final long ends;
  private long touched = Long.MIN_VALUE / 2;

  Turn(String who, long now, long lasts) {
    this.who = who;
    this.ends = now + Math.max(0, Math.min(MOST_MS, lasts));
  }

  long left(long now) {
    return Math.max(0, ends - now);
  }

  void touch(long now) {
    touched = now;
  }

  boolean waits(long now) {
    return now - touched < WAITS_MS;
  }

  /** «4:12». */
  static String clock(long ms) {
    long seconds = (ms + 999) / 1000;
    return seconds / 60 + ":" + (seconds % 60 < 10 ? "0" : "") + seconds % 60;
  }
}
