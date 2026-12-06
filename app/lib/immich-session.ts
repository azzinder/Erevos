// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform } from 'react-native';

import { currentSpace } from '../lock/keys';
import { ask, jsonOf, onImmichStop, type ImmichWho } from './collection-immich';
import { randomBytes, sha256Bytes, toBase64Url, utf8Encode } from './crypto';
import { forgetKeptImmichSessions, keepImmichSessions, keptImmichSessions } from './immich-kept';
import { DRIVE_PACKAGE } from './google-drive-ids';
import { t } from './i18n';
import { assetsOf, hasPinOf, IMMICH_PAGE, IMMICH_PIN, immichPasswordTrouble, immichRedirectOf, immichSignInTrouble, immichTrouble, immichUnlockTrouble, sessionTokenOf, signInPageOf, signInWaysOf, type ImmichAsset } from './immich-api';

// The photos and videos the owner keeps in Immich's Locked folder, shown in the Collection's Immich
// tab (components/collection-immich.tsx). An API key cannot see them: Immich shows them only to a
// session of the owner's own, unlocked with the PIN they set in Immich, for 15 minutes. So, each
// time (the owner's word, 2026-12-02: «με σύνδεση και PIN»):
// 1. The owner signs in with the email and password of their Immich account, typed in Erevos and
//    sent only to the server (auth/login), not kept; or, where the server signs in through
//    Authentik or another OAuth service, Erevos asks the server where to sign in (oauth/authorize, PKCE as RFC 7636) and opens that page
//    in the phone's browser, outside Erevos and so outside Tor: the owner signs in there as in
//    Immich itself.
// 2. Then the browser comes back to <package>:/immich-callback (app/immich-callback.tsx), which
//    Authentik must allow for Immich. The sign-in's mark (state) and its secret (verifier) waited
//    for it in memory only, SIGN_IN_MS at most, for the space that started it (the password may be
//    asked again on the way back), and are taken at the first answer: the server alone turns the
//    code into a session (oauth/callback).
// 3. The owner types the PIN here; it goes to the server (auth/session/unlock) and is not kept.
// The session is kept for the space, encrypted with its key (lib/immich-kept.ts; the owner's word,
// 2026-12-06, #114: the browser only the first time, then only the PIN). Leaving the locked photos,
// closing the Immich tab, or the space locking locks them again at the server (auth/session/lock);
// the session stays. Signing out, a session the server no longer knows, and the panic button end
// it at the server (auth/logout) and here, and it is kept no more.
// Every request but the browser's goes as the rest of the tab's (lib/collection-immich.ts): through
// Tor as the place's switch says. Android only: the browser comes back to the app.

/** The address the browser comes back to, which the server's sign-in service (Authentik, say) must allow. */
export const IMMICH_BACK = immichRedirectOf(DRIVE_PACKAGE);

/** How long a sign-in waits for the browser to come back, milliseconds. */
export const SIGN_IN_MS = 10 * 60_000;

/** Whether the locked photos can be asked for here: on Android, which the browser comes back to. */
export const CAN_IMMICH_LOCKED = Platform.OS === 'android' && DRIVE_PACKAGE !== '';

// A sign-in waiting for the browser: for which server, which space, and which Collection (`hidden`).
type Pending = { url: string; tor: boolean; space: number; hidden: boolean; state: string; verifier: string; at: number };
let pending: Pending | null = null;

// The sessions, by the server's address, with whether they go only through Tor: those of the space
// open, read from where it keeps them once (`restoredFor`, the space, or -1).
const sessions = new Map<string, { token: string; tor: boolean }>();
let restoredFor = -1;

/** Reads the sessions the space open kept, once each time it opens. */
export async function restoreImmichSessions(): Promise<void> {
  const space = spaceNow();
  if (space < 0 || restoredFor === space) return;
  const got = await keptImmichSessions();
  if (got.space !== space || spaceNow() !== space || restoredFor === space) return;
  restoredFor = space;
  for (const [url, session] of Object.entries(got.sessions)) if (!sessions.has(url)) sessions.set(url, session);
  told();
}

