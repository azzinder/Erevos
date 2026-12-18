// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// One person on every network (#141, lib/person-links.ts, components/other-networks.tsx): any chat
// joins any other, by hand only; joined to one of a person's chats, a chat is joined to all; parted,
// it takes along only what came with it, so a join undone gives back what was before.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { addedPersonChats, addPersonChats } from '../lib/person-chats';
import { accountOf, cardOwner, cardOwners, chatKey, joined, joinedTo, networkOf, parted, personOf } from '../lib/person-links';
import { isOtherRow, isOwner } from '../lock/contacts-data';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const E = 'a'.repeat(64);

test("a card's names, its Erevos contact's first; a chat's own name", () => {
  assert.deepEqual(cardOwners({ sealed: { id: 'a1b2c3d4' }, phone: { lookup: 'L' }, erevos: E }), [`erevos:${E}`, 'sealed:a1b2c3d4', 'phone:L']);
  assert.equal(cardOwner({ sealed: null, phone: { lookup: 'L' }, erevos: '' }), 'phone:L');
  assert.equal(cardOwner({ sealed: null, phone: null, erevos: '' }), '');
  assert.equal(chatKey({ identity: E }), `erevos:${E}`);
  assert.equal(chatKey({ identity: 'xmpp:a@b' }), 'xmpp:a@b');
  assert.equal(chatKey({ identity: 'telegram:123' }), 'telegram:123');
  assert.equal(chatKey({ identity: 'group:x' }), '');
  assert.equal(chatKey({ identity: E, sms: '+30' }), '');
  // An SMS conversation with one number joins (#248); a group's MMS does not.
  assert.equal(chatKey({ identity: 'sms:+3069', sms: '+3069' }), 'sms:+3069');
  assert.equal(chatKey({ identity: 'sms:+3069,+3070', sms: '+3069,+3070' }), '');
  assert.equal(chatKey({ identity: 'matrix:!r:s', invited: true }), '');
  assert.equal(networkOf('signal:+30'), 'signal');
  assert.equal(networkOf('sealed:a1b2c3d4'), '');
  assert.equal(accountOf('xmpp:a@b'), 'a@b');
  assert.equal(accountOf(`erevos:${E}`), '');
});

test('any chat joins any other; joined to one of a person, it is joined to all, whichever way round', () => {
  let links = joined([], ['telegram:1'], 'xmpp:a@b');
  links = joined(links, ['signal:+30'], `erevos:${E}`);
  // From the contact card (its Erevos contact first): the Signal chat comes along.
  links = joined(links, [`erevos:${E}`, 'sealed:a1b2c3d4'], 'xmpp:a@b');
  assert.deepEqual([...personOf(['telegram:1'], links)].sort(), [`erevos:${E}`, 'signal:+30', 'telegram:1', 'xmpp:a@b']);
  assert.deepEqual(joinedTo(['xmpp:a@b'], links).sort(), [`erevos:${E}`, 'signal:+30', 'telegram:1']);
  // Once only, and never to itself.
  assert.equal(joined(links, ['telegram:1'], 'signal:+30').length, links.length);
  assert.equal(joined(links, ['telegram:1'], 'telegram:1').length, links.length);
  // A card's other names find it too.
  assert.deepEqual(joinedTo(['sealed:a1b2c3d4'], joined([], ['sealed:a1b2c3d4'], 'matrix:!r:s')), ['matrix:!r:s']);
});

test("parted from a person, a chat takes along only what came with it; this side's joins stay", () => {
  // From telegram's screen: xmpp joined to it; from xmpp's own: erevos and signal.
  const links = [
    { owner: 'telegram:1', row: 'xmpp:a@b' },
    { owner: 'xmpp:a@b', row: `erevos:${E}` },
    { owner: 'xmpp:a@b', row: 'signal:+30' },
  ];
  const left = parted(links, ['telegram:1'], 'xmpp:a@b');
  assert.deepEqual(joinedTo(['telegram:1'], left), []);
  assert.deepEqual(joinedTo(['xmpp:a@b'], left).sort(), [`erevos:${E}`, 'signal:+30']);
  // Joined from telegram's own screen, they stay with telegram when xmpp goes.
  const own = [
    { owner: 'telegram:1', row: 'xmpp:a@b' },
    { owner: 'telegram:1', row: `erevos:${E}` },
    { owner: 'xmpp:a@b', row: 'signal:+30' },
  ];
  const kept = parted(own, ['telegram:1'], 'xmpp:a@b');
  assert.deepEqual(joinedTo(['telegram:1'], kept), [`erevos:${E}`]);
  assert.deepEqual(joinedTo(['xmpp:a@b'], kept), ['signal:+30']);
  // Reached through another of this side, it goes on its own.
  const through = parted(own, ['telegram:1'], 'signal:+30');
  assert.deepEqual(joinedTo(['telegram:1'], through).sort(), [`erevos:${E}`, 'xmpp:a@b']);
  assert.deepEqual(parted([{ owner: 'telegram:1', row: 'xmpp:a@b' }], ['xmpp:a@b'], 'telegram:1'), []);
  assert.equal(parted(own, ['telegram:1'], 'telegram:1').length, own.length);
});

