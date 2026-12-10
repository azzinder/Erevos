// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Core } from './core';
import { DecryptError, type Pbkdf2, setCheckedPbkdf2, setGcm, setSha256 } from './crypto';
import { setSha256Pieces } from './sha256-stream';

// AES-256-GCM and SHA-256 (Android's own, with the CPU's instructions) and PBKDF2 (the Erevos core,
// crates/erevos-ffi) on the phone, in place
// of OpenSSL through react-native-quick-crypto: one native library less. Each is used only once it
// gave what the JavaScript one gives (setGcm, setSha256, setSha256Pieces, setCheckedPbkdf2).

// What the module hands back, as plain bytes without a copy when it is that already.
const bytes = (out: Uint8Array) => (out instanceof Uint8Array ? out : new Uint8Array(out));

/** AES-GCM, SHA-256 and PBKDF2 from the core, where it gives them (checked before they are used). */
export function setupCoreCrypto(core: Core | null): void {
  // Bound: a native module's calls are its own methods.
  const gcmSeal = core?.gcmSeal?.bind(core);
  const gcmOpen = core?.gcmOpen?.bind(core);
  const sha256 = core?.sha256?.bind(core);
  const pbkdf2Sha256 = core?.pbkdf2Sha256?.bind(core);
  const sha256Start = core?.sha256Start?.bind(core);
  const sha256Add = core?.sha256Add?.bind(core);
  const sha256End = core?.sha256End?.bind(core);
  if (gcmSeal && gcmOpen) {
    setGcm({
      seal: (key, nonce, data) => bytes(gcmSeal(key, nonce, data)),
      open: (key, nonce, sealed) => {
        try {
          return bytes(gcmOpen(key, nonce, sealed));
        } catch {
          throw new DecryptError();
        }
      },
    });
  }
  if (sha256) setSha256((data) => bytes(sha256(data)));
  if (sha256Start && sha256Add && sha256End) setSha256Pieces({ start: sha256Start, add: sha256Add, end: sha256End });
  if (pbkdf2Sha256) {
    const native: Pbkdf2 = async (password, salt, iterations, length) => {
      const cost = new Uint8Array(8);
      new DataView(cost.buffer).setUint32(0, iterations);
      new DataView(cost.buffer).setUint32(4, length);
      return bytes(await pbkdf2Sha256(password, salt, cost));
    };
    setCheckedPbkdf2(native);
  }
}
