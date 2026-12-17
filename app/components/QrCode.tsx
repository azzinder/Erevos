// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useState } from 'react';
import { Image, PixelRatio, StyleSheet, View } from 'react-native';
import { collectionPassLight } from '../modules/erevos-collection';
import { toBase64 } from '../lib/crypto';
import { qrPng } from '../lib/qr';
import { t } from '../lib/i18n';

// Dark modules on white with a quiet zone of four modules, as scanners expect, even in the
// app's dark theme. One picture at the screen's own pixels (lib/qr.ts), so it shows sharp and is
// light to draw even on an older phone, made once while the screen shows it.
//
// A module is never under two of the screen's pixels, so a code of many modules comes out wider
// than it was asked on a screen of few pixels. `fixed` holds it to the size asked, for a small
// picture of the code that is tapped to show it large, and is not what a camera reads.
//
// A code shown to be read (not `fixed`) keeps the screen on and as bright as it goes on Android
// while it shows, as a pass's barcode does (PassLight.kt, #237), so the other camera reads it at
// once even in sunlight; once it is gone, the screen is as the phone sets it again. For
// LIGHT_MOST at most (the owner's choice): a phone left on a page with a code would otherwise never
// sleep, and so never lock. A new code lights it again.
export const LIGHT_MOST = 3 * 60_000;

export function QrCode({ text, size = 260, fixed = false }: { text: string | Uint8Array; size?: number; fixed?: boolean }) {
  const ratio = PixelRatio.get();
  const shown = useMemo(() => {
    const { png, size: pixels } = qrPng(text, Math.floor(size * ratio));
    return { uri: `data:image/png;base64,${toBase64(png)}`, side: fixed ? size : pixels / ratio };
  }, [text, size, ratio, fixed]);
  const Light = fixed ? null : collectionPassLight();
  const [lit, setLit] = useState(true);
  // The code's own words, the same for the same bytes made anew at each drawing.
  const which = typeof text === 'string' ? text : toBase64(text);
  useEffect(() => {
    if (!Light) return;
    setLit(true);
    const done = setTimeout(() => setLit(false), LIGHT_MOST);
    return () => clearTimeout(done);
  }, [Light, which]);
  const code = (
    <Image
      source={{ uri: shown.uri }}
      style={[styles.code, { width: shown.side, height: shown.side }]}
      fadeDuration={0}
      accessible
      accessibilityLabel={t('QR code')}
    />
  );
  if (!Light) return code;
  return (
    <View style={styles.lit}>
      {lit ? <Light pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.light} /> : null}
      {code}
    </View>
  );
}

const styles = StyleSheet.create({
  code: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
  },
  lit: { alignSelf: 'center' },
  light: { position: 'absolute', top: 0, left: 0, width: 1, height: 1 },
});
