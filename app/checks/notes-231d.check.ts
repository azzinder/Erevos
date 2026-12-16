// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Notes of Chat with myself (#231, phase Δ): a drawing kept as a note, drawn on again whenever
// wanted (lib/drawing.ts, components/drawing-sheet.tsx): packed small, read back only as it should
// be, on the account's other devices too; drawn again on two devices, nothing lost.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { blobs, files } from './files-memory';
import { randomBytes, setHardCost, toBase64 } from '../lib/crypto';
import { DRAW_H, DRAW_INKS, DRAW_MOST_POINTS, DRAW_MOST_STROKES, DRAW_W, DRAW_WIDTHS, drawingSvg, drawnPoints, drawPoint, erase, isPacked, MAX_DRAWING, onPage, packDrawing, touches, unpackDrawing } from '../lib/drawing';
import { encodeOne, Parts } from '../lib/link-wire';
import { baseOf } from '../lib/note-merge';
import { lockWords } from '../lib/note-pin';
import type { Stroke } from '../lib/sketch';
import { addNote, editNote, loadNotes, MAX_DRAWN_ALL, mergeNotes, newNoteId, NoteChangedError, notesSince, setDrawing, setNotePin, stampOf, TooMuchDrawnError, type Note, type NoteCame, type NotesPlace } from '../lock/myself-data';

let places = 0;
// Each its own space, as each device keeps its own: they share no file here.
const place = (): NotesPlace => ({ holder: 'space', space: places++ % 1000, key: randomBytes(32) });
const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const line = (ink = DRAW_INKS[0], width = DRAW_WIDTHS[0], ...points: number[]): Stroke => ({ ink, width, points });

test('a drawing packed and read back the same; whole units, held on the page', () => {
  const strokes = [line(DRAW_INKS[1], DRAW_WIDTHS[2], 10, 20, 15, 25, 900, 1300, 0, 0), line(DRAW_INKS[5], DRAW_WIDTHS[0], 500, 700)];
  const d = packDrawing(strokes);
  assert.ok(isPacked(d));
  assert.deepEqual(unpackDrawing(d), strokes);
  assert.equal(packDrawing([]), '');
  // Off the page, or between units: held on it, rounded.
  assert.deepEqual(unpackDrawing(packDrawing([line(undefined, undefined, -40, 2000.4, 10.6, 3)]))![0].points, [0, DRAW_H, 11, 3]);
  // An ink or a pen not of the drawing's: the first.
  assert.deepEqual(unpackDrawing(packDrawing([line('#ABCDEF', 99, 1, 1)]))![0], line(DRAW_INKS[0], DRAW_WIDTHS[0], 1, 1));
  assert.deepEqual(onPage(150, 300, 300), [500, 1000]);
  assert.deepEqual(onPage(-5, 99999, 300), [0, DRAW_H]);
  assert.deepEqual(onPage(Number.NaN, 1, 0), [0, 0]);
});

test('a drawing at its most still fits; what is not a drawing is not read', () => {
  // The widest there can be: the most strokes, the most points, each as far from the last as the page goes.
  const strokes: Stroke[] = [];
  const each = DRAW_MOST_POINTS / DRAW_MOST_STROKES;
  for (let s = 0; s < DRAW_MOST_STROKES; s++) {
    const points: number[] = [];
    for (let i = 0; i < each; i++) points.push(i % 2 ? DRAW_W : 0, i % 2 ? 0 : DRAW_H);
    strokes.push(line(DRAW_INKS[s % DRAW_INKS.length], DRAW_WIDTHS[s % DRAW_WIDTHS.length], ...points));
  }
  const d = packDrawing(strokes);
  assert.ok(d.length <= MAX_DRAWING, String(d.length));
  assert.equal(drawnPoints(unpackDrawing(d)!), DRAW_MOST_POINTS);
  // More than the most: those past it left out.
  assert.equal(unpackDrawing(packDrawing([...strokes, line(undefined, undefined, 1, 1)]))!.length, DRAW_MOST_STROKES);
  // Not read: another form, cut short, off the page, too many points, not base64, too long.
  assert.equal(unpackDrawing(toBase64(Uint8Array.from([2, 0, 0, 1, 0, 0]))), null);
  assert.equal(unpackDrawing(toBase64(Uint8Array.from([1, 0, 0, 3, 0, 0]))), null);
  assert.equal(unpackDrawing(toBase64(Uint8Array.from([1, 0, 0, 1, 0xa0, 0x1f, 0]))), null);
  assert.equal(unpackDrawing(toBase64(Uint8Array.from([1, 0, 0, 0xa1, 0x9c, 0x01, 0, 0]))), null);
  assert.equal(unpackDrawing(toBase64(Uint8Array.from([1, 9, 0, 1, 0, 0]))), null);
  assert.equal(unpackDrawing(toBase64(Uint8Array.from([1, 0, 0, 1, 0xff, 0xff, 0xff, 0xff, 0x0f, 0]))), null);
  assert.equal(unpackDrawing('not base64!'), null);
  assert.equal(unpackDrawing('A'.repeat(MAX_DRAWING + 4)), null);
});

