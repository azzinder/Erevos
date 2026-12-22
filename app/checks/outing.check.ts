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

import { randomBytes, toBase64Url } from '../lib/crypto';
import { compareVersions, readFirmware } from '../lib/firmware-list';
import { FUTURE_SKEW, groupLiveKey, groupMemberKey, liveGroupOf, LiveShares, takenAt, type LiveWays } from '../lib/live-place';
import { followGroupMap, tellGroup } from '../lib/group-live';
import type { Groups } from '../lib/groups';
import { readOffers } from '../lib/map-list';
import { channelWithoutPlace, fromRadio, loraWith, noChannel, outingChannel, positionBytes, quieted, readFromRadio, readPosition } from '../lib/meshtastic';
import { ALIVE_EVERY, checkedOuting, ENDING_WARN, MOVE_EVERY, MAIL_QUIET, NEAR_NODE, OUTING_AFTER, Outings, PUBLIC_SOS_EVERY, OUTING_LORA_EVERY, READY_ASK, READY_SAID, SOS_NOWHERE, HERE_NOWHERE, CHECK_WARN, LATE, FINE, type OutingSignal, type OutingWays } from '../lib/outing';
import type { KeptMap } from '../lib/map-list';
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
function pair(extra: { leader?: Partial<OutingWays>; member?: Partial<OutingWays> } = {}) {
  const leaderId = '1'.repeat(64);
  const memberId = '2'.repeat(64);
  const air: { from: 'leader' | 'member'; bytes: Uint8Array; level: string }[] = [];
  const leader = new Outings();
  const member = new Outings();
  const waysOf = (me: 'leader' | 'member', other: () => Outings, myId: string): OutingWays => ({
    tell: async (_identity, extra) => {
      const signal = (extra.more as { outing?: OutingSignal }).outing;
      if (signal) other().came(myId, checkedOuting(JSON.parse(JSON.stringify(signal)))!);
    },
    sendSealed: (bytes, level) => {
      air.push({ from: me, bytes, level });
      return true;
    },
    takeIn: () => undefined,
    isContact: () => true,
    air: () => 0,
    ...extra[me],
  });
  leader.setWays(waysOf('leader', () => member, leaderId));
  member.setWays(waysOf('member', () => leader, memberId));
  // What went on the air reaches the other phone's radio.
  const deliver = (at?: number) => {
    for (const { from, bytes } of air.splice(0)) {
      const to = from === 'leader' ? member : leader;
      const opened = openSmall(bytes, to.keys());
      if (opened) to.heardSmall(opened, bytes, from === 'leader' ? 0x1111 : 0x2222, -7, at);
    }
  };
  return { leader, member, leaderId, memberId, deliver, air };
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
  // A member never heard is lost too, in time, from when this phone began to watch.
  const third = new Outings();
  third.load([{ ...leader.get(outing.id)!, roster: [...leader.get(outing.id)!.roster, { i: '', n: '', m: 0x7777 }] }]);
  third.tick(t0);
  assert.equal(third.members(outing.id, t0 + 60_000).find((m) => m.member.m === 0x7777)?.lost, false);
  assert.equal(third.members(outing.id, t0 + 20 * 60_000).find((m) => m.member.m === 0x7777)?.lost, true);
  // Nothing for three rounds: lost.
  const later = t0 + 3 * ALIVE_EVERY + 1000;
  assert.ok(leader.members(outing.id, later)[0].lost);
  // The leader ends it for everyone.
  await leader.end(outing.id);
  assert.equal(member.get(outing.id), null);
});

