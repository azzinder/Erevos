// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Talk in Erevos, on a number or a contact (#302): which numbers offer it, who has one among the
// space's contacts, and what happens when it goes wrong: the server silent, the sheet closed or the
// space changed meanwhile, a second tap. And an invite by SMS that still waits is given again
// (lib/talk.ts, lib/sms-link.ts). What the screens do with it is read in their text.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { namedFor } from '../lib/edition';
import { SmsLink } from '../lib/sms-link';
import { Talk, talkable, whoHas, type TalkAsk, type TalkWorld } from '../lib/talk';
import { files } from './files-memory';

const person = (identity: string, name: string, phone = '') => ({ identity, name, phone }) as never as Awaited<ReturnType<TalkWorld['find']>>['people'][number];
const card = (erevos: string, ...numbers: string[]) => ({ erevos, phones: numbers.map((value) => ({ value, kind: 'mobile' })) }) as never as Parameters<typeof whoHas>[1][number];

const maria = person('aa', 'Μαρία', '+306900000001');
const nikos = person('bb', 'Νίκος');

/** A Talk with what it did written down; `over` changes what the phone or the server answers. */
function world(over: Partial<TalkWorld> = {}) {
  const did: string[] = [];
  const now = { space: {} as object | null, asked: null as TalkAsk | null };
  const talk = new Talk({
    space: () => now.space,
    find: async () => ({ theirs: [], people: [maria, nikos] }),
    invite: async (number, name) => (did.push(`invite ${number} ${name}`), 'LINK'),
    open: (identity, link) => did.push(`open ${identity}${link ? ` ${link}` : ''}`),
    write: (number, link) => void did.push(`write ${number} ${link}`),
    show: (asked) => void (now.asked = asked),
    failed: (error) => did.push(`failed ${(error as Error).message}`),
    ...over,
  });
  return { talk, did, now };
}

/** An answer that comes when told to. */
function later<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => ((resolve = yes), (reject = no)));
  return { promise, resolve, reject };
}

test('a phone number offers it; a name, a short number and a code do not', () => {
  for (const yes of ['+30 690 000 0001', '2101234567', '00306900000001']) assert.ok(talkable(yes), yes);
  for (const no of ['', '112', '19019', 'COSMOTE', 'Bank24', '*123#', '#31#6900000001', '2101234567,12', '2101234567;5']) assert.ok(!talkable(no), no);
});

test('who has the number: linked to it, or on the card of a contact with it, each once', () => {
  const people = [maria, nikos];
  assert.deepEqual(whoHas(['690 000 0001'], [], people), [maria]);
  assert.deepEqual(whoHas(['2101234567'], [card('bb', '+30 210 123 4567')], people), [nikos]);
  assert.deepEqual(whoHas(['6900000001'], [card('aa', '6900000001'), card('bb', '6900000001')], people), [maria, nikos]);
  // A card of no Erevos contact, and one of a contact that is no longer there, name no one.
  assert.deepEqual(whoHas(['2101234567'], [card('', '2101234567'), card('cc', '2101234567')], people), []);
  assert.deepEqual(whoHas(['6900000009'], [], people), []);
});

test('one has it: the chat opens, nothing is asked and no server is called', async () => {
  const { talk, did, now } = world({ find: async () => ({ theirs: [maria], people: [maria, nikos] }) });
  await talk.start(['6900000001'], 'Μαρία');
  assert.deepEqual(did, ['open aa']);
  assert.equal(now.asked, null);
});

test('more than one have it: the owner says who, and the number is linked to no one', async () => {
  const { talk, did, now } = world({ find: async () => ({ theirs: [maria, nikos], people: [maria, nikos] }) });
  await talk.start(['2101234567'], '');
  assert.deepEqual(did, []);
  assert.equal(now.asked?.theirs.length, 2);
  talk.pick('bb');
  talk.pick('aa');
  assert.deepEqual(did, ['open bb']);
  assert.equal(now.asked, null);
});