test('the pen keeps a point only once it moved, and none past the most; the eraser takes whole strokes it touches', () => {
  const one = drawPoint(line(), 100, 100);
  assert.equal(drawPoint(one, 101, 101), one);
  assert.equal(drawPoint(one, 200, 100).points.length, 4);
  assert.equal(drawPoint(one, 200, 100, DRAW_MOST_POINTS), one);
  const strokes = [line(undefined, 3, 100, 100, 300, 100), line(undefined, 3, 100, 500)];
  assert.ok(touches(strokes[0], 200, 110));
  assert.ok(!touches(strokes[0], 200, 160));
  assert.deepEqual(erase(strokes, 200, 105), [strokes[1]]);
  assert.deepEqual(erase(strokes, 105, 505), [strokes[0]]);
  // Touching none: the very same strokes, so nothing counts as a change.
  assert.equal(erase(strokes, 800, 800), strokes);
  const svg = drawingSvg([line('<script>', 3, 1, 1, 2, 2)]);
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes(`viewBox="0 0 ${DRAW_W} ${DRAW_H}"`));
  assert.ok(drawingSvg(strokes, true).includes(`${DRAW_H} ${DRAW_H}`));
});

test('a drawing kept as a note, drawn on again only as it was opened; never locked with a PIN; all drawings kept within their room', async () => {
  files.clear();
  blobs.clear();
  const mine = place();
  const d1 = packDrawing([line(undefined, undefined, 1, 1, 50, 50)]);
  const kept = await addNote(mine, { id: newNoteId(), at: 1000, text: 'plan', d: d1 });
  assert.equal(kept.d, d1);
  const d2 = packDrawing([line(undefined, undefined, 1, 1, 50, 50), line(DRAW_INKS[2], DRAW_WIDTHS[1], 9, 9)]);
  const after = await setDrawing(mine, kept.id, d2, d1);
  assert.equal(after?.d, d2);
  assert.deepEqual(after?.da, [baseOf(d1)]);
  assert.ok(after?.e !== undefined && stampOf(after) > stampOf(kept));
  // Opened from the drawing before: changed meanwhile, nothing kept.
  await assert.rejects(setDrawing(mine, kept.id, d1, d1), NoteChangedError);
  assert.equal((await loadNotes(mine))[0].d, d2);
  // Not a drawing, or not packed as one: nothing.
  const words = await addNote(mine, { id: newNoteId(), at: 2000, text: 'words' });
  assert.equal(await setDrawing(mine, words.id, d1, ''), null);
  assert.equal(await setDrawing(mine, kept.id, 'not a drawing', d2), null);
  // Never locked.
  setHardCost({ m: 8, t: 1 });
  try {
    const { pin } = await lockWords('plan', '2468');
    assert.equal(await setNotePin(mine, kept.id, pin, '', false, { text: 'plan' }), null);
  } finally {
    setHardCost(null);
  }
  // A drawing with a photo, a file or a voice message is not of a note's shape: kept without the drawing.
  const odd = await addNote(mine, { id: newNoteId(), at: 3000, text: '', d: d1, voice: { id: 'a'.repeat(32), ms: 2000 } } as never);
  assert.equal(odd.d, undefined);
  // The room of all the drawings: past it, no new one and no larger one.
  const big = packDrawing(Array.from({ length: 1000 }, (_, s) => line(undefined, undefined, ...Array.from({ length: 40 }, (_, i) => (i % 2 ? DRAW_H : DRAW_W) * ((s + i) % 2)))));
  const room = place();
  for (let i = 0; (i + 1) * big.length <= MAX_DRAWN_ALL; i++) await addNote(room, { id: newNoteId(), at: i, text: '', d: big });
  await assert.rejects(addNote(room, { id: newNoteId(), at: 9, text: '', d: big }), TooMuchDrawnError);
  const small = await addNote(room, { id: newNoteId(), at: 10, text: '', d: d1 }).catch(() => null);
  if (small) await assert.rejects(setDrawing(room, small.id, big, d1), TooMuchDrawnError);
});

