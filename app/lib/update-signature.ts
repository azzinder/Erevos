// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';
import { canSignPq, canVerify, pqVerify, verifySignature } from './core';
import { fromBase64, utf8Encode } from './crypto';
import { LPHL_WEB } from './servers';
import { wireOf, type ChannelName } from './update-channel';
import type { ChannelRelease, Release } from './updates';

// An Android update trusts more than GitHub. The release workflow signs the APK with a key kept
// in GitHub, and version.json, whose size and SHA-256 Check for updates checks, comes from the same
// workflow: whoever held the GitHub account could put an APK of their own in both. So the release
// computer, which signs the web app with its key kept offline (pwa/README.md), also signs what it
// found in the release, the APK's build and SHA-256 (deploy/web/publish.sh, pwa/release.mjs), and
// serves that beside the web app. Check for updates installs an APK only when that statement is
// signed by the key and names the same build and SHA-256 as version.json; until the release
// computer has signed a release, the release is not installed.

/** The release key's public half, as pwa/release-key.pub has it. */
export const RELEASE_KEY = 'pjWWvp05rToqI0/s1RBLqST1pOf8OnLzMW2m3L8NhGA=';

/**
 * The spare release key's public half, as pwa/release-key-spare.pub has it. Its private half was
 * made apart, is kept offline, and signs nothing while the first key is safe and at hand. Should
 * the first be lost, releases signed with the spare still install; should it be stolen, a release
 * signed with the spare takes the first out of this list (docs/what-if.md). The maintainer's
 * decision after the 12-21 AI-assisted security review: until then one key, with no way on.
 */
export const SPARE_KEY = '+ljaNdXQQjtstTmRgCPTtQe8fK4S00TPL8zuxu1kKuE=';

/**
 * The post-quantum halves of the two (ML-DSA-65), as pwa/release-key-pq.pub and
 * pwa/release-key-spare-pq.pub have them, made by the release computer on 2026-12-25
 * (release.mjs keygen-pq). A release needs both signatures of the same key, so that a
 * quantum computer built later, which could make the Ed25519 one, still signs nothing.
 */
export const RELEASE_KEY_PQ = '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';
export const SPARE_KEY_PQ = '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';

/** A release key: its Ed25519 public half and, once it has one, its ML-DSA-65 one. */
export type ReleaseKey = { key: string; pq: string };

/** The keys a release may be signed with: either one is enough, with both its halves. */
export const RELEASE_KEYS: readonly ReleaseKey[] = [
  { key: RELEASE_KEY, pq: RELEASE_KEY_PQ },
  { key: SPARE_KEY, pq: SPARE_KEY_PQ },
];

/** A key, or several of which one is enough; a string is one with no post-quantum half. */
export type Keys = string | ReleaseKey | readonly (string | ReleaseKey)[];

const eachOf = (key: Keys): readonly ReleaseKey[] => (typeof key === 'string' || 'key' in key ? [key] : key).map((one) => (typeof one === 'string' ? { key: one, pq: '' } : one));

/** Whether any of these keys has a post-quantum half, and so signs twice. */
export const hasPq = (key: Keys): boolean => eachOf(key).some(({ pq }) => pq !== '');

/**
 * Whether `signature` is `data` signed with `key`, or with one of them; where that key has a
 * post-quantum half, `pq` (base64, whatever the server gave) must be its signature too.
 */
export async function signedWith(key: Keys, data: Uint8Array, signature: Uint8Array, pq?: unknown): Promise<boolean> {
  for (const one of eachOf(key)) {
    if (!(await verifySignature(fromBase64(one.key), data, signature).catch(() => false))) continue;
    if (one.pq === '' || (await signedPq(one.pq, data, pq))) return true;
  }
  return false;
}

async function signedPq(key: string, data: Uint8Array, signature: unknown): Promise<boolean> {
  if (typeof signature !== 'string' || !canSignPq()) return false;
  try {
    // As the core signs any statement, under the name `release` (pwa/release.mjs signPq).
    return await pqVerify(fromBase64(key), 'release', data, fromBase64(signature.trim()));
  } catch {
    return false;
  }
}

/** Where the release computer serves the statement: beside the web app. */
export const STATEMENT_URL = `${LPHL_WEB}/android-update.json`;

/** What the release key signs for an APK, as pwa/release.mjs androidStatement makes it. */
export function statementOf(build: number, sha256: string): string {
  return `erevos android update v1\nbuild ${build}\nsha256 ${sha256}\n`;
}

/** Whether `text` (android-update.json) is the statement for this release's APK, signed by `key`. */
export async function signsRelease(text: string, release: Release, key: Keys = RELEASE_KEYS): Promise<boolean> {
  if (!release.apk || !canVerify()) return false;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return false;
  }
  const d = (data ?? {}) as Partial<Record<'statement' | 'signature' | 'pq', unknown>>;
  if (typeof d.statement !== 'string' || typeof d.signature !== 'string') return false;
  if (d.statement !== statementOf(release.build, release.apk.sha256)) return false;
  const signature = fromBase64(d.signature);
  if (signature.length !== 64) return false;
  return signedWith(key, utf8Encode(d.statement), signature, d.pq);
}

/**
 * Whether android-update.json (`text`, null when the server has none) lets `release` install:
 * signed; not signed yet, when there is none or it is still the statement of an older build; or
 * refused, when it names this release (or none) and does not check.
 */
