// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Chat with myself's notes as one web page (#311, lib/notes-page.ts, lib/notes-files.ts): what a note
// holds is never more than words there, nothing in the page runs or is fetched, what must stay in
// Erevos stays, and the warning comes before anything is saved.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { blobs, files } from './files-memory';
import { bytesSource, keepFile } from '../lib/attachments';
import { fromBase64, randomBytes, utf8Decode } from '../lib/crypto';
import { MAX_PAGE_PHOTOS, notesFile } from '../lib/notes-files';
import { notesPageOf } from '../lib/notes-page';
import { lockWords } from '../lib/note-pin';
import type { NoteOut } from '../lib/joplin';
import { CHUNK_SIZES } from '../lock/attachment-files';
import { addNote, newNoteId, setNotePin, type NotesPlace } from '../lock/myself-data';

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const place = (): NotesPlace => ({ holder: 'space', space: 0, key: randomBytes(32) });
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const page = (notes: NoteOut[], title = 'Chat with myself') => utf8Decode(notesPageOf(notes, title, at(2027, 1, 2)));
const note = (text: string, when = at(2026, 5, 1), more: Partial<NoteOut> = {}): NoteOut => ({ id: newNoteId(), at: when, text, ...more });

const toHex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

test('whatever a note, a folder or a file says is only words on the page', () => {
  const bad = `<script>alert(1)</script><img src=x onerror="a()"> ' " & </style></article>`;
  const html = page([note(`# ${bad}\n- [ ] ${bad}\n- ${bad}\n*${bad}*`, undefined, { folder: bad, hl: true }), note('', undefined, { hl: true, file: { name: bad, mime: 'image/png', bytes: new Uint8Array([1]) } })], bad);
  const tags = [...html.matchAll(/<\/?([a-z][a-z0-9]*)/gi)].map((m) => m[1].toLowerCase());
  const allowed = new Set('html head meta title style body h1 h2 h3 h4 h5 h6 p nav ul li a article time span br img strong em s code'.split(' '));
  assert.deepEqual([...new Set(tags)].filter((tag) => !allowed.has(tag)), []);
  assert.equal(tags.filter((tag) => tag === 'img').length, 1);
  assert.equal(/<[^>]*\son\w+=/i.test(html), false);
  assert.equal(html.split('</style>').length, 2);
});

