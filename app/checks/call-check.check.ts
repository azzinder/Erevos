// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Checking a contact far away by six pictures in a call (lib/call-check.ts): the same on both phones
// only when each holds the other's own key, chosen by neither, a no from either side enough; what is
// lost, late, said twice or cut short marks nobody; and such a mark is never one made in person.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, mock, test } from 'node:test';

import { Call } from '../lib/call';
import { CallCheck, CHECK_SEEN_MS, CHECK_WAIT_MS, checkCommit, checkHand, checkPictures, decodeCheck, MOST_CHECKS, onCallCheck, type CheckEnd, type CheckHand, type CheckKeys, type CheckSignal } from '../lib/call-check';
import { decodeCall, type CallSignal } from '../lib/call-signal';
import { contactLink, parseContact } from '../lib/contact-code';
import { setCore, type Core } from '../lib/core';
import { randomBytes, toHex } from '../lib/crypto';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { namedFor } from '../lib/edition';
import { helpersOf } from '../lib/help';
import { LinkedCalls } from '../lib/linked-calls';
import { spaceCalls } from '../lib/space-calls';
import { forgetSpaceChats, spaceChats } from '../lib/space-chats';
import { loadE2EData, saveE2EData } from '../lock/e2e-data';
import { setCurrentSpace } from '../lock/keys';
import { fakeRtc, FakeStream, FakeTrack } from './fake-rtc';
import { files } from './files-memory';
import './secure-memory';

const ID = '0123456789abcdef';
const key = () => toHex(randomBytes(32));
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const turns = async () => {
  for (let i = 0; i < 40; i++) await Promise.resolve();
};
const clock = () => mock.timers.enable({ apis: ['setTimeout'] });
afterEach(() => mock.timers.reset());

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const ready = existsSync(built);
if (ready) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
}

type Side = { check: CallCheck; sent: CheckSignal[]; marks: string[]; it: { live: boolean; takes: boolean; keys: CheckKeys | null; fail: boolean } };
function side(keys: CheckKeys | null, outgoing: boolean, noHand = false): Side {
  const sent: CheckSignal[] = [];
  const marks: string[] = [];
  const it = { live: true, takes: true, keys, fail: false };
  const hand: CheckHand = {
    keys: async () => it.keys,
    passed: async (pq) => {
      if (it.fail) throw new Error('No room.');
      marks.push(pq ? 'pq' : 'yes');
    },
    undone: async () => void marks.push('off'),
  };
  const check = new CallCheck({ id: ID, outgoing, say: (s) => void sent.push(s as CheckSignal), changed: () => undefined, live: () => it.live, takes: () => it.takes, hand: noHand ? undefined : hand });
  return { check, sent, marks, it };
}

const PQ = [randomBytes(1952), randomBytes(1952)] as const;
/** Two sides, `a` the one that called; `between`: someone in between gave each a key of its own. */
function pair({ between = false, pqA = false, pqB = false, pqBetween = false } = {}) {
  const [alice, bob] = [key(), key()];
  const keys = (own: string, theirs: string, n: 0 | 1, pq: boolean): CheckKeys => ({ own, theirs: between ? key() : theirs, ownPq: pq ? PQ[n] : null, theirPq: pq ? (pqBetween ? randomBytes(1952) : PQ[1 - n]!) : null });
  const a = side(keys(alice, bob, 0, pqA), true);
  const b = side(keys(bob, alice, 1, pqB), false);
  const at = { a: 0, b: 0 };
  /** What each said reaches the other, as it is read; `lose` what does not, `twice` all of it again. */
  const pass = async (lose: (s: CheckSignal) => boolean = () => false, twice = false) => {
    await turns();
    for (let i = 0; i < 6; i++) {
      for (const [from, to, n] of [[a, b, 'a'], [b, a, 'b']] as const)
        for (; at[n] < from.sent.length; at[n]++) {
          const words = JSON.parse(JSON.stringify(from.sent[at[n]]));
          if (lose(words)) continue;
          for (let k = 0; k < (twice ? 2 : 1); k++) {
            to.check.receive(decodeCall(words) as CheckSignal);
            await turns();
          }
        }
    }
  };
  const look = async () => {
    mock.timers.tick(CHECK_SEEN_MS);
    await turns();
  };
  return { a, b, pass, look };
}
const begun = async (options: Parameters<typeof pair>[0] = {}, by: 'a' | 'b' = 'a') => {
  const two = pair(options);
  void two[by].check.ask();
  await two.pass();
  return two;
};

