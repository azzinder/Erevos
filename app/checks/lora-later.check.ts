// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A text that went through the server with no word that it came goes over LoRa too (lib/lora-later.ts).
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { forgetLoraLater, LORA_FIRST, LORA_GIVE_UP, LORA_HOUR_MOST, LORA_SECOND, loraLaterOf, loraLaterSend, loraStep, sendLoraLater } from '../lib/lora-later';
import { nearby } from '../lib/nearby';
import { FILE, History, isLoraLater, newTag } from '../lock/history';
import { linkWhy } from '../lib/lora';
import { blobs, files } from './files-memory';

const t = (name: string, fn: () => Promise<void>) =>
  test(name, async () => {
    files.clear();
    blobs.clear();
    forgetLoraLater();
    await fn();
  });

const MIN = 60_000;
const later = (bytes = 100) => loraLaterOf([randomBytes(bytes)], 3 * 1024)!;

test('when a text goes over LoRa: at 10 minutes with no word, again at 30, then never', () => {
  const at = 1_000_000_000;
  const p = later().p;
  assert.equal(loraStep({ at, later: { p, n: 0 } }, at + LORA_FIRST - 1), 'wait');
  assert.equal(loraStep({ at, later: { p, n: 0 } }, at + LORA_FIRST), 'go');
  assert.equal(loraStep({ at, later: { p, n: 1, f: at + LORA_FIRST } }, at + LORA_SECOND - 1), 'wait');
  assert.equal(loraStep({ at, later: { p, n: 1, f: at + LORA_FIRST } }, at + LORA_SECOND), 'go');
  // A first that went late goes again only twenty minutes after it.
  assert.equal(loraStep({ at, later: { p, n: 1, f: at + 25 * MIN } }, at + LORA_SECOND), 'wait');
  assert.equal(loraStep({ at, later: { p, n: 1, f: at + 25 * MIN } }, at + 45 * MIN), 'go');
  assert.equal(loraStep({ at, later: { p, n: 2, f: at + LORA_FIRST } }, at + LORA_SECOND), 'done');
  // Word that it came: no more, its packets let go.
  assert.equal(loraStep({ at, mark: 1, later: { p, n: 0 } }, at + LORA_FIRST), 'drop');
  assert.equal(loraStep({ at, mark: 1, later: { p, n: 1, f: at + LORA_FIRST } }, at + LORA_SECOND), 'done');
  assert.equal(loraStep({ at, later: { p, n: 0 } }, at + LORA_GIVE_UP + 1), 'drop');
  // What was counted for the hour stays the hour.
  assert.equal(loraStep({ at, later: { n: 2, f: at } }, at + 59 * MIN), 'wait');
  assert.equal(loraStep({ at, later: { n: 2, f: at } }, at + 60 * MIN), 'drop');
  // Too large for LoRa, or more than two packets: nothing kept.
  assert.equal(loraLaterOf([randomBytes(4000)], 3 * 1024), undefined);
  assert.equal(loraLaterOf([randomBytes(10), randomBytes(10), randomBytes(10)], 3 * 1024), undefined);
});

t('kept with the message, sealed, it goes at 10 and 30 minutes, after Erevos opened again, until word comes', async () => {
  const key = randomBytes(32);
  const at = Date.now();
  const tag = newTag();
  const kept = later();
  await (await History.open('space', 0, key)).add({ peer: 'contact:aa', text: 'are you there?', mine: true, at, tag, route: 'relay', loraLater: kept });
  assert.ok(!files.get(FILE)!.includes(kept.p![0].slice(0, 40)), 'sealed with the history');
  const sent: { identity: string; bytes: number }[] = [];
  const send = (identity: string, packets: Uint8Array[]) => (sent.push({ identity, bytes: packets[0].length }), true);
  // Opened again: nothing at 9 minutes, once at 10.
  let history = await History.open('space', 0, key);
  assert.deepEqual(await sendLoraLater(history, send, at + 9 * MIN), []);
  assert.deepEqual(await sendLoraLater(history, send, at + 10 * MIN), [{ peer: 'contact:aa', tag }]);
  assert.deepEqual(sent, [{ identity: 'aa', bytes: 100 }]);
  assert.deepEqual(await sendLoraLater(history, send, at + 11 * MIN), [], 'once');
  history = await History.open('space', 0, key);
  const m = history.messages()[0];
  assert.equal(m.route, 'relay-lora', 'shown as gone through the server and over LoRa');
  assert.deepEqual([m.loraLater?.n, m.loraLater?.f], [1, at + 10 * MIN]);
  assert.deepEqual(await sendLoraLater(history, send, at + 30 * MIN), [{ peer: 'contact:aa', tag }]);
  assert.equal(sent.length, 2);
  assert.equal(history.messages()[0].loraLater?.p, undefined, 'its packets let go after the second');
  assert.deepEqual(await sendLoraLater(history, send, at + 50 * MIN), []);
  assert.equal(sent.length, 2, 'never a third');
});

t('word that it came stops it; a radio that is not linked or refuses sends nothing and counts nothing', async () => {
  const history = await History.open('space', 0, randomBytes(32));
  const at = Date.now();
  const [came, other] = [newTag(), newTag()];
  await history.add({ peer: 'contact:aa', text: 'one', mine: true, at, tag: came, loraLater: later() });
  await history.add({ peer: 'contact:bb', text: 'two', mine: true, at, tag: other, loraLater: later() });
  await history.mark('contact:aa', true, 1, at + MIN, [came]);
  let up = false;
  const sent: string[] = [];
  const send = (identity: string) => (up ? (sent.push(identity), true) : false);
  assert.deepEqual(await sendLoraLater(history, send, at + 10 * MIN), []);
  assert.equal(history.messages().find((m) => m.tag === came)?.loraLater, undefined, 'let go once it came');
  assert.deepEqual(history.messages().find((m) => m.tag === other)?.loraLater?.n, 0);
  up = true;
  assert.deepEqual(await sendLoraLater(history, send, at + 12 * MIN), [{ peer: 'contact:bb', tag: other }]);
  assert.deepEqual(sent, ['bb']);
});

