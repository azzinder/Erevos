// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';

import { Button, Card, Page, Text } from '../components/ui';
import { note } from '../lib/debug-log';
import { plainError } from '../lib/error-text';
import { mark, t } from '../lib/i18n';
import { QuickChannel } from '../lib/link-nostr';
import { callsOffHere } from '../lib/modes';
import { onPcTrial, parsePc, pcTrial, startPcTrial, stopPcTrial, type PcEnd, type PcTrial } from '../lib/pc-trial';
import { readQrPhoto } from '../lib/read-qr';
import { callRelay } from '../lib/relay';
import { callRelayThroughVpn } from '../lib/vpn';
import { rtc } from '../lib/webrtc';
import { loadCurrentSpaceData } from '../lock/space-data';

// Settings → For testing → Connection trial with a computer (lib/pc-trial.ts): whether a page in a
// computer's browser and this phone find each other on the same Wi-Fi, or else through the call server. It goes on when this screen
// closes and the phone is locked, which is what is tried.

const ENDS: Record<PcEnd, string> = {
  stopped: mark('Stopped.'),
  page: mark('Stopped on the computer.'),
  answer: mark('The computer did not answer. Make a new code there and scan it again.'),
  find: mark('The two did not find each other, neither on the Wi-Fi nor through the server.'),
  far: mark('The computer is not on this network, so it was closed.'),
  cut: mark('The connection was lost.'),
  time: mark('Ended after 15 minutes, the longest a trial goes on.'),
  failed: mark('It did not work: {error}'),
};

const seconds = (ms: number) => (ms / 1000).toFixed(1);

// Android 17 asks before an app reaches the local network; older ones do not know it.
async function mayReach(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 37) return true;
  const permission = 'android.permission.ACCESS_LOCAL_NETWORK' as Parameters<typeof PermissionsAndroid.request>[0];
  return (await PermissionsAndroid.request(permission).catch(() => 'denied')) === 'granted';
}

// The call server beside the open space's server, asked as a call asks it; none in INVISIBLE, where
// nothing may show it this phone's address, and none for a lent place.
async function callServer() {
  if (callsOffHere(true)) return null;
  const data = await loadCurrentSpaceData();
  const url = data.url.trim();
  const page = url ? await callRelay({ url, token: data.token.trim() || undefined }) : null;
  const phone = await callRelayThroughVpn(page);
  return page && phone ? { page, phone } : null;
}

let noted: PcTrial | null = null;

// How one went, in the log for testing when that is on: its times and the kind of network, no address.
function noteEnd(trial: PcTrial): void {
  if (trial.stage !== 'ended' || noted === trial) return;
  noted = trial;
  note('pc-trial', trial.end ?? 'ended', { introduced: trial.introduced, found: trial.found, count: trial.count, longest: trial.longest, way: trial.way || null, net: trial.net || null });
}

export default function PcTrialScreen() {
  const [trial, setTrial] = useState(pcTrial());
  const [trouble, setTrouble] = useState('');

  useEffect(() => {
    const read = () => setTrial(pcTrial());
    read();
    return onPcTrial(read);
  }, []);

  async function scan() {
    setTrouble('');
    try {
      const text = await readQrPhoto('camera');
      if (text === null) return;
      const code = parsePc(text);
      if (!code) return setTrouble(t('This is not the code of the trial page.'));
      if (!(await mayReach())) return setTrouble(t('Android did not let Erevos reach the local network.'));
      const unwatch = onPcTrial(() => {
        const now = pcTrial();
        if (now?.stage !== 'ended') return;
        unwatch();
        noteEnd(now);
      });
      startPcTrial(code, { rtc, open: (secret, take) => QuickChannel.open(secret, take), server: callServer });
    } catch (error) {
      setTrouble(plainError(error));
    }
  }

  const going = trial !== null && trial.stage !== 'ended';
  return (
    <Page>
      <Text variant="title">{t('Connection trial with a computer')}</Text>
      <Text tone="muted">{t('Open the trial page on a computer, then scan the code it shows. The two look for each other on the Wi-Fi, and else through your server. Only numbers go back and forth, nothing of your chats.')}</Text>
      {trouble ? <Text>{trouble}</Text> : null}
      {trial ? (
        <Card>
          <Text variant="bodyStrong">
            {trial.stage === 'asking'
              ? t('Waiting for the computer…')
              : trial.stage === 'finding'
                ? t('Looking for the computer…')
                : trial.stage === 'on'
                  ? t('Connected. Now lock the phone and leave it for five minutes.')
                  : t(ENDS[trial.end ?? 'cut'], { error: trial.end === 'failed' ? plainError(trial.error) : '' })}
          </Text>
          {trial.found !== null ? (
            <Text tone="muted">
              {t('Found in {found} s. {count} numbers came, the longest silence was {longest} s.', { found: seconds(trial.found), count: trial.count, longest: seconds(trial.longest) })}
              {trial.way ? ` ${trial.way === 'server' ? t('Way: through the server.') : t('Way: straight, on the Wi-Fi.')}` : ''}
              {trial.net ? ` ${t('Network: {net}', { net: trial.net })}` : ''}
            </Text>
          ) : null}
        </Card>
      ) : null}
      {going ? <Button title={t('Stop')} kind="secondary" onPress={stopPcTrial} /> : <Button title={t('Scan the code')} onPress={() => void scan()} />}
    </Page>
  );
}
