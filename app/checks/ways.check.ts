// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Ways screen's words and lines (lib/ways.ts): each way out of the open space, how it is now,
// and how many of its own messages wait to go.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { setLang } from '../lib/i18n';
import { GOES_BACK_MS, GOES_STEADY_MS, goesBannerChanges, hostOf, nextGoesBanner, NO_GOES_BANNER, waysNow, whatGoes, type WaysInput } from '../lib/ways';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

const BARE: WaysInput = { relay: { url: '', answered: 0, failed: 0, spare: '', via: false }, nostr: null, nearby: null, lora: null, sms: null, tor: null };

const ALL: WaysInput = {
  relay: { url: 'wss://erevos.lphl.nekten.eu/', answered: 2000, failed: 1000, spare: 'wss://relay.dojo-thessaloniki.gr:7879', via: false },
  nostr: { on: true, relays: 4, reading: 3 },
  nearby: { phones: 1, bluetooth: true, lan: true, direct: false, carried: 3 },
  lora: { set: false, status: 'off', name: '' },
  sms: { app: true, contacts: 2 },
  tor: { way: 'off', ready: false },
};

test('every way the device has shows, in order, and only those', async () => {
  await setLang('en');
  assert.deepEqual(
    waysNow(ALL, 0).ways.map((way) => way.id),
    ['relay', 'nostr', 'nearby', 'lora', 'sms', 'tor'],
  );
  // The web app: no radios, no SMS, no Tor; the relay always shows.
  assert.deepEqual(
    waysNow({ ...BARE, nostr: { on: true, relays: 3, reading: 0 } }, 0).ways.map((way) => way.id),
    ['relay', 'nostr'],
  );
});

test('each line is full when the way works, faint when it reaches no one, dashed when off', async () => {
  await setLang('en');
  const looks = Object.fromEntries(waysNow(ALL, 0).ways.map((way) => [way.id, way.look]));
  assert.deepEqual(looks, { relay: 'up', nostr: 'up', nearby: 'up', lora: 'off', sms: 'up', tor: 'off' });
  const relay = waysNow(ALL, 0).ways[0];
  assert.equal(relay.figure, 'erevos.lphl.nekten.eu');
  assert.equal(relay.line, 'It answers. Home server: relay.dojo-thessaloniki.gr.');
  // Not reached at its last try, after it answered once: faint, and it says it tries again.
  const down = waysNow({ ...ALL, relay: { ...ALL.relay, failed: 3000 } }, 0).ways[0];
  assert.equal(down.look, 'trying');
  assert.match(down.line, /cannot be reached now/);
  // No relay at all: dashed.
  assert.equal(waysNow(BARE, 0).ways[0].look, 'off');
  // Nostr on, but no relay of it reads now.
  assert.equal(waysNow({ ...ALL, nostr: { on: true, relays: 3, reading: 0 } }, 0).ways[1].look, 'trying');
  assert.equal(waysNow(ALL, 0).ways[1].figure, '3/4');
  // Nobody near: faint, not off, as it still looks.
  const alone = waysNow({ ...ALL, nearby: { ...ALL.nearby!, phones: 0, carried: 0 } }, 0).ways[2];
  assert.equal(alone.look, 'trying');
  assert.equal(alone.line, 'Looks for phones by Bluetooth, the same Wi-Fi. No phone with Erevos is near now.');
  // What it carries for others is said on the nearby card.
  assert.match(waysNow(ALL, 0).ways[2].line, /You carry 3 encrypted messages of others\.$/);
  // SMS: not the SMS app, or on for no one, is off.
  assert.equal(waysNow({ ...ALL, sms: { app: false, contacts: 2 } }, 0).ways[4].look, 'off');
  assert.equal(waysNow({ ...ALL, sms: { app: true, contacts: 0 } }, 0).ways[4].look, 'off');
  // Tor on and starting, then ready.
  assert.equal(waysNow({ ...ALL, tor: { way: 'messages', ready: false } }, 0).ways[5].look, 'trying');
  assert.equal(waysNow({ ...ALL, tor: { way: 'all', ready: true } }, 0).ways[5].line, 'Everything goes through Tor.');
});

test('the sentence on top names the ways that work, Tor aside, and what waits', async () => {
  await setLang('en');
  const shown = waysNow({ ...ALL, tor: { way: 'messages', ready: true } }, 2);
  assert.equal(shown.lead, 'Messages go out by Server, Nostr, Nearby and SMS.');
  assert.equal(shown.waiting, '2 of your messages wait to go.');
  assert.equal(waysNow(ALL, 1).waiting, '1 of your messages waits to go.');
  assert.equal(waysNow(ALL, 0).waiting, 'Nothing of yours waits to go.');
  assert.match(waysNow(BARE, 0).lead, /^Nothing takes messages now/);
});

test('in Greek, too', async () => {
  await setLang('el');
  const shown = waysNow(ALL, 2);
  assert.equal(shown.waiting, '2 μηνύματά σου περιμένουν να φύγουν.');
  assert.equal(shown.ways[2].figure, '1 τηλέφωνο');
  await setLang('en');
});

test('a relay shows by its host alone', () => {
  assert.equal(hostOf(' wss://relay.example:7879/read '), 'relay.example');
  assert.equal(hostOf('ws://192.168.1.2:7879'), '192.168.1.2');
});

