// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The space's screens stay as they were behind the password screen, and the lock itself has none of
// them drawn again as the password or a fingerprint opens the same space (#220): what they are told of the lock
// stays the same (lib/lock-shown.ts), and so do the screens themselves (app/_layout.tsx,
// SpaceScreens). The password screen goes first, and what the space does as it shows again comes
// after its screens are drawn. What is drawn, read and done then is counted for the log for testing
// (lib/unlock-drawn.ts), each under a name the log keeps. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { randomBytes } from '../lib/crypto';
import { moreText } from '../lib/debug-log';
import { lockShown } from '../lib/lock-shown';
import { GAP_EVERY_MS, GAP_MS, homeDraws, homeDrew, READ_LONG_MS, unlockCount, unlockCounted, unlockCounts, unlockDrew, unlockGaps, unlockRead, unlockReads, unlockRootDrawn, unlockShown } from '../lib/unlock-drawn';
import { sealedFile } from '../lock/sealed-file';
import { blobs, files } from './files-memory';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('what the screens are told of the lock stays the same behind the password screen and as the space shows again', () => {
  const open = lockShown({ kind: 'open', space: 0, passwordLock: true }, null);
  assert.deepEqual(open, { space: 0, passwordLock: true, only: null });
  // Locked, the space going on behind: as it was.
  assert.deepEqual(lockShown({ kind: 'locked', behind: 0 }, null), open);
  // Another space than the first one stays itself there too: it is not told it is the first.
  const second = lockShown({ kind: 'open', space: 2, passwordLock: true }, null);
  assert.deepEqual(lockShown({ kind: 'locked', behind: 2 }, null), second);
  // Only the SMS were open: so they stay, until the password says what it opens.
  assert.deepEqual(lockShown({ kind: 'locked', behind: 0 }, 'sms'), lockShown({ kind: 'open', space: 0, passwordLock: true, only: 'sms' }, null));
  assert.deepEqual(lockShown({ kind: 'open', space: 0, passwordLock: true }, 'sms'), open);
  // Locked with no space behind, loading, the first setup: as before any opened.
  const none = { space: 0, passwordLock: false, only: null };
  assert.deepEqual(lockShown({ kind: 'locked' }, 'sms'), none);
  assert.deepEqual(lockShown({ kind: 'loading' }, 'sms'), none);
  assert.deepEqual(lockShown({ kind: 'setup' }, null), none);
  // A space with no password lock, and its lock turned on in it: told.
  assert.equal(lockShown({ kind: 'open', space: 0, passwordLock: false }, null).passwordLock, false);
});

test('the root makes what it tells them anew only when one of the three changes', () => {
  const layout = read('app/_layout.tsx');
  assert.match(layout, /const onlyWas = useRef<OnlyPart \| null>\(null\);\n\s+if \(phase\.kind === 'open'\) onlyWas\.current = phase\.only \?\? null;\n\s+const shown = lockShown\(phase, onlyWas\.current\);/);
  const state = layout.slice(layout.indexOf('const lockState = useMemo<LockState>('), layout.indexOf('// The other space a password given in the open one opens'));
  assert.match(state, /space: shown\.space,\n\s+passwordLock: shown\.passwordLock,/);
  assert.match(state, /only: shown\.only,/);
  // Not on the phase itself: it is another one as the space locks, and again as it opens.
  assert.match(state, /\[shown\.space, shown\.passwordLock, shown\.only, start, relock, gate, fail\],/);
  assert.doesNotMatch(state, /\[phase\b/);
  // What it does is asked of the phase as it is when asked, never as it was when this was made.
  assert.doesNotMatch(state.replace(/setPhase\(\(p\) => [^\n]*\n/g, ''), /\bphase\./);
  // Its own doings are the same from one drawing to the next.
  assert.match(layout, /const fail = useCallback\(\(e: unknown\) => \{[^]*?\}, \[\]\);/);
  assert.match(layout, /\[start, fail\],\n\s+\);\n\n\s+\/\/ The phone's cover goes once/);
  assert.match(layout, /\}, \[gate, start\]\);/);
});

