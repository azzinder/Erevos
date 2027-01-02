// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// An XMPP account's connection (lib/xmpp.ts XmppConnection, lib/xmpp-sasl.ts, lib/xmpp-store.ts):
// a sign-in tied to its TLS connection (XEP-0440, XEP-0474), refused by the server or by this phone
// when someone is in between and takes the -PLUS kinds out of the list, changes it, or has another
// connection to each side; and a session gone on with after its connection was lost (XEP-0198), each
// message going once, whether the network was cut, went without a word, or came back after the
// server had let go of the session.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';

import { setCore, type Core } from '../lib/core';
import { randomBytes } from '../lib/crypto';
import { networkChanged } from '../lib/network-change';
import { retractXmpp, sendXmppText, settleUnsent, signInXmpp, startSession, takeSent, XmppConnection, XmppError, type XmppState } from '../lib/xmpp';
import { BINDINGS, chooseSasl, IN_BETWEEN, offerText, type Bindings } from '../lib/xmpp-sasl';
import { runXmpp, setXmppConnect, stopXmpp, xmppNow, xmppSend, xmppSetPlain, xmppSignIn, xmppSignInAnyway, xmppTieAgain } from '../lib/xmpp-store';
import { child, el, textOf, type XmlElement } from '../lib/xmpp-xml';
import { setCurrentSpace } from '../lock/keys';
import { DOMAIN, PASSWORD, person, Server, settle } from './xmpp-server';

const built = new URL('./.core/erevos_ffi.js', import.meta.url);
const coreReady = existsSync(built) && typeof (createRequire(import.meta.url)(built.pathname) as Record<string, unknown>).xmpp === 'function';

before(() => {
  if (!coreReady) return;
  const wasm = createRequire(import.meta.url)(built.pathname) as Record<string, (...args: never[]) => unknown>;
  setCore(Object.fromEntries(Object.entries(wasm).map(([name, fn]) => [name, async (...args: never[]) => fn(...args)])) as unknown as Core);
});
after(() => setCore(null));

const ANN = `ann@${DOMAIN}`;
const BEN = `ben@${DOMAIN}`;
const ALL = ['SCRAM-SHA-256-PLUS', 'SCRAM-SHA-1-PLUS', 'SCRAM-SHA-256', 'SCRAM-SHA-1', 'PLAIN'];
const PLAIN_ONLY = ['SCRAM-SHA-256', 'SCRAM-SHA-1', 'PLAIN'];
const values = (): Bindings => ({ 'tls-exporter': randomBytes(32), 'tls-server-end-point': randomBytes(32) });

