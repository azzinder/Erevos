// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A radio station or TV channel sent in a chat, played there at a tap (#296): what goes in the
// message and what shows of one that came (lib/air.ts, lib/chat-parts.ts), that it is kept, goes on
// to another chat, to a group and to a linked computer as it is, and what a tap does when things go
// wrong (lib/air-play.ts): asked and refused, tapped twice, the chat or the hidden chats closed
// while Tor starts, a server that never answers, one that fails.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { airFor, airId, airPlays, airSentIn, airShown, airWords, handAir, takeAir } from '../lib/air';
import { airStarting, playAir, type AirDeps, type SentAir } from '../lib/air-play';
import { carriedOf, checkedAir, contentOf, editableWords, toCarry } from '../lib/chat-parts';
import { HLS } from '../lib/collection-radio';
import { KEEPS_EREVOS } from '../lib/edition-keeps';
import { groupPartsOf } from '../lib/group-parts';
import { ipKey, ipWarningText, playWarning } from '../lib/ip-warning';
import { chatPartsOf } from '../lib/link-wire';
import { messageLine } from '../lib/message-line';
import { randomBytes } from '../lib/crypto';
import { History } from '../lock/history';

const RADIO = 'https://radio.example/live';
const TV = 'https://tv.example/ch/1/index.m3u8';

test('a station goes as its name and link, and shows as the same', () => {
  const text = airWords('radio', '  Kiss\nFM ', RADIO);
  assert.equal(text, `📻 Kiss FM\n${RADIO}`);
  assert.deepEqual(airShown(text, airFor('radio', '')), { kind: 'radio', name: 'Kiss FM', url: RADIO, mime: '' });
  assert.equal(messageLine({ text }), '📻 Kiss FM');
  // HLS by its link, or by what the Collection knows of it.
  assert.equal(airShown(airWords('tv', 'ERT', TV), airFor('tv', ''))?.mime, HLS);
  assert.deepEqual(airFor('tv', HLS), { k: 'tv', h: true });
  assert.equal(airShown(airWords('tv', 'ERT', 'https://tv.example/ch?1'), airFor('tv', HLS))?.mime, HLS);
  // No name: its server's.
  assert.equal(airWords('radio', '', RADIO), `📻 radio.example\n${RADIO}`);
});

test('what is not a name and an https link under it shows as its words, never as a card', () => {
  const air = airFor('radio', '');
  for (const text of [RADIO, `Kiss\n${RADIO}\nmore`, 'Kiss\nhttp://radio.example/live', 'Kiss\nhttps://me:pw@radio.example/', 'Kiss\njavascript:alert(1)', `\n${RADIO}`, `📻 \n${RADIO}`, 'Kiss\nfile:///etc/passwd', '']) assert.equal(airShown(text, air), null, text);
  // Nor plain words someone typed so.
  assert.equal(airShown(`Kiss\n${RADIO}`, undefined), null);
  // The marks that turn text around do not reach the name.
  assert.equal(airShown(`Ki\u202ess\n${RADIO}`, air)?.name, 'Ki ss');
});

test('only its two kinds are one', () => {
  assert.deepEqual(checkedAir({ k: 'tv', h: true, url: 'x' }), { k: 'tv', h: true });
  assert.deepEqual(checkedAir({ k: 'radio', h: 1 }), { k: 'radio' });
  for (const bad of [null, 'tv', {}, { k: 'video' }, { k: 1 }, []]) assert.equal(checkedAir(bad), null);
});

test('it goes with words only, again, forwarded, in a group and to a linked computer, and is not edited', () => {
  const air = { k: 'tv' as const, h: true as const };
  assert.deepEqual(toCarry({ air }, true), { air });
  assert.deepEqual(toCarry({ air }, false), {});
  assert.deepEqual(contentOf({ air, forwarded: true }), { air, forwarded: true });
  assert.deepEqual(groupPartsOf({ air }, true), { air });
  assert.deepEqual(groupPartsOf({ air }, false), {});
  assert.deepEqual(chatPartsOf({ air }), { air });
  assert.deepEqual(carriedOf({ air: { k: 'nothing' } }), {});
  assert.equal(editableWords({ text: airWords('tv', 'ERT', TV), air }), false);
});

test('it is kept with its message', async () => {
  const key = randomBytes(32) as never;
  const kept = await History.open('space', 7, key);
  const text = airWords('radio', 'Kiss', RADIO);
  await kept.add({ peer: `contact:${'a'.repeat(64)}`, text, mine: false, at: 1000, tag: 'a1b2c3d4e5f6', air: airFor('radio', '') } as never);
  const again = (await History.open('space', 7, key)).messages().find((m) => m.tag === 'a1b2c3d4e5f6');
  assert.deepEqual(again?.air, { k: 'radio' });
  assert.equal(again?.text, text);
});

