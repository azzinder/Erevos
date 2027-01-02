// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// People told apart in an XMPP channel by the id the room gives them (XEP-0421,
// lib/xmpp-people.ts), against the small server of checks/xmpp-server.ts: whoever takes a name that
// was let go cannot change or take back what was written under it, a person keeps what is theirs
// under a new name, ours are ours under any name, and an id a member wrote themselves, or in a room
// that gives none, counts for nothing.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { changeXmppText, reactXmpp, retractXmpp, sendXmppText } from '../lib/xmpp';
import { reactor, wroteIt } from '../lib/xmpp-actions';
import { joinXmppGroup } from '../lib/xmpp-muc';
import { nameNotes, NS_OCCUPANT, occupantOf, personKey } from '../lib/xmpp-people';
import { el } from '../lib/xmpp-xml';
import { DOMAIN, MUC, person, Server, settle, type Room } from './xmpp-server';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built) && typeof (createRequire(import.meta.url)(built.pathname) as Record<string, unknown>).xmpp === 'function';

before(() => {
  if (!coreReady) return;
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, fn]) => [name, async (...args: never[]) => fn(...args)])) as unknown as Core);
});
after(() => setCore(null));

test('a room\'s id for someone counts only where the room gives them, once, and not too long', () => {
  const said = (...ids: string[]) => el('message', {}, ...ids.map((id) => el('occupant-id', { xmlns: NS_OCCUPANT, id })));
  assert.equal(occupantOf(said('a'), true), 'a');
  assert.equal(occupantOf(said('a'), undefined), undefined);
  assert.equal(occupantOf(said('a', 'b'), true), undefined);
  assert.equal(occupantOf(said(''), true), undefined);
  assert.equal(occupantOf(said('x'.repeat(257)), true), undefined);
  assert.equal(occupantOf(said(), true), undefined);
});

test('who wrote a message is told by the address, then the id, and by the name only where there is none', () => {
  const message = { id: '1', mine: false, text: '', by: 'kit' };
  assert.ok(wroteIt(message, { mine: false, nick: 'kit', oid: 'k' }, true));
  assert.ok(wroteIt({ ...message, oid: 'k' }, { mine: false, nick: 'cat', oid: 'k' }, true));
  assert.ok(!wroteIt({ ...message, oid: 'k' }, { mine: false, nick: 'kit', oid: 'z' }, true));
  assert.ok(!wroteIt({ ...message, oid: 'k' }, { mine: false, nick: 'kit' }, true));
  assert.ok(wroteIt({ ...message, oid: 'k', who: 'kit@x' }, { mine: false, nick: 'kit', oid: 'z', who: 'kit@x' }, true));
  assert.equal(personKey({ by: 'kit', oid: 'k', who: 'kit@x' }), 'kit@x');
  assert.equal(personKey({ by: 'kit', oid: 'k' }), 'k');
  assert.equal(personKey({ by: 'kit' }), 'kit');
  assert.deepEqual([reactor({ mine: false, nick: 'kit' }), reactor({ mine: false, nick: 'kit', oid: 'k' }), reactor({ mine: false, nick: 'kit', oid: 'k', who: 'kit@x' })], ['/kit', '#k', 'kit@x']);
});

test('a name that changed is said once, and one that went to someone else each time', () => {
  const m = (id: string, by: string, oid?: string, mine = false) => ({ id, by, mine, ...(oid ? { oid } : {}) });
  const notes = (...all: ReturnType<typeof m>[]) => Object.fromEntries(nameNotes(all));
  assert.deepEqual(notes(m('1', 'kit', 'k'), m('2', 'kit', 'k'), m('3', 'cat', 'k'), m('4', 'cat', 'k'), m('5', 'kit', 'k')), { 3: { before: 'kit' } });
  assert.deepEqual(notes(m('1', 'kit', 'k'), m('2', 'kit', 'z'), m('3', 'kit', 'z'), m('4', 'kit', 'k')), { 2: 'other', 4: 'other' });
  // Where nobody is told apart, and for ours, nothing is said.
  assert.deepEqual(notes(m('1', 'kit'), m('2', 'kit', 'k'), m('3', 'kit')), {});
  assert.deepEqual(notes(m('1', 'me', 'a', true), m('2', 'us', 'a', true)), {});
});

