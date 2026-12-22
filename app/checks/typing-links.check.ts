// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// «Typing…» straight between two phones (lib/typing-links.ts, #123): two places with stand-in
// WebRTC, whose signals go to each other as a chat's encrypted messages would, and whose channels
// are joined once both ends are made.
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { carriedOf, toCarry } from '../lib/chat-parts';
import type { ConnectionConfig, DataChannel, Rtc } from '../lib/call';
import { checkedLinkSaid, checkedLinkSignal, TypingLinks, type LinkSaid, type LinkSignal } from '../lib/typing-links';
import { FakeConnection } from './fake-rtc';

class FakeChannel implements DataChannel {
  readyState = 'connecting';
  other: FakeChannel | null = null;
  sent: string[] = [];
  private listeners: Record<string, ((event: { data?: unknown }) => void)[]> = {};
  send(data: string) {
    if (this.readyState !== 'open') throw new Error('not open');
    this.sent.push(data);
    this.other?.emit('message', { data });
  }
  close() {
    if (this.readyState === 'closed') return;
    this.readyState = 'closed';
    this.emit('close', {});
    const other = this.other;
    this.other = null;
    if (other && other.readyState !== 'closed') other.close();
  }
  addEventListener(type: string, listener: (event: { data?: unknown }) => void) {
    (this.listeners[type] ??= []).push(listener);
  }
  emit(type: string, event: { data?: unknown }) {
    for (const listener of this.listeners[type] ?? []) listener(event);
  }
  open() {
    this.readyState = 'open';
    this.emit('open', {});
  }
}

class ChannelConnection extends FakeConnection {
  channel: FakeChannel | null = null;
  label = '';
  init: unknown = null;
  createDataChannel(label: string, init: unknown) {
    this.label = label;
    this.init = init;
    this.channel = new FakeChannel();
    return this.channel;
  }
}

type Side = { name: string; links: TypingLinks; rtc: Rtc; made: ChannelConnection[]; heard: string[]; allowed: boolean; sent: LinkSignal[] };

// Two phones, A and B, each the other's contact. Signals go after a turn, as messages do.
function pair() {
  const sides: Record<string, Side> = {};
  const make = (name: string, other: string): Side => {
    const made: ChannelConnection[] = [];
    const rtc: Rtc = {
      connect(config: ConnectionConfig) {
        const connection = new ChannelConnection(config);
        made.push(connection);
        return connection;
      },
      async media() {
        throw new Error('no media for a link');
      },
    };
    const side: Side = {
      name,
      rtc,
      made,
      heard: [],
      allowed: true,
      sent: [],
      links: new TypingLinks({
        rtc,
        allowed: () => side.allowed,
        helpers: async () => ['stun:helper.example.org:3478'],
        async send(peer: string, signal: LinkSignal) {
          assert.equal(peer, other);
          // As it goes inside an encrypted message, and is read on the other side.
          const came = carriedOf(JSON.parse(JSON.stringify(toCarry({ tl: signal }, false))) as Record<string, unknown>).tl;
          assert.ok(came);
          side.sent.push(came);
          setTimeout(() => void sides[other].links.signal(name, came), 1);
        },
        heard: (peer: string, said: LinkSaid) => side.heard.push(`${peer}:${said.g ?? 'chat'}`),
      }),
    };
    return side;
  };
  sides.A = make('A', 'B');
  sides.B = make('B', 'A');
  return sides as { A: Side; B: Side };
}

// In short steps, not in one wait: what is sent back and forth goes one timer after another, and on a
// busy computer that stalls once, one long wait may end before the second of them had its turn.
async function turn(ms = 60) {
  for (let left = ms; left > 0; left -= 5) await new Promise((resolve) => setTimeout(resolve, 5));
}

// The two channels of the links now: joined, and open on both sides.
function join(a: Side, b: Side) {
  const ca = a.made.at(-1)!.channel!;
  const cb = b.made.at(-1)!.channel!;
  ca.other = cb;
  cb.other = ca;
  ca.open();
  cb.open();
}

test('a link opens from one side, and typing goes over it both ways', async () => {
  const { A, B } = pair();
  assert.equal(A.links.say('B', { t: 1 }), false);
  A.links.want('B');
  await turn();
  assert.deepEqual(
    A.sent.map((s) => s.k),
    ['o'],
  );
  assert.deepEqual(
    B.sent.map((s) => s.k),
    ['a'],
  );
  assert.equal(A.sent[0].i, B.sent[0].i);
  // One data channel, agreed on both sides, with helper servers to find the internet address.
  const connection = A.made[0];
  assert.equal(connection.label, 'erevos-typing');
  assert.deepEqual(connection.init, { negotiated: true, id: 7, ordered: false, maxRetransmits: 0 });
  assert.deepEqual(connection.config.iceServers, [{ urls: ['stun:helper.example.org:3478'] }]);
  assert.equal(connection.remote?.type, 'answer');
  join(A, B);
  assert.ok(A.links.isOpen('B') && B.links.isOpen('A'));
  assert.equal(A.links.say('B', { t: 1 }), true);
  assert.equal(B.links.say('A', { t: 1, g: 'ab'.repeat(32) }), true);
  assert.deepEqual(B.heard, ['A:chat']);
  assert.deepEqual(A.heard, [`B:${'ab'.repeat(32)}`]);
  // Wanted again while there: nothing new is made.
  A.links.want('B');
  await turn();
  assert.equal(A.made.length, 1);
  A.links.closeAll();
  assert.equal(A.links.say('B', { t: 1 }), false);
  assert.ok(!B.links.isOpen('A'));
  B.links.closeAll();
});

