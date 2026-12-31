// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// One chat per person (#245, lib/person-thread.ts): the chats joined to one person are one row of
// the home list, the newest, with its network's mark; their messages are one view, each with its
// network; what is written goes by the network of their last message. Chats joined to nobody stay
// as they are.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { HistoryMessage } from '../lib/chat-history';
import { showsIn, type InboxRow } from '../lib/inbox';
import type { Message } from '../lock/history';
import type { PersonWay } from '../lib/person-thread';
import { arrangeChats } from '../lib/chat-list';
import { deviceLine } from '../lib/call-lines';
import { setLang } from '../lib/i18n';
import { addPersonWay, defaultWay, erevosHistory, partsOf, viewKeys, personRows, personTimeline, personWay, personWords, type PersonMessage } from '../lib/person-thread';

const E = 'a'.repeat(64);
const row = (identity: string, at: number, more: Partial<InboxRow> = {}): InboxRow => ({
  identity,
  name: '',
  last: '',
  mine: false,
  mark: 0,
  at,
  unread: 0,
  timer: 0,
  imported: false,
  avatar: null,
  sms: '',
  lastSms: false,
  ...more,
});
const message = (id: string, at: number, mine: boolean): HistoryMessage => ({ id, at, mine, text: id });

test('joined chats are one row, the newest, with the unread of all; others stay', () => {
  const links = [{ owner: `erevos:${E}`, row: 'xmpp:maria@example.org' }, { owner: 'xmpp:maria@example.org', row: 'matrix:!room:example.org' }];
  const rows = [
    row(E, 10, { name: 'Maria', unread: 1 }),
    row('xmpp:maria@example.org', 30, { unread: 2, last: 'from XMPP' }),
    row('matrix:!room:example.org', 20, { unread: 3, pinned: true }),
    row('xmpp:other@example.org', 25),
    row('group:abc', 40),
  ];
  const out = personRows(rows, links);
  assert.deepEqual(out.map((r) => r.identity), ['group:abc', 'xmpp:maria@example.org', 'xmpp:other@example.org']);
  const maria = out[1];
  assert.equal(maria.name, 'Maria');
  assert.equal(maria.last, 'from XMPP');
  assert.equal(maria.unread, 6);
  assert.equal(maria.pinned, true);
  assert.deepEqual({ ...maria.person, rows: maria.person?.rows.map((r) => r.identity) }, { keys: ['xmpp:maria@example.org', 'matrix:!room:example.org', `erevos:${E}`], via: 'xmpp', rows: ['xmpp:maria@example.org', 'matrix:!room:example.org', E] });
  // What is done to the row is done to each of their chats.
  assert.deepEqual(partsOf(maria).map((r) => r.identity), ['xmpp:maria@example.org', 'matrix:!room:example.org', E]);
  assert.deepEqual(partsOf(out[0]).map((r) => r.identity), ['group:abc']);
  // Muted only while every chat of theirs is.
  assert.equal(maria.muted, false);
  assert.equal(personRows(rows.map((r) => ({ ...r, muted: true })), links)[1].muted, true);
  // A chat locked with a PIN of its own stays its own row, and is not counted in the person's.
  const locked = personRows([row(E, 10, { locked: true }), row('xmpp:maria@example.org', 30)], links);
  assert.deepEqual(locked.map((r) => [r.identity, !!r.person]), [['xmpp:maria@example.org', false], [E, false]]);
  // With no joins, nothing changes.
  assert.equal(personRows(rows, []), rows);
});

test('the one view is every chat oldest first, each with its network; the way is theirs last', () => {
  const timeline = personTimeline([
    { key: `erevos:${E}`, messages: [message('e1', 1, false), message('e2', 5, true)] },
    { key: 'xmpp:maria@example.org', messages: [message('x1', 3, false), { ...message('gone', 4, false), deleted: true }] },
  ]);
  assert.deepEqual(timeline.map((m) => `${m.id}/${m.via}`), ['e1/erevos', 'x1/xmpp', 'e2/erevos']);
  assert.equal(defaultWay(timeline, [`erevos:${E}`, 'xmpp:maria@example.org']), 'xmpp:maria@example.org');
  // A network that cannot send here is passed over; with nothing of theirs, our last; with nothing, the first.
  assert.equal(defaultWay(timeline, [`erevos:${E}`]), `erevos:${E}`);
  assert.equal(defaultWay(personTimeline([{ key: 'nostr:k', messages: [message('n', 1, true)] }]), ['matrix:!r', 'nostr:k']), 'nostr:k');
  assert.equal(defaultWay([], ['matrix:!r']), 'matrix:!r');
});

