// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Erevos over a Meshtastic LoRa radio (lib/lora.ts, lib/meshtastic.ts): phones with a radio each,
// and radios that speak as Meshtastic's do to the phone and hear each other on the air, carry
// nearby messages (lib/nearby.ts) sealed by the real Rust core built to WebAssembly by
// checks/build-core.mjs. The checks with the core are skipped, with a note, when that build is missing.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { atMostPower, keepRadio, Lora, packetKey, piecesOf, reconnectWait, type LoraSent, type LoraTiming, type RadioStore, type SavedRadio } from '../lib/lora';
import { phoneCountry, regionFor, suggestion, zoneCountry } from '../lib/lora-region';
import { loraSent, loraSentFrom, loraSentState } from '../lib/lora-sent';
import { ADMIN_APP, CONFIG_ONLY, fromRadio, loraWith, PRIVATE_APP, quieted, readFromRadio, TEXT_APP, toRadioPacket, type FromRadio } from '../lib/meshtastic';
import { framesOf, Nearby, NoWayError, TooLargeForLoraError } from '../lib/nearby';
import { RelayError } from '../lib/relay';
import { newSmallKey, sealSmall } from '../lib/small-packet';
import { files } from './files-memory';

const require = createRequire(import.meta.url);
const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const ready = existsSync(built);
if (ready) {
  const wasm = require(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(
    Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core,
  );
} else {
  console.log('Skipping the LoRa checks with the core: build it first with node checks/build-core.mjs');
}

const until = async (what: string, done: () => boolean, within = 5000) => {
  const start = Date.now();
  while (!done()) {
    if (Date.now() - start > within) throw new Error(`waited in vain for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
};

const FAST: LoraTiming = { reconnectAfter: 30, answerWithin: 2000, retryAfter: 30, dropAfter: 60_000 };

/**
 * A Meshtastic radio as the phone sees it over Bluetooth: it tells its settings when asked, says
 * whether it took each packet (`answer`, Meshtastic's error code, or null for no word), and the
 * radios on the same air hear what it sends. Given settings, it restarts, as Meshtastic radios do
 * once the settings are committed; `takesSettings` false, it restarts without them.
 */
class Radio {
  readonly air: Radio[];
  readonly node: number;
  lora: Lora | null = null;
  up = false;
  connects = 0;
  written: { id: number; payload: Uint8Array }[] = [];
  // Each packet's hop limit and whether it wants an ack, as written.
  hops: { hopLimit: number; wantAck: boolean }[] = [];
  texts: { portnum: number; payload: Uint8Array }[] = [];
  answer: (id: number) => number | null = () => 0;
  // Whether the air loses a piece this radio sent, before the others hear it.
  loses: (payload: Uint8Array) => boolean = () => false;
  // Its own settings, as Config.device and Config.position say them.
  device = fromRadio.device(0, 900);
  position = fromRadio.position(1, true, 600);
  loraConfig = fromRadio.lora(3, 3);
  admin: ReturnType<typeof fromRadio.admin>[] = [];
  takesSettings = true;
  private staged: { device?: Uint8Array; position?: Uint8Array; lora?: Uint8Array; removeFixed?: boolean } = {};

  constructor(air: Radio[], node: number) {
    this.air = air;
    this.node = node;
    air.push(this);
  }

  connect() {
    this.connects++;
    setTimeout(() => {
      this.up = true;
      this.lora?.meshState('up');
    }, 1);
  }

  disconnect() {
    this.up = false;
  }

  write(bytes: Uint8Array): boolean {
    if (!this.up) return false;
    const said = fromRadio.read(bytes);
    const lora = this.lora!;
    if ('wantConfig' in said) {
      setTimeout(() => {
        for (const reply of [
          fromRadio.myInfo(this.node),
          fromRadio.nodeInfo(this.node, `Radio ${this.node}`, 'R'),
          fromRadio.nodeInfo(77, 'Someone else', 'S'),
          this.loraConfig,
          this.device,
          this.position,
          fromRadio.configComplete(said.wantConfig),
        ])
          lora.meshData(reply);
      }, 1);
      return true;
    }
    if (said.portnum === ADMIN_APP) {
      assert.equal(said.to, this.node, 'settings go to the own radio only');
      this.settings(fromRadio.admin(said.payload));
      return true;
    }
    assert.ok(said.portnum === PRIVATE_APP || said.portnum === TEXT_APP);
    this.hops.push({ hopLimit: said.hopLimit, wantAck: said.wantAck });
    this.texts.push({ portnum: said.portnum, payload: said.payload });
    this.written.push({ id: said.id, payload: said.payload });
    const res = this.answer(said.id);
    setTimeout(() => {
      if (res === null) return;
      lora.meshData(fromRadio.queue(res, 15, said.id));
      if (res === 0 && !this.loses(said.payload)) for (const other of this.air) if (other !== this && other.up) other.lora?.meshData(fromRadio.heard(this.node, bytes));
    }, 1);
    return true;
  }

  private settings(admin: ReturnType<typeof fromRadio.admin>) {
    this.admin.push(admin);
    if (admin.begin) this.staged = {};
    else if (admin.removeFixedPosition) this.staged.removeFixed = true;
    else if (admin.device) this.staged.device = admin.device;
    else if (admin.position) this.staged.position = admin.position;
    else if (admin.lora) this.staged.lora = admin.lora.bytes;
    else if (admin.commit) {
      if (this.takesSettings) {
        if (this.staged.device) this.device = fromRadio.config(1, this.staged.device);
        if (this.staged.position) this.position = fromRadio.config(2, this.staged.position);
        if (this.staged.lora) this.loraConfig = fromRadio.config(6, this.staged.lora);
      }
      // It restarts: the phone's Bluetooth link drops, and it is back a moment later.
      setTimeout(() => {
        this.up = false;
        this.lora?.meshState('down', 'The radio is out of reach.');
      }, 1);
    }
  }
}

// What a radio's own settings say (FromRadio with Config.device or Config.position).
const deviceOf = (b: Uint8Array) => readFromRadio(b) as Extract<FromRadio, { kind: 'device' }>;
const roleOf = (b: Uint8Array) => deviceOf(b).role;
function positionOf(b: Uint8Array) {
  const position = readFromRadio(b) as Extract<FromRadio, { kind: 'position' }>;
  return { gpsMode: position.gpsMode, fixed: position.fixed, broadcastSecs: fromRadio.field(position.bytes, 1) };
}

/** A phone with a LoRa radio: its nearby messages over it, and what came. */
function phone(air: Radio[], node: number, timing = FAST) {
  const radio = new Radio(air, node);
  const lora = new Lora(radio, timing);
  radio.lora = lora;
  const nearby = new Nearby();
  const came: { link: string; packet: Uint8Array }[] = [];
  const links: string[] = [];
  nearby.start((link, text) => lora.sendFrame(link, text));
  lora.onLink((link) => {
    links.push(link);
    nearby.linkUp(link);
  });
  const listen = () =>
    lora.onText((link, text) => {
      const packet = nearby.frameIn(link, text);
      if (packet) came.push({ link, packet });
    });
  return { radio, lora, nearby, came, links, listen };
}

const message = (r: Received) => {
  assert.equal(r.kind, 'message');
  return r as Extract<Received, { kind: 'message' }>;
};

test('a packet goes in pieces that fit a Meshtastic packet, with a spare for every four', () => {
  for (const [size, pieces, spares] of [
    [1, 1, 0],
    [218, 1, 0],
    [219, 2, 1],
    [314, 2, 1],
    [1082, 5, 2],
    [1472, 7, 2],
    [3072, 15, 4],
    // Too long for pieces with room for spares: as before, with none.
    [16 * 218 + 1, 16, 0],
  ]) {
    const all = piecesOf(randomBytes(size))!;
    assert.ok(all.every((piece) => piece.length <= 228));
    assert.equal(all.filter((piece) => piece[1] === 0x31).length, pieces, `${size} bytes`);
    assert.equal(all.filter((piece) => piece[1] === 0x32).length, spares, `${size} bytes`);
    // The pieces go first, and an Erevos from before spares reads them as it did.
    assert.ok(all.slice(0, pieces).every((piece) => piece[0] === 0x45 && piece[1] === 0x31));
  }
  assert.equal(piecesOf(randomBytes(16 * 221 + 1)), null, 'too many pieces');
});

test('pieces lost on the air are made up from the spares, and more lost than spares is lost', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  const b = phone(air, 2);
  b.listen();
  a.lora.turnOn('A');
  b.lora.turnOn('B');
  await until('both links', () => a.links.length === 1 && b.links.length === 1);
  // Of a packet of 7 pieces and 2 spares, its 2nd and 5th pieces are lost.
  let n = 0;
  a.radio.loses = () => [1, 4].includes(n++ % 9);
  const packet = randomBytes(1472);
  assert.equal(a.lora.sendFrame(a.links[0], framesOf(packet)![0]), true);
  await until('the packet', () => b.came.length === 1);
  assert.deepEqual(b.came[0].packet, packet);
  // Its spares lost instead: the pieces are enough.
  n = 0;
  a.radio.loses = () => n++ % 9 >= 7;
  const second = randomBytes(1082 + 390);
  assert.equal(a.lora.sendFrame(a.links[0], framesOf(second)![0]), true);
  await until('the second', () => b.came.length === 2);
  assert.deepEqual(b.came[1].packet, second);
  // Three of its pieces lost, with two spares: it never comes.
  n = 0;
  a.radio.loses = () => [0, 2, 6].includes(n++ % 9);
  assert.equal(a.lora.sendFrame(a.links[0], framesOf(randomBytes(1472))![0]), true);
  await until('all sent', () => a.lora.state().waiting === 0);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(b.came.length, 2);
  a.lora.turnOff();
  b.lora.turnOff();
});

test('a radio that does not link is tried later each time, and soon again once it linked (#156)', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 9].map((n) => reconnectWait(30_000, n)), [30_000, 60_000, 120_000, 240_000, 300_000, 300_000, 300_000]);
  const lora = readFileSync('lib/lora.ts', 'utf8');
  assert.match(lora, /: reconnectWait\(this\.timing\.reconnectAfter, this\.failedTries\);\s*this\.reconnect = setTimeout\(\(\) => this\.connect\(\), wait\);/);
  assert.match(lora, /state === 'up'\) \{\n\s+this\.failedTries = 0;/);
});

test('a radio waiting to be tried again is tried at once as Erevos comes to the front (#156)', async () => {
  const air: Radio[] = [];
  const slow: LoraTiming = { ...FAST, reconnectAfter: 60_000 };
  const a = phone(air, 0x0a0b0c0e, slow);
  a.lora.turnOn('AA:BC');
  await until('the link', () => a.links.length === 1);
  a.radio.up = false;
  a.lora.meshState('down', 'Out of reach');
  const before = a.radio.connects;
  a.lora.tryNow();
  assert.equal(a.radio.connects, before + 1, 'linked again at once, not in a minute');
  assert.equal(a.lora.state().status, 'connecting');
  // Not waiting: nothing to do.
  a.lora.tryNow();
  assert.equal(a.radio.connects, before + 1);
  a.lora.turnOff();
  const radio = readFileSync('lib/radio.ts', 'utf8');
  assert.match(radio, /AppState\.addEventListener\('change', \(state\) => \{\n\s+if \(state === 'active'\) lora\.tryNow\(\);/);
});

test('a radio away for an hour is tried every ten minutes only, in the background too (#208)', async () => {
  const air: Radio[] = [];
  // Tried every 5 ms; «an hour» here is 60 ms, «ten minutes» 80 ms.
  const quick: LoraTiming = { ...FAST, reconnectAfter: 5, quietAfter: 60, slowEvery: 80 };
  const a = phone(air, 0x0a0b0c0f, quick);
  a.lora.turnOn('AA:BD');
  await until('the link', () => a.links.length === 1);
  // Turned off, or left at home: each try ends out of reach.
  const away = () => {
    a.radio.connects++;
    setTimeout(() => a.lora.meshState('down', 'Out of reach'), 1);
  };
  a.radio.connect = away;
  a.radio.up = false;
  a.lora.meshState('down', 'Out of reach');
  await until('tried a few times', () => a.radio.connects >= 4);
  await new Promise((r) => setTimeout(r, 150));
  // Slow now: in 200 ms, two or three tries, not forty.
  const slowFrom = a.radio.connects;
  await new Promise((r) => setTimeout(r, 200));
  const slowTries = a.radio.connects - slowFrom;
  assert.ok(slowTries >= 1 && slowTries <= 3, `tries while slow: ${slowTries}`);
  assert.equal(a.lora.state().status, 'down');
  // Erevos comes to the front: tried at once.
  const before = a.radio.connects;
  a.lora.tryNow();
  assert.equal(a.radio.connects, before + 1);
  // Turned on again, Erevos in the background: the next slow try links it, and the hour counts anew.
  a.radio.connect = Radio.prototype.connect.bind(a.radio);
  await until('linked again by itself', () => a.lora.state().status !== 'down' && a.lora.state().status !== 'connecting');
  a.lora.turnOff();
  const lora = readFileSync('lib/lora.ts', 'utf8');
  assert.match(lora, /export const LINK_QUIET_AFTER = 60 \* 60_000;\nexport const LINK_SLOW_EVERY = 10 \* 60_000;/);
});

test('a radio turned on links, tells its name and region, and is one slow link', async () => {
  const air: Radio[] = [];
  const a = phone(air, 0x0a0b0c0d);
  assert.equal(a.lora.state().status, 'off');
  a.lora.turnOn('AA:BB');
  assert.equal(a.lora.state().status, 'connecting');
  await until('the link', () => a.links.length === 1);
  assert.equal(a.links[0], 'lora-0a0b0c0d');
  assert.deepEqual(a.lora.state(), { status: 'up', detail: '', address: 'AA:BB', name: 'Radio 168496141', region: 3, transmits: true, hopLimit: 3, txPower: 0, waiting: 0, notQuiet: false });
  // A slow link is not a phone nearby.
  assert.equal(a.nearby.count(), 0);
  // Gone, it links again a while later, as the same link.
  a.radio.up = false;
  a.lora.meshState('down', 'Out of reach');
  assert.deepEqual([a.lora.state().status, a.lora.state().detail], ['down', 'Out of reach']);
  await until('the link again', () => a.links.length === 2);
  assert.equal(a.radio.connects, 2);
  assert.equal(a.links[1], 'lora-0a0b0c0d');
  a.lora.turnOff();
  assert.equal(a.lora.state().status, 'off');
  assert.equal(a.radio.up, false);
});

test('with no relay and no phone near, a message goes over LoRa, end-to-end encrypted, and only when small', { skip: !ready }, async () => {
  files.clear();
  const air: Radio[] = [];
  const a = phone(air, 1);
  const b = phone(air, 2);
  a.listen();
  b.listen();
  a.lora.turnOn('A');
  b.lora.turnOn('B');
  await until('both links', () => a.links.length === 1 && b.links.length === 1);

  const alice = await E2E.open('space', 0, randomBytes(32));
  const bob = await E2E.open('space', 1, randomBytes(32));
  const { identity: bobId } = await alice.addContact({ senderHex: '', key: toBase64Url(bob.bundle) }, '');
  const hi = await alice.seal(bobId, 'over LoRa, no internet', '');
  assert.equal(await a.nearby.deliver(bobId, [hi.first!, hi.packet], null, null, true), 'lora');
  await until('both packets', () => b.came.length === 2);
  const [hello, text] = b.came.splice(0);
  assert.equal(message(await bob.receive(hello.packet)).request, true);
  const got = message(await bob.receive(text.packet));
  assert.equal(got.text, 'over LoRa, no internet');

  // Bob answers the contact heard on LoRa.
  b.nearby.heardOn(got.identity, text.link);
  assert.equal(b.nearby.isNear(got.identity), false, 'LoRa is not nearby');
  await bob.acceptRequest(got.identity);
  const answer = await bob.seal(got.identity, 'got it', '', { got: [got.tag] });
  assert.equal(await b.nearby.deliver(got.identity, answer.first ? [answer.first, answer.packet] : [answer.packet], null, null, true), 'lora');
  await until('the answer', () => a.came.length > 0);
  const back = a.came.splice(0);
  assert.deepEqual(message(await alice.receive(back[back.length - 1].packet)).got, [hi.tag]);

  // What is only a mark, or too large, as a voice message, does not go over LoRa.
  const written = a.radio.written.length;
  const mark = await alice.seal(bobId, '', '', { read: [got.tag] });
  await assert.rejects(a.nearby.deliver(bobId, [mark.packet], null, null, false), NoWayError);
  const voice = await alice.sealVoice(bobId, randomBytes(8000), 1000, '');
  await assert.rejects(a.nearby.deliver(bobId, voice.packets, null, null, true), TooLargeForLoraError);
  // With the relay up, it goes through the relay only.
  const later = await alice.seal(bobId, 'through the relay', '');
  assert.equal(await a.nearby.deliver(bobId, [later.packet], async () => undefined, null, true), 'relay');
  // The relay down, LoRa takes it.
  const down = async () => {
    throw new Error('Relay unreachable');
  };
  assert.equal(await a.nearby.deliver(bobId, [later.packet], down, null, true), 'lora');
  await until('its pieces', () => a.radio.written.length === written + piecesOf(later.packet)!.length);
  // A mark with the relay down: the relay's error, not LoRa.
  await assert.rejects(a.nearby.deliver(bobId, [mark.packet], down, null, false), /Relay unreachable/);
  a.lora.turnOff();
  b.lora.turnOff();
});

test('pieces wait for the radio to take each, and one it refused goes again, in order', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  const b = phone(air, 2);
  b.listen();
  a.lora.turnOn('A');
  b.lora.turnOn('B');
  await until('both links', () => a.links.length === 1 && b.links.length === 1);
  // The first try of each third piece: over the air time its region allows (Meshtastic's 9).
  let tries = 0;
  a.radio.answer = () => (++tries % 3 === 0 ? 9 : 0);
  const packets = [randomBytes(1082), randomBytes(314), randomBytes(1472)];
  for (const packet of packets) assert.equal(a.lora.sendFrame(a.links[0], framesOf(packet)![0]), true);
  await until('all three', () => b.came.length === 3);
  // Their spares go after them, though the packets came whole without them.
  await until('the spares sent', () => a.lora.state().waiting === 0);
  assert.deepEqual(
    b.came.map(({ packet }) => packet),
    packets,
  );
  // The pieces refused went again, each with a new id, as the radio drops an id it saw.
  const ids = a.radio.written.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(a.radio.written.length, tries);
  assert.ok(tries > 5 + 2 + 7);
  assert.equal(a.lora.state().waiting, 0);
  // A packet from this radio itself, heard back, is not taken.
  const own = toRadioPacket({ id: 5, channel: 0, portnum: PRIVATE_APP, payload: piecesOf(randomBytes(10))![0], hopLimit: 0, wantAck: true });
  b.lora.meshData(fromRadio.heard(2, own));
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(b.came.length, 3);
  a.lora.turnOff();
  b.lora.turnOff();
});

test('with too much waiting it takes no more, and says the link again once there is room', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1, { ...FAST, answerWithin: 60_000 });
  a.lora.turnOn('A');
  await until('the link', () => a.links.length === 1);
  // The radio says nothing for now.
  const held: number[] = [];
  a.radio.answer = (id) => {
    held.push(id);
    return null;
  };
  let taken = 0;
  while ((await a.nearby.deliver('someone', [randomBytes(1082)], null, null, true).catch(() => 'none')) === 'lora') taken++;
  assert.equal(taken, 6, '48 pieces at most, 7 each with their spares');
  // Nearby took the link as gone: even a small one finds no way.
  await assert.rejects(a.nearby.deliver('someone', [randomBytes(300)], null, null, true), NoWayError);
  // The radio takes them now.
  a.radio.answer = () => 0;
  a.lora.meshData(fromRadio.queue(0, 15, held[0]));
  await until('the link said again', () => a.links.length === 2);
  assert.equal(await a.nearby.deliver('someone', [randomBytes(300)], null, null, true), 'lora');
  await until('all sent', () => a.lora.state().waiting === 0);
  a.lora.turnOff();
});

test('what came while no chat was open is kept for the next one', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  const b = phone(air, 2);
  a.lora.turnOn('A');
  b.lora.turnOn('B');
  await until('both links', () => a.links.length === 1 && b.links.length === 1);
  const packet = randomBytes(500);
  assert.equal(a.lora.sendFrame(a.links[0], framesOf(packet)![0]), true);
  await until('sent', () => a.lora.state().waiting === 0);
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(b.came.length, 0);
  const stop = b.listen();
  assert.deepEqual(
    b.came.map((c) => c.packet),
    [packet],
  );
  stop();
  // Opened again: kept still, but taken already.
  b.listen();
  assert.equal(b.came.length, 1);
  a.lora.turnOff();
  b.lora.turnOff();
});

test('a radio asked only for its settings', async () => {
  const air: Radio[] = [];
  const a = phone(air, 9);
  let asked = 0;
  const write = a.radio.write.bind(a.radio);
  a.radio.write = (bytes) => {
    const said = fromRadio.read(bytes);
    if ('wantConfig' in said) asked = said.wantConfig;
    return write(bytes);
  };
  a.lora.turnOn('A');
  await until('the link', () => a.links.length === 1);
  assert.equal(asked, CONFIG_ONLY);
  // Rebooted, it is asked again, and the link stays the same.
  a.lora.meshData(Uint8Array.from([0x40, 0x01]));
  assert.equal(a.lora.state().status, 'starting');
  await until('up again', () => a.lora.state().status === 'up');
  assert.deepEqual(a.links, ['lora-00000009', 'lora-00000009']);
  a.lora.turnOff();
});

test('a slow link gets nothing carried for others, and says when something is too large for it', async () => {
  const sent: { link: string; text: string }[] = [];
  const near = new Nearby();
  near.start((link, text) => {
    sent.push({ link, text });
    return true;
  });
  const carry = async () => [{ url: 'wss://relay.example', sealed: randomBytes(400) }];
  near.linkUp('lora-00000001');
  // Only LoRa is up: the message goes on it, but not sealed for the relay, as phones nearby would carry it.
  assert.equal(await near.deliver('someone', [randomBytes(314)], null, carry, true), 'lora');
  assert.ok(sent.length > 0 && sent.every(({ text }) => text.startsWith('EVN1:')));
  // A phone nearby too: it gets the carried one, LoRa still does not.
  sent.length = 0;
  near.linkUp('ble-link-AA');
  assert.equal(await near.deliver('someone', [randomBytes(314)], null, carry, true), 'carried');
  assert.deepEqual(
    sent.filter(({ text }) => text.startsWith('EVC1:')).map(({ link }) => link),
    ['ble-link-AA'],
  );
  assert.ok(sent.some(({ link, text }) => link === 'lora-00000001' && text.startsWith('EVN1:')));
  // A new LoRa link is offered nothing carried; a new phone is.
  sent.length = 0;
  near.linkUp('lora-00000002');
  assert.equal(sent.length, 0);
  near.linkUp('ble-link-BB');
  assert.ok(sent.length > 0 && sent.every(({ link, text }) => link === 'ble-link-BB' && text.startsWith('EVC1:')));
  // Too large for LoRa, with only LoRa up: says so.
  const only = new Nearby();
  only.start(() => true);
  only.linkUp('lora-00000001');
  await assert.rejects(only.deliver('someone', [randomBytes(4154)], null, null, true), TooLargeForLoraError);
  await assert.rejects(only.deliver('someone', [randomBytes(300)], null, null, false), NoWayError);
  // And with the relay tried first: it holds what the relay said, so its queue full shows through.
  const full = new RelayError('send: queue is full', 2);
  await assert.rejects(only.deliver('someone', [randomBytes(4154)], () => Promise.reject(full), null, true), (error) => error instanceof TooLargeForLoraError && error.relayError === full);
});

/** The radio set, kept in memory as the phone's secure store would. */
function memoryStore(radio: SavedRadio): RadioStore & { radio: SavedRadio } {
  const store = {
    radio,
    get: async () => store.radio,
    set: async (next: SavedRadio) => {
      store.radio = JSON.parse(JSON.stringify(next)) as SavedRadio;
    },
  };
  return store;
}

test('Erevos keeps the radio from saying its name and where it is, unless it shares, and puts its settings back', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  const store = memoryStore({ address: 'A', name: 'Radio 1' });
  a.lora.onLink(() => void keepRadio(a.lora, store));
  a.lora.turnOn('A');
  // Linked, it is set quiet, restarts, and links again quiet.
  await until('quiet', () => roleOf(a.radio.device) === 8 && a.links.length === 2 && a.lora.state().status === 'up');
  assert.deepEqual(
    a.radio.admin.map((x) => Object.keys(x).filter((k) => k !== 'device' && k !== 'position' && x[k as keyof typeof x] !== undefined)),
    [['begin'], ['removeFixedPosition'], ['gpsMode', 'fixed'], ['role'], ['commit']],
  );
  assert.deepEqual(positionOf(a.radio.position), { gpsMode: 0, fixed: false, broadcastSecs: 600 });
  assert.equal(fromRadio.field(deviceOf(a.radio.device).bytes, 7), 900, 'the rest stays as it was');
  // What it was is kept, to put back.
  assert.ok(store.radio.kept);
  assert.equal(a.lora.state().notQuiet, false);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(a.radio.admin.length, 5, 'quiet already: nothing more');

  // Sharing: its settings from before come back, once; the fixed position was removed with its place.
  store.radio = { ...store.radio, shares: true };
  await keepRadio(a.lora, store);
  await until('back as it was', () => roleOf(a.radio.device) === 0 && a.links.length === 3 && a.lora.state().status === 'up');
  assert.deepEqual(positionOf(a.radio.position), { gpsMode: 1, fixed: false, broadcastSecs: 600 });
  assert.equal(store.radio.kept, undefined);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(a.radio.admin.length, 5 + 4);
  a.lora.turnOff();
});

test('a radio quiet already is left as it is, and one that never takes the settings is tried twice', async () => {
  const quiet = { device: deviceOf(fromRadio.device(8)).bytes, position: (readFromRadio(fromRadio.position(2, false)) as Extract<FromRadio, { kind: 'position' }>).bytes };
  assert.equal(quieted(quiet.device, quiet.position), null);
  assert.ok(quieted(quiet.device, (readFromRadio(fromRadio.position(1, false)) as Extract<FromRadio, { kind: 'position' }>).bytes), 'GPS on');
  const air: Radio[] = [];
  const a = phone(air, 1);
  a.radio.device = fromRadio.device(8);
  a.radio.position = fromRadio.position(2, false);
  const store = memoryStore({ address: 'A', name: 'Radio 1' });
  a.lora.onLink(() => void keepRadio(a.lora, store));
  a.lora.turnOn('A');
  await until('the link', () => a.links.length === 1);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(a.radio.admin.length, 0);
  assert.equal(store.radio.kept, undefined);
  a.lora.turnOff();

  const b = phone(air, 2);
  b.radio.takesSettings = false;
  const other = memoryStore({ address: 'B', name: 'Radio 2' });
  b.lora.onLink(() => void keepRadio(b.lora, other));
  b.lora.turnOn('B');
  await until('three links', () => b.links.length === 3);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(b.radio.admin.filter((x) => x.commit).length, 2);
  assert.equal(b.links.length, 3);
  assert.equal(b.lora.state().notQuiet, true, 'the LoRa screen says so');
  b.lora.turnOff();
  assert.equal(b.lora.state().notQuiet, false);
});

test('Erevos sets the radio\'s region, hops, power and sending itself, the rest of its LoRa settings as they were', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  // A new radio: no region, so it sends nothing; a power set for another region.
  a.radio.loraConfig = fromRadio.lora(0, 0, false, 27);
  assert.equal(a.lora.changeLora({ region: 3 }), false, 'not linked yet');
  a.lora.turnOn('usb:239a:8029');
  await until('the link', () => a.links.length === 1);
  assert.deepEqual([a.lora.state().region, a.lora.state().transmits, a.lora.state().txPower], [0, false, 27]);

  assert.equal(a.lora.changeLora({ region: 3 }), true);
  await until('linked again', () => a.links.length === 2 && a.lora.state().status === 'up');
  // Begin, the LoRa settings, commit: the radio restarts with them.
  assert.deepEqual(
    a.radio.admin.map((x) => (x.begin ? 'begin' : x.commit ? 'commit' : x.lora ? 'lora' : '?')),
    ['begin', 'lora', 'commit'],
  );
  const set = a.radio.admin[1].lora!;
  assert.deepEqual([set.region, set.txPower, set.txEnabled, set.usePreset], [3, 0, true, 1], 'the most power of the new region, sending, the preset kept');
  assert.deepEqual([a.lora.state().region, a.lora.state().transmits, a.lora.state().txPower], [3, true, 0]);

  a.lora.changeLora({ hopLimit: 5 });
  await until('hops', () => a.lora.state().hopLimit === 5 && a.lora.state().status === 'up');
  a.lora.changeLora({ txPower: 10 });
  await until('power', () => a.lora.state().txPower === 10 && a.lora.state().status === 'up');
  a.lora.changeLora({ transmits: false });
  await until('listening only', () => !a.lora.state().transmits && a.lora.state().status === 'up');
  assert.deepEqual([a.lora.state().region, a.lora.state().hopLimit, a.lora.state().txPower], [3, 5, 10], 'each change keeps the others');
  a.lora.turnOff();

  // Hops stay 1 to 7, and power 0 (the most allowed) to 30 dBm.
  const base = (readFromRadio(fromRadio.lora(3, 3)) as Extract<FromRadio, { kind: 'lora' }>).bytes;
  const read = (bytes: Uint8Array) => readFromRadio(fromRadio.config(6, bytes)) as Extract<FromRadio, { kind: 'lora' }>;
  assert.equal(read(loraWith(base, { hopLimit: 12 })).hopLimit, 7);
  assert.equal(read(loraWith(base, { hopLimit: 0 })).hopLimit, 1);
  assert.equal(read(loraWith(base, { txPower: 99 })).txPower, 30);
});

test('the region offered first comes from the phone\'s language settings', () => {
  assert.equal(phoneCountry('el-GR'), 'GR');
  assert.equal(phoneCountry('sr-Latn-RS'), 'RS');
  assert.equal(phoneCountry('en'), '');
  assert.equal(phoneCountry(null), '');
  assert.equal(regionFor('GR'), 3);
  assert.equal(regionFor('rs'), 3);
  assert.equal(regionFor('GB'), 3);
  assert.equal(regionFor('US'), 1);
  assert.equal(regionFor('AU'), 6);
  assert.equal(regionFor('UA'), 15);
  assert.equal(regionFor('ZZ'), 0, 'not known: the user chooses');
});

test('the region offered first comes from the time zone, and none when the language says another', () => {
  assert.equal(zoneCountry('Europe/Athens'), 'EU');
  assert.equal(zoneCountry('Europe/Kyiv'), 'UA');
  assert.equal(zoneCountry('America/New_York'), 'US');
  assert.equal(zoneCountry('Asia/Novosibirsk'), 'RU');
  assert.equal(zoneCountry('Etc/UTC'), '');
  assert.deepEqual(suggestion('Europe/Athens', 'el-GR'), { region: 3, zone: 3, language: 3 });
  // A phone in Greece set to US English: the US region is not offered as if it were sure (#111).
  assert.deepEqual(suggestion('Europe/Athens', 'en-US'), { region: 0, zone: 3, language: 1 });
  assert.equal(suggestion('Europe/Athens', 'en').region, 3, 'a language with no country leaves it to the zone');
  assert.equal(suggestion('America/Chicago', 'en-US').region, 1);
  assert.equal(suggestion(null, 'el-GR').region, 0, 'no zone: the user chooses');
});

test('the most power allowed is known also once the radio wrote back what that is', () => {
  assert.equal(atMostPower(0, 3, null), true);
  // Meshtastic 2.7 writes 0 back as the region's most, 27 dBm in EU_868 (#111).
  assert.equal(atMostPower(27, 3, null), true);
  assert.equal(atMostPower(30, 1, null), true);
  assert.equal(atMostPower(20, 3, null), false);
  assert.equal(atMostPower(22, 3, { most: 22 }), true, 'as this radio wrote it back');
  assert.equal(atMostPower(27, 3, { most: 22 }), false);
  assert.equal(atMostPower(27, null, null), false);
});

test('a radio given its settings as it links takes messages only once it has them, even if it restarts', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  let release: (restarts: boolean) => void = () => undefined;
  a.lora.settleWith(() => new Promise<boolean>((resolve) => (release = resolve)));
  a.lora.turnOn('usb:1');
  await until('its settings read', () => a.lora.state().status === 'starting' && a.radio.up);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(a.lora.link(), null, 'not a link while it is given its settings');
  assert.equal(a.lora.state().status, 'starting');
  assert.equal(a.links.length, 0);
  release(false);
  await until('the link', () => a.links.length === 1);
  assert.equal(a.lora.state().status, 'up');
  a.lora.turnOff();
});

test('most of the hour\'s air spent: a message waits, and the link is said again once the air is back, not lost for good', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  a.lora.turnOn('usb:1');
  await until('the link', () => a.links.length === 1);
  const link = a.links[0];
  // Air spent so that it leaves the hour in a moment.
  const spent = (a.lora as unknown as { air: { at: number; s: number }[] });
  spent.air = [{ at: Date.now() - 3600_000 + 300, s: 10_000 }];
  assert.ok(a.lora.airShare() >= 0.7);
  assert.equal(a.lora.sendFrame(link, framesOf(randomBytes(100))![0]), false);
  assert.equal(a.lora.state().waiting, 0, 'nothing taken');
  await until('the link said again', () => a.links.length === 2, 4000);
  assert.ok(a.lora.airShare() < 0.7);
  assert.ok(a.lora.sendFrame(link, framesOf(randomBytes(100))![0]));
});

test('what became of a packet over LoRa is as the radio says: waiting, sent, passed on, heard by none, dropped', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  a.lora.turnOn('usb:1');
  await until('the link', () => a.links.length === 1);
  const link = a.links[0];
  const send = (size: number) => {
    const packet = randomBytes(size);
    assert.ok(a.lora.sendFrame(link, framesOf(packet)![0]));
    return packetKey(packet);
  };
  const ids = () => a.radio.written.map((w) => w.id);

  // One piece: taken, then another radio passed it on.
  const one = send(100);
  await until('taken', () => a.lora.state().waiting === 0);
  assert.equal(a.lora.sentState(one), 'sent');
  a.lora.meshData(fromRadio.routing(77, ids()[0], 0));
  assert.equal(a.lora.sentState(one), 'sent', 'only what its own radio says counts');
  a.lora.meshData(fromRadio.routing(1, ids()[0], 0));
  assert.equal(a.lora.sentState(one), 'passed');

  // Sent three times with no radio passing it on.
  const two = send(100);
  await until('taken', () => ids().length === 2 && a.lora.state().waiting === 0);
  a.lora.meshData(fromRadio.routing(1, ids()[1], 5));
  assert.equal(a.lora.sentState(two), 'unheard');

  // Not sent, the hour's air time spent: it waits, and goes again.
  const three = send(100);
  await until('taken', () => ids().length === 3 && a.lora.state().waiting === 0);
  a.lora.meshData(fromRadio.routing(1, ids()[2], 9));
  assert.equal(a.lora.sentState(three), 'waiting');
  await until('sent again', () => ids().length === 4 && a.lora.state().waiting === 0);
  assert.deepEqual(a.radio.written[3].payload, a.radio.written[2].payload);
  a.lora.meshData(fromRadio.routing(1, ids()[3], 0));
  assert.equal(a.lora.sentState(three), 'passed');

  // In pieces, with a spare: passed on once enough pieces were, whatever became of the rest.
  const four = send(500);
  const pieces = piecesOf(randomBytes(500))!.length;
  await until('all taken', () => ids().length === 4 + pieces && a.lora.state().waiting === 0);
  const mine = ids().slice(4);
  a.lora.meshData(fromRadio.routing(1, mine[0], 5));
  assert.equal(a.lora.sentState(four), 'sent');
  for (const id of mine.slice(1)) a.lora.meshData(fromRadio.routing(1, id, 0));
  assert.equal(a.lora.sentState(four), 'passed');

  // Unlinked before the radio took it.
  a.radio.answer = () => null;
  const five = send(100);
  assert.equal(a.lora.sentState(five), 'waiting');
  a.lora.turnOff();
  assert.equal(a.lora.sentState(five), 'dropped');
  assert.equal(a.lora.sentState(packetKey(randomBytes(10))), null, 'not sent from here');

  // A message is as far as its least far packet.
  const states = new Map<string, LoraSent>([
    ['a', 'passed'],
    ['b', 'sent'],
  ]);
  loraSentFrom((key) => states.get(key) ?? null);
  const p1 = randomBytes(20);
  const p2 = randomBytes(30);
  states.clear();
  states.set(packetKey(p1), 'passed');
  states.set(packetKey(p2), 'sent');
  loraSent('tag-1', [p1, p2]);
  assert.equal(loraSentState('tag-1'), 'sent');
  states.set(packetKey(p2), 'passed');
  assert.equal(loraSentState('tag-1'), 'passed');
  states.set(packetKey(p1), 'unheard');
  assert.equal(loraSentState('tag-1'), 'unheard');
  assert.equal(loraSentState('tag-2'), null);
  loraSentFrom(() => null);
});

test('what goes to a contact heard over LoRa within the hour goes over it too, with the server\'s copy', async () => {
  const nearby = new Nearby();
  const sent: string[] = [];
  nearby.start((link) => {
    sent.push(link);
    return true;
  });
  nearby.linkUp('lora-1');
  const packet = randomBytes(100);
  const relay = async () => undefined;
  const now = Date.now();
  assert.equal(await nearby.deliver('x', [packet], relay, null, true), 'relay', 'not heard over LoRa: the server only');
  assert.equal(sent.length, 0);
  nearby.heardOn('x', 'lora-1', now);
  assert.equal(await nearby.deliver('x', [packet], relay, null, true), 'relay-lora');
  assert.deepEqual(sent, ['lora-1']);
  assert.equal(await nearby.deliver('x', [packet], relay, null, false), 'relay', 'a mark that need not go over LoRa');
  // Through Nostr's servers, it still went over LoRa too, and is kept so.
  assert.equal(await nearby.deliver('x', [packet], async () => 'nostr' as const, null, true), 'relay-lora');
  // Theirs came through the server: they reach the internet again.
  nearby.heardElsewhere('x');
  assert.equal(await nearby.deliver('x', [packet], relay, null, true), 'relay');
  // Heard over LoRa more than an hour ago.
  nearby.heardOn('y', 'lora-1', now - 3600_001);
  assert.equal(nearby.alsoSlow('y', now), false);
  // Set so by the owner for the chat.
  nearby.slowToo = (identity) => identity === 'z';
  assert.equal(await nearby.deliver('z', [packet], relay, null, true), 'relay-lora');
  // Too large for LoRa: the server's copy only.
  assert.equal(await nearby.deliver('z', [randomBytes(5000)], relay, null, true), 'relay');
  nearby.slowToo = null;
  assert.equal(Nearby.routeOf('lora-1'), 'lora');
  assert.equal(Nearby.routeOf('ble-link-1'), 'nearby');
  assert.equal(Nearby.routeOf('sms'), 'sms');
  assert.equal(Nearby.routeOf(null), undefined);
});

test('the outings\' channels go on the radio together, a second outing too, and no settings go while it restarts', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  a.lora.turnOn('usb:1');
  await until('the link', () => a.links.length === 1);
  type Channel = { role: number; bytes: Uint8Array; name: string; precision: number };
  const channels = (a.lora as unknown as { channels: Map<number, Channel> }).channels;
  channels.set(0, { role: 1, bytes: new Uint8Array(0), name: '', precision: 0 });
  channels.set(1, { role: 2, bytes: new Uint8Array(0), name: 'Evold', precision: 32 });
  channels.set(2, { role: 2, bytes: new Uint8Array(0), name: 'Friends', precision: 32 });
  const psk = randomBytes(32);
  const change = a.lora.outingChannelsChange('Ev', [{ psk, name: 'Evone' }, { psk, name: 'Evtwo' }]);
  assert.ok(change);
  assert.equal(change.settings.length, 2, 'the old one\'s place taken by one new, the other on a free place: two channels set');
  assert.ok(a.lora.applyChanges([], change));
  assert.equal(a.radio.admin.filter((x) => x.commit).length, 1, 'one change: one restart');
  assert.deepEqual([...channels].filter(([, c]) => c.name.startsWith('Ev')).map(([i, c]) => [i, c.name]).sort(), [[1, 'Evone'], [3, 'Evtwo']]);
  assert.equal(channels.get(2)?.name, 'Friends', 'not an outing\'s: left');
  assert.equal(a.lora.outingChannelsChange('Ev', [{ psk, name: 'Evone' }, { psk, name: 'Evtwo' }]), null, 'nothing more to change');
  // Restarting: nothing else goes till it is back.
  assert.equal(a.lora.changing(), true);
  assert.equal(a.lora.applySettings([{ lora: new Uint8Array(0) }]), false);
  a.lora.turnOff();
});

test('a small packet goes with the radio\'s own hop limit, never 0, so radios and a repeater pass it on', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  a.lora.turnOn('usb:1');
  await until('the link', () => a.links.length === 1);
  const link = a.links[0];
  assert.ok(a.lora.sendFrame(link, framesOf(randomBytes(100))![0]));
  await until('the message sent', () => a.radio.hops.length === 1);
  assert.deepEqual(a.radio.hops[0], { hopLimit: 0, wantAck: true }, 'a whole message: the radio\'s own, by its ack');
  const small = sealSmall(newSmallKey(), { kind: 'place', at: Date.now(), lat: 1, lon: 2 });
  await until('the queue free', () => a.lora.state().waiting === 0);
  assert.ok(a.lora.sendSmall(small, 'sos'));
  await until('the small packet sent', () => a.radio.hops.length === 2);
  assert.deepEqual(a.radio.hops[1], { hopLimit: 3, wantAck: false });
  a.lora.turnOff();
});

test('an SOS to all goes as a plain text on the open channel, passed on, and texts there are heard only while one listens', async () => {
  const air: Radio[] = [];
  const a = phone(air, 1);
  a.lora.turnOn('usb:1');
  await until('the link', () => a.links.length === 1);
  assert.ok(a.lora.sendPublicText('SOS 40.08530,22.35840 07:15Z'));
  await until('sent', () => a.radio.texts.length === 1);
  assert.equal(a.radio.texts[0].portnum, TEXT_APP);
  assert.equal(new TextDecoder().decode(a.radio.texts[0].payload), 'SOS 40.08530,22.35840 07:15Z');
  assert.deepEqual(a.radio.hops[0], { hopLimit: 3, wantAck: false });
  const heard: string[] = [];
  const text = (t: string, channel = 0) => toRadioPacket({ id: 9, channel, portnum: TEXT_APP, payload: new TextEncoder().encode(t), hopLimit: 3, wantAck: false });
  a.lora.meshData(fromRadio.heard(77, text('not heard')));
  const stop = a.lora.onPublicText((_from, t) => heard.push(t));
  a.lora.meshData(fromRadio.heard(77, text('coming\u202e')));
  a.lora.meshData(fromRadio.heard(77, text('on another channel', 2)));
  stop();
  assert.deepEqual(heard, ['coming']);
  a.lora.turnOff();
});
