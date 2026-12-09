// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// One card for a person on every network (#141, lib/person-links.ts, components/other-networks.tsx):
// chats on XMPP, Nostr or Matrix join a card only by hand, one card per chat, and the card opens each
// on its own network.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { isOtherRow, isOwner } from '../lock/contacts-data';
import { accountOf, cardOwner, cardOwners, joinable, joinedTo, networkOf } from '../lib/person-links';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the card owner: kept in Erevos first, then the phone, then the Erevos contact alone', () => {
  assert.equal(cardOwner({ sealed: { id: 'a1' }, phone: { lookup: 'L' }, erevos: 'ff' }), 'sealed:a1');
  assert.equal(cardOwner({ sealed: null, phone: { lookup: 'L' }, erevos: 'ff' }), 'phone:L');
  assert.equal(cardOwner({ sealed: null, phone: null, erevos: 'ff' }), 'erevos:ff');
  assert.equal(cardOwner({ sealed: null, phone: null, erevos: '' }), '');
  // Moved between the phone and Erevos: its joins are still found, under any of its names.
  assert.deepEqual(cardOwners({ sealed: { id: 'a1' }, phone: { lookup: 'L' }, erevos: 'ff' }), ['sealed:a1', 'phone:L', 'erevos:ff']);
  assert.deepEqual(joinedTo(['sealed:a1', 'phone:L'], [{ owner: 'phone:L', row: 'xmpp:a@b' }, { owner: 'phone:M', row: 'xmpp:c@d' }]), ['xmpp:a@b']);
  assert.equal(accountOf('xmpp:a@b'), 'a@b');
});

test('only chats on another network, not invitations, not joined already', () => {
  assert.equal(networkOf('xmpp:a@b'), 'xmpp');
  assert.equal(networkOf('nostr:npub1x'), 'nostr');
  assert.equal(networkOf('matrix:!r:s'), 'matrix');
  assert.equal(networkOf('ab12'), null);
  const rows = [
    { identity: 'xmpp:a@b', network: 'xmpp' },
    { identity: 'nostr:n1', network: 'nostr', invited: true },
    { identity: 'matrix:!r:s', network: 'matrix' },
    { identity: 'ab12' },
  ];
  const others = [{ owner: 'sealed:z', row: 'matrix:!r:s' }];
  assert.deepEqual(joinable(rows, others).map((r) => r.identity), ['xmpp:a@b']);
  assert.deepEqual(joinedTo('sealed:z', others), ['matrix:!r:s']);
  assert.deepEqual(joinedTo('sealed:y', others), []);
});

test('the kept joins are read strictly', () => {
  assert.ok(isOwner('sealed:a1b2c3d4') && isOwner('phone:L') && isOwner(`erevos:${'a'.repeat(64)}`));
  assert.ok(!isOwner('') && !isOwner('other:x') && !isOwner(5));
  assert.ok(isOtherRow('xmpp:a@b') && isOtherRow('nostr:n1') && isOtherRow('matrix:!r:s'));
  assert.ok(!isOtherRow('telegram:1') && !isOtherRow('xmpp:') && !isOtherRow('xmpp:a b'));
});

test('one card per chat, joined by hand, shown on the contact card', () => {
  const store = read('../lib/sealed-contacts.ts');
  assert.match(store, /others: \[\.\.\.data\.others\.filter\(\(o\) => o\.row !== row\)/);
  const card = read('../app/contact-card.tsx');
  assert.match(card, /<OtherNetworksCard owners=\{cardOwners\(card\)\} \/>/);
  const view = read('../components/other-networks.tsx');
  assert.match(view, /rowHref\(row\)/);
  assert.doesNotMatch(view, /linkOther\([^)]*\)\s*;?\s*\}\s*,\s*\[/, 'never joins on its own in an effect');
});