export async function signingOf(text: string | null, release: Release, key: Keys = RELEASE_KEYS): Promise<'signed' | 'not yet' | 'refused'> {
  if (text === null) return 'not yet';
  if (await signsRelease(text, release, key)) return 'signed';
  let statement: unknown;
  try {
    statement = (JSON.parse(text) as { statement?: unknown } | null)?.statement;
  } catch {
    return 'refused';
  }
  const build = typeof statement === 'string' ? /^erevos android update v1\nbuild (\d+)\n/.exec(statement)?.[1] : undefined;
  return build && Number(build) < release.build ? 'not yet' : 'refused';
}

/** The statement the release computer serves now, or null when there is none. Throws when its server cannot be reached. */
export async function fetchStatement(fetchImpl: typeof fetch = fetch): Promise<string | null> {
  const res = await fetchImpl(STATEMENT_URL, { headers: { 'Cache-Control': 'no-cache' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(t('The web app\'s server answered {status}.', { status: res.status }));
  return res.text();
}

// Since there are several channels (lib/update-channel.ts), the release computer signs each apart, in
// android-update-<channel>.json beside android-update.json, with a statement that names the channel
// and the release's name too: so a statement of one channel never lets another's package install,
// and the notice of a new version (lib/release-notice.ts) reads the name from it. android-update.json
// stays, for Erevos's own channel, as every Erevos before reads it.

/** Where the release computer serves a channel's statement. */
export function channelStatementUrl(name: ChannelName): string {
  return STATEMENT_URL.replace(/android-update\.json$/, `android-update-${wireOf(name)}.json`);
}

/** What the release key signs for a channel's APK, as pwa/release.mjs channelStatement makes it: `name` as published (wireOf). */
export function channelStatementOf(name: string, version: string, build: number, sha256: string): string {
  return `erevos android update v2\nchannel ${name}\nname ${version}\nbuild ${build}\nsha256 ${sha256}\n`;
}

const V2 = /^erevos android update v2\nchannel (erevos|erevos-beta|plus|plus-beta|erevos-plus|erevos-plus-beta|lite|lite-beta)\nname ([0-9a-z.-]{1,40})\nbuild ([1-9]\d*)\nsha256 ([0-9a-f]{64})\n$/;

/** A channel's statement as it reads, when signed by `key`: its channel as published (wireOf), name, build and SHA-256; null for anything else. */
export async function readChannelStatement(text: string, key: Keys = RELEASE_KEYS): Promise<{ channel: string; name: string; build: number; sha256: string } | null> {
  if (!canVerify()) return null;
  let d: Partial<Record<'statement' | 'signature' | 'pq', unknown>>;
  try {
    d = (JSON.parse(text) ?? {}) as typeof d;
  } catch {
    return null;
  }
  if (typeof d.statement !== 'string' || typeof d.signature !== 'string') return null;
  const m = V2.exec(d.statement);
  if (!m) return null;
  let signature: Uint8Array;
  try {
    signature = fromBase64(d.signature.trim());
  } catch {
    return null;
  }
  if (signature.length !== 64 || !(await signedWith(key, utf8Encode(d.statement), signature, d.pq))) return null;
  return { channel: m[1]!, name: m[2]!, build: Number(m[3]), sha256: m[4]! };
}

/**
 * Whether the statement of `release`'s channel (`text`, null when the server has none) lets it
 * install: signed, when it is signed and names that channel, the release's name, build and SHA-256;
 * not yet, when there is none or it names an older build; else refused.
 */
export async function channelSigningOf(text: string | null, release: ChannelRelease, key: Keys = RELEASE_KEYS): Promise<'signed' | 'not yet' | 'refused'> {
  if (text === null || !release.apk) return text === null ? 'not yet' : 'refused';
  const read = await readChannelStatement(text, key);
  const wire = wireOf(release.channel);
  if (read && read.channel === wire && read.name === release.version && read.build === release.build && read.sha256 === release.apk.sha256) return 'signed';
  if (read && read.channel === wire && read.build < release.build) return 'not yet';
  let statement: unknown;
  try {
    statement = (JSON.parse(text) as { statement?: unknown } | null)?.statement;
  } catch {
    return 'refused';
  }
  const build = typeof statement === 'string' ? /\nbuild (\d+)\n/.exec(statement)?.[1] : undefined;
  return !read && build && Number(build) < release.build ? 'not yet' : 'refused';
}

/**
 * Whether `release` may install, by its channel's statement on the release computer's server. For
 * Erevos's own channel, while the server has no android-update-erevos.json yet, android-update.json
 * as before. Throws when the server cannot be reached.
 */
export async function releaseSigning(release: ChannelRelease, fetchImpl: typeof fetch = fetch, key: Keys = RELEASE_KEYS): Promise<'signed' | 'not yet' | 'refused'> {
  const res = await fetchImpl(channelStatementUrl(release.channel), { headers: { 'Cache-Control': 'no-cache' } });
  if (res.status === 404) return release.channel === 'erevos' ? signingOf(await fetchStatement(fetchImpl), release, key) : 'not yet';
  if (!res.ok) throw new Error(t('The web app\'s server answered {status}.', { status: res.status }));
  return channelSigningOf(await res.text(), release, key);
}
