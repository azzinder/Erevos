// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How the owner asks a server's operator to see the phone (lib/admin-label-text.ts): kept as the
// relay keeps it, never more bytes than the relay takes, nothing goes when it is empty, each space
// keeps its own (SpaceData.adminLabel), and the button's model.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cleanLabel, LABEL_CHARS, labelBytes, MAX_LABEL, modelOf } from '../lib/admin-label-text';
import { newSpaceKey } from '../lock/keys';
import { EMPTY_SPACE, loadSpaceData, saveSpaceData, updateSpaceData } from '../lock/space-data';

test('a label keeps letters, digits, spaces and ,.- only, as the relay does, and nothing goes when it is empty', () => {
  assert.equal(cleanLabel('  Pixel   9 Pro '), 'Pixel 9 Pro');
  assert.equal(cleanLabel('Firefox, Linux'), 'Firefox, Linux');
  assert.equal(cleanLabel('Νίκος\n# x\r\t<b>'), 'Νίκος x b');
  assert.equal(cleanLabel('#\n'), '');
  assert.equal([...cleanLabel('α'.repeat(100))].length, LABEL_CHARS);
  assert.deepEqual(labelBytes(''), new Uint8Array(0));
  assert.deepEqual(labelBytes(' # '), new Uint8Array(0));
  const bytes = labelBytes('Το Pixel μου');
  assert.equal(bytes[0], bytes.length - 1);
  assert.equal(new TextDecoder().decode(bytes.slice(1)), 'Το Pixel μου');
});

test('never more bytes than the relay takes: characters past it are left out, never the request', () => {
  // 40 letters of 4 bytes each are 160 bytes: the relay takes 120, so 30 of them go.
  const wide = '\u{1D400}'.repeat(LABEL_CHARS);
  assert.equal([...cleanLabel(wide)].length, LABEL_CHARS);
  const bytes = labelBytes(wide);
  assert.equal(bytes[0], MAX_LABEL);
  assert.equal(bytes.length, MAX_LABEL + 1);
  assert.equal(new TextDecoder().decode(bytes.slice(1)), '\u{1D400}'.repeat(30));
  // Mixed widths stop on a whole character, never inside one.
  for (const text of ['α'.repeat(LABEL_CHARS), `${'\u{1D400}'.repeat(29)} ab`, `a${'\u{1D400}'.repeat(39)}`, '中'.repeat(LABEL_CHARS)]) {
    const got = labelBytes(text);
    assert.ok(got.length - 1 <= MAX_LABEL);
    assert.equal(got[0], got.length - 1);
    const said = new TextDecoder('utf-8', { fatal: true }).decode(got.slice(1));
    assert.ok(cleanLabel(text).startsWith(said));
  }
});

test("each space keeps its own: another space's is empty until typed there, and kept cleaned", async () => {
  const first = newSpaceKey();
  const second = newSpaceKey();
  await saveSpaceData(0, first, { ...EMPTY_SPACE, adminLabel: ' My\nPixel ' });
  await saveSpaceData(1, second, { ...EMPTY_SPACE });
  assert.equal((await loadSpaceData(0, first)).adminLabel, 'My Pixel');
  assert.equal((await loadSpaceData(1, second)).adminLabel, undefined);
  assert.deepEqual(labelBytes((await loadSpaceData(1, second)).adminLabel ?? ''), new Uint8Array(0));
  await updateSpaceData(1, second, { adminLabel: 'Work' });
  assert.equal((await loadSpaceData(0, first)).adminLabel, 'My Pixel');
  assert.equal((await loadSpaceData(1, second)).adminLabel, 'Work');
  // Emptied, it is gone, and nothing goes.
  await updateSpaceData(0, first, { adminLabel: undefined });
  assert.equal((await loadSpaceData(0, first)).adminLabel, undefined);
  await saveSpaceData(0, first, { ...EMPTY_SPACE, adminLabel: '#\n' });
  assert.equal((await loadSpaceData(0, first)).adminLabel, undefined);
});

test("the button's model: maker and model on Android, the browser and system elsewhere", () => {
  assert.equal(modelOf({ os: 'android', brand: 'google', model: 'Pixel 9 Pro' }), 'Pixel 9 Pro');
  assert.equal(modelOf({ os: 'android', brand: 'OnePlus', model: 'ONEPLUS A6013' }), 'ONEPLUS A6013');
  assert.equal(modelOf({ os: 'android', brand: 'samsung', model: 'SM-S921B' }), 'samsung SM-S921B');
  assert.equal(modelOf({ os: 'web', userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0' }), 'Firefox, Linux');
  assert.equal(modelOf({ os: 'web', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }), 'Safari, iPhone');
  assert.equal(modelOf({ os: 'web', userAgent: '' }), '');
});
