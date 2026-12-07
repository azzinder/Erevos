// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Notifications while closed on Android, through the owner's UnifiedPush app (lib/web-push.ts,
// lib/push-flow.ts, modules/erevos-call PushApp.kt): each space that turns them on has a push
// address of its own, asked of the app for its relay's key with every slot registered, so the
// app's list says nothing of how many spaces there are; no relay is ever given another space's
// address; turned off, the relay forgets it and the registration stays; the panic button removes
// them all. And the Android side as written: no library, only pushes encrypted for a registration
// of ours are read, and the notices say no more than the web app's.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire, register } from 'node:module';
import { test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { fromBase64Url, randomBytes, toBase64Url } from '../lib/crypto';
import { setCurrentSpace } from '../lock/keys';
import { SLOTS } from '../lock/slots';
import { loadSpaceData, updateSpaceData, type Queue } from '../lock/space-data';

import { relayAt } from './push-relay-memory';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built);
if (coreReady) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the UnifiedPush checks: build the core first with node checks/build-core.mjs');
}

// The phone's push, with the call module as the UnifiedPush app below, and its relays, in memory.
const PUSH = new URL('../lib/web-push.ts', import.meta.url).href;
const FLOW = new URL('../lib/push-flow.ts', import.meta.url).href;
const RELAYS = new URL('./push-relay-memory.ts', import.meta.url).href;
const APP = 'data:text/javascript,export const callAudio = globalThis.__unifiedPushApp;';
const hooks = `export async function resolve(specifier, context, next) {
  if (context.parentURL === ${JSON.stringify(PUSH)} && specifier.endsWith('/modules/erevos-call')) return { url: ${JSON.stringify(APP)}, shortCircuit: true };
  if (context.parentURL === ${JSON.stringify(FLOW)} && specifier === './relay') return { url: ${JSON.stringify(RELAYS)}, shortCircuit: true };
  return next(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(hooks)}`);

// The UnifiedPush app, as PushApp.kt gives it to the app: a registration by instance, each with
// its own address and keys, all with the key of the relay that asked, made again when asked for a
// fresh one (the space keeps which key its address was made for).
type Registration = { endpoint: string; p256dh: string; auth: string; vapid: string };
const registrations = new Map<number, Registration>();
const asked: { slots: number; instance: number; vapid: string; fresh: boolean }[] = [];
let made = 0;
let installed: string | null = 'io.heckel.ntfy';
let forgotten = 0;
(globalThis as { __unifiedPushApp?: unknown }).__unifiedPushApp = {
  pushPick: async () => installed,
  pushAddress: async (slots: number, instance: number, vapid: string, fresh: boolean) => {
    asked.push({ slots, instance, vapid, fresh });
    for (let n = 0; n < slots; n++) {
      const had = registrations.get(n);
      if (had && !(n === instance && fresh)) continue;
      registrations.set(n, {
        endpoint: `https://ntfy.example.org/up${++made}?up=1`,
        p256dh: toBase64Url(randomBytes(65)),
        auth: toBase64Url(randomBytes(16)),
        vapid,
      });
    }
    const { endpoint, p256dh, auth } = registrations.get(instance)!;
    return { endpoint, p256dh, auth };
  },
  pushKept: (instance: number) => {
    const kept = registrations.get(instance);
    return kept ? { endpoint: kept.endpoint, p256dh: kept.p256dh, auth: kept.auth } : null;
  },
  pushForgetAll: () => {
    forgotten++;
    registrations.clear();
  },
  // Another app picked (#122): the registrations with the old one go, as PushApp.choose does.
  pushChosen: () => installed,
  pushApps: () => [
    { id: 'io.heckel.ntfy', name: 'ntfy' },
    { id: 'org.unifiedpush.distributor.nextpush', name: 'NextPush' },
  ],
  pushChange: async () => {
    if (picked === '' || picked === installed) return '';
    installed = picked;
    registrations.clear();
    return picked;
  },
};
let picked = '';

const { PUSH_AVAILABLE, changePushApp, forgetPushApp, healPush, keepPush, pushAppsNow, turnOffPush, turnOnPush } = await import('../lib/web-push');

/** A space, with its own relay, or the one at `url`, and its queue. */
async function space(number: number, url = `wss://relay-${number}.example`) {
  const key = randomBytes(32);
  const queue: Queue = { recipientHex: `${number}`.repeat(48), senderHex: `${(number + 1) % 10}`.repeat(48) };
  await updateSpaceData(number, key, { url, ownQueue: queue });
  return {
    number,
    key,
    queue,
    open: () => setCurrentSpace(number, key),
    own: { url },
    relay: relayAt(url),
    data: () => loadSpaceData(number, key),
    given: () => relayAt(url).everFor.get(queue.recipientHex) ?? new Set<string>(),
  };
}

