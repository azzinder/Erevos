// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { unzipSync, zipSync } from 'fflate';

import { sha256Bytes, toHex, utf8Decode, utf8Encode } from './crypto';
import { styleText } from './text-style';

// Notes of Chat with myself in the files other notes apps read and write (#231), with no network:
// a Joplin export (.jex) and Markdown (.md, or a .zip of them in folders, as Joplin, Obsidian and
// others write them). Only the file formats are followed, as Joplin documents them; none of
// Joplin's code is in Erevos. Compatible with Joplin, made by no one of it.
//
// A .jex is a tar of Joplin's items, each in its own file: a notebook, a note, or a resource (a
// photo or file, its bytes under resources/). An item is its title, a blank line, its body (a
// note's Markdown), a blank line, then a line for each of its properties, `key: value`, `type_`
// saying what it is (1 a note, 2 a notebook, 4 a resource).
//
// Erevos keeps a note's words with the marks of its chats (lib/text-style.ts): *bold*, _italic_,
// ~struck~, `code`; Markdown writes **bold**, *italic*, ~~struck~~. Boxes, items and headings are
// written alike (lib/note-text.ts). A note's photo or file goes as a resource, a note with a time
// as a to-do with that time; a note locked with a PIN of its own, and a voice message, stay in
// Erevos. Read in, a note longer than a note can be is split, never cut; each photo or file a note
// names comes in as a note of its own after it.

/** A note going out: its words, when, its folder, a reminder, and its photo or file read. */
export type NoteOut = { id: string; at: number; text: string; e?: number; due?: number; folder?: string; hl?: true; file?: { name: string; mime: string; bytes: Uint8Array } };

/** A note coming in: its words in Erevos's marks, when, its folder, a reminder, and a photo or file. */
export type NoteIn = { at: number; text: string; folder?: string; due?: number; file?: { name: string; mime: string; bytes: Uint8Array } };

/** The longest a note's words are, as lock/myself-data.ts keeps them (MAX_NOTE_TEXT). */
const MOST_TEXT = 8000;
/** The longest a folder's name, as lock/myself-data.ts keeps it (MAX_FOLDER_NAME). */
const MOST_FOLDER = 40;
/** The most a file read in may be, whole, as it is read whole; and a zip's files opened, together. */
export const MAX_NOTES_FILE = 200 * 1000 * 1000;
/** The most one file in a zip may open to (a photo or file of a note, MAX_FILE). */
export const MAX_ZIPPED_FILE = 100 * 1000 * 1000;

export class NotesFileError extends Error {}

// ---- Marks: Erevos's and Markdown's ----

/** A note's words as Markdown writes them: **bold**, *italic* (as _italic_), ~~struck~~, `code`. */
export function toMarkdown(text: string): string {
  return styleText(text)
    .map(({ text: words, look }) => {
      if (look.code) return words.includes('\n') ? `\`\`\`\n${words}\n\`\`\`` : `\`${words}\``;
      let out = words;
      if (look.strike) out = `~~${out}~~`;
      if (look.italic) out = `_${out}_`;
      if (look.bold) out = `**${out}**`;
      return out;
    })
    .join('');
}

/** Lines longer than this keep their marks and links as written: each line is read in a time of its own length, however a file was made. */
export const LONGEST_READ = 4000;

/** `text` with `change` made to each of its lines, those longer than LONGEST_READ left as they are. */
function byLine(text: string, change: (line: string) => string): string {
  return text
    .split('\n')
    .map((line) => (line.length > LONGEST_READ ? line : change(line)))
    .join('\n');
}

// A mark or a link is looked for at most a few hundred letters on from where it opens, or paired in
// one pass (pairMarks), so each line is read in a time of its length, however a file was made.

/**
 * `line` with each pair of `mark` (two letters) around words that begin and end with no space made
 * `to`, the others left as written: the line is split at the mark and each part looked at once.
 */
export function pairMarks(line: string, mark: string, to: string): string {
  const parts = line.split(mark);
  let out = parts[0];
  let i = 1;
  while (i < parts.length) {
    const words = parts[i];
    if (i + 1 < parts.length && words !== '' && !/^\s/.test(words) && !/\s$/.test(words)) {
      out += `${to}${words}${to}${parts[i + 1]}`;
      i += 2;
    } else {
      out += `${mark}${words}`;
      i += 1;
    }
  }
  return out;
}

