// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Delete messages from a list of chats, held down (#100, components/chat-actions.tsx): a chat's
// messages go and its contact or group stays. A contact's is asked as its Details ask it
// (app/chat.tsx deleteMessages: This phone or Both phones), on home by opening the chat with
// ask=delete; a group's on this phone only (lib/groups.ts clearHere). Never for a chat locked with
// a PIN. Read from the sources, as the screens cannot run here.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a chat held down offers Delete messages, never for one locked with a PIN', () => {
  const actions = read('components/chat-actions.tsx');
  assert.match(actions, /t\('Delete messages'\)/);
  assert.match(actions, /!row\.locked && \(\(kind === 'contact' && onDeleteContact\) \|\| kind === 'group'\)/);
  assert.match(actions, /groups\.clearHere\(id\)/);
  // A group's is asked first.
  assert.ok(actions.indexOf('await confirm(') < actions.indexOf('groups.clearHere(id)'));
});

test("a contact's messages are asked about as its Details ask, on home through its chat", () => {
  const home = read('app/index.tsx');
  assert.match(home, /onDeleteContact=\{\(identity\) => router\.push\(`\/chat\?contact=\$\{identity\}&ask=delete`\)\}/);
  const chat = read('app/chat.tsx');
  assert.match(chat, /deleteNow=\{!!initial && asked === 'delete'\}/);
  assert.match(chat, /onDeleteContact=\{\(identity\) => deleteMessages\(`\$\{CONTACT_PREFIX\}\$\{identity\}`\)\}/);
  // Asked once, for the chat it opened on.
  assert.match(chat, /deleteAsked\.current = true;\n\s+deleteMessages\(initial\);/);
});

test("a group's Details delete its messages here and keep the group", () => {
  const group = read('components/group-chat.tsx');
  assert.match(group, /title=\{t\('Delete messages'\)\}/);
  assert.match(group, /\.clearHere\(info\.id\)/);
});