test('the space\'s screens are not drawn again as the password screen comes or goes', () => {
  const layout = read('app/_layout.tsx');
  // One component, drawn again only for its own: the space, the language, the part the password opened.
  assert.match(layout, /const SpaceScreens = memo\(function SpaceScreens\(\{ space, lang, only \}: \{ space: number; lang: Lang; only: OnlyPart \| null \}\) \{/);
  assert.match(layout, /<BehindLock\.Provider value=\{!!locked\}>\n\s+\{\/\*[^\n]*\*\/\}\n\s+<SpaceScreens space=\{space\} lang=\{lang\} only=\{lockState\.only\} \/>/);
  const shell = layout.slice(layout.indexOf('function Shell('), layout.indexOf('const SpaceScreens = memo('));
  // Shell itself has no Stack, and nothing of the Stack's: it is drawn again at each lock and unlock.
  assert.doesNotMatch(shell, /<Stack\b|screenLayout|screenOptions/);
  const screens = layout.slice(layout.indexOf('const SpaceScreens = memo('), layout.indexOf('function ScreensGone('));
  assert.match(screens, /<Stack\n\s+key=\{`\$\{space\}-\$\{lang\}`\}/);
  // With only a part open, any other screen asks for the password again, as before.
  assert.match(screens, /const shows = only \? onlyShows\(only, route\.name, [^\n]*\) : 'shown';\n\s+return shows === 'locked' \? \(\n\s+<AskAgain /);
  assert.match(screens, /\) : part && !modules\.has\(part\) \? \(/);
});

test('how many times the home screen is drawn after a fast unlock is counted for the log, and only then', () => {
  // Nothing counted before an unlock.
  homeDrew(40);
  assert.deepEqual(homeDraws(), { draws: 0, ms: 0 });
  const first = unlockCounts();
  assert.deepEqual(homeDraws(), { draws: 0, ms: 0 });
  homeDrew(120.4);
  homeDrew(30.3);
  homeDrew(-5);
  assert.deepEqual(homeDraws(), { draws: 3, ms: 151 });
  // Locked and opened again before the first one's time came: the new opening counts from nothing.
  const second = unlockCounts();
  assert.notEqual(second, first);
  assert.deepEqual(homeDraws(), { draws: 0, ms: 0 });
  homeDrew(10);
  // The first one's time comes: it does not end the second's counting, and says it is not its own (FABLE! ν1).
  assert.equal(unlockCounted(first), false);
  assert.deepEqual(homeDraws(), { draws: 1, ms: 10 });
  homeDrew(5);
  assert.deepEqual(homeDraws(), { draws: 2, ms: 15 });
  // The second's own time ends it, once.
  assert.equal(unlockCounted(second), true);
  assert.equal(unlockCounted(second), false);
  assert.deepEqual(homeDraws(), { draws: 0, ms: 0 });
  homeDrew(10);
  assert.deepEqual(homeDraws(), { draws: 0, ms: 0 });
  const layout = read('app/_layout.tsx');
  const fast = layout.slice(layout.indexOf('if (behind !== undefined && behind === space && spaceGated() && isOpenKey(key)) {'), layout.indexOf('// Another space, or this one opened anew'));
  // Counted from before anything is told that the space shows again.
  assert.ok(fast.indexOf('const round = unlockCounts(began);') > 0 && fast.indexOf('const round = unlockCounts(began);') < fast.indexOf('setPhase('));
  assert.match(fast, /requestAnimationFrame\(\(\) => requestAnimationFrame\(\(\) => note\('lock', 'unlock-drawn', \{ ms: Date\.now\(\) - began, \.\.\.unlockCount\(\) \}\)\)\);/);
  assert.match(fast, /const count = unlockCount\(\);\n\s+const reads = unlockReads\(\);\n\s+\/\/[^\n]*\n\s+if \(!unlockCounted\(round\)\) return;\n\s+note\('lock', 'unlock-after', \{ ms: Date\.now\(\) - began, \.\.\.count \}\);/);
  assert.match(fast, /\}, UNLOCK_COUNTED_MS\);\n\s+return;\n/);
  // The home screen says each of its drawings, with how long it took: numbers only.
  const home = read('app/index.tsx');
  assert.match(home, /function Home\(\) \{\n(?:\s+\/\/[^\n]*\n)*\s+const drawBegan = Date\.now\(\);\n\s+useLayoutEffect\(\(\) => homeDrew\(Date\.now\(\) - drawBegan\)\);/);
  // And when the fingerprint's prompt is asked for is in the log, before the phone's own prompt and the finger.
  const bio = read('lock/biometric.ts');
  assert.match(bio, /noteWhileLocked\('lock', 'biometric-asked', \{ key: kind \}\);\n\s+try \{\n\s+key = fromBase64\(await sealer\.open\(sealed, prompt\)\);/);
});

test('the password screen goes first, and what the space does as it shows again comes once its screens are drawn', () => {
  const layout = read('app/_layout.tsx');
  const fast = layout.slice(layout.indexOf('if (behind !== undefined && behind === space && spaceGated() && isOpenKey(key)) {'), layout.indexOf('// Another space, or this one opened anew'));
  const order = ['setPhase({ kind: \'open\', space, passwordLock: true, only });', 'const rest = () => {', 'setSpaceGated(false);', 'forgetKnownNamesAfter(-1);', 'void refreshKnownNames();', 'collectionJobsAfterOpen();', 'cameraFollows(true);', 'requestAnimationFrame(() => requestAnimationFrame(rest));', 'setTimeout(rest, UNLOCK_REST_MS);'];
  const at = order.map((line) => fast.indexOf(line));
  assert.ok(at.every((where) => where > 0), JSON.stringify(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  // Each of them once: nothing of it is done before the password screen went, nor twice.
  for (const line of order) assert.equal(fast.split(line).length, 2, line);
  // Done once, by the frames or by the timer, whichever comes first.
  assert.match(fast, /let owed = true;\n\s+const rest = \(\) => \{\n\s+if \(!owed\) return;\n\s+owed = false;\n/);
  // And only while this unlock is the latest thing the lock did, the space still counts as behind
  // the password screen and its key is the one open: locked again or closed meanwhile, nothing of it.
  assert.match(fast, /owed = false;\n\s+\/\/[^\n]*\n\s+if \(unlockRun\.current !== run \|\| !spaceGated\(\) \|\| !isOpenKey\(key\)\) return;\n\s+const waited = Date\.now\(\) - began;\n\s+const at = Date\.now\(\);\n\s+setSpaceGated\(false\);/);
  assert.match(fast, /const run = \+\+unlockRun\.current;/);
  // A lock and a start each end what an unlock before them left to do, before anything else of theirs.
  assert.match(layout, /gating\.current = true;\n\s+\/\/[^\n]*\n\s+unlockRun\.current \+= 1;\n\s+const run = \+\+gateRun\.current;/);
  assert.match(layout, /const start = useCallback\(async \(\) => \{\n\s+\/\/[^\n]*\n\s+unlockRun\.current \+= 1;\n/);
  // Hidden chats opened from the password screen end it too: they may come only while it is up.
  assert.equal(layout.split('unlockRun.current').length - 1, 5);
  // Nowhere else does the space stop counting as behind the password screen while it is open.
  assert.equal(layout.split('setSpaceGated(false)').length - 1, 1);
});

test('what is drawn and done after a fast unlock is counted by name, under names the log keeps', () => {
  unlockDrew('rows');
  assert.deepEqual(unlockCount(), { home: 0, 'home-ms': 0, reads: 0, 'read-ms': 0 });
  const round = unlockCounts(1000);
  assert.deepEqual(unlockCount(), { home: 0, 'home-ms': 0, reads: 0, 'read-ms': 0 });
  homeDrew(120.4);
  for (let i = 0; i < 40; i++) unlockDrew('rows');
  unlockDrew('screens');
  unlockDrew('inbox', 12.6);
  unlockDrew('inbox', 30);
  // A name the log would not keep, or one that would pass for another field, is not counted.
  for (const bad of ['homeMs', 'Rows', 'a b', '', 'ms', 'reads', 'rows-ms', 'x'.repeat(21)]) unlockDrew(bad, 5);
  const count = unlockCount();
  assert.deepEqual(count, { home: 1, 'home-ms': 120, rows: 40, screens: 1, inbox: 2, 'inbox-ms': 43, reads: 0, 'read-ms': 0 });
  // Every field reaches the log: the first build with this said `homeMs`, which the log dropped.
  assert.equal(moreText({ ms: 2100, ...count }), 'ms=2100 home=1 home-ms=120 rows=40 screens=1 inbox=2 inbox-ms=43 reads=0 read-ms=0');
  // No more names than a line of the log holds.
  for (const name of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) unlockDrew(name);
  assert.equal(Object.keys(unlockCount()).filter((field) => !field.endsWith('-ms') && field !== 'reads').length, 8);
  assert.equal(unlockCounted(round), true);
  assert.deepEqual(unlockCount(), { home: 0, 'home-ms': 0, reads: 0, 'read-ms': 0 });
  // The notes of the fast unlock name their fields so.
  const layout = read('app/_layout.tsx');
  assert.doesNotMatch(layout, /homeMs/);
  const fields = [...layout.matchAll(/note\('lock', 'unlock-[a-z]+', \{([^}]*)\}\)/g)].flatMap((found) => [...found[1].matchAll(/(?:^|,)\s*(?:'([^']+)'|([A-Za-z]\w*)):/g)].map((field) => field[1] ?? field[2]));
  assert.deepEqual(fields, ['wait', 'gate', 'most', 'heard', 'rest', 'ms', 'ms', 'name', 'ms', 'from', 'ms']);
  for (const field of fields) assert.match(field, /^[a-z0-9][a-z0-9-]{0,39}$/, field);
  assert.match(layout, /const SpaceScreens = memo\(function SpaceScreens\([^\n]*\n\s+\/\/[^\n]*\n\s+unlockDrew\('screens'\);/);
  assert.match(read('app/index.tsx'), /acts: \{ current: RowActs \};\n\s+\}\) \{\n\s+\/\/[^\n]*\n\s+unlockDrew\('rows'\);/);
});

test('when the password screen was gone is said once for an opening, with how long its drawing lasted', () => {
  assert.equal(unlockShown(5000), null);
  unlockRootDrawn(900);
  const round = unlockCounts(1000);
  unlockRootDrawn(1010);
  // Only the first drawing of the root since the space opened counts.
  unlockRootDrawn(1500);
  assert.deepEqual(unlockShown(1040), { ms: 40, render: 30 });
  assert.equal(unlockShown(1100), null);
  assert.equal(unlockCounted(round), true);
  // The root not seen drawn: no time for it, never a negative one.
  const next = unlockCounts(2000);
  assert.deepEqual(unlockShown(2050), { ms: 50, render: 0 });
  assert.equal(unlockCounted(next), true);
  const layout = read('app/_layout.tsx');
  assert.match(layout, /const shown = lockShown\(phase, onlyWas\.current\);\n\s+\/\/[^\n]*\n\s+if \(phase\.kind === 'open'\) unlockRootDrawn\(\);/);
  const shell = layout.slice(layout.indexOf('function Shell('), layout.indexOf('const SpaceScreens = memo('));
  assert.match(shell, /const showing = phase\.kind === 'open' && !error;\n\s+useLayoutEffect\(\(\) => \{\n\s+if \(!showing\) return;\n\s+const shown = unlockShown\(\);\n\s+if \(shown\) note\('lock', 'unlock-shown', shown\);\n\s+\}, \[showing\]\);/);
  // Before any of Shell's returns: it is asked on every drawing of it.
  assert.ok(shell.indexOf('const showing = ') < shell.indexOf('if (error) {'));
});

test('when Erevos could run nothing else after a fast unlock is found from a timer that comes late', () => {
  const gaps = unlockGaps(1000, 3500);
  let now = 1000;
  for (let i = 0; i < 3; i++) gaps.seen((now += GAP_EVERY_MS));
  assert.deepEqual(gaps.found(), []);
  // Late, but by less than a gap.
  gaps.seen((now += GAP_EVERY_MS + GAP_MS - 1));
  assert.deepEqual(gaps.found(), []);
  const from = now - 1000;
  gaps.seen((now += 2000));
  assert.deepEqual(gaps.found(), [{ from, ms: 2000 }]);
  gaps.seen((now += GAP_EVERY_MS));
  // Told after the time it watches: Erevos left and come back is not Erevos busy.
  gaps.seen((now += 60_000));
  assert.deepEqual(gaps.found(), [{ from, ms: 2000 }]);
  // No more than a few are kept.
  const many = unlockGaps(0, 100_000);
  for (let i = 1; i <= 20; i++) many.seen(i * 1000);
  assert.equal(many.found().length, 6);
  const layout = read('app/_layout.tsx');
  assert.match(layout, /const gaps = unlockGaps\(began, UNLOCK_COUNTED_MS \+ 500\);\n\s+const watch = setInterval\(\(\) => gaps\.seen\(Date\.now\(\)\), GAP_EVERY_MS\);/);
  // The timer ends with the counting, whether that opening was still counted or not.
  assert.match(layout, /setTimeout\(\(\) => \{\n\s+clearInterval\(watch\);\n\s+const count = unlockCount\(\);/);
  assert.match(layout, /for \(const gap of gaps\.found\(\)\) note\('lock', 'unlock-busy', \{ from: gap\.from, ms: gap\.ms \}\);/);
});

test('the space\'s own kept values read after a fast unlock are counted, the long ones by their file\'s name, and never a hidden chat\'s', async () => {
  unlockRead('erevos-e2e', 400);
  assert.deepEqual(unlockReads(), []);
  const round = unlockCounts();
  unlockRead('erevos-inbox', READ_LONG_MS - 1);
  unlockRead('erevos-e2e', 400.4);
  unlockRead('erevos-history', 90);
  unlockRead('erevos-chat-list', 700);
  unlockRead('erevos-sms', 60);
  // A name the log would not keep is counted, and not named.
  unlockRead('Erevos E2E', 900);
  assert.deepEqual(unlockReads(), [{ name: 'erevos-chat-list', ms: 700 }, { name: 'erevos-e2e', ms: 400 }, { name: 'erevos-history', ms: 90 }]);
  assert.deepEqual(unlockCount(), { home: 0, 'home-ms': 0, reads: 6, 'read-ms': 2199 });
  for (const read of unlockReads()) assert.equal(moreText({ name: read.name, ms: read.ms }), `name=${read.name} ms=${read.ms}`);
  assert.equal(unlockCounted(round), true);
  assert.deepEqual(unlockReads(), []);

  // The kept values themselves say it (lock/sealed-file.ts): one read of the space's, none for its hidden chats'.
  files.clear();
  blobs.clear();
  type Data = { items: string[] };
  const checked = (v: unknown): Data => ({ items: Array.isArray((v as Partial<Data> | null)?.items) ? ((v as Data).items as string[]) : [] });
  const store = sealedFile<Data>({ name: 'erevos-check-unlock', empty: { items: [] }, checked, block: 1024 });
  const key = randomBytes(32);
  const hidden = randomBytes(32);
  const large = { items: Array.from({ length: 400 }, (_, i) => `x${i}`.padEnd(100, 'é')) };
  await store.save('space', 0, key, large);
  await store.save('hidden', 0, hidden, large);
  await store.save('hidden1', 0, hidden, large);
  // Not counted outside a fast unlock.
  assert.deepEqual(await store.load('space', 0, key), large);
  assert.equal(unlockCount().reads, 0);
  const again = unlockCounts();
  assert.deepEqual(await store.load('hidden', 0, hidden), large);
  assert.deepEqual(await store.load('hidden1', 0, hidden), large);
  assert.equal(unlockCount().reads, 0);
  assert.deepEqual(await store.load('space', 0, key), large);
  assert.equal(unlockCount().reads, 1);
  assert.ok(unlockCount()['read-ms'] >= 0);
  assert.equal(unlockCounted(again), true);
  const sealed = read('lock/sealed-file.ts');
  assert.equal(sealed.split('unlockRead(').length - 1, 1);
  assert.match(sealed, /if \(holder === 'space'\) unlockRead\(name, took\.ms \+ Date\.now\(\) - began\);/);
});

test('the password field lets go of the keyboard while the phone asks for the finger, and takes it again only when the password is what is left', () => {
  const gate = read('lock/gate.tsx');
  const asks = gate.slice(gate.indexOf('async function fingerprint() {'), gate.indexOf('async function submit() {'));
  assert.ok(asks.indexOf('Keyboard.dismiss();') > 0 && asks.indexOf('Keyboard.dismiss();') < asks.indexOf('await unlockWithBiometric('));
  // Opened: nothing more is asked of the field. Said only once Erevos took the space.
  assert.match(asks, /await onUnlock\(space\);\n\s+opened = true;\n\s+return;/);
  assert.match(asks, /\} finally \{\n\s+setBusy\(false\);\n\s+setAsking\(false\);\n\s+\/\/[^\n]*\n\s+if \(!opened\) setFieldTurn\(\(turn\) => turn \+ 1\);\n\s+\}/);
  assert.match(gate, /<Input\n\s+key=\{fieldTurn\}\n\s+value=\{password\}\n\s+onChangeText=\{setPassword\}\n\s+onSubmitEditing=\{submit\}\n\s+secureTextEntry\n\s+autoFocus\n/);
});
