// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Checking a contact by QR codes, in person (lib/verify-code.ts): each phone shows a code and
// checks the other's; a key someone in between gave either phone, a phone's own code, another
// contact's code or a later version's never marks a contact checked. With the real Rust core
// (checks/build-core.mjs) for the two chats; the code alone runs without it.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { contactLink, parseContact } from '../lib/contact-code';
import { setCore, type Core } from '../lib/core';
import { randomBytes, toHex } from '../lib/crypto';
import { E2E, toBase64Url, type Received } from '../lib/e2e';
import { qrRows } from '../lib/qr';
import { checkVerifyCode, pqCompared, verifyCode } from '../lib/verify-code';
import { loadE2EData } from '../lock/e2e-data';
import { files } from './files-memory';
import './secure-memory';

const key = () => toHex(randomBytes(32));

test('each side checks the code the other shows, and only that', () => {
  const alice = key();
  const bob = key();
  const mallory = key();
  // Bob shows his; Alice holds Bob's key and her own.
  const bobShows = verifyCode(bob, alice);
  assert.match(bobShows, /^EREVOSV1:[A-Za-z0-9_-]{43}$/);
  assert.equal(checkVerifyCode(bobShows, alice, bob), 'match');
  assert.equal(checkVerifyCode(verifyCode(alice, bob), bob, alice), 'match');
  // Her own screen in a mirror, or a photo of it, checks nothing.
  assert.equal(checkVerifyCode(verifyCode(alice, bob), alice, bob), 'own');
  // Someone in between gave Alice Mallory's key for Bob, and Bob Mallory's for Alice.
  assert.equal(checkVerifyCode(bobShows, alice, mallory), 'other');
  assert.equal(checkVerifyCode(verifyCode(bob, mallory), alice, mallory), 'other');
  assert.equal(checkVerifyCode(verifyCode(mallory, alice), alice, bob), 'other');
  // Another contact's code.
  assert.equal(checkVerifyCode(verifyCode(key(), alice), alice, bob), 'other');
});

test('what is not a code of this version is said for what it is, never taken', () => {
  const alice = key();
  const bob = key();
  const code = verifyCode(bob, alice);
  assert.equal(checkVerifyCode(`  ${code}\n`, alice, bob), 'match');
  assert.equal(checkVerifyCode(code.replace('EREVOSV1', 'EREVOSV3'), alice, bob), 'newer');
  // Version 2 is known: without its two halves it is no code.
  assert.equal(checkVerifyCode(code.replace('EREVOSV1', 'EREVOSV2'), alice, bob), 'none');
  assert.equal(checkVerifyCode(code.replace('EREVOSV1', 'EREVOSV0'), alice, bob), 'none');
  assert.equal(checkVerifyCode(code.slice(0, -1), alice, bob), 'none');
  assert.equal(checkVerifyCode(`${code}A`, alice, bob), 'none');
  assert.equal(checkVerifyCode('erevos://contact?id=00', alice, bob), 'none');
  assert.equal(checkVerifyCode('', alice, bob), 'none');
  // The safety number typed in is not a code.
  assert.equal(checkVerifyCode('12345 '.repeat(12), alice, bob), 'none');
  // The keys are not in it.
  assert.ok(!code.includes(bob) && !code.includes(alice));
});

test('the code fits a small QR code', () => {
  const rows = qrRows(verifyCode(key(), key()));
  assert.ok(rows.length <= 33, `${rows.length} modules`);
});

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const ready = existsSync(built);
if (ready) {
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, call]) => [name, async (...args: never[]) => call(...args)])) as unknown as Core);
} else {
  console.log('Skipping the contact check between two chats: build the core first with node checks/build-core.mjs');
}

const sender = () => toHex(randomBytes(24));

