// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Two Go libraries in one Android app must never be entered from one thread: each keeps its hold on
// a thread in the same place of it, and takes the other's for its own (#286: Erevos+ closed within
// seconds of Tor and Messenger starting). lyrebird is loaded and called on its own thread alone.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { ROOT } from './words';

const MODULES = join(ROOT, 'modules');
const HOME = 'erevos-core/android/src/main/java/expo/modules/erevoscore/ErevosCoreModule.kt';

/** Source with its comments blanked, and its texts emptied, at the same places. */
const bare = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"/g, (it) => (it.startsWith('"') ? `"${' '.repeat(it.length - 2)}"` : it.replace(/[^\n]/g, ' ')));

/** Where the block whose `{` is the first at or after `from` ends, its `}` included. */
function blockEnd(source: string, from: number): number {
  let deep = 0;
  for (let i = source.indexOf('{', from); i >= 0 && i < source.length; i += 1) {
    if (source[i] === '{') deep += 1;
    else if (source[i] === '}' && (deep -= 1) === 0) return i + 1;
  }
  throw new Error('a block that does not end');
}

/** What in ErevosTransports enters lyrebird's Go on the asker's own thread: empty when nothing does. */
function strays(source: string): string[] {
  const code = bare(source);
  const from = code.indexOf('internal object ErevosTransports');
  assert.ok(from >= 0, 'ErevosTransports');
  const all = code.slice(from, blockEnd(code, from));
  const natives = [...all.matchAll(/external fun (\w+)\(/g)].map((m) => m[1]!);
  assert.deepEqual(natives.sort(), ['soarStart', 'soarStop', 'start', 'via']);
  // Left out: what runs on the thread ([own]'s blocks), how `loaded` is made, and the declarations.
  let left = all;
  const cut = (start: number, end: number) => {
    left = left.slice(0, start) + left.slice(start, end).replace(/[^\n]/g, ' ') + left.slice(end);
  };
  for (const m of all.matchAll(/\bown \{/g)) cut(m.index, blockEnd(all, m.index));
  const made = all.indexOf('private val loaded: Boolean by lazy {');
  assert.ok(made >= 0, 'loaded');
  cut(made, blockEnd(all, made));
  left = left.replace(/(external )?fun \w+\([^)]*\)/g, (it) => ' '.repeat(it.length));
  return [...left.matchAll(new RegExp(`\\b(?:${natives.join('|')})\\(|\\bloaded\\b|\\bloadLibrary\\b`, 'g'))].map((m) => m[0]);
}

const kotlin = () => readFileSync(join(MODULES, HOME), 'utf8');

test('lyrebird is loaded and called on its own thread alone', () => {
  const source = kotlin();
  assert.deepEqual(strays(source), []);
  // One thread, for the life of the app, with nothing else on it.
  assert.match(source, /private val thread = Executors\.newSingleThreadExecutor \{ Thread\(it, "erevos-transports"\)/);
  assert.match(source, /private fun <T> own\(call: \(\) -> T\): T =\s*try \{\s*thread\.submit\(Callable \{ call\(\) \}\)\.get\(\)/);
});

test('a call left on the asker\'s thread is found', () => {
  const source = kotlin();
  const broken = (from: string, to: string) => {
    assert.ok(source.includes(from), from);
    return strays(source.replace(from, to));
  };
  assert.deepEqual(broken('fun roadStop() = own {', 'fun roadStop() = run {'), ['loaded', 'soarStop(']);
  assert.deepEqual(broken('fun via(door: String) = own {', 'fun via(door: String) = run {'), ['loaded', 'via(']);
  assert.deepEqual(broken('val said = own { if (loaded)', 'val said = run { if (loaded)'), ['loaded', 'soarStart(']);
  assert.deepEqual(broken('val said = own {\n', 'val said = run {\n'), ['loaded', 'start(']);
});

test('nothing else in the app loads lyrebird', () => {
  const found: string[] = [];
  for (const name of readdirSync(MODULES, { recursive: true, encoding: 'utf8' })) {
    if (!/\.(kt|java)$/.test(name) || /(^|[\\/])(node_modules|build)[\\/]/.test(name)) continue;
    if (/loadLibrary\("lyrebird"\)/.test(readFileSync(join(MODULES, name), 'utf8'))) found.push(name.replace(/\\/g, '/'));
  }
  assert.deepEqual(found, [HOME]);
});
