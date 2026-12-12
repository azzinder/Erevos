// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #194: the SMS chat draws its messages as every other chat does: the tiles of #176 on both sides,
// with the inks stepped to them (BubbleInks), and Clear view's flat boxes.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const sms = readFileSync(new URL('../app/sms.tsx', import.meta.url), 'utf8');

test('#194: SMS messages are tiles like the other chats, with their inks', () => {
  assert.match(sms, /style=\{\[styles\.bubble, m\.mine \? styles\.mine : styles\.theirs, softBubble\(look\.bubbles, colors, m\.mine\)\]\}/);
  assert.match(sms, /<BubbleInks mine=\{m\.mine\}>/);
  assert.equal((sms.match(/<BubbleInks /g) ?? []).length, (sms.match(/<\/BubbleInks>/g) ?? []).length);
  // What waits at the carrier, and what is scheduled or about to go, are tiles too.
  assert.match(sms, /styles\.theirs, softBubble\(look\.bubbles, colors, false\)\]\}/);
  assert.equal((sms.match(/styles\.mine, softBubble\(look\.bubbles, colors, true\), styles\.later\]/g) ?? []).length, 2);
});
