// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Tracking left out of links (#236, lib/link-clean.ts): utm_…, fbclid, gclid and the like taken
// out before a link opens and before typed words go, the rest of the link as written; names that
// track only on some sites left elsewhere; on unless turned off, and then nothing changes. Where it
// acts is read in the source.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';

import { cleansLinks, linkToOpen, withoutTracking, wordsToSend } from '../lib/link-clean';

import { ROOT } from './words';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

afterEach(async () => {
  // The setting as a new phone has it.
  const { saveCleansLinks } = await import('../lib/link-clean');
  await saveCleansLinks(true).catch(() => undefined);
});

test('what only tracks goes; the rest of the link stays as written, its order and its #part', () => {
  assert.equal(withoutTracking('https://example.org/a?utm_source=x&id=7&utm_medium=y&fbclid=abc#top'), 'https://example.org/a?id=7#top');
  assert.equal(withoutTracking('https://example.org/a?utm_source=x'), 'https://example.org/a');
  assert.equal(withoutTracking('https://example.org/a?b=2&a=1&gclid=z'), 'https://example.org/a?b=2&a=1');
  assert.equal(withoutTracking('https://example.org/?UTM_Campaign=Q&q=erevos'), 'https://example.org/?q=erevos');
  assert.equal(withoutTracking('https://example.org/a?x=%E2%9C%93&mc_eid=1'), 'https://example.org/a?x=%E2%9C%93');
  assert.equal(withoutTracking('https://example.org/a#x?utm_source=1'), 'https://example.org/a#x?utm_source=1', 'after # is no query');
  assert.equal(withoutTracking('https://example.org/a'), 'https://example.org/a');
  assert.equal(withoutTracking('www.example.org/?fbclid=1&p=2'), 'www.example.org/?p=2');
  // Nothing that tracks: as written, to the letter.
  for (const link of ['https://example.org/?a=1&', 'https://example.org/path?', 'https://example.org/?&&a=1', 'https://example.org/?scid=1&ref_url=x&epik=y']) assert.equal(withoutTracking(link), link);
  // On Amazon the variant chosen stays.
  assert.equal(withoutTracking('https://www.amazon.de/dp/B0?th=1&psc=1&tag=x-21'), 'https://www.amazon.de/dp/B0?th=1&psc=1');
});

test('names that track only on some sites go there, and stay elsewhere', () => {
  assert.equal(withoutTracking('https://youtu.be/abc?si=XYZ&t=30'), 'https://youtu.be/abc?t=30');
  assert.equal(withoutTracking('https://www.youtube.com/watch?v=abc&si=XYZ&feature=share'), 'https://www.youtube.com/watch?v=abc');
  assert.equal(withoutTracking('https://example.org/watch?v=abc&si=XYZ'), 'https://example.org/watch?v=abc&si=XYZ');
  assert.equal(withoutTracking('https://x.com/a/status/1?s=20&t=abc'), 'https://x.com/a/status/1');
  assert.equal(withoutTracking('https://example.org/search?s=20&t=abc'), 'https://example.org/search?s=20&t=abc');
  assert.equal(withoutTracking('https://user@www.youtube.com:443/watch?v=a&si=b'), 'https://user@www.youtube.com:443/watch?v=a');
});

test('in words to send only the links change; off, nothing changes', async () => {
  assert.equal(cleansLinks(), true);
  const words = 'Look: https://example.org/a?utm_source=x&id=7, and www.example.org/?fbclid=1 too? Yes.';
  assert.equal(wordsToSend(words), 'Look: https://example.org/a?id=7, and www.example.org/ too? Yes.');
  assert.equal(wordsToSend('No link here? None.'), 'No link here? None.');
  assert.equal(linkToOpen('https://example.org/?gclid=1'), 'https://example.org/');
  const { saveCleansLinks } = await import('../lib/link-clean');
  await saveCleansLinks(false);
  assert.equal(cleansLinks(), false);
  assert.equal(wordsToSend(words), words);
  assert.equal(linkToOpen('https://example.org/?gclid=1'), 'https://example.org/?gclid=1');
});

test('it acts where links open and typed words go, and has its switch', () => {
  assert.match(read('components/linked-text.tsx'), /export function openLink\(link: string\): void \{\n\s+const url = linkToOpen\(link\);/);
  const chat = read('app/chat.tsx');
  assert.match(chat, /const text = content \? content\.text : wordsToSend\(draft\.text\(\)\.trim\(\)\);/);
  // Every place typed words go from: an edit, Send as SMS, Send later, a safety message, a group, Chat with myself.
  assert.equal(chat.split('wordsToSend(draft.text().trim())').length - 1, 5);
  assert.doesNotMatch(chat, /const text = draft\.text\(\)\.trim\(\);/);
  assert.match(read('components/group-chat.tsx'), /const text = wordsToSend\(draft\.text\(\)\.trim\(\)\);/);
  // SMS, Matrix, XMPP and Nostr too: their sends, sends later and changes; the SMS count counts what goes.
  assert.match(read('app/sms.tsx'), /<SmsCounter text=\{sent\(wordsToSend\(draft\.trim\(\)\)\)\} \/>/);
  assert.match(read('app/matrix-chat.tsx'), /if \(onSend\(wordsToSend\(typed\)\)\) \{/);
  assert.match(read('app/matrix-chat.tsx'), /later\.hold\(wordsToSend\(typed\), at\)/);
  for (const page of ['app/sms.tsx', 'app/xmpp-chat.tsx', 'app/nostr-chat.tsx']) {
    assert.equal(read(page).split('const text = wordsToSend(draft.trim());').length - 1, 2, page);
    assert.doesNotMatch(read(page), /const text = draft\.trim\(\);/, page);
  }
  assert.match(read('components/myself-chat.tsx'), /async function send\(\) \{\n\s+const text = wordsToSend\(draft\.text\(\)\.trim\(\)\);/);
  assert.match(read('app/scan.tsx'), /writeNote\(\{ text: wordsToSend\(text\)/);
  assert.match(read('app/_layout.tsx'), /void loadCleansLinks\(\);/);
  assert.match(read('lib/settings.ts'), /id: 'links', title: mark\('Tracking in links'\)[^\n]*href: '\/security\?part=links'/);
  assert.match(read('app/security.tsx'), /saveCleansLinks\(!cleans\)/);
});
