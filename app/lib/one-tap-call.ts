// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { PermissionsAndroid } from 'react-native';
import { router, type Href } from 'expo-router';

import { isEmergencyNumber, phoneAccounts, phoneStatus, placeCall } from '../modules/erevos-phone';
import { currentSpace } from '../lock/keys';
import { t } from './i18n';
import { dialNumber } from './phone';
import { callAccount, PhoneSims } from './phone-sims';

// A call at one tap from outside the Phone's screen (a favourite on the home screen's card), as that
// screen places it (app/phone.tsx call): on the SIM kept for the number; with two SIMs and none
// kept for it, the Phone opens with the number, and asks.

export async function callNow(to: string): Promise<void> {
  const plain = dialNumber(to);
  if (!plain) throw new Error(t('Type a phone number.'));
  let on: string | null = '';
  if (!isEmergencyNumber(plain)) {
    const { space, key } = currentSpace();
    const [accounts, sims] = await Promise.all([phoneAccounts().catch(() => []), PhoneSims.open(space, key).catch(() => null)]);
    on = callAccount(accounts, sims?.accountFor(plain) ?? '');
  }
  if (on === null) {
    router.push(`/phone?number=${encodeURIComponent(plain)}` as Href);
    return;
  }
  if (!phoneStatus()?.isDefault) {
    const answer = await PermissionsAndroid.request('android.permission.CALL_PHONE');
    if (answer !== PermissionsAndroid.RESULTS.GRANTED) throw new Error(t('Erevos may not make calls. Make it the phone app under Settings.'));
  }
  await placeCall(plain, on);
}