test('a link goes out only to the web, and tells the site nothing; any other scheme stays words', () => {
  const html = page([note('see https://example.org/a?b=1&c="x and javascript:alert(1) and data:text/html,hi and file:///etc/passwd')]);
  const links = [...html.matchAll(/<a href="([^"]*)"([^>]*)>/g)].filter((m) => !m[1].startsWith('#y'));
  assert.ok(links.length >= 1);
  for (const [, href, rest] of links) {
    assert.match(href, /^https?:\/\//);
    assert.match(rest, /rel="noopener noreferrer"/);
  }
});

test('the page runs nothing and loads nothing, and says it is not encrypted', () => {
  const html = page([note('x')]);
  assert.match(html, /http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'/);
  assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<style>'));
  assert.equal(/@import|url\(|<script|<link|<iframe/i.test(html), false);
  assert.match(html, /This page is not encrypted/);
});

test('in the order written, by year and month, whatever order they come in', () => {
  const html = page([note('walnut', at(2027, 1, 1)), note('almond', at(2025, 12, 31)), note('cashew', at(2026, 2, 3))]);
  const where = ['id="y2025"', 'almond', 'id="y2026"', 'cashew', 'id="y2027"', 'walnut'].map((w) => html.indexOf(w));
  assert.ok(where.every((n, i) => n > 0 && (i === 0 || n > where[i - 1])), String(where));
  assert.match(html, /<nav><a href="#y2025">2025<\/a>/);
});

test('a photo is whole inside the page, also over more parts than one', () => {
  const bytes = new Uint8Array(500_001).map((_, i) => (i * 7) % 251);
  const html = page([note('', undefined, { file: { name: 'p.jpg', mime: 'image/jpeg', bytes } })]);
  const inside = /src="data:image\/jpeg;base64,([^"]+)"/.exec(html);
  assert.ok(inside);
  const back = fromBase64(inside[1]);
  assert.ok(back.length === bytes.length && back.every((b, i) => b === bytes[i]));
});

test('what must stay in Erevos stays, and is counted: PIN, voice, other files, photos over the most', async () => {
  files.clear();
  blobs.clear();
  const mine = place();
  await addNote(mine, { id: newNoteId(), at: 1000, text: 'open words' });
  const secret = await addNote(mine, { id: newNoteId(), at: 2000, text: 'secret words' });
  await setNotePin(mine, secret.id, (await lockWords(secret.text, '2468')).pin, '', false, { text: secret.text });
  const file = (name: string, mime: string, size = 3) => ({ name, mime, kind: mime.startsWith('image/') ? 'photo' : 'file', size, id: toHex(randomBytes(16)), key: toHex(randomBytes(32)), chunk: CHUNK_SIZES[2], count: Math.ceil(size / CHUNK_SIZES[2]) }) as never;
  await addNote(mine, { id: newNoteId(), at: 3000, text: '', voice: { id: toHex(randomBytes(16)), key: toHex(randomBytes(32)), ms: 2000 } });
  await addNote(mine, { id: newNoteId(), at: 4000, text: 'with a plan', file: file('plan.pdf', 'application/pdf') } as never);
  // Really here, whole, and one byte too large.
  const huge = await keepFile(bytesSource(new Uint8Array(MAX_PAGE_PHOTOS + 1)), { name: 'huge.jpg', mime: 'image/jpeg', kind: 'photo' });
  await addNote(mine, { id: newNoteId(), at: 5000, text: '', file: huge });
  await addNote(mine, { id: newNoteId(), at: 6000, text: 'the dentist', due: 6000, ev: { b: 0 } });
  const made = await notesFile('page', null, { place: mine, arm: false }, at(2027, 1, 2));
  assert.ok(made);
  const html = utf8Decode(made.bytes);
  assert.equal(made.name, 'Chat with myself 2027-01-02.html');
  assert.equal(made.count, 2);
  assert.equal(made.left, 4);
  assert.match(html, /open words/);
  assert.match(html, /with a plan/);
  assert.equal(/secret words|plan\.pdf|huge\.jpg|the dentist/.test(html), false);
});

test('nothing to save, in a folder or at all: no file, not an empty page', async () => {
  files.clear();
  blobs.clear();
  const mine = place();
  assert.equal(await notesFile('page', null, { place: mine, arm: false }), null);
  await addNote(mine, { id: newNoteId(), at: 1000, text: 'x' });
  assert.equal(await notesFile('page', 'Work', { place: mine, arm: false }), null);
});

test('the warning is first: with no yes, nothing is read or saved; and hidden chats have no button for it', () => {
  const chat = src('components/myself-chat.tsx');
  const save = chat.slice(chat.indexOf('async function saveAs('));
  const asks = save.indexOf("if (kind === 'page' && !(await confirm(");
  assert.ok(asks > 0 && asks < save.indexOf('notesFile(') && asks < save.indexOf('saveBytes('));
  assert.match(save.slice(asks, asks + 400), /The page is not encrypted: .*?\)\)\) return;/);
  const button = chat.indexOf("saveAs('page')");
  assert.ok(button > 0);
  assert.equal(chat.indexOf("saveAs('page')", button + 1), -1);
  // In the same part of the sheet as the other two, which only the space has.
  const gate = chat.lastIndexOf('? (', button);
  const line = chat.slice(chat.lastIndexOf('\n', gate) + 1, gate).trim();
  assert.equal(line, "{(where.current?.place.holder ?? 'space') === 'space'");
  assert.ok(chat.slice(gate, button).length < 400 && !chat.slice(gate, button).includes(') : null}'));
});

test('the notes set apart are links at the top of their own year, each to its own place', () => {
  const html = page([note('walnut', at(2026, 5, 1), { hl: true }), note('almond', at(2026, 2, 3)), note('cashew', at(2025, 2, 3), { hl: true })]);
  const links = [...html.matchAll(/<li><a href="#(n\d+)">([^<]*)<\/a>/g)].map((m) => [m[2], new RegExp(`id="${m[1]}">[^]*?<p>([^<]*)`).exec(html)?.[1].trim()]);
  assert.deepEqual(links, [['cashew', 'cashew'], ['walnut', 'walnut']]);
  assert.ok(html.indexOf('id="y2026"') < html.indexOf('>walnut</a>') && html.indexOf('>walnut</a>') < html.indexOf('>almond<'));
  assert.equal(page([note('x')]).includes('<ul class="apart">'), false);
});