test('the same six pictures on both phones, whoever begins; each phone marks the other by its own owner’s word', async () => {
  clock();
  for (const by of ['a', 'b'] as const) {
    const { a, b, pass, look } = await begun({}, by);
    assert.equal(a.check.state, 'pictures');
    assert.equal(b.check.state, 'pictures');
    assert.equal(a.check.pictures.length, 6);
    assert.ok(a.check.pictures.every((n) => Number.isInteger(n) && n >= 0 && n < 64));
    assert.deepEqual(a.check.pictures, b.check.pictures);
    // A tap before they can have been read counts for nothing.
    a.check.answer(true);
    assert.equal(a.check.state, 'pictures');
    await look();
    a.check.answer(true);
    await pass();
    assert.deepEqual(a.marks, ['yes']);
    assert.deepEqual(b.marks, []);
    assert.equal(b.check.theirs, 'same');
    b.check.answer(true);
    await pass();
    assert.deepEqual(b.marks, ['yes']);
    assert.equal(a.check.state, 'same');
    // Once more in the same call: other pictures.
    const before = a.check.pictures;
    void a.check.ask();
    await pass();
    assert.deepEqual(a.check.pictures, b.check.pictures);
    assert.notDeepEqual(a.check.pictures, before);
  }
});

test('someone in between gave each phone a key of their own: the pictures differ, and passing our words on as they are helps them not', async () => {
  clock();
  for (let n = 0; n < 20; n++) {
    const { a, b } = await begun({ between: true });
    assert.equal(a.check.state, 'pictures');
    assert.notDeepEqual(a.check.pictures, b.check.pictures);
  }
});

test('the ML-DSA keys are in them when both phones hold both, and said so; when one does not, they are not', async () => {
  clock();
  const both = await begun({ pqA: true, pqB: true });
  assert.deepEqual(both.a.check.pictures, both.b.check.pictures);
  await both.look();
  both.a.check.answer(true);
  both.b.check.answer(true);
  await turns();
  assert.deepEqual([both.a.marks, both.b.marks], [['pq'], ['pq']]);
  // Another ML-DSA key than theirs, with the same identity keys: seen.
  const other = await begun({ pqA: true, pqB: true, pqBetween: true });
  assert.notDeepEqual(other.a.check.pictures, other.b.check.pictures);
  for (const options of [{ pqA: true }, { pqB: true }]) {
    const one = await begun(options);
    assert.deepEqual(one.a.check.pictures, one.b.check.pictures);
    await one.look();
    one.a.check.answer(true);
    await turns();
    assert.deepEqual(one.a.marks, ['yes']);
  }
  // Said to hold them or not is in the pictures: nobody can take the keys out unseen.
  const end = (pq: boolean): CheckEnd => ({ identity: 'aa'.repeat(32), pqKey: PQ[0], part: 'bb'.repeat(32), pq });
  assert.notDeepEqual(checkPictures(ID, end(true), end(false)), checkPictures(ID, end(false), end(false)));
  assert.notEqual(checkCommit(ID, 'bb'.repeat(32), true), checkCommit(ID, 'bb'.repeat(32), false));
});

