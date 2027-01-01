// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Help on a screen shown in a call (lib/call-help.ts, lib/help.ts): both phones of it, with a
// stand-in for Erevos Help, each word read as it comes out of a message; and what goes wrong: one
// who may not ask, asking again and again, no answer, stopped at any moment, Erevos Help gone, words
// lost, late, twice or out of turn. The limits Erevos Help holds itself are checked there
// (help/checks), and what is said between the two apps is read here.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, mock, test } from 'node:test';

import { ACT_EVERY_MS, ACT_LATE_MS, ANSWER_WAITS_MS, ASK_AGAIN_MS, ASK_WAITS_MS, CallHelp, HELP_MINUTES, SAY_EVERY_MS, SILENT_MS, type HelpAct, type HelpEnd, type HelpHand, type HelpHost, type HelpNow } from '../lib/call-help';
import { decodeCall, type CallSignal } from '../lib/call-signal';
import { named } from '../lib/edition';
import { helperName, helpersOf, makeHand } from '../lib/help';
import { LinkedCalls } from '../lib/linked-calls';

const ID = '0123456789abcdef';
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const turn = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_800_000_000_000 }));
afterEach(() => mock.timers.reset());

type Told = { now(how: HelpNow): void; ended(why: HelpEnd): void };

/** Two phones in a call, the first showing its screen. `lose`: a word that does not arrive. */
function pair({ name = 'Nikos' as string | null, ready = true, lose = (_: CallSignal): boolean => false } = {}) {
  const owner = { sharing: true, covered: false, name, ready, begins: [] as { who: string; ms: number; told: Told }[], acts: [] as HelpAct[], asks: [] as string[], asksGone: 0, ends: 0, starts: true };
  const helper = { watching: true, theyCovered: false };
  const sent: { from: 'owner' | 'helper'; signal: CallSignal }[] = [];
  let theirs!: CallHelp;
  let ours!: CallHelp;
  const over = (to: () => CallHelp, from: 'owner' | 'helper') => (signal: CallSignal) => {
    sent.push({ from, signal });
    if (lose(signal)) return;
    const got = decodeCall(JSON.parse(JSON.stringify(signal)));
    assert.ok(got, `not read: ${JSON.stringify(signal)}`);
    if (got.kind === 'helpask' || got.kind === 'helping' || got.kind === 'act') to().receive(got);
  };
  const hand: HelpHand = {
    ready: () => owner.ready,
    asks: (who) => void owner.asks.push(who),
    asksNoMore: () => void owner.asksGone++,
    begin: (who, ms, told) => {
      if (!owner.starts) return told.ended('failed');
      owner.begins.push({ who, ms, told });
    },
    act: (act) => void owner.acts.push(act),
    end: () => void owner.ends++,
  };
  let screens = 0;
  const host = (more: Partial<HelpHost>): HelpHost => ({ id: ID, say: () => undefined, changed: () => undefined, sharing: () => false, covered: () => false, watching: () => false, theyCovered: () => false, sayScreen: () => undefined, ...more });
  ours = new CallHelp(host({ say: over(() => theirs, 'owner'), sharing: () => owner.sharing, covered: () => owner.covered, helper: async () => owner.name, hand, sayScreen: () => { screens++; theirs.screen(owner.sharing, ours.may); } }));
  theirs = new CallHelp(host({ say: over(() => ours, 'helper'), watching: () => helper.watching, theyCovered: () => helper.theyCovered }));
  const said = (from: 'owner' | 'helper') => sent.filter((s) => s.from === from).map((s) => s.signal);
  /** Shown, asked and said yes to. */
  const start = async (minutes = 5) => {
    await ours.look();
    theirs.ask();
    await turn();
    await ours.answer(minutes);
    const begun = owner.begins.at(-1)!;
    begun.told.now({ left: minutes * 60_000, blocked: false, waits: false });
    mock.timers.tick(ACT_EVERY_MS);
    return begun;
  };
  return { ours, theirs, owner, helper, sent, said, start, screens: () => screens };
}