// Inside a run of code nothing is read for marks; it is kept aside while the rest is.
const CODE = /```[\s\S]*?```|`[^`\n]+`/g;

/** Markdown's words with Erevos's marks: **bold** and __bold__ as *bold*, *italic* as _italic_, ~~struck~~ as ~struck~; links as their words and address. */
export function fromMarkdown(md: string): string {
  const kept: string[] = [];
  const hold = (code: string) => `\u0000${kept.push(code) - 1}\u0000`;
  let text = md.replace(/\r\n?/g, '\n').replace(CODE, hold);
  const BOLD = '\u0001';
  text = byLine(text, (line) => {
    const read = line
      // Items written with * or +, as - ; headings past ### as ###.
      .replace(/^(\s*)[*+](\s+)/, '$1-$2')
      .replace(/^#{4,6}(\s)/, '###$1')
      // Links: their words, then where they go; to a Joplin note or resource, the words alone.
      .replace(/!?\[([^[\]\n]{0,300})\]\(([^()\s]{1,500})(?:\s+"[^"\n]{0,200}")?\)/g, (_all, words: string, to: string) => (to.startsWith(':/') || !/^[a-z]+:/i.test(to) ? words : words && words !== to ? `${words} (${to})` : to));
    // Bold and struck through paired in one pass each; italic looked for at most 400 letters on.
    const bold = pairMarks(pairMarks(read, '**', BOLD), '__', BOLD);
    return pairMarks(bold.replace(/(^|[^\w*])\*(?=\S)([^*\n]{0,400}?\S)\*(?![\w*])/g, '$1_$2_'), '~~', '~');
  })
    .split(BOLD)
    .join('*');
  return text.replace(/\u0000(\d+)\u0000/g, (_all, i: string) => kept[Number(i)]);
}

// ---- A tar, as a .jex is ----

const BLOCK = 512;

/** A tar of `entries`, each a file, as ustar writes it. */
export function writeTar(entries: { name: string; bytes: Uint8Array }[], mtime = 0): Uint8Array {
  const size = entries.reduce((all, e) => all + BLOCK + Math.ceil(e.bytes.length / BLOCK) * BLOCK, 0) + 2 * BLOCK;
  const out = new Uint8Array(size);
  let at = 0;
  const put = (text: string, from: number, most: number) => out.set(utf8Encode(text).subarray(0, most), from);
  for (const { name, bytes } of entries) {
    if (utf8Encode(name).length > 100) throw new NotesFileError('A name too long for a tar');
    put(name, at, 100);
    put('0000644\0', at + 100, 8);
    put('0000000\0', at + 108, 8);
    put('0000000\0', at + 116, 8);
    put(`${bytes.length.toString(8).padStart(11, '0')}\0`, at + 124, 12);
    put(`${Math.floor(mtime / 1000).toString(8).padStart(11, '0')}\0`, at + 136, 12);
    put('        ', at + 148, 8);
    put('0', at + 156, 1);
    put('ustar\0', at + 257, 6);
    put('00', at + 263, 2);
    let sum = 0;
    for (let i = at; i < at + BLOCK; i++) sum += out[i];
    put(`${sum.toString(8).padStart(6, '0')}\0 `, at + 148, 8);
    out.set(bytes, at + BLOCK);
    at += BLOCK + Math.ceil(bytes.length / BLOCK) * BLOCK;
  }
  return out;
}

const field = (bytes: Uint8Array, from: number, length: number) => {
  const part = bytes.subarray(from, from + length);
  const end = part.indexOf(0);
  return utf8Decode(end < 0 ? part : part.subarray(0, end));
};

/** The files of a tar; throws NotesFileError if it is not one. */
export function readTar(tar: Uint8Array): { name: string; bytes: Uint8Array }[] {
  const out: { name: string; bytes: Uint8Array }[] = [];
  let at = 0;
  while (at + BLOCK <= tar.length) {
    if (tar.subarray(at, at + BLOCK).every((b) => b === 0)) break;
    let sum = 0;
    for (let i = at; i < at + BLOCK; i++) sum += i >= at + 148 && i < at + 156 ? 32 : tar[i];
    const said = parseInt(field(tar, at + 148, 8).trim(), 8);
    if (said !== sum) throw new NotesFileError('Not a tar');
    const prefix = field(tar, at + 345, 155);
    const name = (prefix ? `${prefix}/` : '') + field(tar, at, 100);
    const size = parseInt(field(tar, at + 124, 12).trim() || '0', 8);
    const kind = String.fromCharCode(tar[at + 156]);
    if (!Number.isFinite(size) || size < 0 || at + BLOCK + size > tar.length) throw new NotesFileError('Not a tar');
    if (kind === '0' || kind === '\0') out.push({ name, bytes: tar.subarray(at + BLOCK, at + BLOCK + size) });
    at += BLOCK + Math.ceil(size / BLOCK) * BLOCK;
  }
  return out;
}

// ---- Joplin's items ----

const NOTE = 1;
const FOLDER = 2;
const RESOURCE = 4;

/** An id as Joplin's are, 32 hex, the same for the same note or folder each time. */
export const joplinId = (seed: string): string => toHex(sha256Bytes(utf8Encode(`erevos-notes|${seed}`))).slice(0, 32);
const iso = (at: number) => new Date(at).toISOString();
// A zip says times from 1980 only.
const zipTime = (at: number) => new Date(Math.max(at, Date.UTC(1980, 0, 2)));
const oneLine = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n');

function item(title: string, body: string | null, props: [string, string | number][]): string {
  const lines = props.map(([key, value]) => `${key}: ${typeof value === 'number' ? value : oneLine(value)}`);
  return `${oneLine(title)}\n\n${body !== null ? `${body}\n\n` : ''}${lines.join('\n')}`;
}

/** An item read: its title, its body for a note, and its properties. */
type Item = { title: string; body: string; props: Map<string, string> };

/** An item as Joplin writes it, read from its last line up; null if it is not one. */
export function readItem(text: string): Item | null {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const props = new Map<string, string>();
  let i = lines.length - 1;
  while (i >= 0 && lines[i].trim() === '') i--;
  for (; i >= 0; i--) {
    const line = lines[i].trim();
    if (line === '') break;
    const colon = line.indexOf(':');
    if (colon < 0) return null;
    props.set(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
  }
  if (!props.has('type_')) return null;
  const body = lines.slice(0, Math.max(0, i));
  const title = body.shift() ?? '';
  if (body[0] === '') body.shift();
  return { title, body: body.join('\n'), props };
}

/** A note's title as Joplin shows it: its first line with words, without the marks of a line, 80 letters at most. */
export function noteTitle(text: string): string {
  const first = text.split('\n').find((line) => line.trim()) ?? '';
  return first
    .replace(/^\s*(#{1,6}\s+|[-*•]\s+(\[[ xX]\]\s*)?)/, '')
    .trim()
    .slice(0, 80);
}

/** A note's title and body: a first line that is a heading is its title alone. */
function titleAndBody(text: string): { title: string; body: string } {
  const lines = text.split('\n');
  const heading = /^#{1,3}\s+(.+)$/.exec(lines[0] ?? '');
  if (heading) return { title: heading[1].trim(), body: lines.slice(1).join('\n').replace(/^\n+/, '') };
  return { title: noteTitle(text), body: text };
}

const EXT = /\.([A-Za-z0-9]{1,10})$/;
const extOf = (name: string) => EXT.exec(name)?.[1]?.toLowerCase() ?? '';
const isImage = (mime: string) => mime.startsWith('image/');

/** A Joplin export (.jex) of `notes`: their folders as notebooks, those in none in `noFolder`. */
export function jexOf(notes: readonly NoteOut[], noFolder: string, now = Date.now()): Uint8Array {
  const entries: { name: string; bytes: Uint8Array }[] = [];
  const folders = new Map<string, string>();
  const folderOf = (name: string) => {
    let id = folders.get(name);
    if (!id) {
      id = joplinId(`folder|${name}`);
      folders.set(name, id);
      entries.push({ name: `${id}.md`, bytes: utf8Encode(item(name, null, [['id', id], ['created_time', iso(now)], ['updated_time', iso(now)], ['user_created_time', iso(now)], ['user_updated_time', iso(now)], ['encryption_cipher_text', ''], ['encryption_applied', 0], ['parent_id', ''], ['is_shared', 0], ['share_id', ''], ['type_', FOLDER]])) });
    }
    return id;
  };
  for (const note of notes) {
    const parent = folderOf(note.folder ?? noFolder);
    const id = joplinId(`note|${note.id}`);
    const { title, body } = titleAndBody(note.text);
    let words = toMarkdown(body);
    if (note.file) {
      const res = joplinId(`resource|${note.id}`);
      const ext = extOf(note.file.name);
      entries.push({ name: `resources/${res}${ext ? `.${ext}` : ''}`, bytes: note.file.bytes });
      entries.push({ name: `${res}.md`, bytes: utf8Encode(item(note.file.name, null, [['id', res], ['mime', note.file.mime], ['filename', ''], ['created_time', iso(note.at)], ['updated_time', iso(note.at)], ['user_created_time', iso(note.at)], ['user_updated_time', iso(note.at)], ['file_extension', ext], ['encryption_cipher_text', ''], ['encryption_applied', 0], ['encryption_blob_encrypted', 0], ['size', note.file.bytes.length], ['is_shared', 0], ['share_id', ''], ['type_', RESOURCE]])) });
      const link = `${isImage(note.file.mime) ? '!' : ''}[${note.file.name.replace(/[[\]]/g, '')}](:/${res})`;
      words = words ? `${link}\n\n${words}` : link;
    }
    const updated = note.e ?? note.at;
    const todo = note.due !== undefined;
    entries.push({
      name: `${id}.md`,
      bytes: utf8Encode(
        item(title || (note.file ? note.file.name : ''), words, [
          ['id', id],
          ['parent_id', parent],
          ['created_time', iso(note.at)],
          ['updated_time', iso(updated)],
          ['is_conflict', 0],
          ['latitude', '0.00000000'],
          ['longitude', '0.00000000'],
          ['altitude', '0.0000'],
          ['author', ''],
          ['source_url', ''],
          ['is_todo', todo ? 1 : 0],
          ['todo_due', todo ? note.due! : 0],
          ['todo_completed', 0],
          ['source', ''],
          ['source_application', ''],
          ['application_data', ''],
          ['order', 0],
          ['user_created_time', iso(note.at)],
          ['user_updated_time', iso(updated)],
          ['encryption_cipher_text', ''],
          ['encryption_applied', 0],
          ['markup_language', 1],
          ['is_shared', 0],
          ['share_id', ''],
          ['conflict_original_id', ''],
          ['master_key_id', ''],
          ['type_', NOTE],
        ]),
      ),
    });
  }
  return writeTar(entries, now);
}

// A file's name safe on every computer: no path, no marks a system refuses, 60 letters at most.
function safeName(name: string, or: string): string {
  const safe = name
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .slice(0, 60)
    .trim();
  return safe || or;
}

/** `name`, or with (2), (3)… before its extension once it is taken. */
function unique(taken: Set<string>, name: string): string {
  const ext = EXT.exec(name)?.[0] ?? '';
  const stem = ext ? name.slice(0, -ext.length) : name;
  let out = name;
  for (let n = 2; taken.has(out.toLowerCase()); n++) out = `${stem} (${n})${ext}`;
  taken.add(out.toLowerCase());
  return out;
}

/** A .zip of `notes` in Markdown: a folder for each of their folders (`noFolder` for those in none), a file for each note with its title, times and reminder above it, their photos and files in _resources. */
export function markdownZipOf(notes: readonly NoteOut[], noFolder: string): Uint8Array {
  const files: Record<string, [Uint8Array, { mtime: Date }]> = {};
  const taken = new Set<string>();
  const kept = new Set<string>();
  for (const note of notes) {
    const folder = safeName(note.folder ?? noFolder, 'Notes');
    const { title, body } = titleAndBody(note.text);
    let words = toMarkdown(body);
    if (note.file) {
      const name = unique(kept, safeName(note.file.name, 'file'));
      files[`_resources/${name}`] = [note.file.bytes, { mtime: zipTime(note.at) }];
      const link = `${isImage(note.file.mime) ? '!' : ''}[${note.file.name.replace(/[[\]]/g, '')}](../_resources/${encodeURI(name)})`;
      words = words ? `${link}\n\n${words}` : link;
    }
    const name = title || note.file?.name || 'Note';
    const head = ['---', `title: ${JSON.stringify(name)}`, `created: ${iso(note.at)}`, `updated: ${iso(note.e ?? note.at)}`, ...(note.due !== undefined ? [`due: ${iso(note.due)}`] : []), '---', ''];
    const path = unique(taken, `${folder}/${safeName(name, 'Note')}.md`);
    files[path] = [utf8Encode(`${head.join('\n')}${words}\n`), { mtime: zipTime(note.e ?? note.at) }];
  }
  return zipSync(files, { level: 6 });
}

// ---- Reading in ----

/** Words longer than a note can be, split at line ends into notes that can be. */
export function splitWords(text: string, most = MOST_TEXT): string[] {
  if (text.length <= most) return [text];
  const out: string[] = [];
  let rest = text;
  while (rest.length > most) {
    let cut = rest.lastIndexOf('\n', most);
    if (cut <= most / 2) cut = rest.lastIndexOf(' ', most);
    if (cut <= most / 2) cut = most;
    out.push(rest.slice(0, cut).trimEnd());
    rest = rest.slice(cut).replace(/^\n/, '');
  }
  if (rest.trim()) out.push(rest);
  return out;
}

const timeOf = (value: string | undefined): number | undefined => {
  if (!value) return undefined;
  const at = /^\d+$/.test(value) ? Number(value) : Date.parse(value);
  return Number.isFinite(at) && at > 0 ? at : undefined;
};

const folderOf = (name: string | undefined): string | undefined => {
  const kept = (name ?? '').replace(/\s+/g, ' ').trim().slice(0, MOST_FOLDER).trim();
  return kept || undefined;
};

/** A note's words in Erevos's marks, from a title and a Markdown body: the title as a heading unless the body begins with it. */
function wordsOf(title: string, body: string): string {
  const words = fromMarkdown(body).replace(/^\n+/, '').replace(/\s+$/, '');
  const head = title.trim();
  if (!head || noteTitle(words) === noteTitle(head)) return words;
  return words ? `# ${head}\n${words}` : `# ${head}`;
}