test('whoever began is held to its part: another one shows no pictures, and a part is opened once only', async () => {
  clock();
  const { a, b, pass } = pair();
  void a.check.ask();
  await pass((s) => s.do === 'open');
  const c = a.sent[0]!.c;
  b.check.receive({ id: ID, kind: 'check', do: 'open', c, r: key() });
  assert.equal(b.check.state, 'failed');
  assert.equal(b.check.failed, 'wrong');
  assert.deepEqual(b.check.pictures, []);
  // A second part of theirs, now that ours is known: not taken.
  const shown = a.check.pictures;
  a.check.receive({ id: ID, kind: 'check', do: 'share', c, r: key(), q: false });
  assert.deepEqual(a.check.pictures, shown);
  assert.equal(a.sent.filter((s) => s.do === 'open').length, 1);
  // The part was not said before theirs came.
  assert.deepEqual(a.sent.slice(0, 2).map((s) => s.do), ['ask', 'open']);
  assert.ok(!('r' in a.sent[0]!));
});

test('a no from either side is enough, whenever it comes, and takes back what this phone marked', async () => {
  clock();
  // Ours first, theirs after it.
  const one = await begun();
  await one.look();
  one.a.check.answer(true);
  await one.pass();
  one.a.check.close();
  assert.equal(one.a.check.hidden, true);
  one.b.check.answer(false);
  await one.pass();
  assert.deepEqual(one.a.marks, ['yes', 'off']);
  assert.equal(one.a.check.state, 'differ');
  assert.equal(one.a.check.hidden, false);
  assert.equal(one.b.check.state, 'differ');
  // A yes said after it changes nothing.
  one.a.check.receive({ id: ID, kind: 'check', do: 'same', c: one.a.sent[0]!.c });
  assert.equal(one.a.check.state, 'differ');
  // Theirs first: our yes is not waited for.
  const two = await begun();
  await two.look();
  two.b.check.answer(false);
  await two.pass();
  two.a.check.answer(true);
  await two.pass();
  assert.equal(two.a.check.state, 'differ');
  assert.ok(!two.a.marks.includes('yes'));
});

test('both begin at once: that of whoever called goes on, on both phones', async () => {
  clock();
  const { a, b, pass } = pair();
  void a.check.ask();
  void b.check.ask();
  await pass();
  assert.equal(a.check.state, 'pictures');
  assert.equal(b.check.state, 'pictures');
  assert.deepEqual(a.check.pictures, b.check.pictures);
  // Another asked while the pictures show is turned down, and they stay.
  const shown = b.check.pictures;
  b.check.receive({ id: ID, kind: 'check', do: 'ask', c: key(), q: false });
  await turns();
  assert.equal(b.sent.at(-1)!.do, 'no');
  assert.deepEqual(b.check.pictures, shown);
});

test('the server is silent: each word lost ends in words on both screens, marks nobody, and another try works', async () => {
  clock();
  for (const lost of ['ask', 'share', 'open'] as const) {
    const { a, b, pass, look } = pair();
    void a.check.ask();
    await pass((s) => s.do === lost);
    mock.timers.tick(CHECK_WAIT_MS);
    await pass();
    // With our last part lost ours shows them, and theirs says it came to nothing.
    assert.equal(a.check.state, 'failed', lost);
    assert.ok(b.check.state === 'failed' || lost === 'ask', lost);
    a.check.answer(true);
    b.check.answer(true);
    await pass();
    assert.deepEqual([a.marks, b.marks], [[], []]);
    void b.check.ask();
    await pass();
    await look();
    assert.deepEqual(a.check.pictures, b.check.pictures);
    a.check.answer(true);
    await turns();
    assert.deepEqual(a.marks, ['yes']);
  }
});

test('done twice: each word that comes again changes nothing, nor a tap', async () => {
  clock();
  const { a, b, pass, look } = pair();
  void a.check.ask();
  void a.check.ask();
  await pass(undefined, true);
  assert.deepEqual(a.sent.map((s) => s.do), ['ask', 'open']);
  assert.deepEqual(b.sent.map((s) => s.do), ['share']);
  assert.deepEqual(a.check.pictures, b.check.pictures);
  await look();
  a.check.answer(true);
  a.check.answer(true);
  a.check.answer(false);
  await pass(undefined, true);
  assert.deepEqual(a.marks, ['yes']);
  // The first word again, long after: no check begins by itself.
  b.check.answer(true);
  b.check.receive(a.sent[0]!);
  await turns();
  assert.equal(b.check.state, 'same');
});