test('they ask, the owner says yes for a time, and what they do is done there', async () => {
  const p = pair();
  assert.equal(p.theirs.canAsk, false);
  await p.ours.look();
  assert.equal(p.theirs.canAsk, true);
  p.theirs.ask();
  await turn();
  assert.deepEqual([p.ours.asked, p.theirs.asking, p.owner.asks], [true, true, ['Nikos']]);
  // Nothing is done before the yes.
  assert.equal(p.theirs.act({ do: 'tap', x: 0.5, y: 0.5 }), false);
  p.ours.receive({ id: ID, kind: 'act', n: 99, at: Date.now(), act: { do: 'home' } });
  assert.deepEqual(p.owner.acts, []);

  await p.ours.answer(10);
  assert.deepEqual([p.owner.begins[0].who, p.owner.begins[0].ms, p.ours.asked], ['Nikos', 600_000, false]);
  assert.equal(p.theirs.helping?.blocked, true);
  p.owner.begins[0].told.now({ left: 599_000, blocked: false, waits: false });
  assert.deepEqual(p.theirs.helping, { until: Date.now() + 599_000, blocked: false, waits: false });
});

test('each thing done goes in turn, none too fast, and only what can be', async () => {
  const p = pair();
  await p.start();
  const all: HelpAct[] = [{ do: 'tap', x: 0, y: 1 }, { do: 'hold', x: 0.25, y: 0.5 }, { do: 'swipe', x: 0.5, y: 0.8, toX: 0.5, toY: 0.2, ms: 300 }, { do: 'back' }, { do: 'home' }, { do: 'type', text: 'γεια 👋' }];
  for (const act of all) {
    assert.equal(p.theirs.act(act), true);
    assert.equal(p.theirs.act(act), false, 'too soon');
    mock.timers.tick(ACT_EVERY_MS);
  }
  assert.deepEqual(p.owner.acts, all);
  for (const bad of [{ do: 'tap', x: 1.2, y: 0 }, { do: 'tap', x: NaN, y: 0 }, { do: 'type', text: '' }, { do: 'type', text: 'a'.repeat(501) }, { do: 'swipe', x: 0, y: 0, toX: 0, toY: 2, ms: 9 }, { do: 'recents' }]) assert.equal(p.theirs.act(bad as HelpAct), false);
  // In Erevos nothing but the way out of it, whichever phone knows it first.
  p.owner.covered = true;
  assert.equal(p.theirs.act({ do: 'tap', x: 0.5, y: 0.5 }), true);
  mock.timers.tick(ACT_EVERY_MS);
  p.helper.theyCovered = true;
  assert.equal(p.theirs.act({ do: 'back' }), false);
  assert.equal(p.theirs.act({ do: 'home' }), true);
  assert.deepEqual(p.owner.acts.slice(all.length), [{ do: 'home' }]);
});

test('one who may not ask is not told so, and hears nothing if they ask all the same', async () => {
  for (const at of [{ name: null }, { ready: false }]) {
    const p = pair(at);
    await p.ours.look();
    assert.deepEqual([p.theirs.mayAsk, p.theirs.canAsk], [false, false]);
    p.theirs.ask();
    assert.equal(p.sent.length, 0);
    p.ours.receive({ id: ID, kind: 'helpask', on: true, n: 1, at: Date.now() });
    await turn();
    assert.deepEqual([p.ours.asked, p.sent.length, p.owner.asks.length], [false, 0, 0]);
  }
  // Nor while the screen is not shown.
  const p = pair();
  p.owner.sharing = false;
  p.ours.receive({ id: ID, kind: 'helpask', on: true, n: 1, at: Date.now() });
  await turn();
  assert.equal(p.ours.asked, false);
});

test('after a no they wait, and after two they ask no more in that call', async () => {
  const p = pair();
  await p.ours.look();
  p.theirs.ask();
  await turn();
  await p.ours.answer(0);
  assert.deepEqual([p.theirs.asking, p.theirs.ended, p.ours.asked], [false, 'no', false]);
  // At once again: a no by itself, the owner is not asked.
  p.theirs.ask();
  await turn();
  assert.deepEqual([p.ours.asked, p.theirs.ended, p.theirs.asking], [false, 'no', false]);
  mock.timers.tick(ASK_AGAIN_MS);
  p.theirs.ask();
  await turn();
  assert.equal(p.ours.asked, true);
  await p.ours.answer(0);
  mock.timers.tick(10 * ASK_AGAIN_MS);
  p.theirs.ask();
  await turn();
  assert.deepEqual([p.ours.asked, p.theirs.ended], [false, 'no']);
  assert.equal(p.owner.begins.length, 0);
});

