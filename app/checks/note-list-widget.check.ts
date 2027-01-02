// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A note of Chat with myself on the home screen (#314, lib/note-widget.ts, modules/erevos-widget
// NoteListWidget.kt), with the phone's side played by this file as its Kotlin does it: what shows
// there, what never does, its ticks into the note once whenever Erevos hears of them, and the copy
// gone as the note is. And that the Kotlin, the manifest, the resources and the wipe name the same.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { beforeEach, mock, test } from 'node:test';

import './device-memory';
import { blobs, files } from './files-memory';
import { randomBytes } from '../lib/crypto';
import { addBox, changeWords, lockNote, myNotes, toBin, writeNote, type NotesAt } from '../lib/myself';
import { lockWords } from '../lib/note-pin';
import { addCheck, setCheck } from '../lib/note-text';
import { titled } from '../lib/note-card';
import { setCurrentSpace } from '../lock/keys';
import { addNote, loadNotesWidget, mergeNotes, newNoteId, notesSince, stampOf, type Note, type NotesPlace } from '../lock/myself-data';

type Tick = { n: number; id: string; text: string; nth: number; done: boolean };
type Row = { text: string; done?: boolean };
type Face = { id: string; title: string; rows: Row[]; words: string };
const phone = {
  note: null as Face | null,
  ticks: [] as Tick[],
  count: 0,
  at: 0,
  placed: true,
  how: 'shown' as 'shown' | 'asked' | 'no',
  state() {
    return { id: this.note?.id ?? '', placed: this.placed, at: this.at, ticks: this.ticks };
  },
  row(text: string, nth: number): Row | undefined {
    return this.note?.rows.filter((row) => row.done !== undefined && row.text === text)[nth];
  },
  set(json: string) {
    const note = JSON.parse(json) as Face;
    this.note = note;
    for (const tick of this.ticks) if (tick.id === note.id) Object.assign(this.row(tick.text, tick.nth) ?? {}, { done: tick.done });
    this.at = Date.now();
  },
  press(text: string, nth = 0) {
    const row = this.row(text, nth);
    if (!row || !this.note) return;
    row.done = !row.done;
    this.ticks.push({ n: ++this.count, id: this.note.id, text, nth, done: row.done });
  },
};
(globalThis as Record<string, unknown>).erevosPhone = phone;

const module = (code: string) => `data:text/javascript,${encodeURIComponent(code)}`;
const STAND_INS: [RegExp, string][] = [
  [/^react-native$/, module("export const Platform = { OS: 'android', Version: 36 }; export const AppState = { addEventListener: () => ({ remove() {} }) };")],
  [
    /modules\/erevos-widget$/,
    module(`const phone = globalThis.erevosPhone;
      export const CAN_LIST_NOTE = true;
      export const listNote = () => JSON.parse(JSON.stringify(phone.state()));
      export const setListNote = (json) => phone.set(json);
      export const heardListTicks = (id, n) => { phone.ticks = phone.ticks.filter((one) => one.id !== id || one.n > n); };
      export const clearListNote = () => { phone.note = null; };
      export const addListWidget = (json) => { if (phone.how !== 'no') phone.set(json); phone.placed = phone.how === 'shown'; return phone.how; };
      export const onListTick = () => () => undefined;`),
  ],
];
registerHooks({
  resolve(specifier, context, next) {
    const found = STAND_INS.find(([name]) => name.test(specifier));
    return found ? { url: found[1], shortCircuit: true } : next(specifier, context);
  },
});
const widget = await import('../lib/note-widget');

let key = randomBytes(32);
let here: NotesPlace;
const open = (space = 0, its = key) => {
  setCurrentSpace(space, its);
  here = { holder: 'space', space, key: its };
};
beforeEach(() => {
  files.clear();
  blobs.clear();
  key = randomBytes(32);
  Object.assign(phone, { note: null, ticks: [], count: 0, at: 0, placed: true, how: 'shown' });
  open();
});
const note = (text: string, more: Partial<Note> = {}): Note => ({ id: newNoteId(), at: 1000, text, ...more });
const kept = async (id: string) => (await myNotes()).find((one) => one.id === id)?.text;
const LIST = 'Shop\n- [ ] milk\n- [x] bread\n- [ ] milk';

test('what shows there: its title, its boxes, or its words; always cut to what it holds', () => {
  const face = widget.listFace(note(LIST));
  assert.equal(face.title, 'Shop');
  assert.deepEqual(face.rows, [{ text: 'milk', done: false }, { text: 'bread', done: true }, { text: 'milk', done: false }]);
  assert.equal(face.words, '');
  const words = widget.listFace(note('Door\nkey under\n- the mat', { c: 'sea' }));
  assert.deepEqual([words.title, words.rows.length, words.words], ['Door', 0, 'key under\n• the mat']);
  assert.notEqual(words.top, face.top);
  assert.equal(widget.listFace(note(Array(200).fill('- [ ] x').join('\n'))).rows.length, widget.MAX_ROWS);
  assert.ok(widget.listFace(note('T\n' + 'a'.repeat(20_000))).words.length < 2000);
  assert.deepEqual(titled('one line'), { title: '', parts: [{ kind: 'words', text: 'one line' }] });
});

