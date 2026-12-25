// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { device } from '../modules/erevos-device';

import { openShellNfcSettings, shellNfc, touchThroughShell } from './nfc-shell';
import { fitsTouch, readTouched, type TouchKind, type Touched } from './nfc-touch-text';
import { SHELL } from './shell';

export { MAX_TOUCH, readTouched, touchText, type TouchKind, type Touched } from './nfc-touch-text';

export type TouchState = 'on' | 'off' | 'none' | 'ended' | 'failed';

/** As long as NfcTouch.kt holds what it gives: then the page says so, and offers to start again. */
export const TOUCH_LASTS_MS = 10 * 60_000;

/**
 * Touch phones while `text` is given and Erevos is in front (Android with NFC, and Sailfish OS through
 * its shell, lib/nfc-shell.ts): `state`, 'on', 'off' (NFC off in the phone's settings), 'none', or 'ended' after TOUCH_LASTS_MS (a new `round` starts again), 'failed' when it could not start; `got`, the first that came of a kind in `want`;
 * `gave`, that the other phone took this one's. A new `text` starts again.
 */
export function useNfcTouch(text: string | null, want: TouchKind[], round = 0): { state: TouchState; got: Touched | null; gave: boolean } {
  const [state, setState] = useState<TouchState>('none');
  const [got, setGot] = useState<Touched | null>(null);
  const [gave, setGave] = useState(false);
  const wanted = useRef(want);
  wanted.current = want;
  useEffect(() => {
    setGot(null);
    setGave(false);
    const take = (said: string) => {
      const touched = readTouched(said);
      if (touched && wanted.current.includes(touched.kind)) setGot((now) => now ?? touched);
    };
    if (SHELL === 'sailfish' && text) {
      setState(shellNfc());
      if (!fitsTouch(text)) {
        setState('failed');
        return;
      }
      // Whether Erevos is in front the shell sees for itself (sailfish/src/main.cpp).
      const stop = touchThroughShell(text, { state: setState, got: take, gave: () => setGave(true) });
      const over = setTimeout(() => {
        stop();
        setState((now) => (now === 'failed' ? now : 'ended'));
      }, TOUCH_LASTS_MS);
      return () => {
        clearTimeout(over);
        stop();
      };
    }
    if (Platform.OS !== 'android' || !text || !device?.nfcTouchStart || !device.nfcState) {
      setState('none');
      return;
    }
    const subscription = device.addListener('onNfcTouch', (event) => {
      if (event.gave) setGave(true);
      if (typeof event.got === 'string') take(event.got);
    });
    const give = () => {
      const now = device?.nfcState?.() ?? 'none';
      setState(now);
      if (now !== 'on' || AppState.currentState !== 'active') {
        device?.nfcTouchStop?.();
        return;
      }
      // Too long, or Android would not start it: said, with the QR code instead, not left waiting.
      if (!fitsTouch(text) || device?.nfcTouchStart?.(text) !== true) setState('failed');
    };
    give();
    // NFC turned on in Android's settings meanwhile counts on coming back; away, nothing is answered.
    const appState = AppState.addEventListener('change', give);
    // Ten minutes at most, as NfcTouch.kt holds it: then nothing more, until the page starts again.
    const over = setTimeout(() => {
      appState.remove();
      device?.nfcTouchStop?.();
      setState((now) => (now === 'failed' ? now : 'ended'));
    }, TOUCH_LASTS_MS);
    return () => {
      clearTimeout(over);
      appState.remove();
      subscription.remove();
      device?.nfcTouchStop?.();
    };
  }, [text, round]);
  return { state, got, gave };
}

/** Whether this phone can touch at all: Android or Sailfish OS with NFC, on or off. */
export function canTouch(): boolean {
  if (SHELL === 'sailfish') return shellNfc() !== 'none';
  return Platform.OS === 'android' && !!device?.nfcTouchStart && (device.nfcState?.() ?? 'none') !== 'none';
}

/** Opens the phone's NFC settings. */
export function openNfcSettings(): void {
  if (SHELL === 'sailfish') return openShellNfcSettings();
  device?.nfcSettings?.();
}
