// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Call } from '../lib/call';
import { callClock } from '../lib/calls';
import { t } from '../lib/i18n';
import { Button, Sheet, Text } from './ui';

// The call's recording on the call screen (lib/call-record.ts): what is asked before, that it goes
// on, on both sides the whole time, and how it ended. The buttons themselves are the call screen's.

/** That the call is recorded now, by either side: over the call the whole time (call-screen.tsx RecordingNotice). */
export function tapeSays(call: Call, now: number): string[] {
  const said: string[] = [];
  if (call.state !== 'connected') return said;
  const { recording } = call;
  if (recording.ours === 'on') said.push(t('You are recording this call · {time}', { time: callClock(now - recording.since) }));
  if (recording.ours === 'asking') said.push(t('Waiting for their yes to record'));
  if (recording.theirs === 'on') said.push(t('The other side is recording this call'));
  return said;
}

/** How our recording ended, or why there was none; '' for nothing to say yet, or at all. */
export function tapeEndedSays(call: Call): string {
  const { recording } = call;
  if (recording.ours !== 'no' || recording.busy) return '';
  if (recording.kept === 'failed') return t('The recording could not be kept on this device.');
  switch (recording.ended) {
    case 'no':
      return t('They said no, so the call is not recorded.');
    case 'unanswered':
      return t('They did not answer, so the call is not recorded.');
    case 'theirs':
      return recording.kept === 'yes' ? t('They stopped the recording. What was recorded is in the chat.') : t('They stopped the recording.');
    case 'failed':
      return recording.kept === 'yes' ? t('The recording stopped by itself. What was recorded is in the chat.') : t('The call could not be recorded.');
    case 'here':
    case 'call':
      return recording.kept === 'yes' ? t('The recording is in the chat.') : '';
    default:
      return '';
  }
}

/** How long that is said, milliseconds. */
const SAID_MS = 10_000;

export function TapeEnded({ call }: { call: Call }) {
  const [shown, setShown] = useState(false);
  const says = tapeEndedSays(call);
  useEffect(() => {
    if (!says) return setShown(false);
    setShown(true);
    const timer = setTimeout(() => setShown(false), SAID_MS);
    return () => clearTimeout(timer);
  }, [says]);
  if (!shown || !says) return null;
  return (
    <View style={styles.said} accessibilityLiveRegion="polite">
      <Text variant="body" color="#FFFFFF" style={styles.middle}>
        {says}
      </Text>
    </View>
  );
}

/** Before they are asked: that they are, and where it goes; or that their Erevos cannot be asked. */
export function TapeSheet({ call, name, visible, onClose }: { call: Call; name: string; visible: boolean; onClose: () => void }) {
  if (!call.recording.canAsk) {
    return (
      <Sheet visible={visible} onClose={onClose} title={t('Record call')}>
        <Text variant="body">
          {call.recording.tooOld ? t('The Erevos of {name} is too old to be asked, so this call cannot be recorded. Once it is updated, this works.', { name }) : t('This call cannot be recorded now.')}
        </Text>
        <Button title={t('OK')} onPress={onClose} />
      </Sheet>
    );
  }
  return (
    <Sheet visible={visible} onClose={onClose} title={t('Record this call?')}>
      <Text variant="body">{t('{name} is asked first. Recording starts only after a yes, and both of you see it the whole time.', { name })}</Text>
      <Text variant="body">{t('Only the sound is recorded. It stays in this chat, encrypted, and goes with it into your backups. Either of you can stop it.')}</Text>
      <Button
        title={t('Ask to record')}
        onPress={() => {
          onClose();
          call.recording.ask();
        }}
      />
      <Button title={t('Not now')} kind="secondary" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  said: { alignSelf: 'center', maxWidth: 420, marginTop: 14, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)' },
  middle: { textAlign: 'center' },
});