test('interrupted: closed on either side, or the call over, with nothing marked and nothing left waiting', async () => {
  clock();
  const one = await begun();
  await one.look();
  one.b.check.close();
  await one.pass();
  assert.equal(one.b.check.state, 'no');
  assert.equal(one.a.check.state, 'failed');
  assert.equal(one.a.check.failed, 'there');
  // The call ends while the keys are read, while it waits, and while the pictures show.
  for (const when of ['keys', 'waits', 'pictures'] as const) {
    const two = pair();
    void two.a.check.ask();
    if (when !== 'keys') await turns();
    if (when === 'pictures') await two.pass();
    await two.look();
    two.a.check.drop();
    two.a.it.live = false;
    await turns();
    const said = two.a.sent.length;
    two.a.check.answer(true);
    mock.timers.tick(CHECK_WAIT_MS * 2);
    await turns();
    assert.equal(two.a.check.state, 'no', when);
    assert.equal(two.a.sent.length, said, when);
    assert.deepEqual(two.a.marks, [], when);
    assert.equal(two.a.check.canAsk, false);
  }
});

test('not where it cannot be: an older Erevos, a linked device, a chat with no name; and so many a call', async () => {
  clock();
  const old = pair();
  old.a.it.takes = false;
  assert.equal(old.a.check.canAsk, false);
  assert.equal(old.a.check.tooOld, true);
  void old.a.check.ask();
  await turns();
  assert.deepEqual(old.a.sent, []);
  // Theirs is a linked device: it says so at once, and shows nothing there.
  const linked = pair();
  linked.b.it.keys = null;
  void linked.a.check.ask();
  await linked.pass();
  assert.equal(linked.a.check.failed, 'there');
  assert.equal(linked.b.check.state, 'no');
  void linked.b.check.ask();
  await turns();
  assert.equal(linked.b.check.failed, 'here');
  const none = side(null, false, true);
  assert.equal(none.check.canAsk || none.check.tooOld, false);
  none.check.receive({ id: ID, kind: 'check', do: 'ask', c: key(), q: false });
  await turns();
  assert.deepEqual(none.sent.map((s) => s.do), ['no']);
  // Given up again and again in search of pictures that suit: not without end.
  const b = pair().b;
  for (let n = 0; n < MOST_CHECKS + 3; n++) {
    const c = key();
    b.check.receive({ id: ID, kind: 'check', do: 'ask', c, q: false });
    await turns();
    b.check.receive({ id: ID, kind: 'check', do: 'no', c });
  }
  assert.equal(b.sent.filter((s) => s.do === 'share').length, MOST_CHECKS);
  assert.equal(b.check.canAsk, false);
});

test('the phone could not keep the mark: said, and no contact shown as checked', async () => {
  clock();
  const { a, look } = await begun();
  a.it.fail = true;
  await look();
  a.check.answer(true);
  assert.equal(a.check.keeping, 'yes');
  await turns();
  assert.equal(a.check.keeping, 'failed');
  assert.deepEqual(a.marks, []);
});