// Keeps the space's sessions as they are now.
function keep(): void {
  void keepImmichSessions(spaceNow(), Object.fromEntries(sessions));
}

// The space open now, or -1.
function spaceNow(): number {
  try {
    return currentSpace().space;
  } catch {
    return -1;
  }
}
// Told when a session comes or goes.
const watchers = new Set<() => void>();

function told(): void {
  for (const watch of [...watchers]) {
    try {
      watch();
    } catch {
      // A watcher's trouble is its own.
    }
  }
}

/** Tells `watch` when a session to a server comes or goes. Returns how to stop. */
export function watchImmichSessions(watch: () => void): () => void {
  watchers.add(watch);
  return () => watchers.delete(watch);
}

/** The session to the server at `url`, or null. */
export const immichSession = (url: string): string | null => sessions.get(url)?.token ?? null;

/** The challenge PKCE sends for `verifier`: its SHA-256, in base64url (RFC 7636, S256). */
export const challengeOf = (verifier: string): string => toBase64Url(sha256Bytes(utf8Encode(verifier)));

/**
 * Starts a sign-in to the server at `immich.url` for the Collection (`hidden`: the hidden chats'
 * own): one started before is forgotten. Gives the address of the sign-in page, for the browser
 * (Linking.openURL). Throws why not, in words.
 */
export async function beginImmichSignIn(immich: ImmichWho, tor: boolean, hidden: boolean, now = Date.now()): Promise<string> {
  if (!CAN_IMMICH_LOCKED) throw new Error(t('This build of Erevos cannot do this. Update Erevos for it.'));
  pending = null;
  const state = toBase64Url(randomBytes(32));
  const verifier = toBase64Url(randomBytes(32));
  // Asked with nothing of the owner's: the page is the same for anyone.
  const answer = await ask({ url: immich.url, key: '' }, tor, 'POST', 'oauth/authorize', { redirectUri: IMMICH_BACK, state, codeChallenge: challengeOf(verifier) });
  const trouble = immichSignInTrouble(answer.status);
  if (trouble) throw new Error(trouble);
  const page = signInPageOf(jsonOf(answer.bytes));
  if (!page) throw new Error(t('Immich did not say where to sign in. In Immich, sign-in with OAuth must be on.'));
  pending = { url: immich.url, tor, space: spaceNow(), hidden, state, verifier, at: now };
  return page;
}

/** The state an address the browser came back with carries, or ''. */
function stateIn(back: string): string {
  const query = back.split('#', 1)[0].split('?', 2)[1] ?? '';
  for (const part of query.split('&')) {
    const [name, value = ''] = part.split('=', 2);
    if (name === 'state') {
      try {
        return decodeURIComponent(value.replace(/\+/g, ' '));
      } catch {
        return '';
      }
    }
  }
  return '';
}

/**
 * The browser came back to <package>:/immich-callback with `back`, the whole address: the sign-in
 * waiting for it is taken whatever came, and, when its mark is this one's, the server makes the
 * session. Gives the Collection it was for (`hidden`) and the server's address. Throws why not, in words.
 */
