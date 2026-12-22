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
  nearby: { phones: 1, bluetooth: true, lan: true, direct: false, carried: 3, near: [] },
  lora: { set: false, status: 'off', name: '' },
  sms: { app: true, on: ['Anna', 'Ben'], noNumber: [] },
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
  assert.equal(waysNow({ ...ALL, sms: { app: false, on: ['Anna', 'Ben'], noNumber: [] } }, 0).ways[4].look, 'off');
  assert.equal(waysNow({ ...ALL, sms: { app: true, on: [], noNumber: [] } }, 0).ways[4].look, 'off');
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

test('the phones nearby name the contacts near now, and SMS those it is ready for and those it cannot reach', async () => {
  await setLang('en');
  const nearbyOf = (near: string[]) => waysNow({ ...ALL, nearby: { ...ALL.nearby!, phones: 2, near } }, 0).ways[2];
  assert.equal(nearbyOf([]).who, '');
  assert.equal(nearbyOf(['Anna']).who, 'Near now: Anna.');
  assert.equal(nearbyOf(['Anna', 'Ben', 'Chris', 'Dora']).who, 'Near now: Anna, Ben, Chris and Dora.');
  // More than four: three, and how many more.
  assert.equal(nearbyOf(['Anna', 'Ben', 'Chris', 'Dora', 'Eli', 'Fay']).who, 'Near now: Anna, Ben, Chris and 3 more.');
  // Counted as phones still, those not among the space's contacts too.
  assert.equal(nearbyOf(['Anna']).figure, '2 phones');
  const smsOf = (sms: NonNullable<WaysInput['sms']>) => waysNow({ ...ALL, sms }, 0).ways[4];
  assert.equal(smsOf({ app: true, on: ['Anna'], noNumber: [] }).who, 'Ready for Anna. Their phone needs Erevos as its SMS app too.');
  assert.equal(smsOf({ app: true, on: ['Anna', 'Ben'], noNumber: [] }).who, 'Ready for Anna and Ben. Their phones need Erevos as their SMS app too.');
  assert.equal(smsOf({ app: true, on: ['Anna', 'Ben'], noNumber: [] }).figure, '2 contacts');
  const missing = smsOf({ app: true, on: ['Anna'], noNumber: ['Chris'] });
  assert.equal(missing.who, 'Ready for Anna. Their phone needs Erevos as its SMS app too. No number linked for Chris, so SMS does not reach them. Link one from an SMS conversation with their number, or ask them to give it, under Settings → SMS when nothing else works.');
  assert.equal(missing.look, 'up');
  // On, but for no one with a number: off, and it says why.
  const none = smsOf({ app: true, on: [], noNumber: ['Chris'] });
  assert.deepEqual([none.look, none.line, none.who], ['off', 'No number linked for Chris, so SMS does not reach them. Link one from an SMS conversation with their number, or ask them to give it, under Settings → SMS when nothing else works.', '']);
  // Not the SMS app: no names, as nothing goes.
  assert.equal(smsOf({ app: false, on: ['Anna'], noNumber: ['Chris'] }).who, '');
  // The other ways name no one.
  assert.deepEqual(waysNow(ALL, 0).ways.filter((way) => way.id !== 'sms').map((way) => way.who), ['', '', '', '', '']);
});

test('in a word first: sending, connecting, waiting or no connection', async () => {
  await setLang('en');
  const wordOf = (input: WaysInput) => {
    const shown = waysNow(input, 0);
    return [shown.state, shown.word];
  };
  assert.deepEqual(wordOf(ALL), ['sends', 'Sending']);
  // The server not asked yet in this run, nor anything else up: connecting, not waiting.
  const asked = { ...BARE, relay: { ...ALL.relay, answered: 0, failed: 0 } };
  assert.deepEqual(wordOf(asked), ['starts', 'Connecting…']);
  // Tor starting: connecting too, though the server could not be reached through it yet.
  const down: WaysInput = { ...BARE, relay: { ...ALL.relay, failed: 3000 } };
  assert.deepEqual(wordOf({ ...down, tor: { way: 'all', ready: false } }), ['starts', 'Connecting…']);
  // The server out of reach, nothing else up: waiting.
  assert.deepEqual(wordOf(down), ['waits', 'Waiting']);
  assert.deepEqual(wordOf({ ...down, tor: { way: 'all', ready: true } }), ['waits', 'Waiting']);
  // Nothing on at all.
  assert.deepEqual(wordOf(BARE), ['none', 'No connection']);
  // Another way up while the server is out of reach: sending.
  assert.deepEqual(wordOf({ ...down, nostr: { on: true, relays: 2, reading: 1 } }), ['sends', 'Sending']);
});

