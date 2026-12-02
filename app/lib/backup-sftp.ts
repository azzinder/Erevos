// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { canSftp, canTor, sftp, sftpKey } from './core';
import { utf8Decode } from './crypto';
import { t } from './i18n';
import { throughTor, torFor, torForChat } from './relay';
import { secureGet, secureSet } from './secure';

// Backups sent to a folder on the owner's own server over SSH (SFTP), beside WebDAV
// (lib/backup-cloud.ts, which sends the same bare backups either way): any server one signs in to
// with SSH takes them, with nothing more installed there. The core speaks SSH
// (crates/erevos-tor/src/sftp.rs), on the phone only: a computer's and the web app's have none.
//
// What goes is what goes over WebDAV: backups encrypted on the phone before they leave it, and
// their parts, under random names. The server is known by its key: before the phone signs in the
// first time it asks the server's key alone (`key`), shows its fingerprint to the owner, and keeps
// it with the server's settings (`pin`); from then on a server with another key is told nothing,
// no password and no file (495).
//
// The phone signs in with a password, with a key of its own (phoneKey: made once, kept in the
// keystore, its public line shown to paste into the server's authorized_keys), or both.
//
// Through Tor as backups over WebDAV go (lib/net-http.ts): with the server's own Tor switch only
// through Tor, started for it; else as the open space's Tor way says, straight when Tor is not
// ready or fails unless the space sends everything through Tor.

/** A folder over SFTP, as its address says it: sftp://host:port/folder/ from the server's root, sftp://host:port/~/folder/ from the user's home. */
export type SftpPlace = { host: string; port: number; folder: string };

/** Who signs in there and how, and the server's key kept (''; none yet). */
export type SftpSign = { user: string; password: string; key?: string; pin?: string; tor?: boolean };

export const SFTP_SCHEME = 'sftp://';

/** Whether an address is a folder's over SFTP. */
export const isSftp = (address: string): boolean => address.trim().toLowerCase().startsWith(SFTP_SCHEME);

const HOST = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*|\[[0-9a-f:]+\])$/i;

/** Why what was typed is not a folder over SFTP. */
export class SftpAddressError extends Error {}

/**
 * The address of a folder over SFTP from what the owner typed: the server (example.org, or an IP
 * address), its port (22 when empty) and the folder, from the server's root when it starts with /
 * (/srv/backups), else from the user's home there (backups). Throws SftpAddressError with why not.
 */
