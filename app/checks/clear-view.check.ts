// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Clear view (Καθαρή όψη, Κ1 of erevos-ui-preview/clear-view/ΥΛΟΠΟΙΗΣΗ-ΚΑΘΑΡΗ-ΟΨΗ.md): every text
// reads at 7:1, every edge at 3:1, and it draws over every other choice of the look.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { CLEAR, CLEAR_EDITION, CLEAR_OFFER_SCALE, CLEAR_SIZES, CLEAR_TEXT_SCALE, CLEAR_TEXT_SCALES, clearColors, clearLook } from '../theme/clear';
import { contrast } from '../theme/colors';
import { checkedLook, DEFAULT_LOOK } from '../theme/look';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('every text reads at 7:1 on every ground, every edge at 3:1, in light and in dark', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const c = CLEAR[scheme];
    for (const ink of ['text', 'textMuted', 'textFaint', 'accentText', 'success', 'danger', 'warning'] as const) {
      for (const ground of ['background', 'surface', 'surfaceAlt', 'surfacePressed', 'primarySoft'] as const) {
        assert.ok(contrast(c[ink], c[ground]) >= 7, `${scheme}: ${ink} ${c[ink]} on ${ground} ${c[ground]}: ${contrast(c[ink], c[ground]).toFixed(2)}`);
      }
    }
    assert.ok(contrast(c.onPrimary, c.primary) >= 7, `${scheme}: on the main button`);
    assert.ok(contrast(c.heroText, c.hero) >= 7, `${scheme}: on the hero`);
    for (const ground of ['background', 'surface'] as const) {
      assert.ok(contrast(c.border, c[ground]) >= 3, `${scheme}: border on ${ground}`);
      assert.ok(contrast(c.primary, c[ground]) >= 3, `${scheme}: main button on ${ground}`);
    }
    const all = clearColors(scheme);
    assert.equal(all.ground, c.background);
    assert.equal(all.popover, c.surface);
  }
  for (const badge of Object.values(CLEAR_EDITION)) assert.ok(contrast('#FFFFFF', badge) >= 7, badge);
});

test('it draws over the rest of the look, which stays kept as chosen', () => {
  assert.equal(DEFAULT_LOOK.clear, false);
  assert.equal(checkedLook({ clear: true }).clear, true);
  assert.equal(checkedLook({ clear: 'yes' }).clear, false);
  const chosen = { ...DEFAULT_LOOK, look: 'glass' as const, wallpaper: 'photo' as const, motion: true, style: 'neon' as const };
  assert.equal(clearLook(chosen), chosen);
  const clear = clearLook({ ...chosen, clear: true });
  assert.equal(clear.look, 'flat');
  assert.equal(clear.wallpaper, 'plain');
  assert.equal(clear.motion, false);
  assert.equal(clear.style, 'classic');
  assert.ok(CLEAR_TEXT_SCALE >= 1.2);
  const context = read('theme/context.tsx');
  assert.match(context, /const look = useMemo\(\(\) => clearLook\(kept\), \[kept\]\);/);
  assert.match(context, /colors: look\.clear \? clearColors\(scheme, look\.clearStrong\) :/);
  // A chat's own look gives way to Clear view.
  assert.match(read('theme/chat-theme.tsx'), /base && !outer\.clear \?/);
  assert.match(read('components/ui.tsx'), /clear \? clearSized\(\{ \.\.\.variants\[variant\], \.\.\.StyleSheet\.flatten\(style\) \}, clearSize\) : null,/);
  // After the screen's own style, so a size set there grows too.
  assert.match(read('components/ui.tsx'), /        style,\n        \/\/ Clear view[^\n]*\n        clear \? clearSized/);
  assert.match(read('app/appearance.tsx'), /title=\{t\('Easy-read view'\)\}[\s\S]*?onPress=\{\(\) => void setLook\(\{ clear: !look\.clear \}\)\}/);
});

