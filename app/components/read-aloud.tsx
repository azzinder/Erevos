// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform, View } from 'react-native';

import { t } from '../lib/i18n';
import { useReading } from '../lib/read-aloud';
import { canOpenVoices, openVoices } from '../lib/read-voices';
import { space } from '../theme/colors';
import { TextButton } from './ui';

/** Why a message was not read aloud, and what to do about it. */
export function readTrouble(why: 'voice' | 'failed'): string {
  if (why === 'failed') return t('It could not be read aloud now.');
  if (canOpenVoices()) return t('No voice for this language is on the phone, and Erevos uses none that asks a server. Add one, then tap Read aloud again.');
  return inSettings();
}

/** The same with no button: where to look by oneself. */
function inSettings(): string {
  return Platform.OS === 'android'
    ? t('No voice for this language is on the phone, and Erevos uses none that asks a server. Install one in Android’s settings, Text-to-speech output.')
    : t('No voice for this language is on this computer, and Erevos uses none that asks a server.');
}

/** Whether `note` says that a voice is missing and can be added from here: it stays longer, as it has a button. */
export const wantsVoice = (note: string): boolean => canOpenVoices() && !!note && note === readTrouble('voice');

/** Under that note: opens the phone's screen of voices. Nothing under any other. `inset`: as far in as the note is. The note stays, as it says what to do after. */
export function AddVoice({ note, onNote, inset }: { note: string; onNote: (text: string) => void; inset: number }) {
  if (!wantsVoice(note)) return null;
  return (
    <View style={{ alignItems: 'flex-start', paddingHorizontal: inset, paddingVertical: space.sm }}>
      <TextButton title={t('Add a voice')} hitSlop={12} onPress={() => void (openVoices() || onNote(inSettings()))} />
    </View>
  );
}

/** Under a message in Clear view: Read aloud, and Stop while it is read. */
export function ReadButton({ id, onPress }: { id: string; onPress: () => void }) {
  const reading = useReading();
  return <TextButton title={reading?.id === id ? t('Stop reading') : t('Read aloud')} onPress={onPress} />;
}
