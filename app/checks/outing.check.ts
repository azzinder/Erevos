// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// LoRa beyond messages: small packets (lib/small-packet.ts), live location (lib/live-place.ts),
// outings (lib/outing.ts), maps kept on the phone (lib/pmtiles.ts, lib/maps.ts), the radio's
// channels, places and settings (lib/meshtastic.ts), and its firmware list (lib/firmware.ts).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { compareVersions, readFirmware } from '../lib/firmware-list';
import { LiveShares, type LiveWays } from '../lib/live-place';
import { readOffers } from '../lib/map-list';
import { channelWithoutPlace, fromRadio, loraWith, noChannel, outingChannel, positionBytes, quieted, readFromRadio, readPosition } from '../lib/meshtastic';
import { checkedOuting, NEAR_NODE, Outings, OUTING_LORA_EVERY, READY_ASK, READY_SAID, type OutingSignal, type OutingWays } from '../lib/outing';
import { findEntry, MapFile, readDirectory, tileId, tileOf, placeOf } from '../lib/pmtiles';
import { isSmall, MAX_SMALL_TEXT, newSmallKey, openSmall, sealSmall, Seen, type Small } from '../lib/small-packet';

const bytesOf = (bytes: Uint8Array) => ({ size: bytes.length, read: async (at: number, length: number) => bytes.subarray(at, at + length) });

test('small packets open only with their key, as they were, once each', () => {
  const key = newSmallKey();
  const other = newSmallKey();
  const kinds: Small[] = [
    { kind: 'place', at: 1_765_000_000_000, lat: 40.0853, lon: 22.3584, alt: 2918, acc: 8, battery: 77 },
    { kind: 'sos', at: 1_765_000_000_000, lat: -33.8568, lon: 151.2153 },
    { kind: 'seen', of: 1234, count: 7 },
    { kind: 'text', at: 1_765_000_000_000, text: 'Είμαι καλά 👍' },
  ];
  const now = 1_765_000_000_000;
  const seen = new Seen();
  for (const small of kinds) {
    const bytes = sealSmall(key, small, now);
    assert.ok(isSmall(bytes));
    assert.ok(bytes.length <= 14 + 16 + 4 + MAX_SMALL_TEXT * 4);
    assert.equal(openSmall(bytes, [{ key: other.key, of: 'other' }], now), null);
    const opened = openSmall(bytes, [{ key: other.key, of: 'other' }, { key: key.key, of: 'ours' }], now);
    assert.ok(opened);
    assert.equal(opened.with, 'ours');
    assert.equal(opened.from, key.me);
    if (small.kind === 'place') {
      assert.ok(opened.small.kind === 'place');
      assert.ok(Math.abs(opened.small.lat - small.lat) < 1e-4 && Math.abs(opened.small.lon - small.lon) < 1e-4);
      assert.equal(opened.small.alt, 2918);
      assert.equal(opened.small.battery, 77);
    } else if (small.kind === 'text') assert.deepEqual(opened.small, small);
    else if (small.kind === 'seen') assert.deepEqual(opened.small, small);
    assert.equal(seen.take('k', opened.from, opened.count), true);
    assert.equal(seen.take('k', opened.from, opened.count), false, 'the same packet again is not taken');
    // One byte changed and it does not open.
    const broken = bytes.slice();
    broken[broken.length - 1] ^= 1;
    assert.equal(openSmall(broken, [{ key: key.key, of: 'ours' }], now), null);
  }
  // Each sealed under its own count: none sealed twice.
  assert.equal(key.count, kinds.length);
});

