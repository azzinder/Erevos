// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { sha256 } from '@noble/hashes/sha2.js';

/** A SHA-256 taken piece by piece, of a large file: an update's package, a map. */
export interface Sha256Stream {
  update(bytes: Uint8Array): void;
  /** The hash, in hex. */
  digest(): string;
}

// OpenSSL's SHA-256 (react-native-quick-crypto), else the one in JavaScript, which on a phone
// takes minutes for a map of a gigabyte (#127), and in the checks.
export function sha256Stream(): Sha256Stream {
  try {
    const { createHash } = require('react-native-quick-crypto') as typeof import('react-native-quick-crypto');
    const hash = createHash('sha256');
    return { update: (bytes) => void hash.update(bytes), digest: () => String(hash.digest('hex')) };
  } catch {
    const hash = sha256.create();
    return {
      update: (bytes) => void hash.update(bytes),
      digest: () => Array.from(hash.digest(), (b) => b.toString(16).padStart(2, '0')).join(''),
    };
  }
}
