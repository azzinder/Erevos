// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Where a long explanation folds (components/ui.tsx MoreText): after its first sentence, in any
// of the app's languages, and only when enough follows.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstSentenceEnd } from '../lib/first-sentence';

test('a long text folds after its first sentence, a short one does not', () => {
  const rest = ' The rest goes on for a good while, long enough that folding it away is worth a tap for whoever reads.';
  assert.equal(firstSentenceEnd(`First one.${rest}`), 'First one.'.length);
  assert.equal(firstSentenceEnd('First one. Short.'), null);
  assert.equal(firstSentenceEnd('No end here, only a comma, and more'), null);
  // Not inside "e.g. this" or "3.5", and Greek capitals count.
  assert.equal(firstSentenceEnd(`Keeps e.g. this and 3.5 MB whole.${rest}`), 'Keeps e.g. this and 3.5 MB whole.'.length);
  assert.equal(firstSentenceEnd(`Πρώτη πρόταση. Η δεύτερη συνεχίζει για αρκετά ακόμη λόγια, τόσα ώστε να αξίζει να διπλωθεί το υπόλοιπο κείμενο εδώ.`), 'Πρώτη πρόταση.'.length);
});