test('a live share sends each minute through the internet, and over LoRa when that failed, and stops', async () => {
  const told: { identity: string; extra: unknown }[] = [];
  const small: Small[] = [];
  let failing = false;
  const ways: LiveWays = {
    tell: async (identity, extra) => {
      if (failing) throw new Error('no way');
      told.push({ identity, extra });
    },
    small: async (_identity, packet) => {
      small.push(packet);
      return true;
    },
    loraUp: () => true,
    slowFor: () => false,
    wantSmall: async () => undefined,
  };
  const shares = new LiveShares();
  shares.setWays(ways);
  const t0 = 1_765_000_000_000;
  await shares.start('a'.repeat(64), 15, t0);
  await shares.moved({ lat: 37.97, lon: 23.72, at: t0 }, t0);
  assert.equal(told.length, 1);
  assert.equal(small.length, 0, 'the internet took it: nothing over LoRa');
  await shares.moved({ lat: 37.971, lon: 23.72, at: t0 + 30_000 }, t0 + 30_000);
  assert.equal(told.length, 1, 'not again within the minute');
  failing = true;
  await shares.moved({ lat: 37.972, lon: 23.72, at: t0 + 61_000 }, t0 + 61_000);
  await shares.moved({ lat: 37.973, lon: 23.72, at: t0 + 122_000 }, t0 + 122_000);
  assert.equal(small.length, 1, 'the internet failed: once over LoRa, as LoRa goes every five minutes');
  failing = false;
  // Past its end it stops, and says so.
  await shares.moved({ lat: 37.98, lon: 23.72, at: t0 + 16 * 60_000 }, t0 + 16 * 60_000);
  assert.equal(shares.any(), false);
  assert.deepEqual(told[told.length - 1].extra, { more: { live: { stop: true } } });
  // Theirs: an older place, late, is not the latest; one whose share ended is not shown.
  shares.heard('b'.repeat(64), { lat: 1, lon: 2, at: t0 + 1000, until: t0 + 60_000 }, 'server', t0 + 1000);
  shares.heard('b'.repeat(64), { lat: 3, lon: 4, at: t0 + 500, until: t0 + 60_000 }, 'lora', t0 + 2000);
  assert.equal(shares.theirPlace('b'.repeat(64), t0 + 2000)?.lat, 1);
  assert.equal(shares.theirPlace('b'.repeat(64), t0 + 61_000), null);
  // A share with no end asks again after a day.
  await shares.start('c'.repeat(64), 0, t0);
  assert.deepEqual(shares.dueToAsk(t0 + 23 * 3600_000), []);
  assert.deepEqual(shares.dueToAsk(t0 + 24 * 3600_000), ['c'.repeat(64)]);
  shares.confirm('c'.repeat(64), t0 + 24 * 3600_000);
  assert.deepEqual(shares.dueToAsk(t0 + 25 * 3600_000), []);
});

// Two phones on an outing: what one tells the other goes through `tell`, what it sends over LoRa is heard by the other.
function pair() {
  const leaderId = '1'.repeat(64);
  const memberId = '2'.repeat(64);
  const air: { from: 'leader' | 'member'; bytes: Uint8Array }[] = [];
  const leader = new Outings();
  const member = new Outings();
  const waysOf = (me: 'leader' | 'member', other: () => Outings, myId: string): OutingWays => ({
    tell: async (_identity, extra) => {
      const signal = (extra.more as { outing?: OutingSignal }).outing;
      if (signal) other().came(myId, checkedOuting(JSON.parse(JSON.stringify(signal)))!);
    },
    sendSealed: (bytes) => {
      air.push({ from: me, bytes });
      return true;
    },
    takeIn: () => undefined,
    isContact: () => true,
    air: () => 0,
  });
  leader.setWays(waysOf('leader', () => member, leaderId));
  member.setWays(waysOf('member', () => leader, memberId));
  // What went on the air reaches the other phone's radio.
  const deliver = () => {
    for (const { from, bytes } of air.splice(0)) {
      const to = from === 'leader' ? member : leader;
      const opened = openSmall(bytes, to.keys());
      if (opened) to.heardSmall(opened, bytes, from === 'leader' ? 0x1111 : 0x2222, -7);
    }
  };
  return { leader, member, leaderId, memberId, deliver };
}

test('an outing: invited, in, where each is over LoRa, SOS until seen, lost after three rounds', async () => {
  const { leader, member, memberId, deliver } = pair();
  const outing = await leader.create('Όλυμπος', 8 * 60, [{ i: memberId, n: 'Μαρία' }], [], 1000);
  assert.equal(member.invites().length, 1);
  await member.answer(outing.id, true);
  assert.equal(leader.get(outing.id)!.roster.length, 2, 'the leader and the member who said yes');
  assert.equal(member.get(outing.id)!.roster.length, 2, 'the roster came to the member');
  const t0 = Date.now();
  member.moved({ lat: 40.08, lon: 22.35, alt: 2000, at: t0 }, t0);
  leader.moved({ lat: 40.09, lon: 22.36, alt: 1800, at: t0 }, t0);
  deliver();
  const seenByLeader = leader.members(outing.id, t0);
  assert.equal(seenByLeader.length, 1);
  assert.equal(seenByLeader[0].heard?.way, 'lora');
  assert.equal(seenByLeader[0].heard?.node, 0x2222);
  assert.ok(seenByLeader[0].far, 'further than 1 km');
  assert.equal(leader.nameOf(leader.get(outing.id)!, seenByLeader[0].member.m), 'Μαρία');
  // SOS: goes, is heard, and stops once seen.
  assert.ok(member.sendSos(outing.id, t0));
  deliver();
  assert.equal(leader.sosHeard(outing.id).length, 1);
  leader.sawSos(outing.id, leader.sosHeard(outing.id)[0].from);
  deliver();
  assert.equal(member.mySosOf(outing.id)?.seen, true);
  // Ready? and Ready.
  leader.say(outing.id, READY_ASK);
  deliver();
  member.say(outing.id, READY_SAID);
  deliver();
  assert.ok(leader.ready(outing.id).has(member.get(outing.id)!.me));
  // A long text is cut to what a small packet holds: 160 bytes, 80 Greek letters.
  member.say(outing.id, 'α'.repeat(300));
  deliver();
  assert.equal([...leader.textsOf(outing.id).at(-1)!.text].length, MAX_SMALL_TEXT / 2);
  // Nothing for three rounds: lost.
  const later = t0 + 3 * OUTING_LORA_EVERY * 2 + 1000;
  assert.ok(leader.members(outing.id, later)[0].lost);
  // The leader ends it for everyone.
  await leader.end(outing.id);
  assert.equal(member.get(outing.id), null);
});

