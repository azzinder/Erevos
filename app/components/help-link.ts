// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Linking, Platform, ToastAndroid } from 'react-native';

import { ask } from '../lib/alert';
import { plainError } from '../lib/error-text';
import { HELP_APK } from '../lib/help-apk';
import { CAN_TAKE_HELP, installHelp } from '../lib/help-install';
import { t } from '../lib/i18n';

/**
 * A tap on Erevos Help's link, in the guide or in Settings (app/help.tsx): Erevos downloads it, checks
 * it and opens Android's installer, with no web page. Where Erevos installs no packages the link opens
 * as it is, and the browser downloads the file.
 */
export async function getErevosHelp(): Promise<void> {
  try {
    if (!CAN_TAKE_HELP) return void (await Linking.openURL(HELP_APK));
    if (Platform.OS === 'android') ToastAndroid.show(t('Downloading…'), ToastAndroid.SHORT);
    await installHelp();
  } catch (error) {
    ask('Erevos Help', CAN_TAKE_HELP ? plainError(error) : t('Open {url} in a browser.', { url: HELP_APK }), [{ text: t('OK') }]);
  }
}
