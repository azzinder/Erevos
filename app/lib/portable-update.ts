// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { t } from './i18n';
import { SHELL, shellFetch, shellSystem } from './shell';

// «Update the stick»: the portable app (desktop/main.js PORTABLE, Erevos.exe and Erevos.AppImage
// over one folder data) updates both halves itself (desktop/portable-update.js). The shell checks
// the release key's signature of the release's SHA256SUMS, downloads the zip only when signed, and
// takes it only when its SHA-256 is the signed one; this page asks, shows how far, and says why not.

/** Whether this is the portable app, which updates itself (asked once the shell said what it is). */
export function isPortable(): boolean {
  return SHELL === 'electron' && shellSystem() === 'portable';
}

type State = { step: 'idle' | 'downloading' | 'unpacking' | 'ready' | 'applying' | 'failed'; received: number; total: number; error: string };
export type StickProgress = { received: number; total: number; unpacking: boolean };

/** Why the shell would not start (desktop/portable-update.js start), in the owner's words. */
export function whyNot(why: string, version: string, error = ''): string {
  switch (why) {
    case 'not yet':
      return t('Erevos {version} is out, but the release computer has not signed it yet, so it does not install. Try again later.', { version });
    case 'refused':
      return t("Erevos {version} is out, but the signature on the web app's server does not match it, or this Erevos could not check it, so it does not install. Try again later.", { version });
    case 'none':
      return t('Erevos {version} has no zip for the stick. Take the files by hand: User guide → Updates.', { version });
    case 'not newer':
      return t('Erevos is up to date ({version}).', { version });
    case 'folder':
      return t('The name of the folder on the stick holds a sign (% ^ & ! " < > |) that stops Windows from putting the update in place. Rename the folder, or take the zip by hand: User guide → Updates.');
    case 'unreachable':
      return t("Erevos {version} is out, but the web app's server, which holds the release computer's signature of it, could not be reached ({error}), so it does not install. Check the internet connection and try again.", { version, error });
    default:
      return t('The stick could not be updated. Try again later.');
  }
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Downloads, checks and unpacks `version` onto the stick, telling `onProgress` how far. Resolves
 * once it is ready to be put in place (applyStick), throws with the owner's words when it is not.
 */
export async function prepareStick(version: string, onProgress: (progress: StickProgress) => void, signal: AbortSignal): Promise<void> {
  const answer = await shellFetch('/__portable', { method: 'POST', body: JSON.stringify({ version }) });
  const told = (await answer.json()) as { started?: boolean; why?: string; error?: string };
  if (!told.started) throw new Error(whyNot(told.why ?? '', version, told.error));
  for (;;) {
    if (signal.aborted) {
      await shellFetch('/__portable', { method: 'DELETE' }).catch(() => undefined);
      throw new Error(t('The update of the stick was stopped. Nothing was changed.'));
    }
    const state = (await (await shellFetch('/__portable')).json()) as State;
    if (state.step === 'ready') return;
    if (state.step === 'failed') throw new Error(t('The update of the stick stopped: {error}. Nothing was changed: try again.', { error: state.error }));
    onProgress({ received: state.received, total: state.total, unpacking: state.step === 'unpacking' });
    await pause(500);
  }
}

/** Puts it in place: Erevos closes, changes its files for Windows and Linux, and opens again. */
export async function applyStick(): Promise<void> {
  await shellFetch('/__portable?apply=1', { method: 'POST' });
}

/** Drops what was downloaded. */
export async function dropStick(): Promise<void> {
  await shellFetch('/__portable', { method: 'DELETE' }).catch(() => undefined);
}