test('in a channel, a name taken over gives no hold on what was written under it, and a new name keeps what is theirs', { skip: !coreReady }, async (t) => {
  const server = new Server();
  const ann = await person(server, 'ann');
  const ben = await person(server, 'ben');
  const eve = await person(server, 'eve');
  const people = [ann, ben, eve];
  t.after(() => people.forEach((p) => p.connection.close()));
  const lounge = `lounge@${MUC}`;
  const room: Room = { jid: lounge, locked: false, membersOnly: false, nonAnonymous: false, mam: true, ids: true, name: 'Lounge', affiliations: new Map(), occupants: new Map(), archive: [] };
  server.rooms.set(lounge, room);
  for (const p of people) await joinXmppGroup(p.state, p.connection, lounge);
  await settle(people);
  const here = (p: typeof ann) => p.state.chats[lounge].messages.map((m) => [m.by, m.deleted ? 'gone' : m.text, m.mine]);
  const named = (p: typeof ann, text: string) => p.state.chats[lounge].messages.find((m) => m.text === text)!;
  const rename = async (p: typeof ann, nick: string) => {
    await p.connection.send(el('presence', { to: `${lounge}/${nick}` }));
    await settle(people);
  };

  await sendXmppText(ben.state, ben.connection, lounge, 'mine to keep');
  await settle(people);
  await sendXmppText(ann.state, ann.connection, lounge, 'what of it?');
  await settle(people);
  await reactXmpp(ben.state, ben.connection, lounge, named(ben, 'what of it?').id, '👍');
  await settle(people);
  assert.equal(ann.state.chats[lounge].room?.me, 'ann-in-lounge');

  // Ben takes another name, and Eve the one he let go: as him she changes and takes back nothing.
  await rename(ben, 'benjamin');
  await rename(eve, 'ben');
  assert.equal(ben.state.chats[lounge].room?.nick, 'benjamin');
  const target = named(ann, 'mine to keep');
  const as = (...inside: Parameters<typeof el>[2][]) => eve.connection.send(el('message', { to: lounge, type: 'groupchat', id: `eve${Math.random()}` }, ...inside));
  await as(el('body', {}, 'changed by eve'), el('replace', { xmlns: 'urn:xmpp:message-correct:0', id: target.id }));
  await as(el('retract', { xmlns: 'urn:xmpp:message-retract:1', id: target.sid! }), el('body', {}, 'retracted'), el('occupant-id', { xmlns: NS_OCCUPANT, id: 'ben-in-lounge' }));
  await settle(people);
  assert.ok(!named(ann, 'mine to keep').deleted);
  assert.deepEqual(here(ann), [['ben', 'mine to keep', false], ['ann', 'what of it?', true], ['ben', 'changed by eve', false]]);
  // To Ben, what came under his old name is not his.
  assert.equal(named(ben, 'changed by eve').mine, false);
  assert.deepEqual([...nameNotes(ann.state.chats[lounge].messages).values()], ['other']);

  // Ben, under his new name, still reacts as himself, changes his words and takes them back.
  await reactXmpp(ben.state, ben.connection, lounge, named(ben, 'what of it?').id, '👍');
  await reactXmpp(ben.state, ben.connection, lounge, named(ben, 'what of it?').id, '❤️');
  await changeXmppText(ben.state, ben.connection, lounge, named(ben, 'mine to keep').id, 'mine, in new words');
  await settle(people);
  assert.deepEqual(named(ann, 'what of it?').reacted, { '#ben-in-lounge': ['❤️'] });
  assert.ok(named(ann, 'mine, in new words').edited);
  await retractXmpp(ben.state, ben.connection, lounge, named(ben, 'mine, in new words').id);
  await settle(people);
  assert.deepEqual(here(ann)[0], ['ben', 'gone', false]);

  // Ann's second device joins later: from the archive it knows which are hers, and which only bear a name of hers.
  await rename(ann, 'anna');
  await rename(eve, 'ann');
  await sendXmppText(eve.state, eve.connection, lounge, 'not ann');
  await settle(people);
  ann.connection.close();
  const ann2 = await person(server, 'ann');
  people.push(ann2);
  await settle(people);
  assert.equal(ann2.state.chats[lounge].room?.joined, true);
  assert.deepEqual([named(ann2, 'what of it?').mine, named(ann2, 'not ann').mine], [true, false]);
});

test('a room that gives no ids works by names, and an id written there by a member is not believed', { skip: !coreReady }, async (t) => {
  const server = new Server();
  const ann = await person(server, 'ann');
  const ben = await person(server, 'ben');
  t.after(() => [ann, ben].forEach((p) => p.connection.close()));
  const lounge = `lounge@${MUC}`;
  server.rooms.set(lounge, { jid: lounge, locked: false, membersOnly: false, nonAnonymous: false, mam: false, name: 'Lounge', affiliations: new Map(), occupants: new Map(), archive: [] });
  for (const p of [ann, ben]) await joinXmppGroup(p.state, p.connection, lounge);
  await settle([ann, ben]);
  await ben.connection.send(el('message', { to: lounge, type: 'groupchat', id: 'b1' }, el('body', {}, 'hello'), el('occupant-id', { xmlns: NS_OCCUPANT, id: 'made up' })));
  await settle([ann, ben]);
  const [message] = ann.state.chats[lounge].messages;
  assert.deepEqual([message.by, message.oid, message.mine], ['ben', undefined, false]);
  assert.equal(ann.state.chats[lounge].room?.ids, undefined);
  assert.equal(ann.state.jid, `ann@${DOMAIN}`);
});