test('no one has it: an invite to the number chosen, or one of the chats made theirs', async () => {
  const { talk, did, now } = world();
  await talk.start(['6900000001', '112', '6900000002'], ' Άννα ');
  assert.deepEqual([now.asked?.name, now.asked?.numbers], ['Άννα', ['6900000001', '6900000002']]);
  talk.choose('112');
  assert.equal(now.asked?.number, '6900000001');
  talk.choose('6900000002');
  await talk.invite();
  assert.deepEqual(did, ['invite 6900000002 Άννα', 'write 6900000002 LINK']);
  assert.equal(now.asked, null);
  // With no name but the number, the invite takes none.
  await talk.start(['6900000003'], '');
  await talk.invite();
  assert.equal(did[2], 'invite 6900000003 ');
  await talk.start(['6900000004'], '');
  talk.pick('bb', true);
  assert.equal(did.at(-1), 'open bb 6900000004');
});

test('the chats cannot be read: it says so, and offers no invite', async () => {
  const { talk, did, now } = world({ find: async () => Promise.reject(new Error('unreadable')) });
  await talk.start(['6900000001'], '');
  assert.deepEqual(did, ['failed unreadable']);
  assert.equal(now.asked, null);
});

test('the server does not answer: the reason shows, no SMS opens, and a second try works', async () => {
  let up = false;
  const { talk, did, now } = world({ invite: async () => (up ? 'LINK' : Promise.reject(new Error('silent'))) });
  await talk.start(['6900000001'], '');
  await talk.invite();
  assert.equal((now.asked?.failed as Error).message, 'silent');
  assert.equal(now.asked?.making, false);
  assert.deepEqual(did, []);
  up = true;
  await talk.invite();
  assert.deepEqual(did, ['write 6900000001 LINK']);
});

test('the SMS cannot be opened: the sheet stays and says why', async () => {
  const { talk, now } = world({ write: async () => Promise.reject(new Error('no SMS app')) });
  await talk.start(['6900000001'], '');
  await talk.invite();
  assert.equal((now.asked?.failed as Error).message, 'no SMS app');
});

test('tapped twice, one invite is made; while it is, the number stays', async () => {
  const answer = later<string>();
  let asked = 0;
  const { talk, did, now } = world({ invite: () => (asked++, answer.promise) });
  await talk.start(['6900000001', '6900000002'], '');
  const first = talk.invite();
  await talk.invite();
  talk.choose('6900000002');
  assert.equal(now.asked?.number, '6900000001');
  answer.resolve('LINK');
  await first;
  assert.equal(asked, 1);
  assert.deepEqual(did, ['write 6900000001 LINK']);
});

test('the sheet closed while the server was silent: its late answer, or failure, opens nothing', async () => {
  for (const late of ['answers', 'fails'] as const) {
    const answer = later<string>();
    const { talk, did, now } = world({ invite: () => answer.promise });
    await talk.start(['6900000001'], '');
    const going = talk.invite();
    talk.close();
    if (late === 'answers') answer.resolve('LINK');
    else answer.reject(new Error('silent'));
    await going;
    assert.deepEqual(did, [], late);
    assert.equal(now.asked, null, late);
  }
});

test('the space closed or changed meanwhile: nothing of it opens in another', async () => {
  const found = later<Awaited<ReturnType<TalkWorld['find']>>>();
  const one = world({ find: () => found.promise });
  const finding = one.talk.start(['6900000001'], '');
  one.now.space = {};
  found.resolve({ theirs: [maria], people: [maria] });
  await finding;
  assert.deepEqual(one.did, []);

  const answer = later<string>();
  const two = world({ invite: () => answer.promise });
  await two.talk.start(['6900000001'], '');
  const going = two.talk.invite();
  two.now.space = null;
  answer.resolve('LINK');
  await going;
  assert.deepEqual(two.did, []);
  assert.equal(two.now.asked, null);

  const three = world();
  await three.talk.start(['6900000001'], '');
  three.now.space = {};
  three.talk.pick('aa', true);
  assert.deepEqual(three.did, []);
  three.now.space = null;
  await three.talk.start(['6900000001'], '');
  assert.equal(three.now.asked, null);
});

