// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { currentSpace } from '../lock/keys';
import { SLOTS } from '../lock/slots';
import { loadSpaceData, updateSpaceData } from '../lock/space-data';
import { callAudio, type PushAddress } from '../modules/erevos-call';

import { fromBase64Url, toBase64Url } from './crypto';
import { pushFlow, type PushSub } from './push-flow';
import { useForMoves } from './queue-move';
import { t } from './i18n';

// Notifications while Erevos is closed on Android, through the owner's UnifiedPush app (a
// distributor, such as ntfy), as the web app has them through its browser (lib/web-push.web.ts):
// for a space that turns them on, the app gives a push address, which its relay is given and told
// to forget as lib/push-flow.ts says, with this phone's keys for it. The relay pushes to it when
// something comes, encrypted for this phone; the push goes through the server of the UnifiedPush
// app, which sees when something comes for this phone, never what, how many or from whom; and the
// app hands it to Erevos, which shows "3 new messages", or "Incoming call", only while no space is
// open (modules/erevos-call PushApp.kt, PushNotices.kt). While a space is open, Erevos waits at
// its relay itself, as without them.
//
// They are for a phone Android closes Erevos on (#108), or a space left locked: on a phone that
// keeps Erevos running, they add nothing. Off unless turned on, per space. Each space has a push
// address of its own, so the address does not tie two spaces together at their server; and every
// slot of spaces has one, whether a space uses it or not (lock/slots.ts), so the UnifiedPush app's
// list of registrations does not say how many spaces there are, nor which turned them on. Turned
// off, the space's registration stays, and no relay pushes to it; the panic button removes them all.

/** Whether notifications while closed can be on here: Android, in a build that has them (the call module is Android's only). */
export const PUSH_AVAILABLE = !!callAudio?.pushAddress;

function sub(address: PushAddress): PushSub {
  const p256dh = fromBase64Url(address.p256dh);
  const auth = fromBase64Url(address.auth);
  return { endpoint: address.endpoint, keys: p256dh.length === 65 && auth.length === 16 ? { p256dh, auth } : undefined };
}

const flow = pushFlow({
  available: PUSH_AVAILABLE,
  // Android's own permission for notices, asked as Erevos first starts (lib/permissions.ts).
  allowed: () => true,
  // Which relay key the space's address was made for is kept in the space's own data, never on the
  // phone outside it (PushApp.kt): an address for another key is asked for again.
  async subscribe(mine, key, gone) {
    if (!callAudio?.pushAddress) throw new Error(t('No app for notifications is on this phone.'));
    const vapid = toBase64Url(key);
    const made = (await loadSpaceData(mine.space, mine.key)).pushVapid;
    const address = sub(await callAudio.pushAddress(Math.max(SLOTS, mine.space + 1), mine.space, vapid, gone || made !== vapid));
    if (made !== vapid) await updateSpaceData(mine.space, mine.key, { pushVapid: vapid });
    return address;
  },
  async current(mine) {
    const address = callAudio?.pushKept?.(mine.space);
    return address ? sub(address) : null;
  },
  // The registration stays, so the list of them says nothing: no relay pushes to it any more.
  drop: () => Promise.resolve(),
});

/** Whether notifications while closed are on for the open space. */
export const notificationsOn = flow.pushOn;

/** Whether the phone lets Erevos show them: Android's permission is asked as Erevos first starts. */
export const pushAllowed = () => true;

/** Turns notifications on for the open space: the UnifiedPush app is chosen first, if none is yet.
 *  Says what went wrong, or null. */
export async function turnOnPush(): Promise<string | null> {
  if (!PUSH_AVAILABLE || !callAudio?.pushPick) return t('Notifications while closed are not in this version of Erevos.');
  const app = await callAudio.pushPick().catch(() => null);
  if (app === null) return t('No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.');
  if (app === '') return t('No app was chosen, so notifications stay off.');
  return flow.turnOn();
}

export const { turnOff: turnOffPush, keepPush, addPush, healPush, dropPush, checkPush } = flow;

/** The UnifiedPush apps on the phone, by package and name, and the one in use (its name), for the
 *  owner to change it while two or more are on the phone. */
export function pushAppsNow(): { apps: { id: string; name: string }[]; chosen: string | null } {
  const apps = callAudio?.pushApps?.() ?? [];
  const chosen = callAudio?.pushChosen?.() ?? null;
  return { apps, chosen: apps.find((a) => a.id === chosen)?.name ?? null };
}

/**
 * Changes the UnifiedPush app (#122): the owner picks another from the list, the registrations with
 * the old one go, and the open space, if notifications are on in it, makes its own again with the new
 * one and gives it to its server at once. Every other slot is registered again with it then too
 * (PushApp.register), so the new app's list says no more than the old one's did; another space with
 * them on gives its server the new address as it next opens (healPush). Says whether it changed, and
 * what went wrong, or null.
 */
export async function changePushApp(): Promise<{ changed: boolean; problem: string | null }> {
  if (!PUSH_AVAILABLE || !callAudio?.pushChange) return { changed: false, problem: t('Notifications while closed are not in this version of Erevos.') };
  const app = await callAudio.pushChange().catch(() => '');
  if (app === null) return { changed: false, problem: t('No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.') };
  if (app === '') return { changed: false, problem: null };
  if (!(await flow.pushOn())) return { changed: true, problem: null };
  await flow.healPush(true);
  const mine = (() => {
    try {
      return currentSpace();
    } catch {
      return null;
    }
  })();
  const kept = mine ? callAudio.pushKept?.(mine.space) : null;
  return { changed: true, problem: kept ? null : t('The new app did not give an address yet. Erevos asks it again as this space next opens.') };
}

/** Whether the open space's push address is kept by the UnifiedPush app: null when that cannot be told. */
export function pushSubscribed(): Promise<boolean | null> {
  return Promise.resolve(null);
}

/** The notices pushes showed go as a space opens (modules/erevos-call startReceiving). */
export function closeSpaceNotices(): Promise<void> {
  return Promise.resolve();
}

/** The panic button: every registration with the UnifiedPush app goes, so nothing wakes Erevos any more. */
export function forgetPushApp(): void {
  callAudio?.pushForgetAll?.();
}

useForMoves({ push: { keep: keepPush, drop: dropPush, add: addPush } });