test('what to do first: set a server while nothing goes, check the internet when it does not answer, make Erevos the SMS app when SMS is on', async () => {
  await setLang('en');
  const firstOf = (input: WaysInput) => waysNow(input, 0).first;
  // No server and nothing else up.
  assert.deepEqual(firstOf(BARE), { text: 'Set a server, so that messages go to contacts far away too.', button: 'Set a server', href: '/chat?setup=relay' });
  // No server on purpose, with Nostr taking messages: nothing to do.
  assert.equal(firstOf({ ...BARE, nostr: { on: true, relays: 2, reading: 2 } }), null);
  // Out of reach: what to check, whatever else takes texts meanwhile.
  const down: WaysInput = { ...ALL, relay: { ...ALL.relay, failed: 3000 } };
  assert.deepEqual(firstOf(down), {
    text: 'The server does not answer. Check that the phone has internet; if it has, the server may be down for a while. Erevos tries again by itself.',
    button: 'Server settings',
    href: '/chat?setup=relay',
  });
  // Not while Tor starts, nor while it answers, nor before it was asked.
  assert.equal(firstOf({ ...down, tor: { way: 'messages', ready: false } }), null);
  assert.equal(firstOf(ALL), null);
  assert.equal(firstOf({ ...ALL, relay: { ...ALL.relay, answered: 0, failed: 0 } }), null);
  // SMS on, for contacts with a number or without, while Erevos is not the SMS app.
  const sms = { text: 'SMS is turned on, but Erevos is not the SMS app, so nothing goes by SMS.', button: 'Make Erevos the SMS app', href: '/sms-settings' };
  assert.deepEqual(firstOf({ ...ALL, sms: { app: false, on: ['Anna'], noNumber: [] } }), sms);
  assert.deepEqual(firstOf({ ...ALL, sms: { app: false, on: [], noNumber: ['Chris'] } }), sms);
  assert.deepEqual(firstOf({ ...BARE, nostr: { on: true, relays: 2, reading: 2 }, sms: { app: false, on: ['Anna'], noNumber: [] } }), sms);
  // Off for every contact: Erevos need not be the SMS app.
  assert.equal(firstOf({ ...ALL, sms: { app: false, on: [], noNumber: [] } }), null);
  // The server first.
  assert.equal(firstOf({ ...down, sms: { app: false, on: ['Anna'], noNumber: [] } })?.button, 'Server settings');
});

