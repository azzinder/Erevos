// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform } from 'react-native';

import { t } from '../lib/i18n';
import { useReading } from '../lib/read-aloud';
import { TextButton } from './ui';

/** Why a message was not read aloud, and what to do about it. */
export function readTrouble(why: 'voice' | 'failed'): string {
  if (why === 'failed') return t('It could not be read aloud now.');
  return Platform.OS === 'android'
    ? t('No voice for this language is on the phone, and Erevos uses none that asks a server. Install one in Android’s settings, Text-to-speech output.')
    : t('No voice for this language is on this computer, and Erevos uses none that asks a server.');
}

/** Under a message in Clear view: Read aloud, and Stop while it is read. */
export function ReadButton({ id, onPress }: { id: string; onPress: () => void }) {
  const reading = useReading();
  return <TextButton title={reading?.id === id ? t('Stop reading') : t('Read aloud')} onPress={onPress} />;
}