test('its own choices: three letter sizes, stronger contrast, still screens', () => {
  assert.deepEqual(CLEAR_SIZES, ['large', 'larger', 'largest']);
  // About 1 / 1.15 / 1.32 over «Large».
  assert.ok(Math.abs(CLEAR_TEXT_SCALES.larger / CLEAR_TEXT_SCALES.large - 1.15) < 0.01);
  assert.ok(Math.abs(CLEAR_TEXT_SCALES.largest / CLEAR_TEXT_SCALES.large - 1.32) < 0.01);
  assert.equal(DEFAULT_LOOK.clearSize, 'large');
  assert.equal(checkedLook({ clearSize: 'largest' }).clearSize, 'largest');
  assert.equal(checkedLook({ clearSize: 'huge' }).clearSize, 'large');
  assert.equal(DEFAULT_LOOK.clearStrong, false);
  assert.equal(DEFAULT_LOOK.clearStill, true);
  assert.equal(checkedLook({}).clearStill, true);
  assert.equal(checkedLook({ clearStill: false }).clearStill, false);
  // Still by default; moving again only if asked, and then only as the look itself says.
  const moving = { ...DEFAULT_LOOK, clear: true, motion: true };
  assert.equal(clearLook(moving).motion, false);
  assert.equal(clearLook({ ...moving, clearStill: false }).motion, true);
  // Stronger contrast: pure black or white words, the second inks as strong.
  for (const scheme of ['light', 'dark'] as const) {
    const s = clearColors(scheme, true);
    assert.equal(s.text, scheme === 'dark' ? '#FFFFFF' : '#000000');
    assert.equal(s.textMuted, CLEAR[scheme].text);
    for (const ground of ['background', 'surface', 'surfaceAlt'] as const) assert.ok(contrast(s.text, CLEAR[scheme][ground]) >= 7);
  }
  // Commissioner, only in Clear view, once loaded.
  const context = read('theme/context.tsx');
  assert.match(read('theme/fonts.ts'), /applyStyle\(look\.style, styleFonts\(look\.style\), look\.look, letters\);[\s\S]*?if \(look\.clear\) \{\n[^\n]*\n\s+shape\.fonts = clearFonts\(\);\n\s+shape\.weights = \{ name: null, title: null, body: null \};/);
  assert.match(context, /applyLookShape\(look\);/);
  // Leaving a chat sets the space's shape wholly again, so Clear view's letters stay (FABLE! φ1).
  const chat = read('theme/chat-theme.tsx');
  assert.match(chat, /useEffect\(\(\) => \(\) => applyLookShape\(outer\), \[outer\]\);/);
  assert.doesNotMatch(chat, /applyStyle\(/);
  assert.match(context, /if \(patch\.clear\) await ensureClearFonts\(\);/);
  // The chosen chip says so by mark and frame, not colour alone.
  const ui = read('components/ui.tsx');
  assert.match(ui, /\{clear && on \? `✓ \$\{label\}` : label\}/);
  assert.match(ui, /borderWidth: clear && on \? 2 : 1/);
  const appearance = read('app/appearance.tsx');
  for (const k of ['clearSize: size', 'clearStrong: !look.clearStrong', 'clearStill: !look.clearStill']) assert.ok(appearance.includes(k), k);
});

test('offered once on the home screen when the phone shows large letters', () => {
  assert.equal(CLEAR_OFFER_SCALE, 1.3);
  assert.equal(DEFAULT_LOOK.clearOffered, false);
  assert.equal(checkedLook({ clearOffered: true }).clearOffered, true);
  const offer = read('components/clear-offer.tsx');
  assert.match(offer, /if \(look\.clear \|\| look\.clearOffered \|\| fontScale < CLEAR_OFFER_SCALE\) return null;/);
  // Either answer is kept, so it never asks again.
  assert.match(offer, /setLook\(\{ clear: true, clearOffered: true \}\)/);
  assert.match(offer, /setLook\(\{ clearOffered: true \}\)/);
  assert.match(read('app/index.tsx'), /<ClearOffer \/>/);
});

test('Κ2: four tabs, «Others», every target 56 dp, words beside signs, names said', async () => {
  const { barTabs, shownTab, moreItems, clearTabSize, CLEAR_BAR_ROOM, BAR_ROOM, BAR_HREFS } = await import('../lib/bottom-bar');
  const { CLEAR_TARGET } = await import('../theme/clear');
  assert.equal(CLEAR_TARGET, 56);
  // The word under a sign reads about as large as the bar's (FABLE! ν1).
  assert.ok((await import('../theme/clear')).CLEAR_WORD >= 13);
  // The word is drawn by ClearWord (#201), which both take.
  assert.match(read('components/clear-word.tsx'), /fontSize: CLEAR_WORD/);
  for (const f of ['components/composer.tsx', 'components/shortcut-tile.tsx']) assert.match(read(f), /<ClearWord word=/, f);
  assert.deepEqual(barTabs({ phone: true, collection: true, web: false, clear: true }), ['messages', 'calls', 'contacts', 'more']);
  assert.deepEqual(barTabs({ phone: false, collection: true, web: false, clear: true }), ['messages', 'contacts', 'more']);
  assert.deepEqual(barTabs({ phone: true, collection: true, web: false }), ['messages', 'calls', 'contacts', 'collection', 'devices']);
  assert.equal(shownTab('collection', true), 'more');
  assert.equal(shownTab('devices', true), 'more');
  assert.equal(shownTab('devices', false), 'devices');
  assert.equal(BAR_HREFS.more, '/more');
  assert.ok(CLEAR_BAR_ROOM > BAR_ROOM);
  assert.equal(clearTabSize(360), 16);
  assert.equal(clearTabSize(412), 17);
  // With nothing else on: the Collection, Devices, Settings, the panic button and the guide.
  assert.deepEqual(moreItems({ collection: true }).map((i) => i.href), ['/collection', '/devices', '/settings', '/panic', '/guide']);
  assert.deepEqual(moreItems({ collection: false }).map((i) => i.href), ['/devices', '/settings', '/panic', '/guide']);
  // Κ6 2: Remind me and Invite first, then those three, then what the home's «⋯» held (SOS with the panic button).
  const all = moreItems({ collection: true, erevos: true, invite: true, groups: true, publicGroups: true, messages: true, nearby: 'on', radio: true });
  assert.deepEqual(all.map((i) => i.href), ['/?remind=1', '/chat?setup=invite', '/collection', '/devices', '/settings', '/panic', '/sos', '/new-group', '/outing?new=1', '/public-groups', '/starred', '/chat', '/guide']);
  assert.equal(new Set(all.map((i) => i.href)).size, all.length);
  // No invitation from a linked device or with no server; nearby off opens its switch.
  assert.ok(!moreItems({ collection: true, erevos: true, invite: false }).some((i) => i.href === '/chat?setup=invite'));
  assert.ok(moreItems({ collection: true, erevos: true, nearby: 'off' }).some((i) => i.href === '/chat?setup=nearby'));
  for (const i of all) assert.ok(i.detail.length > 10, i.title);
  const bar = read('components/bottom-bar.tsx');
  assert.match(bar, /clear \? \{ minHeight: 56, borderWidth: 2/);
  assert.match(bar, /fontSize: clear \? clearTabSize\(width\) \/ CLEAR_TEXT_SCALE : 11/);
  // Every screen with the bar keeps the bar's room as Clear view makes it.
  for (const file of ['app/index.tsx', 'app/contacts.tsx', 'app/phone.tsx', 'app/devices.tsx', 'app/collection.tsx', 'app/more.tsx']) {
    const src = read(file);
    assert.ok(!/\bBAR_ROOM\b/.test(src), file);
    assert.match(src, /const barRoom = useBarRoom\(\);/, file);
  }
  const ui = read('components/ui.tsx');
  assert.match(ui, /minHeight: clear \? CLEAR_TARGET : compact \? 44 : 52,/);
  assert.match(ui, /minHeight: clear \? CLEAR_TARGET : 38,/);
  // The word is hidden from a screen reader, which says the whole label instead (#201: components/clear-word.tsx).
  assert.match(read('components/composer.tsx'), /minHeight: CLEAR_TARGET, paddingHorizontal: 4[\s\S]*?\{clear \? <ClearWord word=\{word \?\? label\}/);
  assert.match(read('components/shortcut-tile.tsx'), /\{clear \? <ClearWord word=\{word \?\? label\}/);
  assert.match(read('components/clear-word.tsx'), /importantForAccessibility="no-hide-descendants" accessibilityElementsHidden/);
  // Names said: the calls, Send, the microphone and a voice message.
  const chat = read('app/chat.tsx');
  assert.match(chat, /spoken=\{t\('Voice call to \{name\}', \{ name: selectedName \}\)\}/);
  assert.match(chat, /spoken=\{t\('Video call to \{name\}', \{ name: selectedName \}\)\}/);
  assert.match(chat, /to=\{selectedName\}/);
  const composer = read('components/composer.tsx');
  assert.match(composer, /accessibilityLabel=\{to \? t\('Send to \{name\}', \{ name: to \}\) : t\('Send'\)\}/);
  assert.match(composer, /to \? t\('Record a voice message for \{name\}', \{ name: to \}\)/);
  assert.match(read('components/chat-thread-lines.tsx'), /from=\{message\.mine \? undefined : name\}/);
});

test('Κ3: the home in Clear view, its line, its rows, its favourites', async () => {
  const { newsLine } = await import('../theme/clear');
  const words = {
    none: 'Nothing new',
    count: (n: number) => `${n} new`,
    joined: (count: string, names: string) => `${count}, from ${names}`,
    and: ' and ',
    more: (n: number) => `${n} more`,
  };
  assert.equal(newsLine(0, ['Anna'], words), 'Nothing new');
  assert.equal(newsLine(3, [], words), '3 new');
  assert.equal(newsLine(3, ['Anna', 'Nikos', 'Anna'], words), '3 new, from Anna and Nikos');
  assert.equal(newsLine(1, ['Anna'], words), '1 new, from Anna');
  assert.equal(newsLine(9, ['Anna', 'Nikos', 'Maria', 'Giorgos'], words), '9 new, from Anna, Nikos and 2 more');
  const home = read('app/index.tsx');
  assert.match(home, /const topBar = clear \? \(/);
  assert.match(home, /<ClearHomeTop\s+news=\{tabUnread\(allRows \?\? \[\], 'all'\)\}/);
  // No tiles and no floating buttons: Write is at the top.
  assert.match(home, /const tilesOn = !clear && /);
  // None in Clear view: only the search by the thumb, which Clear view never has, may stand there without them.
  assert.match(home, /: \(newChat && !clear\) \|\| newPost \|\| \(searchLow && searchButton\) \? \(/);
  assert.match(home, /const searchLow = usePhoneFlag\(searchByThumb\) && !clear;/);
  assert.match(home, /title=\{clear \? t\('New'\) :/);
  // Κ7 1: what is read stands under Today, This week and Older.
  assert.match(home, /if \(clear\) return \[\.\.\.\(waiting\.length \? \[\{ section: 'unread' \} as Section, \.\.\.waiting\] : \[\]\), \.\.\.inTimeBands\(rest, now\)\];/);
  // The plate's words are white on the edition's colour, at 7:1 (checked above for CLEAR_EDITION).
  const top = read('components/clear-home.tsx');
  assert.match(top, /const ground = EDITION === 'plus' \? CLEAR_EDITION\.plus : CLEAR_EDITION\.erevos;/);
  assert.match(top, /minHeight: CLEAR_TARGET/);
  const row = read('components/chat-row.tsx');
  assert.match(row, /if \(look\.clear\) return <ClearChatRow /);
  // A new one framed with the bar at its left and its whole text; a read one plain, two lines.
  assert.match(row, /lit \? \{ borderWidth: 2, borderColor: colors\.border, borderLeftWidth: CLEAR_NEW_BAR, borderLeftColor: colors\.primary/);
  assert.match(row, /<Text numberOfLines=\{lit \? CLEAR_NEW_LINES : 2\}/);
  // In words: new also when muted, muted, marked, pinned (FABLE! ν1, ν3).
  assert.match(row, /row\.unread \? plural\(row\.unread, '\{n\} new message', '\{n\} new messages'\) : row\.marked \? t\('Marked as not read'\) : ''/);
  assert.match(row, /row\.muted \? t\('Muted'\) : ''/);
  // What the floating buttons held stays reachable in Clear view (FABLE! φ1): the door of hidden
  // chats on holding Write, as on holding New chat; Remind me and Invite as worded buttons.
  assert.match(home, /onWriteLong=\{newChat \? askDoor : undefined\}/);
  assert.match(home, /onLongPress=\{askDoor\}/);
  // Remind me and Invite are in «Others» since Κ6, and home opens the reminder when asked from there.
  assert.match(home, /if \(params\.remind !== '1'\) return;\n\s+setReminding\(true\);\n\s+router\.setParams\(\{ remind: undefined \}\);/);
  assert.match(top, /onLongPress=\{onLongPress\}\n\s+delayLongPress=\{onLongPress \? writeHold : undefined\}/);
  assert.match(top, /button\(t\('Write'\), [^\n]*onWrite, true, undefined, onWriteLong\)/);
  assert.match(read('components/home-top.tsx'), /if \(!clear\) return list;[\s\S]*?t\('Favourite people'\)/);
});

test('Κ4: the chat in Clear view, flat at the left, who and where in words, ask before calling', async () => {
  const { bubbleStyles, oursInks, softBubble } = await import('../theme/bubbles');
  const { CLEAR_MINE_LINE } = await import('../theme/clear');
  for (const scheme of ['light', 'dark'] as const) {
    for (const strong of [false, true]) {
      const colors = clearColors(scheme, strong);
      const b = bubbleStyles('round', colors);
      // Every message at the left: theirs framed on the surface, ours a thick line at its left.
      assert.equal(b.mine.alignSelf, 'flex-start');
      assert.equal(b.theirs.alignSelf, 'flex-start');
      assert.equal(b.mine.borderLeftWidth, CLEAR_MINE_LINE);
      assert.equal(b.mine.backgroundColor, 'transparent');
      assert.equal(b.theirs.backgroundColor, colors.surface);
      assert.deepEqual(b.mineTail, {});
      // Words and times at 7:1 on the grounds they sit on.
      for (const ground of [colors.surface, colors.background]) {
        assert.ok(contrast(b.theirsText.color as string, ground) >= 7, `${scheme} text`);
        assert.ok(contrast(b.mineTime.color as string, ground) >= 7, `${scheme} time`);
      }
      assert.equal(softBubble('round', colors, true).borderLeftWidth, CLEAR_MINE_LINE);
      assert.equal(oursInks(colors), colors);
    }
  }
  // Where ours is, in words alone (lib/chat-screen.ts reads React Native, so read here as text).
  const screen = read('lib/chat-screen.ts');
  assert.match(screen, /if \(message\.mark === WAITING\) return t\('Waits here'\);\n\s+if \(message\.mark === 2\) return t\('Read by them'\);\n\s+if \(message\.mark === 1\) return t\('Arrived'\);\n\s+return t\('Sent'\);/);
  assert.match(screen, /message\.starred \? \[clear \? t\('Starred'\) : '★'\]/);
  const lines = read('components/chat-thread-lines.tsx');
  assert.match(lines, /\{clear \? <ClearWho /);
  assert.doesNotMatch(read('components/call-screen.tsx'), /If you miss it/);
  const wave = read('components/voice-wave.tsx');
  assert.match(wave, /played !== null \? `■ \$\{t\('Stop'\)\}` : `▶ \$\{t\('Listen'\)\}`/);
  assert.match(wave, /t\('Voice message, \{time\}', \{ time: voiceDuration\(ms\) \}\)/);
  const chat = read('app/chat.tsx');
  assert.match(chat, /if \(look\.clear && look\.clearAskCall && !\(await askToCall\(/);
  assert.match(chat, /\{selectedContact && look\.clear \? <ClearOffline \/> : null\}/);
  assert.match(chat, /label=\{look\.clear \? t\('Call'\) : t\('Voice call'\)\}/);
  assert.match(chat, /<Text variant="bodyStrong">\{t\('Back'\)\}<\/Text>/);
  assert.equal(DEFAULT_LOOK.clearAskCall, true);
  assert.equal(checkedLook({ clearAskCall: false }).clearAskCall, false);
  assert.equal(checkedLook({}).clearAskCall, true);
});

test('Κ5: calls in Clear view, missed apart with «Call back», kinds in words, Answer far from Decline', async () => {
  const phone = read('app/phone.tsx');
  assert.match(phone, /\{clear \? \(\n\s+<ClearMissedCalls rows=\{missedRows\} onCall=\{onCall\} \/>/);
  assert.match(phone, /callKind\(call\.type\) === 'missed' && new Date\(call\.at\)\.toDateString\(\) === today && !hiddenNumber\(call\)/);
  assert.match(phone, /<Button title=\{t\('Call \{name\} back', \{ name: who \}\)\}/);
  assert.match(phone, /if \(look\.clear\) return <ClearCallLine /);
  assert.match(phone, /\{`\$\{CLEAR_CALL_SIGNS\[row\.kind\]\} \$\{detail\}`\}/);
  assert.match(phone, /minHeight: CLEAR_TARGET[^\n]*backgroundColor: colors\.primary/);
  assert.match(phone, /\{t\('Call'\)\}<\/Text>/);
  const screen = read('components/call-screen.tsx');
  assert.match(screen, /state === 'incoming' && look\.clear \? \(\n\s+<ClearAnswer /);
  const { CLEAR_ANSWER, CLEAR_ANSWER_HIGH, CLEAR_DECLINE_HIGH, CLEAR_ANSWER_GAP } = { CLEAR_ANSWER: screen.match(/CLEAR_ANSWER = '(#[0-9A-F]{6})'/)![1], CLEAR_ANSWER_HIGH: Number(screen.match(/CLEAR_ANSWER_HIGH = (\d+)/)![1]), CLEAR_DECLINE_HIGH: Number(screen.match(/CLEAR_DECLINE_HIGH = (\d+)/)![1]), CLEAR_ANSWER_GAP: Number(screen.match(/CLEAR_ANSWER_GAP = (\d+)/)![1]) };
  assert.deepEqual([CLEAR_ANSWER_HIGH, CLEAR_ANSWER_GAP, CLEAR_DECLINE_HIGH], [120, 40, 84]);
  assert.ok(contrast('#FFFFFF', CLEAR_ANSWER) >= 7, 'Answer word at 7:1');
  // The Call button's word, and a missed call's red word, at 7:1 in every Clear palette.
  for (const scheme of ['light', 'dark'] as const) {
    for (const strong of [false, true]) {
      const colors = clearColors(scheme, strong);
      assert.ok(contrast(colors.onPrimary, colors.primary) >= 7, `${scheme} call word`);
      assert.ok(contrast(colors.danger, colors.surface) >= 7, `${scheme} missed word`);
    }
  }
});

test('Κ6: the lock in the plate, one row of Services and Trash, one card only when something is wrong', async () => {
  const { clearProblem } = await import('../lib/clear-home');
  const fine = { erevos: true, relay: 'ready', ways: 'sends' as const, waiting: 0, receive: { kind: 'ready' as const } };
  assert.equal(clearProblem(fine), null);
  // Still being read, or starting: nothing is said.
  assert.equal(clearProblem({ ...fine, relay: 'unknown', ways: null, receive: null }), null);
  assert.equal(clearProblem({ ...fine, ways: 'starts' }), null);
  assert.equal(clearProblem({ ...fine, ways: 'waits' }), null);
  // Turned off on purpose is a choice.
  assert.equal(clearProblem({ ...fine, receive: { kind: 'off' } }), null);
  assert.deepEqual(clearProblem({ ...fine, relay: 'none' }), { kind: 'no-server' });
  assert.deepEqual(clearProblem({ ...fine, relay: 'no-queue' }), { kind: 'no-server' });
  assert.deepEqual(clearProblem({ ...fine, ways: 'none' }), { kind: 'no-way', waiting: 0 });
  assert.deepEqual(clearProblem({ ...fine, ways: 'waits', waiting: 2 }), { kind: 'no-way', waiting: 2 });
  assert.deepEqual(clearProblem({ ...fine, receive: { kind: 'needs', missing: ['notices'] } }), { kind: 'no-receive', missing: ['notices'] });
  // One card: what goes out comes before what comes in.
  assert.equal(clearProblem({ ...fine, ways: 'none', receive: { kind: 'needs', missing: ['notices'] } })?.kind, 'no-way');
  // Without Erevos's own chats, only receiving counts.
  assert.equal(clearProblem({ ...fine, erevos: false, relay: 'none', ways: 'none' }), null);

  const top = read('components/clear-home.tsx');
  const { CLEAR_LOCK } = await import('../components/clear-home').catch(() => ({ CLEAR_LOCK: Number(/export const CLEAR_LOCK = (\d+);/.exec(top)?.[1]) }));
  assert.ok(CLEAR_LOCK >= 52);
  // The lock is inside the plate, with its word; no tools row and no buttons under the plate.
  assert.match(top, /minHeight: CLEAR_LOCK,/);
  assert.match(top, /\{t\('Lock'\)\}/);
  assert.doesNotMatch(top, /\{tools\}|more\.map/);
  assert.match(top, /accessibilityRole="alert"/);
  assert.match(top, /<Button title=\{t\('Fix it'\)\} onPress=\{\(\) => router\.push\(problemHref\(problem\)\)\}/);
  const home = read('app/index.tsx');
  // The Ways' line and the line about receiving do not show in Clear view; the card does when needed.
  assert.match(home, /\{erevosOn && !clear && !\(relay === 'ready' && waysInTiles\) && !\(stackChosen && waysQuiet\) \? \(/);
  assert.match(home, /\{receivesAway && !clear && listed\.length > 0/);
  assert.match(home, /<ClearProblemCard problem=\{problem\} \/>/);
  assert.match(home, /plain=\{clear\}/);
  assert.match(home, /<ClearRowButton bin label=\{t\('Trash · \{n\}'/);
  assert.match(read('components/services.tsx'), /plain: \{[^}]*minHeight: 56,/);
});

test('Κ7 1: what is read stands under Today, This week and Older, no empty heading', async () => {
  const { inTimeBands, timeBand } = await import('../lib/clear-home');
  const now = new Date(2026, 11, 12, 9, 0).getTime();
  const at = (y: number, m: number, d: number, h = 12) => new Date(y, m, d, h).getTime();
  assert.equal(timeBand(at(2026, 11, 12, 0), now), 'today');
  assert.equal(timeBand(at(2026, 11, 11, 23), now), 'week');
  assert.equal(timeBand(at(2026, 11, 6, 0), now), 'week');
  assert.equal(timeBand(at(2026, 11, 5, 23), now), 'older');
  const rows = [{ at: at(2026, 11, 12, 8) }, { at: at(2026, 10, 1) }];
  assert.deepEqual(inTimeBands(rows, now), [{ section: 'today' }, rows[0], { section: 'older' }, rows[1]]);
  assert.deepEqual(inTimeBands([], now), []);
});

test('Κ7 2, 3: the chat as a thread, one thing for a screen reader, and what disappears in words', async () => {
  const { timeColumn, THREAD_DOT, THREAD_LINE, secondsLeft, partLeft, vanishTick } = await import('../lib/clear-chat');
  assert.deepEqual([timeColumn(360), timeColumn(412)], [58, 66]);
  // The column follows the letters: Clear view's size times the phone's font scale, up to a most.
  assert.deepEqual([timeColumn(360, 1.58), timeColumn(360, 1.58 * 1.3), timeColumn(360, 1.58 * 2)], [60, 78, 84]);
  assert.deepEqual([timeColumn(412, 1.2), timeColumn(412, 1.58 * 1.3), timeColumn(412, 4)], [66, 78, 104]);
  const thread = read('components/chat-thread-lines.tsx');
  assert.match(thread, /timeColumn\(width, CLEAR_TEXT_SCALES\[look\.clearSize\] \* fontScale\)/);
  // One line always; past the widest column the time shrinks instead of breaking.
  assert.match(thread, /numberOfLines=\{1\} adjustsFontSizeToFit minimumFontScale=\{0\.6\}[^>]*style=\{\{ width: column/);
  assert.deepEqual([THREAD_DOT, THREAD_LINE], [19, 2]);
  const now = 1_800_000_000_000;
  assert.equal(secondsLeft(now + 57_400, now, false), 58);
  // Less motion asked: tens only, so the words change every ten seconds.
  assert.equal(secondsLeft(now + 57_400, now, true), 60);
  assert.equal(secondsLeft(now - 5, now, false), 0);
  assert.equal(partLeft(now + 30_000, 60, now), 0.5);
  assert.equal(partLeft(now + 30_000, 0, now), null);
  assert.deepEqual([vanishTick(58, false), vanishTick(58, true), vanishTick(600, false)], [1000, 10_000, 10_000]);
  const lines = read('components/chat-thread-lines.tsx');
  // The time at the left, the who line and the dot are for the eye; the bubble says it all at once.
  assert.match(lines, /accessibilityLabel=\{clear \? clearSpoken\(message, name, why\) : undefined\}/);
  assert.match(lines, /<ClearThread message=\{message\} colors=\{colors\}>/);
  assert.match(lines, /borderColor: message\.mine \? colors\.primary : colors\.text,\n\s+backgroundColor: message\.mine \? colors\.primary : colors\.background,/);
  assert.match(lines, /\{clear && message\.until \? <ClearVanish /);
  assert.match(lines, /const part = still \? null : partLeft\(until, lasts, now\);/);
  assert.match(lines, /t\('Voice message, \{n\} sec\.'/);
  const chat = read('app/chat.tsx');
  assert.match(chat, /look\.clear && selectedProtection === 'verified' \? \(/);
  assert.doesNotMatch(chat, /look\.clear \? t\('Write a message'\)/);
  // The small orbit in the plate is faint and hidden from a screen reader.
  assert.match(read('components/clear-home.tsx'), /importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style=\{\{ width: 36, height: 36, opacity: 0\.45/);
});