test('the sheet left open over a change of space makes no invite there', async () => {
  const { talk, did, now } = world();
  await talk.start(['6900000001'], '');
  now.space = {};
  await talk.invite();
  assert.deepEqual(did, []);
  assert.equal(now.asked, null);
});

test('a newer tap ends the one before, whichever is read first', async () => {
  const slow = later<Awaited<ReturnType<TalkWorld['find']>>>();
  let call = 0;
  const { talk, did } = world({ find: () => (call++ === 0 ? slow.promise : Promise.resolve({ theirs: [nikos], people: [] })) });
  const first = talk.start(['6900000001'], '');
  await talk.start(['6900000002'], '');
  slow.resolve({ theirs: [maria], people: [] });
  await first;
  assert.deepEqual(did, ['open bb']);
});

test('an invite by SMS that waits is found again for its number alone, after a restart too, until it is used or old', async () => {
  files.clear();
  const key = randomBytes(32);
  const link = await SmsLink.open(0, key);
  const secret = randomBytes(32);
  await link.textInvited('+306900000001', secret, 'ef'.repeat(32), 'Μαρία');
  const kept = await SmsLink.open(0, key);
  const found = kept.waitingTextInvite('690 000 0001', Date.now() - 1000);
  assert.equal(found?.code, 'ef'.repeat(32));
  assert.equal(kept.waitingTextInvite('6900000002', 0), null);
  assert.equal(kept.waitingTextInvite('6900000001', Date.now() + 1000), null);
  await kept.settleTextInvite(found!.secret, false);
  assert.equal(kept.waitingTextInvite('6900000001', 0), null);
});

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a locked Erevos, the SMS alone, a hidden chat and the contacts alone do not offer it', () => {
  assert.match(read('app/phone.tsx'), /const onTalk = !locked && canTalk\(\)/);
  assert.match(read('components/sms-actions.tsx'), /const chats = useLock\(\)\.only === null && canTalk\(\);/);
  assert.match(read('components/sms-actions.tsx'), /if \(one && chats && talkable\(one\)\)/);
  assert.match(read('app/contact-card.tsx'), /const talkNumbers = card\.erevos \|\| hidden \|\| contactsOnly \|\| !canTalk\(\) \? \[\]/);
  assert.match(read('lib/talk-open.ts'), /Platform\.OS === 'android' && EDITION !== 'lite' && moduleOn\('erevos'\)/);
  // Who has a number: the phone alone is asked.
  assert.doesNotMatch(read('lib/talk-open.ts'), /from '\.\/relay'|fetch\(/);
});

test('making an invite, the one that waits is asked for first, and two at once are one', () => {
  const text = read('lib/sms-relay.ts');
  const made = text.slice(text.indexOf('export function makeTextInvite'), text.indexOf('async function stillWaiting'));
  assert.match(made, /const now = making\.get\(key\);\s+if \(now\) return now;/);
  assert.match(made, /finally\(\(\) => making\.delete\(key\)\)/);
  assert.ok(made.indexOf('stillWaiting(link.waitingTextInvite(') < made.indexOf('shortInvite(number, name, TEXT_INVITE_DAYS)'));
});

test('Erevos+ says Erevos here too, as its guide does: in all the sheet says', () => {
  const said = [...read('components/talk-in-erevos.tsx').matchAll(/\bt\((['"])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]).filter((key) => key.includes('Erevos'));
  assert.ok(said.length >= 5, `${said.length}`);
  for (const key of ['Talk in Erevos', ...said]) assert.equal(namedFor(key, key, 'plus'), key);
});
