// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Timeline of Chat with myself (components/timeline.tsx): a year of notes in the order they were
// written, month by month, all of them or a folder's. By when each was written (`at`), never by when
// it was changed or reminds. Events are the Agenda's, and not here. Self-contained on purpose, so it
// can run under plain Node for checks.

export type TimelineNote = { id: string; at: number; folder?: string; ev?: unknown; hl?: true };

export type TimelineRow<T extends TimelineNote> =
  | { kind: 'month'; key: string; month: number; count: number }
  /** Months one after the other with nothing in them, as one line. */
  | { kind: 'empty'; key: string; month: number; last: number }
  /** `day`: the first of its day, which the line then says. */
  | { kind: 'note'; key: string; month: number; note: T; day: boolean };

/** `counts`: how many each of the year's twelve months has. */
export type TimelineYear<T extends TimelineNote> = { rows: TimelineRow<T>[]; counts: number[]; total: number };

/** The years that have notes, in any folder, and the one of `now`, the earliest first. */
export function yearsOf(notes: readonly TimelineNote[], now = Date.now()): number[] {
  const years = new Set([new Date(now).getFullYear()]);
  for (const note of notes) if (!note.ev) years.add(new Date(note.at).getFullYear());
  return [...years].sort((a, b) => a - b);
}

/** A year's notes, of `folder` or, with null, of all. The months of this year still to come are not in it, unless a note is. */
export function timelineOf<T extends TimelineNote>(notes: readonly T[], year: number, folder: string | null, now = Date.now()): TimelineYear<T> {
  const months: T[][] = Array.from({ length: 12 }, () => []);
  for (const note of notes) {
    if (note.ev || (folder !== null && note.folder !== folder)) continue;
    const d = new Date(note.at);
    if (d.getFullYear() === year) months[d.getMonth()].push(note);
  }
  const counts = months.map((list) => list.length);
  const total = counts.reduce((a, b) => a + b, 0);
  const today = new Date(now);
  const end = Math.max(today.getFullYear() === year ? today.getMonth() : 11, counts.findLastIndex((n) => n > 0));
  const rows: TimelineRow<T>[] = [];
  if (total === 0) return { rows, counts, total };
  for (let month = 0; month <= end; month++) {
    const last = rows[rows.length - 1];
    if (counts[month] === 0) {
      if (last?.kind === 'empty') last.last = month;
      else rows.push({ kind: 'empty', key: `empty|${month}`, month, last: month });
      continue;
    }
    rows.push({ kind: 'month', key: `month|${month}`, month, count: counts[month] });
    let day = 0;
    // Kept in the order they were written; two of the same moment stay as they are.
    for (const note of months[month].sort((a, b) => a.at - b.at)) {
      const date = new Date(note.at).getDate();
      rows.push({ kind: 'note', key: note.id, month, note, day: date !== day });
      day = date;
    }
  }
  return { rows, counts, total };
}

/** The notes set apart at the top of `year`, of `folder` or, with null, of all, in the order they were written. */
export function apartOf<T extends TimelineNote>(notes: readonly T[], year: number, folder: string | null): T[] {
  return notes.filter((note) => note.hl && !note.ev && (folder === null || note.folder === folder) && new Date(note.at).getFullYear() === year).sort((a, b) => a.at - b.at);
}

/** The row a month is at: its own, or the line of empty ones it is in; -1 when it is not there. */
export const rowOfMonth = (rows: readonly TimelineRow<TimelineNote>[], month: number): number =>
  rows.findIndex((row) => (row.kind === 'month' && row.month === month) || (row.kind === 'empty' && row.month <= month && month <= row.last));

/**
 * The row it opens at: the note gone to from it, when it is still there; else, this year, its latest
 * month with notes, and another year, its start.
 */
export function opensAt(rows: readonly TimelineRow<TimelineNote>[], thisYear: boolean, note?: string): number {
  const was = note === undefined ? -1 : rows.findIndex((row) => row.kind === 'note' && row.key === note);
  if (was >= 0) return Math.max(0, was - 3);
  return thisYear ? Math.max(0, rows.findLastIndex((row) => row.kind === 'month')) : 0;
}

/** How high each row is drawn, for letters `scale` times their size: known beforehand, so any month is gone to at once. */
export function rowHeights(scale: number): Record<TimelineRow<TimelineNote>['kind'], number> {
  const high = (least: number, letters: number) => Math.round(Math.max(least, letters * scale + 8));
  return { month: high(48, 30), empty: high(34, 24), note: high(44, 26) };
}

/** Where each row starts, and, last, where they all end. */
export function rowStarts(rows: readonly TimelineRow<TimelineNote>[], heights: ReturnType<typeof rowHeights>): number[] {
  const starts = [0];
  for (const row of rows) starts.push(starts[starts.length - 1] + heights[row.kind]);
  return starts;
}
