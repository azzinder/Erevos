// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Whether a contact's phone takes this chat's messages, as this phone knows it (#227,
// lib/phone-takes.ts): when the chat says ours wait, and what a chat's details say of their phone
// in the background. What the facts are made from is checked in e2e.check.ts.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { setLang } from '../lib/i18n';
import { lastSign, letGo, QUIET_DAYS, quietDays, saysWaiting, takes, takesValue, TAKES_AFTER, waitingSays, waitsSince, whenText, type TakesFacts } from '../lib/phone-takes';

// A Monday evening, in the phone's own time.
const NOW = new Date(2026, 11, 14, 21, 30).getTime();
const MIN = 60_000;
const NONE: TakesFacts = { shows: false, unheard: 0, put: 0, heard: false, gotAt: 0, gotAway: 0, seenAt: 0 };
const facts = (more: Partial<TakesFacts>): TakesFacts => ({ ...NONE, ...more });

test('the chat says ours wait only once they have stayed at the server for ten minutes', () => {
  assert.equal(TAKES_AFTER, 10 * MIN);
  assert.equal(waitsSince(null, NOW), 0);
  assert.equal(waitsSince(NONE, NOW), 0);
  assert.equal(waitsSince(facts({ unheard: NOW - 10 * MIN + 1 }), NOW), 0);
  assert.equal(waitsSince(facts({ unheard: NOW - 10 * MIN }), NOW), NOW - 10 * MIN);
  assert.equal(waitsSince(facts({ unheard: NOW - 3 * 60 * MIN }), NOW), NOW - 3 * 60 * MIN);
  // A time ahead of this phone's clock says nothing.
  assert.equal(waitsSince(facts({ unheard: NOW + MIN }), NOW), 0);
});

test('it says so only of a phone that says when messages come: one that said so before, or that shows its last seen; and not once the line was put away for that wait', () => {
  const waits = { unheard: NOW - 30 * MIN };
  const shows = { shows: true, seenAt: NOW - 60 * MIN };
  assert.equal(saysWaiting(null, NOW), false);
  // Never a word from it, and no last seen between the two: a chat that appears offline says none, so nothing is said of it.
  assert.equal(saysWaiting(facts(waits), NOW), false);
  // Word came from it before: said, also with last seen off either way, which keeps only when it came (E2E.takesOf gives no time then).
  assert.equal(saysWaiting(facts({ ...waits, heard: true }), NOW), true);
  assert.equal(saysWaiting(facts({ ...waits, ...shows }), NOW), true);
  // Not while none waits long enough.
  assert.equal(saysWaiting(facts({ unheard: NOW - 9 * MIN, gotAt: NOW - 60 * MIN, ...shows }), NOW), false);
  assert.equal(saysWaiting(facts({ gotAt: NOW - 60 * MIN, ...shows }), NOW), false);
  // Put away (✕) for this wait: not said again, however long it lasts, until a newer message waits.
  assert.equal(saysWaiting(facts({ ...waits, ...shows }), NOW, waits.unheard), false);
  assert.equal(saysWaiting(facts({ ...waits, ...shows }), NOW + 3 * 24 * 60 * MIN, waits.unheard), false);
  assert.equal(saysWaiting(facts({ unheard: NOW - 15 * MIN, ...shows }), NOW, waits.unheard), true);
  // The same as the contact keeps it (E2E.putTakes), which holds after the chat is left: no screen has to say it.
  assert.equal(saysWaiting(facts({ ...waits, ...shows, put: waits.unheard }), NOW), false);
  assert.equal(saysWaiting(facts({ ...waits, heard: true, put: waits.unheard }), NOW + 3 * 24 * 60 * MIN), false);
  assert.equal(saysWaiting(facts({ unheard: NOW - 15 * MIN, ...shows, put: waits.unheard }), NOW), true);
});

test('the last sign of their phone is word that a message came or its Erevos open, and none where last seen does not show', () => {
  assert.equal(lastSign(NONE), 0);
  assert.equal(lastSign(facts({ shows: true, gotAt: NOW - 50 * MIN })), NOW - 50 * MIN);
  assert.equal(lastSign(facts({ gotAt: NOW - 50 * MIN, shows: true, seenAt: NOW - 20 * MIN })), NOW - 20 * MIN);
  assert.equal(lastSign(facts({ gotAt: NOW - 5 * MIN, shows: true, seenAt: NOW - 20 * MIN })), NOW - 5 * MIN);
  // Where it does not show, no time of their phone is said: not when word last came from it either.
  assert.equal(lastSign(facts({ gotAt: NOW - 50 * MIN, shows: false, seenAt: NOW - 20 * MIN })), 0);
});

