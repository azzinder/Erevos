// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { loadCurrentSpaceData, loadSpaceData, updateSpaceData } from '../lock/space-data';

import { randomBytes } from './crypto';
import { WEB_APP } from './integrity';
import { pushFlow, type Mine } from './push-flow';
import { useForMoves } from './queue-move';
import { toHex, type PushKeys } from './relay';
import { t } from './i18n';

// Notifications for the web app while it is closed (an iPhone stops it as soon as it leaves the
// screen). The browser makes a push address for the relay's key, which the relay is given and told
// to forget as lib/push-flow.ts says; the relay pushes to it whenever a message comes into the
// space's queue (crates/erevos-relay/src/push.rs), with the browser's keys for it, so a relay that
// counts puts in each push how many messages came, encrypted for the browser, and the service
// worker shows "3 new messages" (pwa/sw.js); from an older relay the push is empty, and the notice
// says "New message", or "New messages" once more came since Erevos was last open. The push goes
// through the browser's push service (Apple's on an iPhone), which sees when a message comes, never
// what, how many or from whom.
//
// Each space has a push address of its own. A browser has one for each registration of a service
// worker, so a space that turns notifications on registers the app's worker again (pwa/sw.js) for a
// scope of its own, under PUSH_SCOPE with a random name kept in its encrypted data (pushScope),
// where the worker only shows notices. No relay is ever given the address another space gave its
// relay, so the address does not tie spaces together. The browser lists each registration: whoever
// can see its settings can count the spaces with notifications on. Turned off, the space's
// registration goes. A space whose notifications were on before has the browser's first address,
// which other spaces may share: it makes its own as it opens, and that one is never given again.

const supported = typeof window !== 'undefined' && 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator;

export const PUSH_AVAILABLE = WEB_APP && supported;

function same(a: ArrayBuffer | null | undefined, b: Uint8Array): boolean {
  if (!a || a.byteLength !== b.length) return false;
  const bytes = new Uint8Array(a);
  return bytes.every((byte, i) => byte === b[i]);
}

const PUSH_SCOPE = '/__erevos/push/';
const scopeOf = (name: string) => new URL(`${PUSH_SCOPE}${name}/`, location.origin).href;

/** The registration of the space's notices, by the name it keeps (pushScope), if there is one. */
async function spaceRegistration(name: string): Promise<ServiceWorkerRegistration | null> {
  if (!name) return null;
  const found = await navigator.serviceWorker.getRegistration(scopeOf(name));
  // One for a wider scope, the app's, is not the space's.
  return found?.scope === scopeOf(name) ? found : null;
}

// How long a new registration's worker is waited for, in milliseconds.
const STARTS_WITHIN = 30_000;

/** The registration once its worker is active: the browser makes a push address only then. */
function started(registration: ServiceWorkerRegistration): Promise<ServiceWorkerRegistration> {
  if (registration.active) return Promise.resolve(registration);
  const worker = registration.installing ?? registration.waiting;
  const failed = () => new Error('The service worker for notifications did not start.');
  if (!worker) return Promise.reject(failed());
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const changed = () => {
      if (worker.state === 'activated') done();
      else if (worker.state === 'redundant') done(failed());
    };
    const done = (error?: Error) => {
      clearTimeout(timer);
      worker.removeEventListener('statechange', changed);
      if (error) reject(error);
      else resolve(registration);
    };
    timer = setTimeout(() => done(failed()), STARTS_WITHIN);
    worker.addEventListener('statechange', changed);
    changed();
  });
}

/** The space's registration for its notices, registered if it has none, with a new name. */
async function ownRegistration(mine: Mine): Promise<ServiceWorkerRegistration> {
  let name = (await loadSpaceData(mine.space, mine.key)).pushScope;
  const found = await spaceRegistration(name);
  if (found) return started(found);
  if (!name) {
    name = toHex(randomBytes(16));
    await updateSpaceData(mine.space, mine.key, { pushScope: name });
  }
  return started(await navigator.serviceWorker.register('/sw.js', { scope: scopeOf(name), updateViaCache: 'none' }));
}

/** The space's registration goes, its push address with it: the push service then takes nothing for it, and the browser no longer lists it. */
async function dropRegistration(name: string): Promise<void> {
  const registration = await spaceRegistration(name);
  await (await registration?.pushManager.getSubscription())?.unsubscribe();
  await registration?.unregister();
}

