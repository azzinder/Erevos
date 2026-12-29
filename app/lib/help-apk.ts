// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';
import type { Http } from './net-http';

// The APK of Erevos Help (help/), downloaded by Erevos itself, so that a tap on its link in the guide or
// in Settings opens no web page (lib/help-install.ts). It goes to Android's installer only when it is
// Erevos Help and signed as this Erevos is; Android asks its own question before it installs anything.

/** Where it is: on the page of Erevos's latest stable release, one file for every edition. */
export const HELP_APK = 'https://github.com/azzinder/erevos-releases/releases/latest/download/erevos-help-android.apk';
export const HELP_PACKAGE = 'app.erevos.help';

/** It is about 100 KB: an answer over this is not it. */
export const HELP_MOST = 8 * 1024 * 1024;
/** The connection may bring nothing for this long, ms. */
export const HELP_QUIET = 30_000;

export type HelpDownload = {
  /** Whether the owner asked that such a download show no internet address: the space's Everything through Tor, or Updates' own switch. */
  hidden(): Promise<boolean>;
  get: Http;
  /** Keeps the bytes in the cache, and says where. */
  keep(bytes: Uint8Array): string;
  drop(): void;
  /** '' when the package kept is `pkg` signed as this Erevos is (NearbyApk.kt signedAsThis). */
  trouble(path: string, pkg: string): Promise<string>;
  /** Opens Android's installer with it. */
  open(): Promise<void>;
};

let running: Promise<void> | null = null;

/** Downloads it, checks it and opens Android's installer. A second tap meanwhile waits for the first. Throws in words. */
export function takeHelp(on: HelpDownload, quiet = HELP_QUIET): Promise<void> {
  running ??= take(on, quiet).finally(() => {
    running = null;
  });
  return running;
}

async function take(on: HelpDownload, quiet: number): Promise<void> {
  // GitHub would see the internet address the owner asked to keep from such places.
  if (await on.hidden()) {
    throw new Error(t('Erevos Help was not downloaded: it comes from GitHub without Tor, which would show your internet address. Turn Tor in Erevos off for a moment, or download it from the releases page in Tor Browser.'));
  }
  const stop = new AbortController();
  let silent = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const alive = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      silent = true;
      stop.abort();
    }, quiet);
  };
  alive();
  let bytes: Uint8Array;
  try {
    const answer = await on.get('GET', HELP_APK, { 'Cache-Control': 'no-cache' }, undefined, HELP_MOST, { signal: stop.signal, alive, bounded: () => undefined });
    if (answer.status !== 200 || answer.bytes.length === 0) throw new Error(t('Erevos Help could not be downloaded. Try again later.'));
    bytes = answer.bytes;
  } catch (error) {
    if (silent) throw new Error(t('Erevos Help could not be downloaded. Try again later.'));
    throw error;
  } finally {
    clearTimeout(timer);
  }
  const path = on.keep(bytes);
  let trouble: string;
  try {
    trouble = await on.trouble(path, HELP_PACKAGE);
  } catch {
    trouble = 'not-apk';
  }
  if (trouble !== '') {
    on.drop();
    throw new Error(t('What was downloaded is not Erevos Help signed as this Erevos is. Nothing was installed.'));
  }
  await on.open();
}