async function until(done: () => boolean, what: string, most = 8000): Promise<void> {
  for (const end = Date.now() + most; !done(); ) {
    if (Date.now() > end) assert.fail(`waited in vain for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

const between = (error: unknown) => error instanceof XmppError && error.condition === IN_BETWEEN;

// ---- tied to the connection ----

test('the best way both know is chosen, tied where it can be, and what is missing is said', () => {
  const tls = values();
  const pick = (mechanisms: string[], bindings: string[] | null, can: Bindings | undefined = tls, needed = false) => {
    const choice = chooseSasl({ mechanisms, bindings }, true, can, needed);
    return choice && `${choice.name} ${choice.flag}${choice.prove ? ' prove' : ''}`;
  };
  assert.equal(pick(ALL, [...BINDINGS]), 'SCRAM-SHA-256-PLUS p=tls-exporter');
  assert.equal(pick(ALL, ['tls-server-end-point', 'tls-unique']), 'SCRAM-SHA-256-PLUS p=tls-server-end-point');
  assert.equal(pick(['SCRAM-SHA-1-PLUS', 'SCRAM-SHA-256'], [...BINDINGS]), 'SCRAM-SHA-1-PLUS p=tls-exporter');
  // A connection in TLS 1.2 has the certificate alone.
  assert.equal(pick(ALL, [...BINDINGS], { 'tls-server-end-point': randomBytes(32) }), 'SCRAM-SHA-256-PLUS p=tls-server-end-point');
  // A server from before XEP-0440.
  assert.equal(pick(ALL, null), 'SCRAM-SHA-256-PLUS p=tls-exporter');
  assert.equal(pick(ALL, null, { 'tls-server-end-point': randomBytes(32) }), 'SCRAM-SHA-256 n');
  // It has none: said, so that one that does refuses.
  assert.equal(pick(PLAIN_ONLY, null), 'SCRAM-SHA-256 y');
  assert.equal(pick(['PLAIN'], null), 'PLAIN y');
  // In a browser nothing can be tied.
  assert.equal(pick(ALL, [...BINDINGS], undefined as never), 'SCRAM-SHA-256-PLUS p=tls-exporter');
  assert.equal(chooseSasl({ mechanisms: ALL, bindings: [...BINDINGS] }, true, undefined, true)?.flag, 'n');
  // Only what we do not know, and not even the certificate: that must be proved.
  assert.equal(pick(ALL, ['tls-made-up']), 'SCRAM-SHA-256 n prove');
  // But in TLS 1.2 a Prosody says only the connection's keys, which are for TLS 1.3 here: no alarm.
  assert.equal(pick(ALL, ['tls-exporter'], { 'tls-server-end-point': randomBytes(32) }), 'SCRAM-SHA-256 n');
  // Tied once before: nothing less, without proof, and never the password itself.
  assert.equal(pick(PLAIN_ONLY, null, tls, true), 'SCRAM-SHA-256 y prove');
  assert.throws(() => pick(['PLAIN'], null, tls, true), between);
  assert.equal(chooseSasl({ mechanisms: ['PLAIN'], bindings: null }, false), null);
  assert.equal(chooseSasl({ mechanisms: ['X-OAUTH2'], bindings: null }, true), null);
});

test('a server\'s list is hashed as XEP-0474 writes it', () => {
  assert.equal(offerText({ mechanisms: ['SCRAM-SHA-1', 'SCRAM-SHA-1-PLUS', 'A'], bindings: ['tls-server-end-point', 'tls-exporter'] }), 'A\x1eSCRAM-SHA-1\x1eSCRAM-SHA-1-PLUS\x1ftls-exporter\x1etls-server-end-point');
  assert.equal(offerText({ mechanisms: ['B', 'A'], bindings: null }), 'A\x1eB');
});

function tiedServer(): Server {
  const server = new Server();
  const tls = values();
  server.sasl = { mechanisms: ALL, bindings: [...BINDINGS] };
  server.tls = { phone: tls, server: tls };
  return server;
}

const strip = (features: XmlElement): XmlElement => ({
  ...features,
  children: features.children
    .filter((c) => typeof c === 'string' || c.name !== 'sasl-channel-binding')
    .map((c) => (typeof c === 'string' ? c : { ...c, children: c.children.filter((m) => typeof m === 'string' || !textOf(m).endsWith('-PLUS')) })),
});

test('a sign-in is tied to its connection, and the account then takes nothing less', { skip: !coreReady }, async () => {
  const server = tiedServer();
  const ann = await person(server, 'ann');
  ann.connection.close();
  assert.deepEqual(server.signedIn, ['SCRAM-SHA-256-PLUS p=tls-exporter']);
  assert.equal(ann.state.binding, 'on');
  // Someone in between with a certificate of their own: another connection to each side.
  server.tls = { phone: values(), server: values() };
  await assert.rejects(XmppConnection.open(ann.state, server.connect), (error: unknown) => error instanceof XmppError && error.condition === 'not-authorized' && /between/.test(error.message));
  // As Prosody says it, which tells it from a wrong password.
  server.sasl!.other = 'malformed-request';
  await assert.rejects(XmppConnection.open(ann.state, server.connect), between);
  await assert.rejects(signInXmpp(ANN, PASSWORD, undefined, server.connect), between);
  // They take the -PLUS kinds out of the list: this phone does not go on.
  server.meddle = strip;
  await assert.rejects(XmppConnection.open(ann.state, server.connect), between);
  // On the first sign-in, when nothing is known of the server yet, the server refuses.
  await assert.rejects(signInXmpp(ANN, PASSWORD, undefined, server.connect), between);
  // They leave PLAIN alone: the password is not given.
  const said = server.signedIn.length;
  server.meddle = (features) => ({ ...features, children: [el('mechanisms', { xmlns: 'urn:ietf:params:xml:ns:xmpp-sasl' }, el('mechanism', {}, 'PLAIN'))] });
  await assert.rejects(XmppConnection.open(ann.state, server.connect), between);
  assert.equal(server.signedIn.length, said);
  // The person chose to sign in all the same.
  server.meddle = null;
  (await XmppConnection.open({ ...ann.state, binding: 'off' }, server.connect)).close();
  assert.equal(server.signedIn.at(-1), 'SCRAM-SHA-256 n');
  // Not tied, or on a connection that cannot be (a WebSocket): still never the password itself.
  server.sasl = { mechanisms: ['PLAIN'], bindings: null };
  await assert.rejects(XmppConnection.open({ ...ann.state, binding: 'off' }, server.connect), /no safe way/);
  server.tls = {};
  await assert.rejects(XmppConnection.open(ann.state, server.connect), between);
  // An account never tied signs in with it, as before.
  (await XmppConnection.open({ ...ann.state, binding: undefined }, server.connect)).close();
});

test('the first sign-in where the two sides share no way to tie it goes on untied, and the account is not marked as tied', { skip: !coreReady }, async () => {
  // TLS 1.2, as Prosody says it then, and as someone in between could: docs/xmpp.md says so.
  const server = tiedServer();
  const all = values();
  server.tls = { phone: { 'tls-server-end-point': all['tls-server-end-point'] }, server: all };
  server.sasl = { mechanisms: ALL, bindings: ['tls-exporter'] };
  const signed = await signInXmpp(ANN, PASSWORD, undefined, server.connect);
  signed.connection.close();
  assert.equal(server.signedIn.at(-1), 'SCRAM-SHA-256 n');
  assert.equal(signed.state.binding, undefined);
  // Tied once, the account does not take that.
  await assert.rejects(XmppConnection.open({ ...signed.state, binding: 'on' }, server.connect), between);
});

test('a server that proves its list (XEP-0474) is believed when it gives the -PLUS kinds up, and a changed list is found out', { skip: !coreReady }, async () => {
  const server = tiedServer();
  server.sasl!.proves = true;
  const ann = await person(server, 'ann');
  ann.connection.close();
  // The server's owner turned them off: no false alarm.
  server.sasl = { mechanisms: PLAIN_ONLY, bindings: null, proves: true };
  (await XmppConnection.open(ann.state, server.connect)).close();
  // Without the proof it may be anyone.
  server.sasl = { mechanisms: PLAIN_ONLY, bindings: null };
  await assert.rejects(XmppConnection.open(ann.state, server.connect), between);
  // A list changed on its way, on a first sign-in: only the better hash is missing from it.
  server.sasl = { mechanisms: ALL, bindings: [...BINDINGS], proves: true };
  server.meddle = (features) => ({ ...features, children: features.children.map((c) => (typeof c === 'string' ? c : { ...c, children: c.children.filter((m) => typeof m === 'string' || !textOf(m).startsWith('SCRAM-SHA-256')) })) });
  await assert.rejects(signInXmpp(ANN, PASSWORD, undefined, server.connect), between);
});

test('a wrong password is only that, and a server with SCRAM alone signs in as before', { skip: !coreReady }, async () => {
  const server = tiedServer();
  await assert.rejects(signInXmpp(ANN, 'wrong', undefined, server.connect), (error: unknown) => error instanceof XmppError && error.condition === 'not-authorized' && !/between/.test(error.message));
  server.sasl = { mechanisms: PLAIN_ONLY, bindings: null };
  const signed = await signInXmpp(ANN, PASSWORD, undefined, server.connect);
  signed.connection.close();
  assert.equal(server.signedIn.at(-1), 'SCRAM-SHA-256 y');
  assert.equal(signed.state.binding, undefined);
});

// ---- gone on with after the connection was lost ----

type Person = { state: XmppState; connection: XmppConnection };

async function two(t: { after(done: () => void): void }, server: Server): Promise<{ ann: Person; ben: Person }> {
  const ann: Person = await person(server, 'ann');
  const ben: Person = await person(server, 'ben');
  for (const { state } of [ann, ben]) for (const jid of [ANN, BEN]) state.chats[jid] = { jid, messages: [], unread: 0, lastAt: 0, plain: true };
  t.after(() => [ann, ben].forEach((p) => p.connection.close()));
  await settle([ann, ben], 3);
  return { ann, ben };
}

// As lib/xmpp-store.ts has it: what came, then what the server said it has.
async function taken(...people: Person[]): Promise<void> {
  await settle(people, 4);
  for (const p of people) takeSent(p.state, p.connection);
}

const texts = (p: Person, jid: string) => (p.state.chats[jid]?.messages ?? []).map((m) => `${m.text} ${m.state ?? ''}`.trim());
const linkOf = (server: Server, jid: string) => [...server.bound.entries()].find(([full]) => full.startsWith(`${jid}/`))![1];
const down = (p: Person) => new Promise<void>((resolve) => p.connection.whenDown(resolve));

test('cut off in the middle, the session goes on: nothing fetched again, and each message once, both ways', { skip: !coreReady }, async (t) => {
  const server = new Server();
  server.manages = true;
  const { ann, ben } = await two(t, server);
  await sendXmppText(ann.state, ann.connection, BEN, 'one');
  // Sent once the server says it has it.
  assert.deepEqual(texts(ann, BEN), ['one sending']);
  await taken(ann, ben);
  assert.deepEqual(texts(ann, BEN), ['one sent']);

  // What the server says no longer arrives: it has "two", and ann does not know; ben's waits there.
  const first = linkOf(server, ANN);
  first.deaf = true;
  await sendXmppText(ann.state, ann.connection, BEN, 'two');
  await sendXmppText(ben.state, ben.connection, ANN, 'from ben');
  // And then nothing she says does: "three" was written to nobody.
  first.dead = true;
  await sendXmppText(ann.state, ann.connection, BEN, 'three');
  const waits = ann.connection.iq('get', undefined, el('ping', { xmlns: 'urn:xmpp:ping' }));
  const fell = down(ann);
  first.cut();
  await fell;
  assert.ok(ann.connection.waiting && !ann.connection.isOpen && !ann.connection.error);

  const again = await XmppConnection.open(ann.state, server.connect, ann.connection);
  assert.equal(again, ann.connection);
  assert.ok(again.isOpen);
  // A question asked before the cut has its answer.
  assert.equal((await waits).attrs.type, 'result');
  await taken(ann, ben);
  assert.deepEqual(texts(ann, BEN).sort(), ['from ben', 'one sent', 'three sent', 'two sent']);
  assert.deepEqual(texts(ben, ANN).sort(), ['from ben sent', 'one', 'three', 'two']);
  // Only what was missing went on the new connection: no contacts, no archive, no presence.
  const names = linkOf(server, ANN).heard.map((s) => `${s.name} ${child(s, 'query')?.ns ?? ''}`.trim());
  assert.ok(!names.some((n) => n.includes('roster') || n.includes('mam') || n === 'presence'), names.join(', '));
});

test('what the server did not have when it let go of the session goes in the next, and what it had does not go twice', { skip: !coreReady }, async (t) => {
  const server = new Server();
  server.manages = true;
  const { ann, ben } = await two(t, server);
  const first = linkOf(server, ANN);
  first.deaf = true;
  await sendXmppText(ann.state, ann.connection, BEN, 'it has this');
  first.dead = true;
  await sendXmppText(ann.state, ann.connection, BEN, 'not this');
  const waits = ann.connection.iq('get', undefined, el('ping', { xmlns: 'urn:xmpp:ping' }));
  first.cut();
  await until(() => ann.connection.waiting, 'the connection to be known lost');
  // It was away too long: the server let go of the session.
  server.sessions.clear();
  server.bound.delete(ann.connection.fullJid);
  const before = ann.connection;
  const asked = assert.rejects(waits);
  ann.connection = await XmppConnection.open(ann.state, server.connect, before);
  assert.notEqual(ann.connection, before);
  await asked;
  await startSession(ann.state, ann.connection);
  await taken(ann, ben);
  await settleUnsent(ann.state, ann.connection);
  await taken(ann, ben);
  assert.deepEqual(texts(ann, BEN).sort(), ['it has this sent', 'not this sent']);
  assert.deepEqual(texts(ben, ANN).sort(), ['it has this', 'not this']);
  assert.equal(server.seen.filter((s) => s.includes('it has this')).length, 1);
  assert.equal(server.seen.filter((s) => s.includes('not this')).length, 1);
});

test('a server that ends the stream itself is not gone on with, and its next session takes over the same way', { skip: !coreReady }, async (t) => {
  const server = new Server();
  server.manages = true;
  const { ann, ben } = await two(t, server);
  const first = linkOf(server, ANN);
  first.deaf = true;
  first.dead = true;
  await sendXmppText(ann.state, ann.connection, BEN, 'as it stopped');
  first.dead = false;
  first.deaf = false;
  first.end('system-shutdown');
  await until(() => !!ann.connection.error, 'the end');
  assert.ok(!ann.connection.waiting);
  await assert.rejects(sendXmppText(ann.state, ann.connection, BEN, 'after the end'));
  ann.connection = await XmppConnection.open(ann.state, server.connect, ann.connection);
  await startSession(ann.state, ann.connection);
  await taken(ann, ben);
  await settleUnsent(ann.state, ann.connection);
  await taken(ann, ben);
  assert.deepEqual(texts(ann, BEN).sort(), ['after the end failed', 'as it stopped sent']);
  assert.deepEqual(texts(ben, ANN), ['as it stopped']);
});

test('silence after a question is a lost connection; a busy server is not, nor one without Stream Management that answers a ping', { skip: !coreReady }, async (t) => {
  const server = new Server();
  server.manages = true;
  const { ann } = await two(t, server);
  // It answers: open still.
  ann.connection.check(60);
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.ok(ann.connection.isOpen);
  linkOf(server, ANN).dead = true;
  ann.connection.check(60);
  await until(() => ann.connection.waiting, 'the silence to be known');

  const plain = new Server();
  const ben = await person(plain, 'ben');
  t.after(() => ben.connection.close());
  ben.connection.check(60);
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.ok(ben.connection.isOpen);
  linkOf(plain, BEN).dead = true;
  ben.connection.check(60);
  await until(() => !!ben.connection.error, 'the silence to be known');
});

test('closed by this phone, a session is over for the server too; closed while it waits, it does not come back', { skip: !coreReady }, async (t) => {
  const server = new Server();
  server.manages = true;
  const { ann } = await two(t, server);
  assert.equal(server.sessions.size, 2);
  linkOf(server, ANN).cut();
  await until(() => ann.connection.waiting, 'the cut');
  ann.connection.close();
  const tries = server.links.length;
  const next = await XmppConnection.open(ann.state, server.connect, ann.connection);
  t.after(() => next.close());
  assert.notEqual(next, ann.connection);
  assert.ok(!server.links[tries].heard.some((s) => s.name === 'resume'));
  next.close();
  assert.equal([...server.sessions.values()].filter((s) => s.link === server.links[tries]).length, 0);
});

test('a message taken back while it is on its way is taken back there too', { skip: !coreReady }, async (t) => {
  const server = new Server();
  server.manages = true;
  const { ann, ben } = await two(t, server);
  linkOf(server, ANN).deaf = true;
  const sent = await sendXmppText(ann.state, ann.connection, BEN, 'a slip');
  assert.equal(sent.state, 'sending');
  await retractXmpp(ann.state, ann.connection, BEN, sent.id);
  await taken(ben);
  assert.deepEqual(ben.state.chats[ANN].messages.map((m) => [m.text, m.deleted]), [['', true]]);
});

test('a server that says it has more than went, or answers with nonsense, is not believed', { skip: !coreReady }, async (t) => {
  for (const h of ['99', '-1', 'x', '1.5']) {
    const server = new Server();
    server.manages = true;
    const { ann } = await two(t, server);
    linkOf(server, ANN).push(el('a', { xmlns: 'urn:xmpp:sm:3', h }));
    await until(() => !!ann.connection.error, `the answer ${h} to be refused`);
  }
});

// ---- as the store runs it ----

test('the open account goes on by itself after a cut and as the network changes, and begins anew once the server let go of it', { skip: !coreReady }, async () => {
  const server = new Server();
  server.manages = true;
  const ben = await person(server, 'ben');
  setXmppConnect(server.connect);
  setCurrentSpace(8, randomBytes(32));
  const mine = () => (xmppNow().state?.chats[BEN]?.messages ?? []).map((m) => `${m.text} ${m.state}`);
  try {
    runXmpp();
    await until(() => xmppNow().loaded, 'the account to load');
    await xmppSignIn(ANN, PASSWORD);
    await until(() => xmppNow().online, 'the connection');
    await xmppSetPlain(BEN, true);
    await xmppSend(BEN, 'first');
    await until(() => mine().join() === 'first sent', 'the server to say it has it');

    // Cut: it goes on with the same session.
    const was = linkOf(server, ANN);
    was.cut();
    await until(() => !xmppNow().online, 'the cut to be known');
    await until(() => xmppNow().online, 'the session to go on');
    const now = linkOf(server, ANN);
    assert.notEqual(now, was);
    assert.ok(now.heard.some((s) => s.name === 'resume') && !now.heard.some((s) => s.name === 'iq'));

    // No network, then another: the next try comes as it changes, not after the wait.
    server.unreachable = true;
    now.cut();
    await until(() => xmppNow().problem === 'unreachable', 'a try that fails');
    await assert.rejects(xmppSend(BEN, 'offline'));
    server.unreachable = false;
    networkChanged();
    await until(() => xmppNow().online, 'the session to go on', 1800);

    // The server let go of it: a new session, and the contacts again.
    server.unreachable = true;
    linkOf(server, ANN).cut();
    await until(() => xmppNow().problem === 'unreachable', 'a try that fails');
    server.sessions.clear();
    server.unreachable = false;
    networkChanged();
    await until(() => xmppNow().online, 'a new session');
    await until(() => linkOf(server, ANN).heard.some((s) => child(s, 'query')?.ns === 'jabber:iq:roster'), 'its contacts');
    await xmppSend(BEN, 'last');
    await until(() => mine().join() === 'first sent,last sent', 'the last one sent');
    assert.equal(server.seen.filter((s) => s.includes('first')).length, 1);
  } finally {
    stopXmpp();
    setXmppConnect(undefined);
    setCurrentSpace(null);
    ben.connection.close();
  }
});

test('the store says whether the connection open now is tied, also after a cut, and keeps to it once it was', { skip: !coreReady }, async () => {
  const server = tiedServer();
  server.manages = true;
  setXmppConnect(server.connect);
  setCurrentSpace(11, randomBytes(32));
  try {
    runXmpp();
    await until(() => xmppNow().loaded, 'the account to load');
    assert.equal(xmppNow().tie, null);
    // A server that offers only a kind this connection does not have.
    const all = server.tls.phone!;
    server.tls = { phone: { 'tls-server-end-point': all['tls-server-end-point'] }, server: all };
    server.sasl!.bindings = ['tls-exporter'];
    await xmppSignIn(ANN, PASSWORD);
    await until(() => xmppNow().online, 'the connection');
    assert.equal(xmppNow().tie, 'no');
    assert.equal(xmppNow().state?.binding, undefined);
    // After all it begins with: a cut before that begins a new session.
    await xmppSetPlain(BEN, true);
    // Cut, it is not connected, so it says nothing; the same session then goes on with a tied sign-in.
    server.tls = { phone: all, server: all };
    linkOf(server, ANN).cut();
    await until(() => xmppNow().tie === null, 'the cut');
    networkChanged();
    await until(() => xmppNow().tie === 'tied', 'the tied sign-in');
    const now = linkOf(server, ANN);
    assert.ok(now.heard.some((s) => s.name === 'resume') && !now.heard.some((s) => child(s, 'bind')), 'the same session');
    await until(() => xmppNow().state?.binding === 'on', 'the account to keep to it');
    // Not tied any more, as the person chose: not said as tied from the sign-in before.
    await xmppSignInAnyway();
    linkOf(server, ANN).cut();
    await until(() => !xmppNow().online, 'the second cut');
    networkChanged();
    await until(() => xmppNow().tie === 'no', 'the sign-in that is not tied');
    // Nothing known of its TLS, as in a browser.
    server.tls = {} as Server['tls'];
    linkOf(server, ANN).cut();
    await until(() => !xmppNow().online, 'the third cut');
    networkChanged();
    await until(() => xmppNow().tie === 'cannot', 'a connection that cannot be tied');
  } finally {
    stopXmpp();
    setXmppConnect(undefined);
    setCurrentSpace(null);
  }
});

test('with someone in between the store says so, and signs in all the same once the person says so', { skip: !coreReady }, async () => {
  const server = tiedServer();
  setXmppConnect(server.connect);
  setCurrentSpace(9, randomBytes(32));
  try {
    runXmpp();
    await until(() => xmppNow().loaded, 'the account to load');
    await xmppSignIn(ANN, PASSWORD);
    await until(() => xmppNow().online, 'the connection');
    assert.equal(xmppNow().state?.binding, 'on');
    server.meddle = strip;
    linkOf(server, ANN).end();
    await until(() => xmppNow().between, 'the warning');
    assert.ok(!xmppNow().online);
    await xmppSignInAnyway();
    server.meddle = null;
    await until(() => xmppNow().online, 'the sign-in');
    assert.equal(xmppNow().state?.binding, 'off');
    assert.ok(!xmppNow().between && !xmppNow().problem);
    assert.equal(server.signedIn.at(-1), 'SCRAM-SHA-256 n');
    // Not tied, it still gives no one the password itself.
    const kinds = server.sasl!.mechanisms;
    server.sasl!.mechanisms = ['PLAIN'];
    linkOf(server, ANN).end();
    await until(() => !!xmppNow().problem && !xmppNow().online, 'the refusal');
    assert.equal(server.signedIn.at(-1), 'SCRAM-SHA-256 n');
    server.sasl!.mechanisms = kinds;
    // And tied again once the person asks for it, at once.
    await xmppTieAgain();
    await until(() => xmppNow().online && xmppNow().state?.binding === 'on', 'the tied sign-in');
    assert.match(server.signedIn.at(-1)!, /-PLUS /);
    const before = server.signedIn.length;
    await xmppTieAgain();
    await until(() => server.signedIn.length > before && xmppNow().online, 'a second one');
  } finally {
    stopXmpp();
    setXmppConnect(undefined);
    setCurrentSpace(null);
  }
});

test('a refused password is tried again as the network changes, twice at most, and offers no untied sign-in', { skip: !coreReady }, async () => {
  const server = tiedServer();
  let asked = 0;
  setXmppConnect(async () => {
    asked += 1;
    return server.connect();
  });
  setCurrentSpace(12, randomBytes(32));
  const own = server.tls;
  try {
    runXmpp();
    await until(() => xmppNow().loaded, 'the account to load');
    await xmppSignIn(ANN, PASSWORD);
    await until(() => xmppNow().online, 'the connection');
    // Someone in between, whom the server takes for a wrong password.
    server.tls = { phone: values(), server: values() };
    linkOf(server, ANN).end();
    await until(() => /wrong/.test(xmppNow().problem), 'the refusal');
    assert.ok(!xmppNow().between);
    const before = asked;
    for (const tries of [1, 2, 2]) {
      networkChanged();
      // A change is heard a second after (lib/network-change.ts).
      await new Promise((resolve) => setTimeout(resolve, 1300));
      assert.equal(asked - before, tries);
    }
    // Away from them, opened again, it connects, and the count begins anew.
    server.tls = own;
    runXmpp();
    await until(() => xmppNow().online && !xmppNow().problem, 'the connection again');
    server.tls = { phone: values(), server: values() };
    linkOf(server, ANN).end();
    await until(() => /wrong/.test(xmppNow().problem), 'the refusal');
    server.tls = own;
    networkChanged();
    await until(() => xmppNow().online, 'the connection on another network');
  } finally {
    stopXmpp();
    setXmppConnect(undefined);
    setCurrentSpace(null);
  }
});