test('a member with no place yet is heard, not lost; the notices name a contact by name (#126)', async () => {
  const { leader, member, memberId, deliver, air } = pair({ leader: { nameOfContact: (i) => (i === '2'.repeat(64) ? 'Ζωή' : '') } });
  const outing = await leader.create('Όλυμπος', 8 * 60, [{ i: memberId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  const said: string[] = [];
  leader.alarm = (what) => {
    if (what.kind === 'lost') said.push(what.name);
  };
  const t0 = Date.now();
  leader.moved({ lat: 40.09, lon: 22.36, at: t0 }, t0);
  // The member's phone never found where it is: "I am here", with no place, each round.
  for (let at = t0; at <= t0 + 30 * 60_000; at += 15_000) {
    member.tick(at);
    leader.tick(at);
    deliver(at);
  }
  assert.ok(air.length === 0);
  const seen = leader.members(outing.id, t0 + 30 * 60_000)[0];
  assert.equal(seen.heard, null);
  assert.ok(seen.nowhere !== null && t0 + 30 * 60_000 - seen.nowhere <= ALIVE_EVERY);
  assert.equal(seen.lost, false);
  assert.deepEqual(said, []);
  // Not a text of the outing, and not kept for the mailbox.
  assert.ok(!leader.textsOf(outing.id).some((x) => x.text === HERE_NOWHERE));
  // Quiet since: lost, and said by the contact's name, not a number.
  leader.tick(t0 + 60 * 60_000);
  assert.deepEqual(said, ['Ζωή']);
  // Once it finds a place, the place counts again.
  member.moved({ lat: 40.08, lon: 22.35, at: t0 + 61 * 60_000 }, t0 + 61 * 60_000);
  deliver(t0 + 61 * 60_000);
  const placed = leader.members(outing.id, t0 + 61 * 60_000)[0];
  assert.ok(placed.heard);
  assert.equal(placed.nowhere, null);
  assert.equal(placed.lost, false);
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
  // ROUTER_LATE, which firmware 2.7 keeps and which passes on Erevos's port too (not REPEATER, made
  // CLIENT, nor ROUTER, which passes on only Meshtastic's own ports); every packet, its name seldom.
  assert.equal(fromRadio.field(role.device, 1), 11);
  assert.equal(fromRadio.field(role.device, 6) ?? 0, 0);
  assert.ok((fromRadio.field(role.device, 7) ?? 0) >= 7 * 24 * 3600);
  // As the radio keeps it, nothing more is asked of it, so it is not restarted again.
  assert.equal(quieted(role.device, pos0(set), { repeater: true, gps: true }), null);
  const pos = set.find((s) => 'position' in s) as { position: Uint8Array };
  assert.equal(fromRadio.field(pos.position, 13), 2, 'no GPS stays no GPS');
});

const pos0 = (set: ReturnType<typeof quieted>) => (set!.find((s) => 'position' in s) as { position: Uint8Array }).position;

// FromRadio with a channel (field 10).
function wrapChannel(channel: Uint8Array): Uint8Array {
  return Uint8Array.from([0x52, channel.length, ...channel]);
}

test('firmware: only the T114, only from Erevos\'s server, only as Erevos itself knows it, the newest first', () => {
  const entry = { hw: 'heltec-mesh-node-t114', version: '2.7.15.567b8ea', url: '/firmware/t114-2.7.15.zip', size: 600000, sha256: 'b'.repeat(64) };
  const tested = { '2.7.15.567b8ea': 'b'.repeat(64), '2.7.16': 'b'.repeat(64), '2.8.0': 'b'.repeat(64), '2.9.0': 'c'.repeat(64) };
  const text = JSON.stringify({ firmware: [entry, { ...entry, version: '2.7.16' }, { ...entry, hw: 'tbeam' }, { ...entry, version: '2.8.0', url: 'http://erevos.lphl.nekten.eu/x.zip' }, { ...entry, version: '2.9.0' }, { ...entry, version: '2.9.1' }] });
  const list = readFirmware(text, undefined, tested);
  assert.deepEqual(list.map((f) => f.version), ['2.7.16', '2.7.15.567b8ea'], 'not one whose SHA-256 is not the one Erevos has, nor one Erevos does not know');
  assert.deepEqual(readFirmware(text), [], 'none tested yet: none offered, whatever the server says');
  assert.ok(compareVersions('2.7.15.567b8ea', '2.7.16') < 0);
  assert.equal(compareVersions('2.7.15', '2.7.15.abcd'), 0);
});

test('the key of small packets: both phones end with the same, whichever lost or remade it, and a restore never seals a number twice', async () => {
  const { restoredContact, smallIn, smallSaid } = await import('../lib/e2e');
  type C = Parameters<typeof smallIn>[0];
  const key = () => toBase64Url(randomBytes(32));
  const contact = (more: Partial<C>) => ({ identity: 'x', conversations: [], ...more }) as unknown as C;
  // Messages back and forth, each side reading what the other's message says of its key.
  const talk = (a: C, b: C) => {
    for (let round = 0; round < 6; round++) {
      b = smallIn(b, smallSaid(a));
      a = smallIn(a, smallSaid(b));
    }
    return [a, b];
  };
  const [low, high] = [key(), key()].sort();
  for (const [name, a0, b0, wins] of [
    ['one lost it and made one later in order', contact({ sk: low, skMe: 5, skCount: 9, skHas: true }), contact({ sk: high, skMe: 6, skCount: 0 }), low],
    ['one lost it and made one first in order', contact({ sk: high, skMe: 5, skCount: 9, skHas: true }), contact({ sk: low, skMe: 6, skCount: 0 }), low],
    ['one lost it and has none', contact({ sk: high, skMe: 5, skCount: 9, skHas: true }), contact({}), high],
    ['both made one at once', contact({ sk: high, skMe: 5, skCount: 0 }), contact({ sk: low, skMe: 6, skCount: 0 }), low],
  ] as const) {
    const [a, b] = talk(a0, b0);
    assert.equal(a.sk, wins, name);
    assert.equal(b.sk, wins, name);
    assert.ok(a.skHas && b.skHas, name);
  }
  // Put back from a backup: the same key, a new number of its own, its count from 0.
  const kept = contact({ sk: low, skMe: 5, skCount: 900, skHas: true });
  const back = await restoredContact(kept, Date.now());
  assert.equal(back.sk, low);
  assert.ok(back.skHas);
  assert.notEqual(back.skMe, 5);
  assert.equal(back.skCount, 0);
});

test('an SOS with no place yet goes, the others taking the last place they had; it goes on past the end until seen', async () => {
  const alarms: string[] = [];
  const { leader, member, memberId, deliver, air } = pair();
  leader.alarm = (a) => alarms.push(a.kind);
  const t0 = Date.now() - 50 * 60_000;
  const outing = await leader.create('x', 60, [{ i: memberId, n: 'Μ' }], [], 0, t0);
  await member.answer(outing.id, true);
  // No place found yet on the member's phone: it still goes, saying it has none.
  assert.equal(member.sendSos(outing.id, t0), 'nowhere');
  assert.equal(air.at(-1)!.level, 'sos');
  deliver();
  assert.equal(leader.sosHeard(outing.id).length, 1);
  assert.equal(leader.sosHeard(outing.id)[0].place, null);
  assert.deepEqual(alarms, ['sos']);
  // Its place, once found, takes the place of none.
  const end = outing.until;
  member.moved({ lat: 40.1, lon: 22.4, at: end - 60_000 }, end - 60_000);
  deliver();
  assert.equal(leader.sosHeard(outing.id)[0].place?.lat, 40.1);
  // Past the end: the member's outing is no longer going, but its SOS, not seen, goes on.
  assert.equal(member.active(end + 60_000).length, 0);
  const before = air.length;
  member.tick(end + 60_000);
  assert.equal(air.length, before + 1, 'said again after the end');
  assert.equal(member.open(end + 60_000).length, 1);
  // Seen: it stops, and after the while past the end the outing is closed.
  leader.sawSos(outing.id, leader.sosHeard(outing.id)[0].from);
  deliver();
  assert.equal(member.mySosOf(outing.id)?.seen, true);
  assert.equal(member.open(end + OUTING_AFTER + 1).length, 0);
  const after = air.length;
  member.tick(end + 5 * 60_000);
  assert.equal(air.length, after, 'nothing more once seen');
  assert.ok(SOS_NOWHERE.startsWith('['));
});

test('more time, over LoRa too, only from the leader; the end near said once, again after more time', async () => {
  const alarms: string[] = [];
  const { leader, member, memberId, deliver, air } = pair();
  member.alarm = (a) => void (a.kind !== 'lost' && alarms.push(a.kind));
  const now = Date.now();
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }], [], 0, now);
  assert.deepEqual(alarms, ['invite']);
  await member.answer(outing.id, true);
  const until = member.get(outing.id)!.until;
  member.moved({ lat: 1, lon: 2, at: until - ENDING_WARN + 1000 }, until - ENDING_WARN + 1000);
  member.moved({ lat: 1, lon: 2, at: until - ENDING_WARN + 2000 }, until - ENDING_WARN + 2000);
  assert.deepEqual(alarms, ['invite', 'ending'], 'said once');
  air.splice(0);
  // A member's own more time is not taken.
  member.say(outing.id, `[until:${Math.floor((until + 3600_000) / 60_000)}]`);
  deliver();
  assert.equal(leader.get(outing.id)!.until, outing.until);
  // The leader's comes over LoRa alone: the internet way is cut to see it.
  const tell = (leader as unknown as { ways: OutingWays }).ways.tell;
  (leader as unknown as { ways: OutingWays }).ways.tell = async () => undefined;
  await leader.extend(outing.id, 30);
  (leader as unknown as { ways: OutingWays }).ways.tell = tell;
  assert.equal(air.filter((a) => a.from === 'leader').length, 1);
  deliver();
  assert.ok(member.get(outing.id)!.until >= until + 30 * 60_000 - 60_000);
  assert.equal(member.textsOf(outing.id).length, 1, 'the marker is not shown as a text');
  const later = member.get(outing.id)!.until - ENDING_WARN + 1000;
  member.moved({ lat: 1, lon: 2, at: later }, later);
  assert.deepEqual(alarms, ['invite', 'ending', 'ending']);
});

test('a member says their radio, so the others can ask it; only a newer fix is taken', async () => {
  let answer: { lat: number; lon: number; at: number } | null = null;
  const { leader, member, memberId, deliver } = pair({ member: { radioNode: () => 0xabcd1234 }, leader: { askRadio: async () => answer } });
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  const m = member.get(outing.id)!.me;
  assert.equal(leader.hasRadio(outing.id, m), false);
  const t0 = Date.now();
  member.moved({ lat: 1, lon: 2, at: t0 }, t0);
  deliver();
  assert.equal(leader.hasRadio(outing.id, m), true);
  assert.equal(await leader.askRadio(outing.id, m, t0), null, 'nothing answered');
  answer = { lat: 3, lon: 4, at: 0 };
  assert.equal(await leader.askRadio(outing.id, m, t0), 'older', 'no time: not taken');
  answer = { lat: 3, lon: 4, at: t0 + 3600_000 };
  assert.equal(await leader.askRadio(outing.id, m, t0), 'older', 'in the future: not taken');
  answer = { lat: 3, lon: 4, at: t0 - 1000 };
  assert.equal(await leader.askRadio(outing.id, m, t0), 'older', 'older than their phone said');
  assert.equal(leader.members(outing.id, t0)[0].heard?.place.lat, 1);
  answer = { lat: 3, lon: 4, at: t0 + 1000 };
  assert.equal(await leader.askRadio(outing.id, m, t0 + 2000), 'newer');
  const heard = leader.members(outing.id, t0 + 2000)[0].heard!;
  assert.equal(heard.way, 'radio');
  assert.equal(heard.at, t0 + 1000, 'with the time of its fix, not of the asking');
});

