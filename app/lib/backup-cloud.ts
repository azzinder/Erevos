// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { BARE_PART, earlierParts, type PartMade, type PartReader, type PartSink } from '../lock/backup';

import { canTorHttp } from './core';
import { fromHex, randomBytes, sameBytes, sha256Bytes, toBase64, toHex, utf8Decode, utf8Encode } from './crypto';
import { t } from './i18n';
import { cloudRequest } from './backup-http';
import { isSftp, sftpAsk, sftpLabel, sftpListed, SftpNotSent, sftpPlace, sftpStatusText, type SftpOp } from './backup-sftp';
import { HTTP_MOST, HttpTooLargeError, NoTorError, type HttpMethod, type Watch } from './net-http';
import { throughTor, torFor, waitForTor } from './relay';
import { secureDelete, secureGet, secureSet } from './secure';
import { SilenceError, StoppedError, unlessSilent, unlessStopped, waitFor } from './server-silence';

// Automatic backups (lib/backup-folder.ts) sent to a server too, when the owner wants it: a folder
// on a server that speaks WebDAV, as Nextcloud, ownCloud and many storage services do, the owner's
// own or one they choose. Erevos sends no backup anywhere by itself: this is off until the owner
// gives a folder's address, a user name and a password for it.
//
// What the server gets is a bare backup (lock/backup.ts): random bytes to look at, of one of
// Padmé's sizes, sealed with the backup's password, which never leaves the phone, and its parts,
// the photos, files and voice messages, each an upload of its own, all of one size, sent before
// it. Their names are random too, all of one length, the backup's as its parts', so neither the
// files nor their names say they are Erevos's, and the server keeps the KEEP newest backups with
// their parts, as the folder does. A part's name comes from a random seed of its backup's and its
// number (partName), so the phone keeps only the seed and how many went. The server still sees the
// account, when a backup comes and roughly how big it is, and the phone's address unless it goes
// through Tor; and it can count the parts, and tell them from the backup by their size, a whole
// number of full parts (BARE_PART, lock/backup.ts), which is how a restore tells them apart too.
// What a backup that never ended left there, as when the phone stopped while sending its parts, or
// the server had no room left, is deleted before the next one goes, so it makes room for it.
//
// An automatic backup names again the parts of the backups there that it can (lock/backup.ts),
// those lib/backup-ledger.ts says they named and the folder still lists whole, and sends only new
// ones, under its own seed: it is then `shared` in `parts`. A backup there that goes takes its own
// parts with it only once no backup kept there names them: until then their seed and the numbers
// of those left are `held`, and each goes as soon as none names it. While a shared backup kept
// there is not known to this phone, as after a restore elsewhere, or once their password changed,
// no held part goes, until that backup is no longer among the newest.
//
// On Android backups go as the open space's Tor way says (Settings → Relay and networks → Tor),
// through lib/net-http.ts, as Matrix's and the other networks' files do: with Everything only
// through Tor, and none when Tor cannot reach the server; with Messages through Tor while it is
// ready, straight when it is not or fails; with Nothing straight. Just after a space opens Tor is
// still starting, so a backup first waits for it a while (torWaitMs).
//
// Backups to a server have a Tor switch of their own besides (Backups → To a server too), off
// unless turned on, kept with the server (`tor`), so a backup holds it too: with it on, all that
// goes to the server, backups, restores, checks and the sign-in with Nextcloud, goes only through
// Tor, which is started for it whatever the space's way, and nothing straight should Tor fail. A
// server typed to restore from takes the switch as the screen shows it (CloudServer.tor). The
// Collection's copies on a server (lib/collection-webdav.ts) have a switch of their own.
//
// On a computer the desktop app sends each request from its shell, as a page may not reach such a
// server (CORS); the web app reaches only a server that lets it (lib/backup-http.web.ts). Neither
// has Tor for it: with a space sending Everything through Tor, or with the server's own Tor switch
// on, nothing goes there.
//
// A backup there can be put back from the server itself (listCloud, fetchFromCloud): the folder is
// listed, only the names Erevos gives backups are shown, newest first, and the one chosen is
// downloaded and opened with its password as a file is, on the phone, then its parts one at a
// time (cloudParts). Nothing is written on the server for it.
//
// A folder on a server over SSH (SFTP) takes them the same way too (lib/backup-sftp.ts): its
// address starts with sftp://, and reach asks it there what it asks a WebDAV server here; the
// server's key kept (`pin`) and the phone's own key (`key`) stay with the settings.
//
// Google Drive takes automatic backups the same way (lib/google-drive.ts): sendBare sends to either
// place, which only says how a file goes there, is deleted there, and which parts are there.
//
// The settings are kept in the keystore entry CLOUD, outside every space, as automatic backups'
// own are, with the names of the backups sent, oldest first. Backups hold it (lock/backup.ts):
// restored where the phone sends to the same folder, the phone's own list of what went there stays.

/** A folder on a server, with the user name and password for it; `tor`: reached only through Tor
 *  (lib/net-http.ts httpFor). Over SFTP (lib/backup-sftp.ts) also the phone's own key (`key`) and
 *  the fingerprint of the server's key kept (`pin`). */
export type CloudServer = { url: string; user: string; password: string; tor?: boolean; key?: string; pin?: string };

/** What a server over SFTP has besides: the phone's own key and the server's key kept. */
export type SftpMore = { key?: string; pin?: string };

const sftpMore = (value: SftpMore): SftpMore => ({
  ...(typeof value.key === 'string' && value.key ? { key: value.key } : {}),
  ...(typeof value.pin === 'string' && value.pin ? { pin: value.pin } : {}),
});

/** A backup on the server: its name, its size in bytes and when it came, milliseconds, 0 if the server does not say. A
 *  size the server does not say is 0 too, and `unsized`: an empty one is 0 alone, never taken for whole. */
export type CloudFile = { name: string; size: number; when: number; unsized?: true };

/** A file's size as a check takes it: -1 where the place does not say it, 0 for one empty there. */
export function listedSize(file: Pick<CloudFile, 'size' | 'unsized'>): number {
  return file.unsized ? -1 : file.size;
}

// The names Erevos gives backups on a server, and their parts: of one length. A backup sent by an
// Erevos from before parts has a shorter one.
const NAME = /^[0-9a-f]{24}$/;
const OLD_NAME = /^[0-9a-f]{16}$/;
const PART_NAME = NAME;
/** Whether `name` is one Erevos gives a backup on a server, or in Google Drive. */
export const isBackupName = (name: string) => NAME.test(name) || OLD_NAME.test(name);
/** Whether `name` is one Erevos gives a backup's part there. */
export const isPartName = (name: string) => PART_NAME.test(name);
// A backup's parts' seed.
const SEED_BYTES = 16;
const SEED = /^[0-9a-f]{32}$/;
// The most parts a backup has (lock/backup.ts).
const MOST_PARTS = 1_000_000;

/** A backup's parts on the server: the seed their names come from, and how many there are (or,
 *  for one that never ended, may be). `shared` when the backup also names parts of others. */