export async function finishImmichSignIn(back: string, now = Date.now()): Promise<{ hidden: boolean; url: string }> {
  const waiting = pending;
  pending = null;
  if (!waiting || waiting.space !== spaceNow() || waiting.space < 0 || Math.abs(now - waiting.at) > SIGN_IN_MS || back.length > 8192) throw new Error(t('This sign-in is not the one Erevos started, or it took too long. Try again.'));
  const state = stateIn(back);
  if (!state || state !== waiting.state) throw new Error(t('This sign-in is not the one Erevos started, or it took too long. Try again.'));
  if (/[?&]error=/.test(back.split('#', 1)[0]) && !/[?&]code=/.test(back.split('#', 1)[0])) throw new Error(t('The sign-in did not finish.'));
  // The address as the server must see it: the one it named, with what the sign-in page added.
  const url = `${IMMICH_BACK}?${back.split('#', 1)[0].split('?', 2)[1] ?? ''}`;
  const answer = await ask({ url: waiting.url, key: '' }, waiting.tor, 'POST', 'oauth/callback', { url, state, codeVerifier: waiting.verifier });
  const trouble = immichSignInTrouble(answer.status);
  if (trouble) throw new Error(trouble);
  const token = sessionTokenOf(jsonOf(answer.bytes));
  if (!token) throw new Error(t('Immich did not take the sign-in. Try again.'));
  const before = sessions.get(waiting.url);
  sessions.set(waiting.url, { token, tor: waiting.tor });
  if (before && before.token !== token) void endAt({ url: waiting.url, key: '', session: before.token }, before.tor);
  keep();
  told();
  return { hidden: waiting.hidden, url: waiting.url };
}

/** How the server lets its users sign in (server/features): email and password, OAuth (the browser). Both when it cannot tell. */
export async function immichSignInWays(immich: ImmichWho, tor: boolean): Promise<{ password: boolean; oauth: boolean }> {
  try {
    const answer = await ask({ url: immich.url, key: '' }, tor, 'GET', 'server/features');
    return answer.status === 200 ? signInWaysOf(jsonOf(answer.bytes)) : { password: true, oauth: CAN_IMMICH_LOCKED };
  } catch {
    return { password: true, oauth: CAN_IMMICH_LOCKED };
  }
}

/**
 * Signs in to the server at `immich.url` with the email and password of the owner's Immich
 * account, which go only to it and are not kept: the session is held as one from the browser is.
 * Throws why not, in words.
 */
export async function signInWithPassword(immich: ImmichWho, tor: boolean, email: string, password: string): Promise<void> {
  const mail = email.trim();
  if (!mail || !password || mail.length > 320 || password.length > 1024) throw new Error(t('Immich did not take this email and password.'));
  const answer = await ask({ url: immich.url, key: '' }, tor, 'POST', 'auth/login', { email: mail, password });
  const trouble = immichPasswordTrouble(answer.status);
  if (trouble) throw new Error(trouble);
  const token = sessionTokenOf(jsonOf(answer.bytes));
  if (!token) throw new Error(t('Immich did not take the sign-in. Try again.'));
  const before = sessions.get(immich.url);
  sessions.set(immich.url, { token, tor });
  if (before && before.token !== token) void endAt({ url: immich.url, key: '', session: before.token }, before.tor);
  keep();
  told();
}

/** Whether the owner has a PIN on the server, for the session: throws why not, in words. */
export async function immichHasPin(immich: ImmichWho, tor: boolean): Promise<boolean> {
  const answer = await ask(immich, tor, 'GET', 'auth/status');
  if (answer.status === 401) throw new ImmichSignedOut();
  const trouble = immichTrouble(answer.status);
  if (trouble) throw new Error(trouble);
  const pin = hasPinOf(jsonOf(answer.bytes));
  if (pin === null) throw new Error(t('Immich answered {status}.', { status: answer.status }));
  return pin;
}

/** The session is no more at the server (it ran out, or was ended there): sign in again. */
export class ImmichSignedOut extends Error {
  constructor() {
    super(t('The sign-in to Immich ended. Sign in again.'));
  }
}

/** Opens the locked photos for the session with the PIN, for 15 minutes at the server: throws why not, in words. */
export async function unlockImmich(immich: ImmichWho, tor: boolean, pin: string): Promise<void> {
  if (!IMMICH_PIN.test(pin)) throw new Error(t('The PIN is six digits.'));
  const answer = await ask(immich, tor, 'POST', 'auth/session/unlock', { pinCode: pin });
  const trouble = immichUnlockTrouble(answer.status);
  if (trouble) throw new Error(trouble);
}

/**
 * A page of the locked photos and videos (`page` from 1), newest first, for an unlocked session.
 * Throws ImmichLockedAgain when the server locked them again (its 15 minutes ran out), ImmichSignedOut
 * when the session is gone, or why not, in words.
 */