test('the leader carries onto LoRa only for a member not heard through the internet lately, a place once a round', async () => {
  const { leader, member, memberId, air } = pair();
  const otherId = '3'.repeat(64);
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }, { i: otherId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  leader.came(otherId, { o: outing.id, join: 0x3333 });
  const key = { key: Buffer.from(outing.key, 'base64url'), me: member.get(outing.id)!.me, count: 100, until: 0 };
  const t0 = Date.now();
  const place = (at: number) => sealSmall(key, { kind: 'place', at, lat: 1, lon: 2 });
  const hear = (bytes: Uint8Array, node: number, at: number) => leader.heardSmall(openSmall(bytes, leader.keys())!, bytes, node, undefined, at);
  // The third member was heard through the internet a minute ago: nothing onto the air.
  const third = { ...key, me: 0x3333, count: 0 };
  hear(sealSmall(third, { kind: 'place', at: t0, lat: 5, lon: 6 }), 0, t0);
  air.splice(0);
  hear(place(t0 + 60_000), 0, t0 + 60_000);
  assert.equal(air.length, 0, 'everyone else hears it through the internet');
  // Not heard through the internet for over three minutes: onto LoRa, once a round.
  hear(place(t0 + 5 * 60_000), 0, t0 + 5 * 60_000);
  assert.equal(air.length, 1);
  assert.equal(air[0].level, 'place');
  hear(place(t0 + 6 * 60_000), 0, t0 + 6 * 60_000);
  assert.equal(air.length, 1, 'not again within the round');
  // A text goes at a text's level, an SOS at its own.
  hear(sealSmall(key, { kind: 'text', at: t0, text: 'hi' }), 0, t0 + 6 * 60_000);
  hear(sealSmall(key, { kind: 'sos', at: t0, lat: 1, lon: 2 }), 0, t0 + 6 * 60_000);
  assert.deepEqual(air.slice(1).map((a) => a.level), ['chat', 'sos']);
});

test('a contact heard over LoRa gets the key of small packets: no full message goes for a few bytes', async () => {
  const { Nearby, SLOW_PREFIX } = await import('../lib/nearby');
  const nearby = new Nearby();
  const heard: string[] = [];
  nearby.heardSlowly = (identity) => heard.push(identity);
  nearby.heardOn('a', 'ble:1');
  nearby.heardOn('b', `${SLOW_PREFIX}1234`);
  assert.deepEqual(heard, ['b']);
});

test('places to a contact not heard from for half an hour go each quarter of an hour, so their queue on the server does not fill', async () => {
  const told: number[] = [];
  const shares = new LiveShares();
  shares.setWays({ tell: async () => void told.push(1), small: async () => false, loraUp: () => false, slowFor: () => false, wantSmall: async () => undefined });
  const t0 = 1_765_000_000_000;
  const who = 'd'.repeat(64);
  await shares.start(who, 0, t0);
  for (let minute = 0; minute <= 90; minute++) await shares.moved({ lat: 1, lon: 2, at: t0 + minute * 60_000 }, t0 + minute * 60_000);
  // Each minute for the first half hour (31), then each quarter of an hour (4 more).
  assert.equal(told.length, 31 + 4);
  // They wrote: each minute again.
  shares.answered(who, t0 + 91 * 60_000);
  told.length = 0;
  for (let minute = 91; minute <= 100; minute++) await shares.moved({ lat: 1, lon: 2, at: t0 + minute * 60_000 }, t0 + minute * 60_000);
  assert.equal(told.length, 10);
});

test('what small packets came is kept: one sent again after Erevos restarted is not taken twice', () => {
  const before = new Seen();
  assert.ok(before.take('k', 7, 10));
  assert.ok(before.take('k', 7, 8));
  const kept = JSON.parse(JSON.stringify(before.save()));
  const after = new Seen();
  // One came before what was kept was read: it stays.
  assert.ok(after.take('j', 3, 1));
  after.add(kept);
  assert.equal(after.take('k', 7, 10), false);
  assert.equal(after.take('k', 7, 8), false);
  assert.ok(after.take('k', 7, 9));
  assert.equal(after.take('j', 3, 1), false);
});

test('an invite: its name one plain line, not one that ended or ends too far ahead, eight unanswered at most; one who leaves says so', async () => {
  const outings = new Outings();
  const now = Date.now();
  const invite = (o: string, until: number, name = 'x') => checkedOuting({ o, invite: { name, key: 'A'.repeat(43), until, members: [{ i: '2'.repeat(64), n: 'a‮b\nc' }], maps: [], far: 0 } })!;
  outings.came('1'.repeat(64), invite('0'.repeat(15) + '1', now + 3600_000, 'Ό‮λυμπος\n'));
  assert.equal(outings.invites()[0].name, 'Ό λυμπος');
  assert.equal(outings.invites()[0].invited[0].n, 'a b c');
  outings.came('1'.repeat(64), invite('0'.repeat(15) + '2', now - 1000));
  outings.came('1'.repeat(64), invite('0'.repeat(15) + '3', now + 30 * 24 * 3600_000));
  assert.equal(outings.invites().length, 1);
  for (let n = 4; n < 20; n++) outings.came('1'.repeat(64), invite(n.toString(16).padStart(16, '0'), now + 3600_000));
  assert.equal(outings.invites().length, 8);
  // A member leaving: the leader takes them off.
  const { leader, member, memberId } = pair();
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  assert.equal(leader.get(outing.id)!.roster.length, 2);
  await member.end(outing.id);
  assert.equal(leader.get(outing.id)!.roster.length, 1);
});

test('a voice message or a file, saying nothing of the key of small packets, leaves it as it was', async () => {
  const { smallIn, smallSaid } = await import('../lib/e2e');
  type C = Parameters<typeof smallIn>[0];
  const sk = toBase64Url(randomBytes(32));
  const had = { identity: 'x', conversations: [], sk, skMe: 5, skCount: 3, skHas: true } as unknown as C;
  assert.equal(smallIn(had, {}).skHas, true, 'nothing said: kept');
  assert.deepEqual(smallSaid({ identity: 'y', conversations: [] } as unknown as C), { skh: '' }, 'none is said as none');
  assert.equal(smallIn(had, { skh: '' }).skHas, undefined, 'they say they have none: given again');
});

