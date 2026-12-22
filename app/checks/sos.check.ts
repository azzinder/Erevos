// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// SOS (lib/sos.ts): what is kept of it, cleaned; what its words say; to whom it goes; and that it
// waits in each chat as a message of ours, with the place, to go as soon as a way is open. And the
// chats the panic button deletes on the other side too: kept with it, asked all at once, waited for
// a few seconds at most.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { History, WAITING } from '../lock/history';
import { EXTRA_KINDS } from '../lock/space-extra';
import { askAll, eraseContacts, keepSos, MAX_ERASE_CHATS, MAX_SOS_CONTACTS, MAX_SOS_WORDS, NO_SOS, noSos, readSos, sosContacts, sosText, type SosSettings } from '../lib/sos';
import { SETTINGS } from '../lib/settings';
import { carriedOf, contentOf, toCarry } from '../lib/chat-parts';
import { forgetSosAlarms, SOS_ALARM_EVERY, sosRings, sosSounds, SOS_ALARM_WITHIN } from '../lib/sos-alarm';
import { SOS_CLOSE_WAIT, SOS_LOOK, cancelSos, setSosWays, sosBeforeClose, sosClosed, sosCount, sosNow, startSos } from '../lib/sos-count';
import type { SpaceChats } from '../lib/space-chats';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const id = (n: number) => n.toString(16).padStart(64, '0');

test('what is kept of an SOS is read cleaned, and nothing kept is none', () => {
  assert.deepEqual(readSos(null), NO_SOS);
  assert.deepEqual(readSos('x'), NO_SOS);
  assert.deepEqual(readSos({ to: [id(1), id(1), 'nope', 7], words: `  ${'w'.repeat(MAX_SOS_WORDS + 5)}  `, place: false, wait: 15 }), { to: [id(1)], words: 'w'.repeat(MAX_SOS_WORDS), place: false, wait: 15, erase: [], pp: '', ps: 0, pk: {}, pt: '' });
  // The keys spent for the panic password, cleaned.
  assert.deepEqual(readSos({ pk: { [id(1)]: [5, 2], nope: [1, 1], [id(2)]: [1, -1], [id(3)]: 'x' } }).pk, { [id(1)]: [5, 2] });
  // A count that is not one of the three is the usual one; the place goes unless said not to.
  assert.equal(readSos({ wait: 7 }).wait, NO_SOS.wait);
  assert.equal(readSos({}).place, true);
  assert.equal(readSos({ to: Array.from({ length: MAX_SOS_CONTACTS + 3 }, (_, n) => id(n + 1)) }).to.length, MAX_SOS_CONTACTS);
});

test('its words: the owner’s or the usual ones, and where the phone is as words too', () => {
  assert.equal(sosText('Help at the hut', null, false), '🆘 Help at the hut');
  assert.equal(sosText('', null, false), '🆘 SOS: I need help.');
  assert.equal(sosText('Help', null, true), '🆘 Help\nWhere I am was not found.');
  assert.match(sosText('Help', { lat: 40.6401, lon: 22.9444 }, true), /^🆘 Help\n📍 /);
});

test('it goes only to the chosen who are still contacts, never to a request', () => {
  const settings = { ...NO_SOS, to: [id(1), id(2), id(3)] };
  const contacts = [{ identity: id(1) }, { identity: id(2), request: true }, { identity: id(4) }];
  assert.deepEqual(sosContacts(settings, contacts), [id(1)]);
});

test('it waits in each chat as ours, with the place, to go as soon as a way is open', async () => {
  const key = randomBytes(32);
  const history = await History.open('space', 0, key);
  const place = { lat: 40.6401, lon: 22.9444, acc: 12 };
  const { tags, failed } = await keepSos(history, [id(1), id(2)], sosText('Help', place, true), place, 1000);
  assert.equal(tags.length, 2);
  assert.equal(failed, null);
  const waiting = history.waiting();
  assert.equal(waiting.length, 2);
  for (const m of waiting) {
    assert.equal(m.mine, true);
    assert.equal(m.mark, WAITING);
    assert.deepEqual(m.place, place);
    assert.match(m.text, /^🆘 Help/);
    // Marked an SOS, so it rings as an alarm on their phone; kept so as it is read again.
    assert.equal(m.sos, true);
  }
  const again = await History.open('space', 0, key);
  assert.ok(again.waiting().every((m) => m.sos === true));
  assert.deepEqual(waiting.map((m) => m.peer).sort(), [`contact:${id(1)}`, `contact:${id(2)}`]);
});