export type CloudParts = { seed: string; count: number; shared?: true };

/** The parts of a backup no longer there that backups kept there may still name: their seed, and
 *  the numbers of those still there, as 0-4,7,9-12. */
export type CloudHeld = { seed: string; left: string };

/** Where backups go on a server. `names` are the backups sent, oldest first, `parts` the parts of
 *  each, `held` those of backups gone that others name, `unfinished` those of backups that never
 *  ended, to delete, and `locked` the names the server kept locked for a backup itself, to delete
 *  too: one holds the backup whole should the server have ended that upload after all. `last`
 *  milliseconds, 0 if none went yet. `tor`: the server is reached only through Tor; left out while
 *  the switch is off, as at first. */
export type CloudBackup = {
  url: string;
  user: string;
  password: string;
  tor?: boolean;
  key?: string;
  pin?: string;
  names: string[];
  parts: Record<string, CloudParts>;
  held: CloudHeld[];
  unfinished: CloudParts[];
  locked: string[];
  last: number;
  error: string;
};

/** The name of part `n` (from 0) of the backup whose parts' seed is `seed`. */
export function partName(seed: string, n: number): string {
  const joined = new Uint8Array(SEED_BYTES + 4);
  joined.set(fromHex(seed));
  new DataView(joined.buffer).setUint32(SEED_BYTES, n);
  return toHex(sha256Bytes(joined)).slice(0, 24);
}

function partsOf(value: unknown): CloudParts | null {
  const v = value as Partial<CloudParts> | null;
  if (!v || typeof v.seed !== 'string' || !SEED.test(v.seed) || typeof v.count !== 'number') return null;
  if (!Number.isInteger(v.count) || v.count < 0 || v.count > MOST_PARTS) return null;
  return v.shared === true ? { seed: v.seed, count: v.count, shared: true } : { seed: v.seed, count: v.count };
}

/** Numbers, as a text of their runs: 0-4,7,9-12. */
export function runsText(numbers: Iterable<number>): string {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const runs: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    runs.push(i === j ? `${sorted[i]}` : `${sorted[i]}-${sorted[j]}`);
    i = j + 1;
  }
  return runs.join(',');
}

/** The numbers a text of runs names, each below `most`; null when it is not such a text. */
export function runsOf(text: string, most = MOST_PARTS): number[] | null {
  if (text === '') return [];
  const numbers: number[] = [];
  for (const run of text.split(',')) {
    const found = /^(\d{1,7})(?:-(\d{1,7}))?$/.exec(run);
    if (!found) return null;
    const from = Number(found[1]);
    const to = found[2] === undefined ? from : Number(found[2]);
    if (to < from || to >= most || numbers.length + to - from >= most) return null;
    for (let n = from; n <= to; n++) numbers.push(n);
  }
  return numbers;
}

function heldOf(value: unknown): CloudHeld | null {
  const v = value as Partial<CloudHeld> | null;
  if (!v || typeof v.seed !== 'string' || !SEED.test(v.seed) || typeof v.left !== 'string') return null;
  const left = runsOf(v.left);
  return left && left.length ? { seed: v.seed, left: runsText(left) } : null;
}

const CLOUD = 'erevos.backup-cloud';

/** A server's answer: its status and what it said; `location`, the address it named, where the way
 *  it went gives its headers (straight, not through Tor). */
export type CloudAnswer = { status: number; bytes: Uint8Array; location?: string };

/** How a request goes to the server; with `tor`, only through Tor. The checks put a server of their own here. */
export type CloudHttp = (method: HttpMethod, url: string, headers: Record<string, string>, body?: Uint8Array, most?: number, tor?: boolean, watch?: Watch) => Promise<CloudAnswer>;

/** The largest backup that comes back from a server: what any download takes (lib/net-http.ts),
 *  100 MB. A larger one is downloaded from the server by hand and opened as a file. */
export const CLOUD_RESTORE_MOST = HTTP_MOST;

/** Why a backup did not come from the server: it is larger than `most`. */
export function tooLargeText(most: number): string {
  return t('A backup larger than {size} MB does not come from a server. Download it from the server and tap Restore a backup.', { size: String(Math.floor(most / (1024 * 1024))) });
}

const viaNet: CloudHttp = cloudRequest;

let http = viaNet;

/** For the checks: a server of their own, or the usual way again with null. */
export function setCloudHttp(next: CloudHttp | null): void {
  http = next ?? viaNet;
}

// How long a backup waits for Tor to start, milliseconds, before it goes as the Tor way says
// without it: one made as a space opens comes before Tor is ready.
let torWaitMs = 120_000;

/** For the checks: how long to wait for Tor. */
export function setCloudTorWait(ms: number): void {
  torWaitMs = ms;
}

/** Whether backups to a server go through Tor now, as the open space's Tor way and Tor's state say. */
export function cloudThroughTor(): boolean {
  return canTorHttp() && torFor(false);
}

export class CloudError extends Error {}

/** A server over SSH did not take the sign-in (401): as on a new phone, whose own key the server does not know yet. */
export class NotSignedIn extends CloudError {}

/** The server could not be reached for this request: it may be, a moment later. */
export class Unreached extends CloudError {}

/** The server gave no answer for as long as it is waited for (lib/server-silence.ts). */
export class Silent extends Unreached {}

/** The server keeps that name, or its folder, locked (423): as Nextcloud keeps a file for up to an
 *  hour after it cut its upload off, there too slow for its own time limit. Asked again under the
 *  same name minutes later, it says the same, so a backup sends that piece under another name. */
export class Locked extends CloudError {}

/** The server says the folder asked for is not there (404, or 409 as some say of one whose parent
 *  is not there): as after it, or a folder above it, was deleted on the server. */
export class Missing extends CloudError {}

