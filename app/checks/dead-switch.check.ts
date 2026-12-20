// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The person-in-danger switch (lib/dead-switch.ts): a safety message kept waiting in each chat chosen,
// with the place, stopped all at once; and this phone wiping itself when Erevos was not opened for
// the hours set, put off as the owner looks, kept outside the spaces and out of backups.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { DEAD_WIPE_HOURS, DEAD_WIPE_KEY, deadText, deadWipeDue, deadWipeHours, deadWipeLooked, deadWipeTouched, keepDeadSwitch, setDeadWipe, usualDeadWords } from '../lib/dead-switch';
import { deadSwitchMessages, stopDeadSwitch } from '../lib/dead-switch-run';
import { ownerTouched, safetyDue, safetyStopped, setShownCheck } from '../lib/safety';
import { secureGet } from '../lib/secure';
import type { SpaceChats } from '../lib/space-chats';
import { History, WAITING } from '../lock/history';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const id = (n: number) => n.toString(16).padStart(64, '0');
const HOUR = 3_600_000;

test('its words: the owner’s or the usual ones, with where the phone was as words too', () => {
  assert.equal(deadText('  Check on me  ', 24, null), 'Check on me');
  assert.equal(deadText('', 48, null), usualDeadWords(48));
  assert.match(usualDeadWords(48), /48 hours/);
  assert.match(deadText('Hi', 24, { lat: 40.6401, lon: 22.9444 }), /^Hi\n.*40\.64/);
});

test('it waits in each chat as a safety message of ours, due the hours on, with the place', async () => {
  const key = randomBytes(32);
  const history = await History.open('space', 0, key);
  const place = { lat: 40.64, lon: 22.94 };
  const tags = await keepDeadSwitch(history, [id(1), id(2)], 'Words', 24, place, 1000);
  assert.equal(tags.length, 2);
  for (const m of history.waiting()) {
    assert.equal(m.mine, true);
    assert.equal(m.mark, WAITING);
    assert.equal(m.safety, 24);
    assert.equal(m.at, safetyDue(24, 1000));
    assert.deepEqual(m.place, place);
  }
  const again = await History.open('space', 0, key);
  assert.ok(again.waiting().every((m) => m.safety === 24));
  // Only the hours a safety message can have.
  await assert.rejects(keepDeadSwitch(history, [id(3)], 'x', 5, null, 1000));
});

test('what is set shows from the chats, and Stop all takes back each one not yet on the server', async () => {
  const history = await History.open('space', 0, randomBytes(32));
  const now = Date.now();
  await keepDeadSwitch(history, [id(1), id(2)], 'Words', 24, null, now);
  // An ordinary message and one sent for later are no part of it.
  await history.add({ peer: `contact:${id(1)}`, text: 'later', mine: true, at: now + HOUR, tag: 'later1', mark: WAITING });
  const chats = { history, e2e: { letGoCopies: () => Promise.resolve() } } as unknown as SpaceChats;
  assert.equal(deadSwitchMessages(chats, now).length, 2);
  const tags = deadSwitchMessages(chats, now).map((m) => m.tag);
  assert.deepEqual(await stopDeadSwitch(chats, now), { stopped: 2, of: 2 });
  assert.equal(deadSwitchMessages(chats, now).length, 0);
  // Never held anew, and the one sent for later stays.
  assert.ok(tags.every(safetyStopped));
  assert.deepEqual(history.waiting().map((m) => m.tag), ['later1']);
});

test('this phone wipes itself only after the hours set unopened, put off as the owner looks', async () => {
  assert.equal(await deadWipeHours(), 0);
  assert.equal(await deadWipeDue(), false);
  // A day at the least.
  assert.deepEqual([...DEAD_WIPE_HOURS], [24, 48, 72, 168]);
  await assert.rejects(setDeadWipe(6));
  await setDeadWipe(24, 0);
  assert.equal(await deadWipeHours(), 24);
  assert.equal(await deadWipeDue(24 * HOUR - 1), false);
  assert.equal(await deadWipeDue(24 * HOUR), true);
  // Looked at: put off a day from then.
  await deadWipeLooked(20 * HOUR);
  assert.equal(await deadWipeDue(30 * HOUR), false);
  // The hours set at the least, with the ten minutes it is put off at most so often.
  assert.equal(await deadWipeDue(44 * HOUR), false);
  assert.equal(await deadWipeDue(44 * HOUR + 10 * 60_000), true);
  await setDeadWipe(0);
  assert.equal(await deadWipeHours(), 0);
  assert.equal(await deadWipeDue(1e15), false);
  assert.equal(await secureGet(DEAD_WIPE_KEY), '');
});