/** The space's push address for `key`, made if there is none, it was made for another key, or it is `gone`. */
async function subscription(mine: Mine, key: Uint8Array, gone = false): Promise<PushSubscription> {
  const registration = await ownRegistration(mine);
  const kept = await registration.pushManager.getSubscription();
  if (kept && !gone && same(kept.options.applicationServerKey, key)) return kept;
  if (kept) await kept.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: new Uint8Array(key) });
}

// The keys the pushes are encrypted for, if this browser opens the encryption a relay uses (RFC 8291).
function keysOf(sub: PushSubscription): PushKeys | undefined {
  const encodings = (PushManager as { supportedContentEncodings?: readonly string[] }).supportedContentEncodings;
  if (encodings && !encodings.includes('aes128gcm')) return undefined;
  const p256dh = sub.getKey('p256dh');
  const auth = sub.getKey('auth');
  if (p256dh?.byteLength !== 65 || auth?.byteLength !== 16) return undefined;
  return { p256dh: new Uint8Array(p256dh), auth: new Uint8Array(auth) };
}


// The push addresses as this browser makes them, for lib/push-flow.ts.
const flow = pushFlow({
  available: PUSH_AVAILABLE,
  allowed: () => Notification.permission === 'granted',
  async subscribe(mine, key, gone) {
    const sub = await subscription(mine, key, gone);
    return { endpoint: sub.endpoint, keys: keysOf(sub) };
  },
  async current(mine) {
    const registration = await spaceRegistration((await loadSpaceData(mine.space, mine.key)).pushScope);
    const sub = registration ? await registration.pushManager.getSubscription() : null;
    return sub ? { endpoint: sub.endpoint, keys: keysOf(sub) } : null;
  },
  // The space's registration goes, and the name it kept: turned off, or never on.
  async drop(mine) {
    const name = (await loadSpaceData(mine.space, mine.key)).pushScope;
    await updateSpaceData(mine.space, mine.key, { pushScope: '' });
    await dropRegistration(name);
  },
});

/** Whether notifications are on for the open space, and allowed: the number on Erevos's icon is for such a space only (lib/push-notice.web.ts). */
export const notificationsOn = flow.pushOn;

/** Whether the browser lets Erevos show notifications: it may have been refused since they were turned on. */
export const pushAllowed = () => !PUSH_AVAILABLE || Notification.permission === 'granted';

/** Turns notifications on for the open space. Call it straight from a tap: Safari asks for the
 *  permission only then. Says what went wrong, or null. */
export async function turnOnPush(): Promise<string | null> {
  if (!PUSH_AVAILABLE) return t('This browser cannot show notifications for a closed web app. On an iPhone, add Erevos to the home screen first.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return t('Notifications are not allowed for Erevos. Allow them in the settings of this browser or phone.');
  return flow.turnOn();
}

export const { turnOff: turnOffPush, keepPush, addPush, healPush, dropPush, checkPush } = flow;

/** Whether the open space's own push address is kept by the browser, as its relay was given it: null when that cannot be told. */
export async function pushSubscribed(): Promise<boolean | null> {
  if (!PUSH_AVAILABLE) return null;
  try {
    const registration = await spaceRegistration((await loadCurrentSpaceData()).pushScope);
    return registration ? (await registration.pushManager.getSubscription()) !== null : false;
  } catch {
    return null;
  }
}

/** The panic button's end of them: lib/panic.ts unsubscribes the browser itself (stopWebPush). */
export function forgetPushApp(): void {}

/** The UnifiedPush app is Android's only: the browser brings them here. */
export function pushAppsNow(): { apps: { id: string; name: string }[]; chosen: string | null } {
  return { apps: [], chosen: null };
}

export async function changePushApp(): Promise<{ changed: boolean; problem: string | null }> {
  return { changed: false, problem: null };
}

/** Erevos is open again: the spaces' workers close the notices they showed (pwa/sw.js, 'close'). */
export async function closeSpaceNotices(): Promise<void> {
  if (!PUSH_AVAILABLE) return;
  const registrations = await navigator.serviceWorker.getRegistrations().catch(() => []);
  for (const registration of registrations) {
    if (new URL(registration.scope).pathname.startsWith(PUSH_SCOPE)) registration.active?.postMessage({ erevos: 'close' });
  }
}

useForMoves({ push: { keep: keepPush, drop: dropPush, add: addPush } });
