// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { PermissionsAndroid, Platform, Pressable, View } from 'react-native';

import { ipGate } from '../components/ip-warning';
import { useOwnerCheck } from '../components/owner-check';
import { Button, Card, Field, Input, Page, Row, Text, TextButton, Toggle } from '../components/ui';
import { plainError } from '../lib/error-text';
import { mark, plural, t } from '../lib/i18n';
import { parsePc } from '../lib/pc-link';
import { PC_ADDRESS, pageMissing } from '../lib/pc-page';
import { codeUsed, type PcEnd, type PcNow } from '../lib/pc-run';
import { canShowOnPc, onPcChange, pcChats, pcNow, pcReadOnly, pcShow, pcTyped, startPc, stopPc } from '../lib/pc-session';
import { readQrPhoto } from '../lib/read-qr';
import { throughTor } from '../lib/relay';
import { useColors } from '../theme/context';

// Linked devices → On a computer for a while (lib/pc-session.ts): the page's code is scanned, the
// number it shows typed when the two met through the server, the chats to show picked, and then what
// is open there, with Close it now. Leaving the screen closes nothing: the notice says it goes on.

const ENDS: Record<PcEnd, string> = {
  stopped: mark('You closed it here.'),
  page: mark('It was closed on the computer.'),
  number: mark('That was not the number on the computer, so nothing was shown. If the code came to you in a message or a picture, someone may be trying to see your chats.'),
  left: mark('The phone and the computer are no longer on the same Wi-Fi, so it closed.'),
  idle: mark('Nothing was done on the computer for 10 minutes, so it closed.'),
  time: mark('It stays open for an hour at most, so it closed.'),
  space: mark('It closed.'),
  answer: mark('The computer did not answer. Make a new code there and scan it again.'),
  find: mark('The two did not find each other, neither on the Wi-Fi nor through the server. A VPN or a setting of the browser on the computer may be in the way.'),
  far: mark('The computer is not on this network, so it was closed.'),
  cut: mark('The connection was lost.'),
  failed: mark('It did not work: {error}'),
};

// Android 17 asks before an app reaches the local network; older ones do not know it.
async function mayReach(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 37) return true;
  const permission = 'android.permission.ACCESS_LOCAL_NETWORK' as Parameters<typeof PermissionsAndroid.request>[0];
  return (await PermissionsAndroid.request(permission).catch(() => 'denied')) === 'granted';
}

const minutes = (ms: number) => Math.max(1, Math.round(ms / 60_000));
const messages = (n: number) => (n === 0 ? t('No message') : plural(n, '{n} message', '{n} messages'));