/** The notes `words` makes, split when too long, with the files it names after them. */
function notesOf(at: number, words: string, folder: string | undefined, due: number | undefined, files: NoteIn['file'][]): NoteIn[] {
  const out: NoteIn[] = [];
  // A note of a file alone goes out with the file's name as its title: that title is no words of its own.
  const only = /^# (.+)$/.exec(words);
  if (only && files.some((file) => file?.name === only[1])) words = '';
  const parts = words.trim() ? splitWords(words) : [];
  // One file and no words: a note with the file alone.
  if (parts.length === 0 && files.length > 0) {
    out.push({ at, text: '', folder, ...(due !== undefined ? { due } : {}), file: files[0] });
    files = files.slice(1);
  }
  // The first file goes with the words, as a note of words and a photo went out; the others after.
  parts.forEach((text, i) => out.push({ at, text, folder, ...(i === 0 && due !== undefined ? { due } : {}), ...(i === 0 && files[0] ? { file: files[0] } : {}) }));
  for (const file of parts.length > 0 ? files.slice(1) : files) if (file) out.push({ at, text: '', folder, file });
  return out;
}

/** The notes of a Joplin export (.jex), the oldest first; throws NotesFileError if it is not one. */
export function readJex(jex: Uint8Array): NoteIn[] {
  const files = readTar(jex);
  const items = new Map<string, Item>();
  const resources = new Map<string, Uint8Array>();
  for (const { name, bytes } of files) {
    const res = /^(?:\.\/)?resources\/([0-9a-f]{32})(?:\.[^/]*)?$/.exec(name);
    if (res) {
      resources.set(res[1], bytes);
      continue;
    }
    const one = /^(?:\.\/)?([0-9a-f]{32})\.md$/.exec(name);
    if (!one) continue;
    const read = readItem(utf8Decode(bytes));
    if (read) items.set(one[1], read);
  }
  if (items.size === 0) throw new NotesFileError('No Joplin notes in it');
  const titleOf = (id: string | undefined) => (id ? items.get(id) : undefined)?.title;
  const out: NoteIn[] = [];
  for (const it of items.values()) {
    if (Number(it.props.get('type_')) !== NOTE) continue;
    const at = timeOf(it.props.get('user_created_time')) ?? timeOf(it.props.get('created_time')) ?? Date.now();
    const parent = it.props.get('parent_id');
    const folder = folderOf(titleOf(parent));
    // A to-do not done yet, its time still to come: a reminder then.
    const todoDue = Number(it.props.get('is_todo')) === 1 && Number(it.props.get('todo_completed') ?? 0) === 0 ? timeOf(it.props.get('todo_due')) : undefined;
    const due = todoDue !== undefined && todoDue > Date.now() ? todoDue : undefined;
    // The photos and files it names, each once, in the order named; named by their title.
    const named: NoteIn['file'][] = [];
    const seen = new Set<string>();
    const body = byLine(it.body, (line) => line.replace(/(!?)\[([^[\]\n]{0,300})\]\(:\/([0-9a-f]{32})\)/g, (all, _bang: string, words: string, ref: string) => {
      const res = items.get(ref);
      const bytes = resources.get(ref);
      if (!res || Number(res.props.get('type_')) !== RESOURCE || !bytes) return all.startsWith('!') ? '' : words;
      if (!seen.has(ref)) {
        seen.add(ref);
        const ext = res.props.get('file_extension') ?? '';
        const name = res.props.get('filename') || (res.title.includes('.') || !ext ? res.title : `${res.title}.${ext}`) || `${ref}.${ext}`;
        named.push({ name: name.slice(0, 200), mime: res.props.get('mime') || 'application/octet-stream', bytes });
      }
      return '';
    }));
    out.push(...notesOf(at, wordsOf(it.title, body), folder, due, named));
  }
  return out.sort((a, b) => a.at - b.at);
}