test('a question nobody answers goes by itself, on both phones', async () => {
  const p = pair();
  await p.ours.look();
  p.theirs.ask();
  await turn();
  mock.timers.tick(ASK_WAITS_MS);
  assert.deepEqual([p.ours.asked, p.theirs.asking, p.theirs.ended, p.owner.asksGone], [false, false, 'late', 1]);
  // A yes too late does nothing.
  await p.ours.answer(5);
  assert.equal(p.owner.begins.length, 0);

  // The question itself was lost: the one who asked does not wait for ever.
  const q = pair({ lose: (s) => s.kind === 'helpask' });
  await q.ours.look();
  q.theirs.ask();
  mock.timers.tick(ANSWER_WAITS_MS);
  assert.deepEqual([q.theirs.asking, q.theirs.ended], [false, 'late']);
});

test('it ends as its time is over, and as Erevos Help says it could not start, or went away', async () => {
  const p = pair();
  const begun = await p.start();
  begun.told.ended('time');
  assert.deepEqual([p.ours.given, p.ours.over, p.theirs.helping, p.theirs.ended], [null, 'time', null, 'time']);
  assert.equal(p.theirs.act({ do: 'home' }), false);
  // Late word of it, once over, is not taken.
  begun.told.now({ left: 1, blocked: false, waits: false });
  begun.told.ended('failed');
  assert.deepEqual([p.ours.given, p.ours.over, p.theirs.ended], [null, 'time', 'time']);

  const q = pair();
  q.owner.starts = false;
  await q.ours.look();
  q.theirs.ask();
  await turn();
  await q.ours.answer(5);
  assert.deepEqual([q.ours.given, q.ours.over, q.theirs.helping, q.theirs.ended], [null, 'failed', null, 'failed']);
});

test('the owner stops it, or stops showing the screen: Erevos Help is told, and nothing more is done', async () => {
  const p = pair();
  await p.start();
  p.ours.stop();
  assert.deepEqual([p.ours.given, p.owner.ends, p.theirs.helping, p.theirs.ended], [null, 1, null, 'stopped']);
  p.ours.receive({ id: ID, kind: 'act', n: 9_999, at: Date.now(), act: { do: 'home' } });
  assert.deepEqual(p.owner.acts, []);
  // Twice is once.
  p.ours.stop();
  assert.equal(p.owner.ends, 1);

  // Stopped while a yes is still on its way to Erevos Help: it does not begin.
  const q = pair();
  await q.ours.look();
  q.theirs.ask();
  await turn();
  const yes = q.ours.answer(5);
  q.ours.stop();
  await yes;
  assert.deepEqual([q.owner.begins.length, q.ours.given, q.theirs.asking], [0, null, false]);

  // Word that the screen is gone is enough for the one who helps.
  const r = pair();
  await r.start();
  r.theirs.screen(false, false);
  assert.deepEqual([r.theirs.helping, r.theirs.mayAsk], [null, false]);
});

test('the one who helps stops, or gives up asking', async () => {
  const p = pair();
  await p.start();
  p.theirs.leave();
  assert.deepEqual([p.theirs.helping, p.ours.given, p.ours.over, p.owner.ends], [null, null, 'left', 1]);
  const q = pair();
  await q.ours.look();
  q.theirs.ask();
  await turn();
  q.theirs.leave();
  assert.deepEqual([q.ours.asked, q.theirs.asking, q.owner.asksGone], [false, false, 1]);
  // Gave up, and that word was lost: the yes that comes is answered so again.
  let lost = 0;
  const r = pair({ lose: (s) => s.kind === 'helpask' && !s.on && lost++ === 0 });
  await r.ours.look();
  r.theirs.ask();
  await turn();
  r.theirs.leave();
  await r.ours.answer(5);
  assert.deepEqual([r.theirs.helping, r.ours.given, r.owner.ends], [null, null, 1]);
});

