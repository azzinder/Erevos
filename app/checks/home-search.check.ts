// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home screen's search closes by itself (#225, lib/home-search.ts): as the home screen goes
// out of view, as its field loses the keyboard with nothing in it (not to its own controls), and
// as the password screen comes in front. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { filtersClosed, focusInside, searchEmpty, searchKept, SEARCH_CLOSES_AFTER_MS } from '../lib/home-search';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('a search has nothing in it with nothing typed but spaces and nothing chosen', () => {
  assert.equal(searchEmpty('', false), true);
  assert.equal(searchEmpty('   ', false), true);
  assert.equal(searchEmpty('a', false), false);
  assert.equal(searchEmpty(' ab ', false), false);
  // A kind, a chat or a person chosen finds messages with no word typed: not empty.
  assert.equal(searchEmpty('', true), false);
  assert.equal(searchEmpty('a', true), false);
});

test('closed, the search has no filters, and with none before they are the same ones', () => {
  const none = {};
  assert.equal(filtersClosed(none, false), none);
  const some = { kind: 'photo' };
  assert.deepEqual(filtersClosed(some, true), {});
  assert.notEqual(filtersClosed(some, true), some);
  // Long enough for the screen that opened to cover the home screen, short enough to be done before the way back.
  assert.ok(SEARCH_CLOSES_AFTER_MS >= 300 && SEARCH_CLOSES_AFTER_MS <= 1000);
});

