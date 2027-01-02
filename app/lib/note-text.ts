// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How a note of Chat with myself is laid out (#231, components/note-text.tsx shows it so): line by
// line, as Markdown writes it, so a note goes to and from Joplin and other Markdown apps as it is.
//   # A heading        ## A smaller one
//   - [ ] Something to do   - [x] Something done   (a box ticked with a tap)
//   - An item of a list     (also * or •)
// Within a line, the marks of a message (lib/text-style.ts): *bold*, _italic_, ~struck through~, `code`.
// A note with none of these is one run of words, shown as a message is. Notes are also found by
// their words here: in the chat's own search, and in the home screen's.

/** One line of a note, as it shows: a heading (level 1-3), a box to tick, an item of a list, or words. */
export type NoteLine =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'check'; done: boolean; text: string; line: number }
  | { kind: 'item'; text: string }
  | { kind: 'words'; text: string };

const HEADING = /^(#{1,3})\s+(.*)$/;
const CHECK = /^\s*[-*•]\s+\[([ xX])\]\s?(.*)$/;
const ITEM = /^\s*[-*•]\s+(.*)$/;

/** Whether a note has lines laid out (headings, boxes, items): else it shows as a message. */
export function hasLayout(text: string): boolean {
  return text.split('\n').some((line) => HEADING.test(line) || CHECK.test(line) || ITEM.test(line));
}

/** A note's lines as they show. Lines of plain words next to each other are one run. */
export function noteLines(text: string): NoteLine[] {
  const out: NoteLine[] = [];
  text.split('\n').forEach((line, at) => {
    const heading = HEADING.exec(line);
    if (heading) {
      out.push({ kind: 'heading', level: heading[1].length as 1 | 2 | 3, text: heading[2] });
      return;
    }
    const check = CHECK.exec(line);
    if (check) {
      out.push({ kind: 'check', done: check[1] !== ' ', text: check[2], line: at });
      return;
    }
    const item = ITEM.exec(line);
    if (item) {
      out.push({ kind: 'item', text: item[1] });
      return;
    }
    const last = out[out.length - 1];
    if (last?.kind === 'words') last.text += `\n${line}`;
    else out.push({ kind: 'words', text: line });
  });
  // An empty line at the very end, or the start, shows as nothing.
  return out.filter((part, i) => !(part.kind === 'words' && part.text.trim() === '' && (i === 0 || i === out.length - 1)));
}

/** The note with the box on line `line` ticked, or no longer; the same text when that line holds none. */
export function toggleCheck(text: string, line: number): string {
  const lines = text.split('\n');
  const check = lines[line] === undefined ? null : /^(\s*[-*•]\s+\[)([ xX])(\].*)$/.exec(lines[line]);
  if (!check) return text;
  lines[line] = `${check[1]}${check[2] === ' ' ? 'x' : ' '}${check[3]}`;
  return lines.join('\n');
}

/**
 * The note with the box that says `words` ticked, or not (`done`): the one that is the `nth` of those
 * with the same words, or the last of them when there are fewer now. The same text when none says so.
 */
export function setCheck(text: string, words: string, nth: number, done: boolean): string {
  const lines = text.split('\n');
  const same = lines.flatMap((line, i) => (CHECK.exec(line)?.[2].trim() === words.trim() ? [i] : []));
  if (same.length === 0) return text;
  const at = same[Math.min(nth, same.length - 1)];
  return (CHECK.exec(lines[at])![1] !== ' ') === done ? text : toggleCheck(text, at);
}

/** The note with one more box, after its last one (or at its end), holding `words`; the same text for none. */
export function addCheck(text: string, words: string): string {
  const line = words.replace(/\s+/g, ' ').trim();
  if (!line) return text;
  const lines = text.split('\n');
  const last = lines.findLastIndex((one) => CHECK.test(one));
  // As far in as the box before it.
  const indent = last < 0 ? '' : (/^\s*/.exec(lines[last])?.[0] ?? '');
  lines.splice(last < 0 ? lines.length : last + 1, 0, `${indent}- [ ] ${line}`);
  return lines.join('\n');
}

/** How many boxes a note has, and how many are ticked: "2/5" under a list. */
export function checksOf(text: string): { done: number; all: number } {
  let done = 0;
  let all = 0;
  for (const line of text.split('\n')) {
    const check = CHECK.exec(line);
    if (!check) continue;
    all++;
    if (check[1] !== ' ') done++;
  }
  return { done, all };
}

/** A line's start as a kind of line: what the buttons over the keyboard put. */
export type LineStart = 'check' | 'item' | 'heading';

const STARTS: Record<LineStart, string> = { check: '- [ ] ', item: '- ', heading: '# ' };
const ANY_START = /^(\s*[-*•]\s+\[[ xX]\]\s?|\s*[-*•]\s+|#{1,3}\s+)/;

/**
 * Turns the line the cursor is on (`at`) into a box, an item or a heading, or back into words when
 * it already is one: the new text, and where the cursor goes, after the same words.
 */
export function setLineStart(text: string, at: number, kind: LineStart): { text: string; at: number } {
  const from = at <= 0 ? 0 : text.lastIndexOf('\n', at - 1) + 1;
  const start = text.slice(from).match(ANY_START)?.[0] ?? '';
  // A box, ticked or not, pressed again as a box goes back to words.
  const same = start !== '' && (kind === 'check' ? /\[[ xX]\]/.test(start) : start.trim() === STARTS[kind].trim());
  const put = same ? '' : STARTS[kind];
  const next = text.slice(0, from) + put + text.slice(from + start.length);
  return { text: next, at: Math.max(from + put.length, at - start.length + put.length) };
}

/** Puts the marks of a look (`*` bold, `_` italic) around the words chosen, from `start` to `end`, or, with none chosen, where the cursor is, to type between. */
export function wrapMarks(text: string, start: number, end: number, mark: '*' | '_'): { text: string; start: number; end: number } {
  const a = Math.max(0, Math.min(start, end, text.length));
  const b = Math.min(text.length, Math.max(start, end));
  const next = text.slice(0, a) + mark + text.slice(a, b) + mark + text.slice(b);
  return { text: next, start: a + 1, end: b + 1 };
}

/** After Enter at the end of a box or an item, the next line starts as one too; Enter on an empty one ends the list. */
export function continueList(was: string, now: string, cursor?: number): string | null {
  if (now.length !== was.length + 1) return null;
  let at = 0;
  while (at < was.length && was[at] === now[at]) at++;
  if (now[at] !== '\n') return null;
  // Among other line ends the same words come of Enter at any of them: the end of the line with words
  // before them, an empty line, or the start of the next. The cursor, before or just after the key,
  // tells which; at the end of the words, or with no cursor known, it is that line.
  let lo = at;
  while (lo > 0 && was[lo - 1] === '\n') lo--;
  if (cursor !== undefined && cursor > lo + 1 && cursor <= at + 1) return null;
  at = lo;
  const from = at <= 0 ? 0 : was.lastIndexOf('\n', at - 1) + 1;
  const line = was.slice(from, at);
  const start = line.match(/^(\s*[-*•]\s+\[[ xX]\]\s?|\s*[-*•]\s+)/)?.[0];
  if (!start) return null;
  // Enter on a box or an item with no words: it stops being one, and the list ends.
  if (line.trim() === start.trim()) return was.slice(0, from) + was.slice(at);
  const next = /\[[ xX]\]/.test(start) ? start.replace(/\[[xX]\]/, '[ ]') : start;
  return now.slice(0, at + 1) + next + now.slice(at + 1);
}

// ---- Finding notes ----

const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** A note's words as one line is found by: its marks of layout taken away. */
export function foundLineOf(line: string): string {
  return line.replace(ANY_START, '').trim();
}

/** What a note is found by: its words, and a photo's or file's name. */
type Findable = { id: string; at: number; text: string; file?: { name: string }; folder?: string };

/** A note found: its id, when it was written, its folder, and the line the words were found in. */
export type NoteFound = { id: string; at: number; line: string; folder?: string };

/** The notes with `query` in them (two letters at least), the latest first, `most` at most; case and Greek accents are ignored. */
export function findNotes(notes: readonly Findable[], query: string, most = 50): NoteFound[] {
  const q = plain(query.trim());
  if (q.length < 2) return [];
  const hits: NoteFound[] = [];
  for (const note of [...notes].sort((a, b) => b.at - a.at)) {
    if (hits.length >= most) break;
    const lines = [...note.text.split('\n'), ...(note.file ? [note.file.name] : [])];
    const line = lines.find((words) => plain(words).includes(q));
    if (line === undefined) continue;
    hits.push({ id: note.id, at: note.at, line: foundLineOf(line), ...(note.folder ? { folder: note.folder } : {}) });
  }
  return hits;
}

/** Whether a note has `query` in it, as findNotes finds it; an empty query finds every note. */
export function noteHas(note: Findable, query: string): boolean {
  const q = plain(query.trim());
  if (!q) return true;
  return plain(note.text).includes(q) || (!!note.file && plain(note.file.name).includes(q));
}
