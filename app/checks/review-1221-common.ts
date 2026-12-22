// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Shared setup of the checks that came out of the 12-21 AI-assisted security review (checks/review-1221-*.check.ts).
import nodeCrypto from 'node:crypto';
import { randomBytes, setGcm, setHardCost, setPbkdf2, nodeStyleGcm, webCryptoPbkdf2 } from '../lib/crypto';
import { setLockPassword } from '../lock/config';
import { EMPTY_SPACE, prepareSpaces, saveSpaceData } from '../lock/space-data';
import { prepareQueueEntries } from '../lock/queues-data';
import { History, newTag } from '../lock/history';

import { store } from './secure-memory';
import { blobs, files } from './files-memory';
import { folders } from './folder-memory';

setHardCost({ m: 64, t: 1 });
setPbkdf2(webCryptoPbkdf2()!);
setGcm(nodeStyleGcm(nodeCrypto));

export function wipe() {
  store.clear();
  files.clear();
  blobs.clear();
  folders.clear();
}

export async function phone(text = 'hello') {
  const key = randomBytes(32);
  await setLockPassword(0, 'real-1111', key);
  await prepareSpaces(1);
  await prepareQueueEntries();
  await saveSpaceData(0, key, { ...EMPTY_SPACE, url: 'wss://relay.example' });
  const history = await History.open('space', 0, key);
  await history.add({ peer: 'contact:aa', text, mine: true, at: 1, tag: newTag() });
  return { key, history };
}
export { store, files, blobs, folders };
