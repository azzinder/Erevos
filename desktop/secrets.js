// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

'use strict';

// The keystore's values that a start with --plain-secrets kept as they are (secrets.json, `encrypted:
// false`), once the system has a keyring: sealed with it at the next start, so they do not stay
// readable for good beside the ones written later (main.js sealKeptPlain).

/** Whether a value lies there as it is, sealed by nothing: only what says so itself. */
const isPlain = (stored) => !!stored && typeof stored === 'object' && stored.encrypted === false && typeof stored.value === 'string';

/** Whether any value of the keystore does. */
const hasPlain = (all) => !!all && typeof all === 'object' && Object.values(all).some(isPlain);

/**
 * The keystore with every such value sealed (`seal`: text to bytes) and all others as they were, or
 * null when there is none. Each one is opened again (`open`) before it counts: a keyring that does
 * not give back what it took throws here, and nothing has been written.
 */
function sealPlain(all, seal, open) {
  if (!hasPlain(all)) return null;
  // Entry by entry, so that no name, "__proto__" neither, is lost on the way.
  return Object.fromEntries(
    Object.entries(all).map(([name, stored]) => {
      if (!isPlain(stored)) return [name, stored];
      const value = Buffer.from(stored.value, 'base64').toString('utf8');
      const sealed = seal(value);
      if (open(sealed) !== value) throw new Error('The keyring did not give back what it sealed.');
      return [name, { encrypted: true, value: Buffer.from(sealed).toString('base64') }];
    }),
  );
}

module.exports = { hasPlain, sealPlain };