test('its words, as they are read, and passed on for a linked computer in the call', () => {
  const c = 'ab'.repeat(32);
  const ask = { id: ID, kind: 'check', do: 'ask', c, q: true };
  assert.deepEqual(decodeCall({ ...ask, more: 1 }), ask);
  for (const bad of [{ do: 'ask', c }, { do: 'ask', c: 'AB'.repeat(32), q: true }, { do: 'share', c, q: true }, { do: 'share', c, r: 'ab', q: true }, { do: 'open', c }, { do: 'maybe', c }, { do: 'same' }]) assert.equal(decodeCheck(ID, bad), null);
  const offer = decodeCall({ id: ID, kind: 'offer', video: false, sdp: 'v=0', at: 5, pic: true });
  assert.ok(offer?.kind === 'offer' && offer.pic === true);
  const answer = decodeCall({ id: ID, kind: 'answer', sdp: 'v=0', pic: 1 });
  assert.ok(answer?.kind === 'answer' && !('pic' in answer));
  const calls = new LinkedCalls();
  const device = 'd'.repeat(64);
  calls.device(device, 'c', offer as CallSignal, false, 5);
  assert.deepEqual(calls.device(device, 'c', ask as CallSignal, false, 5), [{ to: 'contact', c: 'c', signal: ask }]);
  assert.deepEqual(calls.device('e'.repeat(64), 'c', ask as CallSignal, false, 5), []);
});

const TURN = { urls: ['turn:relay.example.org:3478'], username: '1', credential: 'c' };
const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
test('in a call: said in Erevos’s own offer, begun once connected, over as it ends; never in another network’s call', async () => {
  for (const [what, answer, frames] of [
    ['both', { pic: true }, true],
    ['an Erevos from before', {}, true],
    ['another network', { pic: true }, false],
  ] as const) {
    const made = fakeRtc();
    const sent: CallSignal[] = [];
    const [own, theirs] = [key(), key()];
    const hand: CheckHand = { keys: async () => ({ own, theirs, ownPq: null, theirPq: null }), passed: async () => undefined, undone: async () => undefined };
    const call = Call.start({ peer: 'contact:a', video: false, relay: TURN, rtc: made.rtc, frames, events: { onChange: () => undefined, send: async (s) => void sent.push(s), check: hand } });
    await settle();
    assert.equal((sent[0] as { pic?: true }).pic, frames ? true : undefined, what);
    call.receive({ id: call.id, kind: 'answer', sdp: 'v=0\r\nanswer', ...answer });
    await settle();
    assert.equal(call.check.canAsk, false, what);
    made.connections[0]!.connect(new FakeStream([new FakeTrack('audio')]));
    assert.equal(call.check.canAsk, what === 'both', what);
    assert.equal(call.check.tooOld, what === 'an Erevos from before', what);
    call.receive({ id: call.id, kind: 'check', do: 'ask', c: key(), q: false });
    await settle();
    assert.equal(sent.some((s) => s.kind === 'check' && s.do === 'share'), frames, what);
    call.hangUp();
    assert.equal(call.check.state, 'no', what);
  }
});

/** Two chats that know each other. */
async function chats(own: Uint8Array) {
  files.clear();
  const alice = await E2E.open('space', 0, own);
  const bob = await E2E.open('hidden', 0, randomBytes(32));
  const sender = () => toHex(randomBytes(24));
  const added = await alice.addContact(parseContact(contactLink({ senderHex: sender(), relayUrl: 'ws://relay:7879', key: toBase64Url(bob.bundle) }))!, sender());
  const hello = (await bob.receive(alice.pending()[0]!.first)) as Extract<Received, { kind: 'message' }>;
  return { alice, bob, bobId: added.identity, aliceId: hello.identity };
}

