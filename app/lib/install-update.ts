// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { installPackage } from './android-installer';
import { FDROID } from './distribution';
import { readKept, type AskedBy, type KeptPackage } from './install-way';
import { sha256Stream } from './sha256-stream';
import type { UpdateEdition } from './update-channel';
import { DOWNLOAD_TRIES, stalled, type Release } from './updates';
import { t } from './i18n';

// Android installs the new APK itself, as in LPHL FASOULI; elsewhere the download page opens
// instead (install-update.web.ts). The F-Droid build never does: F-Droid updates it.

export const canInstall = Platform.OS === 'android' && !FDROID;

const folder = () => new Directory(Paths.cache, 'updates');
// The package is read in pieces of this size while its SHA-256 is computed.
const PIECE = 1 << 20;

async function fileSha256(file: File): Promise<string> {
  const hash = sha256Stream();
  const handle = file.open(FileMode.ReadOnly);
  try {
    for (;;) {
      const bytes = handle.readBytesSync(PIECE);
      if (bytes.length === 0) break;
      hash.update(bytes);
      // The screen gets to draw between pieces.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  } finally {
    handle.close();
  }
  return hash.digest();
}

/** Deletes downloaded packages (the update is installed, or was not wanted). */
export function clearDownloads(): void {
  const dir = folder();
  if (dir.exists) dir.delete();
}

/**
 * Downloads the release's APK, checks it is the one the release published (its size and its
 * SHA-256) and gives it to Android to install (lib/android-installer.ts), saying who asks the owner,
 * or null when it was only downloaded. Android asks once to allow installing apps from
 * Erevos, and installs over the current version, keeping everything. Throws if the download is
 * cut short or the package is not the published one.
 */
export async function downloadAndInstall(
  release: Release,
  onProgress: (received: number, total: number) => void,
  signal: AbortSignal,
  // Only downloaded and checked, not installed yet: a move gets the package first (app/updates.tsx).
  onlyDownload = false,
): Promise<AskedBy | null> {
  const apk = release.apk;
  if (FDROID) throw new Error(t('This Erevos comes from F-Droid, which updates it: a new version shows in F-Droid, under Updates.'));
  if (!apk) throw new Error(t('This release has no Android package.'));
  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const target = new File(dir, `erevos-${release.version}.apk`);
  if (!target.exists || target.size !== apk.size) {
    // A download whose connection brings nothing for a while is tried again, from the start (it
    // cannot go on from where it stopped), up to DOWNLOAD_TRIES times.
    for (let tries = 1; ; tries++) {
      try {
        await File.downloadFileAsync(apk.url, target, {
          idempotent: true,
          signal,
          onProgress: ({ bytesWritten, totalBytes }) => onProgress(bytesWritten, totalBytes > 0 ? totalBytes : apk.size),
        });
        break;
      } catch (e) {
        if (signal.aborted || !stalled(e)) throw e;
        if (target.exists) target.delete();
        if (tries >= DOWNLOAD_TRIES) {
          throw new Error(t('The download stopped each time it was tried, as the connection brought nothing for a while. Nothing was installed: try again later, or on another network.'));
        }
      }
    }
    if (target.size !== apk.size) {
      target.delete();
      throw new Error(t('The download was cut short.'));
    }
  }
  if ((await fileSha256(target)) !== apk.sha256) {
    target.delete();
    throw new Error(t('The downloaded package is not the one the release published. Nothing was installed.'));
  }
  return onlyDownload ? null : installPackage(target);
}

// Beside the package a move downloaded: what it must be, for the move's own screen to install it
// again (components/moved-out.tsx), also once Erevos started anew (#293).
const keptFile = () => new File(folder(), 'move.json');
const packageOf = (kept: KeptPackage) => new File(folder(), `erevos-${kept.version}.apk`);

/** Keeps which package was downloaded and checked for the move to `to`. Not kept, the move's screen offers only the download page. */
export function keepForMove(release: Release, to: UpdateEdition): void {
  if (!release.apk) return;
  try {
    const kept: KeptPackage = { to, version: release.version, size: release.apk.size, sha256: release.apk.sha256 };
    keptFile().writeSync(JSON.stringify(kept));
  } catch {
    // The download page is there all the same.
  }
}

/** The package kept for the move to `to`, while it is still on the phone. */
export function keptForMove(to: UpdateEdition): KeptPackage | null {
  if (!canInstall) return null;
  try {
    const file = keptFile();
    const kept = file.exists ? readKept(file.textSync(), to) : null;
    if (!kept) return null;
    const apk = packageOf(kept);
    return apk.exists && apk.size === kept.size ? kept : null;
  } catch {
    return null;
  }
}

/** Gives Android the package kept for the move to `to`, checked again first. Nothing is downloaded. */
export async function installKept(to: UpdateEdition): Promise<AskedBy> {
  const kept = keptForMove(to);
  if (!kept) throw new Error(t('This release has no Android package.'));
  const target = packageOf(kept);
  if ((await fileSha256(target)) !== kept.sha256) {
    target.delete();
    throw new Error(t('The downloaded package is not the one the release published. Nothing was installed.'));
  }
  return installPackage(target);
}
