// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How the app's own VPN is right now (lib/vpn.ts keeps it up to date), in a file with nothing of
// its own to load, so that whatever must ask (calls, the lines under messages, the home screen)
// can, without loading the VPN itself.

/** off: no VPN. starting: turned on, its server not heard yet. up: traffic goes through it. down: it was asked for and is not there. */
export type VpnState = 'off' | 'starting' | 'up' | 'down';

export type VpnNow = {
  state: VpnState;
  /** "Never without the VPN": while it is not up, nothing goes. */
  never: boolean;
  /** What runs is the DNS road, opened by itself as nothing else got out (lib/road-auto.ts), not the person's own VPN. */
  road?: boolean;
};

let now: VpnNow = { state: 'off', never: false };
const listeners = new Set<() => void>();

export const vpnNow = (): VpnNow => now;

/** Whether the app's VPN is turned on, up or not. */
export const vpnOn = (): boolean => now.state !== 'off';

/** Whether what is sent now waits for the VPN: it is on, not up, and nothing may go without it. */
export const vpnHolds = (): boolean => now.never && (now.state === 'down' || now.state === 'starting');

// Whether this build can take a call through the VPN (lib/vpn.ts vpnForward): the Android app, with
// its core. Where it cannot, a call would go around the VPN, and there is none while the VPN is on.
let calls = false;

/** Whether a call can go through the app's VPN here. */
export const vpnCallsCan = (): boolean => calls;

export function setVpnCalls(can: boolean): void {
  calls = can;
}

// Each time the VPN is started or stopped every way lent to a call ends (lib/vpn.ts), and a call
// made before goes the wrong way: a call keeps the count it began at, and ends when it moved.
let run = 0;

export const vpnRun = (): number => run;

const ran = new Set<() => void>();

export function vpnRan(): void {
  run += 1;
  ran.forEach((listener) => listener());
}

/** Calls `listener` each time the VPN was started, stopped or set anew (lib/tor.ts starts Tor again then). */
export function onVpnRan(listener: () => void): () => void {
  ran.add(listener);
  return () => ran.delete(listener);
}

/** How a call server lent through the VPN is written for WebRTC (lib/vpn.ts vpnForward): over TCP, on this device. */
const LENT = /^turn:127\.0\.0\.1:\d{1,5}\?transport=tcp$/;

/** Whether every address of `urls` is a call server lent through the VPN, and there is one. */
export function lentOnly(urls: readonly string[]): boolean {
  return urls.length > 0 && urls.every((url) => LENT.test(url));
}

export function setVpnNow(next: VpnNow): void {
  if (next.state === now.state && next.never === now.never && !!next.road === !!now.road) return;
  now = next;
  listeners.forEach((listener) => listener());
}

// Nothing gets out, and the person has not yet said whether the DNS road may open by itself
// (lib/vpn.ts): home asks, for as long as that is so.
let asks = false;
const askListeners = new Set<() => void>();

export const roadAsks = (): boolean => asks;

export function setRoadAsks(next: boolean): void {
  if (next === asks) return;
  asks = next;
  askListeners.forEach((listener) => listener());
}

/** Calls `listener` each time the question about the DNS road shows or goes. */
export function onRoadAsks(listener: () => void): () => void {
  askListeners.add(listener);
  return () => askListeners.delete(listener);
}

// The VPN is up with WireGuard's own keys alone, none post-quantum, and the person was not told so
// for its server yet (lib/vpn.ts): home says it, until they say OK.
let plain = false;
const plainListeners = new Set<() => void>();

export const vpnPlain = (): boolean => plain;

export function setVpnPlain(next: boolean): void {
  if (next === plain) return;
  plain = next;
  plainListeners.forEach((listener) => listener());
}

/** Calls `listener` each time what vpnPlain says changes. */
export function onVpnPlain(listener: () => void): () => void {
  plainListeners.add(listener);
  return () => plainListeners.delete(listener);
}

/** Calls `listener` each time the VPN's state changes, until the function it gives is called. */
export function onVpnNow(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
