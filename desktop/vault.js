// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * The portable Windows app's own lock (main.js, PORTABLE): its keystore, secrets.json, is sealed with
 * a key made from a passphrase the owner types at each start, and not with Windows' key of the
 * account (DPAPI), which opens on one computer, for one Windows user, only. So the folder goes from
 * computer to computer on a USB stick, and a stick that is lost opens nothing without the passphrase.
 *
 * vault.json, in the data folder beside secrets.json, holds only how the key is made (scrypt, its
 * cost and a random salt) and a known text sealed with that key, to tell a wrong passphrase from a
 * right one: the passphrase and the key are in this process's memory only, never on the disk.
 * Each value of the keystore is sealed with AES-256-GCM under that key, with a fresh random nonce,
 * bound to its own name (the additional data), so a sealed value cannot be moved to another name.
 */
const crypto = require('node:crypto');

const VERSION = 1;
// scrypt with N = 2^17, r = 8, p = 1: 128 MB of memory and about half a second for each try on a
// computer of today, as OWASP asks of scrypt at least. Kept in vault.json, so a later Erevos may
// ask more of a new vault and still open this one.
const COST = { N: 2 ** 17, r: 8, p: 1 };
// The most any vault.json may ask for: a file that asks for more is not Erevos's (or is broken),
// and could stall the computer.
const COST_MOST = { N: 2 ** 20, r: 16, p: 4 };
const MEMORY_MOST = 2 ** 30;
const CHECK_TEXT = 'erevos-portable-vault';
const CHECK_NAME = 'vault-check';
/** The shortest passphrase taken: a lost stick is guessed at offline, at the speed scrypt allows. */
const PASSPHRASE_LEAST = 8;
const PASSPHRASE_MOST = 1024;

/** The passphrase as one form of its letters, so the same words typed on another keyboard open it too. */
const normal = (passphrase) => String(passphrase).normalize('NFC');

function deriveKey(passphrase, salt, cost) {
  const { N, r, p } = cost;
  return new Promise((resolve, reject) => {
    crypto.scrypt(normal(passphrase), salt, 32, { N, r, p, maxmem: 256 * N * r + 1024 * 1024 }, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

/** `text` sealed under `key`, bound to `name`: nonce, then the sealed bytes, then the tag, in base64. */
function seal(key, name, text) {
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(Buffer.from(`erevos:${name}`, 'utf8'));
  const sealed = Buffer.concat([cipher.update(Buffer.from(String(text), 'utf8')), cipher.final()]);
  return Buffer.concat([nonce, sealed, cipher.getAuthTag()]).toString('base64');
}

/** What seal() sealed under `key` for `name`; throws when the key, the name or the bytes are not those. */
function open(key, name, value) {
  const bytes = Buffer.from(String(value), 'base64');
  if (bytes.length < 12 + 16) throw new Error('sealed value too short');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(`erevos:${name}`, 'utf8'));
  decipher.setAuthTag(bytes.subarray(bytes.length - 16));
  return Buffer.concat([decipher.update(bytes.subarray(12, bytes.length - 16)), decipher.final()]).toString('utf8');
}

/** Whether `head` (vault.json, read) is one this Erevos can open. */
function readable(head) {
  if (!head || typeof head !== 'object' || head.v !== VERSION || head.kdf !== 'scrypt') return false;
  const { N, r, p } = head;
  const whole = (n, most) => Number.isInteger(n) && n >= 1 && n <= most;
  if (!whole(N, COST_MOST.N) || (N & (N - 1)) !== 0 || N < 2 ** 14 || !whole(r, COST_MOST.r) || !whole(p, COST_MOST.p)) return false;
  // scrypt takes 128 · N · r bytes of memory: 1 GB at most, whatever N and r ask each.
  if (128 * N * r > MEMORY_MOST) return false;
  return typeof head.salt === 'string' && Buffer.from(head.salt, 'base64').length >= 16 && typeof head.check === 'string';
}

/** Why a new passphrase is not taken ('short', 'long'), or null. */
function refusal(passphrase) {
  const length = [...normal(passphrase)].length;
  if (length < PASSPHRASE_LEAST) return 'short';
  if (length > PASSPHRASE_MOST) return 'long';
  return null;
}

/** A new vault for `passphrase`: its head, for vault.json, and its key, for this run's memory. */
async function create(passphrase, cost = COST) {
  const salt = crypto.randomBytes(16);
  const key = await deriveKey(passphrase, salt, cost);
  const head = { v: VERSION, kdf: 'scrypt', ...cost, salt: salt.toString('base64'), check: seal(key, CHECK_NAME, CHECK_TEXT) };
  return { head, key };
}

/** The key of `head` for `passphrase`, or null when it is not the passphrase. Throws when `head` is not readable. */
async function unlock(head, passphrase) {
  if (!readable(head)) throw new Error('vault.json is not one Erevos can open');
  const key = await deriveKey(passphrase, Buffer.from(head.salt, 'base64'), head);
  try {
    if (open(key, CHECK_NAME, head.check) === CHECK_TEXT) return key;
  } catch {
    // Not the passphrase.
  }
  key.fill(0);
  return null;
}

/** How long to wait before the next try, after `wrong` wrong passphrases in a row: none for the first few, then longer each time, 60 s at most. */
function pause(wrong) {
  if (wrong < 3) return 0;
  return Math.min(60_000, 1000 * 2 ** (wrong - 3));
}

module.exports = { COST, PASSPHRASE_LEAST, create, unlock, seal, open, readable, refusal, pause };
