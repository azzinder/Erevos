// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A space in everyday use keeps an entry as long as an unused slot's, and reads back as it was
// written. (12-21 AI-assisted security review: the lengths told which slots are in use.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { randomBytes, toHex } from '../lib/crypto';
import { EMPTY_SPACE, loadSpaceData, prepareSpaces, saveSpaceData, type SpaceData } from '../lock/space-data';
import { store, wipe } from './review-1221-common';

test("a space that joined a server by an invite takes one block, as an unused slot's entry does", async () => {
  wipe();
  await prepareSpaces(1);
  const key = randomBytes(32);
  const hex = (n: number) => toHex(randomBytes(n));
  const used: SpaceData = {
    ...EMPTY_SPACE,
    url: 'wss://erevos.lphl.nekten.eu',
    token: hex(32),
    ownToken: { relay: 'wss://erevos.lphl.nekten.eu', hash: hex(32) },
    ownQueue: { recipientHex: hex(24), senderHex: hex(24) },
    relayKeys: { 'wss://erevos.lphl.nekten.eu': hex(32) },
    tor: 'messages',
    lastSeen: true,
  };
  await saveSpaceData(0, key, used);
  assert.equal(store.get('erevos.space.0')!.length, store.get('erevos.space.1')!.length, 'the same length as the slot no one uses');
  assert.deepEqual(await loadSpaceData(0, key), await (async () => {
    // What the whole would read back as.
    wipe();
    await prepareSpaces(1);
    await saveSpaceData(0, key, used);
    return loadSpaceData(0, key);
  })());
  const back = await loadSpaceData(0, key);
  assert.equal(back.url, used.url);
  assert.equal(back.token, used.token);
  assert.deepEqual(back.ownQueue, used.ownQueue);
  assert.equal(back.tor, 'messages');
  assert.equal(back.lastSeen, true);
});