test('one handed to a chat is taken there, once, and not after a minute', () => {
  const text = airWords('radio', 'Kiss', RADIO);
  handAir('contact:a', text, { k: 'radio' }, 1000);
  assert.equal(takeAir('contact:b', 1001), null);
  assert.deepEqual(takeAir('contact:a', 1001), { text, air: { k: 'radio' } });
  assert.equal(takeAir('contact:a', 1002), null);
  handAir('contact:a', text, { k: 'radio' }, 1000);
  assert.equal(takeAir('contact:a', 61_000), null);
});

test('the warning of one sent by someone is said for each chat, apart from the Collection’s own', () => {
  const sent = { network: 'Erevos', act: 'air' as const, of: 'one' };
  assert.notEqual(ipKey(sent), ipKey({ ...sent, of: 'two' }));
  assert.notEqual(ipKey(sent), ipKey({ network: 'Erevos', act: 'station', of: 'collection' }));
  assert.match(ipWarningText(sent).message, /whoever sent it chose/);
});

test('someone else’s is asked about under its chat, never let by a yes to the Collection', () => {
  // Theirs, and ours that someone else wrote first; one of our own is as the Collection's.
  assert.equal(airSentIn(false, false, 'one'), 'one');
  assert.equal(airSentIn(true, true, 'one'), 'one');
  assert.equal(airSentIn(true, false, 'one'), '');
  for (const act of ['station', 'channel'] as const) {
    assert.deepEqual(playWarning(act, 'one'), { network: 'Erevos', act: 'air', of: 'one' });
    assert.deepEqual(playWarning(act, ''), { network: 'Erevos', act, of: 'collection' });
  }
  // The gate asks with it, and the cards of a chat and of a group give it theirs.
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  assert.match(read('components/collection-radio.tsx'), /ipGate\(\{ \.\.\.playWarning\(act, sentIn\)/);
  assert.match(read('components/air-card.tsx'), /liveTor\(.*, sentIn\),\n/);
  assert.match(read('app/chat.tsx'), /air\.play\(message, \{ sentIn: airSentIn\(message\.mine, !!message\.forwarded, /);
  assert.match(read('components/group-messages.tsx'), /air\.play\(m, \{ sentIn: airSentIn\(!m\.from, !!m\.forwarded, /);
});

test('Erevos Lite, and a device that plays nothing, show its words', () => {
  assert.equal(airPlays('erevos', true), true);
  assert.equal(airPlays('plus', true), true);
  assert.equal(airPlays('lite', true), false);
  assert.equal(airPlays('erevos', false), false);
  assert.match(readFileSync(new URL('../components/air-card.tsx', import.meta.url), 'utf8'), /airHere = .*airPlays\(EDITION, CAN_PLAY\) && /);
});

test('What’s new names the other person’s Erevos as Erevos in every edition', () => {
  const said = /mark\("(\*\*A station or channel in a chat, played[^\n]*)"\)/.exec(readFileSync(new URL('../lib/whats-new.ts', import.meta.url), 'utf8'))?.[1];
  assert.ok(said && KEEPS_EREVOS.has(said));
});

// What a tap plays with, and what became of it.
function player(over: Partial<AirDeps> = {}) {
  const did: string[] = [];
  let now: string | null = null;
  const deps: AirDeps = {
    here: () => true,
    open: () => true,
    hidden: false,
    choices: async () => ({ showTitle: false, stopOnLock: false, playTor: false }),
    ask: async (_air, tor) => tor,
    start: async (_air, id, options) => {
      did.push(`start ${id}${options.tor ? ' tor' : ''}${options.stopOnLock ? ' locks' : ''}`);
      now = id;
    },
    playing: () => now,
    stop: async () => {
      did.push('stop');
      now = null;
    },
    watch: () => did.push('watch'),
    fail: (error) => did.push(`fail ${(error as Error).message}`),
    ...over,
  };
  return { did, deps, plays: (id: string | null) => (now = id) };
}
const station: SentAir = { text: airWords('radio', 'Kiss', RADIO), tag: 'aaaaaaaaaaaa', air: { k: 'radio' } };
const channel: SentAir = { text: airWords('tv', 'ERT', TV), tag: 'bbbbbbbbbbbb', air: { k: 'tv' } };
const [S, C] = [airId(station.tag), airId(channel.tag)];

/** A step that ends when told. */
function gate<T>() {
  let open!: (value: T) => void;
  const wait = new Promise<T>((resolve) => (open = resolve));
  return { wait, open };
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('a tap plays: a station in the chat, a channel on its screen', async () => {
  const one = player();
  await playAir(station, false, one.deps);
  assert.deepEqual(one.did, [`start ${S}`]);
  const two = player();
  await playAir(channel, false, two.deps);
  assert.deepEqual(two.did, [`start ${C}`, 'watch']);
  assert.equal(airStarting(), null);
});

test('through Tor in a chat that goes only through Tor, or as the place chose', async () => {
  const one = player();
  await playAir(station, true, one.deps);
  assert.deepEqual(one.did, [`start ${S} tor`]);
  const two = player({ choices: async () => ({ showTitle: false, stopOnLock: true, playTor: true }) });
  await playAir(station, false, two.deps);
  assert.deepEqual(two.did, [`start ${S} tor locks`]);
});

test('refused at the warning, or with no link to play, nothing plays', async () => {
  const one = player({ ask: async () => null });
  await playAir(station, false, one.deps);
  await playAir({ ...station, text: 'Kiss' }, false, one.deps);
  assert.deepEqual(one.did, []);
  assert.equal(airStarting(), null);
});

test('tapped twice, it starts once; another tapped meanwhile takes its place', async () => {
  const asked = gate<boolean>();
  const one = player({ ask: () => asked.wait });
  const first = playAir(station, false, one.deps);
  await settle();
  assert.equal(airStarting(), S);
  await playAir(station, false, one.deps);
  const other = player();
  await playAir(channel, false, other.deps);
  asked.open(false);
  await first;
  assert.deepEqual(one.did, []);
  assert.deepEqual(other.did, [`start ${C}`, 'watch']);
  assert.equal(airStarting(), null);
});

test('a server or Tor that never answers holds up nothing else', async () => {
  const one = player({ start: () => new Promise(() => undefined) });
  void playAir(station, false, one.deps);
  await settle();
  assert.equal(airStarting(), S);
  const other = player();
  await playAir(channel, false, other.deps);
  assert.deepEqual(other.did, [`start ${C}`, 'watch']);
});

test('one that fails says so, and can be tapped again', async () => {
  let fails = true;
  const one = player();
  const start = one.deps.start;
  one.deps.start = async (...given) => {
    if (fails) throw new Error('no Tor');
    await start(...given);
  };
  await playAir(station, false, one.deps);
  fails = false;
  await playAir(station, false, one.deps);
  assert.deepEqual(one.did, ['fail no Tor', `start ${S}`]);
});

test('the chat closed while it starts: a station goes on, a channel stops', async () => {
  for (const [message, id, ends] of [[station, S, []], [channel, C, ['stop']]] as const) {
    const tor = gate<void>();
    let here = true;
    const one = player({ here: () => here });
    const start = one.deps.start;
    one.deps.start = async (...given) => {
      await tor.wait;
      await start(...given);
    };
    const going = playAir(message, true, one.deps);
    await settle();
    here = false;
    tor.open();
    await going;
    assert.deepEqual(one.did, [`start ${id} tor`, ...ends]);
  }
});

test('hidden chats closed while it is asked or starts: nothing of theirs plays on', async () => {
  let open = true;
  const asked = gate<boolean>();
  const one = player({ hidden: true, open: () => open, ask: () => asked.wait });
  const going = playAir(station, false, one.deps);
  await settle();
  open = false;
  asked.open(false);
  await going;
  assert.deepEqual(one.did, []);

  open = true;
  const tor = gate<void>();
  const two = player({ hidden: true, open: () => open });
  const start = two.deps.start;
  two.deps.start = async (...given) => {
    await tor.wait;
    await start(...given);
  };
  const later = playAir(station, true, two.deps);
  await settle();
  open = false;
  tor.open();
  await later;
  assert.deepEqual(two.did, [`start ${S} tor locks`, 'stop']);
});

test('the chat closed while the place’s choices are read: nothing is asked of no one', async () => {
  let here = true;
  let asked = 0;
  const choices = gate<{ showTitle: boolean; stopOnLock: boolean; playTor: boolean }>();
  const one = player({
    here: () => here,
    choices: () => choices.wait,
    ask: async (_air, tor) => {
      asked++;
      return tor;
    },
  });
  const played = playAir(station, false, one.deps);
  here = false;
  choices.open({ showTitle: false, stopOnLock: false, playTor: false });
  await played;
  assert.equal(asked, 0);
  assert.deepEqual(one.did, []);
  assert.equal(airStarting(), null);
});