test('never a locked note, an event, an empty one, nor one of a hidden chat', async () => {
  const pin = { salt: 'a', hash: 'b' } as unknown as Note['pin'];
  const hidden: NotesAt = { place: { holder: 'hidden', space: 0, key }, arm: false };
  assert.equal(widget.canShowHome(note('words')), true);
  assert.equal(widget.canShowHome(note('words', { pin })), false);
  assert.equal(widget.canShowHome(note('words', { ev: {} as Note['ev'] })), false);
  assert.equal(widget.canShowHome(note('  \n')), false);
  assert.equal(widget.canShowHome(note('words'), hidden), false);
  assert.equal(await widget.putOnHome(note('words', { pin })), 'no');
  assert.equal(phone.note, null);
});

test('ticked there with Erevos closed, twice and back, and two boxes that say the same: into the note once', async () => {
  const one = await addNote(here, note(LIST));
  assert.equal(await widget.putOnHome(one), 'shown');
  assert.equal(await widget.noteOnHome(), one.id);
  phone.press('milk', 1);
  phone.press('bread');
  phone.press('bread');
  await widget.syncNoteWidget();
  assert.equal(await kept(one.id), 'Shop\n- [ ] milk\n- [x] bread\n- [x] milk');
  assert.deepEqual(phone.ticks, []);
  // Heard of again, nothing changes.
  await Promise.all([widget.syncNoteWidget(), widget.syncNoteWidget()]);
  assert.equal(await kept(one.id), 'Shop\n- [ ] milk\n- [x] bread\n- [x] milk');
  assert.deepEqual(phone.note?.rows.map((row) => row.done), [false, true, true]);
});

test('stopped after the note was written and before the phone heard: the same ticks again do no harm', async () => {
  const one = await addNote(here, note(LIST));
  await widget.putOnHome(one);
  phone.press('milk');
  const again = [...phone.ticks];
  await widget.syncNoteWidget();
  phone.ticks = again;
  await widget.syncNoteWidget();
  assert.equal(await kept(one.id), 'Shop\n- [x] milk\n- [x] bread\n- [ ] milk');
});

test('the note changed meanwhile: a box gone from it is left alone, a moved one is found by its words', () => {
  assert.equal(setCheck('- [ ] eggs', 'milk', 0, true), '- [ ] eggs');
  assert.equal(setCheck('- [ ] eggs\n- [ ] milk', 'milk', 3, true), '- [ ] eggs\n- [x] milk');
  assert.equal(setCheck('- [x] milk', 'milk', 0, true), '- [x] milk');
});

test('deleted, locked or emptied, the copy goes, and its ticks are let go of', async () => {
  for (const end of ['bin', 'pin', 'empty'] as const) {
    open();
    const one = await addNote(here, note(LIST));
    await widget.putOnHome(one);
    phone.press('milk');
    if (end === 'bin') await toBin(one.id);
    else if (end === 'pin') await lockNote(one.id, (await lockWords(LIST, '2468')).pin, '', false, { text: LIST });
    else await changeWords(one.id, ' ');
    await widget.syncNoteWidget();
    assert.equal(phone.note, null, end);
    assert.equal(await loadNotesWidget(here), null, end);
    assert.deepEqual(phone.ticks, [], end);
  }
});

test('taken off from its menu, twice: gone, and the note as it was', async () => {
  const one = await addNote(here, note(LIST));
  await widget.putOnHome(one);
  phone.press('milk');
  await Promise.all([widget.takeOffHome(), widget.takeOffHome()]);
  // What was ticked there and not heard of yet is in the note; none of its words stay behind.
  assert.deepEqual(phone.ticks, []);
  assert.equal(phone.note, null);
  assert.equal(await widget.noteOnHome(), null);
  assert.equal(await kept(one.id), 'Shop\n- [x] milk\n- [x] bread\n- [ ] milk');
});

test('another space open leaves it, and hears none of its ticks; they wait for its own', async () => {
  const one = await addNote(here, note(LIST));
  await widget.putOnHome(one);
  phone.press('milk');
  const mine = key;
  open(1, randomBytes(32));
  await writeNote({ text: 'elsewhere' });
  await widget.syncNoteWidget();
  assert.equal(await widget.noteOnHome(), null);
  assert.equal(phone.note?.id, one.id);
  assert.equal(phone.ticks.length, 1);
  open(0, mine);
  await widget.syncNoteWidget();
  assert.equal(await kept(one.id), 'Shop\n- [x] milk\n- [x] bread\n- [ ] milk');
});

