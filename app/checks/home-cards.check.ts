// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home screen as a stack of cards: which ones, in what order and how each looks are kept with the
// space's list of chats, sealed; what is gone takes its card along; a hidden chat is never on one nor
// offered; and nothing of a Collection that asks for its password is read for it.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { CARD_PAINT } from '../lib/card-face';
import { changeHome, chatListOf, deleteFolder, dropChat, homeCardsOf, makeFolder, renameFolder, setHomeShows, type ChatListPlace } from '../lib/chat-list';
import { randomBytes } from '../lib/crypto';
import { addCard, cardKey, changeCard, checkedCards, colourOf, dropCard, FIRST_CARDS, HOME_COLOURS, HOME_KINDS, MAX_HOME_CARDS, moveCard, splitUnread, stepPlace, ticketOrder, unreadApart, type HomeCard } from '../lib/home-cards';
import { contactApart, sendFromCard } from '../lib/home-chat';
import { cardsThere, homeNow, rowOfChat, setHomeNow } from '../lib/home-rows';
import type { InboxRow } from '../lib/inbox';
import { addPersonWay } from '../lib/person-thread';
import { addOwnPersonWays } from '../lib/person-ways';
import { checkedChatList } from '../lock/chat-list-data';
import { hiddenHolder } from '../lock/sealed-file';
import { contrast, mixHex } from '../theme/colors';
import { files } from './files-memory';

void files;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const keys = (cards: readonly HomeCard[]) => cards.map(cardKey);

test('the list stays the home screen until the stack is chosen, and it starts with three cards', () => {
  assert.match(read('theme/look.ts'), /homeView: 'list',/);
  assert.match(read('theme/look.ts'), /homeView: pick\(HOME_VIEWS, o\.homeView, 'list'\)/);
  assert.deepEqual(keys(FIRST_CARDS), ['unread', 'calendar', 'myself']);
  assert.equal(homeCardsOf(null), FIRST_CARDS);
});

test('kept cards are read back whole; of the wrong shape, twice, or of a later Erevos, they are left out', () => {
  assert.equal(checkedCards(undefined), undefined);
  assert.equal(checkedCards('x'), undefined);
  assert.deepEqual(checkedCards([]), []);
  assert.deepEqual(
    checkedCards([{ kind: 'unread', of: 'x', colour: 'wine', open: true, quiet: true }, { kind: 'unread' }, { kind: 'chat' }, { kind: 'chat', of: 'a', colour: 'sky', open: 1 }, { kind: 'later' }, null, 7]),
    [{ kind: 'unread', colour: 'wine', open: true, quiet: true }, { kind: 'chat', of: 'a' }],
  );
  assert.equal(checkedCards(Array.from({ length: 99 }, (_, i) => ({ kind: 'chat', of: `c${i}` })))?.length, MAX_HOME_CARDS);
  // A list with none chosen is kept as before, with no word of them.
  assert.deepEqual(checkedChatList({ pinned: [], archived: [] }), { pinned: [], archived: [] });
  assert.equal(checkedChatList({ pinned: [], archived: [], homeShows: 'yes' }).homeShows, undefined);
});