test('an SOS with no place, more time and a radio are carried onto LoRa at their own level, not paced as places', async () => {
  const { leader, member, memberId, air } = pair();
  const otherId = '3'.repeat(64);
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }, { i: otherId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  leader.came(otherId, { o: outing.id, join: 0x3333 });
  const key = { key: Buffer.from(outing.key, 'base64url'), me: member.get(outing.id)!.me, count: 500, until: 0 };
  const t0 = Date.now();
  air.splice(0);
  for (let i = 0; i < 6; i++) {
    const bytes = sealSmall(key, { kind: 'text', at: t0, text: SOS_NOWHERE });
    leader.heardSmall(openSmall(bytes, leader.keys())!, bytes, 0, undefined, t0 + i * 30_000);
  }
  assert.deepEqual(air.map((a) => a.level), Array(6).fill('sos'));
  air.splice(0);
  const radio = sealSmall(key, { kind: 'text', at: t0, text: '[radio:0000abcd]' });
  leader.heardSmall(openSmall(radio, leader.keys())!, radio, 0, undefined, t0 + 200_000);
  const place = sealSmall(key, { kind: 'place', at: t0, lat: 1, lon: 2 });
  leader.heardSmall(openSmall(place, leader.keys())!, place, 0, undefined, t0 + 201_000);
  assert.deepEqual(air.map((a) => a.level), ['place', 'place'], 'the radio did not use up the member\'s place');
});

test('more time is said over LoRa again for a few rounds, and none too far ahead is taken', async () => {
  const { leader, member, memberId, deliver, air } = pair();
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  air.splice(0);
  await leader.extend(outing.id, 30);
  const t = Date.now();
  leader.tick(t + 60_000);
  leader.tick(t + OUTING_LORA_EVERY + 1000);
  leader.tick(t + 2 * OUTING_LORA_EVERY + 2000);
  leader.tick(t + 3 * OUTING_LORA_EVERY + 3000);
  // The leader's phone has no place here: its "I am here" with none goes too (#126), not counted.
  const said = (a: { bytes: Uint8Array }) => openSmall(a.bytes, member.keys())?.small;
  assert.equal(air.filter((a) => a.from === 'leader' && !(said(a)?.kind === 'text' && (said(a) as { text: string }).text === HERE_NOWHERE)).length, 3, 'once, then twice again');
  air.splice(0);
  // A leader's marker a month ahead is not taken.
  const until = member.get(outing.id)!.until;
  const key = { key: Buffer.from(outing.key, 'base64url'), me: leader.get(outing.id)!.me, count: 900, until: 0 };
  const far = sealSmall(key, { kind: 'text', at: t, text: `[until:${Math.floor((t + 30 * 24 * 3600_000) / 60_000)}]` });
  member.heardSmall(openSmall(far, member.keys())!, far, 0x1111, undefined, t);
  assert.equal(member.get(outing.id)!.until, until);
  deliver();
});

