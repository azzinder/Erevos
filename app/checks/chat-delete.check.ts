// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Delete messages from a list of chats, held down (#100, components/chat-actions.tsx): a chat's
// messages go and its contact or group stays. On home a contact's go from this phone without its
// chat opening (lib/chat-delete.ts); in hidden chats they are asked about as the chat's Details
// ask (app/chat.tsx deleteMessages); a group's go from this phone only (lib/groups.ts clearHere).
// Never for a chat locked with a PIN, and never asked for by an address, which any app or web
// page can open (lib/open-link.ts). Read from the sources, as the screens cannot run here.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a chat held down offers Delete messages, never for one locked with a PIN', () => {
  const actions = read('components/chat-actions.tsx');
  assert.match(actions, /t\('Delete messages'\)/);
  assert.match(actions, /if \(!row\.locked && !row\.person && \(\(kind === 'contact' && \(onDeleteContact \|\| place\.pocket === undefined\)\) \|\| kind === 'group'\)\) rows\.push\(\{ label: t\('Delete messages'\)/);
  assert.match(actions, /groups\.clearHere\(id\)/);
  // A group's is asked first.
  assert.ok(actions.indexOf('await confirm(') < actions.indexOf('groups.clearHere(id)'));
});

test("a contact's messages go from home's list by a tap alone: no address asks for it, and its chat does not open", () => {
  const home = read('app/index.tsx');
  const chat = read('app/chat.tsx');
  // Nothing of it rides on a route, which a link from outside can open.
  for (const source of [home, chat, read('lib/open-link.ts'), read('components/chat-actions.tsx')]) {
    assert.doesNotMatch(source, /ask=delete|deleteNow/);
  }
  assert.doesNotMatch(read('components/chat-actions.tsx'), /router\./);
  const actions = read('components/chat-actions.tsx');
  // Asked first, then deleted here, and the account's linked devices are told.
  assert.ok(actions.indexOf("await confirm(t('Delete messages'), question") < actions.indexOf('await deleteChatHere(identity)'));
  const lib = read('lib/chat-delete.ts');
  assert.match(lib, /history\.clear\(`\$\{CONTACT_PREFIX\}\$\{identity\}`\)/);
  assert.match(lib, /changedHere\(\{ c: identity, gone: true \}\)/);
  // Hidden chats ask as the chat's Details do.
  assert.match(chat, /onDeleteContact=\{\(identity\) => deleteMessages\(`\$\{CONTACT_PREFIX\}\$\{identity\}`\)\}/);
});

test("a group's Details delete its messages here and keep the group", () => {
  const group = read('components/group-chat.tsx');
  assert.match(group, /title=\{t\('Delete messages'\)\}/);
  assert.match(group, /\.clearHere\(info\.id\)/);
});