test('the call over, all of it goes on both sides, and Erevos Help stops', async () => {
  const p = pair();
  await p.start();
  const before = p.sent.length;
  p.ours.drop();
  p.theirs.drop();
  assert.deepEqual([p.ours.given, p.theirs.helping, p.owner.ends, p.sent.length], [null, null, 1, before]);
  mock.timers.tick(10 * SILENT_MS);
  assert.equal(p.sent.length, before);
});

test('one taken off the list, or no longer checked in person, stops helping, and is asked of again at the yes', async () => {
  const p = pair();
  await p.start();
  p.owner.name = null;
  await p.ours.look();
  assert.deepEqual([p.ours.given, p.owner.ends, p.theirs.helping, p.theirs.mayAsk], [null, 1, null, false]);
  const q = pair();
  await q.ours.look();
  q.theirs.ask();
  await turn();
  q.owner.name = null;
  await q.ours.answer(15);
  assert.deepEqual([q.owner.begins.length, q.ours.over], [0, 'failed']);
});

test('what comes late, twice or out of turn is not done', async () => {
  const p = pair();
  await p.start();
  const n = 1_000;
  const tap = (k: number, at: number): CallSignal => ({ id: ID, kind: 'act', n: k, at, act: { do: 'tap', x: 0.1, y: 0.1 } });
  const give = (s: CallSignal) => p.ours.receive(s as Extract<CallSignal, { kind: 'act' }>);
  give(tap(n, Date.now()));
  give(tap(n, Date.now()));
  give(tap(n - 1, Date.now()));
  assert.equal(p.owner.acts.length, 1);
  give(tap(n + 1, Date.now() - ACT_LATE_MS - 1));
  assert.equal(p.owner.acts.length, 1);
  give(tap(n + 2, Date.now() - ACT_LATE_MS + 500));
  assert.equal(p.owner.acts.length, 2);
  // Their clock an hour ahead: counted from the quickest that came.
  const q = pair();
  await q.start();
  const at = (k: number, late: number) => q.ours.receive({ id: ID, kind: 'act', n: n + k, at: Date.now() + 3_600_000 - late, act: { do: 'back' } });
  at(1, 0);
  at(2, ACT_LATE_MS + 100);
  at(3, 1_000);
  assert.equal(q.owner.acts.length, 2);
});

test('how it goes is said as it changes, and now and then; silence for long is an end', async () => {
  const p = pair();
  const begun = await p.start();
  const before = p.said('owner').length;
  for (let i = 0; i < 10; i++) begun.told.now({ left: 290_000, blocked: false, waits: false });
  assert.equal(p.said('owner').length, before);
  begun.told.now({ left: 290_000, blocked: true, waits: false });
  assert.equal(p.theirs.helping?.blocked, true);
  begun.told.now({ left: 290_000, blocked: true, waits: true });
  assert.equal(p.theirs.helping?.waits, true);
  assert.equal(p.said('owner').length, before + 2);
  mock.timers.tick(SAY_EVERY_MS);
  begun.told.now({ left: 285_000, blocked: true, waits: true });
  assert.equal(p.said('owner').length, before + 3);
  mock.timers.tick(SILENT_MS);
  assert.deepEqual([p.theirs.helping, p.theirs.ended], [null, 'stopped']);
});