test('its entry is kept for every space alike, and it is in Settings', () => {
  assert.ok(EXTRA_KINDS.includes('sos'));
  assert.ok(SETTINGS.some((group) => group.items.some((item) => item.id === 'sos' && 'href' in item && item.href === '/sos')));
});

test('the chats the panic button deletes on the other side too are kept with it, cleaned', () => {
  const kept = readSos({ erase: [id(1), id(1), 'nope', id(2)] });
  assert.deepEqual(kept.erase, [id(1), id(2)]);
  assert.equal(noSos(kept), false);
  assert.equal(noSos(readSos({})), true);
  assert.equal(readSos({ erase: Array.from({ length: MAX_ERASE_CHATS + 5 }, (_, n) => id(n + 1)) }).erase.length, MAX_ERASE_CHATS);
  // Only those still contacts, and not requests; a blocked contact's phone is still asked.
  const contacts = [{ identity: id(1) }, { identity: id(2), request: true }, { identity: id(3), blocked: true }];
  assert.deepEqual(eraseContacts({ ...NO_SOS, erase: [id(1), id(2), id(3), id(4)] }, contacts), [id(1), id(3)]);
});

test('their phones are asked all at once, and the wipe waits for them a few seconds at most', async () => {
  const asked: string[] = [];
  const went = await askAll([id(1), id(2), id(3)], async (identity) => {
    asked.push(identity);
    if (identity === id(2)) throw new Error('no way');
  });
  assert.deepEqual(asked, [id(1), id(2), id(3)]);
  assert.equal(went, 2);
  // One that never answers does not hold the wipe past the wait.
  const start = Date.now();
  assert.equal(await askAll([id(1), id(2)], (identity) => (identity === id(1) ? Promise.resolve() : new Promise<void>(() => undefined)), 50), 1);
  assert.ok(Date.now() - start < 2000);
  assert.equal(await askAll([], () => Promise.resolve()), 0);
});

