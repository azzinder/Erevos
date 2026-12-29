// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';

import { getErevosHelp } from '../components/help-link';
import { KeyFace } from '../components/key-face';
import { Button, Card, Page, SectionTitle, Text, Toggle } from '../components/ui';
import { plainError } from '../lib/error-text';
import { helpersOf, helpState, openHelp, type Helper, type HelpState } from '../lib/help';
import { t } from '../lib/i18n';
import { spaceChatsNow } from '../lib/space-chats';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';

// Settings → Privacy and security → Help from someone you trust (lib/help.ts): whether Erevos Help is
// on this phone with its permission, and who may ask to tap on it in a call where its screen is shown
// to them. Nobody is chosen to begin with, only one checked in person can be, and even they ask each
// time. Erevos Help opens it too (erevos://help). A hidden chat's contact never shows here.

function stateSays(state: HelpState): string {
  switch (state) {
    case 'ready':
      return t('Erevos Help is ready. It does nothing until you say yes in a call.');
    case 'off':
      return t('Erevos Help is on this phone. Its permission is still missing: open it and follow its steps, not during a call.');
    case 'strange':
      return t('An Erevos Help is on this phone, but it is not from where this Erevos is. Uninstall it.');
    case 'none':
      return t('It needs a second, small app: Erevos Help. Install it when nobody is on the phone with you. Without it, nobody can tap here.');
    case 'cannot':
      return t('Only the Android app can be helped so. From here you can help others.');
  }
}

export default function HelpScreen() {
  const colors = useColors();
  const [state, setState] = useState<HelpState>(() => helpState());
  const [people, setPeople] = useState<Helper[]>([]);
  const [trouble, setTrouble] = useState('');
  const [getting, setGetting] = useState(false);
  const e2e = spaceChatsNow()?.e2e ?? null;

  // Its permission is given in Android's settings: read again as its owner comes back.
  useEffect(() => {
    const read = () => {
      setState(helpState());
      setPeople(e2e ? helpersOf(e2e) : []);
    };
    read();
    const heard = AppState.addEventListener('change', read);
    return () => heard.remove();
  }, [e2e]);

  function download() {
    setGetting(true);
    void getErevosHelp().finally(() => setGetting(false));
  }

  async function change(who: Helper) {
    if (!e2e) return;
    setTrouble('');
    try {
      await e2e.setHelp(who.identity, !who.may);
    } catch (error) {
      setTrouble(plainError(error));
    }
    setPeople(helpersOf(e2e));
  }

  return (
    <Page>
      <Text variant="title">{t('Help from someone you trust')}</Text>
      <Text tone="muted">{t('In a call where you show your screen, someone you chose here can ask to tap on it, as to make the letters larger. You say yes each time, for 15 minutes at most, and Stop shows over everything.')}</Text>
      <View style={[styles.warning, { borderColor: colors.danger }]}>
        <Text>{t('If someone on the phone told you to set this up, stop here and hang up. No bank and no service asks for it.')}</Text>
      </View>
      <Card>
        <Text>{stateSays(state)}</Text>
        {state === 'none' ? <Button title={t('Download Erevos Help')} loading={getting} onPress={download} /> : null}
        {state === 'off' || state === 'ready' ? <Button title={t('Open Erevos Help')} kind={state === 'off' ? 'primary' : 'secondary'} onPress={() => void openHelp()} /> : null}
      </Card>
      {state === 'cannot' ? null : (
        <>
          <SectionTitle title={t('Who can ask')} />
          <Card>
            <Text tone="muted">{t('Only contacts you verified in person. Nobody is on by default.')}</Text>
            {people.length === 0 ? <Text>{t('You have verified nobody in person yet: open their chat, tap Verify contact and scan each other’s code.')}</Text> : null}
            {people.map((who) => (
              <Pressable key={who.identity} onPress={() => void change(who)} accessibilityRole="switch" accessibilityState={{ checked: who.may }} aria-checked={who.may} accessibilityLabel={who.name} style={({ pressed }) => [styles.person, { opacity: pressed ? 0.7 : 1 }]}>
                <KeyFace identity={who.identity} name={who.name} size={44} />
                <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                  {who.name}
                </Text>
                <Toggle on={who.may} />
              </Pressable>
            ))}
            {trouble ? <Text style={{ color: colors.danger }}>{trouble}</Text> : null}
          </Card>
          <Text variant="caption" tone="muted">
            {t('They can never open Erevos, install an app, change permissions or the lock, or tap in banks and on passwords that this phone recognises. What they open is listed in Erevos Help for 30 days.')}
          </Text>
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  warning: { borderWidth: 1.5, borderRadius: 14, padding: 12 },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60 },
});