test('the signals are read, and nothing that is not one', () => {
  const good: unknown[] = [
    { id: ID, kind: 'helpask', on: true, n: 1, at: 5 },
    { id: ID, kind: 'helping', on: true, n: 2, left: 0, blocked: true, waits: true },
    { id: ID, kind: 'helping', on: false, n: 3, why: 'no' },
    { id: ID, kind: 'act', n: 4, at: 6, act: { do: 'back' } },
    { id: ID, kind: 'screen', on: true, n: 5, help: true },
  ];
  for (const one of good) assert.deepEqual(decodeCall(one), one);
  assert.deepEqual(decodeCall({ id: ID, kind: 'helping', on: false, n: 3, why: 'because', left: -1, blocked: 'yes', extra: 1 }), { id: ID, kind: 'helping', on: false, n: 3 });
  assert.deepEqual(decodeCall({ id: ID, kind: 'act', n: 4, at: 6, act: { do: 'tap', x: 0, y: 0, z: 1 } }), { id: ID, kind: 'act', n: 4, at: 6, act: { do: 'tap', x: 0, y: 0 } });
  for (const bad of [{ kind: 'helpask', on: true, n: 1 }, { kind: 'helpask', n: 1, at: 1 }, { kind: 'helpask', on: true, n: 0, at: 1 }, { kind: 'helping', on: 1, n: 1 }, { kind: 'act', n: 1, at: 1 }, { kind: 'act', n: 1, act: { do: 'home' } }, { kind: 'act', n: 1, at: 1, act: { do: 'open' } }, { kind: 'act', n: 1, at: 1, act: { do: 'swipe', x: 0, y: 0, toX: 1, toY: 1, ms: 60_000 } }]) assert.equal(decodeCall({ id: ID, ...bad }), null);
});

test('a linked device in the call has its words passed on, one not in it none', () => {
  const calls = new LinkedCalls();
  const device = 'd'.repeat(64);
  const offer: CallSignal = { id: ID, kind: 'offer', video: false, sdp: 'v=0', at: Date.now() };
  calls.device(device, 'c', offer, false);
  for (const signal of [{ id: ID, kind: 'helpask', on: true, n: 1, at: 1 }, { id: ID, kind: 'act', n: 2, at: 1, act: { do: 'home' } }] as CallSignal[]) {
    assert.deepEqual(calls.device(device, 'c', signal, false), [{ to: 'contact', c: 'c', signal }]);
    assert.deepEqual(calls.device('e'.repeat(64), 'c', signal, false), []);
  }
});

test('only one checked in person, on the account’s own phone, can be let ask', () => {
  const people = [
    { identity: 'a', name: 'Βάσω', request: false, checked: 5, help: true },
    { identity: 'b', name: 'Άννα', request: false, checked: 5, help: false },
    { identity: 'c', name: 'Γιώργος', request: false, checked: 0, help: true },
    { identity: 'd', name: 'Ξένος', request: true, checked: 5, help: true },
    { identity: 'e', name: '', request: false, checked: 5, help: true },
  ];
  const of = (linked: boolean) => ({
    onLinkedDevice: () => linked,
    contacts: () => people as never,
    metInPerson: (id: string) => (people.find((p) => p.identity === id)?.checked ?? 0) > 0,
    mayHelp: (id: string) => people.some((p) => p.identity === id && p.help && p.checked > 0 && !p.request),
  });
  assert.deepEqual(helpersOf(of(false)).map((p) => [p.identity, p.may]).sort(), [['a', true], ['b', false]]);
  assert.deepEqual(helpersOf(of(true)), []);
  assert.deepEqual(['a', 'b', 'c', 'd', 'e'].map((id) => helperName(of(false), id)), ['Βάσω', null, null, null, null]);
});

test('Erevos Help through the phone’s module: its words are taken as they are, and its end once', () => {
  const heard = new Set<(event: { what: string }) => void>();
  const did: unknown[][] = [];
  let starts = true;
  const hand = makeHand(
    { helpState: () => 'ready', helpAsks: (w) => void did.push(['asks', w]), helpBegin: (w, ms) => (did.push(['begin', w, ms]), starts), helpAct: (...a) => void did.push(['act', ...a]), helpEnd: () => void did.push(['end']) },
    (told) => (heard.add(told), () => void heard.delete(told)),
  );
  const tell = (event: { what: string; [k: string]: unknown }) => [...heard].forEach((h) => h(event));
  const got: unknown[] = [];
  const told: Told = { now: (how) => void got.push(how), ended: (why) => void got.push(why) };
  hand.begin('Nikos', 300_000, told);
  tell({ what: 'state', left: 5, blocked: true });
  tell({ what: 'ended', why: 'LOCKED' });
  tell({ what: 'ended', why: 'TIME' });
  assert.deepEqual(got.splice(0), [{ left: 5, blocked: true, waits: false }, 'locked']);
  hand.act({ do: 'swipe', x: 0.1, y: 0.2, toX: 0.3, toY: 0.4, ms: 250 });
  hand.act({ do: 'type', text: 'a' });
  assert.deepEqual(did.splice(0), [['begin', 'Nikos', 300_000], ['act', 'swipe', 0.1, 0.2, 0.3, 0.4, 250, ''], ['act', 'type', 0, 0, 0, 0, 0, 'a']]);
  // Ended from here: what it says after is not of ours.
  hand.begin('Nikos', 1, told);
  hand.end();
  tell({ what: 'ended', why: 'EREVOS' });
  assert.deepEqual([got, heard.size], [[], 0]);
  starts = false;
  hand.begin('Nikos', 1, told);
  tell({ what: 'gone' });
  assert.deepEqual([got.splice(0), heard.size], [['failed'], 0]);
  // One that throws is not ready.
  assert.equal(makeHand({ helpState: () => { throw new Error(); } }, () => () => undefined).ready(), false);
});