t('at most ten texts an hour, the newest first; each of them goes a second time all the same', async () => {
  const history = await History.open('space', 0, randomBytes(32));
  const at = Date.now();
  const tags: string[] = [];
  for (let i = 0; i < 12; i++) {
    const tag = newTag();
    tags.push(tag);
    await history.add({ peer: 'contact:aa', text: `${i}`, mine: true, at: at + i * 1000, tag, loraLater: later() });
  }
  const send = () => true;
  const first = await sendLoraLater(history, send, at + 11 * MIN);
  assert.equal(first.length, LORA_HOUR_MOST);
  assert.deepEqual(new Set(first.map((w) => w.tag)), new Set(tags.slice(2)), 'the newest');
  // The hour's ten go a second time; the two oldest wait for the hour.
  const second = await sendLoraLater(history, send, at + 31 * MIN);
  assert.equal(second.length, LORA_HOUR_MOST);
  assert.deepEqual(await sendLoraLater(history, send, at + 40 * MIN), []);
  // Two hours on, the two oldest are given up.
  await sendLoraLater(history, send, at + LORA_GIVE_UP + 2000);
  assert.deepEqual(history.loraLater().filter((m) => m.loraLater.p).map((m) => m.tag), []);
});

t('two runs at once, as the chat screen\'s and the receiver\'s, send a text once', async () => {
  const history = await History.open('space', 0, randomBytes(32));
  const at = Date.now();
  await history.add({ peer: 'contact:aa', text: 'x', mine: true, at, tag: newTag(), loraLater: later() });
  let sent = 0;
  const send = () => (sent++, true);
  await Promise.all([sendLoraLater(history, send, at + 10 * MIN), sendLoraLater(history, send, at + 10 * MIN)]);
  assert.equal(sent, 1);
});

t('only ours keeps it, and only as it should be', async () => {
  const key = randomBytes(32);
  const history = await History.open('space', 0, key);
  await history.add({ peer: 'contact:aa', text: 'theirs', mine: false, at: 1, tag: newTag(), loraLater: later() });
  await history.add({ peer: 'contact:aa', text: 'bad', mine: true, at: 2, tag: newTag(), loraLater: { p: ['!!'], n: 0 } });
  await history.add({ peer: 'contact:aa', text: 'three', mine: true, at: 3, tag: newTag(), loraLater: { n: 3, f: 1 } });
  assert.deepEqual((await History.open('space', 0, key)).loraLater(), []);
});

test('to a contact set Over LoRa too, a text goes as soon as a radio is linked, the second time as before (#147)', () => {
  const p = [randomBytes(40)];
  const soon = loraLaterOf(p, 1000, true)!;
  assert.equal(soon.s, 1);
  assert.ok(isLoraLater(soon));
  assert.ok(!isLoraLater({ ...soon, s: 2 }));
  assert.equal(loraLaterOf(p, 1000)!.s, undefined);
  const at = 1_000_000;
  assert.equal(loraStep({ at, later: soon }, at + 1), 'go');
  assert.equal(loraStep({ at, later: loraLaterOf(p, 1000)! }, at + 1), 'wait');
  const once = { ...soon, n: 1, f: at + 1 };
  assert.equal(loraStep({ at, later: once }, at + LORA_SECOND - 1), 'wait');
  assert.equal(loraStep({ at, later: once }, at + LORA_SECOND + 1), 'go');
  // Came: no more.
  assert.equal(loraStep({ at, mark: 1, later: soon }, at + 1), 'drop');
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /loraLaterOf\(sealed\.first \? \[sealed\.first, sealed\.packet\] : \[sealed\.packet\], MAX_SLOW, !hiddenKey && nearby\.alsoSlow\(identity\)\)/);
});

test("the radio's link, up and down, is in the log with why as a word (#147)", () => {
  assert.equal(linkWhy('The radio is out of reach.', true), 'gone');
  assert.equal(linkWhy('Could not link to the radio (Bluetooth 133).', true), 'bt-133');
  assert.equal(linkWhy('Not paired with the radio.', false), 'refused');
  assert.equal(linkWhy('', true), 'none');
  const kotlin = readFileSync(new URL('../modules/erevos-radio/android/src/main/java/expo/modules/erevosradio/MeshtasticLink.kt', import.meta.url), 'utf8');
  assert.match(kotlin, /gatt = device\.connectGatt\(context, again, callback, BluetoothDevice\.TRANSPORT_LE\)/);
  assert.match(kotlin, /up = true\n\s+linkedBefore = g\.device\.address/);
});

test('with no radio linked nothing is tried, and «waits for a radio» is noted once, not twice a minute (#208)', () => {
  assert.equal(nearby.hasSlow(), false);
  assert.equal(loraLaterSend('aa', [new Uint8Array(10)], 'tag-208'), false);
  assert.equal(loraLaterSend('aa', [new Uint8Array(10)], 'tag-208'), false);
  const source = readFileSync('lib/lora-later.ts', 'utf8');
  assert.match(source, /if \(!nearby\.hasSlow\(\)\) \{\n\s+if \(!waitNoted\) note\('lora', 'later-waits-radio'\);\n\s+waitNoted = true;\n\s+return false;\n\s+\}\n\s+waitNoted = false;\n\s+if \(!nearby\.overSlow\(identity, packets\)\) \{/);
});
