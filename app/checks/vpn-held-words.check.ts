// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// #232: with "Never without the VPN" on and the app's VPN not connected, a request (the Radio
// search in the Collection) failed at the VPN's door on this device and said so in Java's words,
// naming 127.0.0.1. Now it says why in the owner's words (lib/net-http.ts heldOr, VpnHeldError);
// any other failure stays as it was.
// Run with: npm run check
/// <reference types="node" />
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { heldOr, HttpTooLargeError, netHttp, VpnHeldError } from '../lib/net-http';
import { setVpnNow } from '../lib/vpn-now';

afterEach(() => setVpnNow({ state: 'off', never: false }));

const JAVA = new Error('java.net.ConnectException: Failed to connect to /127.0.0.1:1');

test('with no VPN, a failure stays as it was, 127.0.0.1 or not', () => {
  assert.equal(heldOr(JAVA), JAVA);
  const other = new Error('Network request failed');
  assert.equal(heldOr(other), other);
});

test('while the VPN holds everything back, any failure says why in words', () => {
  setVpnNow({ state: 'down', never: true });
  assert.ok(heldOr(JAVA) instanceof VpnHeldError);
  assert.ok(heldOr(new Error('timeout')) instanceof VpnHeldError);
  setVpnNow({ state: 'starting', never: true });
  assert.ok(heldOr(JAVA) instanceof VpnHeldError);
  const said = (heldOr(JAVA) as Error).message;
  assert.ok(!/127\.0\.0\.1|java/i.test(said), said);
  assert.match(said, /Never without the VPN/);
});

test('with the VPN on, only a failure at its door on this device is said so', () => {
  setVpnNow({ state: 'up', never: true });
  assert.ok(heldOr(JAVA) instanceof VpnHeldError);
  const other = new Error('Unable to resolve host "de1.api.radio-browser.info"');
  assert.equal(heldOr(other), other);
  setVpnNow({ state: 'down', never: false });
  assert.equal(heldOr(other), other);
});

test('what was too large, or stopped, stays as it was', () => {
  setVpnNow({ state: 'down', never: true });
  const large = new HttpTooLargeError(1024);
  assert.equal(heldOr(large), large);
  const stopped = new Error('stopped');
  stopped.name = 'AbortError';
  assert.equal(heldOr(stopped), stopped);
});

test('a request that fails while the VPN holds throws VpnHeldError', async () => {
  setVpnNow({ state: 'down', never: true });
  await assert.rejects(netHttp('GET', 'http://127.0.0.1:1/json/stations/search?name=x', {}), (e: unknown) => e instanceof VpnHeldError);
});
