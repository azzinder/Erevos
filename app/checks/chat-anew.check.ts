// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { shownAnew } from '../lib/shown-anew';
import type { Message } from '../lib/chat-screen';

const message = (id: number, tag: string, text = tag): Message => ({ id, peer: 'contact:a', text, mine: false, tag, until: 0, lasts: 0, mark: 0, at: id });

test('a chat opened while a look took messages shows them once that look ends, each once', () => {
  // Shown as the history held them as the chat opened (ids 1, 2); then one the radio brought (3),
  // and one the chat's own look took and kept, now also in the history (4).
  const list = [message(1, 'a'), message(2, 'b'), message(3, 'radio'), message(4, 'own')];
  // The history read whole again: the two from before, the one the look under way took, and the chat's own.
  const whole = [message(11, 'a'), message(12, 'b', 'b, read'), message(13, 'took'), message(14, 'own')];
  const shown = shownAnew(whole, list, new Set([1, 2]));
  // Those already shown keep their ids, so the list does not draw them again (#211).
  assert.deepEqual(shown.map((m) => m.id), [1, 2, 13, 4, 3]);
  assert.equal(shown[1].text, 'b, read');
  // A message with no tag stays as it was shown, unless the history held it.
  const untagged = { ...message(5, ''), tag: '' };
  assert.deepEqual(shownAnew(whole, [untagged], new Set()).map((m) => m.id), [11, 12, 13, 14, 5]);
});

test('#211: read whole again, the messages shown keep their ids, each id once', () => {
  const list = [message(1, 'a'), message(2, 'b')];
  const whole = [message(11, 'a'), message(12, 'a'), message(13, 'b'), { ...message(14, ''), tag: '' }];
  const shown = shownAnew(whole, list, new Set([1, 2]));
  assert.deepEqual(shown.map((m) => m.id), [1, 12, 2, 14]);
  assert.equal(new Set(shown.map((m) => m.id)).size, shown.length);
  // Read whole a second time: the same ids again, nothing drawn anew.
  const again = shownAnew(whole, shown, new Set(shown.map((m) => m.id)));
  assert.deepEqual(again.map((m) => m.id), [1, 12, 2, 14]);
});