test('with no UnifiedPush app on the phone, or none chosen, they stay off and no relay is told', { skip: !coreReady }, async () => {
  assert.equal(PUSH_AVAILABLE, true);
  const five = await space(5);
  five.open();
  installed = null;
  assert.match((await turnOnPush())!, /UnifiedPush/);
  installed = '';
  assert.match((await turnOnPush())!, /No app was chosen/);
  installed = 'io.heckel.ntfy';
  assert.equal((await five.data()).push, false);
  assert.equal(five.given().size, 0);
  assert.equal(asked.length, 0);
});

test('each space that turns them on has its own address, for its relay key, with every slot registered', { skip: !coreReady }, async () => {
  const one = await space(1, 'wss://relay-shared.example');
  const two = await space(2, 'wss://relay-shared.example');
  const six = await space(6);
  for (const s of [one, two, six]) {
    s.open();
    assert.equal(await turnOnPush(), null);
    assert.equal((await s.data()).push, true);
    const last = asked[asked.length - 1];
    assert.equal(last.instance, s.number);
    assert.equal(last.slots, Math.max(SLOTS, s.number + 1));
    assert.deepEqual(fromBase64Url(last.vapid), s.relay.key);
  }
  // Every slot up to the highest space has a registration, used or not, each with the key of the
  // relay of the space that asked as it was registered: the slots there are with the first's, the
  // ones the seventh space added with its.
  assert.deepEqual([...registrations.keys()].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6]);
  const shared = toBase64Url(one.relay.key);
  for (let n = 0; n <= 6; n++) assert.equal(registrations.get(n)!.vapid, n < SLOTS ? shared : toBase64Url(six.relay.key), `slot ${n}`);
  // Which key a space's address was made for is in its own encrypted data only.
  assert.equal((await one.data()).pushVapid, shared);
  const addresses = [one, two, six].map((s) => registrations.get(s.number)!.endpoint);
  assert.equal(new Set(addresses).size, 3);
  [one, two, six].forEach((s, i) => assert.equal(s.relay.queues.get(s.queue.recipientHex), addresses[i]));
  // The relay both spaces use never saw one address for both.
  assert.deepEqual([...one.given()].filter((e) => two.given().has(e)), []);
  // Opened again, each keeps its address: the app is asked, and gives the same.
  const before = made;
  for (const s of [one, two, six]) {
    s.open();
    await keepPush(s.own, s.queue);
    assert.equal(s.relay.queues.get(s.queue.recipientHex), registrations.get(s.number)!.endpoint);
  }
  assert.equal(made, before);
  // An address the space made for another relay key is asked for again, fresh.
  await updateSpaceData(1, one.key, { pushVapid: toBase64Url(randomBytes(65)) });
  one.open();
  const was = registrations.get(1)!.endpoint;
  const from = asked.length;
  assert.equal(await turnOnPush(), null);
  assert.ok(asked.slice(from).some((a) => a.instance === 1 && a.fresh));
  assert.notEqual(registrations.get(1)!.endpoint, was);
  assert.equal((await one.data()).pushVapid, toBase64Url(one.relay.key));
});

test('turned off, the relay forgets the address and the registration stays; the panic button removes them all', { skip: !coreReady }, async () => {
  const seven = await space(7);
  seven.open();
  assert.equal(await turnOnPush(), null);
  const address = registrations.get(7)!.endpoint;
  const count = registrations.size;
  await turnOffPush();
  assert.equal((await seven.data()).push, false);
  assert.equal(seven.relay.queues.has(seven.queue.recipientHex), false);
  assert.equal(registrations.size, count);
  assert.equal(registrations.get(7)!.endpoint, address);
  forgetPushApp();
  assert.equal(forgotten, 1);
  assert.equal(registrations.size, 0);
});