test('an edition adds a network of its own, and takes it away', () => {
  const way = { name: 'Other', history: async () => [], locked: () => false, open: () => undefined };
  const stop = addPersonWay('other', way);
  assert.equal(personWay('other'), way);
  stop();
  assert.equal(personWay('other'), null);
});

test('an Erevos contact\'s messages: theirs only, shown now, files by kind', () => {
  const m = (tag: string, at: number, more: Partial<Message> = {}): Message => ({ peer: `contact:${E}`, text: tag, mine: false, at, tag, ...more });
  const kept = [
    m('b', 2),
    m('a', 1, { mine: true }),
    m('gone', 1, { until: 5 }),
    m('later', 50),
    { ...m('other', 1), peer: 'contact:' + 'b'.repeat(64) },
    m('v', 3, { text: '', voice: { id: 'i', key: 'k', ms: 1200 } }),
  ];
  const out = erevosHistory(kept, E, 10);
  assert.deepEqual(out.map((x) => x.id), ['a', 'b', 'v']);
  assert.deepEqual(out[2].files, [{ kind: 'sound', name: '', voice: true, ms: 1200 }]);
});

test('#293: a call, a recording and a new device show in the app\'s language; what someone wrote stays', async () => {
  const kept = (text: string, more: Partial<Message> = {}): Message => ({ peer: `contact:${E}`, text, mine: false, at: 1, tag: text, ...more });
  const erevos = (message: Message): PersonMessage => ({ ...erevosHistory([message], E, 10)[0], key: `erevos:${E}`, via: 'erevos' });
  const by = (via: string, text: string): PersonMessage => ({ id: 'x', at: 1, mine: false, text, key: `${via}:k`, via });
  const recording = kept('📞 Call recording, 3:20', { voice: { id: 'i', key: 'k', ms: 200_000 } });
  await setLang('el');
  try {
    assert.equal(personWords(erevos(kept('📞 Voice call, 1:05'))), '📞 Φωνητική κλήση, 1:05');
    assert.doesNotMatch(personWords(erevos(kept('📞 Missed video call'))), /Missed|call/);
    assert.doesNotMatch(personWords(erevos(recording)), /Call recording/);
    assert.match(personWords(erevos(recording)), /3:20$/);
    for (const via of ['matrix', 'xmpp']) {
      assert.doesNotMatch(personWords(by(via, '📞 Voice call, 1:05')), /Voice call/);
      assert.doesNotMatch(personWords(by(via, deviceLine('new', 'Maria'))), /New device/);
    }
    // A network whose chat keeps no such lines shows what was written.
    for (const via of ['sms', 'nostr', 'telegram']) assert.equal(personWords(by(via, '📞 Voice call, 1:05')), '📞 Voice call, 1:05');
    assert.equal(personWords(erevos(kept('Voice call, 1:05'))), 'Voice call, 1:05');
    // With no words, what it is.
    assert.notEqual(personWords(erevos(kept('', { voice: { id: 'i', key: 'k', ms: 1200 } }))), '');
    assert.equal(personWords({ ...by('nostr', ''), files: [{ kind: 'file', name: 'a.pdf' }] }), 'a.pdf');
  } finally {
    await setLang('en');
  }
  assert.equal(personWords(erevos(kept('📞 Voice call, 1:05'))), '📞 Voice call, 1:05');
  assert.match(readFileSync(new URL('../app/person-chat.tsx', import.meta.url), 'utf8'), /\{personWords\(m\)\}/);
});

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('home makes one row of a person, which opens the one view; its networks are Erevos\'s own', () => {
  const home = read('../app/index.tsx');
  assert.match(home, /all = personRows\(all, links\)/);
  assert.match(home, /if \(!split \|\| row\.invited \|\| row\.person\) return undefined;/);
  // Read with a space open only: with none, spacePlace throws.
  assert.match(home, /try \{\n\s+place = spacePlace\(\);\n\s+\} catch \{\n\s+return;/);
  const row = read('../components/chat-row.tsx');
  assert.match(row, /if \(row\.person && !hidden\) return `\/person-chat\?key=/);
  const ways = read('../lib/person-ways.ts');
  for (const network of ['erevos', 'matrix', 'xmpp', 'nostr']) assert.match(ways, new RegExp(`addPersonWay\\('${network}'`));
  const screen = read('../app/person-chat.tsx');
  assert.match(screen, /addOwnPersonWays\(\);/);
  assert.match(screen, /await through\.send\(way, words\);/);
  // A failed text keeps its words here, never handed to its chat too, where it may wait to go again.
  assert.doesNotMatch(screen, /catch \{[^}]*through\.open\(way, words\)/);
  assert.match(screen, /void spaceChats\(\)\.then\(/);
  // A person row's pin is all or none.
  assert.match(read('../components/chat-actions.tsx'), /for \(const one of changed\) await pinChat\(place!, one, pinned\);/);
  assert.match(screen, /viewKeys\(given, personOf\(\[given\], links\)\)/);
  for (const network of ['erevos', 'matrix', 'xmpp', 'nostr']) assert.match(ways, new RegExp(`addPersonWay\\('${network}'[\\s\\S]*?locked: [\\s\\S]*?send: `));
});

test('the one view leaves out a chat locked with its own PIN, and a network turned off', () => {
  const ways: Record<string, PersonWay> = {
    erevos: { name: 'Erevos', history: async () => [], locked: (key) => key === `erevos:${E}`, open: () => undefined },
    xmpp: { name: 'XMPP', history: async () => [], locked: () => false, open: () => undefined },
    matrix: { name: 'Matrix', history: async () => [], locked: () => false, on: () => false, open: () => undefined },
  };
  const person = [`erevos:${E}`, 'xmpp:maria@example.org', 'matrix:!room:example.org', 'telegram:1'];
  assert.deepEqual(viewKeys('xmpp:maria@example.org', person, (network) => ways[network] ?? null), ['xmpp:maria@example.org']);
  assert.deepEqual(viewKeys(`erevos:${E}`, person, (network) => ways[network] ?? null), ['xmpp:maria@example.org']);
});

test('a person\'s row is pinned or marked by any of their chats, archived only with all', () => {
  const links = [{ owner: `erevos:${E}`, row: 'xmpp:maria@example.org' }];
  const [maria] = personRows([row(E, 10), row('xmpp:maria@example.org', 30, { mine: true })], links);
  const empty = { pinned: [], archived: [], unread: [], folders: [] } as unknown as Parameters<typeof arrangeChats>[1];
  // Pinned by the older chat: still pinned once the newest came by the other network.
  assert.equal(arrangeChats([maria], { ...empty, pinned: [{ id: E, at: 1 }] }).list[0].pinned, true);
  // One of two archived: still in the list; both: archived, until one of theirs comes.
  assert.equal(arrangeChats([maria], { ...empty, archived: [{ id: E, at: 40 }] }).list.length, 1);
  assert.equal(arrangeChats([maria], { ...empty, archived: [{ id: E, at: 40 }, { id: 'xmpp:maria@example.org', at: 40 }] }).archived.length, 1);
  assert.equal(arrangeChats([maria], { ...empty, unread: [{ id: E, at: 40 }] }).list[0].marked, true);
});

test('row actions on a person\'s row reach each chat; delete and folders are not offered', () => {
  const actions = read('../components/chat-actions.tsx');
  assert.match(actions, /const idsOf = \(row: InboxRow\): string\[\] => \(row\.person \? row\.person\.rows\.filter\(\(part\) => !part\.sms\)\.map/);
  assert.match(actions, /const archived = ids\.every\(\(id\) => isArchived\(data, id\)\);/);
  assert.match(actions, /const parts = row\.person \? row\.person\.rows : \[row\];/);
  assert.match(actions, /!row\.locked && !row\.person && \(\(kind === 'contact'/);
  assert.match(actions, /!row\.sms && !row\.locked && !row\.person && place\.pocket === undefined/);
  const home = read('../app/index.tsx');
  assert.match(home, /for \(const part of partsOf\(item\)\) if \(!part\.sms\) void markUnread/);
  // Opened from home, each of their chats is read.
  assert.match(home, /void readRows\(toRead\(parts\)/);
  assert.match(read('../lib/read-all.ts'), /toRead\(toRead\(rows\)\.flatMap\(\(row\): ReadRow\[\] => row\.person\?\.rows \?\? \[row\]\)\)/);
});

test('#248: the joined chat looks like a chat, opens at the newest, and an SMS conversation joins any other', () => {
  const view = read('../app/person-chat.tsx');
  // The same list, days and bubbles as a network's chat, opening at its newest message.
  assert.match(view, /useNetworkList\(\{ opening, messages: timeline/);
  assert.match(view, /<NetworkListScreen/);
  assert.match(view, /<Composer/);
  assert.match(view, /newDayAt\(/);
  // Erevos+ adds its ways right after Erevos's own.
  assert.match(view, /addOwnPersonWays\(\);/);
  assert.match(read('../lib/person-ways.ts'), /addPersonWay\('sms', \{/);
  assert.match(read('../components/other-networks.tsx'), /smsRows\(open\.space, open\.key\)/);
  // A person of an Erevos chat and an SMS one shows under both tabs.
  const sms = row('sms:+3069', 5, { sms: '+3069', lastSms: true });
  const erevos = row('a'.repeat(64), 9);
  const [joined] = personRows([erevos, sms], [{ owner: `erevos:${'a'.repeat(64)}`, row: 'sms:+3069' }]);
  assert.ok(joined?.person);
  assert.equal(showsIn(joined!, 'sms'), true);
  assert.equal(showsIn(joined!, 'erevos'), true);
  assert.equal(showsIn(joined!, 'matrix'), false);
});

test('#248 round 2: a PIN on an SMS conversation is read afresh; a person of SMS alone is not offered what does nothing', () => {
  const ways = read('../lib/person-ways.ts');
  // Read again before its messages are, and dropped as the last view closes.
  assert.match(ways, /await readSmsOwn\(\);\n\s+return smsLocked\(key\) \? \[\] : smsHistory/);
  assert.match(ways, /if \(smsRead\.size === 0\) smsOwn = null;/);
  // Heard from every network of theirs, so one left out until its PIN is read comes in.
  assert.match(read('../app/person-chat.tsx'), /const networksText = links && given \? \[\.\.\.new Set\(\[given, \.\.\.personOf\(\[given\], links\)\]\.map\(networkOf\)\)\]/);
  const home = read('../app/index.tsx');
  // Held down, a person's row is the person's, whichever chat moved last.
  assert.equal((home.match(/onLong=\{\(row\) => \(row\.sms && !row\.person \? setTarget\(/g) ?? []).length, 2);
  assert.match(home, /onUnread=\{place && !\(row\.sms && !row\.person\)/);
  const actions = read('../components/chat-actions.tsx');
  assert.match(actions, /const actsOn = !row\.person \|\| idsOf\(row\)\.length > 0;/);
  assert.match(actions, /if \(canNotifyChats && actsOn\)/);
  // Muted when each chat of theirs that can be is; an SMS part neither makes nor stops it.
  const sms = row('sms:+3069', 9, { sms: '+3069', lastSms: true });
  const erevos = row('b'.repeat(64), 5, { muted: true });
  const [joined] = personRows([erevos, sms], [{ owner: `erevos:${'b'.repeat(64)}`, row: 'sms:+3069' }]);
  assert.equal(joined?.muted, true);
  const [smsOnly] = personRows([sms, row('sms:+3070', 3, { sms: '+3070' })], [{ owner: 'sms:+3069', row: 'sms:+3070' }]);
  assert.equal(smsOnly?.muted, false);
});