test('an SOS is carried marked so with its words, and rings on their phone only while fresh', () => {
  assert.deepEqual(toCarry({ sos: true }, true), { sos: true });
  assert.deepEqual(toCarry({ sos: true }, false), {});
  assert.deepEqual(carriedOf({ sos: 'yes' }), {});
  assert.deepEqual(contentOf({ sos: true }), { sos: true });
  assert.equal(sosSounds(1000, 1000 + SOS_ALARM_WITHIN - 1), true);
  assert.equal(sosSounds(1000, 1000 + SOS_ALARM_WITHIN), false);
  // Its alarm: not from a message request, a hidden chat's contact or hidden chats, nor twice.
  const receiver = read('lib/receiver.ts');
  assert.match(receiver, /received\.more\.sos && !twice && !received\.request && !hidden && !ofPlace && sosSounds\(/);
  // On the alarms' channel, through Do Not Disturb where allowed, made ahead so it can be.
  const kotlin = read('modules/erevos-device/android/src/main/java/expo/modules/erevosdevice/LivePlace.kt');
  assert.match(kotlin, /setUsage\(android\.media\.AudioAttributes\.USAGE_ALARM\)[\s\S]*setBypassDnd\(true\)/);
  assert.match(read('app/_layout.tsx'), /prepareSosAlarm\(\)/);
  // The channel keeps the name the SOS screen and the guide give it: an outing's alarm does not rename it.
  assert.match(kotlin, /if \(!loud \|\| Build\.VERSION\.SDK_INT < 26 \|\| notifications\.getNotificationChannel\(channel\) == null\) makeChannel/);
});

test('one contact’s SOS rings once a minute at most: more within it are messages only', () => {
  const a = id(7);
  const b = id(8);
  assert.equal(sosRings(a, 10_000), true);
  assert.equal(sosRings(a, 10_000 + SOS_ALARM_EVERY - 1), false);
  assert.equal(sosRings(b, 10_000 + 1), true);
  assert.equal(sosRings(a, 10_000 + SOS_ALARM_EVERY), true);
  // Forgotten as the space closes: none of its contacts stays in memory.
  forgetSosAlarms();
  assert.equal(sosRings(a, 10_000 + SOS_ALARM_EVERY + 1), true);
  assert.match(read('app/_layout.tsx'), /  sosClosed\(\);\n  forgetSosAlarms\(\);/);
});

// The count, with the phone and the space's chats given as checks give them (lib/sos-count.ts SosWays).
async function counting(place = false, others: number[] = []) {
  const history = await History.open('space', 0, randomBytes(32));
  const to = [1, ...others].map(id);
  const chats = { e2e: { contacts: () => to.map((identity) => ({ identity, name: 'Ann' })) }, history } as unknown as SpaceChats;
  const said = { open: true as boolean, sent: [] as boolean[], found: [] as number[], away: null as (() => void) | null, release: null as (() => void) | null, hold: false, stopped: [] as boolean[], takes: [] as string[] };
  // What the sender took leaves the phone, as a server or a phone nearby takes it.
  const goes = async () => {
    for (const m of history.waiting()) if (said.takes.includes(m.peer)) await history.sent(m.peer, m.tag, 0);
  };
  setSosWays({
    canPlace: true,
    findPlace: () => {
      said.found.push(1);
      return Promise.resolve(place ? { lat: 40.64, lon: 22.94 } : null);
    },
    stopPlace: () => undefined,
    onAway: (away) => {
      said.away = away;
      return { remove: () => (said.away = null) };
    },
    chats: () => Promise.resolve(chats),
    open: () => (said.open ? chats : null),
    sender: (_chats, server) =>
      Object.assign(
        () => {
          said.sent.push(server);
          return said.hold ? new Promise<void>((resolve) => (said.release = resolve)) : goes();
        },
        { stop: () => said.stopped.push(server) },
      ),
  });
  const settings: SosSettings = { ...NO_SOS, to, words: 'Help', place, wait: 5 };
  return { history, said, settings };
}

test('once pressed, only Cancel stops the count; locking sends it first, by the server, and waits for it', async () => {
  const { history, said, settings } = await counting(true);
  assert.equal(await startSos(settings), true);
  // Where the phone is is looked at, never asked for (Android's question would pause Erevos).
  assert.equal(said.found.length, 1);
  assert.match(read('app/_layout.tsx'), /findPlace: \(\) => findPlace\(false\)/);
  assert.equal(sosCount().left, 5);
  said.hold = true;
  let done = false;
  const closing = sosBeforeClose().then(() => (done = true));
  await new Promise((resolve) => setTimeout(resolve, 20));
  // It went, with the space still open: from where its queue is now, by its server too.
  assert.deepEqual(said.sent, [true]);
  assert.equal(done, false);
  said.release?.();
  await closing;
  assert.equal(history.waiting().length, 1);
  assert.equal(history.waiting()[0].sos, true);
  assert.deepEqual(history.waiting()[0].place, { lat: 40.64, lon: 22.94 });
  // Nothing took it: said to wait here, never to have been sent.
  assert.deepEqual(sosCount().sent, { count: 0, waits: 1, place: true, unsaved: '' });
  // The space then closes: how it went is no longer there to show in the next one.
  sosClosed();
  assert.deepEqual(sosCount(), { left: null, sent: null, error: '', cancelled: false });
  // Each that closes the space waits for it first.
  const layout = read('app/_layout.tsx');
  assert.equal(layout.match(/await sosBeforeClose\(\);\n\s*closeSpace\(\);/g)?.length, 2);
  assert.match(layout, /void sosBeforeClose\(\)\.then\(\(\) => \{\n[^\n]*\n\s*closeSpace\(\);/);
  assert.match(layout, /function closeSpace\(\): void \{\n[^\n]*\n[^\n]*\n  sosClosed\(\);/);
});

test('a space closing without waiting: it still goes, never by a server, and how it went shows in no space after', async () => {
  const { history, said, settings } = await counting();
  assert.equal(await startSos(settings), true);
  said.hold = true;
  // Its chats still open as it begins to close.
  sosClosed();
  said.open = false;
  await new Promise((resolve) => setTimeout(resolve, 20));
  // With what it took as it was pressed: nearby, LoRa or SMS only, as Tor is left as the space closes.
  assert.deepEqual(said.sent, [false]);
  said.release?.();
  await sosNow();
  assert.equal(history.waiting().length, 1);
  assert.deepEqual(sosCount(), { left: null, sent: null, error: '', cancelled: false });
});

test('going away from the front sends it at once; Cancel sends nothing', async () => {
  const first = await counting();
  assert.equal(await startSos(first.settings), true);
  first.said.away?.();
  await sosNow();
  assert.deepEqual(first.said.sent, [true]);
  assert.equal(first.history.waiting().length, 1);
  assert.deepEqual(sosCount().sent, { count: 0, waits: 1, place: false, unsaved: '' });
  sosClosed();
  const second = await counting();
  assert.equal(await startSos(second.settings), true);
  cancelSos();
  await sosNow();
  assert.deepEqual(second.said.sent, []);
  assert.equal(second.history.waiting().length, 0);
  assert.equal(second.said.away, null);
  sosClosed();
});

test('how it went counts only what left the phone, and is said again once more of it leaves', async () => {
  const { history, said, settings } = await counting(false, [2, 3]);
  said.takes = [`contact:${id(2)}`];
  assert.equal(await startSos(settings), true);
  await sosNow();
  assert.deepEqual(sosCount().sent, { count: 1, waits: 2, place: false, unsaved: '' });
  for (const m of history.waiting()) await history.sent(m.peer, m.tag, 0);
  await new Promise((resolve) => setTimeout(resolve, SOS_LOOK + 200));
  assert.deepEqual(sosCount().sent, { count: 3, waits: 0, place: false, unsaved: '' });
  sosClosed();
  // The screen says «sent» only of those, and in red while some of it waits.
  const screen = read('app/sos.tsx');
  assert.match(screen, /if \(n > 0\) said\.push\(place \? plural\(n, 'SOS sent to/);
  assert.match(screen, /bad: waits > 0/);
});

test('a phone too full to write it down stops none of it: it goes to all while Erevos runs, and that is said', async () => {
  const { history, said, settings } = await counting(false, [2, 3]);
  const add = history.add.bind(history);
  let tried = 0;
  // The second write fails, with the message in the open chats all the same (lock/history.ts persist).
  history.add = async (message) => {
    await add(message);
    if (++tried === 2) throw new Error('no room');
  };
  assert.equal(await startSos(settings), true);
  await sosNow();
  assert.equal(tried, 3);
  assert.deepEqual(sosCount().sent, { count: 0, waits: 3, place: false, unsaved: 'no room' });
  assert.equal(sosCount().error, '');
  sosClosed();
  // In none of the chats: it did not go, and only then is that said.
  const none = await counting(false, [2]);
  none.history.add = () => Promise.reject(new Error('no room'));
  assert.equal(await startSos(none.settings), true);
  await sosNow();
  assert.equal(sosCount().sent, null);
  assert.equal(sosCount().error, 'no room');
  assert.deepEqual(none.said.sent, []);
  sosClosed();
  assert.equal(said.sent.length, 1);
});

test('locking waits for an SOS going a few seconds at most', async () => {
  assert.equal(SOS_CLOSE_WAIT, 15_000);
  const { said, settings } = await counting();
  assert.equal(await startSos(settings), true);
  said.hold = true;
  const began = Date.now();
  await sosBeforeClose(60);
  // Given up on after the wait, though it still goes.
  assert.ok(Date.now() - began >= 55);
  assert.deepEqual(said.sent, [true]);
  // The space closes meanwhile: what is left of it goes by no server, as Tor goes with the space.
  sosClosed();
  assert.deepEqual(said.stopped, [true]);
  said.release?.();
  await sosNow();
  assert.deepEqual(sosCount(), { left: null, sent: null, error: '', cancelled: false });
});

test('the SOS screen asks Android as “With where I am” is chosen, never as SOS is pressed', () => {
  const screen = read('app/sos.tsx');
  assert.doesNotMatch(screen, /clearInterval|stopPlace|findPlace/);
  assert.match(screen, /function withPlace\(\) \{\n[^\n]*\n    void askPlace\(\)\.then\(setPlaceOk\);/);
  assert.match(screen, /placeAllowed\(\)\.then\(setPlaceOk\)/);
  assert.match(read('lib/place.ts'), /const allowed = ask \? await askPlace\(\) : await placeAllowed\(\);/);
});
