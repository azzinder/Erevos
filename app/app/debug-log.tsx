// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Share, View } from 'react-native';

import { Button, Card, Page, Row, SectionTitle, Text, Toggle } from '../components/ui';
import { choose } from '../lib/alert';
import { clearDebugLog, debugLogEntries, debugLogOn, debugLogText, setDebugLog, watchDebugLog, type LogEntry } from '../lib/debug-log';
import { plural, t } from '../lib/i18n';
import { saveText } from '../lib/save-file';
import { space } from '../theme/colors';

// Settings → For testing → Log for testing (lib/debug-log.ts): the open space's log turned on or
// off, what it noted, and sending it on with Share, as the owner chooses.

// How many of the newest notes the screen shows; Share sends them all.
const SHOWN = 200;

export default function DebugLog() {
  const [on, setOn] = useState(debugLogOn());
  const [entries, setEntries] = useState<LogEntry[]>(debugLogEntries());
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState('');

  useEffect(() => {
    const read = () => {
      setOn(debugLogOn());
      setEntries(debugLogEntries());
    };
    read();
    return watchDebugLog(read);
  }, []);

  async function turn() {
    if (busy) return;
    setBusy(true);
    setTrouble('');
    try {
      await setDebugLog(!on);
    } catch (error) {
      setTrouble(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!(await choose(t('Share the log?'), t('It goes to the app you pick, outside Erevos and without encryption. Read its lines first: they should hold no messages, names, numbers or addresses.'), t('Cancel'), t('Share')))) return;
    const header = `Erevos ${Constants.expoConfig?.version ?? ''} (${String(Constants.expoConfig?.extra?.build ?? '')}) ${Platform.OS} ${String(Platform.Version ?? '')}`;
    const text = debugLogText(header);
    setTrouble('');
    try {
      if (Platform.OS === 'web') await saveText('erevos-log.txt', text);
      else await Share.share({ message: text });
    } catch (error) {
      setTrouble(error instanceof Error ? error.message : String(error));
    }
  }

  async function empty() {
    if (!(await choose(t('Empty the log?'), t('What it noted goes. It stays on and notes again from now.'), t('Cancel'), t('Empty it')))) return;
    await clearDebugLog().catch(() => undefined);
  }

  const shown = entries.slice(-SHOWN).reverse();
  return (
    <Page>
      <Text variant="title">{t('Log for testing')}</Text>
      <Card>
        <Pressable onPress={() => void turn()} disabled={busy} accessibilityRole="switch" accessibilityState={{ checked: on, disabled: busy }} aria-checked={on} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{t('Keep a log for testing')}</Text>
            <Text variant="caption" tone="muted">
              {t('Notes what Erevos does and the errors it meets, so a fault can be found. Never what a message or a file says, nor names, numbers, addresses or keys.')}
            </Text>
          </View>
          <Toggle on={on} />
        </Pressable>
      </Card>
      {trouble ? <Text>{trouble}</Text> : null}
      <Text tone="muted">
        {t('Kept only on this phone, encrypted in this space, for 24 hours; turned off, all of it is deleted. It notes only while this space is open, and nothing while hidden chats are open. You send it yourself with Share.')}
      </Text>
      {on ? (
        <>
          <Text>{entries.length === 0 ? t('Nothing noted yet.') : plural(entries.length, '{n} note in the last 24 hours.', '{n} notes in the last 24 hours.')}</Text>
          <Row wrap>
            <Button title={t('Share')} kind="secondary" compact disabled={entries.length === 0} onPress={() => void share()} />
            <Button title={t('Empty it')} kind="secondary" compact disabled={entries.length === 0} onPress={() => void empty()} />
          </Row>
          {shown.length > 0 ? <SectionTitle title={t('Newest first')} /> : null}
          {shown.map(([at, area, what, more], index) => (
            <Text key={`${at}-${index}`} variant="mono" tone="muted" style={{ fontSize: 12 }}>
              {`${new Date(at).toLocaleTimeString()} ${area} ${what}${more ? ` ${more}` : ''}`}
            </Text>
          ))}
        </>
      ) : null}
    </Page>
  );
}