test("another space's note put in its place: this one's ticks still come in, and it lets go", async () => {
  const one = await addNote(here, note(LIST));
  await widget.putOnHome(one);
  phone.press('milk');
  const mine = key;
  open(1, randomBytes(32));
  const other = await addNote(here, note('other'));
  assert.equal(widget.homeTaken(other.id), true);
  await widget.putOnHome(other);
  open(0, mine);
  await widget.syncNoteWidget();
  assert.equal(await kept(one.id), 'Shop\n- [x] milk\n- [x] bread\n- [ ] milk');
  assert.equal(await loadNotesWidget(here), null);
  assert.equal(phone.note?.id, other.id);
});

test('a space that stops opening: its note and its ticks go, before the password does; the open space keeps its own', async () => {
  const mine = key;
  open(1, randomBytes(32));
  const second = await addNote(here, note(LIST));
  await widget.putOnHome(second);
  phone.press('milk');
  open(0, mine);
  const one = await addNote(here, note(LIST));
  // Twice, and with nothing there: no harm.
  await widget.dropOthersNote();
  await widget.dropOthersNote();
  assert.equal(phone.note, null);
  assert.equal(phone.ticks.length, 0);
  // The open space's own stays, its ticks too; those of another it took the place of go.
  await widget.putOnHome(one);
  phone.press('milk');
  phone.ticks.push({ n: ++phone.count, id: second.id, text: 'bread', nth: 0, done: false });
  await widget.dropOthersNote();
  assert.equal(phone.note!.id, one.id);
  assert.deepEqual(phone.ticks.map((tick) => tick.id), [one.id]);
  // It does not go: said, so that the password stays (app/security.tsx).
  open(1, randomBytes(32));
  const { ticks } = phone;
  Object.defineProperty(phone, 'ticks', { configurable: true, get: () => ticks, set: () => { throw new Error('full'); } });
  try {
    await assert.rejects(widget.dropOthersNote());
  } finally {
    Object.defineProperty(phone, 'ticks', { configurable: true, writable: true, enumerable: true, value: ticks });
  }
  const security = read('app/security.tsx');
  for (const goes of ['removePasswordLock', 'removeSecondPassword']) {
    const before = security.slice(0, security.indexOf(`await ${goes}(space`));
    assert.match(before.slice(before.lastIndexOf('async function ')), /try \{\n\s+await dropOthersNote\(\);\n\s+\} catch \{\n\s+return setNote\(t\('Not saved\. Try again\.'\)\);/);
  }
  // A new second password in place of one there was: another space with another key, so that one opens no more.
  const replaced = security.slice(security.indexOf("} else if (editing === 'second') {"), security.indexOf('await setLockPassword(next, password, nextKey)'));
  assert.match(replaced, /try \{\n\s+await dropOthersNote\(\);\n\s+\} catch \{\n\s+throw new Error\(t\('Not saved\. Try again\.'\)\);/);
  assert.equal(security.match(/await dropOthersNote\(\)/g)?.length, 3);
  // A backup restored: the spaces are its own from then on.
  assert.match(read('lock/backup.ts'), /await discardTapes\(\)[^\n]*\n[^\n]*\n\s+try \{\n\s+dropListNotes\(null\);/);
});

test('the phone says no, or is asked and never answered: no copy stays', async () => {
  const one = await addNote(here, note(LIST));
  phone.how = 'no';
  assert.equal(await widget.putOnHome(one), 'no');
  assert.equal(await loadNotesWidget(here), null);
  phone.how = 'asked';
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    assert.equal(await widget.putOnHome(one), 'asked');
    await widget.syncNoteWidget();
    assert.equal(phone.note?.id, one.id);
    // It is looked at again by itself once its time is over; here that time went by.
    phone.at -= widget.ASKED_MS + 1000;
    mock.timers.tick(widget.ASKED_MS + 1000);
  } finally {
    mock.timers.reset();
  }
  for (let i = 0; i < 200 && phone.note; i++) await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(phone.note, null);
  await widget.syncNoteWidget();
  assert.equal(await loadNotesWidget(here), null);
});

test('which note it is stays on this phone: not told to the other devices, and kept as they send', async () => {
  const one = await addNote(here, note(LIST));
  await widget.putOnHome(one);
  assert.equal(JSON.stringify(await notesSince(here, 0, true)).includes('widget'), false);
  await mergeNotes(here, [{ note: { ...note('came'), v: stampOf(one) + 1 }, make: async () => ({}) }], []);
  assert.equal(await loadNotesWidget(here), one.id);
});

test('a new item: after the last box, twice as pressed twice, none for no words, and no more than a note holds', async () => {
  assert.equal(addCheck('a\n  - [ ] b\nc', ' d\n e '), 'a\n  - [ ] b\n  - [ ] d e\nc');
  assert.equal(addCheck('words', 'x'), 'words\n- [ ] x');
  assert.equal(addCheck('words', '  '), 'words');
  const one = await addNote(here, note('- [ ] a'));
  await Promise.all([addBox(one.id, 'b'), addBox(one.id, 'b')]);
  assert.equal(await kept(one.id), '- [ ] a\n- [ ] b\n- [ ] b');
  const { MAX_NOTE_TEXT } = await import('../lock/myself-data');
  const full = await addNote(here, note('a'.repeat(MAX_NOTE_TEXT - 3)));
  assert.equal(await addBox(full.id, 'too much'), null);
  assert.equal((await kept(full.id))?.length, MAX_NOTE_TEXT - 3);
  assert.equal(await addBox(newNoteId(), 'gone'), null);
});

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const MAIN = 'modules/erevos-widget/android/src/main/';
const kt = read(`${MAIN}java/expo/modules/erevoswidget/NoteListWidget.kt`);

test('the manifest, the resources and the Kotlin name the same; only the widget itself tells of a tick', () => {
  const manifest = read(`${MAIN}AndroidManifest.xml`);
  assert.match(manifest, /erevoswidget\.NoteListWidget"[\s\S]*?APPWIDGET_UPDATE[\s\S]*?@xml\/erevos_list_widget_info/);
  assert.match(manifest, /erevoswidget\.NoteListTick"\s+android:exported="false"/);
  const layouts = read(`${MAIN}res/layout/erevos_list_widget.xml`) + read(`${MAIN}res/layout/erevos_list_widget_row.xml`);
  for (const [, id] of kt.matchAll(/R\.id\.(\w+)/g)) assert.ok(layouts.includes(`@+id/${id}"`), id);
  const info = read(`${MAIN}res/xml/erevos_list_widget_info.xml`);
  assert.match(info, /updatePeriodMillis="0"/);
  for (const [, name] of (kt + layouts + info).matchAll(/(?:R\.drawable\.|@drawable\/)(\w+)/g)) assert.ok(existsSync(new URL(`../${MAIN}res/drawable/${name}.xml`, import.meta.url)), name);
  for (const lang of ['', '-de', '-el', '-es', '-fr', '-it', '-pt']) {
    for (const name of ['name', 'description']) assert.match(read(`${MAIN}res/values${lang}/strings.xml`), new RegExp(`name="erevos_list_widget_${name}">[^<]+<`), lang + name);
  }
  // A press is this app's alone, and its intent cannot be changed.
  assert.match(kt, /PendingIntent\.getBroadcast\([^\n]*FLAG_IMMUTABLE/);
});

test('with none there it names the choice of the menu as the menu does, in every language', async () => {
  for (const lang of ['el', 'de', 'es', 'fr', 'it', 'pt', 'sh']) {
    const words = /'On the home screen': '([^']+)'/.exec(read(`i18n/${lang}/settings.ts`))?.[1] ?? '';
    const said = new RegExp(`"${lang}" -> "([^"]+)"`).exec(kt)?.[1] ?? '';
    assert.ok(words && said, lang);
    assert.ok(said.includes(words), `${lang}: ${words} / ${said}`);
  }
});

test('wiped with everything else: what is kept of it, and what the launcher still shows', () => {
  const panic = read('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/Panic.kt');
  const prefs = /PREFS = "([^"]+)"/.exec(kt)?.[1];
  assert.ok(prefs && panic.includes(`getSharedPreferences("${prefs}", Context.MODE_PRIVATE).edit().clear().commit()`));
  assert.match(panic, /LIST_WIDGET = "expo\.modules\.erevoswidget\.NoteListWidget"/);
  assert.ok(existsSync(new URL(`../${MAIN}res/layout/${/getIdentifier\("(\w+)", "layout"/.exec(panic)?.[1]}.xml`, import.meta.url)));
  // With the keys, so at once, whoever asks for the wipe.
  assert.match(panic.slice(panic.indexOf('fun keysGone(')), /^[\s\S]*?runCatching \{ noteOffHome\(context\) \}\n\s+return gone/);
});

test('asked first: the menu opens the question, and only its yes puts it there', () => {
  const chat = read('components/myself-chat.tsx');
  assert.equal(chat.match(/putOnHome\(/g)?.length, 1);
  assert.match(chat, /<HomeAsk /);
  assert.match(read('app/_layout.tsx'), /Platform\.OS === 'android' \? \[startLater\(1, startNoteWidget\)\]/);
});
