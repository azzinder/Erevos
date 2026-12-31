// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { ask } from '../lib/alert';
import { plainError } from '../lib/error-text';
import { plural, t } from '../lib/i18n';
import { usePhoneFlag } from '../lib/phone-flag';
import { canListReaders, canShutReaders, isStrange, openReaders, readers, sayKnown, setShutReaders, shutReaders, strangers, type Reader } from '../lib/screen-readers';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { SwitchLine } from './chat-rules';
import { Button, Card, Text } from './ui';

// Settings → Privacy and security → Apps that read the screen (lib/screen-readers.ts).
export function ReadersCard() {
  const colors = useColors();
  const [list, setList] = useState<Reader[]>(readers);
  const [note, setNote] = useState('');
  const shut = usePhoneFlag(shutReaders);
  useEffect(() => {
    // Back from Android's settings: what is on may have changed.
    const back = AppState.addEventListener('change', (state) => state === 'active' && setList(readers()));
    return () => back.remove();
  }, []);
  return (
    <>
      <Card>
        <Text variant="bodyStrong">{list.length === 0 ? t('No app reads this screen') : plural(list.length, 'One app has this permission', '{n} apps have this permission')}</Text>
        {list.map((one) => (
          <View key={one.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: isStrange(one) ? colors.warning : colors.success }} />
            <View style={{ flex: 1 }}>
              <Text>{one.name}</Text>
              <Text variant="caption" tone="muted">
                {isStrange(one) ? t('It can read every message you open. Keep it only if you know why it is on.') : one.reads ? t('It reads the screen, to help who uses the phone.') : t('It does not read what the screen says.')}
              </Text>
            </View>
          </View>
        ))}
        <Text variant="caption" tone="muted">
          {t('Android lets an app with the Accessibility permission see the screen of every other app. No encryption hides a message from it once it is open.')}
        </Text>
        <Button title={t("Android's list")} kind="secondary" compact onPress={() => openReaders()} />
      </Card>
      {canShutReaders() ? (
        <Card>
          <SwitchLine
            title={t('Keep Erevos from them')}
            on={shut}
            note={t('Only apps that say they help people with a disability can read Erevos. One that lies about it still can.')}
            onPress={() => {
              setNote('');
              void setShutReaders(!shut).catch((error) => setNote(t('Not saved. {error}', { error: plainError(error) })));
            }}
          />
          {note ? <Text color={colors.warning}>{note}</Text> : null}
        </Card>
      ) : null}
    </>
  );
}

let asking = false;

/** Says once, as a space opens or Erevos comes back, that an app not known yet reads the screen. */
export function ReadersWatch() {
  useEffect(() => {
    if (!canListReaders()) return;
    const look = async () => {
      if (asking || AppState.currentState !== 'active') return;
      const now = readers();
      const [one, ...more] = await strangers(now);
      if (!one || asking) return;
      asking = true;
      const done = () => {
        asking = false;
        void sayKnown(now).catch(() => undefined);
      };
      ask(
        t('An app reads your screen'),
        `${more.length > 0 ? t('{name} and {n} more can read what you open in Erevos, as Android lets them.', { name: one.name, n: more.length }) : t('{name} can read what you open in Erevos, as Android lets it.', { name: one.name })} ${t('If you did not turn it on yourself, turn it off.')}`,
        [
          { text: t('I know it'), style: 'cancel', onPress: done },
          {
            text: t("Android's list"),
            onPress: () => {
              done();
              openReaders();
            },
          },
        ],
      );
    };
    void look();
    const back = AppState.addEventListener('change', (state) => state === 'active' && void look());
    return () => back.remove();
  }, []);
  return null;
}