test('put off as the owner touches the screen past the password, with no server and nothing sent (FABLE! 2 φ1); and when the clock went back', async () => {
  await setDeadWipe(24, 0);
  // Not looking (Erevos not shown, or behind its password): nothing is put off.
  assert.equal(deadWipeTouched(20 * HOUR, () => false), null);
  assert.equal(await deadWipeDue(24 * HOUR), true);
  // Looking: put off a day from the touch, with no send round and no server at all.
  await deadWipeTouched(20 * HOUR, () => true);
  assert.equal(await deadWipeDue(44 * HOUR), false);
  assert.equal(await deadWipeDue(44 * HOUR + 10 * 60_000), true);
  // Read at most once a minute.
  assert.equal(deadWipeTouched(20 * HOUR + 30_000, () => true), null);
  // A touch, as the app's screen gives it, reaches it: Erevos shown, past its password.
  setShownCheck(() => true);
  ownerTouched(30 * HOUR);
  setShownCheck(() => false);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(await deadWipeDue(54 * HOUR), false);
  assert.equal(await deadWipeDue(54 * HOUR + 10 * 60_000), true);
  // The clock went back a day: its time, further than the hours set, is set anew from now.
  await deadWipeLooked(5 * HOUR);
  assert.equal(await deadWipeDue(29 * HOUR), false);
  assert.equal(await deadWipeDue(29 * HOUR + 10 * 60_000), true);
  await setDeadWipe(0);
});

// #4 of the 12-20 review: a look ten minutes after the last time it was put off never leaves less
// than the hours set; and Off stays off, whatever putting off was under way.
test('the wipe never comes sooner than the hours set after the last look, and Off is not undone', async () => {
  await setDeadWipe(24, 0);
  await deadWipeLooked(10 * 60_000);
  for (const after of [1, 5, 9, 10, 11]) {
    const look = 10 * 60_000 + after * 60_000;
    await deadWipeLooked(look);
    assert.equal(await deadWipeDue(look + 24 * HOUR - 1), false, `look ${after} min later`);
  }
  // A look and Off at once: the look read the time before; Off is what stays.
  await setDeadWipe(24, 0);
  const looking = deadWipeLooked(2 * HOUR);
  const off = setDeadWipe(0);
  await Promise.all([looking, off]);
  assert.equal(await deadWipeHours(), 0);
  assert.equal(await deadWipeDue(1e15), false);
  // And the other way round.
  await setDeadWipe(24, 0);
  const off2 = setDeadWipe(0);
  await deadWipeLooked(2 * HOUR);
  await off2;
  assert.equal(await deadWipeHours(), 0);
});

test('checked as Erevos starts, before any password; put off in every space as its owner looks; in no backup', () => {
  const layout = read('app/_layout.tsx');
  // Where it could not wipe, Erevos starts as ever (σ2); and it is looked at as the password screen shows again (σ3).
  assert.match(layout, /if \(await deadWipeDue\(\)\.catch\(\(\) => false\)\) \{\n\s+if \(await wipeNow\(\)\.then\(\(\) => true, \(\) => false\)\) return;\n\s+\}/);
  assert.match(layout, /setSpaceGated\(true\);[\s\S]{0,300}deadWipeDue\(\)\n\s+\.then\(\(due\) => \(due \? wipeNow\(\) : undefined\)\)/);
  // Only where Erevos can wipe itself.
  assert.match(read('app/dead-switch.tsx'), /\{CAN_WIPE \? \(/);
  assert.ok(layout.indexOf('deadWipeDue()') < layout.indexOf('await cryptoReady();'));
  assert.match(read('lib/waiting.ts'), /if \(ownerLooks\(\)\) \{\n\s+await deadWipeLooked\(now\)/);
  assert.doesNotMatch(read('lock/backup.ts'), /dead-wipe|DEAD_WIPE/);
  // In Settings, as SOS is.
  assert.match(read('lib/settings.ts'), /id: 'dead-switch'[^\n]*href: '\/dead-switch'/);
});
