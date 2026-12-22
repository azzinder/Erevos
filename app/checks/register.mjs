// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { register } from 'node:module';

register('./node-hooks.mjs', import.meta.url);

// The checks read the app's words as Erevos has them, whichever edition they run as: what Erevos+
// says in its own name, checks/edition.check.ts checks apart (lib/edition.ts ownNames).
globalThis.__EREVOS_PLAIN_NAMES__ = true;

// EREVOS_KEYS=core: every check with the storage keys kept in the core, as on Android, rather than
// as bytes, as in the web app (lib/store-key.ts).
if (process.env.EREVOS_KEYS === 'core' && !(await import('./wasm-core.ts')).keepKeysInCore()) throw new Error('the core is not built: node checks/build-core.mjs');
