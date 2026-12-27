// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// When a backup was last made is kept by the phone's clock. Made while the clock was ahead (a wrong
// date, a time set by hand), it says a time still to come once the clock is right again, and what
// asks "how long since?" was answered with less than nothing: no automatic backup was made until
// that time came, with no word of it (#281). A time still to come says nothing of when: it is taken
// for one not known.

/** How far ahead a time may be and still be taken as it is: a clock set right by a little. */
const SLIP = 5 * 60_000;

/** Whether `at` is still to come, so it was kept by a clock that was ahead. */
export const toCome = (at: number, now: number): boolean => at > now + SLIP;

/** Whether `ms` passed since `at`; also when `at` is still to come, which says nothing of when. */
export const passedSince = (at: number, ms: number, now: number): boolean => toCome(at, now) || now - at >= ms;