test('the leader\'s mailbox: texts, SOS not seen and more time go again to a member heard over LoRa after a quiet while, never places', async () => {
  const { leader, member, memberId, air } = pair();
  const otherId = '3'.repeat(64);
  const outing = await leader.create('x', 120, [{ i: memberId, n: '' }, { i: otherId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  leader.came(otherId, { o: outing.id, join: 0x3333 });
  const t0 = Date.now();
  const key = { key: Buffer.from(outing.key, 'base64url'), me: 0x3333, count: 0, until: 0 };
  const hear = (small: Small, node: number, at: number, k = key) => {
    const bytes = sealSmall(k, small);
    leader.heardSmall(openSmall(bytes, leader.keys())!, bytes, node, undefined, at);
  };
  // The third member, over LoRa: a text, a place, an SOS.
  hear({ kind: 'place', at: t0, lat: 1, lon: 2 }, 0x3333, t0);
  hear({ kind: 'text', at: t0, text: 'Wait for me' }, 0x3333, t0 + 1000);
  hear({ kind: 'sos', at: t0, lat: 1, lon: 2 }, 0x3333, t0 + 2000);
  leader.say(outing.id, 'Going back', t0 + 3000);
  air.splice(0);
  // The member, heard over LoRa for the first time: what the mailbox holds goes, never a place.
  const mine = { key: Buffer.from(outing.key, 'base64url'), me: member.get(outing.id)!.me, count: 0, until: 0 };
  hear({ kind: 'place', at: t0, lat: 5, lon: 6 }, 0x2222, t0 + 4000, mine);
  assert.deepEqual(air.map((a) => a.level), ['chat', 'sos', 'chat']);
  air.splice(0);
  // Heard again soon after: nothing again.
  hear({ kind: 'place', at: t0 + 60_000, lat: 5, lon: 6 }, 0x2222, t0 + 60_000, mine);
  assert.equal(air.length, 0);
  // The SOS seen: it is no longer in the mailbox; quiet a while, then heard: the rest goes.
  leader.sawSos(outing.id, 0x3333);
  air.splice(0);
  hear({ kind: 'place', at: t0 + 30 * 60_000, lat: 5, lon: 6 }, 0x2222, t0 + 60_000 + MAIL_QUIET + 1000, mine);
  assert.deepEqual(air.map((a) => a.level), ['chat', 'chat', 'sos'], 'the texts, and that the SOS was seen');
});

test('each place says whom the phone heard lately, so the others see that they were heard', async () => {
  const { leader, member, memberId, deliver } = pair();
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  const t0 = Date.now();
  member.moved({ lat: 1, lon: 2, at: t0 }, t0);
  deliver();
  assert.equal(member.members(outing.id, t0)[0].heardMe, null, 'the leader heard no one yet');
  leader.moved({ lat: 1, lon: 2, at: t0 + 1000 }, t0 + 1000);
  deliver();
  assert.ok(member.members(outing.id, t0 + 1000)[0].heardMe !== null, 'the leader heard the member');
});

test('an SOS to all: only when asked, on the open channel, no name, every 5 minutes until stopped; what comes back kept only meanwhile', async () => {
  const said: string[] = [];
  const outings = new Outings();
  const id = '0'.repeat(15) + '9';
  outings.load([{ id, name: 'x', key: 'A'.repeat(43), me: 5, count: 0, leader: '', until: Date.now() + 3600_000, invited: [], roster: [{ i: '', n: 'Μαρία', m: 5 }], maps: [], far: 0, state: 'in' }]);
  outings.setWays({ tell: async () => undefined, sendSealed: () => true, takeIn: () => undefined, isContact: () => false, air: () => 0, radioUp: () => true, sendPublic: (text) => (said.push(text), true) });
  outings.publicCame(7, 'before');
  const t0 = Date.parse('2026-12-06T07:15:00Z');
  outings.moved({ lat: 40.0853, lon: 22.3584, at: t0 }, t0);
  assert.equal(said.length, 0, 'never by itself');
  assert.equal(outings.startPublicSos(id, t0), false, 'not without an own SOS');
  outings.sendSos(id, t0);
  assert.ok(outings.startPublicSos(id, t0));
  assert.deepEqual(said, ['SOS 40.08530,22.35840 07:15Z']);
  outings.tick(t0 + 60_000);
  outings.tick(t0 + PUBLIC_SOS_EVERY + 1000);
  assert.equal(said.length, 2);
  outings.publicCame(7, 'coming');
  assert.deepEqual(outings.publicReplies().map((r) => r.text), ['coming'], 'only what came while it went');
  outings.stopPublicSos(t0 + PUBLIC_SOS_EVERY + 2000);
  assert.equal(said.at(-1), 'SOS end 07:20Z');
  assert.ok(said.every((s) => !s.includes('Μαρία')));
  outings.tick(t0 + 3 * PUBLIC_SOS_EVERY);
  assert.equal(said.length, 3);
});

test('the SOS to all lives only with the own SOS: stopping it, the leader ending, or the outing closing ends it, and says so', () => {
  const leaderId = '2'.repeat(64);
  const make = (until: number) => {
    const said: string[] = [];
    const outings = new Outings();
    const id = '0'.repeat(15) + 'a';
    outings.load([{ id, name: 'x', key: 'A'.repeat(43), me: 5, count: 0, leader: leaderId, until, invited: [], roster: [{ i: leaderId, n: 'Νίκος', m: 1 }, { i: '', n: 'Μαρία', m: 5 }], maps: [], far: 0, state: 'in' }]);
    outings.setWays({ tell: async () => undefined, sendSealed: () => true, takeIn: () => undefined, isContact: () => false, air: () => 0, radioUp: () => true, sendPublic: (text) => (said.push(text), true) });
    return { said, outings, id };
  };
  const now = Date.now();

  // Stopping the own SOS stops the one to all too.
  const a = make(now + 3600_000);
  a.outings.sendSos(a.id, now);
  assert.ok(a.outings.startPublicSos(a.id, now));
  a.outings.stopSos(a.id);
  assert.equal(a.outings.publicSosOf(a.id), false);
  assert.match(a.said.at(-1)!, /^SOS end /);
  const sent = a.said.length;
  a.outings.tick(now + 3 * PUBLIC_SOS_EVERY);
  assert.equal(a.said.length, sent, 'nothing more goes');

  // The leader ends the outing.
  const b = make(now + 3600_000);
  b.outings.sendSos(b.id, now);
  assert.ok(b.outings.startPublicSos(b.id, now));
  b.outings.came(leaderId, { o: b.id, end: true });
  assert.equal(b.outings.publicSosOf(b.id), false);
  assert.match(b.said.at(-1)!, /^SOS end /);

  // The outing closes here: a day after its end the own SOS no longer goes, nor the one to all.
  const c = make(now + 3600_000);
  c.outings.sendSos(c.id, now);
  assert.ok(c.outings.startPublicSos(c.id, now));
  c.outings.tick(now + 30 * 3600_000);
  assert.equal(c.outings.publicSosOf(c.id), false);
  assert.match(c.said.at(-1)!, /^SOS end /);
  const after = c.said.length;
  c.outings.tick(now + 31 * 3600_000);
  assert.equal(c.said.length, after);

  // Leaving the outing.
  const d = make(now + 3600_000);
  d.outings.sendSos(d.id, now);
  assert.ok(d.outings.startPublicSos(d.id, now));
  void d.outings.end(d.id);
  assert.equal(d.outings.publicSosOf(d.id), false);
  assert.match(d.said.at(-1)!, /^SOS end /);
});

test('the list shows an ended outing while the own SOS still goes there, so it can be stopped', () => {
  const outings = new Outings();
  const now = Date.now();
  const going = '0'.repeat(15) + 'b';
  const ended = '0'.repeat(15) + 'c';
  const quiet = '0'.repeat(15) + 'd';
  const one = (id: string, until: number) => ({ id, name: 'x', key: 'A'.repeat(43), me: 5, count: 0, leader: '', until, invited: [], roster: [{ i: '', n: 'Μαρία', m: 5 }], maps: [], far: 0, state: 'in' as const });
  outings.load([one(going, now + 3600_000), one(ended, now + 1000), one(quiet, now + 1000)]);
  outings.setWays({ tell: async () => undefined, sendSealed: () => true, takeIn: () => undefined, isContact: () => false, air: () => 0, radioUp: () => true, sendPublic: () => true });
  outings.sendSos(ended, now);
  assert.ok(outings.startPublicSos(ended, now));
  const later = now + 3600_000 - 1000;
  assert.deepEqual(outings.active(later).map((o) => o.id), [going]);
  assert.deepEqual(outings.listed(later).map((o) => o.id).sort(), [going, ended].sort());
  assert.ok(outings.publicSosOf(ended));
  outings.stopSos(ended);
  assert.deepEqual(outings.listed(later).map((o) => o.id), [going]);
});

test('over LoRa a place goes when one moved, at most every 2 minutes (4 with the air half used), and still every 6 at least', () => {
  const outings = new Outings();
  const id = '0'.repeat(15) + 'e';
  const now = Date.now();
  outings.load([{ id, name: 'x', key: 'A'.repeat(43), me: 5, count: 0, leader: '', until: now + 24 * 3600_000, invited: [], roster: [{ i: '', n: 'Μαρία', m: 5 }], maps: [], far: 0, state: 'in' }]);
  let air = 0;
  let chance = 0;
  const went: number[] = [];
  outings.setWays({ tell: async () => undefined, sendSealed: (_bytes, level) => (level === 'place' && went.push(1), true), takeIn: () => undefined, isContact: () => false, air: () => air, random: () => chance });
  const at = (lat: number, minutes: number, acc?: number) => {
    const when = now + minutes * 60_000;
    outings.moved({ lat, lon: 22.35, at: when, ...(acc !== undefined ? { acc } : {}) }, when);
    return went.length;
  };
  const north = (metres: number) => 40 + metres / 111_195;
  // Chance 0: moving waits a fifth less (1.6 minutes), "I am here" the full 6.
  assert.equal(at(north(0), 0), 1, 'the first goes at once');
  assert.equal(at(north(200), 1), 1, 'moved, but too soon');
  assert.equal(at(north(200), 2), 2, 'moved, and 2 minutes on');
  assert.equal(at(north(250), 4), 2, 'only 50 m: still');
  assert.equal(at(north(250), 7.9), 2, 'still, before 6 minutes');
  assert.equal(at(north(250), 8), 3, '"I am here" at 6 minutes');
  // The air half used: moving waits twice as long; "I am here" does not.
  air = 0.6;
  assert.equal(at(north(500), 11), 3, 'moved, 3 minutes on, the air busy');
  assert.equal(at(north(500), 11.3), 4, 'moved, past 3.2 minutes');
  air = 0;
  // A poor fix: twice its accuracy is the distance that counts.
  assert.equal(at(north(650), 14, 80), 4, '150 m with ±80 m is not a move');
  assert.equal(at(north(700), 15, 80), 5, '200 m with ±80 m is');
  // Chance 1: moving waits a fifth more, "I am here" a fifth less, never more than 6.
  chance = 1;
  const before = at(north(1000), 17.5);
  assert.equal(before, 6, 'moved, past 1.6 minutes (the chance of the last that went)');
  assert.equal(at(north(1200), 17.5 + MOVE_EVERY / 60_000), before, 'not yet at 2 minutes with chance 1');
  const moved = 17.5 + (MOVE_EVERY * 1.2) / 60_000 + 0.01;
  assert.equal(at(north(1200), moved), before + 1);
  assert.equal(at(north(1200), moved + (ALIVE_EVERY * 0.8) / 60_000 - 0.01), before + 1);
  assert.equal(at(north(1200), moved + (ALIVE_EVERY * 0.8) / 60_000 + 0.01), before + 2, '"I am here" up to a fifth early');
});

test('a share with a group goes to the group, never over LoRa; the group map shows only members who share there', async () => {
  const group = 'ab'.repeat(16);
  const told: { to: string; live: unknown }[] = [];
  let small = 0;
  const shares = new LiveShares();
  shares.setWays({
    tell: async (to, extra) => void told.push({ to, live: extra.more?.live }),
    small: async () => (small++, true),
    loraUp: () => true,
    slowFor: () => true,
    wantSmall: async () => undefined,
  });
  assert.deepEqual(liveGroupOf(groupLiveKey(group)), { group, member: '' });
  assert.deepEqual(liveGroupOf(groupMemberKey(group, 'cd'.repeat(32))), { group, member: 'cd'.repeat(32) });
  assert.equal(liveGroupOf('cd'.repeat(32)), null);
  const now = Date.now();
  await shares.start(groupLiveKey(group), 15, now);
  await shares.moved({ lat: 40, lon: 22, at: now }, now);
  assert.equal(told.length, 1);
  assert.equal(told[0].to, groupLiveKey(group));
  assert.equal(small, 0, 'never over LoRa');
  const member = 'cd'.repeat(32);
  shares.heard(groupMemberKey(group, member), { lat: 40.01, lon: 22, at: now, until: 0 }, 'server', now);
  shares.heard(groupMemberKey('ef'.repeat(16), member), { lat: 41, lon: 22, at: now, until: 0 }, 'server', now);
  shares.heard(member, { lat: 42, lon: 22, at: now, until: 0 }, 'server', now);
  assert.deepEqual(shares.groupEveryone(group, now).map(([identity, place]) => `${identity === member}:${place.lat}`), ['true:40.01']);
  shares.heard(groupMemberKey(group, member), { stop: true }, 'server', now);
  assert.deepEqual(shares.groupEveryone(group, now), []);
  shares.heard(groupMemberKey(group, member), { lat: 40.02, lon: 22, at: now + 1, until: 0 }, 'server', now);
  shares.forgetGroup(group);
  assert.deepEqual(shares.groupEveryone(group, now), []);
  assert.equal(shares.theirPlace(member, now)?.lat, 42, 'the contact\'s own share stays');
  await shares.stop(groupLiveKey(group));
  assert.deepEqual(told.at(-1), { to: groupLiveKey(group), live: { stop: true } });
});

test('the group map follows the groups: out stops the share quietly, a member who leaves goes, one who joins is said', async () => {
  const group = 'ab'.repeat(16);
  const member = 'cd'.repeat(32);
  const told: unknown[] = [];
  const shares = new LiveShares();
  shares.setWays({ tell: async (to, extra) => void told.push(extra.more?.live), small: async () => false, loraUp: () => false, slowFor: () => false, wantSmall: async () => undefined });
  const on: Record<string, (...args: never[]) => void> = {};
  let status = 'in';
  let can = true;
  const lived: unknown[] = [];
  const fake = {
    onLive: (l: never) => ((on.live = l), () => undefined),
    onMessage: (l: never) => ((on.message = l), () => undefined),
    onOut: (l: never) => ((on.out = l), () => undefined),
    onMember: (l: never) => ((on.member = l), () => undefined),
    canLive: async () => can && status === 'in',
    list: () => [{ id: group, status }],
    live: async (_g: string, said: unknown) => void lived.push(said),
  } as unknown as Groups;
  const joined: string[] = [];
  followGroupMap(shares, fake, (g, who) => joined.push(`${g === group}:${who === member}`));
  const now = Date.now();
  (on.live as (g: string, f: string, l: unknown) => void)(group, member, { lat: 40, lon: 22, at: now, until: 0 });
  assert.equal(shares.groupEveryone(group).length, 1);
  // Not sharing: a join says nothing.
  (on.member as (g: string, w: string, x: string) => void)(group, 'ee'.repeat(32), 'joined');
  assert.deepEqual(joined, []);
  await shares.start(groupLiveKey(group), 0, now);
  (on.member as (g: string, w: string, x: string) => void)(group, 'ee'.repeat(32), 'joined');
  assert.deepEqual(joined, ['true:false']);
  // A member who leaves takes their place with them.
  (on.member as (g: string, w: string, x: string) => void)(group, member, 'left');
  assert.deepEqual(shares.groupEveryone(group), []);
  // Told through the group while in; a group grown too large stops the share, quietly.
  await tellGroup(shares, fake, group, { lat: 1, lon: 2, at: now, until: 0 }, {} as never);
  assert.equal(lived.length, 1);
  can = false;
  await tellGroup(shares, fake, group, { lat: 1, lon: 2, at: now, until: 0 }, {} as never);
  assert.equal(lived.length, 1);
  assert.equal(shares.isSharing(groupLiveKey(group)), null);
  assert.deepEqual(told, []);
  // Out of the group: the share stops, quietly, and the places go.
  can = true;
  await shares.start(groupLiveKey(group), 0, now);
  (on.live as (g: string, f: string, l: unknown) => void)(group, member, { lat: 40, lon: 22, at: now, until: 0 });
  status = 'out';
  (on.out as (g: string) => void)(group);
  await Promise.resolve();
  assert.equal(shares.isSharing(groupLiveKey(group)), null);
  assert.deepEqual(shares.groupEveryone(group), []);
  assert.deepEqual(told, []);
});

test('a place said to be taken in the future is taken as of now, so it never holds back the ones after it', async () => {
  const t0 = Date.now();
  assert.equal(takenAt(t0 + FUTURE_SKEW, t0), t0 + FUTURE_SKEW, 'a clock a little ahead is believed');
  assert.equal(takenAt(t0 + 3_600_000, t0), t0);
  // A live share.
  const shares = new LiveShares();
  const them = 'c'.repeat(64);
  shares.heard(them, { lat: 1, lon: 2, at: t0 + 3_600_000, until: 0 }, 'server', t0);
  assert.equal(shares.theirPlace(them, t0)!.at, t0);
  shares.heard(them, { lat: 3, lon: 4, at: t0 + 60_000, until: 0 }, 'server', t0 + 60_000);
  assert.equal(shares.theirPlace(them, t0 + 60_000)!.lat, 3, 'the next place is taken');
  // An outing's member.
  const { leader, member, memberId } = pair();
  const outing = await leader.create('x', 60, [{ i: memberId, n: '' }], [], 0);
  await member.answer(outing.id, true);
  const key = { key: Buffer.from(outing.key, 'base64url'), me: member.get(outing.id)!.me, count: 100, until: 0 };
  const hear = (at: number, lat: number, now: number) => {
    const bytes = sealSmall(key, { kind: 'place', at, lat, lon: 2 });
    leader.heardSmall(openSmall(bytes, leader.keys())!, bytes, 0, undefined, now);
  };
  hear(t0 + 3_600_000, 1, t0);
  assert.equal(leader.members(outing.id, t0)[0].heard!.at, t0);
  hear(t0 + 60_000, 5, t0 + 60_000);
  assert.equal(leader.members(outing.id, t0 + 60_000)[0].heard!.place.lat, 5, 'the next place is taken');
});

test("I'm fine on a timer: asked before, the others told by themselves with the place, and fine after (#129)", async () => {
  const { leader, member, memberId, deliver, air } = pair();
  const outing = await leader.create('Όλυμπος', 8 * 60, [{ i: memberId, n: 'Μαρία' }], [], 0);
  await member.answer(outing.id, true);
  const mine: string[] = [];
  const theirs: string[] = [];
  member.alarm = (a) => void (a.kind !== 'lost' && mine.push(a.kind));
  leader.alarm = (a) => void (a.kind !== 'lost' && theirs.push(a.kind));
  const t0 = Date.now();
  member.moved({ lat: 40.08, lon: 22.35, at: t0 }, t0);
  deliver();
  member.setCheck(outing.id, 30, t0);
  assert.equal(member.checkOf(outing.id)?.minutes, 30);
  // Kept with the outing, so it lasts past a restart.
  assert.equal(member.get(outing.id)?.check?.every, 30 * 60_000);
  member.tick(t0 + 30 * 60_000 - CHECK_WARN - 1);
  assert.deepEqual(mine, []);
  member.tick(t0 + 30 * 60_000 - CHECK_WARN);
  member.tick(t0 + 30 * 60_000 - CHECK_WARN + 60_000);
  assert.deepEqual(mine, ['check'], 'asked once, a while before');
  // Said in time: nothing goes, and it begins again.
  member.imFine(outing.id, t0 + 25 * 60_000);
  assert.equal(member.checkOf(outing.id)?.due, t0 + 55 * 60_000);
  air.splice(0);
  // Not said: the others are told, with where the phone is, at an SOS's level.
  const here = { lat: 40.1, lon: 22.4, at: t0 + 55 * 60_000 };
  member.moved(here, t0 + 55 * 60_000);
  assert.equal(member.checkOf(outing.id)?.late, true);
  assert.ok(air.some((a) => a.from === 'member' && a.level === 'sos'));
  deliver();
  assert.ok(theirs.includes('late'));
  const seen = leader.members(outing.id, t0 + 55 * 60_000)[0];
  assert.ok(seen.late !== null);
  assert.ok(Math.abs(seen.heard!.place.lat - 40.1) < 1e-4, 'the place came with it');
  assert.ok(!leader.textsOf(outing.id).some((x) => x.text === LATE), 'read by the phone, not shown as a text');
  // Said again a few rounds, but told to the owner once.
  member.tick(t0 + 55 * 60_000 + OUTING_LORA_EVERY);
  deliver();
  assert.equal(theirs.filter((k) => k === 'late').length, 1);
  assert.equal(mine.filter((k) => k === 'unchecked').length, 1);
  // I'm fine after: the others are told so.
  member.imFine(outing.id, t0 + 60 * 60_000);
  assert.ok(air.some((a) => a.from === 'member' && a.level === 'place'));
  deliver();
  assert.ok(theirs.includes('fine'));
  assert.equal(leader.members(outing.id, t0 + 60 * 60_000)[0].late, null);
  assert.ok(!leader.textsOf(outing.id).some((x) => x.text === FINE));
  // Off: nothing more.
  member.setCheck(outing.id, 0, t0 + 61 * 60_000);
  air.splice(0);
  member.tick(t0 + 200 * 60_000);
  assert.ok(!air.some((a) => a.level === 'sos'));
  assert.equal(member.checkOf(outing.id), null);
});

test("I'm fine on a timer: a phone that went dead says nothing, and the others say so by themselves (12-21 review)", async () => {
  const { FINE_BY_GRACE } = await import('../lib/outing');
  const { leader, member, memberId, deliver, air } = pair();
  const outing = await leader.create('Όλυμπος', 8 * 60, [{ i: memberId, n: 'Μαρία' }], [], 0);
  await member.answer(outing.id, true);
  const theirs: string[] = [];
  leader.alarm = (a) => void (a.kind !== 'lost' && theirs.push(a.kind));
  const t0 = Date.now();
  member.moved({ lat: 40.08, lon: 22.35, at: t0 }, t0);
  member.setCheck(outing.id, 30, t0);
  deliver(t0);
  assert.ok(!leader.textsOf(outing.id).some((x) => x.text.startsWith('[fine-by:')), 'read by the phone, not shown as a text');
  // Said in time, and heard: the time kept by the others moves on.
  member.imFine(outing.id, t0 + 25 * 60_000);
  deliver(t0 + 25 * 60_000);
  leader.tick(t0 + 40 * 60_000);
  assert.deepEqual(theirs.filter((k) => k === 'late'), []);
  // The phone is dead from here: nothing more of it is heard.
  air.splice(0);
  leader.tick(t0 + 56 * 60_000);
  assert.deepEqual(theirs.filter((k) => k === 'late'), [], 'not before its time, and a little after');
  leader.tick(t0 + 56 * 60_000 + FINE_BY_GRACE);
  leader.tick(t0 + 90 * 60_000);
  assert.equal(theirs.filter((k) => k === 'late').length, 1, 'said by the others themselves, once');
  assert.ok(leader.members(outing.id, t0 + 90 * 60_000)[0].late !== null);
  // Heard again, saying I'm fine: the others are told so.
  member.imFine(outing.id, t0 + 95 * 60_000);
  deliver(t0 + 95 * 60_000);
  assert.ok(theirs.includes('fine'));
  assert.equal(leader.members(outing.id, t0 + 96 * 60_000)[0].late, null);
  // Turned off: no longer watched.
  member.setCheck(outing.id, 0, t0 + 97 * 60_000);
  deliver(t0 + 97 * 60_000);
  leader.tick(t0 + 300 * 60_000);
  assert.equal(theirs.filter((k) => k === 'late').length, 1);
});

test("an outing's route: this phone's own, kept as it moves, then kept or deleted on the owner's word (#131)", async () => {
  const { Tracks, TRACK_EVERY, ASK_DAYS, trackLength, thinned } = await import('../lib/outing-tracks');
  const routes = new Tracks();
  const kept: number[] = [];
  const asked: string[] = [];
  routes.keep = (all) => void kept.push(all.length);
  routes.asks = (track) => void asked.push(track.name);
  routes.load([]);
  const going = [{ id: '0123456789abcdef', name: 'Όλυμπος' }];
  const t0 = 1_765_000_000_000;
  routes.moved(going, { lat: 40.08, lon: 22.35, alt: 2000, at: t0 }, t0);
  // Not moved enough, nor long enough: not kept; rough: not taken.
  routes.moved(going, { lat: 40.0801, lon: 22.35, at: t0 + 60_000 }, t0 + 60_000);
  routes.moved(going, { lat: 40.09, lon: 22.35, acc: 500, at: t0 + 90_000 }, t0 + 90_000);
  assert.equal(routes.get(going[0].id)?.points.length, 1);
  routes.moved(going, { lat: 40.081, lon: 22.35, at: t0 + 120_000 }, t0 + 120_000);
  routes.moved(going, { lat: 40.081, lon: 22.35, at: t0 + 120_000 + TRACK_EVERY }, t0 + 120_000 + TRACK_EVERY);
  const track = routes.get(going[0].id)!;
  assert.equal(track.points.length, 3);
  assert.deepEqual(track.points[0], [40.08, 22.35, t0, 2000]);
  assert.ok(Math.abs(trackLength(track.points) - 111) < 5, 'about 111 metres');
  assert.equal(routes.asking().length, 0);
  // The outing ended: it waits for a word, said once.
  routes.watch(new Set(), t0 + 3600_000);
  routes.watch(new Set(), t0 + 3600_000);
  assert.deepEqual(asked, ['Όλυμπος']);
  assert.equal(routes.asking().length, 1);
  routes.choose(going[0].id, true);
  assert.equal(routes.kept().length, 1);
  assert.equal(routes.asking().length, 0);
  // Kept, it stays past the days a route waits; deleted, it is gone.
  routes.watch(new Set(), t0 + (ASK_DAYS + 1) * 24 * 3600_000);
  assert.equal(routes.kept().length, 1);
  routes.remove(going[0].id);
  assert.equal(routes.get(going[0].id), null);
  // One not answered is deleted after ASK_DAYS; one of a single point is no route.
  const other = [{ id: 'fedcba9876543210', name: 'Θάλασσα' }];
  routes.moved(other, { lat: 37.9, lon: 23.7, at: t0 }, t0);
  routes.moved(other, { lat: 37.91, lon: 23.7, at: t0 + 60_000 }, t0 + 60_000);
  routes.watch(new Set(), t0 + 120_000);
  routes.watch(new Set(), t0 + 120_000 + ASK_DAYS * 24 * 3600_000 + 1);
  assert.equal(routes.get(other[0].id), null);
  const lone = [{ id: 'aaaaaaaaaaaaaaaa', name: 'Μία' }];
  routes.moved(lone, { lat: 1, lon: 1, at: t0 }, t0);
  routes.watch(new Set(), t0 + 1000);
  assert.equal(routes.get(lone[0].id), null);
  assert.ok(kept.length > 0, 'kept as it changed');
  // Drawn thinned, its first and last among the points.
  const many = Array.from({ length: 1000 }, (_, n) => [n, n, n] as [number, number, number]);
  const drawn = thinned(many, 300);
  assert.equal(drawn.length, 300);
  assert.deepEqual(drawn[0], many[0]);
  assert.deepEqual(drawn[299], many[999]);
  // Before the space's routes are read, a place is not lost: it joins what was kept.
  const late = new Tracks();
  late.moved(going, { lat: 40.1, lon: 22.4, at: t0 + 10 * 60_000 }, t0 + 10 * 60_000);
  late.load([{ id: going[0].id, name: 'Όλυμπος', from: t0, to: t0, points: [[40.08, 22.35, t0]], state: 'going' }]);
  assert.equal(late.get(going[0].id)?.points.length, 2);
});

test('maps from phone to phone in an outing: given on the same Wi-Fi, brought, checked, kept for it (#130)', async () => {
  const { OutingShare } = await import('../lib/outing-share');
  const { checkedGive } = await import('../lib/outing-give');
  const { readChunk } = await import('../lock/attachment-files');
  const { sha256 } = await import('@noble/hashes/sha2.js');
  const { toHex } = await import('../lib/crypto');
  const bytes = randomBytes(300_000);
  const map = { id: 'greece@40.08,22.35,100', names: { en: 'Litochoro' }, size: bytes.length, sha256: toHex(sha256(bytes)), bounds: [22, 40, 23, 41] as [number, number, number, number], maxZoom: 14, contours: false };
  const allowed = new Map<string, string[]>();
  let hosts = ['192.168.43.1'];
  const channel = {
    serve: async () => ({ port: 4711, hosts }),
    allow: (key: string, ids: string[]) => void allowed.set(key, ids),
    forget: (key: string) => void allowed.delete(key),
    take: async () => false,
  };
  const kept = new Map<string, { bytes: Uint8Array; until: number }>();
  let free: number | null = null;
  const waysOf = (has: Set<string>) => ({
    channel: () => channel,
    mapSource: async (id: string) => (id === map.id ? { size: bytes.length, read: async (at: number, length: number) => bytes.subarray(at, at + length) } : null),
    keepMap: async (m: KeptMap, pieces: AsyncIterable<Uint8Array>, until: number) => {
      const all: Uint8Array[] = [];
      for await (const piece of pieces) all.push(piece);
      const got = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
      let at = 0;
      for (const piece of all) {
        got.set(piece, at);
        at += piece.length;
      }
      if (toHex(sha256(got)) !== m.sha256) throw new Error('not the map it said');
      kept.set(m.id, { bytes: got, until });
      return true;
    },
    has: (id: string) => has.has(id),
    free: async () => free,
  });
  const giver = new OutingShare();
  const taker = new OutingShare();
  giver.setWays(waysOf(new Set([map.id])));
  taker.setWays(waysOf(new Set()));
  const outing = { id: '0123456789abcdef', maps: [map.id], until: Date.now() + 3600_000 };
  // Not on a Wi-Fi or hotspot: nothing is given.
  hosts = [];
  assert.equal(await giver.give(outing, [map]), 'wifi');
  // An address on the internet only (mobile data, a VPN): not told, so nothing is given.
  hosts = ['85.12.4.9'];
  assert.equal(await giver.give(outing, [map]), 'wifi');
  // No room to copy it for giving: said so.
  hosts = ['192.168.43.1', '85.12.4.9'];
  free = 1000;
  assert.equal(await giver.give(outing, [map]), 'room');
  free = null;
  assert.equal(await giver.give({ ...outing, maps: [] }, [map]), 'none');
  const given = await giver.give(outing, [map]);
  assert.ok(typeof given === 'object');
  assert.deepEqual(given.at.hosts, ['192.168.43.1'], 'only its local address is told');
  assert.deepEqual(allowed.get(given.at.key), [given.maps[0].file.id], 'that key takes those chunks only');
  // As it goes in an outing's message, and is read there.
  const read = checkedGive(JSON.parse(JSON.stringify(given)));
  assert.ok(read);
  assert.equal(checkedGive({ ...given, at: { ...given.at, hosts: ['example.com'] } }), null, 'only addresses on the Wi-Fi');
  // A member who names an address on the internet makes no phone go there.
  for (const host of ['8.8.8.8', '172.32.0.1', '192.169.1.1', '127.0.0.1', '10.0.0.300']) assert.equal(checkedGive({ ...given, at: { ...given.at, hosts: [host] } }), null, host);
  assert.deepEqual(checkedGive({ ...given, at: { ...given.at, hosts: ['8.8.8.8', '10.1.2.3', '172.20.0.5', '169.254.3.4'] } })?.at.hosts, ['10.1.2.3', '172.20.0.5', '169.254.3.4']);
  assert.equal(checkedGive({ ...given, maps: [{ ...given.maps[0], map: { ...map, size: 0 } }] }), null);
  // A map the outing does not name is not brought.
  await taker.came({ ...outing, maps: [] }, 7, read);
  assert.equal(kept.size, 0);
  await taker.came(outing, 7, read);
  assert.deepEqual(kept.get(map.id)?.bytes, bytes);
  assert.equal(kept.get(map.id)?.until, outing.until, 'kept for the outing');
  assert.equal(taker.comingOf(map.id), null);
  assert.equal(await readChunk(read.maps[0].file.id, 0), null, 'its chunks deleted once kept');
  // No room for its chunks and the map: not brought, said so, and tried again when asked.
  await giver.stopGiving(outing.id);
  const fresh = await giver.give(outing, [map]);
  assert.ok(typeof fresh === 'object');
  kept.clear();
  free = 2 * map.size;
  await taker.came(outing, 7, fresh);
  assert.equal(kept.size, 0);
  assert.deepEqual(taker.comingOf(map.id), { from: 7, got: 0, of: map.size, failed: true, room: true });
  assert.equal(taker.canAgain(outing.id), true);
  free = null;
  await taker.again(outing.id);
  assert.deepEqual(kept.get(map.id)?.bytes, bytes, 'brought when tried again');
  assert.equal(taker.comingOf(map.id), null);
  // Said to be another map than it is: not kept, and said so.
  kept.clear();
  const lying = { ...read, maps: [{ ...read.maps[0], map: { ...map, sha256: '0'.repeat(64) } }] };
  await giver.stopGiving(outing.id);
  assert.equal(allowed.size, 0, 'no one takes them any more');
  const again = await giver.give(outing, [map]);
  assert.ok(typeof again === 'object');
  await taker.came(outing, 7, { ...lying, maps: [{ ...lying.maps[0], file: again.maps[0].file }] });
  assert.equal(kept.size, 0);
  assert.equal(taker.comingOf(map.id)?.failed, true);
  // The space closes: nothing more is given.
  await giver.clear();
  assert.equal(allowed.size, 0);
  assert.equal(giver.givesFor(outing.id), false);
});