test("a chat's details say whether their phone takes messages in the background, only where last seen shows", () => {
  assert.deepEqual(takes(null, NOW), { kind: 'hidden' });
  // Word came with its Erevos closed, but last seen does not show between the two: hidden.
  assert.deepEqual(takes(facts({ gotAt: NOW - 60 * MIN, gotAway: NOW - 60 * MIN }), NOW), { kind: 'hidden' });
  const shows = { shows: true, seenAt: NOW - 3 * 60 * MIN };
  assert.deepEqual(takes(facts(shows), NOW), { kind: 'unknown' });
  // Word that came only while its Erevos showed says nothing of the background.
  assert.deepEqual(takes(facts({ ...shows, gotAt: NOW - 60 * MIN }), NOW), { kind: 'unknown' });
  assert.deepEqual(takes(facts({ ...shows, gotAt: NOW - 60 * MIN, gotAway: NOW - 2 * 60 * MIN }), NOW), { kind: 'yes', at: NOW - 2 * 60 * MIN });
  // Ours wait: not since its last sign, whatever it took before. Not yet ten minutes: as before.
  assert.deepEqual(takes(facts({ ...shows, gotAt: NOW - 60 * MIN, gotAway: NOW - 2 * 60 * MIN, unheard: NOW - 30 * MIN }), NOW), { kind: 'no', since: NOW - 60 * MIN });
  assert.deepEqual(takes(facts({ ...shows, unheard: NOW - 30 * MIN }), NOW), { kind: 'no', since: NOW - 3 * 60 * MIN });
  assert.deepEqual(takes(facts({ ...shows, gotAway: NOW - 2 * 60 * MIN, gotAt: NOW - 2 * 60 * MIN, unheard: NOW - 5 * MIN }), NOW), { kind: 'yes', at: NOW - 2 * 60 * MIN });
});

test('a time is said as today, yesterday or its date, in the phone’s own time, and never later than now', async () => {
  await setLang('en');
  assert.equal(whenText(new Date(2026, 11, 14, 9, 5).getTime(), NOW), 'today at 09:05');
  assert.equal(whenText(new Date(2026, 11, 14, 0, 0).getTime(), NOW), 'today at 00:00');
  assert.equal(whenText(new Date(2026, 11, 13, 23, 59).getTime(), NOW), 'yesterday at 23:59');
  assert.equal(whenText(new Date(2026, 11, 12, 23, 59).getTime(), NOW), '12/12/26 at 23:59');
  assert.equal(whenText(new Date(2026, 2, 1, 8, 0).getTime(), NOW), '01/03/26 at 08:00');
  // Yesterday across a month and a year.
  assert.equal(whenText(new Date(2026, 11, 31, 23, 50).getTime(), new Date(2027, 0, 1, 0, 10).getTime()), 'yesterday at 23:50');
  // A clock ahead of ours does not make the time later than now.
  assert.equal(whenText(NOW + 60 * MIN, NOW), 'today at 21:30');
});

