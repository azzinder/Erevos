// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The space's screens stay as they were behind the password screen, and the lock itself has none of
// them drawn again as the password or a fingerprint opens the same space (#220): what they are told of the lock
// stays the same (lib/lock-shown.ts), and so do the screens themselves (app/_layout.tsx,
// SpaceScreens). How many times the home screen is drawn then is counted for the log for testing
// (lib/unlock-drawn.ts). Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { lockShown } from '../lib/lock-shown';
import { homeDraws, homeDrew, unlockCounted, unlockCounts } from '../lib/unlock-drawn';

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
  assert.match(screens, /return only && !ONLY_SCREENS\[only\]\.has\(route\.name\) \? \(\n\s+<AskAgain /);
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
  const fast = layout.slice(layout.indexOf('if (behind !== undefined && behind === space && spaceGated() && sameKey(openKey(), key)) {'), layout.indexOf('// Another space, or this one opened anew'));
  // Counted from before anything is told that the space shows again.
  assert.ok(fast.indexOf('const round = unlockCounts();') > 0 && fast.indexOf('const round = unlockCounts();') < fast.indexOf('setSpaceGated(false);'));
  assert.match(fast, /const home = homeDraws\(\);\n\s+note\('lock', 'unlock-drawn', \{ ms: Date\.now\(\) - began, home: home\.draws, homeMs: home\.ms \}\);/);
  assert.match(fast, /const home = homeDraws\(\);\n\s+\/\/[^\n]*\n\s+if \(!unlockCounted\(round\)\) return;\n\s+note\('lock', 'unlock-after', \{ ms: Date\.now\(\) - began, home: home\.draws, homeMs: home\.ms \}\);\n\s+\}, UNLOCK_COUNTED_MS\);/);
  // The home screen says each of its drawings, with how long it took: numbers only.
  const home = read('app/index.tsx');
  assert.match(home, /function Home\(\) \{\n(?:\s+\/\/[^\n]*\n)*\s+const drawBegan = Date\.now\(\);\n\s+useLayoutEffect\(\(\) => homeDrew\(Date\.now\(\) - drawBegan\)\);/);
  // And when the fingerprint's prompt is asked for is in the log, before the phone's own prompt and the finger.
  const bio = read('lock/biometric.ts');
  assert.match(bio, /noteWhileLocked\('lock', 'biometric-asked', \{ key: kind \}\);\n\s+try \{\n\s+key = fromBase64\(await sealer\.open\(sealed, prompt\)\);/);
});