/** The folder's address as Erevos uses it: https, ending in /. Throws CloudError with why not. */
export function cloudFolder(address: string): string {
  // A folder over SFTP, as lib/backup-sftp.ts writes its address (sftpAddress).
  if (isSftp(address)) {
    if (!sftpPlace(address)) throw new CloudError(t('That is not a server address. It is a name like example.org, or an IP address.'));
    return address.trim();
  }
  // Without what follows ? or #, which a folder's address has no use for.
  const text = address.trim().replace(/[?#].*$/, '');
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new CloudError(t('That is not a folder address. It starts with https://'));
  }
  if (url.protocol !== 'https:') throw new CloudError(t('The address has to start with https://, so the password and backups go encrypted.'));
  if (url.username || url.password) throw new CloudError(t('Put the user name and password in their own fields, not in the address.'));
  return text.endsWith('/') ? text : `${text}/`;
}

function authorization(cloud: Pick<CloudServer, 'user' | 'password'>): Record<string, string> {
  return {
    Authorization: `Basic ${toBase64(utf8Encode(`${cloud.user}:${cloud.password}`))}`,
  };
}

/** What the server's status says, in words; null when all went well. */
export function cloudStatusText(status: number): string | null {
  if (status >= 200 && status < 300) return null;
  if (status === 401 || status === 403) return t('The server did not take that user name and password.');
  if (status === 404 || status === 409) return t('That folder is not on the server. Make it there first.');
  if (status === 507) return t('The server has no room left for it.');
  if (status === 408) return t('The server stopped waiting: the connection was too slow (408). Send again on a faster connection.');
  if (status === 423) return t('The server keeps a file there, or the folder, locked (423), as a server may for up to an hour after it cut an upload off. Try again later, on a fast connection.');
  return t('The server answered {status}.', { status });
}

// With `tor` (the Tor switch of what asks) only through Tor, which is started for it and waited
// for as the request goes; else as the space's Tor way says.
async function ask(method: HttpMethod, url: string, headers: Record<string, string>, body?: Uint8Array, most?: number, tor = false): Promise<CloudAnswer> {
  // Erevos sends nothing straight while the open space sends everything through Tor, nor while
  // the switch says only through Tor: a build without Tor for it sends nothing then.
  if (tor && !canTorHttp()) throw new CloudError(new NoTorError().message);
  if (!tor && throughTor() && !canTorHttp()) throw new CloudError(t('This space sends Everything through Tor, and Tor here cannot reach a server, so nothing went to it.'));
  if (!tor && canTorHttp()) await waitForTor(torWaitMs);
  try {
    return await unlessSilent(waitFor(body?.length ?? 0, tor), (watch) => http(method, url, headers, body, most, tor, watch));
  } catch (error) {
    if (error instanceof SilenceError) throw new Silent(t('The server did not answer in time, so Erevos stopped waiting for it.'));
    if (error instanceof HttpTooLargeError) throw new CloudError(tooLargeText(error.most));
    if (error instanceof NoTorError) throw new CloudError(error.message);
    throw new Unreached(
      t('Could not reach the server. {error}', {
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}

// What a WebDAV request asks, as a folder over SFTP is asked it.
const SFTP_OPS: Partial<Record<HttpMethod, SftpOp>> = { PROPFIND: 'check', PUT: 'put', GET: 'get', DELETE: 'delete' };

// One request to `name` in the server's folder ('' for the folder itself), over WebDAV or, for a
// folder over SFTP, as lib/backup-sftp.ts asks it: the answer, whatever its status (said says it
// in words). Throws CloudError when nothing can go, Unreached when the server cannot be reached.
async function reach(server: CloudServer, method: HttpMethod, name: string, { headers = {}, body, most }: { headers?: Record<string, string>; body?: Uint8Array; most?: number } = {}): Promise<CloudAnswer> {
  if (!isSftp(server.url)) return ask(method, server.url + name, { ...authorization(server), ...headers }, body, most, server.tor === true);
  const op = SFTP_OPS[method];
  if (!op) throw new CloudError(t('The server answered {status}.', { status: 405 }));
  const cap = Math.min(most ?? HTTP_MOST, HTTP_MOST);
  try {
    if (!server.tor && canTorHttp()) await waitForTor(torWaitMs);
    const answer = await sftpAsk(server.url, server, op, name, body, cap);
    if (answer.status === 413) throw new CloudError(tooLargeText(cap));
    return { status: answer.status, bytes: answer.bytes };
  } catch (error) {
    if (error instanceof CloudError) throw error;
    if (error instanceof SftpNotSent) throw new CloudError(error.message);
    throw new Unreached(t('Could not reach the server. {error}', { error: error instanceof Error ? error.message : String(error) }));
  }
}

// What the server's status says, in words, as its kind of server says it; null when all went well.
const said = (server: Pick<CloudServer, 'url'>, status: number): string | null => (isSftp(server.url) ? sftpStatusText(status) : cloudStatusText(status));

/**
 * One request to `name` in the server's folder ('' for the folder itself), with its user name and
 * password: the server's answer, whatever its status (cloudStatusText says it in words). Goes
 * through Tor as the space's Tor way says, or, with the server's `tor`, only through Tor. Throws
 * CloudError when the server cannot be reached. The Collection's copies on a server
 * (lib/collection-webdav.ts) ask theirs so too.
 */
export function askServer(server: CloudServer, method: HttpMethod, name: string, { headers = {}, body, most }: { headers?: Record<string, string>; body?: Uint8Array; most?: number } = {}): Promise<CloudAnswer> {
  // WebDAV only: the Collection's copies do not go to a folder over SFTP.
  if (isSftp(server.url)) return Promise.reject(new CloudError(t('The address has to start with https://, so the password and backups go encrypted.')));
  return ask(method, server.url + name, { ...authorization(server), ...headers }, body, most, server.tor === true);
}

/** One request to `url` with no user name, as the sign-in with Nextcloud asks (lib/nextcloud-login.ts)
 *  and Google Drive's (lib/google-drive.ts); as askServer otherwise, with `tor` only through Tor, and
 *  an answer of `most` bytes at most. */
export function askAddress(method: HttpMethod, url: string, headers: Record<string, string> = {}, body?: Uint8Array, tor = false, most?: number): Promise<CloudAnswer> {
  return ask(method, url, headers, body, most, tor);
}

export async function loadCloudBackup(): Promise<CloudBackup | null> {
  try {
    const value = JSON.parse((await secureGet(CLOUD)) ?? 'null') as Partial<CloudBackup> | null;
    if (!value || typeof value.url !== 'string' || typeof value.user !== 'string' || typeof value.password !== 'string') return null;
    return {
      url: value.url,
      user: value.user,
      password: value.password,
      ...(value.tor === true ? { tor: true } : {}),
      ...sftpMore(value),
      ...sentOf(value),
    };
  } catch {
    return null;
  }
}

/** What settings kept say went to a place (BareSent), as Erevos writes it: anything else is left out. */
export function sentOf(value: Partial<Record<keyof BareSent, unknown>>): BareSent {
  const names = Array.isArray(value.names) ? value.names.filter((name): name is string => typeof name === 'string' && isBackupName(name)) : [];
  const parts: Record<string, CloudParts> = {};
  const listed = typeof value.parts === 'object' && value.parts ? (value.parts as Record<string, unknown>) : {};
  for (const name of names) {
    // Names of hex digits only, never one of an object's own.
    const of = partsOf(listed[name]);
    if (of) parts[name] = of;
  }
  return {
    names,
    parts,
    held: Array.isArray(value.held) ? value.held.map(heldOf).filter((of): of is CloudHeld => of !== null) : [],
    unfinished: Array.isArray(value.unfinished) ? value.unfinished.map(partsOf).filter((of): of is CloudParts => of !== null) : [],
    locked: Array.isArray(value.locked) ? value.locked.filter((name): name is string => typeof name === 'string' && isBackupName(name)) : [],
    last: typeof value.last === 'number' ? value.last : 0,
    error: typeof value.error === 'string' ? value.error : '',
  };
}

/**
 * Sends automatic backups to the folder at `address` from now on, after asking the server whether
 * the folder is there and takes the user name and password; with `tor`, only through Tor, then and
 * from now on. For a folder over SFTP, `more` has the phone's own key and the server's key kept.
 * Throws CloudError with why not.
 */
export async function startCloudBackup(address: string, user: string, password: string, tor = false, more: SftpMore = {}): Promise<CloudBackup> {
  const url = cloudFolder(address);
  const server: CloudServer = { url, user, password, ...(tor ? { tor: true } : {}), ...sftpMore(more) };
  const why = said(server, (await reach(server, 'PROPFIND', '', { headers: { Depth: '0' } })).status);
  if (why) throw new CloudError(why);
  const before = await loadCloudBackup();
  // The same folder keeps the names of what went there, so the oldest still go.
  const same = before?.url === url;
  const cloud: CloudBackup = {
    url,
    user,
    password,
    ...(tor ? { tor: true } : {}),
    ...sftpMore(more),
    names: same ? before.names : [],
    parts: same ? before.parts : {},
    held: same ? before.held : [],
    unfinished: same ? before.unfinished : [],
    locked: same ? before.locked : [],
    last: 0,
    error: '',
  };
  await secureSet(CLOUD, JSON.stringify(cloud));
  return cloud;
}

/** Keeps the server's settings as they are now: as when a check after a backup sent there finds
 *  it not whole, which then counts as failed (lib/backup-folder.ts). */
export async function saveCloudBackup(cloud: CloudBackup): Promise<void> {
  await secureSet(CLOUD, JSON.stringify(cloud));
}

/** Turns the server's own Tor switch on or off: the settings as they are after it, or null when no server is set. */
export async function setCloudTor(on: boolean): Promise<CloudBackup | null> {
  const cloud = await loadCloudBackup();
  if (!cloud) return null;
  const { tor: _was, ...rest } = cloud;
  const next: CloudBackup = on ? { ...rest, tor: true } : rest;
  await secureSet(CLOUD, JSON.stringify(next));
  return next;
}

/** Sends no more backups to the server; those there stay. */
export async function stopCloudBackup(): Promise<void> {
  await secureDelete(CLOUD);
}

// How long a PUT that failed for a while waits before it is tried again, each time, milliseconds.
// A backup sends thousands of parts, and one the server misses for a moment, as while it is under
// maintenance for a few minutes at night (503), or slow to take one (408), must not end it: the
// backup would then delete all that went and send it all again the next time, and fail again.
let retryMs = [2_000, 10_000, 30_000, 60_000, 120_000, 300_000];

/** For the checks: how long a failed PUT waits before each new try. */
export function setCloudRetry(ms: number[]): void {
  retryMs = ms;
}

/** Whether a status says the server may take it if asked again: busy, locked or slow, not a clear no. */
export const passing = (status: number) => status === 408 || status === 423 || status === 425 || status === 429 || (status >= 500 && status !== 507);

/** How many times something is sent to a server that says nothing at all. */
export const SILENT_TRIES = 2;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Sends something with `send`, again after each of the waits retryMs says while what it says went
 * wrong (`said`, null when all went well) may go if asked again (`again`). Throws CloudError with
 * the last why not.
 */
export async function tryAgain(send: () => Promise<{ said: string | null; again: boolean }>): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    const { said, again } = await send();
    if (!said) return;
    if (!again || attempt >= retryMs.length) throw new CloudError(said);
    await pause(retryMs[attempt]);
  }
}

// Sends `bytes` to the server as `name`, again after a while when the server is busy or cannot be
// reached for a moment. Throws Locked at once when the server keeps that name locked, else
// CloudError with why not. One that says nothing at all is asked once more only: each time is minutes.
function put(cloud: CloudBackup, name: string, bytes: Uint8Array): Promise<void> {
  let silences = 0;
  return tryAgain(async () => {
    try {
      const { status } = await reach(cloud, 'PUT', name, { headers: { 'Content-Type': 'application/octet-stream' }, body: bytes });
      if (status === 423) throw new Locked(cloudStatusText(status) ?? '');
      // Over SFTP a server that failed may take it when asked again, as one busy or short of time; not one that refuses.
      return { said: said(cloud, status), again: isSftp(cloud.url) ? status >= 500 : passing(status) };
    } catch (error) {
      if (!(error instanceof Unreached)) throw error;
      return { said: error.message, again: !(error instanceof Silent) || ++silences < SILENT_TRIES };
    }
  });
}

// Deletes `name` on the server: whether it is gone now, as one already gone is. Throws Silent when
// the server says nothing at all (untilSilent).
async function gone(cloud: CloudBackup, name: string): Promise<boolean> {
  const status = await reach(cloud, 'DELETE', name).then(
    (answer) => answer.status,
    (error) => {
      if (error instanceof Silent) throw error;
      return 0;
    },
  );
  return status === 404 || !said(cloud, status);
}

/** What a place that takes bare backups keeps of what went there: CloudBackup's, and Google
 *  Drive's (lib/google-drive.ts), as CloudBackup says them. */
export type BareSent = {
  names: string[];
  parts: Record<string, CloudParts>;
  held: CloudHeld[];
  unfinished: CloudParts[];
  locked: string[];
  last: number;
  error: string;
};

/** A place bare backups go to, as sendBare sends them: a server's folder over WebDAV, or the folder
 *  Erevos made in Google Drive (lib/google-drive.ts). */
export type BarePlace = {
  /** Sends `bytes` there as `name`, again after a while when the place is busy or cannot be
   *  reached for a moment (tryAgain). Throws Locked when the place keeps that name locked, so
   *  that what goes there may go under another; else CloudError with why not. */
  put(name: string, bytes: Uint8Array): Promise<void>;
  /** Deletes `name` there: whether it is gone now, as one already gone is. Throws Silent when the place says nothing at all. */
  gone(name: string): Promise<boolean>;
  /** The parts there, each with its size, -1 where the place does not say it. Throws CloudError with why not. */
  parts(): Promise<Map<string, number>>;
  /** The files there of the names backups and their parts take, each with its size as parts gives
   *  it: which backups sent are there to restore from, before older ones go (tidy). */
  backups?(): Promise<Map<string, number>>;
  /** The bytes of `name` there, null where it is not there: to read back an earlier part before it
   *  is named again, and the backup itself once sent. Throws CloudError with why not. */
  read?(name: string): Promise<Uint8Array | null>;
};

/** Whether the earlier part `part` reads back there as it was made: its size and SHA-256. False
 *  where it cannot be read, whatever the reason. */
export async function readsBack(place: Required<Pick<BarePlace, 'read'>>, part: PartMade): Promise<boolean> {
  if (!part.sha) return false;
  // One the place will not give back is taken as not whole: it goes anew, and never stops a backup.
  const bytes = await place.read(part.name).catch(() => null);
  return !!bytes && bytes.length === part.size && toHex(sha256Bytes(bytes)) === part.sha;
}

// `place` for one backup sent there. Once it said nothing at all twice in a row (Silent), or once to
// what is sent, which is asked twice by itself, it is asked nothing more: a backup deletes and reads
// back hundreds of files there, and would wait minutes for each. Nor once `stop` says so. What it
// did not delete stays to be deleted next time.
function untilSilent(place: BarePlace, stop?: AbortSignal): BarePlace {
  let silent: Silent | null = null;
  let row = 0;
  const asked = async <T>(ask: () => Promise<T>, enough = SILENT_TRIES): Promise<T> => {
    if (stop?.aborted) throw new StoppedError('stopped');
    if (silent) throw silent;
    try {
      const answer = await ask();
      row = 0;
      return answer;
    } catch (error) {
      if (!(error instanceof Silent)) row = 0;
      else if (++row >= enough) silent = error;
      throw error;
    }
  };
  const { backups, read } = place;
  return {
    put: (name, bytes) => asked(() => place.put(name, bytes), 1),
    gone: (name) =>
      asked(() => place.gone(name)).catch((error) => {
        if (error instanceof Silent || error instanceof StoppedError) return false;
        throw error;
      }),
    parts: () => asked(() => place.parts()),
    ...(backups ? { backups: () => asked(() => backups()) } : {}),
    ...(read ? { read: (name: string) => asked(() => read(name)) } : {}),
  };
}

// The server's folder, as sendBare sends to it.
function davPlace(cloud: CloudBackup): BarePlace {
  return {
    put: (name, bytes) => put(cloud, name, bytes),
    gone: (name) => gone(cloud, name),
    parts: async () => new Map((await filesIn(cloud, (file) => PART_NAME.test(file))).map((file) => [file.name, listedSize(file)])),
    backups: async () => new Map((await filesIn(cloud, isBackupName)).map((file) => [file.name, listedSize(file)])),
    read: async (name) => {
      const answer = await reach(cloud, 'GET', name, { most: CLOUD_RESTORE_MOST });
      if (answer.status === 404) return null;
      const why = said(cloud, answer.status);
      if (why) throw new CloudError(why);
      return answer.bytes;
    },
  };
}

// Deletes a backup's parts there: whether all of them are gone now.
async function partsGone(place: BarePlace, { seed, count }: CloudParts): Promise<boolean> {
  for (let n = 0; n < count; n++) if (!(await place.gone(partName(seed, n)))) return false;
  return true;
}

// Deletes there the names the place kept locked for a backup itself (BareSent.locked): those it
// would not delete yet, as while it still keeps them locked, to try again next time.
async function lockedLeft(place: BarePlace, names: readonly string[]): Promise<string[]> {
  const left: string[] = [];
  for (const was of names) if (!(await place.gone(was))) left.push(was);
  return left;
}

// How many parts' names are kept ahead of those sent, so the keystore is written once for so many.
const AHEAD = 16;

// How many names a part of a backup, or the backup itself, may take while the place keeps each
// locked (Locked): locked a third time, it is the folder itself.
const LOCKED_NAMES = 3;

// Deletes there the backups sent but the `keep` newest, with the parts of theirs no backup kept
// there names, the parts of those that never ended, and the names it kept locked for a backup
// itself: the settings as they are after it. One the place would not delete stays, to be tried
// again next time. `book` (lib/backup-ledger.ts) says
// which parts each automatic backup there names, and loses those that go.
async function tidy<S extends BareSent>(place: BarePlace, next: S, keep: number, book?: Map<string, PartMade[]>): Promise<S> {
  const old = await olderThanKept(place, next.names, keep);
  const left: string[] = [];
  const parts = { ...next.parts };
  const held = [...next.held];
  for (const older of old) {
    // Its parts go once it did.
    if (!(await place.gone(older))) {
      left.push(older);
      continue;
    }
    if (parts[older]?.count) held.push({ seed: parts[older].seed, left: `0-${parts[older].count - 1}` });
    delete parts[older];
    book?.delete(older);
  }
  const names = [...left, ...next.names.slice(old.length)];
  // The parts of others the backups kept there name: one that names only its own needs none of
  // them. Of a shared one this phone does not know, any of them, so none goes for now.
  const needed = new Set<string>();
  let known = true;
  for (const kept of names) {
    if (!parts[kept]?.shared) continue;
    const named = book?.get(kept);
    if (named) for (const part of named) needed.add(part.name);
    else known = false;
  }
  const still: CloudHeld[] = [];
  for (const of of held) {
    const numbers = runsOf(of.left) ?? [];
    const stay = known ? [] : numbers;
    if (known) for (const n of numbers) if (needed.has(partName(of.seed, n)) || !(await place.gone(partName(of.seed, n)))) stay.push(n);
    if (stay.length) still.push({ seed: of.seed, left: runsText(stay) });
  }
  const unfinished: CloudParts[] = [];
  for (const of of next.unfinished) if (!(await partsGone(place, of))) unfinished.push(of);
  return { ...next, names, parts, held: still, unfinished, locked: await lockedLeft(place, next.locked) };
}

// The backups sent that go: those older than the `keep` newest the place lists, not empty, as
// one an Erevos from before the check of each wrote down may never have ended there. While fewer
// than `keep` are there, or the place cannot list them now, none goes (12-21 AI-assisted security
// review). A place that cannot list its backups at all keeps by the names alone.
async function olderThanKept(place: BarePlace, names: readonly string[], keep: number): Promise<string[]> {
  if (names.length <= keep) return [];
  if (!place.backups) return names.slice(0, names.length - keep);
  const there = await place.backups().catch(() => null);
  if (!there) return [];
  let kept = 0;
  let from = names.length;
  while (from > 0 && kept < keep) {
    from--;
    const size = there.get(names[from]);
    if (size !== undefined && size !== 0) kept++;
  }
  return kept < keep ? [] : names.slice(0, from);
}

/** What an automatic backup sent to a server is given to name again earlier parts there, and told
 *  what it named (MakeOptions.earlier and made, lock/backup.ts). */
export type CloudReuse = { earlier: PartMade[]; made: (parts: PartMade[]) => void; sound?: (part: PartMade) => Promise<boolean> };

/**
 * Sends a bare backup (lock/backup.ts) to the server: first deletes there what a backup that never
 * ended left, and those beyond the `keep` newest, so a server short of room has it again; then
 * `make` makes it, giving each part as it is made, which goes at once under its own name, then the
 * backup itself, which goes last under a random name; one the server keeps locked (Locked) goes
 * under another, the folder itself locked ends it, and a name kept locked is deleted, then or
 * next time. Then deletes there the older ones it sent but
 * the `keep` newest, with the parts no backup kept there names. Returns the settings as they are
 * after it; one that failed says why in `error`. With `book` (lib/backup-ledger.ts), as automatic
 * backups give it, `make` is given the parts of the backups kept there that the folder lists whole,
 * to name again, and the book is told what it named. `stop` ends it at once, as a restore asks
 * (lib/backup-folder.ts holdAutoBackups): nothing more is kept or sent, and what went of it is
 * deleted next time, as of one the app closing cut short.
 */
export async function sendToCloud(
  cloud: CloudBackup,
  make: (part: PartSink, reuse?: CloudReuse) => Promise<Uint8Array>,
  keep: number,
  now = Date.now(),
  book?: Map<string, PartMade[]>,
  check?: CheckSent<CloudBackup>,
  stop?: AbortSignal,
): Promise<CloudBackup> {
  // What went is kept over the settings as they are NOW, never as they were when this began: a
  // backup may go for minutes, and the server stopped, another one set, a new password or the Tor
  // switch turned meanwhile stay as their owner left them. Changed so, nothing more of this
  // backup goes to the server as it was reached before (12-21 AI-assisted security review).
  let changed = false;
  const same = (now: CloudBackup) => now.url === cloud.url && now.user === cloud.user && now.password === cloud.password && !!now.tor === !!cloud.tor && now.key === cloud.key && now.pin === cloud.pin;
  const write = async (value: CloudBackup) => {
    const stored = await loadCloudBackup();
    if (stop?.aborted) throw new StoppedError('stopped');
    if (!stored || !same(stored)) changed = true;
    // Another server, or none: what this run knows went is of a place no longer set.
    if (!stored || stored.url !== cloud.url) return;
    await secureSet(CLOUD, JSON.stringify({ ...stored, ...sentOf(value) }));
  };
  const place = davPlace(cloud);
  const guarded: BarePlace = {
    ...place,
    put: async (name, bytes) => {
      if (changed) throw new CloudError(t('The server’s settings changed while the backup was going there. The next one goes with the new ones.'));
      await place.put(name, bytes);
    },
  };
  let sent: CloudBackup;
  try {
    sent = await unlessStopped(sendBare(cloud, guarded, write, make, keep, now, book, check, stop), stop);
  } catch (error) {
    if (!(error instanceof StoppedError)) throw error;
    const stored = await loadCloudBackup();
    if (!stored || stored.url !== cloud.url) return stored ?? cloud;
    const left = { ...stored, error: stoppedText() };
    await secureSet(CLOUD, JSON.stringify(left));
    return left;
  }
  // As kept: with the settings of now, or none when the server was stopped meanwhile.
  return changed ? ((await loadCloudBackup()) ?? sent) : sent;
}

/** Why a backup did not go: a restore began meanwhile. */
export const stoppedText = (): string => t('It stopped for the restore, and goes again next time.');

/**
 * Checks a backup just sent, by its name there and the settings it went with: what is wrong with it, or '' when it is whole. Only
 * once it says '' do the older ones go (sendBare), so the `keep` newest there are always checked ones.
 */
export type CheckSent<S> = (name: string, sent: S) => Promise<string>;

/**
 * Sends a bare backup to `place` as sendToCloud does to a server, from what went there before
 * (`start`), which `write` keeps as it changes: before each AHEAD parts, once the backup is there,
 * and at the end. Returns it as it is after it; one that failed says why in `error`. Once `stop`
 * says so it asks the place nothing more; whoever gave it does not wait for the end.
 */
export async function sendBare<S extends BareSent>(
  start: S,
  asked: BarePlace,
  write: (value: S) => Promise<void>,
  make: (part: PartSink, reuse?: CloudReuse) => Promise<Uint8Array>,
  keep: number,
  now = Date.now(),
  book?: Map<string, PartMade[]>,
  check?: CheckSent<S>,
  stop?: AbortSignal,
): Promise<S> {
  const place = untilSilent(asked, stop);
  let next = start;
  // Taken as it is only once written: a write that fails leaves it as it was, which is what the
  // end writes again, with why.
  const save = async (value: S) => {
    await write(value);
    next = value;
  };
  const seed = toHex(randomBytes(SEED_BYTES));
  const without = (list: CloudParts[]) => list.filter((of) => of.seed !== seed);
  try {
    if (next.unfinished.length || next.locked.length || next.names.length > keep || next.held.length) await save(await tidy(place, next, keep, book));
    let reuse: CloudReuse | undefined;
    let made: PartMade[] = [];
    if (book) {
      // The book loses the backups no longer there, as those a backup sent by hand made go.
      for (const sent of [...book.keys()]) if (!next.names.includes(sent)) book.delete(sent);
      // Those of the newest first.
      const backups = [...next.names].reverse().map((sent) => book.get(sent) ?? []);
      let earlier: PartMade[] = [];
      if (backups.some((parts) => parts.length > 0)) {
        // Only those the place lists, of their size: one deleted there, or cut short, goes again.
        const there = await place.parts();
        earlier = earlierParts(backups, (part) => there.has(part.name) && ((there.get(part.name) ?? -1) < 0 || there.get(part.name) === part.size));
      }
      // Each one read back there before it is named again: one emptied or changed, even at the same
      // size, goes anew (12-21 AI-assisted security review).
      const { read } = place;
      reuse = { earlier, made: (parts) => (made = parts), sound: read ? (part) => readsBack({ read }, part) : undefined };
    }
    // The names of its parts taken (partName), and of them those its parts went under: a name the
    // place kept locked is taken, and not gone under.
    let count = 0;
    let own = 0;
    let name = toHex(randomBytes(12));
    let sent: Uint8Array = new Uint8Array(0);
    try {
      const bytes = await make(async (part) => {
        // One the place keeps locked, as a server may for up to an hour after it cut its upload off
        // (Locked), goes under the next name; the locked one is deleted with the backup's parts.
        for (let tries = 1; ; tries++) {
          // Kept before they go, so those of a backup cut short are deleted next time. The backup
          // read this entry before its first part (lock/backup.ts), so it holds no such seed of its own.
          if (count % AHEAD === 0) await save({ ...next, unfinished: [...without(next.unfinished), { seed, count: count + AHEAD }] });
          const at = partName(seed, count);
          count++;
          try {
            await place.put(at, part);
            own++;
            return at;
          } catch (error) {
            if (!(error instanceof Locked) || tries >= LOCKED_NAMES) throw error;
          }
        }
      }, reuse);
      // One too large to come back from there (CLOUD_RESTORE_MOST) could be neither read back
      // now nor restored from inside Erevos later: said before it goes, not after every try.
      if (place.read && bytes.length > CLOUD_RESTORE_MOST) throw new CloudError(t('The backup itself is larger than {size} MB, which is more than comes back from a server. Make it into a folder instead, or keep fewer messages.', { size: String(Math.floor(CLOUD_RESTORE_MOST / (1024 * 1024))) }));
      sent = bytes;
      // The backup itself the same way, under another random name. A name kept locked may yet hold
      // it whole, should the server end that upload after all: kept before another is taken, and
      // deleted, so only the one kept stays; one the server would not delete yet goes next time.
      // Each name is kept to delete before it is written to, so an app closed while it goes leaves
      // nothing there it does not know of.
      for (let tries = 1; ; tries++) {
        if (!next.locked.includes(name)) await save({ ...next, locked: [...next.locked, name] });
        try {
          await place.put(name, bytes);
          break;
        } catch (error) {
          if (!(error instanceof Locked)) throw error;
          if (tries >= LOCKED_NAMES) throw error;
          name = toHex(randomBytes(12));
        }
      }
    } catch (error) {
      // What went of it goes again: now, if the place lets it, else next time.
      next = { ...next, locked: await lockedLeft(place, next.locked) };
      if (count && (await partsGone(place, { seed, count })) && (await place.gone(name))) next = { ...next, unfinished: without(next.unfinished) };
      throw error;
    }
    // Until it is checked there it is not one of those kept: kept as one to delete (`locked`, with
    // its own parts still `unfinished`), so a check cut short, as by the app closed, deletes it
    // next time and never one of the older ones it would have counted against (tidy).
    const shared = made.length > own;
    book?.set(name, made);
    await save({ ...next, locked: next.locked.includes(name) ? next.locked : [...next.locked, name], unfinished: [...without(next.unfinished), { seed, count }] });
    // Checked there before any older one goes: one not whole is deleted with its own parts (now, or
    // next time), counts for none of the `keep`, and the older ones stay as they were.
    let problem = '';
    // Read back first where the place can: the backup itself is small, and one not as it was sent
    // is not whole, whatever the listing says of its size.
    if (place.read) {
      try {
        const there = await place.read(name);
        if (!there || !sameBytes(there, sent)) problem = t('The backup there does not read back as it was sent.');
      } catch (error) {
        problem = (error instanceof Error ? error.message : String(error)) || t('The backup could not be checked there.');
      }
    }
    if (check && !problem) {
      try {
        problem = await check(name, next);
      } catch (error) {
        // A check that fails says so, even with no words of why.
        problem = (error instanceof Error ? error.message : String(error)) || t('The backup could not be checked there.');
      }
    }
    if (problem) {
      book?.delete(name);
      const gone = await place.gone(name);
      const partsGoneNow = !count || (await partsGone(place, { seed, count }));
      await save({
        ...next,
        locked: gone ? next.locked.filter((kept) => kept !== name) : next.locked,
        unfinished: partsGoneNow ? without(next.unfinished) : next.unfinished,
      });
      throw new Error(problem);
    }
    // Whole there: now one of those kept, and its parts are never taken for those of one that
    // never ended. One that names parts of others says so, even with none of its own.
    await save({
      ...next,
      names: [...next.names, name],
      parts: count || shared ? { ...next.parts, [name]: shared ? { seed, count, shared: true as const } : { seed, count } } : next.parts,
      locked: next.locked.filter((kept) => kept !== name),
      unfinished: without(next.unfinished),
      last: now,
      error: '',
    });
    // Then the older ones, and the names kept locked for it.
    next = await tidy(place, next, keep, book);
  } catch (error) {
    next = {
      ...next,
      error: error instanceof Error ? error.message : String(error),
    };
  }
  await write(next);
  return next;
}

/** The server's name, as the screen shows it: cloud.example.org. */
export function cloudLabel(cloud: Pick<CloudBackup, 'url'>): string {
  if (isSftp(cloud.url)) return sftpLabel(cloud.url);
  try {
    return new URL(cloud.url).host;
  } catch {
    return cloud.url;
  }
}

/** A folder on a server as the owner typed it, to restore from; with `tor`, reached only through Tor. Throws CloudError when the address is not one. */
export function cloudServer(address: string, user: string, password: string, tor = false, more: SftpMore = {}): CloudServer {
  return { url: cloudFolder(address), user: user.trim(), password, ...(tor ? { tor: true } : {}), ...sftpMore(more) };
}

// What WebDAV is asked of each file in the folder.
const LISTING =
  '<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:"><d:prop><d:getlastmodified/><d:getcontentlength/></d:prop></d:propfind>';

/** The backups in the server's folder, newest first, without their parts. Throws CloudError with why not. */
export async function listCloud(server: CloudServer): Promise<CloudFile[]> {
  return backupsAmong(await filesIn(server, isBackupName));
}

/** The files in the server's folder whose names are of `kind`, newest first, with their sizes. Throws CloudError with why not. */
export async function listFolder(server: CloudServer, kind: (name: string) => boolean): Promise<CloudFile[]> {
  return filesIn(server, kind);
}

// The files in the server's folder whose names are of `kind`, newest first: from WebDAV's listing,
// or a folder over SFTP's own. Throws CloudError with why not.
async function filesIn(server: CloudServer, kind: (name: string) => boolean): Promise<CloudFile[]> {
  if (!isSftp(server.url)) return listedInTurns(await listing(server), kind);
  // Whether the folder is there first: a listing of one that is not says so less plainly.
  const there = await reach(server, 'PROPFIND', '');
  const why = said(server, there.status);
  if (why) throw there.status === 404 ? new Missing(why) : there.status === 401 ? new NotSignedIn(why) : new CloudError(why);
  const answer = await sftpAsk(server.url, server, 'list').catch((error: unknown) => {
    throw new Unreached(t('Could not reach the server. {error}', { error: error instanceof Error ? error.message : String(error) }));
  });
  const not = sftpStatusText(answer.status);
  if (not) throw new CloudError(not);
  return sftpListed(answer.bytes)
    .filter((file) => kind(file.name))
    .sort((a, b) => b.when - a.when);
}

// The folder's WebDAV listing. Throws CloudError with why not.
async function listing(server: CloudServer): Promise<string> {
  const answer = await ask(
    'PROPFIND',
    server.url,
    { ...authorization(server), Depth: '1', 'Content-Type': 'application/xml; charset=utf-8' },
    utf8Encode(LISTING),
    undefined,
    server.tor === true,
  );
  const said = cloudStatusText(answer.status);
  if (said) throw answer.status === 404 || answer.status === 409 ? new Missing(said) : new CloudError(said);
  return decodedInTurns(answer.bytes);
}

/** How many bytes of a listing are read into text before the screen has its turn. */
const DECODED_TURN = 256 * 1024;

// A listing's bytes as text, a piece at a time, letting the screen have its turn between pieces: a
// listing of thousands of pieces is megabytes, read on the phone without its own UTF-8 (#146). Each
// piece ends just after a '>', which is never inside a character of more than one byte.
async function decodedInTurns(bytes: Uint8Array): Promise<string> {
  if (bytes.length <= DECODED_TURN) return utf8Decode(bytes);
  let out = '';
  let from = 0;
  while (from < bytes.length) {
    let to = Math.min(bytes.length, from + DECODED_TURN);
    if (to < bytes.length) {
      const cut = bytes.lastIndexOf(0x3e, to - 1);
      to = cut >= from ? cut + 1 : bytes.length;
    }
    out += utf8Decode(bytes.subarray(from, to));
    from = to;
    if (from < bytes.length) await new Promise((go) => setTimeout(go, 0));
  }
  return out;
}

/**
 * The parts of the backups in the server's folder, to restore one (lock/backup.ts): which of a
 * backup's parts' names are not there, and each one's bytes, downloaded one at a time as asked,
 * at most CLOUD_RESTORE_MOST bytes. Throws CloudError with why not.
 */
export async function cloudParts(server: CloudServer): Promise<{ missing(names: string[]): string[]; read: PartReader }> {
  const there = new Set((await filesIn(server, (name) => PART_NAME.test(name))).map((file) => file.name));
  return {
    missing: (names) => names.filter((name) => !there.has(name)),
    read: async (name) => {
      if (!PART_NAME.test(name) || !there.has(name)) return null;
      const answer = await reach(server, 'GET', name, { most: CLOUD_RESTORE_MOST });
      if (answer.status === 404) return null;
      const why = said(server, answer.status);
      if (why) throw new CloudError(why);
      return answer.bytes;
    },
  };
}

/**
 * The backups and parts in the server's folder, with their sizes (-1 where the server does not say
 * them), and each one's bytes, downloaded as asked, at most CLOUD_RESTORE_MOST: to check that a
 * backup there is whole (lib/backup-check.ts). Throws CloudError with why not.
 */
export async function cloudFiles(server: CloudServer): Promise<{ sizes: Map<string, number>; read: PartReader }> {
  const sizes = new Map((await filesIn(server, isBackupName)).map((file) => [file.name, listedSize(file)]));
  return {
    sizes,
    read: async (name) => {
      if (!sizes.has(name)) return null;
      const answer = await reach(server, 'GET', name, { most: CLOUD_RESTORE_MOST });
      if (answer.status === 404) return null;
      const why = said(server, answer.status);
      if (why) throw new CloudError(why);
      return answer.bytes;
    },
  };
}

// The fields of each <response> in a WebDAV listing, whatever prefix its namespace has: read with
// indexOf, tag by tag, never a pattern over the whole listing, which on the phone took seconds of its
// screen for a folder of thousands (#146). Each field is the first of its name in its response, as
// it says it (trimmed); a response with no href is passed over.
type ListedResponse = { href: string; length: string | null; modified: string | null };
const FIELDS = ['href', 'getcontentlength', 'getlastmodified'] as const;

function* responsesOf(xml: string): Generator<ListedResponse> {
  let at = 0;
  let inside = false;
  let found: Record<string, string> = {};
  // The field being read: its name and where its text began.
  let open: { name: string; from: number } | null = null;
  for (;;) {
    const lt = xml.indexOf('<', at);
    if (lt < 0) return;
    if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt + 4);
      if (end < 0) return;
      at = end + 3;
      continue;
    }
    if (xml.startsWith('<![CDATA[', lt)) {
      const end = xml.indexOf(']]>', lt + 9);
      if (end < 0) return;
      at = end + 3;
      continue;
    }
    const gt = xml.indexOf('>', lt + 1);
    if (gt < 0) return;
    at = gt + 1;
    const closing = xml.charCodeAt(lt + 1) === 47; /* / */
    const first = lt + (closing ? 2 : 1);
    const c = xml.charCodeAt(first);
    if (c === 63 || c === 33) continue; /* ? ! */
    let end = first;
    while (end < gt) {
      const k = xml.charCodeAt(end);
      if (k === 32 || k === 9 || k === 10 || k === 13 || k === 47) break;
      end++;
    }
    const qualified = xml.slice(first, end).toLowerCase();
    const name = qualified.slice(qualified.indexOf(':') + 1);
    const empty = !closing && xml.charCodeAt(gt - 1) === 47;
    if (name === 'response') {
      if (closing) {
        if (inside && found.href) yield { href: found.href, length: found.getcontentlength ?? null, modified: found.getlastmodified ?? null };
        inside = false;
        open = null;
      } else if (!empty) {
        inside = true;
        found = {};
        open = null;
      }
      continue;
    }
    if (!inside || !(FIELDS as readonly string[]).includes(name)) continue;
    if (!closing) {
      if (!empty && !open && found[name] === undefined) open = { name, from: gt + 1 };
    } else if (open?.name === name) {
      found[name] = xml.slice(open.from, lt).trim();
      open = null;
    }
  }
}

function listedFile(response: ListedResponse, kind: (name: string) => boolean): CloudFile | null {
  let name: string;
  try {
    name = decodeURIComponent(response.href.replace(/\/+$/, '').split('/').pop() ?? '');
  } catch {
    return null;
  }
  if (!kind(name)) return null;
  const size = response.length === null || response.length === '' ? NaN : Number(response.length);
  return { name, size: Number.isFinite(size) ? size : 0, when: Date.parse(response.modified ?? '') || 0, ...(Number.isFinite(size) ? {} : { unsized: true as const }) };
}

/** The backups a WebDAV listing (a PROPFIND's multistatus) names, newest first: only names Erevos
 *  gives, and not their parts, whose size is a whole number of full parts. */
export function backupsListed(xml: string): CloudFile[] {
  return backupsAmong(listed(xml, isBackupName));
}

/** The backups among `files` of the names Erevos gives, as backupsListed: not their parts. */
export function backupsAmong(files: CloudFile[]): CloudFile[] {
  return files.filter((file) => OLD_NAME.test(file.name) || file.size === 0 || file.size % BARE_PART !== 0);
}

// The files a WebDAV listing names whose names are of `kind`, newest first.
export function listed(xml: string, kind: (name: string) => boolean): CloudFile[] {
  const files: CloudFile[] = [];
  for (const response of responsesOf(xml)) {
    const file = listedFile(response, kind);
    if (file) files.push(file);
  }
  return files.sort((a, b) => b.when - a.when);
}

/** How many responses a listing reads before it lets the screen have its turn. */
const LISTED_TURN = 400;

// As listed, letting the screen have its turn every LISTED_TURN responses: a folder of thousands of
// pieces (a Collection's) is read without a stall.
async function listedInTurns(xml: string, kind: (name: string) => boolean): Promise<CloudFile[]> {
  const files: CloudFile[] = [];
  let n = 0;
  for (const response of responsesOf(xml)) {
    const file = listedFile(response, kind);
    if (file) files.push(file);
    if (++n % LISTED_TURN === 0) await new Promise((go) => setTimeout(go, 0));
  }
  return files.sort((a, b) => b.when - a.when);
}

/** Downloads the backup `name` from the server, at most `most` bytes (CLOUD_RESTORE_MOST at most):
 *  a larger answer is stopped as it comes. Throws CloudError with why not. */
export async function fetchFromCloud(server: CloudServer, name: string, most: number = CLOUD_RESTORE_MOST): Promise<Uint8Array> {
  if (!isBackupName(name)) throw new CloudError(t('That file is not an Erevos backup.'));
  const cap = Math.min(most, CLOUD_RESTORE_MOST);
  const answer = await reach(server, 'GET', name, { most: cap });
  const why = said(server, answer.status);
  if (why) throw new CloudError(why);
  if (answer.bytes.length > cap) throw new CloudError(tooLargeText(cap));
  return answer.bytes;
}