test('the words and steps in Greek', async () => {
  await setLang('el');
  assert.equal(waysNow(ALL, 0).word, 'Στέλνει');
  assert.equal(waysNow(BARE, 0).word, 'Χωρίς σύνδεση');
  assert.equal(waysNow({ ...BARE, relay: { ...ALL.relay, failed: 3000 } }, 0).word, 'Σε αναμονή');
  assert.equal(waysNow({ ...ALL, nearby: { ...ALL.nearby!, near: ['Άννα', 'Βασίλης'] } }, 0).ways[2].who, 'Κοντά τώρα: Άννα και Βασίλης.');
  assert.equal(waysNow({ ...ALL, sms: { app: true, on: ['Άννα'], noNumber: [] } }, 0).ways[4].who, 'Έτοιμο για: Άννα. Και το κινητό της επαφής χρειάζεται το Erevos ως εφαρμογή SMS.');
  assert.equal(waysNow(BARE, 0).first?.button, 'Όρισε server');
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
  const nothing: WaysInput = { ...down, nostr: { on: true, relays: 4, reading: 0 }, nearby: { ...ALL.nearby!, phones: 0 }, sms: { app: true, on: [], noNumber: ['Anna'] }, tor: { way: 'all', ready: true } };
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

test('the Ways screen says the word first, then what to do first with its button; each card names whom it reaches; home says the word after Ways', () => {
  const screen = read('../app/ways.tsx');
  assert.match(screen, /<Text variant="heading" color=\{wordColor\}>\s*\{shown\.word\}/);
  assert.match(screen, /const first = read \? shown\.first : null;/);
  assert.match(screen, /<Button title=\{first\.button\} compact onPress=\{\(\) => router\.push\(first\.href\)\}/);
  assert.match(screen, /\{way\.who \? <Text variant="caption">\{way\.who\}<\/Text> : null\}/);
  const home = read('../app/index.tsx');
  assert.match(home, /\{waysRead \? \(\s*<Text variant="caption" color=\{stateColor\(waysShown\.state, colors\)\}[^>]*>\s*\{`· \$\{waysShown\.word\}`\}/);
  // Only the space's contacts are named: never a hidden place's, nor a request.
  const reads = read('../lib/ways-read.ts');
  assert.match(reads, /const chats = await spaceChats\(\);\s*const contacts = chats\.e2e\.contacts\(\)\.filter\(\(contact\) => !contact\.request\);/);
});

test('the Ways line on home never runs past a narrow screen: what waits goes under the word, with the chevron, and a long text goes on in the next line', () => {
  const home = read('../app/index.tsx');
  // The line wraps, and is never wider than its row.
  assert.match(home, /accessibilityLabel=\{waysLabel\}\s*style=\{\(\{ pressed \}\) => \[styles\.status, styles\.statusWraps, pressed && styles\.pressed\]\}/);
  assert.match(home, /status: \{\s*flexDirection: 'row',\s*maxWidth: '100%',/);
  assert.match(home, /statusWraps: \{\s*flexWrap: 'wrap',\s*rowGap: 2,\s*\},/);
  // Two parts, each kept together, their texts free to go on in a next line.
  assert.match(home, /statusPart: \{\s*flexDirection: 'row',\s*alignItems: 'center',\s*gap: space\.sm,\s*flexShrink: 1,\s*\},/);
  assert.match(home, /statusText: \{\s*fontSize: 12,\s*flexShrink: 1,\s*\},/);
  const line = home.slice(home.indexOf('accessibilityLabel={waysLabel}'), home.indexOf("relay === 'unknown' ? ("));
  assert.equal(line.split('<View style={styles.statusPart}>').length - 1, 2);
  // The chevron ends the last part: the word's when nothing waits, else that of what waits; never alone on a line.
  assert.match(line, /\{waysWaiting > 0 \? null : <ChevronIcon color=\{colors\.textFaint\} size=\{12\} \/>\}\s*<\/View>/);
  assert.match(line, /\{plural\(waysWaiting, '· \{n\} waits to go', '· \{n\} wait to go'\)\}\s*<\/Text>\s*<ChevronIcon color=\{colors\.textFaint\} size=\{12\} \/>\s*<\/View>/);
  assert.equal(line.split('<ChevronIcon').length - 1, 2);
});

test('home shows the banner under the Ways line, only with a server: a tap opens Ways, and ✕ hides it until it says something else', () => {
  const home = read('../app/index.tsx');
  assert.match(home, /\{erevosOn && relay === 'ready' \? <GoesBanner input=\{waysRead\?\.input \?\? null\} \/> : null\}\s*(\{\/\*[^]*?\*\/\}\s*(<DamagedBanner \/>\s*)?\{linkedRole\(\) !== 'linked' \? <BackupBanner \/> : null\}\s*)?<\/View>\s*\) : null;\s*const header = \(/);
  const banner = read('../components/goes-banner.tsx');
  assert.match(banner, /onPress=\{\(\) => router\.push\('\/ways'\)\}/);
  assert.match(banner, /accessibilityLiveRegion="polite"/);
  assert.match(banner, /onPress=\{\(\) => setHidden\(banner\.shownAt\)\}/);
  assert.match(banner, /if \(!banner\.shown \|\| banner\.shownAt === hidden\) return null;/);
  // It changes by itself as its time comes, with nothing read anew.
  assert.match(banner, /const at = goesBannerChanges\(banner\);\s*if \(at === null\) return;\s*const timer = setTimeout\(\(\) => setBanner\(\(was\) => nextGoesBanner\(was, goes, Date\.now\(\)\)\)/);
});

test('Wi-Fi Direct is off unless the person turned it on, on every phone', () => {
  const links = read('../lib/nearby-links.ts');
  assert.match(links, /direct: direct === 'on', aware:/);
  assert.doesNotMatch(links, /direct !== 'off'/);
});