export default function OnComputer() {
  const colors = useColors();
  const [now, setNow] = useState<PcNow | null>(pcNow());
  const [picked, setPicked] = useState<string[]>([]);
  const [readOnly, setReadOnly] = useState(false);
  const [number, setNumber] = useState('');
  const [trouble, setTrouble] = useState('');
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const owner = useOwnerCheck({ label: t('Your password, to show chats'), wrong: t('That is not the password of this space. Nothing is shown.') });

  useEffect(() => {
    const read = () => setNow(pcNow());
    read();
    const stop = onPcChange(read);
    // The minutes shown go on.
    const timer = setInterval(read, 20_000);
    return () => {
      stop();
      clearInterval(timer);
    };
  }, []);

  // Not asked where nothing may tell its server this phone's address.
  useEffect(() => {
    let here = true;
    if (canShowOnPc && !throughTor()) void pageMissing().then((is) => here && setMissing(is));
    return () => {
      here = false;
    };
  }, []);

  async function scan() {
    setTrouble('');
    setBusy(true);
    try {
      if (!(await owner.passes())) return;
      const text = await readQrPhoto('camera');
      if (text === null) return;
      const code = parsePc(text);
      if (!code) return setTrouble(t('This is not the code of the page. Open {address} on the computer.', { address: PC_ADDRESS }));
      if (codeUsed(code)) return setTrouble(t('This code was read already, and each is for one time. Make a new one on the computer.'));
      if (!(await mayReach())) return setTrouble(t('Android did not let Erevos reach the local network.'));
      setPicked([]);
      setReadOnly(false);
      setNumber('');
      await startPc(code);
    } catch (error) {
      setTrouble(plainError(error));
    } finally {
      setBusy(false);
    }
  }

  // What is written there goes as any message does: who may see this phone's address is said once, before.
  async function show() {
    if (!readOnly && !throughTor() && !(await ipGate({ network: 'Erevos', act: 'send', of: 'on-computer' }))) return;
    pcShow(picked, readOnly);
  }

  if (!canShowOnPc) return <Page>{null}</Page>;

  const stage = now?.stage ?? null;
  if (now && (stage === 'asking' || stage === 'finding')) {
    return (
      <Page>
        <Text variant="title">{t('On a computer for a while')}</Text>
        <Card>
          <Text variant="bodyStrong">{stage === 'asking' ? t('Waiting for the computer…') : t('Looking for the computer…')}</Text>
        </Card>
        <Button title={t('Cancel')} kind="secondary" onPress={stopPc} />
      </Page>
    );
  }
  if (now && stage === 'number') {
    return (
      <Page>
        <Text variant="title">{t('Which number does the computer show?')}</Text>
        <Text tone="muted">{t('The two met through your server, not on the same Wi-Fi, so the computer may be anywhere. Go on only if it is in front of you.')}</Text>
        <Field label={t('The number on the computer')}>
          <Input value={number} onChangeText={(text) => setNumber(text.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" autoFocus />
        </Field>
        <Button title={t('Continue')} disabled={number.length !== 2} onPress={() => pcTyped(number)} />
        <TextButton title={t('I am not at that computer')} onPress={stopPc} />
      </Page>
    );
  }
  if (now && stage === 'choosing') {
    const chats = pcChats();
    const still = picked.filter((key) => chats.some((chat) => chat.key === key));
    return (
      <Page>
        <Text variant="title">{t('What will the computer show?')}</Text>
        <Text tone="muted">{now.way === 'server' ? t('Connected through your server, encrypted.') : t('Connected on the same Wi-Fi.')}</Text>
        {chats.length === 0 ? <Text>{t('There is no chat that can show there.')}</Text> : null}
        {chats.length > 0 ? (
          <Card>
            {chats.map((chat) => {
              const on = picked.includes(chat.key);
              return (
                <Pressable key={chat.key} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={chat.name} onPress={() => setPicked((was) => (on ? was.filter((key) => key !== chat.key) : [...was, chat.key]))}>
                  <Row style={{ justifyContent: 'space-between', minHeight: 48 }}>
                    <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                      {chat.name}
                    </Text>
                    <Toggle on={on} />
                  </Row>
                </Pressable>
              );
            })}
          </Card>
        ) : null}
        <Card>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: readOnly }} aria-checked={readOnly} accessibilityLabel={t('Read only')} onPress={() => setReadOnly((on) => !on)}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{t('Read only')}</Text>
                <Text variant="caption" tone="muted">
                  {t('Nobody writes from there.')}
                </Text>
              </View>
              <Toggle on={readOnly} />
            </Row>
          </Pressable>
        </Card>
        <Card style={{ borderWidth: 1, borderColor: colors.warning }}>
          <Text>{t('An infected computer can keep whatever you show it. Pick only what you need.')}</Text>
        </Card>
        <Text variant="caption" tone="muted">
          {t('Chats with their own PIN, or with screenshots blocked, are not in this list and never show there.')}
        </Text>
        <Button title={still.length === 0 ? t('Show them') : plural(still.length, 'Show 1 chat', 'Show {n} chats')} disabled={still.length === 0} onPress={() => void show()} />
        <TextButton title={t('Cancel')} onPress={stopPc} />
      </Page>
    );
  }
  if (now && stage === 'on') {
    return (
      <Page>
        <Text variant="title">{t('Open on a computer')}</Text>
        <Card>
          <Text variant="bodyStrong">{now.way === 'server' ? t('Connected through your server, encrypted.') : t('Connected on the same Wi-Fi.')}</Text>
          <Text tone="muted">{t('Open for {n} min. It closes by itself after 10 minutes with nothing done there, and after an hour at most. It goes on with the phone locked.', { n: minutes(Date.now() - now.since) })}</Text>
        </Card>
        <Card>
          <Text variant="caption" tone="muted">
            {t('It can show')}
          </Text>
          <Text variant="bodyStrong">{now.opened.join(', ')}</Text>
          <Text variant="caption" tone="muted">
            {t('Sent from there')}
          </Text>
          <Text variant="bodyStrong">{messages(now.sent)}</Text>
        </Card>
        <Button title={now.readOnly ? t('Let me write there too') : t('Read only')} kind="secondary" onPress={() => pcReadOnly(!now.readOnly)} />
        <Button title={t('Close it now')} onPress={stopPc} />
      </Page>
    );
  }
  return (
    <Page>
      <Text variant="title">{now ? t('Closed on the computer') : t('On a computer for a while')}</Text>
      {now ? (
        <Card>
          <Text>{t(ENDS[now.end ?? 'cut'], { error: now.end === 'failed' ? plainError(now.error) : '' })}</Text>
          {now.since ? (
            <>
              <Text variant="caption" tone="muted">
                {t('It was open for')}
              </Text>
              <Text variant="bodyStrong">{t('{n} min', { n: minutes(now.until - now.since) })}</Text>
              <Text variant="caption" tone="muted">
                {t('It could show')}
              </Text>
              <Text variant="bodyStrong">{now.opened.join(', ')}</Text>
              <Text variant="caption" tone="muted">
                {t('Sent from there')}
              </Text>
              <Text variant="bodyStrong">{messages(now.sent)}</Text>
              <Text tone="muted">{t('Was some of it not you? Do not connect to that computer again, and tell those who got a message.')}</Text>
            </>
          ) : null}
        </Card>
      ) : (
        <Text tone="muted">{t('For a computer that is not yours, or where you want nothing to stay. Chats you pick show in its browser, and this phone sends what you write there.')}</Text>
      )}
      <Card>
        <Text variant="caption" tone="muted">
          {t('In the browser of the computer, open')}
        </Text>
        <Text variant="bodyStrong" selectable>
          {PC_ADDRESS}
        </Text>
        {missing ? <Text color={colors.warning}>{t('That page is not there yet. It comes with the web app of this version, which is published a little after the app: try again later.')}</Text> : null}
      </Card>
      {owner.field}
      {trouble ? <Text color={colors.danger}>{trouble}</Text> : null}
      <Button title={t('Scan the code')} loading={busy} disabled={busy} onPress={() => void scan()} />
    </Page>
  );
}
