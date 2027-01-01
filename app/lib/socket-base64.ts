// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// React Native's WebSocket hands bytes to Android as base64, and takes them so, written and read in
// JavaScript by the base64-js library: some of the time each megabyte of a file held the app still
// (the rest was lib/crypto.ts channelSeal). The library's two functions are looked up on it at each
// call, so the phone's own, once checked (setBase64), take their place there.

import { busy } from './busy';
import type { Base64 } from './crypto';

export type Base64Js = { fromByteArray(bytes: Uint8Array): string; toByteArray(text: string): Uint8Array };

/** From how many bytes the native one is asked: below, crossing over to it costs more than it saves. */
const NATIVE_FROM = 48;

/** Has `library` (base64-js) write and read by `native`; what that cannot read, by itself as before. */
export function nativeSocketBase64(library: Base64Js, native: Base64): void {
  const { fromByteArray, toByteArray } = library;
  library.fromByteArray = (bytes) => busy('data', () => (bytes.length >= NATIVE_FROM ? native.encode(bytes) : fromByteArray(bytes)));
  library.toByteArray = (text) =>
    busy('data', () => {
      if (text.length < NATIVE_FROM) return toByteArray(text);
      try {
        return native.decode(text);
      } catch {
        return toByteArray(text);
      }
    });
}