test('an outing kept and loaded again never seals a count twice', async () => {
  const { leader, memberId } = pair();
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }], [], 0);
  let kept: ReturnType<Outings['list']> = [];
  leader.keep = (all) => {
    kept = all;
  };
  leader.say(outing.id, 'one');
  const count = kept.find((o) => o.id === outing.id)!.count;
  const again = new Outings();
  again.load(kept);
  assert.ok(again.get(outing.id)!.count > count);
});

test('an outing packet carried by a phone nearby goes onto LoRa from a phone with a radio', async () => {
  const { leader, member, memberId } = pair();
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  const sent: Uint8Array[] = [];
  // A third member's phone, with a radio, not the leader.
  const third = new Outings();
  third.load([{ ...member.get(outing.id)!, me: 77, count: 0 }]);
  third.setWays({ tell: async () => undefined, sendSealed: (b) => (sent.push(b), true), takeIn: () => undefined, isContact: () => false, air: () => 0, radioUp: () => true });
  const key = { key: Buffer.from(outing.key, 'base64url'), me: 99, count: 0, until: 0 };
  const bytes = sealSmall(key, { kind: 'place', at: Date.now(), lat: 1, lon: 2 });
  const opened = openSmall(bytes, third.keys())!;
  third.heardSmall(opened, bytes, NEAR_NODE, undefined);
  assert.equal(sent.length, 1, 'carried onto LoRa for the member with no radio');
});

test('maps: tiles found by their Hilbert number, through the directories', async () => {
  assert.deepEqual([tileId(0, 0, 0), tileId(1, 0, 0), tileId(1, 0, 1), tileId(1, 1, 1), tileId(1, 1, 0), tileId(2, 0, 0)], [0, 1, 2, 3, 4, 5]);
  const at = tileOf(40, 22, 10);
  const back = placeOf(at.x, at.y, 10);
  assert.ok(Math.abs(back.lat - 40) < 1e-9 && Math.abs(back.lon - 22) < 1e-9);
  // A file of two tiles, the second a run of three.
  const varint = (out: number[], v: number) => {
    while (v >= 0x80) {
      out.push((v & 0x7f) | 0x80);
      v = Math.floor(v / 128);
    }
    out.push(v);
  };
  const tiles = [Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1]), Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 2])];
  const dir: number[] = [];
  varint(dir, 2);
  varint(dir, 1);
  varint(dir, 2); // ids 1 and 3
  varint(dir, 1);
  varint(dir, 3); // runs
  varint(dir, 5);
  varint(dir, 5); // lengths
  varint(dir, 1);
  varint(dir, 0); // offsets: 0, then right after
  const header = new Uint8Array(127);
  header.set([...'PMTiles'].map((c) => c.charCodeAt(0)));
  header[7] = 3;
  const view = new DataView(header.buffer);
  view.setUint32(8, 127, true);
  view.setUint32(16, dir.length, true);
  view.setUint32(56, 127 + dir.length, true);
  header[97] = 1;
  header[98] = 1;
  header[99] = 2;
  header[100] = 0;
  header[101] = 2;
  view.setInt32(102, -1800000000, true);
  view.setInt32(106, -850000000, true);
  view.setInt32(110, 1800000000, true);
  view.setInt32(114, 850000000, true);
  const file = new Uint8Array(127 + dir.length + 10);
  file.set(header);
  file.set(dir, 127);
  file.set(tiles[0], 127 + dir.length);
  file.set(tiles[1], 127 + dir.length + 5);
  assert.equal(readDirectory(Uint8Array.from(dir)).length, 2);
  assert.equal(findEntry(readDirectory(Uint8Array.from(dir)), 2), null);
  const map = await MapFile.open(bytesOf(file));
  assert.deepEqual((await map.tile(1, 0, 0))?.bytes, tiles[0]);
  assert.deepEqual((await map.tile(1, 1, 1))?.bytes, tiles[1], 'tile 3 is the run of the second');
  assert.deepEqual((await map.tile(1, 1, 0))?.bytes, tiles[1], 'tile 4 too');
  assert.equal(await map.tile(1, 0, 1), null);
  assert.equal(await map.tile(3, 0, 0), null, 'past its zoom');
  // The list of maps: only Erevos's server's, over HTTPS, well formed.
  const good = { id: 'greece', names: { en: 'Greece', el: 'Ελλάδα' }, url: '/maps/greece.pmtiles', size: 10, sha256: 'a'.repeat(64), bounds: [19, 34, 30, 42], maxZoom: 14, contours: true };
  const offers = readOffers(JSON.stringify({ maps: [good, { ...good, id: 'x', url: 'https://elsewhere.example/x.pmtiles' }, { ...good, id: 'y', sha256: 'nope' }] }));
  assert.deepEqual(offers.map((o) => o.id), ['greece']);
  assert.equal(offers[0].url, 'https://erevos.lphl.nekten.eu/maps/greece.pmtiles');
});

