// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The list of Meshtastic firmware tested with Erevos, on Erevos's server, read (lib/firmware.ts).

/** Where the list of tested firmware is. */
export const FIRMWARE_LIST = 'https://erevos.lphl.nekten.eu/firmware/index.json';
/** The largest package taken. */
export const PACKAGE_MOST = 4 * 1024 * 1024;

/**
 * The firmware tested with Erevos, by version, with its package's SHA-256: only these are offered,
 * whatever the server lists, so one who had the server could not give the radios another. A new
 * one comes with a new version of Erevos. None yet: each is added once tested on the T114s.
 */
export const TESTED: Readonly<Record<string, string>> = {};

/** A firmware the server lists: for the T114, its version, package, size and SHA-256. */
export type FirmwareOffer = { version: string; url: string; size: number; sha256: string };

/** The firmware the list says, those that are well formed and tested (TESTED): T114's only, packages from Erevos's server over HTTPS. */
export function readFirmware(text: string, list = FIRMWARE_LIST, tested: Readonly<Record<string, string>> = TESTED): FirmwareOffer[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }
  const all = (parsed as { firmware?: unknown })?.firmware;
  if (!Array.isArray(all)) return [];
  const origin = new URL(list).origin;
  const offers: FirmwareOffer[] = [];
  for (const f of all as Record<string, unknown>[]) {
    if (!f || f.hw !== 'heltec-mesh-node-t114') continue;
    const { version, url, size, sha256: hash } = f;
    if (typeof version !== 'string' || !/^\d+\.\d+\.\d+(\.[0-9a-f]{4,12})?$/.test(version)) continue;
    if (typeof url !== 'string' || typeof size !== 'number' || !Number.isSafeInteger(size) || size <= 0 || size > PACKAGE_MOST) continue;
    if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash) || tested[version] !== hash) continue;
    let at: URL;
    try {
      at = new URL(url, list);
    } catch {
      continue;
    }
    if (at.protocol !== 'https:' || at.origin !== origin) continue;
    offers.push({ version, url: at.href, size, sha256: hash });
  }
  return offers.sort((a, b) => compareVersions(b.version, a.version));
}

/** Which version is newer: below 0 when `a` is older than `b`, by their three numbers. */
export function compareVersions(a: string, b: string): number {
  const numbers = (v: string) => v.split('.').slice(0, 3).map((n) => Number.parseInt(n, 10) || 0);
  const [x, y] = [numbers(a), numbers(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}