test('what the row and the line say, in words', async () => {
  await setLang('en');
  const at = new Date(2026, 11, 14, 14, 32).getTime();
  assert.equal(takesValue({ kind: 'yes', at }, NOW), 'Yes · took a message today at 14:32 with Erevos closed');
  assert.equal(takesValue({ kind: 'no', since: at }, NOW), 'Not since today at 14:32');
  assert.equal(takesValue({ kind: 'no', since: 0 }, NOW), 'Not yet');
  assert.equal(takesValue({ kind: 'hidden' }, NOW), 'Does not show');
  assert.equal(takesValue({ kind: 'unknown' }, NOW), 'Nothing seen yet');
  assert.equal(waitingSays(facts({ shows: true, gotAt: at, unheard: NOW - 30 * MIN }), NOW), 'No sign from it since today at 14:32. See why.');
  assert.equal(waitingSays(facts({ shows: true, unheard: NOW - 30 * MIN }), NOW), 'No sign from it yet. See why.');
  // With last seen off either way the line says only that they wait: no time of their phone, even
  // were one given, in no language (his choice, 12-15); and the details say it does not show.
  const off = facts({ shows: false, heard: true, gotAt: at, gotAway: at, seenAt: at, unheard: NOW - 30 * MIN });
  assert.equal(saysWaiting(off, NOW), true);
  assert.equal(lastSign(off), 0);
  assert.deepEqual(takes(off, NOW), { kind: 'hidden' });
  for (const lang of ['en', 'el', 'de', 'es', 'fr', 'it', 'pt', 'sh'] as const) {
    await setLang(lang);
    assert.equal(/\d/.test(waitingSays(off, NOW)), false, lang);
    assert.equal(/\d/.test(takesValue(takes(off, NOW), NOW)), false, lang);
  }
  await setLang('en');
  assert.equal(waitingSays(off, NOW), 'Tap to see why.');
  await setLang('el');
  assert.equal(takesValue({ kind: 'yes', at }, NOW), 'Ναι · πήρε μήνυμα σήμερα 14:32 με κλειστό το Erevos');
  assert.equal(takesValue({ kind: 'no', since: new Date(2026, 11, 13, 22, 10).getTime() }, NOW), 'Όχι από χθες 22:10');
  assert.equal(takesValue({ kind: 'hidden' }, NOW), 'Δεν φαίνεται');
  await setLang('en');
});

// A copy of one their phone has already does not leave the line up for ever: one owed to their other
// endpoints goes again without waiting anew once their phone said it came, and a phone that takes a
// copy of words or a file it has says again that it came, both in the open chat and in the background.
test('a copy that goes again never leaves ours waiting for ever', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const waiting = read('../lib/waiting.ts');
  assert.match(waiting, /const took = startsWait \? \(\) => e2e\.serverTook\(identity\) : undefined;/);
  assert.doesNotMatch(waiting.slice(waiting.indexOf('export async function handOverHidden'), waiting.indexOf('export class Owed')), /e2e\.serverTook\(identity\)\)/);
  assert.match(waiting, /'message', true, null, !heard\(item\.identity, item\.tag\)\)/);
  const chat = read('../app/chat.tsx');
  assert.match(chat, /owed\.current\.retry\(e2e, relayTarget\(\), Date\.now\(\), heard\)/);
  assert.match(chat, /if \(twice && received\.tag && \(received\.text \|\| received\.file\) && history\.current\?\.has\(peer, received\.tag\)\) receipt\(peer, 'got', \[received\.tag\]\);/);
  const receiver = read('../lib/receiver.ts');
  assert.match(receiver, /if \(twice\) \{\n\s+if \(tag && !received\.request && history\.has\(peer, tag\)\) \{/);
});

test('no sign for fourteen days: said in the chat as whole days, never where last seen does not show, and never sooner', () => {
  const DAY = 24 * 60 * MIN;
  assert.equal(QUIET_DAYS, 14);
  assert.equal(quietDays(null, NOW), 0);
  assert.equal(quietDays(facts({ seenAt: NOW - 30 * DAY }), NOW), 0, 'last seen off: no time of theirs');
  assert.equal(quietDays(facts({ shows: true }), NOW), 0, 'never seen: nothing to count from');
  assert.equal(quietDays(facts({ shows: true, seenAt: NOW - 14 * DAY + 1 }), NOW), 0);
  assert.equal(quietDays(facts({ shows: true, seenAt: NOW - 14 * DAY }), NOW), 14);
  assert.equal(quietDays(facts({ shows: true, seenAt: NOW - 40 * DAY, gotAt: NOW - 20.5 * DAY }), NOW), 20, 'the later of the two');
  assert.equal(quietDays(facts({ shows: true, seenAt: NOW + DAY }), NOW), 0, 'a clock set wrong says nothing');
  // The server lets go of what waited that long: said so, also with last seen off.
  assert.equal(letGo(facts({ unheard: NOW - 14 * DAY + 1 }), NOW), false);
  assert.match(waitingSays(facts({ unheard: NOW - 15 * DAY }), NOW), /sent again/);
  assert.doesNotMatch(waitingSays(facts({ unheard: NOW - 2 * DAY }), NOW), /sent again/);
});