test('a drawing on the other devices: theirs taken when later; drawn on both, nothing lost; a device from before leaves it', async () => {
  files.clear();
  blobs.clear();
  const mine = place();
  const d1 = packDrawing([line(undefined, undefined, 1, 1, 50, 50)]);
  const d2 = packDrawing([line(undefined, undefined, 100, 100, 150, 150)]);
  const d3 = packDrawing([line(undefined, undefined, 300, 300, 350, 350)]);
  // It came from another device: theirs is not changed here, theirs taken.
  const id = newNoteId();
  const from = (v: number, more = {}): NoteCame => ({ note: { id, at: 1000, text: 'plan', v, ...more }, make: async () => ({}) });
  await mergeNotes(mine, [from(Date.now() - 5000, { d: d1 })], []);
  assert.equal((await loadNotes(mine))[0].d, d1);
  await mergeNotes(mine, [from(Date.now() - 4000, { d: d2, da: [baseOf(d1)] })], []);
  assert.equal((await loadNotes(mine))[0].d, d2);
  // A device from before drawings says none: the drawing stays as kept, its words taken.
  await mergeNotes(mine, [{ note: { id, at: 1000, text: 'plan, old', v: Date.now() - 3000 }, make: async () => ({}) }], []);
  assert.equal((await loadNotes(mine))[0].d, d2);
  assert.equal((await loadNotes(mine))[0].text, 'plan, old');
  // Drawn here; there only its words changed, from the drawing ours came from: ours stays, and goes back.
  await setDrawing(mine, id, d3, d2);
  const v = Date.now() + 1000;
  await mergeNotes(mine, [from(v, { text: 'plan, there', a: [baseOf('plan, old')], d: d2, da: [baseOf(d1)] })], []);
  let now = (await loadNotes(mine))[0];
  assert.equal(now.d, d3);
  assert.equal(now.text, 'plan, there');
  assert.ok(stampOf(now) > v && now.o);
  // Drawn there after ours: theirs taken.
  const d4 = packDrawing([line(undefined, undefined, 400, 400, 450, 450)]);
  await mergeNotes(mine, [from(stampOf(now) + 10, { text: 'plan, there', d: d4, da: [baseOf(d3), baseOf(d2)] })], []);
  now = (await loadNotes(mine))[0];
  assert.equal(now.d, d4);
  // Drawn on both, neither knowing the other: theirs taken, ours stays as a note of its own beside it.
  await setDrawing(mine, id, d1, d4);
  const d5 = packDrawing([line(undefined, undefined, 500, 500, 550, 550)]);
  await mergeNotes(mine, [from(Date.now() + 9000, { text: 'plan, there', d: d5, da: [baseOf(d4)] })], []);
  const all = await loadNotes(mine);
  assert.equal(all.length, 2);
  assert.equal(all[0].d, d5);
  assert.equal(all[1].d, d1);
  assert.equal(all[1].o, true);
  assert.notEqual(all[1].id, id);
  // A device from before drawings locked its words: the drawing stays, unlocked, and goes back saying that lock was taken off.
  setHardCost({ m: 8, t: 1 });
  try {
    const { pin } = await lockWords('plan, there', '2468');
    const before = stampOf((await loadNotes(mine))[0]);
    await mergeNotes(mine, [{ note: { id, at: 1000, text: '', v: before + 50, pin }, make: async () => ({}) }], []);
    const back = (await loadNotes(mine)).find((n) => n.id === id)!;
    assert.equal(back.d, d5);
    assert.equal(back.pin, undefined);
    assert.equal(back.u, pin.s);
    assert.ok(stampOf(back) > before + 50);
  } finally {
    setHardCost(null);
  }
});

test('on the wire: a drawing goes with its note, never with a PIN, a file or a voice message', () => {
  const d = packDrawing([line(undefined, undefined, 1, 1, 50, 50)]);
  const id = () => newNoteId();
  const bytes = encodeOne(
    {
      k: 'notes',
      list: [
        { id: id(), at: 1, v: 2, text: '', d, da: [baseOf('x')] },
        { id: id(), at: 1, v: 2, text: '', d: 'bad!' },
        { id: id(), at: 1, v: 2, text: '', d, voice: { ms: 1000, data: 'AAAA' } },
        { id: id(), at: 1, v: 2, text: '', d, da: ['not hex'] },
      ] as never,
      gone: [],
    },
    null,
  )!;
  const read = new Parts().take('x', bytes);
  const list = read?.k === 'notes' ? read.list : [];
  assert.equal(list[0].d, d);
  assert.deepEqual(list[0].da, [baseOf('x')]);
  assert.equal(list[1].d, undefined);
  assert.equal(list[2].d, undefined);
  assert.equal(list[3].d, d);
  assert.equal(list[3].da, undefined);
});