test('a card is added once, moved, changed and taken away; one step passes by those that do not show', () => {
  const cards = splitUnread(FIRST_CARDS, true, ['erevos', 'matrix']);
  assert.deepEqual(keys(cards), ['net|erevos', 'net|matrix', 'calendar', 'myself']);
  assert.equal(unreadApart(cards), true);
  assert.deepEqual(keys(splitUnread(moveCard(cards, 'calendar', 0), false, [])), ['calendar', 'unread', 'myself']);
  // With no network on there is nothing to part.
  assert.deepEqual(keys(splitUnread(FIRST_CARDS, true, [])), keys(FIRST_CARDS));
  assert.equal(addCard(cards, { kind: 'calendar' }), null);
  const full = Array.from({ length: MAX_HOME_CARDS }, (_, i): HomeCard => ({ kind: 'chat', of: `c${i}` }));
  assert.equal(addCard(full, { kind: 'calendar' }), null);
  assert.deepEqual(keys(moveCard(cards, 'myself', 0)), ['myself', 'net|erevos', 'net|matrix', 'calendar']);
  assert.deepEqual(keys(moveCard(cards, 'gone', 0)), keys(cards));
  // The Matrix card shows nothing now: Calendar goes up past it, over Erevos.
  const shown = ['net|erevos', 'calendar', 'myself'];
  assert.equal(stepPlace(cards, shown, 'calendar', -1), 0);
  assert.equal(stepPlace(cards, shown, 'net|erevos', -1), null);
  assert.equal(stepPlace(cards, shown, 'myself', 1), null);
  assert.equal(stepPlace(cards, shown, 'net|matrix', 1), null);
  const dressed = changeCard(cards, 'calendar', { colour: 'pink', open: true });
  assert.deepEqual(dressed[2], { kind: 'calendar', colour: 'pink', open: true });
  assert.deepEqual(changeCard(dressed, 'calendar', { colour: null, open: false })[2], { kind: 'calendar' });
  assert.deepEqual(keys(dropCard(cards, 'net|matrix')), ['net|erevos', 'calendar', 'myself']);
});

const space: ChatListPlace = { holder: 'space', space: 0, key: randomBytes(32) };