export async function immichLockedPage(immich: ImmichWho, tor: boolean, page: number): Promise<{ assets: ImmichAsset[]; next: number | null }> {
  const answer = await ask(immich, tor, 'POST', 'search/metadata', { page, size: IMMICH_PAGE, order: 'desc', visibility: 'locked', withDeleted: false });
  // Immich answers 401 both when the session is gone and when its PIN's 15 minutes ran out: its
  // status says which (immichHasPin throws ImmichSignedOut for the first).
  if (answer.status === 401 || answer.status === 403) {
    await immichHasPin(immich, tor);
    throw new ImmichLockedAgain();
  }
  const trouble = immichTrouble(answer.status);
  if (trouble) throw new Error(trouble);
  return assetsOf(jsonOf(answer.bytes));
}

/** The server locked the photos again: the PIN opens them again. */
export class ImmichLockedAgain extends Error {
  constructor() {
    super(t('Immich locked these photos again. Type the PIN to see them.'));
  }
}

// Ends a session at the server: locks it, then signs it out. What the server answers is not waited
// for by anyone, and changes nothing here.
async function endAt(immich: ImmichWho, tor: boolean): Promise<void> {
  try {
    await ask(immich, tor, 'POST', 'auth/session/lock');
  } catch {
    // Signing out below ends it all the same.
  }
  try {
    await ask(immich, tor, 'POST', 'auth/logout');
  } catch {
    // The session runs out at the server by itself.
  }
}

// Locks the locked photos again at the server; the session stays. Not waited for.
async function lockAt(immich: ImmichWho, tor: boolean): Promise<void> {
  try {
    await ask(immich, tor, 'POST', 'auth/session/lock');
  } catch {
    // Immich locks them by itself after 15 minutes.
  }
}

/** Signs out of the server at `url`: the session ends here at once, at the server, and is kept no more. */
export function endImmichSession(url: string): void {
  const session = sessions.get(url);
  if (!session) return;
  sessions.delete(url);
  keep();
  told();
  void endAt({ url, key: '', session: session.token }, session.tor);
}

/** The server at `url` was removed or changed here: the sign-in kept for it ends, read first if not yet. */
export async function forgetImmichServer(url: string): Promise<void> {
  await restoreImmichSessions().catch(() => undefined);
  endImmichSession(url);
}

/** Leaving the locked photos: the server locks them again, and only the PIN opens them next time. */
export function lockImmichSession(url: string): void {
  const session = sessions.get(url);
  if (session) void lockAt({ url, key: '', session: session.token }, session.tor);
}

/** The panic button: every session of the space open ends at its server, and none is kept. */
export async function panicImmichSessions(): Promise<void> {
  const all = [...sessions];
  sessions.clear();
  restoredFor = -1;
  told();
  for (const [url, session] of all) void endAt({ url, key: '', session: session.token }, session.tor);
  await forgetKeptImmichSessions();
}

// The space locked or closed: the servers lock the photos again, each the way it went, and the
// sessions go from memory, kept for the space's next opening. A sign-in waiting for the browser
// stays, for the same space only.
onImmichStop(() => {
  restoredFor = -1;
  if (sessions.size === 0) return;
  const all = [...sessions];
  sessions.clear();
  told();
  for (const [url, session] of all) void lockAt({ url, key: '', session: session.token }, session.tor);
});

// The server whose sign-in just came back, for the Collection to open its locked photos at once.
let returned: string | null = null;

/** The sign-in to the server at `url` came back: the Collection opens its Immich tab at the locked photos. */
export function immichReturned(url: string): void {
  returned = url;
}

/** The server whose sign-in came back, taken: the Collection asks once. */
export function takeImmichReturned(): string | null {
  const url = returned;
  returned = null;
  return url;
}

/** For the checks: nothing waits and no session is held. */
export function forgetImmichSessions(): void {
  pending = null;
  restoredFor = -1;
  sessions.clear();
}
