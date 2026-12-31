// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Hooks above early returns (#154): a screen that returns early while something is not known yet
// (a group before its record is read, an SMS conversation before its number) and calls a hook below
// that return runs more hooks on the next draw, and React stops the app («Rendered more hooks than
// during the previous render»). This reads every screen and component and finds a hook called at the
// top of a component after an `if (…) return` there. A guard that cannot change while the app runs
// (the build has backups, the build has the phone part) is let be. Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';

// Guards whose answer is the same for the whole life of the app.
const FIXED = [/^  if \(!CAN_BACK_UP\)/, /^  if \(Platform\.OS !== 'android' \|\| !phoneReady\(\)\)/];

function tsxUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.tsx'))
    .map((e) => join(e.parentPath, e.name));
}

function hooksAfterReturn(file: string): string[] {
  const lines = readFileSync(file, 'utf8').split('\n');
  const found: string[] = [];
  let component: string | null = null;
  let returned = 0;
  lines.forEach((line, i) => {
    const start = /^(?:export (?:default )?)?function ([A-Z]\w*|use[A-Z]\w*)\(/.exec(line);
    if (start) {
      component = start[1];
      returned = 0;
      return;
    }
    if (/^}/.test(line)) component = null;
    if (!component) return;
    if (!returned && /^  if \(/.test(line) && !FIXED.some((r) => r.test(line))) {
      // `if (…) return …;` on one line, or an `if (…) {` block that returns at its top.
      let returns = /\)\s*return\b/.test(line);
      if (/\{\s*$/.test(line)) for (let j = i + 1; !returns && j < lines.length && !/^  }/.test(lines[j]); j++) returns = /^    return\b/.test(lines[j]);
      if (returns) returned = i + 1;
    }
    if (returned && /^  (?:(?:const|let) [^=]+= )?use[A-Z]\w*\(/.test(line)) found.push(`${file}:${i + 1} ${component}: a hook after the return at line ${returned}`);
  });
  return found;
}

test('no component calls a hook after it may have returned early', () => {
  const files = ['app', 'components', 'lock', 'theme', 'lib'].flatMap((d) => {
    try {
      return tsxUnder(d);
    } catch {
      return [];
    }
  });
  assert.ok(files.length > 50, 'the screens are read');
  assert.deepEqual(files.flatMap(hooksAfterReturn), []);
});

// What useMemo and useState are given runs at once, as the component draws: a const of the component
// named there before its own line stops the app («Cannot access … before initialization»), and the
// type check does not say so (#297). A function made inside, called later, may name it.
function namedTooSoon(file: string): string[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  const names = (name: ts.BindingName): string[] => (ts.isIdentifier(name) ? [name.text] : name.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : names(e.name))));
  const inFunction = (body: ts.Block) => {
    const made = new Map<string, number>();
    for (const line of body.statements) {
      if (ts.isVariableStatement(line) && line.declarationList.flags & ts.NodeFlags.BlockScoped) for (const d of line.declarationList.declarations) for (const n of names(d.name)) made.set(n, d.end);
    }
    const runs = (node: ts.Node, own: ReadonlySet<string>): void => {
      if (ts.isFunctionLike(node)) return;
      if (ts.isIdentifier(node)) {
        const parent = node.parent;
        const only = (ts.isPropertyAccessExpression(parent) && parent.name === node) || (ts.isPropertyAssignment(parent) && parent.name === node) || ts.isTypeNode(parent) || ts.isBindingElement(parent) || ts.isVariableDeclaration(parent) && parent.name === node;
        if (!only && !own.has(node.text) && (made.get(node.text) ?? 0) > node.end) found.push(`${file}:${source.getLineAndCharacterOfPosition(node.pos).line + 1} ${node.text}`);
      }
      ts.forEachChild(node, (child) => runs(child, own));
    };
    const calls = (node: ts.Node): void => {
      if (ts.isFunctionLike(node)) return;
      if (ts.isCallExpression(node) && /^use(Memo|State)$/.test(node.expression.getText(source))) {
        const given = node.arguments[0];
        if (given && ts.isArrowFunction(given)) {
          const own = new Set<string>();
          const mine = (n: ts.Node): void => {
            if (ts.isVariableDeclaration(n) || ts.isParameter(n)) names(n.name).forEach((one) => own.add(one));
            ts.forEachChild(n, mine);
          };
          mine(given);
          runs(given.body, own);
        }
      }
      ts.forEachChild(node, calls);
    };
    for (const line of body.statements) calls(line);
  };
  for (const line of source.statements) if (ts.isFunctionDeclaration(line) && line.body) inFunction(line.body);
  return found;
}

test('nothing a component works out as it draws names what it makes only further down', () => {
  assert.deepEqual(['app', 'components', 'lock', 'theme', 'lib'].flatMap(tsxUnder).flatMap(namedTooSoon), []);
});

test('the group screen makes its thread\'s rows and follows what it writes before it may return for a group not known yet', () => {
  const group = readFileSync('components/group-chat.tsx', 'utf8');
  // «New while away» is counted in its message list (components/message-list.tsx), from these.
  const hooks = ['const { rows, home: albumHome } = useMemo(', 'const theirs = useMemo(', 'if (came) list.current?.toNewest(true);'].map((hook) => group.indexOf(hook));
  const early = group.indexOf('  if (!info) {');
  assert.ok(early > 0);
  for (const hook of hooks) assert.ok(hook > 0 && hook < early);
});
