// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What an error says on the screen: Erevos's own words as they are, a system's or a library's by
// its kind, in plain words (lib/error-text.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { plainError } from '../lib/error-text';
import { setLang, t } from '../lib/i18n';

test('what the system says is said plainly, what Erevos says stays', async () => {
  await setLang('en');
  const network = t('No connection, or the other side did not answer. Check the internet and try again.');
  assert.equal(plainError(new TypeError('Network request failed')), network);
  assert.equal(plainError(new Error('Failed to fetch')), network);
  assert.equal(plainError(new Error('java.net.UnknownHostException: Unable to resolve host "example.org"')), network);
  assert.equal(plainError(new Error('The request timed out')), t('It took too long and stopped. Try again.'));
  const wrong = t('Something went wrong. Try again.');
  assert.equal(plainError(new Error("Cannot read properties of undefined (reading 'x')")), wrong);
  assert.equal(plainError(new Error('Unexpected token < in JSON at position 0')), wrong);
  assert.equal(plainError(null), wrong);
  // Erevos's own, even when its words would read as the system's.
  assert.equal(plainError(new Error(t('That is not a phone number.'))), t('That is not a phone number.'));
  await setLang('el');
  const own = t('That is not a phone number.');
  assert.notEqual(own, 'That is not a phone number.');
  assert.equal(plainError(new Error(own)), own);
  assert.equal(plainError(new TypeError('Network request failed')), t('No connection, or the other side did not answer. Check the internet and try again.'));
  await setLang('en');
  // Anything else: its first line.
  assert.equal(plainError(new Error('The folder is full\nmore for the log')), 'The folder is full');
});
