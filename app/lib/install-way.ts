// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Which way a package goes to Android (lib/android-installer.ts, #290), apart from the phone's own
// parts so that checks run it.

/** Who asks the owner: Android for a session of Erevos's own, which ends with a notice of the new
 *  version, or Android's installer screen, which ends with its Open. */
export type AskedBy = 'session' | 'screen';

let going: Promise<AskedBy> | null = null;

/** By a session, or, when it cannot begin, by the installer's screen. A second tap while the first is on its way starts no other. */
export function giveToAndroid(ways: { session: () => Promise<boolean>; screen: () => Promise<void> }): Promise<AskedBy> {
  going ??= (async (): Promise<AskedBy> => {
    if (await ways.session().catch(() => false)) return 'session';
    await ways.screen();
    return 'screen';
  })().finally(() => {
    going = null;
  });
  return going;
}