test('the home screen closes its search as it goes out of view, after the screen that opened covers it', () => {
  const home = read('app/index.tsx');
  const leaves = home.match(/const searchCloses = useRef<ReturnType<typeof setTimeout> \| null>\(null\);\n  useFocusEffect\(\n    useCallback\(\(\) => \{([\s\S]*?)\}, \[\]\),\n  \);/);
  assert.ok(leaves, 'the focus effect that closes the search');
  const body = leaves[1];
  // Back in view: what waited to close it is let go.
  assert.match(body, /if \(searchCloses\.current\) clearTimeout\(searchCloses\.current\);\n\s+searchCloses\.current = null;\n\s+return \(\) => \{/);
  // Out of view: the words, the filters and the frame, a moment later.
  assert.match(body, /searchCloses\.current = setTimeout\(\(\) => \{\n\s+searchCloses\.current = null;\n\s+setQuery\(''\);\n\s+setFindFilter\(\(was\) => filtersClosed\(was, filtered\(was\)\)\);\n\s+setSearchOpen\(false\);\n\s+\}, SEARCH_CLOSES_AFTER_MS\);/);
  // The keyboard of the screen that opened is not put away for it.
  assert.doesNotMatch(body, /Keyboard\.dismiss/);
});

test('a search left with nothing in it closes as its field loses the keyboard, not when it has it again by then', () => {
  const home = read('app/index.tsx');
  assert.match(home, /onFocus=\{\(\) => \{\n\s+searchField\.current = true;\n\s+setSearchFocus\(true\);\n\s+\}\}/);
  assert.match(home, /onBlur=\{\(\) => \{\n\s+searchField\.current = false;\n\s+searchLeft\(\);\n\s+\}\}/);
  // One wait at a time, asked a moment later: kept, nothing goes; left, its filters go, and empty it closes.
  assert.match(
    home,
    /const searchLeft = useCallback\(\(\) => \{\n\s+if \(searchLeaves\.current\) clearTimeout\(searchLeaves\.current\);\n\s+searchLeaves\.current = setTimeout\(\(\) => \{\n\s+searchLeaves\.current = null;\n\s+\/\/[^\n]*\n\s+if \(searchKept\(searchField\.current, searchChoosing\.current, Platform\.OS === 'web' && focusInside\(searchFrame\.current\)\)\) return;\n\s+setSearchFocus\(false\);\n\s+if \(!searchEmpty\(searchHas\.current\.query, filtered\(searchHas\.current\.filter\)\)\) return;\n\s+setQuery\(''\);\n\s+setSearchOpen\(false\);\n\s+\}, 300\);\n\s+\}, \[\]\);/,
  );
  // What is in it is read as it is when the moment comes, not as it was when the keyboard left.
  assert.match(home, /searchHas\.current = \{ query, filter: findFilter \};/);
  // With something typed or chosen it stays: the frame shows while there is a word or a filter.
  assert.match(home, /const searchShown = messagesOn && \(searchOpen \|\| !!query \|\| finding\);/);
});

test('the keyboard gone to one of its own controls, or to a list of its filters, has not left the search', () => {
  assert.equal(searchKept(false, false, false), false);
  assert.equal(searchKept(true, false, false), true);
  assert.equal(searchKept(false, true, false), true);
  assert.equal(searchKept(false, false, true), true);
  // On a phone there is no page to ask: nothing is inside.
  const world = globalThis as { document?: unknown };
  const was = world.document;
  try {
    delete world.document;
    assert.equal(focusInside({ contains: () => true }), false);
    const chip = { name: 'chip' };
    const body = { name: 'body' };
    const frame = { contains: (other: unknown) => other === chip };
    // In a browser: on a chip of the frame, yes; on the page itself, elsewhere, or with no frame, no.
    world.document = { activeElement: chip, body };
    assert.equal(focusInside(frame), true);
    assert.equal(focusInside(null), false);
    assert.equal(focusInside({}), false);
    world.document = { activeElement: body, body };
    assert.equal(focusInside({ contains: () => true }), false);
    world.document = { activeElement: { name: 'other' }, body };
    assert.equal(focusInside(frame), false);
    world.document = { activeElement: null, body };
    assert.equal(focusInside(frame), false);
  } finally {
    if (was === undefined) delete world.document;
    else world.document = was;
  }
  const home = read('app/index.tsx');
  // The frame says the keyboard left any of its controls (it bubbles in a browser), and is asked again then.
  assert.match(home, /<View ref=\{searchFrame\} style=\{styles\.searchFrame\} onBlur=\{searchLeft\}>/);
  assert.match(home, /<TextInput\n\s+ref=\{searchInput\}\n\s+autoFocus/);
  // The lists of «In which chat» and «From whom» say when they open and close.
  assert.match(home, /<SearchFilters filter=\{findFilter\} onChange=\{setFindFilter\} chats=\{findChats\} people=\{findPeople\} onChoosing=\{searchChose\} \/>/);
  assert.match(
    home,
    /const searchChose = useCallback\(\n\s+\(open: boolean\) => \{\n\s+searchChoosing\.current = open;\n\s+if \(open\) return;\n\s+if \(searchEmpty\(searchHas\.current\.query, filtered\(searchHas\.current\.filter\)\)\) searchInput\.current\?\.focus\(\);\n\s+searchLeft\(\);\n\s+\},\n\s+\[searchLeft\],\n\s+\);/,
  );
  const filters = read('components/search-filters.tsx');
  assert.match(filters, /const listOpen = choosing !== null;\n\s+useEffect\(\(\) => \{\n\s+if \(!listOpen\) return;\n\s+tell\.current\?\.\(true\);\n\s+return \(\) => tell\.current\?\.\(false\);\n\s+\}, \[listOpen\]\);/);
});

test('as the password screen comes in front, the search closes and empties, and the PIN asked by New chat held down goes', () => {
  const home = read('app/index.tsx');
  assert.match(
    home,
    /const closeAtLock = \(\) => \{\n\s+setQuery\(''\);\n\s+setFindFilter\(\(was\) => filtersClosed\(was, filtered\(was\)\)\);\n\s+setSearchFocus\(false\);\n\s+setSearchOpen\(false\);\n\s+closeDoor\(\);\n\s+\};/,
  );
  assert.match(home, /const closeDoor = \(\) => \{\n\s+setDoor\(false\);\n\s+setDoorPin\(''\);\n\s+\};/);
  // Only while one of them is there, from a child of its own: the home screen does not read the
  // password screen's coming and going itself, so it is not drawn again for it (#220).
  assert.match(home, /\{searchShown \|\| door \? <AtLock run=\{closeAtLock\} \/> : null\}/);
  assert.doesNotMatch(home, /useContext\(BehindLock\)|BehindLock\b/);
  const behind = read('components/behind-lock.tsx');
  assert.match(
    behind,
    /export function AtLock\(\{ run \}: \{ run: \(\) => void \}\) \{\n\s+const behind = useContext\(BehindLock\);\n\s+const latest = useRef\(run\);\n\s+latest\.current = run;\n\s+useEffect\(\(\) => \{\n\s+if \(behind\) latest\.current\(\);\n\s+\}, \[behind\]\);\n\s+return null;\n\}/,
  );
});

test('the guide says in every language that the search closes by itself', () => {
  const said: Record<string, string> = {
    en: 'It closes by itself too: when a chat it found or any other screen opens over the home screen, when you leave its field with nothing in it, and when Erevos locks.',
    el: 'Κλείνει και μόνη της: όταν ανοίξει πάνω από την αρχική οθόνη μια συνομιλία που βρήκε ή οποιαδήποτε άλλη οθόνη, όταν αφήσεις το πεδίο της άδειο, και όταν κλειδώσει το Erevos.',
    de: 'Sie schließt sich auch von selbst: wenn ein gefundener Chat oder ein anderer Bildschirm über dem Startbildschirm aufgeht, wenn du ihr Feld leer verlässt, und wenn Erevos sperrt.',
    es: 'También se cierra sola: cuando un chat que encontró o cualquier otra pantalla se abre sobre la pantalla de inicio, cuando dejas su campo vacío y cuando Erevos se bloquea.',
    fr: 'Elle se ferme aussi toute seule : quand une discussion trouvée ou un autre écran s’ouvre par-dessus l’écran d’accueil, quand tu quittes son champ vide, et quand Erevos se verrouille.',
    it: 'Si chiude anche da sola: quando una chat trovata o un’altra schermata si apre sopra la schermata principale, quando lasci il suo campo vuoto, e quando Erevos si blocca.',
    pt: 'Ela também fecha sozinha: quando uma conversa encontrada ou qualquer outra tela abre por cima da tela inicial, quando você deixa o campo dela vazio, e quando o Erevos bloqueia.',
    sh: 'Zatvara se i sama: kad se preko početnog ekrana otvori razgovor koji je našla ili bilo koji drugi ekran, kad njeno polje ostavite prazno, i kad se Erevos zaključa.',
  };
  for (const [lang, words] of Object.entries(said)) {
    const line = read(`guide/${lang}.ts`).split('\n').find((l) => l.includes('**✕**') && l.includes(words));
    assert.ok(line, lang);
  }
});