test("joining a chat already in another person, then undoing it, gives back both people as they were, from either side", () => {
  // Person B: telegram — signal. Person A: xmpp alone. Telegram joined to A from xmpp's screen.
  const before = joined([], ['telegram:1'], 'signal:+30');
  const fused = joined(before, ['xmpp:a@b'], 'telegram:1');
  assert.deepEqual([...personOf(['xmpp:a@b'], fused)].sort(), ['signal:+30', 'telegram:1', 'xmpp:a@b']);
  for (const [keys, key] of [
    [['xmpp:a@b'], 'telegram:1'],
    [['signal:+30'], 'xmpp:a@b'],
    [['telegram:1'], 'xmpp:a@b'],
  ] as const) {
    const back = parted(fused, keys, key);
    assert.deepEqual(back, before, `${keys[0]} parts ${key}`);
    assert.deepEqual(joinedTo(['xmpp:a@b'], back), []);
    assert.deepEqual(joinedTo(['telegram:1'], back), ['signal:+30']);
  }
  // The chooser says what comes along, and the page has something to say with nothing to join.
  const view = read('../components/other-networks.tsx');
  assert.match(view, /t\('Comes with: \{names\}'/);
  assert.match(view, /partPerson\(spacePlace\(\), keys, key, others \?\? \[\]\)/);
  assert.match(view, /return alone;/);
  assert.match(read('../app/person.tsx'), /alone=\{/);
});

test('the kept joins are read strictly, any network', () => {
  for (const key of ['sealed:a1b2c3d4', 'phone:L', `erevos:${E}`, 'xmpp:a@b', 'telegram:123', 'messenger:9']) assert.ok(isOwner(key), key);
  for (const key of ['', 'other', 'xmpp:', 'xmpp:a b', 'group:x', 'sealed:x', 5]) assert.ok(!isOwner(key), String(key));
  assert.ok(isOtherRow('session:05ab') && !isOtherRow('phone:L'));
  // An SMS conversation's number as the phone keeps it, with spaces (#248, his 152: a join of one was lost).
  assert.ok(isOwner('sms:+30 698 123 4567') && isOwner('sms:+306981234567'));
  assert.ok(!isOwner('sms: +30') && !isOwner('sms:a\nb'));
});

test("an edition's own networks add their chats; the card and the hold menu show them", () => {
  const stop = addPersonChats(() => [{ key: 'telegram:1', row: { identity: 'telegram:1', name: 'A', last: '', mine: false, mark: 0, at: 0, unread: 0, timer: 0, imported: false, avatar: null, sms: '', lastSms: false }, network: 'Telegram' }]);
  assert.deepEqual(addedPersonChats().map((c) => c.key), ['telegram:1']);
  stop();
  assert.deepEqual(addedPersonChats(), []);
  assert.match(read('../app/contact-card.tsx'), /<OtherNetworksCard keys=\{cardOwners\(card\)\} onWays=\{setJoinedWays\} own=\{ownWays\} \/>/);
  const actions = read('../components/chat-actions.tsx');
  assert.match(actions, /const key = chatKey\(row\);\n\s+if \(key && onSamePerson && EDITION === 'plus' && place\.pocket === undefined && !row\.locked\)/);
  assert.match(read('../app/index.tsx'), /onSamePerson=\{\(key, name\) => router\.push\(`\/person\?key=\$\{encodeURIComponent\(key\)\}/);
  const view = read('../components/other-networks.tsx');
  assert.match(view, /const added = addedPersonChats\(\);/);
  assert.match(view, /const nothing = rows\.length === 0 && added\.length === 0 && joinedTo\(keys, others\)\.length === 0;\n\s+if \(nothing && !own\?\.length\) return alone;/);
  assert.match(view, /joinPerson\(spacePlace\(\), keys, key\)/);
  assert.match(read('../lib/sealed-contacts.ts'), /others: joined\(data\.others, keys, other\)\.slice\(-MAX_LINKS\)/);
});
