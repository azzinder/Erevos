// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// His notes on APK 136 (#202-#207): the home's strips, its two quieter buttons alike, the summary
// line under the services, Archived/Spam/Trash at the end of the faces, the app's own choices in a
// chat's Appearance, and a Thread's whole line held for a message's menu.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('#202: Unread and the Ways are two thin strips across the width, one over the other', () => {
  const top = read('components/home-top.tsx');
  const cards = top.slice(top.indexOf('export function SummaryCards('), top.indexOf('export function PinnedFaces('));
  assert.match(cards, /<View style=\{\{ gap: space\.xs \}\}>/);
  assert.doesNotMatch(cards, /flexDirection: 'row', gap: space\.sm \}\}>/);
  assert.match(cards, /minHeight: STRIP_HEIGHT/);
  const STRIP_HEIGHT = Number(/export const STRIP_HEIGHT = (\d+);/.exec(top)?.[1]);
  const UNREAD_RING = Number(/export const UNREAD_RING = (\d+);/.exec(top)?.[1]);
  // The ring fits inside the strip with its padding, and a strip is no less than a touch's height.
  assert.ok(UNREAD_RING + 2 * 4 <= STRIP_HEIGHT);
  assert.ok(STRIP_HEIGHT >= 44);
  // Past 99 the small ring says «99+», a size smaller, so it stays inside (FABLE! ν1).
  assert.match(top, /return size < 70 && n > 99 \? '99\+' : String\(n\);/);
  assert.match(top, /shown\.length > 2 \? 0\.8 : 1/);
});

test('#203: Remind me and Invite share one look and one size of sign', () => {
  const home = read('app/index.tsx');
  assert.doesNotMatch(home, /remindFab/);
  assert.doesNotMatch(home, /inviteFab/);
  assert.match(home, /<BellIcon color=\{colors\.accentText\} size=\{SIDE_FAB_ICON\} \/>/);
  assert.match(home, /<MailIcon color=\{colors\.accentText\} size=\{SIDE_FAB_ICON\} \/>/);
});

test('#204: «Your summary for today» stands under the services, not under the greeting', () => {
  const home = read('app/index.tsx');
  const top = home.slice(home.indexOf('const topBar = clear ?'), home.indexOf('const summaryLine ='));
  assert.doesNotMatch(top, /Your summary for today/);
  // The first thing of the list's head, over the strips (FABLE! ν2).
  assert.match(home, /<View style=\{styles\.headerBlock\}>\s*\{clear \? null : summaryLine\}/);
  assert.ok(home.indexOf('{clear ? null : summaryLine}') < home.indexOf('<SummaryCards'));
});

test('#205: Archived, Spam and Trash at the end of the faces, a row of their own only without them', () => {
  const home = read('app/index.tsx');
  assert.match(home, /ends=\{clear \? \[\] : folderEnds\}/);
  assert.match(home, /!clear && !facesShown && \(archivedRows\.length/);
  const top = read('components/home-top.tsx');
  const faces = top.slice(top.indexOf('export function PinnedFaces('));
  // After the last face, inside the strip that scrolls.
  assert.ok(faces.indexOf('{ends.map(') > faces.indexOf('{rows.map('));
  assert.ok(faces.indexOf('{ends.map(') < faces.indexOf('</ScrollView>'));
  assert.match(faces, /if \(rows\.length === 0 && !myself && ends\.length === 0\) return null;/);
  // The count on the folder's corner, the name alone under it, never shrunk to fit (FABLE! φ1).
  assert.match(faces, /\{end\.count > 99 \? '99\+' : String\(end\.count\)\}/);
  assert.match(faces, /\{end\.name\}/);
  assert.doesNotMatch(top, /adjustsFontSizeToFit/);
  assert.match(home, /name: label\(count\)\.replace\(` · \$\{count\}`, ''\)/);
  // Every language writes these lines as «name · {n}», so the name comes out whole.
  for (const lang of ['de', 'el', 'es', 'fr', 'it', 'pt', 'sh']) {
    for (const key of ['Archived', 'Spam', 'Trash']) assert.match(read(`i18n/${lang}/sms-tools.ts`), new RegExp(`'${key} · \\{n\\}': '[^']+ · \\{n\\}'`), `${lang} ${key}`);
  }
});

test('#206: a chat\'s Appearance has Easy-read view, Bubbles or Thread and Motion, for the whole app', () => {
  const look = read('app/appearance.tsx');
  assert.match(look, /const inChat = useAppLook\(\);/);
  assert.match(look, /const appWide = shows\('style'\) && \(title === undefined \|\| inChat !== null\);/);
  assert.match(look, /<ViewChoices look=\{app\.look\} setLook=\{\(patch\) => void app\.setLook\(patch\)\} \/>/);
  assert.match(look, /onPress=\{\(\) => void app\.setLook\(\{ clear: !app\.look\.clear \}\)\}/);
  assert.match(look, /onPress=\{\(\) => void app\.setLook\(\{ motion: !app\.look\.motion \}\)\}/);
  const theme = read('theme/chat-theme.tsx');
  assert.match(theme, /<AppLook\.Provider value=\{app\}>/);
});

test('#207: in a Thread the whole line is held for the message\'s menu, in every chat that has one', () => {
  const row = read('components/thread-row.tsx');
  // Not a stop for Tab on a computer (FABLE! φ2).
  assert.match(row, /<Pressable onLongPress=\{onLongPress\} disabled=\{!onLongPress\} accessible=\{false\} focusable=\{false\} tabIndex=\{-1\}/);
  for (const file of ['components/chat-thread-lines.tsx', 'components/group-chat.tsx', 'components/myself-chat.tsx', 'components/matrix-message.tsx', 'app/sms.tsx', 'app/xmpp-chat.tsx', 'app/nostr-chat.tsx']) {
    const text = read(file);
    const plain = text.match(/<InThread[^>]*>/g) ?? [];
    for (const tag of plain) assert.match(tag, /onLongPress=/, `${file}: ${tag}`);
  }
  assert.match(read('components/chat-thread-lines.tsx'), /<Threaded\s+clear=\{clear\}[\s\S]*?onLongPress=\{\s*choosing\s*\? undefined/);
});