test('a chat that leaves (deleted, or moved to hidden chats) takes its card along, and a folder its own', async () => {
  await makeFolder(space, 'Work', 'a');
  await changeHome(space, (now) => [...now, { kind: 'chat', of: 'a' }, { kind: 'chat', of: 'b', quiet: true }, { kind: 'folder', of: 'Work', colour: 'navy' }]);
  await dropChat(space, 'a');
  assert.deepEqual(keys(homeCardsOf(await chatListOf(space))), ['unread', 'calendar', 'myself', 'chat|b', 'folder|Work']);
  await renameFolder(space, 0, 'Office');
  assert.deepEqual(homeCardsOf(await chatListOf(space)).at(-1), { kind: 'folder', of: 'Office', colour: 'navy' });
  await deleteFolder(space, 0);
  assert.deepEqual(keys(homeCardsOf(await chatListOf(space))), ['unread', 'calendar', 'myself', 'chat|b']);
  // One that is on a card alone, neither pinned nor in a folder, goes too.
  await dropChat(space, 'b');
  assert.deepEqual(keys(homeCardsOf(await chatListOf(space))), ['unread', 'calendar', 'myself']);
  // The place a chat moves from forgets it.
  assert.match(read('lib/chat-list.ts'), /withHome\(withFolders\(withUnread\(/);
  // A hidden place's own list has no cards of the space.
  assert.equal((await chatListOf({ holder: hiddenHolder(1), space: 0, key: space.key, pocket: 1 })).home, undefined);
});

test('two changes at once both hold, and one that changes nothing leaves the list as it was', async () => {
  await Promise.all([changeHome(space, (now) => addCard(now, { kind: 'music' })), changeHome(space, (now) => addCard(now, { kind: 'files' })), changeHome(space, () => null)]);
  assert.deepEqual(keys(homeCardsOf(await chatListOf(space))).slice(-2), ['music', 'files']);
  await setHomeShows(space, true);
  assert.equal((await chatListOf(space)).homeShows, true);
  await setHomeShows(space, false);
  assert.equal('homeShows' in (await chatListOf(space)), false);
});

test('a card of a chat joined to a person shows their row; a chat that is gone has none', () => {
  const row = (identity: string, parts?: string[]) => ({ identity, ...(parts ? { person: { rows: parts.map((id) => ({ identity: id })) } } : {}) }) as unknown as InboxRow;
  const rows = [row('a'), row('person:1', ['b', 'matrix:c'])];
  assert.equal(rowOfChat(rows, 'a')?.identity, 'a');
  assert.equal(rowOfChat(rows, 'matrix:c')?.identity, 'person:1');
  assert.equal(rowOfChat(rows, 'gone'), undefined);
});

test('the page opens on what can be a card, each there whether chosen or not, and home leads to it', () => {
  const page = read('app/home-cards.tsx');
  assert.match(page, /useState<'choose' \| 'order'>\('choose'\)/);
  // One chosen keeps its place in the list, with a tick, and a tap takes it off.
  assert.match(page, /SIMPLE\.filter\(\(one\) => one\.part === part\)\.map\(/);
  for (const part of ['chats', 'wall', 'myself', 'collection', 'phone']) assert.match(page, new RegExp(`view === 'choose' && sections\\.${part} \\? \\(`));
  // Under the stack, not only where it is empty.
  assert.match(read('components/home-stack.tsx'), /\) : null\}\s*\{\/\*[^]*?\*\/\}\s*<Button title=\{t\('Choose cards'\)\}/);
});

test('the tickets stand with the next one first, those of no day after it, the past ones last', () => {
  const now = 1_800_000_000_000;
  const H = 3_600_000;
  const at = (id: string, when: number | null) => ({ id, when });
  const order = ticketOrder([at('past', now - 48 * H), at('none', null), at('later', now + 90 * H), at('older', now - 90 * H), at('just', now - H), at('next', now + 2 * H)], now);
  assert.deepEqual(order.map((one) => one.id), ['just', 'next', 'later', 'none', 'past', 'older']);
});

test('all he listed is offered, a folder too where there is none yet', () => {
  const page = read('app/home-cards.tsx');
  for (const kind of ['starred', 'wall', 'calendar', 'pinned', 'reminders', 'photos', 'videos', 'music', 'files', 'radio', 'tv', 'immich', 'tickets', 'missed', 'favourites']) assert.match(page, new RegExp(`part: '[a-z]+', kind: '${kind}'`));
  for (const pick of ['chat', 'folder', 'channel', 'note', 'ticket', 'member']) assert.match(page, new RegExp(`setPicking\\('${pick}'\\)`));
  assert.doesNotMatch(page, /data\.folders\?\.length \? <AddRow/);
  assert.match(page, /makeFolder\(place, name\)/);
});

test('the wall and a channel go only where there is a wall, and a channel that is gone leaves no card behind', () => {
  const stack = read('lib/home-rows.ts');
  assert.match(stack, /if \(kind === 'wall'\) return channels !== null;/);
  assert.match(stack, /if \(kind === 'channel'\) return !!channels\?\.has\(of\);/);
  assert.match(read('components/home-card-kinds.tsx'), /canWallHere = [^\n]*modules\.has\('erevos'\) && canWall\(\) && linkedRole\(\) !== 'linked'/);
  // Back from the whole wall leads to the cards again.
  assert.match(read('app/index.tsx'), /const toCards = \(\) => \{\s*setWallChosen\(false\);/);
  assert.deepEqual(checkedCards([{ kind: 'wall' }, { kind: 'channel' }, { kind: 'channel', of: 'c1' }]), [{ kind: 'wall' }, { kind: 'channel', of: 'c1' }]);
});

test('the pinned note: one locked with its PIN shows nothing of its words, and one made quiet not its title', () => {
  const kinds = read('components/home-card-kinds.tsx');
  const card = kinds.slice(kinds.indexOf('export function PinnedCard'), kinds.indexOf('export function NoteCard'));
  assert.match(card, /pinnedNotes\(world\.notes/);
  assert.match(card, /\{top && !top\.pin \? <NoteWords note=\{top\} \/> : null\}/);
  assert.match(card, /top && !card\.quiet \? noteTitle\(top\) : KIND_NAMES\.pinned\(\)/);
  assert.match(card, /side=\{top && !top\.pin \? boxesLeft\(top\) : undefined\}/);
});

test('hidden chats are never offered nor said: the page chooses from the space\'s own rows alone', () => {
  const home = read('app/index.tsx');
  assert.match(home, /const allThere = useMemo\(\(\) => \(ordered \? \[\.\.\.ordered\.list, \.\.\.ordered\.archived, /);
  assert.match(home, /thereNow\.current = \{ rows: allThere, /);
  const shown = [read('app/home-cards.tsx'), read('components/home-stack.tsx'), read('components/home-card-kinds.tsx')].join('\n');
  for (const from of ['lock/hidden', 'hidden-', 'placeChats', 'unread-signs']) assert.equal(new RegExp(`from '[^']*${from}`).test(shown), false, from);
  assert.doesNotMatch(shown.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /[Hh]idden chats/);
});

test('a chat or a note with its own PIN shows its name alone, and opens where its PIN is asked', () => {
  const kinds = read('components/home-card-kinds.tsx');
  assert.match(kinds, /count=\{row\.locked \|\| row\.muted \? 0 : row\.unread\}/);
  assert.match(kinds, /locked=\{!!row\.locked\}/);
  assert.match(kinds, /onDoor=\{apart \? \(\) => world\.onOpen\(row\) : undefined\}/);
  assert.match(kinds, /locked=\{!!note\.pin\} side=\{note\.pin \? undefined :/);
  assert.match(kinds, /row\.locked \? t\('Locked with a PIN'\)/);
  assert.match(read('components/home-card-frame.tsx'), /const sideText = quiet \|\| locked \? '' : /);
  const chat = read('lib/home-chat.ts');
  assert.match(chat, /if \(part\.locked \|\| part\.invited\) return true;/);
  assert.match(chat, /export async function lastLines\([^)]*\)[^{]*\{\n\s+if \(opensApart\(row\)\) return \[\];/);
  assert.match(chat, /messages: way\.locked\(key\) \? \[\] : messages/);
});

test('nothing of a Collection that asks for its password is read for home, until its owner says so with that password', () => {
  const stack = read('components/home-stack.tsx');
  // Until it is known whether it asks, as if it did.
  assert.match(stack, /const \[asks, setAsks\] = useState\(true\);/);
  assert.match(stack, /useHomeCollection\(wanted && \(!asks \|\| !!data\.homeShows\), cards\)/);
  const kinds = read('components/home-card-kinds.tsx');
  assert.match(kinds, /if \(!on\) \{\n\s+setData\(null\);\n\s+return;/);
  // Shown, it keeps home out of screenshots, as the Collection's own screen.
  assert.match(kinds, /keepPrivate\('home', true\);/);
  assert.match(kinds, /keepPrivate\('home', false\);/);
  assert.match(kinds, /onCollectionMemoryDropped\(\(\) => thumbs\.clear\(\)\);/);
  const page = read('app/home-cards.tsx');
  assert.match(page, /const withCollection = \(run: \(\) => void\) => \(asks && !given \? setGate\(\(\) => run\) : run\(\)\);/);
  assert.match(page, /: withCollection\(\(\) => void setHomeShows\(place, true\)/);
  assert.match(page, /const readable = collectionOn && \(!asks \|\| given \|\| !!data\?\.homeShows\);/);
  assert.match(page, /setGiven\(false\);\n\s+setGate\(null\);/);
});

test('what is written on a card reads on each of its colours, its fainter words too', () => {
  const SOFT = Number(/export const SOFT = ([\d.]+);/.exec(read('components/home-card-frame.tsx'))?.[1]);
  assert.ok(SOFT > 0.5);
  for (const colour of HOME_COLOURS) {
    if (colour === 'plain') continue;
    const { ground, ink } = CARD_PAINT[colour];
    assert.ok(contrast(ground, ink) >= 4.5, colour);
    assert.ok(contrast(ground, mixHex(ground, ink, SOFT)) >= 4.5, `${colour} soft ${contrast(ground, mixHex(ground, ink, SOFT))}`);
  }
  for (const kind of HOME_KINDS) assert.ok((HOME_COLOURS as readonly string[]).includes(colourOf({ kind, of: 'x' })), kind);
});

test('home shows the stack only as itself: a search, a part, a folder, the archive, Clear view and the first home keep theirs', () => {
  const home = read('app/index.tsx');
  assert.match(home, /const stackChosen = !clear && look\.homeView === 'stack' && messagesOn;/);
  assert.match(home, /const stackHere = stackChosen && !wallOn && !allChats && show === 'all' && folder === null && !query\.trim\(\) && !findFilter\.kind && !archiveShown && everyRow\?\.length !== 0;/);
  // Back from the list to the cards, and a search over the list closes first.
  assert.match(home, /usePanelBack\(listOpened, toCards\);\n\s+usePanelBack\(searchShown, closeSearch\);/);
  // The one + held down asks for the PIN as Add a contact does, with nothing said.
  assert.match(home, /onPress=\{\(\) => setAdding\(true\)\}\n\s+onLongPress=\{askDoor\}\n\s+delayLongPress=\{DOOR_HOLD\}/);
});

test('a card of what is not there any more shows nothing: a chat that went, a folder, a channel, a note, a file', () => {
  const rows = [{ identity: 'a' }] as unknown as InboxRow[];
  const cards: HomeCard[] = [{ kind: 'chat', of: 'a' }, { kind: 'chat', of: 'gone' }, { kind: 'net', of: 'matrix' }, { kind: 'folder', of: 'Gone' }, { kind: 'channel', of: 'gone' }, { kind: 'note', of: 'gone' }, { kind: 'pass', of: 'gone' }, { kind: 'missed' }];
  const now = { rows, parts: ['erevos'], data: {}, notes: [], modules: new Set(['erevos', 'collection']), calls: false, channels: new Set<string>(), collection: new Set<string>() };
  assert.deepEqual(keys(cardsThere(cards, now)), ['chat|a']);
  // A Collection that is not read, as where it asks for its password, does not say that a card's file went.
  assert.deepEqual(keys(cardsThere(cards, { ...now, collection: null })), ['chat|a', 'pass|gone']);
});

test('a chat that must ask first never opens on its card: blocked screenshots, a request, a PIN, or not read yet', () => {
  assert.equal(contactApart({}), false);
  assert.equal(contactApart(undefined), true);
  assert.equal(contactApart({ shots: true }), true);
  assert.equal(contactApart({ request: {} }), true);
  assert.equal(contactApart({ locked: true }), true);
  assert.match(read('lib/home-chat.ts'), /return contactApart\(contact\);/);
});

test('a text that a network could not send stays on the card: it is never taken to the chat, where it waits already', async () => {
  const row = (more: Partial<InboxRow>) => ({ identity: 'a'.repeat(64), name: '', last: '', mine: false, mark: 0, at: 1, unread: 0, timer: 0, imported: false, avatar: null, sms: '', lastSms: false, ...more }) as InboxRow;
  const room = row({ identity: 'matrix:!r:x', network: 'matrix' });
  const waiting: string[] = [];
  let silent = true;
  addOwnPersonWays();
  const off = addPersonWay('matrix', {
    name: 'Matrix',
    history: async () => [],
    locked: () => false,
    // As lib/matrix.ts: what the server did not take is kept, to go again, and it says so too.
    send: async (_key, text) => {
      waiting.push(text);
      if (silent) throw new Error('No answer.');
    },
    open: () => undefined,
  });
  try {
    assert.equal(await sendFromCard(room, 'hello'), 'stays');
    silent = false;
    assert.equal(await sendFromCard(room, 'again'), 'sent');
    assert.deepEqual(waiting, ['hello', 'again']);
  } finally {
    off();
  }
  // Erevos's own, with no chats open: nothing was kept, so its own screen takes the words.
  assert.equal(await sendFromCard(row({}), 'hello'), 'there');
  // The card: only 'there' takes them along, and 'stays' leaves them in the field.
  const card = read('components/home-card-kinds.tsx');
  assert.match(card, /if \(came === 'stays'\) setNote\([^\n]+\n\s+else setDraft\(''\);\n\s+if \(came === 'there'\) \{\n\s+forwardTo\(/);
  assert.equal(card.match(/forwardTo\(/g)?.length, 1);
});

test('what home lent for choosing cards goes with it, and nothing of its calendars is kept past the space', () => {
  const first = setHomeNow(() => ({ rows: [], parts: [{ key: 'erevos', name: 'Erevos' }] }));
  const second = setHomeNow(() => ({ rows: [], parts: [] }));
  // An older home that goes after a new one came takes nothing of the new one's.
  first();
  assert.deepEqual(homeNow()?.parts, []);
  second();
  assert.equal(homeNow(), null);
  assert.match(read('app/index.tsx'), /useEffect\(\(\) => setHomeNow\(/);
  assert.match(read('lib/home-calendar.ts'), /onSpaceChange\(\(\) => \{\n\s+kept = null;/);
});