test('two chats check each other by their codes, each marks only what it saw, and the mark is kept', { skip: !ready }, async () => {
  files.clear();
  const aliceKey = randomBytes(32);
  const alice = await E2E.open('space', 0, aliceKey);
  const bob = await E2E.open('hidden', 0, randomBytes(32));
  const aliceFrom = sender();
  const code = parseContact(contactLink({ senderHex: sender(), relayUrl: 'ws://relay:7879', key: toBase64Url(bob.bundle) }))!;
  const added = await alice.addContact(code, aliceFrom);
  const [pending] = alice.pending();
  const hello = (await bob.receive(pending.first)) as Extract<Received, { kind: 'message' }>;
  const bobId = added.identity;
  const aliceId = hello.identity;

  assert.equal(alice.verifiedAt(bobId), 0);
  // Each chat shows version 2, with its own ML-DSA key (#228).
  assert.match(await alice.verifyCode(bobId), /^EREVOSV2:[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{22}\./);
  assert.match(await bob.verifyCode(aliceId), /^EREVOSV2:[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{22}\./);
  // Alice photographs her own screen: nothing.
  assert.equal(await alice.checkVerify(bobId, await alice.verifyCode(bobId)), 'own');
  assert.equal(alice.verifiedAt(bobId), 0);
  // Alice photographs Bob's: checked on her side only.
  assert.equal(await alice.checkVerify(bobId, await bob.verifyCode(aliceId), 1000), 'match');
  assert.equal(alice.verifiedAt(bobId), 1000);
  assert.equal(bob.verifiedAt(aliceId), 0);
  // Bob photographs Alice's.
  assert.equal(await bob.checkVerify(aliceId, await alice.verifyCode(bobId), 2000), 'match');
  assert.equal(bob.verifiedAt(aliceId), 2000);

  // A message from Bob afterwards leaves Alice's mark as it is.
  const toAlice = await bob.seal(aliceId, 'hi', sender());
  await alice.receive(toAlice.packet);
  assert.equal(alice.verifiedAt(bobId), 1000);
  // Once each holds the other's ML-DSA key, a check compares those too, and the mark says so.
  await bob.acceptRequest(aliceId);
  // What each gives the other of its keys, in up to three messages (as checks/copies.check.ts).
  const give = async (from: E2E, to: E2E, id: string) => {
    for (let round = 0; round < 3 && from.keysDue().includes(id); round++) {
      const sealed = await from.seal(id, '', sender(), { keys: true });
      await from.keysGiven(id);
      await to.receive(sealed.packet);
    }
  };
  await give(bob, alice, aliceId);
  await give(alice, bob, bobId);
  assert.equal(await alice.checkVerify(bobId, await bob.verifyCode(aliceId), 1500), 'match');
  assert.equal(alice.verifiedPq(bobId), true);

  // Kept, sealed with the space's key.
  const kept = await loadE2EData('space', 0, aliceKey);
  assert.equal(kept?.contacts.find((c) => c.identity === bobId)?.verified, 1500);
  assert.equal(kept?.contacts.find((c) => c.identity === bobId)?.verifiedPq, true);
  const reopened = await E2E.open('space', 0, aliceKey);
  assert.equal(reopened.verifiedAt(bobId), 1500);
  assert.equal(reopened.verifiedPq(bobId), true);

  // The mark comes off.
  await reopened.unverify(bobId);
  assert.equal(reopened.verifiedAt(bobId), 0);
  assert.equal(reopened.verifiedPq(bobId), false);
  await assert.rejects(reopened.checkVerify('00'.repeat(32), 'EREVOSV1:x'));
});

test('the chat asks once about someone new: until they are checked, or the question is put off (#134)', { skip: !ready }, async () => {
  files.clear();
  const aliceKey = randomBytes(32);
  const alice = await E2E.open('space', 0, aliceKey);
  const bob = await E2E.open('hidden', 0, randomBytes(32));
  const carol = await E2E.open('space', 1, randomBytes(32));
  const aliceFrom = sender();
  const link = (of: E2E) => parseContact(contactLink({ senderHex: sender(), relayUrl: 'ws://relay:7879', key: toBase64Url(of.bundle) }))!;
  const bobId = (await alice.addContact(link(bob), aliceFrom)).identity;
  const hello = (await bob.receive(alice.pending()[0].first)) as Extract<Received, { kind: 'message' }>;
  const aliceId = hello.identity;

  // Added by a link: asked. The one who was added asks too, but not while it is a request.
  assert.equal(alice.asksCheck(bobId), true);
  assert.equal(bob.asksCheck(aliceId), !bob.contacts().find((c) => c.identity === aliceId)!.request);
  assert.equal(alice.asksCheck('00'.repeat(32)), false);

  // A message from them changes nothing, and it is kept.
  await alice.receive((await bob.seal(aliceId, 'hi', sender())).packet);
  assert.equal(alice.asksCheck(bobId), true);
  assert.equal((await loadE2EData('space', 0, aliceKey))?.contacts.find((c) => c.identity === bobId)?.toCheck, true);

  // Put off: never asked again, a later message or opening again does not bring it back; they are still not checked.
  await alice.putOffCheck(bobId);
  assert.equal(alice.asksCheck(bobId), false);
  await alice.receive((await bob.seal(aliceId, 'again', sender())).packet);
  assert.equal(alice.asksCheck(bobId), false);
  assert.equal(alice.verifiedAt(bobId), 0);
  assert.equal((await E2E.open('space', 0, aliceKey)).asksCheck(bobId), false);

  // Checked, by the code or by the same pictures beside this phone: not asked, and taking the mark off asks nothing anew.
  const carolId = (await alice.addContact(link(carol), aliceFrom)).identity;
  assert.equal(alice.asksCheck(carolId), true);
  await alice.markVerified(carolId, 3000);
  assert.equal(alice.asksCheck(carolId), false);
  // Only one checked can be let ask to help on this phone (lib/help.ts); with the mark goes that too, and it does not come back with it.
  await alice.setHelp(carolId, true);
  assert.equal(alice.mayHelp(carolId), true);
  assert.equal((await E2E.open('space', 0, aliceKey)).mayHelp(carolId), true);
  await alice.unverify(carolId);
  assert.equal(alice.asksCheck(carolId), false);
  assert.equal(alice.mayHelp(carolId), false);
  await assert.rejects(alice.setHelp(carolId, true));
  await alice.markVerified(carolId, 4000);
  assert.equal(alice.mayHelp(carolId), false);
  await alice.setHelp(carolId, true);
  await alice.setHelp(carolId, false);
  assert.equal(alice.mayHelp(carolId), false);
  await alice.unverify(carolId);

  // The chat shows it over the messages, with the check that exists and a way to put it off.
  const chat = readFileSync(new URL('../app/chat.tsx', import.meta.url), 'utf8');
  assert.match(chat, /e2e\.asksCheck\(selectedContact\.slice\(CONTACT_PREFIX\.length\)\)/);
  assert.match(chat, /e2e\.putOffCheck\(identity\)/);
  // On a linked device, where the phone's check is not told, neither asked nor said to be unchecked (FABLE! υ1).
  const lib = readFileSync(new URL('../lib/e2e.ts', import.meta.url), 'utf8');
  assert.match(lib, /!contact\.request && !this\.onLinkedDevice\(\);/);
  assert.match(chat, /: e2e\?\.onLinkedDevice\(\)\n\s+\? \/\/[^\n]*\n\s+t\('End-to-end encrypted'\)/);
});

test('version 2 checks the ML-DSA keys too, each half where both phones hold it (#228)', () => {
  const alice = key();
  const bob = key();
  const alicePq = randomBytes(1952);
  const bobPq = randomBytes(1952);
  const malloryPq = randomBytes(1952);
  // Bob holds both keys: his own and Alice's.
  const bobShows = verifyCode(bob, alice, bobPq, alicePq);
  assert.match(bobShows, /^EREVOSV2:[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{22}$/);
  assert.equal(checkVerifyCode(bobShows, alice, bob, alicePq, bobPq), 'match');
  // Someone in between gave Alice another ML-DSA key for Bob, or Bob another for Alice: the
  // identity keys alone would have matched.
  assert.equal(checkVerifyCode(bobShows, alice, bob, alicePq, malloryPq), 'other');
  assert.equal(checkVerifyCode(verifyCode(bob, alice, bobPq, malloryPq), alice, bob, alicePq, bobPq), 'other');
  // Her own code is still her own.
  assert.equal(checkVerifyCode(verifyCode(alice, bob, alicePq, bobPq), alice, bob, alicePq, bobPq), 'own');
  // A half either phone lacks is left unchecked, as version 1 left both.
  assert.equal(checkVerifyCode(bobShows, alice, bob, alicePq, null), 'match');
  assert.equal(checkVerifyCode(verifyCode(bob, alice, bobPq, null), alice, bob, alicePq, bobPq), 'match');
  assert.match(verifyCode(bob, alice, null, alicePq), /^EREVOSV2:[A-Za-z0-9_-]{43}\.-\.[A-Za-z0-9_-]{22}$/);
  // The identity keys still decide first.
  assert.equal(checkVerifyCode(verifyCode(key(), alice, bobPq, alicePq), alice, bob, alicePq, bobPq), 'other');
  // A phone with no ML-DSA key at all shows version 1, which an Erevos before reads, and it is taken.
  assert.match(verifyCode(bob, alice, null, null), /^EREVOSV1:/);
  assert.equal(checkVerifyCode(verifyCode(bob, alice), alice, bob, alicePq, bobPq), 'match');
  // Whether both halves were compared, for the mark that says so.
  assert.equal(pqCompared(bobShows, alicePq, bobPq), true);
  assert.equal(pqCompared(bobShows, alicePq, null), false);
  assert.equal(pqCompared(verifyCode(bob, alice, bobPq, null), alicePq, bobPq), false);
  assert.equal(pqCompared(verifyCode(bob, alice), alicePq, bobPq), false);
  // The keys are not in it, nor the same key under another identity.
  assert.notEqual(verifyCode(bob, alice, bobPq, alicePq).split('.')[1], verifyCode(key(), alice, bobPq, alicePq).split('.')[1]);
});