test('a mark made on a call is kept and said so, is no mark made in person, and gives way to one', { skip: !ready && 'build the core first' }, async () => {
  const own = randomBytes(32);
  const { alice, bob, bobId, aliceId } = await chats(own);
  // One who only asks to write is checked by nobody.
  assert.equal(await bob.checkKeys(aliceId), null);
  await bob.acceptRequest(aliceId);
  await alice.rename(bobId, 'Βασίλης');
  const [a, b] = [(await alice.checkKeys(bobId))!, (await bob.checkKeys(aliceId))!];
  assert.deepEqual([a.own, a.theirs], [b.theirs, b.own]);
  let told = 0;
  const stop = onCallCheck(() => void (told += 1));
  const hand = checkHand(async () => alice, bobId);
  await hand.passed(true);
  assert.equal(told, 1);
  assert.ok(alice.verifiedAt(bobId) > 0);
  assert.equal(alice.verifiedBy(bobId), 'call');
  assert.equal(alice.verifiedPq(bobId), true);
  assert.equal(alice.asksCheck(bobId), false);
  // Erevos Help is for those met in person: whoever talks someone into a yes on the phone is not.
  assert.equal(alice.metInPerson(bobId), false);
  assert.deepEqual(helpersOf(alice), []);
  await assert.rejects(alice.setHelp(bobId, true));
  assert.equal(alice.mayHelp(bobId), false);
  const reopened = await E2E.open('space', 0, own);
  assert.equal(reopened.verifiedBy(bobId), 'call');
  // Nor with a leave to help kept from elsewhere: a data file that says it is not believed alone.
  const kept = await loadE2EData('space', 0, own);
  await saveE2EData('space', 0, own, { ...kept, contacts: kept.contacts.map((c) => (c.identity === bobId ? { ...c, help: true as const } : c)) });
  const odd = await E2E.open('space', 0, own);
  assert.equal(odd.record(bobId)?.help, true);
  assert.equal(odd.mayHelp(bobId), false);
  await saveE2EData('space', 0, own, kept);
  // A message from them leaves it.
  await alice.receive((await bob.seal(aliceId, 'hi', toHex(randomBytes(24)))).packet);
  assert.equal(alice.verifiedBy(bobId), 'call');
  // Their no takes it off.
  await hand.undone();
  assert.equal(alice.verifiedAt(bobId), 0);
  assert.equal((await loadE2EData('space', 0, own)).contacts.find((c) => c.identity === bobId)?.verifiedBy, undefined);
  // Then met in person: a call's yes keeps that, and a call's no does not take it off.
  await hand.passed(false);
  await alice.markVerified(bobId, 5000, 'touch');
  assert.equal(alice.verifiedBy(bobId), 'touch');
  assert.equal(alice.verifiedAt(bobId), 5000);
  await hand.passed(true);
  await hand.undone();
  assert.equal(alice.verifiedAt(bobId), 5000);
  assert.equal(alice.metInPerson(bobId), true);
  await alice.setHelp(bobId, true);
  assert.equal(alice.mayHelp(bobId), true);
  stop();
});

test('its space closed since, and another open: the mark goes in neither', { skip: !ready && 'build the core first' }, async () => {
  try {
    setCurrentSpace(0, randomBytes(32));
    await spaceChats();
    const hand = spaceCalls.check!('contact:aa');
    await turns();
    assert.equal(await hand.keys(), null);
    forgetSpaceChats();
    setCurrentSpace(1, randomBytes(32));
    await spaceChats();
    await assert.rejects(hand.passed(false), /Its chats closed/);
    await assert.rejects(hand.keys(), /Its chats closed/);
  } finally {
    forgetSpaceChats();
  }
});

test('the screens say how it was made, and that a voice can be faked', () => {
  const sheet = read('components/call-check.tsx');
  assert.match(sheet, /A voice can be faked/);
  assert.match(sheet, /disabled=\{!check\.seen\}/);
  const chat = read('app/chat.tsx');
  assert.match(chat, /Checked on a call on \{day\}, by the same six pictures\. In person is surer\./);
  assert.match(read('lib/calls.ts'), /check: place\.nameless \? undefined/);
  assert.match(read('components/call-screen.tsx'), /rest && !nameless && \(call\.check\.canAsk \|\| call\.check\.tooOld\)/);
});

test('what says their Erevos is too old names Erevos in every edition: theirs may be the plain one', () => {
  const words = 'The Erevos of {name} is too old for this. Once it is updated, you can verify each other in a call.';
  assert.ok(readFileSync(new URL('../components/call-check.tsx', import.meta.url), 'utf8').includes(words));
  for (const edition of ['plus', 'lite'] as const) assert.equal(namedFor(words, words, edition), words);
});