test('a phone that may not link answers no, and is not asked again for a while', async () => {
  const { A, B } = pair();
  B.allowed = false;
  A.links.want('B');
  await turn();
  assert.deepEqual(
    B.sent.map((s) => s.k),
    ['x'],
  );
  // No answer with its address, nothing made on its side.
  assert.equal(B.made.length, 0);
  assert.equal(A.links.count(), 0);
  assert.ok(A.made[0].closed);
  A.links.want('B');
  await turn();
  assert.equal(A.made.length, 1);
  A.links.closeAll();
  B.links.closeAll();
});

test('a phone not allowed makes no link, and one that stops being allowed lets it go', async () => {
  const { A, B } = pair();
  A.allowed = false;
  A.links.want('B');
  await turn();
  assert.equal(A.made.length, 0);
  A.allowed = true;
  A.links.want('B');
  await turn();
  join(A, B);
  assert.ok(A.links.isOpen('B'));
  A.allowed = false;
  assert.equal(A.links.say('B', { t: 1 }), false);
  assert.equal(A.links.count(), 0);
  assert.ok(A.made[0].closed);
  A.links.closeAll();
  B.links.closeAll();
});

test('both offering at once end with one link, the lower offer', async () => {
  const { A, B } = pair();
  A.links.want('B');
  B.links.want('A');
  await turn(120);
  assert.equal(A.links.count(), 1);
  assert.equal(B.links.count(), 1);
  const offers = [...A.sent, ...B.sent].filter((s) => s.k === 'o').map((s) => s.i);
  const answers = [...A.sent, ...B.sent].filter((s) => s.k === 'a').map((s) => s.i);
  assert.equal(offers.length, 2);
  assert.deepEqual(answers, [offers.sort()[0]]);
  // The connections that stay are those of the lower offer, one on each side.
  const liveA = A.made.filter((c) => !c.closed);
  const liveB = B.made.filter((c) => !c.closed);
  assert.equal(liveA.length, 1);
  assert.equal(liveB.length, 1);
  liveA[0].channel!.other = liveB[0].channel!;
  liveB[0].channel!.other = liveA[0].channel!;
  liveA[0].channel!.open();
  liveB[0].channel!.open();
  assert.equal(A.links.say('B', { t: 1 }), true);
  assert.deepEqual(B.heard, ['A:chat']);
  A.links.closeAll();
  B.links.closeAll();
});

test('a channel that closes, or a connection that fails, lets the link go', async () => {
  const { A, B } = pair();
  A.links.want('B');
  await turn();
  join(A, B);
  B.made[0].channel!.close();
  assert.equal(A.links.count(), 0);
  assert.equal(B.links.count(), 0);
  A.links.closeAll();
  A.links.want('B');
  await turn();
  join(A, B);
  A.made[1].connectionState = 'failed';
  A.made[1].emit('connectionstatechange');
  assert.equal(A.links.count(), 0);
  A.links.closeAll();
  B.links.closeAll();
});

test('only what is ours is taken from a link, and from a signal', () => {
  assert.deepEqual(checkedLinkSaid('{"t":1}'), { t: 1 });
  assert.deepEqual(checkedLinkSaid(`{"t":1,"g":"${'0f'.repeat(32)}"}`), { t: 1, g: '0f'.repeat(32) });
  assert.equal(checkedLinkSaid('{"t":2}'), null);
  assert.equal(checkedLinkSaid('{"t":1,"g":"nope"}'), null);
  assert.equal(checkedLinkSaid(`{"t":1,"x":"${'a'.repeat(300)}"}`), null);
  assert.equal(checkedLinkSaid('not json'), null);
  assert.equal(checkedLinkSaid(new Uint8Array(3)), null);
  const i = '0123456789abcdef';
  assert.deepEqual(checkedLinkSignal({ i, k: 'x' }), { i, k: 'x' });
  assert.deepEqual(checkedLinkSignal({ i, k: 'o', s: 'v=0' }), { i, k: 'o', s: 'v=0' });
  assert.equal(checkedLinkSignal({ i, k: 'o' }), null);
  assert.equal(checkedLinkSignal({ i: 'short', k: 'x' }), null);
  assert.equal(checkedLinkSignal({ i, k: 'a', s: 'x'.repeat(100_000) }), null);
  // It goes only as a signal, never with words.
  assert.deepEqual(toCarry({ tl: { i, k: 'x' } }, true), {});
  assert.deepEqual(toCarry({ tl: { i, k: 'x' } }, false), { tl: { i, k: 'x' } });
});

test('an offer is answered only while this phone shows online to them, and not again at once', async () => {
  const { A, B } = pair();
  let shows = false;
  // As the place says it: B answers only while A shows online to it, and Erevos shows.
  (B.links as unknown as { place: { mayAnswer?: (peer: string) => boolean } }).place.mayAnswer = () => shows;
  A.links.want('B');
  await turn();
  // Let go, with no word: no answer, and no "no" either.
  assert.deepEqual(B.sent, []);
  assert.equal(B.made.length, 0);
  A.links.closeAll();
  shows = true;
  A.links.want('B');
  await turn();
  assert.deepEqual(
    (B.sent as LinkSignal[]).map((s) => s.k),
    ['a'],
  );
  // The link goes, and is asked for again at once: not answered within ANSWER_EVERY.
  A.links.closeAll();
  B.links.close('A');
  A.links.want('B');
  await turn();
  assert.equal(B.sent.length, 1);
  A.links.closeAll();
  B.links.closeAll();
});
