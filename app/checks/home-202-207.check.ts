// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// His notes on APK 136 (#202-#207): the home's strips, its two quieter buttons alike, the summary
// line under the services, Archived/Spam/Trash at the end of the faces, the app's own choices in a
// chat's Appearance, and a Thread's whole line held for a message's menu.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { wordLines } from '../lib/clear-word';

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

test('#209: a chat\'s Appearance has This chat, Bubbles or Thread for that chat alone; app-wide choices stay in the app\'s Appearance', () => {
  const look = read('app/appearance.tsx');
  assert.match(look, /const inChat = useAppLook\(\);/);
  // Easy-read view, the home and chat views and Motion change the whole app: only in the app's own Appearance.
  assert.match(look, /const appWide = shows\('style'\) && title === undefined && inChat === null;/);
  assert.match(look, /\{appWide && !look\.clear \? <ViewChoices look=\{look\} setLook=\{\(patch\) => void setLook\(patch\)\} \/> : null\}/);
  assert.doesNotMatch(look, /app\.setLook|For the whole app|Only this chat/);
  assert.match(look, /<ChatViewHere here=\{look\.chatViewHere\} app=\{inChat\.look\.chatView\} setHere=\{\(chatViewHere\) => void setLook\(\{ chatViewHere \}\)\} \/>/);
  const choices = read('components/view-choices.tsx');
  assert.match(choices, /export function ChatViewHere\(/);
  assert.match(choices, /t\('As the whole app'\)/);
  // The chat's own choice wins over the app's; 'app' (the default) follows the app.
  const theme = read('theme/chat-theme.tsx');
  assert.match(theme, /<AppLook\.Provider value=\{app\}>/);
  assert.match(theme, /const own = look\?\.chatViewHere && look\.chatViewHere !== 'app' \? look\.chatViewHere : outer\.chatView;/);
  assert.match(theme, /chatView: own \}/);
  // FABLE! φ1: choosing only the view in a chat that follows the app keeps only that; its colours go on following the app.
  assert.match(theme, /look\?\.viewOnly \? \{ \.\.\.outer, chatViewHere: look\.chatViewHere, viewOnly: true \} : look/);
  assert.match(theme, /if \(sameButView\(next, shown\)\) return onChange\(next\.chatViewHere === 'app' \? null : \{ \.\.\.outer, chatViewHere: next\.chatViewHere, viewOnly: true \}\);/);
  assert.match(theme, /return onChange\(\{ \.\.\.next, viewOnly: false \}\);/);
  assert.match(theme, /<ThemeProvider look=\{shown\} onChange=\{change\}>/);
  assert.match(read('components/chat-look.tsx'), /const own = !!chat\?\.look && !chat\.look\.viewOnly;/);
  // FABLE! φ2: three cards on a 360 dp phone: each line of the words split between words and made smaller to fit.
  assert.match(choices, /\{wordLines\(label\)\.map\(\(line, at\) => \(\s*<Text key=\{at\} variant="bodyStrong" numberOfLines=\{1\} adjustsFontSizeToFit minimumFontScale=\{0\.7\}/);
  assert.match(choices, /numberOfLines=\{1\} adjustsFontSizeToFit minimumFontScale=\{0\.7\} style=\{WEB \? \{ textAlign: 'center', fontSize: 11 \} : \{ textAlign: 'center' \}\}>\s*\{`✓ \$\{t\('Chosen'\)\}`\}/);
  // FABLE! φ2 on the web (no adjustsFontSizeToFit there): smaller from the start, and short lines in every language.
  assert.match(choices, /style=\{WEB \? \{ textAlign: 'center', fontSize: 13 \} : \{ textAlign: 'center' \}\}/);
  assert.match(choices, /style=\{WEB \? \{ textAlign: 'center', fontSize: 11 \} : \{ textAlign: 'center' \}\}/);
  assert.match(choices, /export const CARD_LINE_MOST = 11;/);
  const CARD_LINE_MOST = 11;
  for (const lang of ['de', 'el', 'es', 'fr', 'it', 'pt', 'sh']) {
    const words = [...readdirSync(join(import.meta.dirname, `../i18n/${lang}`))].map((f) => read(`i18n/${lang}/${f}`)).join('\n');
    for (const key of ['As the whole app', 'Bubbles', 'Thread', 'Chosen']) {
      const said = words.match(new RegExp(`['"]${key}['"]: ['"]([^'"]+)['"]`))?.[1];
      assert.ok(said, `${lang} ${key}`);
      for (const line of wordLines(said)) assert.ok([...line].length <= CARD_LINE_MOST, `${lang} ${key}: «${line}»`);
    }
  }
  const lookTs = read('theme/look.ts');
  assert.match(lookTs, /viewOnly: o\.viewOnly === true,/);
  assert.match(lookTs, /export const CHAT_VIEWS_HERE: ChatViewHere\[\] = \['app', 'bubbles', 'thread'\];/);
  assert.match(lookTs, /chatViewHere: pick\(CHAT_VIEWS_HERE, o\.chatViewHere, 'app'\)/);
  for (const lang of ['de', 'el', 'es', 'fr', 'it', 'pt', 'sh']) {
    const words = read(`i18n/${lang}/chat.ts`);
    assert.match(words, /'As the whole app': /, lang);
    assert.match(words, /'Bubbles or a Thread for this chat alone; the other chats read as the whole app does\.': /, lang);
  }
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

test('#210: a pinned face with something new shows how many on its corner, inside its ring', () => {
  const top = read('components/home-top.tsx');
  assert.match(top, /\{picture\}\s*\{\/\*[\s\S]*?#210[\s\S]*?\*\/\}\s*\{unread > 0 \? \(\s*<View style=\{\{ position: 'absolute', top: 0, right: 0,/);
  assert.match(top, /\{unread > 99 \? '99\+' : String\(unread\)\}/);
  // A muted chat counts none, so it shows none.
  assert.match(top, /face\(row\.identity, shownName\(row\), row\.muted \? 0 : row\.unread,/);
});