test('the radio: an outing channel, the public one saying no place, places, the duty cycle never overridden', () => {
  const psk = randomBytes(32);
  const said = readFromRadio(wrapChannel(outingChannel(2, psk, 'Ev123456789')));
  assert.ok(said.kind === 'channel');
  assert.equal(said.index, 2);
  assert.equal(said.name, 'Ev123456789');
  assert.equal(said.precision, 32);
  assert.equal(said.role, 2);
  const quiet = readFromRadio(wrapChannel(channelWithoutPlace(outingChannel(0, psk, 'Public'))));
  assert.ok(quiet.kind === 'channel' && quiet.precision === 0 && quiet.name === 'Public');
  const gone = readFromRadio(wrapChannel(noChannel(3)));
  assert.ok(gone.kind === 'channel' && gone.role === 0 && gone.index === 3);
  const place = readPosition(positionBytes({ lat: -33.8568, lon: 151.2153, alt: 58, at: 1_765_000_000_000 }));
  assert.ok(place && Math.abs(place.lat + 33.8568) < 1e-6 && Math.abs(place.lon - 151.2153) < 1e-6 && place.alt === 58 && place.at === 1_765_000_000_000);
  // override_duty_cycle (12) set by someone: Erevos writes it back off.
  const lora = loraWith(Uint8Array.from([0x60, 1]), { hopLimit: 3 });
  assert.equal(fromRadio.field(lora, 12), 0);
  // Quiet: a repeater when asked, its GPS on only when asked, never one it does not have.
  const device = Uint8Array.from([0x08, 0]);
  const position = Uint8Array.from([0x68, 2]);
  const set = quieted(device, position, { repeater: true, gps: true })!;
  const role = set.find((s) => 'device' in s) as { device: Uint8Array };
  assert.equal(fromRadio.field(role.device, 1), 4);
  const pos = set.find((s) => 'position' in s) as { position: Uint8Array };
  assert.equal(fromRadio.field(pos.position, 13), 2, 'no GPS stays no GPS');
});

// FromRadio with a channel (field 10).
function wrapChannel(channel: Uint8Array): Uint8Array {
  return Uint8Array.from([0x52, channel.length, ...channel]);
}

test('firmware: only the T114, only from Erevos\'s server, the newest first', () => {
  const entry = { hw: 'heltec-mesh-node-t114', version: '2.7.15.567b8ea', url: '/firmware/t114-2.7.15.zip', size: 600000, sha256: 'b'.repeat(64) };
  const list = readFirmware(JSON.stringify({ firmware: [entry, { ...entry, version: '2.7.16' }, { ...entry, hw: 'tbeam' }, { ...entry, version: '2.8.0', url: 'http://erevos.lphl.nekten.eu/x.zip' }] }));
  assert.deepEqual(list.map((f) => f.version), ['2.7.16', '2.7.15.567b8ea']);
  assert.ok(compareVersions('2.7.15.567b8ea', '2.7.16') < 0);
  assert.equal(compareVersions('2.7.15', '2.7.15.abcd'), 0);
});