test('another UnifiedPush app: the open space gives its server the new address at once, every slot registers again, another space moves as it opens', { skip: !coreReady }, async () => {
  const eight = await space(8);
  const nine = await space(9);
  nine.open();
  assert.equal(await turnOnPush(), null);
  eight.open();
  assert.equal(await turnOnPush(), null);
  const old = { eight: registrations.get(8)!.endpoint, nine: registrations.get(9)!.endpoint };
  assert.deepEqual(pushAppsNow(), { apps: [{ id: 'io.heckel.ntfy', name: 'ntfy' }, { id: 'org.unifiedpush.distributor.nextpush', name: 'NextPush' }], chosen: 'ntfy' });
  // Went back, or the same one: nothing changes.
  picked = '';
  assert.deepEqual(await changePushApp(), { changed: false, problem: null });
  assert.equal(registrations.get(8)!.endpoint, old.eight);
  picked = 'org.unifiedpush.distributor.nextpush';
  assert.deepEqual(await changePushApp(), { changed: true, problem: null });
  assert.equal(pushAppsNow().chosen, 'NextPush');
  const now = registrations.get(8)!.endpoint;
  assert.notEqual(now, old.eight);
  assert.equal(eight.relay.queues.get(eight.queue.recipientHex), now, 'its server has the new address');
  for (let n = 0; n < Math.max(SLOTS, 9); n++) assert.ok(registrations.has(n), `slot ${n} registered again`);
  // The other space's server still has the old one until it opens; then it is told.
  assert.equal(nine.relay.queues.get(nine.queue.recipientHex), old.nine);
  nine.open();
  await healPush();
  assert.equal(nine.relay.queues.get(nine.queue.recipientHex), registrations.get(9)!.endpoint);
  assert.notEqual(registrations.get(9)!.endpoint, old.nine);
  installed = 'io.heckel.ntfy';
  picked = '';
});

const CALL = new URL('../modules/erevos-call/android/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, CALL), 'utf8');
const KOTLIN = 'src/main/java/expo/modules/erevoscall/';

test('the Android side speaks UnifiedPush itself, with no library', () => {
  const gradle = read('build.gradle');
  assert.doesNotMatch(gradle, /unifiedpush|tink|protobuf/i);
  const manifest = read('src/main/AndroidManifest.xml');
  assert.match(manifest, /<receiver android:name="expo\.modules\.erevoscall\.PushReceiver" android:exported="true">/);
  for (const action of ['MESSAGE', 'UNREGISTERED', 'NEW_ENDPOINT', 'REGISTRATION_FAILED']) {
    assert.match(manifest, new RegExp(`org\\.unifiedpush\\.android\\.connector\\.${action}"`));
  }
  assert.match(manifest, /org\.unifiedpush\.android\.distributor\.REGISTER/);
});

test('only pushes encrypted for a registration of ours are read, and every slot is registered', () => {
  const app = read(`${KOTLIN}PushApp.kt`);
  // What carries no token of ours is dropped first.
  assert.match(app, /val instance = instanceOf\(context, token\) \?: return/);
  // A push that does not open with the registration's keys is no push of ours: never read as plain.
  assert.match(app, /val said = body\?\.let \{ WebPushOpen\.open\(keys, it\) \} \?: return/);
  assert.match(app, /for \(n in 0 until slots\.coerceIn\(instance \+ 1, MOST\)\)/);
  // Every slot is registered with the key the space gave: none tells a used slot from another,
  // and no relay key is kept outside the space's own data.
  assert.match(app, /putExtra\(EXTRA_VAPID, vapid\)/);
  assert.doesNotMatch(app, /"vapid\./);
  assert.match(app, /if \(kept != null && !fresh\) return kept/);
  // Only https addresses are kept.
  assert.match(app, /if \(!endpoint\.startsWith\("https:\/\/"\)/);
  const open = read(`${KOTLIN}WebPushOpen.kt`);
  assert.match(open, /catch \(e: GeneralSecurityException\) \{\s+null/);
});

test('the notices say no more than the web app\'s, and nothing while a space is open', () => {
  const notices = read(`${KOTLIN}Notices.kt`);
  for (const name of ['pushedCall', 'pushedMessages']) {
    const body = notices.slice(notices.indexOf(`fun ${name}(`), notices.indexOf('.build()\n    manager(context).notify(PUSHED', notices.indexOf(`fun ${name}(`)));
    assert.match(body, /setVisibility\(Notification\.VISIBILITY_PRIVATE\)/, name);
    assert.match(body, /setPublicVersion\(locked\)/, name);
    assert.doesNotMatch(body, /setFullScreenIntent/, name);
  }
  const shown = read(`${KOTLIN}PushNotices.kt`);
  assert.match(shown, /if \(spaceOpen\(\)\) \{/);
  assert.match(shown, /inFront \|\| \(ReceiveService\.forSpace\(\) && !locked\)/);
});