/** A Markdown file's words and what its front matter says: title, when made and changed, a reminder. */
function frontOf(text: string): { body: string; title?: string; at?: number; due?: number } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text.replace(/\r\n?/g, '\n'));
  if (!match) return { body: text.replace(/\r\n?/g, '\n') };
  const said = new Map<string, string>();
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon > 0) said.set(line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim());
  }
  const unquote = (value: string | undefined) => {
    if (value === undefined) return undefined;
    try {
      return /^".*"$/.test(value) ? (JSON.parse(value) as string) : value.replace(/^'(.*)'$/, '$1');
    } catch {
      return value;
    }
  };
  return {
    body: text.replace(/\r\n?/g, '\n').slice(match[0].length),
    title: unquote(said.get('title')),
    at: timeOf(unquote(said.get('created') ?? said.get('date'))),
    due: timeOf(unquote(said.get('due'))),
  };
}

// An address as written in a link, its %-escapes read; one that cannot be read is taken as written.
const decoded = (to: string): string => {
  try {
    return decodeURI(to);
  } catch {
    return to;
  }
};

/** The note of one Markdown file, by its name; its title its own, or the file's name. */
export function readMarkdown(name: string, text: string, folder?: string, files?: (path: string) => NoteIn['file'] | undefined, at = Date.now()): NoteIn[] {
  const front = frontOf(text);
  const title = front.title ?? name.replace(/^.*\//, '').replace(/\.(md|markdown|txt)$/i, '');
  const named: NoteIn['file'][] = [];
  const body = files
    ? byLine(front.body, (line) =>
        line.replace(/(!?)\[([^[\]\n]{0,300})\]\(([^()\s]{1,500})\)/g, (all, _bang: string, _words: string, to: string) => {
          if (/^[a-z]+:/i.test(to) || to.startsWith('#')) return all;
          const file = files(decoded(to));
          if (!file) return all;
          named.push(file);
          return '';
        }),
      )
    : front.body;
  const due = front.due !== undefined && front.due > Date.now() ? front.due : undefined;
  return notesOf(front.at ?? at, wordsOf(title, body), folderOf(folder), due, named);
}

const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic', pdf: 'application/pdf', txt: 'text/plain', mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'video/mp4' };

/** How a file being read says how far it is (0 to 1), and stops when `signal` is aborted. */
export type Reading = { signal?: AbortSignal; progress?: (part: number) => void };

/** A file stopped being read: Cancel was pressed. */
export class NotesStopped extends Error {}

/** A breath between parts, for the screen to draw and Cancel to be heard; throws NotesStopped once aborted. */
export async function breathe(signal?: AbortSignal): Promise<void> {
  await new Promise<void>((done) => setTimeout(done, 0));
  if (signal?.aborted) throw new NotesStopped('Stopped');
}

/** How much a zip opens to at once, at most, before a breath (a single larger file is opened whole). */
export const ZIP_PART = 8 * 1000 * 1000;

// Opened only as far as its files say they are, each MAX_ZIPPED_FILE at most and all MAX_NOTES_FILE: a small zip
// made to open to more is refused. A file stored as it is is copied whole, whatever it says it opens to; listed
// many times, each time: the larger counts.
function sizesOf(zip: Uint8Array): number[] {
  const sizes: number[] = [];
  let opened = 0;
  try {
    unzipSync(zip, {
      filter: (file) => {
        if (file.name.endsWith('/')) return false;
        const size = Math.max(file.size, file.originalSize);
        if (size > MAX_ZIPPED_FILE || (opened += size) > MAX_NOTES_FILE) throw new NotesFileError('Too large');
        sizes.push(size);
        return false;
      },
    });
  } catch (error) {
    throw new NotesFileError(error instanceof NotesFileError ? 'Too large' : 'Not a zip');
  }
  return sizes;
}

function unzipped(zip: Uint8Array, from = 0, to = Infinity): Record<string, Uint8Array> {
  let n = 0;
  try {
    return unzipSync(zip, {
      filter: (file) => {
        if (file.name.endsWith('/')) return false;
        const i = n++;
        return i >= from && i < to;
      },
    });
  } catch {
    throw new NotesFileError('Not a zip');
  }
}

/** The notes of a .zip of Markdown files, each in the folder it is in (none at the top); throws NotesFileError if none. */
export function readMarkdownZip(zip: Uint8Array): NoteIn[] {
  sizesOf(zip);
  return notesOfZip(unzipped(zip));
}

/**
 * As readMarkdownZip, opened a part at a time (ZIP_PART) with a breath between, so that the screen goes on
 * and Cancel is heard; how far it is goes to `reading.progress`. Throws NotesStopped once stopped.
 */
export async function readMarkdownZipInParts(zip: Uint8Array, reading: Reading = {}): Promise<NoteIn[]> {
  const sizes = sizesOf(zip);
  const total = sizes.reduce((a, b) => a + b, 0) || 1;
  const all: Record<string, Uint8Array> = {};
  let done = 0;
  for (let from = 0; from < sizes.length; ) {
    let to = from;
    let part = 0;
    while (to < sizes.length && (to === from || part + sizes[to] <= ZIP_PART)) part += sizes[to++];
    Object.assign(all, unzipped(zip, from, to));
    done += part;
    from = to;
    reading.progress?.(done / total);
    await breathe(reading.signal);
  }
  return notesOfZip(all);
}

function notesOfZip(all: Record<string, Uint8Array>): NoteIn[] {
  const names = Object.keys(all).filter((name) => !name.endsWith('/') && !/(^|\/)(__MACOSX|\.)/.test(name));
  const notes = names.filter((name) => /\.(md|markdown)$/i.test(name));
  if (notes.length === 0) throw new NotesFileError('No Markdown notes in it');
  // A zip of one folder holding all: that folder is not one of the notes'.
  const tops = new Set(notes.map((name) => (name.includes('/') ? name.split('/')[0] : '')));
  const root = tops.size === 1 && !tops.has('') && notes.every((name) => name.split('/').length > 2) ? `${[...tops][0]}/` : '';
  const out: NoteIn[] = [];
  for (const path of notes) {
    const inner = path.slice(root.length);
    const parts = inner.split('/');
    const folder = parts.length > 1 ? parts[parts.length - 2] : undefined;
    const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
    const files = (to: string): NoteIn['file'] | undefined => {
      const segments: string[] = [];
      for (const part of `${dir}${to}`.split('/')) {
        if (part === '..') segments.pop();
        else if (part && part !== '.') segments.push(part);
      }
      const bytes = all[segments.join('/')];
      if (!bytes) return undefined;
      const name = segments[segments.length - 1];
      return { name, mime: MIME[extOf(name)] ?? 'application/octet-stream', bytes };
    };
    out.push(...readMarkdown(inner, utf8Decode(all[path]), folder, files));
  }
  return out.sort((a, b) => a.at - b.at);
}

/** What a picked file is, by its name and first bytes: a .jex, a .zip of Markdown, Markdown, or none of them. */
export function notesFileKind(name: string, head: Uint8Array): 'jex' | 'zip' | 'md' | null {
  if (head[0] === 0x50 && head[1] === 0x4b) return 'zip';
  if (/\.jex$/i.test(name) || (head.length >= 263 && utf8Decode(head.subarray(257, 262)) === 'ustar')) return 'jex';
  if (/\.(md|markdown|txt)$/i.test(name)) return 'md';
  return null;
}
