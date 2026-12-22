// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The phone and the computer as one Erevos (#135): the computer's first screen leads to linking,
// the phone's yes chooses the Collection and the SMS too, a hidden place gets its queue by itself,
// and the computer shows the messages coming, what is the same on both and a phone gone quiet.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the computer starts at linking to the phone', () => {
  const setup = read('components/setup.tsx');
  assert.match(setup, /SHELL === 'electron'/);
  assert.match(setup, /t\('I already have \{app\} on my phone', \{ app: editionName\(\) \}\)/);
  assert.match(setup, /linkPhone: true/);
});

test('what goes too is chosen on the phone, for the space only, and turned on once linked', () => {
  const screen = read('app/devices.tsx');
  const also = screen.slice(screen.indexOf('  async function alsoOn()'), screen.indexOf('  const link = () =>'));
  assert.ok(also.includes('if (place) return;'));
  // As chosen, on or off, and only where it differs.
  assert.ok(also.includes("if (was !== chosen.collection) await setCollectionOption({ holder: 'space', space: at, key }, 'devices', chosen.collection)"));
  assert.ok(also.includes('if (sms && sms.devices !== chosen.sms)') && also.includes('smsDevicesChanged()'));
  // With a device linked already, the chips start as the space has it (FABLE! φ1β).
  assert.match(also, /if \(place \|\| !anyLinked\) return;/);
  // The full code: not as Link is tapped, but once the computer shows as linked since then (φ1γ).
  const link = screen.slice(screen.indexOf('  const link = () =>'), screen.indexOf('  function unlink('));
  assert.ok(link.indexOf('alsoWaits.current = Date.now();') < link.indexOf('await links.link('));
  assert.ok(!link.includes('alsoOn'));
  assert.match(screen, /if \(waits && l\.role\(\) === 'primary' && l\.devices\(\)\.some\(\(d\) => d\.linked && d\.since >= waits\)\) \{/);
  // The short code: after the computer answered.
  assert.match(screen, /linked=\{alsoOn\}/);
  // Bringing again never calls it (φ1α).
  const again = screen.slice(screen.indexOf('  const bringAgain = '), screen.indexOf('  function sendAccounts('));
  assert.ok(!again.includes('alsoOn'));
  const quick = read('components/quick-link.tsx');
  assert.ok(quick.indexOf('await finished;') < quick.indexOf('await linked?.();'));
  // Not offered in a hidden place, nor when bringing again.
  assert.match(screen, /!place && !again && modules\.has\('collection'\)/);
  assert.match(screen, /!place && !again && modules\.has\('sms'\)/);
});

test('a hidden place on the computer gets its own queue as it links, with nothing to type', () => {
  const screen = read('app/devices.tsx');
  const show = screen.slice(screen.indexOf('  const showCode = () =>'), screen.indexOf('  async function signedIn('));
  assert.ok(!show.includes('throw new Error(t(\'These hidden chats have no server queue yet'));
  assert.ok(show.includes('if (place && !hasQueue) {'));
  assert.ok(show.includes('await createQueue(target)'));
  assert.ok(show.includes('await updateHiddenData(place.space, place.pocket, place.key,'));
});

test('the computer shows the messages coming and a phone gone quiet', () => {
  const screen0 = read('app/devices.tsx');
  const devices = read('lib/devices.ts');
  const coming = devices.slice(devices.indexOf('  coming(): '), devices.indexOf('  devices(): DeviceInfo[]'));
  assert.ok(coming.includes('if (!this.data.primary || !this.data.came) return null;'));
  assert.ok(coming.includes('this.data.came.last && this.data.packs.length === 0'));
  // Counted as the packs are taken; a pack after the last starts anew; gone when unlinked.
  assert.match(devices, /const took = await this\.putIn\(entries\);/);
  assert.match(devices, /const came: Came = this\.data\.came && !this\.data\.came\.last \? this\.data\.came : \{ n: 0, last: false,/);
  // What did not come is said, with how to bring it again (checks/history-gaps.check.ts).
  assert.ok(coming.includes('lost: (this.data.came.lost?.length ?? 0) > 0'));
  assert.match(screen0, /t\('Some older messages did not come'\)/);
  assert.match(devices, /brought: undefined, came: undefined,/);
  // The phone answers each beat, and the device's screen hears it (FABLE! φ2); the card waits longer than a beat.
  const beat = devices.slice(devices.indexOf("      case 'beat': {"), devices.indexOf("      case 'can': {"));
  // It is also asked whether it has all (My devices, 12-13): `p`, the next ask's number, only while
  // not said for all sealed so far; else a plain `here`, which still says the phone is on.
  assert.ok(beat.includes("this.say((p) => (p.after || !p.probe || p.had !== p.probe ? { k: 'here', p: (p.probe ?? 0) + 1 } : { k: 'here' }), peer.id)"));
  assert.match(devices, /case 'here':\n\s+\/\/ The phone answering a beat[\s\S]{0,600}?this\.announce\(\);/);
  const every = Number(/const BEAT_EVERY = (\d+) \* 60_000;/.exec(devices)![1]);
  const screen = read('app/devices.tsx');
  const quietMin = Number(/const PHONE_QUIET = (\d+) \* 60_000;/.exec(screen)![1]);
  assert.ok(quietMin > every);
  assert.match(screen, /const quiet = !!phone && now - phone\.heard > PHONE_QUIET;/);
  assert.match(screen, /t\('Bringing over your messages…'\)/);
  assert.match(screen, /t\('What is the same on this device'\)/);
});