test('both apps say the same words, and each looks at who speaks', () => {
  const link = read('../help/src/app/erevos/help/Link.java');
  const kt = read('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/Help.kt');
  for (const line of link.matchAll(/static final int ((?:[A-Z]+ = \d+(?:, )?)+);/g)) {
    for (const [, word, number] of line[1].matchAll(/([A-Z]+) = (\d+)/g)) {
      const here = new RegExp(`const val ${word} = (\\d+)`).exec(kt);
      if (here) assert.equal(here[1], number, word);
      else assert.ok(['READY', 'VERSION'].includes(word), word);
    }
  }
  assert.match(kt, /checkSignatures\(message\.sendingUid/);
  assert.match(link, /ours\(message\.sendingUid\)/);
  // It has no permission of its own, the internet least of all, and no copy of its data leaves the phone.
  const manifest = read('../help/AndroidManifest.xml');
  assert.doesNotMatch(manifest, /<uses-permission/);
  assert.match(manifest, /android:allowBackup="false"/);
  // What may be said yes to is what it takes.
  const most = /MOST_MS = (\d+) \* 60/.exec(read('../help/src/app/erevos/help/Turn.java'));
  assert.equal(Number(most?.[1]), HELP_MINUTES.at(-1));
});

test('the same words serve every edition, and Erevos Help keeps its name', () => {
  assert.equal(named('Open Erevos Help from Erevos.', 'plus'), 'Open Erevos Help from Erevos+.');
  assert.equal(named('Open Erevos Help from Erevos.', 'lite'), 'Open Erevos Help from Erevos Lite.');
});

// Android keeps what a field or a page was for services that hear of every change; Erevos Help hears of
// few, and once wrote on the word of a field left before, a password's in front of it.
test('Erevos Help reads what is in front anew before it decides anything', () => {
  const hand = readFileSync(new URL('../../help/src/app/erevos/help/Hand.java', import.meta.url), 'utf8');
  assert.match(hand, /void fresh\(\) \{\s*if \(Build\.VERSION\.SDK_INT >= 33\) clearCache\(\);/);
  for (const start of ['private void next() {', 'private void look() {', 'private void note() {']) {
    const from = hand.indexOf(start);
    assert.ok(from > 0, start);
    const body = hand.slice(from, hand.indexOf('\n  }\n', from));
    const reads = /places\.read|case "type"/.exec(body);
    assert.ok(reads && body.includes('fresh();') && body.indexOf('fresh();') < reads.index, start);
  }
});

// The picture that tells whether a window refuses pictures takes a while: a question to install or to
// allow that came up in the meantime was once pressed on the word of the window before it.
test('Erevos Help asks again just before the finger goes down', () => {
  const hand = read('../help/src/app/erevos/help/Hand.java');
  const from = hand.indexOf('pictured(seen, open -> {');
  const goes = hand.indexOf('dispatchGesture(', from);
  assert.ok(from > 0 && goes > from);
  const between = hand.slice(from, goes);
  assert.match(between, /if \(turn\.waits\(clock\(\)\)\) \{\s*done\(mine\);\s*return;/);
  assert.match(between, /if \(!open \|\| !still\(seen, x, y\) \|\| \(swipe && !may\(toX, toY\)\)\) \{\s*refuse\(\);\s*done\(mine\);\s*return;/);
  // The only way a finger goes down.
  assert.equal(hand.split('dispatchGesture(').length, 2);
  const still = hand.slice(hand.indexOf('private boolean still('), hand.indexOf('\n  }\n', hand.indexOf('private boolean still(')));
  assert.ok(still.indexOf('fresh();') > 0 && still.indexOf('fresh();') < still.indexOf('at(x, y)'));
  assert.match(still, /now\.getId\(\) == seen && may\(x, y\)/);
});

// It has no lock, and the panic button does not reach it: a name in its list would say who is in Erevos,
// in a second space too.
test('Erevos Help writes down no name of who helped', () => {
  const opened = read('../help/src/app/erevos/help/Opened.java').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  assert.doesNotMatch(opened, /\bwho\b|name/i);
  const folder = new URL('../../help/src/app/erevos/help/', import.meta.url);
  for (const file of readdirSync(folder)) {
    const code = readFileSync(new URL(file, folder), 'utf8');
    if (file !== 'Opened.java') assert.doesNotMatch(code, /SharedPreferences|openFileOutput|FileWriter|FileOutputStream|SQLite|\bLog\./, file);
    for (const [, given] of code.matchAll(/opened\.(?:begin|add)\(([^;]*)\);/g)) assert.doesNotMatch(given, /who/, file);
  }
});

// The two apps talk only when Android says their signatures are the same, and Android 17 goes by the pair:
// an Erevos Help with the release key alone would find no Erevos there.
test('the APK of Erevos Help is signed as every Erevos is, and goes out only with a release', () => {
  const flow = read('../.github/workflows/help-apk.yml');
  const steps = flow.split(/\n {6}- /).slice(1);
  const at = (what: string) => steps.findIndex((one) => one.includes(what));
  const [checks, builds, signs, looks, keeps] = [at('sh help/checks/run.sh'), at('sh help/build.sh'), at('scripts/apk-sign-pair.sh "$APK"'), at('node pwa/apk.mjs "$APK" app.erevos.help'), at('upload-artifact')];
  assert.ok(checks >= 0 && checks <= builds && builds < signs && signs < looks && looks < keeps);
  // The keys are there for that step alone, and only on main.
  steps.forEach((one, i) => assert.equal(/secrets\./.test(one), i === signs));
  assert.match(flow, /"\$GITHUB_REF_NAME" = main/);
  assert.match(flow, /^on:\n {2}workflow_dispatch:\n {2}workflow_call:\n {4}secrets:\n(?: {6}ANDROID_[A-Z0-9_]+:\n {8}required: (?:true|false)\n){6}\npermissions: \{\}$/m);
  assert.doesNotMatch(flow, /contents: write|gh release|RELEASES_TOKEN/);
  // release.yml counts the runs whose title ends in a build number; this has none.
  assert.doesNotMatch(/^run-name: (.*)$/m.exec(flow)![1], /build/);
});

// The guide sends people to the newest release for it: it must be there, listed and with its SHA-256;
// a release goes out without it, and says so, when it could not be built.
test('each release carries Erevos Help', () => {
  const release = read('../.github/workflows/release.yml');
  assert.match(release, /^ {2}help:\n {4}needs: version\n(?:.*\n)*? {4}uses: \.\/\.github\/workflows\/help-apk\.yml$/m);
  const publish = release.slice(release.indexOf('\n  publish:\n'));
  assert.match(publish, /^ {4}needs: \[.*\bhelp\]$/m);
  const [takes, lists] = [publish.indexOf('name: erevos-help-android'), publish.indexOf('sha256sum erevos-*')];
  assert.ok(takes > 0 && takes < lists);
  assert.match(publish, /if: \$\{\{ needs\.help\.result == 'success' \}\}\n {8}continue-on-error: true$/m);
  assert.match(publish, /package erevos-help-android\.apk "/);
  assert.match(publish, /\[ -f files\/erevos-help-android\.apk \] \|\| missing=/);
  // Erevos Help alone is no release.
  assert.match(publish, /grep -v '\/erevos-help-'/);
});
