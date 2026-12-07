// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { t } from '../lib/i18n';
import { MODE_NAMES, modeNow } from '../lib/modes';
import { changePushApp, PUSH_AVAILABLE, pushAppsNow, turnOffPush, turnOnPush } from '../lib/web-push';
import { loadCurrentSpaceData } from '../lock/space-data';
import { useTheme } from '../theme/context';

import { Button, Card, Row, SectionTitle, Text } from './ui';

/** Notifications while Erevos is closed on Android, through the owner's UnifiedPush app (lib/web-push.ts): on or off for the open space. */
export function PushAppCard({ titled }: { titled: boolean }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [push, setPush] = useState<boolean | null>(null);
  const [pushLeft, setPushLeft] = useState(false);
  const [note, setNote] = useState('');
  // In ANONYMOUS or INVISIBLE, turning them on says first what the UnifiedPush app shows outside Tor.
  const [warned, setWarned] = useState(false);
  // The UnifiedPush apps on the phone and the one in use, read again as it changes.
  const [apps, setApps] = useState(() => pushAppsNow());

  useEffect(() => {
    loadCurrentSpaceData().then(
      (data) => {
        setPush(data.push);
        setPushLeft(data.pushLeft);
      },
      () => setPush(false),
    );
  }, []);

  if (Platform.OS !== 'android' || !PUSH_AVAILABLE) return null;

  const mode = modeNow();

  function switchPush() {
    if (!push && mode !== 'speed' && !warned) {
      setWarned(true);
      return;
    }
    setWarned(false);
    setBusy(true);
    setNote('');
    const change = push ? turnOffPush().then(() => null) : turnOnPush();
    change
      .then((problem) => {
        if (problem) setNote(problem);
        else setPush(!push);
        setApps(pushAppsNow());
        // Turned off with the server out of reach, or told.
        loadCurrentSpaceData().then((data) => setPushLeft(data.pushLeft), () => undefined);
      })
      .finally(() => setBusy(false));
  }

  function changeApp() {
    setBusy(true);
    setNote('');
    changePushApp()
      .then(({ problem }) => {
        if (problem) setNote(problem);
        setApps(pushAppsNow());
      })
      .finally(() => setBusy(false));
  }

  return (
    <>
      {titled ? <SectionTitle title={t('Notifications while closed')} /> : null}
      <Card>
        <Text variant="bodyStrong">{push ? t('On in this space') : t('Off in this space')}</Text>
        {push === false && pushLeft ? (
          <Text variant="caption" color={colors.warning} style={hint}>
            {t('Your server could not be told yet, so notifications may still come. Erevos tells it once it can be reached.')}
          </Text>
        ) : null}
        <Text variant="caption" tone="muted" style={hint}>
          {t(
            'For a phone that closes Erevos in the background, or a space you leave locked: while no space is open, your server sends a push through your UnifiedPush app (such as ntfy), and Erevos shows how many messages came, such as "3 new messages", or "Incoming call", nothing more. Open Erevos to read them or to answer. While a space is open, Erevos waits at your server itself, as without them.',
          )}
        </Text>
        <Text variant="caption" tone="muted" style={hint}>
          {t(
            "The push carries no message and no sender, and what it says is encrypted for this phone, but your UnifiedPush app's server sees when something comes for this phone. You need a UnifiedPush app installed, and a server of Erevos that takes its addresses. Hidden chats never get notifications.",
          )}
        </Text>
        <Text variant="caption" tone="muted" style={hint}>
          {t(
            'Each space has a push address of its own, so the address does not tie two spaces together at their server. The UnifiedPush app lists Erevos as many times whether one space turns them on or several, so its list does not say how many spaces there are.',
          )}
        </Text>
        <Text variant="caption" tone="muted" style={hint}>
          {t(
            "Whoever sees Erevos in that list can tell that some space on this phone turned them on, even one you do not show, and a space on another server registers with that server's key, which the UnifiedPush app sees. So leave them off in a space you do not show.",
          )}
        </Text>
        {warned && !push && mode !== 'speed' ? (
          <Text variant="caption" color={colors.warning} style={hint}>
            {t("In {mode}, Erevos goes through Tor, but your UnifiedPush app connects to its server by itself, outside Tor, so that server sees this phone's internet address.", { mode: MODE_NAMES[mode] })}
          </Text>
        ) : null}
        {note ? (
          <Text variant="caption" color={colors.danger} style={hint}>
            {note}
          </Text>
        ) : null}
        {push && apps.chosen ? (
          <Text variant="caption" tone="muted" style={hint}>
            {t('They come through {app}.', { app: apps.chosen })}
          </Text>
        ) : null}
        {push && apps.apps.length > 1 ? (
          <Text variant="caption" tone="muted" style={hint}>
            {t('To change the app, pick another: what was registered with the old one goes, and this space registers with the new one now. Another space with them on moves to it as it next opens.')}
          </Text>
        ) : null}
        <Row wrap>
          {push && apps.apps.length > 1 ? <Button title={t('Change the app')} kind="secondary" compact onPress={changeApp} disabled={busy} /> : null}
          <Button title={push ? t('Turn off') : warned && mode !== 'speed' ? t('Turn on anyway') : t('Turn on')} kind="secondary" compact onPress={switchPush} disabled={busy || push === null} />
        </Row>
      </Card>
    </>
  );
}

const hint = { fontSize: 14, lineHeight: 20 };
