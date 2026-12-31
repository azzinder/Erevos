// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { PermissionsAndroid } from 'react-native';

import { hasPhoneCalendars } from './other-calendars';

// Android's permission to read the phone's calendars (lib/other-calendars.ts): asked only as the
// owner chooses to show or bring in one.

const READ = 'android.permission.READ_CALENDAR';

/** Asks Android to let Erevos read the calendars, with its own question when not yet allowed. */
export async function askCalendars(): Promise<boolean> {
  return (await PermissionsAndroid.request(READ).catch(() => null)) === PermissionsAndroid.RESULTS.GRANTED;
}

export const calendarsAllowed = (): Promise<boolean> => (hasPhoneCalendars() ? PermissionsAndroid.check(READ).catch(() => false) : Promise.resolve(false));