export function sftpAddress(host: string, port: string, folder: string): string {
  const name = host.trim().replace(/^sftp:\/\//i, '').replace(/^ssh:\/\//i, '').replace(/\/+$/, '');
  if (name.includes('@')) throw new SftpAddressError(t('Put the user name in its own field, not in the address.'));
  if (!HOST.test(name)) throw new SftpAddressError(t('That is not a server address. It is a name like example.org, or an IP address.'));
  const number = port.trim() === '' ? 22 : Number(port.trim());
  if (!Number.isInteger(number) || number < 1 || number > 65535) throw new SftpAddressError(t('The port is a number from 1 to 65535. SSH usually has 22.'));
  const path = folder.trim().replace(/\/+$/, '');
  // Nothing a folder's name has no use for, nor a step back out of it.
  if (/[\u0000-\u001f?#]/.test(path) || path.split('/').includes('..')) throw new SftpAddressError(t('That is not a folder. Type its path on the server, like backups or /srv/backups.'));
  const from = folder.trim().startsWith('/') ? path : `/~${path ? `/${path}` : ''}`;
  return `${SFTP_SCHEME}${name.toLowerCase()}:${number}${from}/`;
}

/** The folder an SFTP address names; null when it is not one Erevos wrote. */
export function sftpPlace(address: string): SftpPlace | null {
  const found = /^sftp:\/\/([^/:[\]]+|\[[0-9a-f:]+\]):(\d{1,5})(\/.*)$/i.exec(address.trim());
  if (!found) return null;
  const port = Number(found[2]);
  if (!HOST.test(found[1]) || port < 1 || port > 65535) return null;
  const path = found[3].replace(/\/+$/, '');
  const folder = path === '/~' ? '' : path.startsWith('/~/') ? path.slice(3) : path === '' ? '/' : path;
  return { host: found[1].replace(/^\[|\]$/g, ''), port, folder };
}

/** The server's name as the screen shows it: example.org, with its port when it is not 22. */
export function sftpLabel(address: string): string {
  const place = sftpPlace(address);
  if (!place) return address;
  const host = place.host.includes(':') ? `[${place.host}]` : place.host;
  return place.port === 22 ? host : `${host}:${place.port}`;
}

/** What the server said: a status as backups over WebDAV read one (200, 401, 403, 404, 413, 495, 500), its key's fingerprint, and what came. */
export type SftpAnswer = { status: number; fingerprint: string; bytes: Uint8Array };

/** What is asked of the folder: the server's key alone before any sign-in, whether the folder is there, its files, or one file put, taken or deleted. */
export type SftpOp = 'key' | 'check' | 'list' | 'put' | 'get' | 'delete';

/** How the folder is asked: the core's, or the checks' own server. */
export type SftpAsk = (place: SftpPlace, sign: SftpSign, op: SftpOp, name: string, body: Uint8Array | undefined, most: number, tor: boolean) => Promise<SftpAnswer>;

const viaCore: SftpAsk = async (place, sign, op, name, body, most, tor) => {
  const head = JSON.stringify({ host: place.host, port: place.port, folder: place.folder, user: sign.user, password: sign.password, key: sign.key ?? '', pin: sign.pin ?? '', tor, op, name, most });
  const answer = await sftp(head, body ?? new Uint8Array(0));
  const length = answer[2] ?? 0;
  return { status: ((answer[0] ?? 0) << 8) | (answer[1] ?? 0), fingerprint: utf8Decode(answer.slice(3, 3 + length)), bytes: answer.slice(3 + length) };
};

let ask = viaCore;
let can: () => boolean = canSftp;

/** For the checks: a server of their own, or the core's again with null. */
export function setSftpAsk(next: SftpAsk | null): void {
  ask = next ?? viaCore;
  can = next ? () => true : canSftp;
}

/** Whether this Erevos sends backups over SFTP: the phone's, not a computer's nor the web app's. */
export const sftpHere = (): boolean => can();

/** Why nothing went: this Erevos has no SFTP, or its Tor is not ready while all goes through it. */
export class SftpNotSent extends Error {}

/**
 * One thing asked of the folder at `address`. With `sign.tor` only through Tor, started for it;
 * else as the open space's Tor way says, straight when Tor is not ready or fails, unless the space
 * sends everything through Tor. Throws SftpNotSent when it cannot go at all, else an Error when
 * the server could not be reached.
 */
export async function sftpAsk(address: string, sign: SftpSign, op: SftpOp, name = '', body?: Uint8Array, most = 0): Promise<SftpAnswer> {
  const place = sftpPlace(address);
  if (!place) throw new SftpNotSent(t('That is not a server address. It is a name like example.org, or an IP address.'));
  if (!can()) throw new SftpNotSent(t('Backups over SSH go from the phone only: this Erevos has none.'));
  // Only the server's key itself is asked of a server whose key is not kept: nothing signs in there.
  if (op !== 'key' && !sign.pin) throw new SftpNotSent(t('Erevos has not kept this server’s key yet, so nothing was sent to it. Add the server again.'));
  if (sign.tor) {
    if (!canTor()) throw new SftpNotSent(t('This goes only through Tor, which this build of Erevos does not have.'));
    await torForChat();
    return ask(place, sign, op, name, body, most, true);
  }
  if (!(canTor() && torFor(false))) {
    if (throughTor()) throw new SftpNotSent(t('Tor is not ready.'));
    return ask(place, sign, op, name, body, most, false);
  }
  try {
    return await ask(place, sign, op, name, body, most, true);
  } catch (error) {
    if (throughTor()) throw error;
    return ask(place, sign, op, name, body, most, false);
  }
}

/** What an SFTP server's status says, in words; null when all went well. */
export function sftpStatusText(status: number): string | null {
  if (status >= 200 && status < 300) return null;
  if (status === 401) return t('The server did not take that user name with the password or with Erevos’s key.');
  if (status === 403) return t('The server does not let that user read or write in that folder.');
  if (status === 404) return t('That folder is not on the server. Make it there first.');
  if (status === 495) return t('The server’s key is not the one Erevos kept for it, so nothing was sent. If the server was set up again, remove it here and add it again; if not, someone may be standing between you and it.');
  return t('The server could not do it ({status}). It may have no room left.', { status });
}

const KEY = 'erevos.backup-sftp-key';

/** The phone's own SSH key, made the first time it is asked for and kept in the keystore: its private half, and the line of its public half for the server's authorized_keys. */
export async function phoneKey(): Promise<{ private: string; public: string }> {
  try {
    const kept = JSON.parse((await secureGet(KEY)) ?? 'null') as { private?: unknown; public?: unknown } | null;
    if (kept && typeof kept.private === 'string' && typeof kept.public === 'string' && kept.public.startsWith('ssh-')) return { private: kept.private, public: kept.public };
  } catch {
    // Not one Erevos wrote: a new one is made.
  }
  const made = await sftpKey();
  // Named, so the owner knows the line again in authorized_keys.
  const key = { private: made.private, public: `${made.public.trim().split(/\s+/).slice(0, 2).join(' ')} erevos-backup` };
  await secureSet(KEY, JSON.stringify(key));
  return key;
}

/** The files a listing over SFTP names (the answer to `list`): name, size and when, milliseconds. */
export function sftpListed(bytes: Uint8Array): { name: string; size: number; when: number }[] {
  let value: unknown;
  try {
    value = JSON.parse(utf8Decode(bytes));
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const files: { name: string; size: number; when: number }[] = [];
  for (const each of value as { name?: unknown; size?: unknown; when?: unknown }[]) {
    if (!each || typeof each.name !== 'string') continue;
    files.push({ name: each.name, size: typeof each.size === 'number' ? each.size : 0, when: typeof each.when === 'number' ? each.when : 0 });
  }
  return files;
}

/**
 * The fingerprint of the key of the server at `address`, asked before anything is signed in there,
 * for the owner to see and Erevos to keep (`pin`). Throws an Error with why it could not be asked.
 */
export async function sftpSeen(address: string, tor: boolean): Promise<string> {
  const answer = await sftpAsk(address, { user: '-', password: '', ...(tor ? { tor: true } : {}) }, 'key');
  if (answer.status !== 200 || !answer.fingerprint) throw new Error(sftpStatusText(answer.status) ?? t('The server did not show its key.'));
  return answer.fingerprint;
}
