// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { lastExitText } from '../lib/exit-reason';

const exit = { reason: 3, status: 0, importance: 125, description: 'lmk', at: Date.UTC(2026, 11, 4, 10), pss: 0, rss: 0 };

test('why Android last closed Erevos is said in words, with what Android said, only for a month (#108)', () => {
  const now = Date.UTC(2026, 11, 4, 12);
  assert.match(lastExitText(exit, now), /^Last closed by Android: .+\. The phone was short of memory\. Android said: lmk$/);
  assert.match(lastExitText({ ...exit, reason: 5, description: '' }, now), /Erevos crashed\.$/);
  assert.match(lastExitText({ ...exit, reason: 13 }, now), /Android gave no reason\./);
  assert.equal(lastExitText(null, now), '');
  assert.equal(lastExitText(exit, exit.at + 31 * 86_400_000), '');
});

test('the background settings show it, and the notice that says Android closed it gives the reason in short (#108)', () => {
  const screen = readFileSync(new URL('../app/security.tsx', import.meta.url), 'utf8');
  assert.match(screen, /lastExitText\(lastExit\(\)\)/);
  const notices = readFileSync(new URL('../modules/erevos-call/android/src/main/java/expo/modules/erevoscall/Notices.kt', import.meta.url), 'utf8');
  assert.match(notices, /ExitReasons\.short\(context,/);
  const reasons = readFileSync(new URL('../modules/erevos-call/android/src/main/java/expo/modules/erevoscall/ExitReasons.kt', import.meta.url), 'utf8');
  assert.match(reasons, /getHistoricalProcessExitReasons\(context\.packageName, 0, 16\)/);
});