test('what goes out now: everything as the server answers, only texts while it cannot be reached and another way takes them, or nothing', async () => {
  await setLang('en');
  // No server, or not asked yet in this run: not known.
  assert.equal(whatGoes(BARE), null);
  assert.equal(whatGoes({ ...ALL, relay: { ...ALL.relay, answered: 0, failed: 0 } }), null);
  assert.deepEqual(whatGoes(ALL), { goes: 'all', by: '' });
  // Not reached since it last answered: texts, by the ways that are up, in words.
  const down: WaysInput = { ...ALL, relay: { ...ALL.relay, failed: 3000 } };
  assert.deepEqual(whatGoes(down), { goes: 'texts', by: 'Nostr, Nearby and SMS' });
  assert.deepEqual(whatGoes({ ...down, nostr: null, nearby: null, sms: null, lora: { set: true, status: 'up', name: 'T114' } }), { goes: 'texts', by: 'LoRa' });
  // A way that is on but reaches no one takes nothing, and Tor is no way of its own.
  const nothing: WaysInput = { ...down, nostr: { on: true, relays: 4, reading: 0 }, nearby: { ...ALL.nearby!, phones: 0 }, sms: { app: true, contacts: 0 }, tor: { way: 'all', ready: true } };
  assert.deepEqual(whatGoes(nothing), { goes: 'none', by: '' });
  // Never answered in this run, only failed: the same.
  assert.deepEqual(whatGoes({ ...down, relay: { ...down.relay, answered: 0 } }), { goes: 'texts', by: 'Nostr, Nearby and SMS' });
});

test('the banner warns only once the server stayed out of reach a while, follows what goes from then on, and says for a while when everything goes again', () => {
  let banner = nextGoesBanner(NO_GOES_BANNER, 'all', 1000);
  assert.equal(banner.shown, null);
  // A moment's trouble shows nothing.
  banner = nextGoesBanner(banner, 'texts', 2000);
  assert.equal(banner.shown, null);
  assert.equal(goesBannerChanges(banner), 2000 + GOES_STEADY_MS);
  banner = nextGoesBanner(banner, 'all', 5000);
  assert.equal(banner.shown, null);
  assert.equal(goesBannerChanges(banner), null);
  // Out of reach long enough: it warns, counted from when it stopped answering.
  banner = nextGoesBanner(banner, 'texts', 10_000);
  banner = nextGoesBanner(banner, 'none', 10_000 + GOES_STEADY_MS - 1);
  assert.equal(banner.shown, null);
  banner = nextGoesBanner(banner, 'none', 10_000 + GOES_STEADY_MS);
  assert.deepEqual([banner.shown, banner.shownAt], ['none', 10_000 + GOES_STEADY_MS]);
  // From then on it follows what goes at once; read again the same, it is the same banner (one hidden stays hidden).
  banner = nextGoesBanner(banner, 'texts', 40_000);
  assert.deepEqual([banner.shown, banner.shownAt], ['texts', 40_000]);
  assert.equal(nextGoesBanner(banner, 'texts', 45_000).shownAt, 40_000);
  assert.equal(goesBannerChanges(banner), null);
  // The server answers: it says so, for a while, then nothing.
  banner = nextGoesBanner(banner, 'all', 50_000);
  assert.deepEqual([banner.shown, banner.shownAt], ['back', 50_000]);
  assert.equal(goesBannerChanges(banner), 50_000 + GOES_BACK_MS);
  assert.equal(nextGoesBanner(banner, 'all', 50_000 + GOES_BACK_MS - 1).shown, 'back');
  assert.equal(nextGoesBanner(banner, 'all', 50_000 + GOES_BACK_MS).shown, null);
  // Out of reach again meanwhile: that stays for its time, and it warns again only after a while.
  const again = nextGoesBanner(banner, 'texts', 52_000);
  assert.equal(again.shown, 'back');
  assert.equal(goesBannerChanges(again), 50_000 + GOES_BACK_MS);
  assert.equal(nextGoesBanner(again, 'texts', 50_000 + GOES_BACK_MS).shown, null);
  assert.equal(nextGoesBanner(again, 'texts', 52_000 + GOES_STEADY_MS).shown, 'texts');
  // Not known any more (the server taken away): nothing, and no "back" after it.
  const warned = nextGoesBanner(nextGoesBanner(banner, 'texts', 70_000), 'texts', 70_000 + GOES_STEADY_MS);
  assert.equal(warned.shown, 'texts');
  const gone = nextGoesBanner(warned, null, 95_000);
  assert.equal(gone.shown, null);
  assert.equal(nextGoesBanner(gone, 'all', 96_000).shown, null);
});

test('home shows the banner under the Ways line, only with a server: a tap opens Ways, and ✕ hides it until it says something else', () => {
  const home = read('../app/index.tsx');
  assert.match(home, /\{erevosOn && relay === 'ready' \? <GoesBanner input=\{waysRead\?\.input \?\? null\} \/> : null\}\s*<\/View>\s*\) : null;\s*const header = \(/);
  const banner = read('../components/goes-banner.tsx');
  assert.match(banner, /onPress=\{\(\) => router\.push\('\/ways'\)\}/);
  assert.match(banner, /accessibilityLiveRegion="polite"/);
  assert.match(banner, /onPress=\{\(\) => setHidden\(banner\.shownAt\)\}/);
  assert.match(banner, /if \(!banner\.shown \|\| banner\.shownAt === hidden\) return null;/);
  // It changes by itself as its time comes, with nothing read anew.
  assert.match(banner, /const at = goesBannerChanges\(banner\);\s*if \(at === null\) return;\s*const timer = setTimeout\(\(\) => setBanner\(\(was\) => nextGoesBanner\(was, goes, Date\.now\(\)\)\)/);
});
