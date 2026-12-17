// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fromBase64 } from '../lib/crypto';
import { t } from '../lib/i18n';
import { setScanHost, type ScanAsk, type ScanSoFar } from '../lib/scan-live';
import { scanView } from '../modules/erevos-collection';
import { AtLock, ScreenModal } from './behind-lock';
import { CloseIcon } from './icons';
import { Button, Text } from './ui';

// Erevos's own QR scanner (#233, lib/scan-live.ts): the back camera's picture over the whole
// screen, read as it comes (modules/erevos-collection ScanView.kt), and gone as soon as a code is
// read (a code in parts, as soon as all of them are: a paper message in 2-4 codes, lib/paper.ts),
// with what it read going back to the screen that asked. Nothing is taken or kept: no photo,
// no list of what was read. A camera's look, dark whatever the theme, as the phone's own camera.
// Mounted once by app/_layout.tsx; with the space's screens it goes behind the password screen,
// and the scan ends there (AtLock).
export function ScanHost() {
  const Scan = scanView();
  const insets = useSafeAreaInsets();
  const [ask, setAsk] = useState<ScanAsk | null>(null);
  const [torch, setTorch] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [trouble, setTrouble] = useState(false);
  // A code in parts (a paper message in 2-4 codes): how many are read so far.
  const [soFar, setSoFar] = useState<ScanSoFar | null>(null);

  useEffect(() => {
    if (!Scan) return undefined;
    setScanHost((next) => {
      setAsk(next);
      setTorch(false);
      setTrouble(false);
      setSoFar(null);
    });
    return () => setScanHost(null);
  }, [Scan]);

  if (!Scan) return null;
  const close = () => ask?.done(null);

  return (
    <>
      {ask ? <AtLock run={close} /> : null}
      <ScreenModal visible={ask !== null} animationType="fade" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
        <View style={styles.screen}>
          {ask ? (
            <Scan
              style={StyleSheet.absoluteFill}
              torch={torch}
              onReady={(event) => setHasTorch(event.nativeEvent.torch)}
              onFail={() => setTrouble(true)}
              onCode={(event) => {
                const code = event.nativeEvent;
                const read = { text: code.text, bytes: fromBase64(code.bytes), count: code.count, index: code.index, id: code.id };
                const whole = ask.gather ? ask.gather(read) : read;
                if ('have' in whole) setSoFar(whole);
                else ask.done(whole);
              }}
            />
          ) : null}
          <View pointerEvents="none" style={styles.frameWrap}>
            <View style={styles.frame} />
          </View>
          <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
            <Text color="#FFFFFF" variant="title" style={styles.shadow}>
              {t('Scan a QR code')}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('Close')} hitSlop={12} onPress={close} style={styles.close}>
              <CloseIcon color="#FFFFFF" size={26} />
            </Pressable>
          </View>
          <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
            <Text color="#FFFFFF" style={[styles.note, styles.shadow]}>
              {trouble
                ? t('The camera could not be opened. Another app may be using it.')
                : soFar
                  ? t('{have} of {count} codes read. Now hold the next one inside the frame.', { have: soFar.have, count: soFar.of })
                  : t('Hold the code inside the frame. It is read as soon as it is seen; no photo is taken.')}
            </Text>
            {hasTorch && !trouble ? <Button title={torch ? t('Light on') : t('Light off')} kind="secondary" compact onPress={() => setTorch((on) => !on)} /> : null}
            {trouble ? <Button title={t('Choose a photo')} kind="secondary" compact onPress={() => ask?.done('photo')} /> : null}
          </View>
        </View>
      </ScreenModal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  frameWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  frame: { width: '72%', aspectRatio: 1, maxWidth: 360, borderWidth: 3, borderColor: 'rgba(255,255,255,0.9)', borderRadius: 24 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(0,0,0,0.35)', paddingBottom: 12 },
  close: { padding: 4 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingTop: 16, alignItems: 'center', gap: 14, backgroundColor: 'rgba(0,0,0,0.35)' },
  note: { textAlign: 'center' },
  shadow: { textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
});
