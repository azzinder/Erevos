// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { nativeCore } from '../modules/erevos-core';

import { setCore } from './core';
import { setupCoreCrypto } from './core-crypto';
import { setBase64, setRandomSource } from './crypto';

// Native randomness (expo-crypto) on Android and iOS, AES-GCM and SHA-256 from Android itself and
// PBKDF2 from the Erevos core (crates/erevos-ffi, Rust), which the app carries anyway (lib/core-crypto.ts). Each is kept only if it seals
// and hashes as the JavaScript one does (setGcm, setSha256, setCheckedPbkdf2 check), else the JavaScript
// one stays: slower, the same result. A build made before they were added still starts. Native
// base64 (react-native-quick-base64), for messages, files and pictures, is kept only if it writes
// and reads as the JavaScript one does.
export function setupCrypto(): void {
  setCore(nativeCore);
  try {
    const { getRandomBytes } = require('expo-crypto') as typeof import('expo-crypto');
    setRandomSource(getRandomBytes);
  } catch {
    // crypto.ts refuses to make keys without a secure random source.
  }
  try {
    const { fromByteArray, toByteArray } = require('react-native-quick-base64') as typeof import('react-native-quick-base64');
    setBase64({ encode: (bytes) => fromByteArray(bytes), decode: (text) => toByteArray(text) });
  } catch {
    // Base64 in JavaScript, slower.
  }
  setupCoreCrypto(nativeCore);
}

/** The core is in the app itself, ready at once. */
export function cryptoReady(): Promise<void> {
  return Promise.resolve();
}
