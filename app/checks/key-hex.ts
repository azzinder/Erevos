// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { toHex } from '../lib/crypto';
import { keyBytes, type StoreKey } from '../lib/store-key';

/** A storage key's bytes as hex, wherever it is kept: for the checks to compare. */
export const keyHex = (key: StoreKey): string => toHex(keyBytes(key));