test('the chat: Drawing under +, Draw on it, Save as a picture only from the space, out to Joplin as a picture', () => {
  const chat = src('components/myself-chat.tsx');
  assert.match(chat, /key: 'drawing', title: t\('Drawing'\)/);
  assert.match(chat, /if \(note\.d && !at\) actions\.push\(\{ title: t\('Save as a picture'\)/);
  assert.match(chat, /title: t\('Draw on it'\)/);
  assert.match(chat, /!note\.file && !note\.voice && !note\.d\) actions\.push\(\{ title: t\('Lock with a PIN'\)/);
  assert.match(src('lib/notes-files.ts'), /mime: 'image\/svg\+xml'/);
  assert.match(src('lib/devices.ts'), /\(item\.note\.d\?\.length \?\? 0\) \* 2/);
  const sheet = src('components/drawing-sheet.tsx');
  for (const word of ['Eraser', 'Undo', 'Redo', 'Keep', 'Pen for handwriting']) assert.ok(sheet.includes(`t('${word}')`), word);
});

/** What one place says of its notes to another, as lib/devices.ts says it; `old`, a device from before drawings, says none. */
async function tell(from: NotesPlace, to: NotesPlace, old = false): Promise<void> {
  const { notes, gone } = await notesSince(from, 0, true);
  const came = notes.map((n): NoteCame => {
    const { o: _o, file: _f, voice: _v, d, da, ...rest } = n as Note;
    return { note: { ...rest, v: stampOf(n), ...(old || !d ? {} : { d, ...(da ? { da } : {}) }) }, make: async () => ({}) };
  });
  await mergeNotes(to, came, gone);
}

/** Each place's notes, as text and drawing, in order: the same on all once they all heard each other. */
const seen = async (p: NotesPlace) => (await loadNotes(p)).map((n) => `${n.text}|${n.d ?? ''}`);

test('drawn twice on one device while the other changed only its words: the latest drawing and the new words, one note', async () => {
  files.clear();
  blobs.clear();
  const [D0, D1, D2] = [1, 2, 3].map((k) => packDrawing([line(undefined, undefined, k, k, 50 * k, 50)]));
  for (const wordsFirst of [false, true]) {
    const a = place();
    const b = place();
    const note = await addNote(a, { id: newNoteId(), at: 1000, text: 'plan', d: D0 });
    await tell(a, b);
    await setDrawing(a, note.id, D1, D0);
    await setDrawing(a, note.id, D2, D1);
    await editNote(b, note.id, 'plan, there');
    if (wordsFirst) await tell(b, a);
    await tell(a, b);
    await tell(b, a);
    await tell(a, b);
    for (const p of [a, b]) assert.deepEqual(await seen(p), [`plan, there|${D2}`], String(wordsFirst));
  }
  // Drawn twice on one, once on the other: both drawings stay, each once, the same on both.
  const a = place();
  const b = place();
  const note = await addNote(a, { id: newNoteId(), at: 1000, text: 'plan', d: D0 });
  await tell(a, b);
  await setDrawing(a, note.id, D1, D0);
  await setDrawing(a, note.id, D2, D1);
  const D3 = packDrawing([line(undefined, undefined, 9, 9, 90, 90)]);
  await setDrawing(b, note.id, D3, D0);
  for (let i = 0; i < 3; i++) {
    await tell(a, b);
    await tell(b, a);
  }
  const all = await seen(a);
  assert.deepEqual(all, await seen(b));
  assert.equal(all.length, 2);
  assert.ok(all.some((x) => x.endsWith(D2)) && all.some((x) => x.endsWith(D3)));
});

test('a device from before drawings in between: the drawing goes back, so every new device gets it', async () => {
  files.clear();
  blobs.clear();
  const D0 = packDrawing([line(undefined, undefined, 1, 1, 50, 50)]);
  const a = place();
  const old = place();
  const c = place();
  const note = await addNote(a, { id: newNoteId(), at: 1000, text: 'plan', d: D0 });
  await tell(a, old, true);
  await editNote(old, note.id, 'plan, old');
  // C hears the old device first: words, no drawing.
  await tell(old, c, true);
  await tell(old, a, true);
  // A keeps its drawing and says it back, later: C takes it, and so does the old device, which keeps the words.
  await tell(a, c);
  await tell(a, old, true);
  assert.deepEqual(await seen(c), [`plan, old|${D0}`]);
  assert.deepEqual(await seen(a), [`plan, old|${D0}`]);
  assert.deepEqual(await seen(old), ['plan, old|']);
});

test('a drawing drawn on again while its note was deleted elsewhere is kept as a new note, and said so', () => {
  const chat = src('components/myself-chat.tsx');
  assert.match(chat, /if \(!kept\) \{\n\s+\/\/ Deleted meanwhile[^\n]*\n\s+await writeNote\(\{ text: now\.note\.text, d,/);
  assert.match(chat, /t\('The note was deleted meanwhile on another device: your drawing is kept as a new note\.'\)/);
});
