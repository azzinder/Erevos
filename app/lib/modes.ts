// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { directNow, directOf } from './direct';
import { t } from './i18n';
import { throughTor, type TorWay } from './relay';
import { vpnCallsCan, vpnNow, vpnOn } from './vpn-now';

// How much of this phone's internet address (its IP address) a space shows: one of three, chosen at
// the top of Settings (components/mode-picker.tsx), each space its own.
//
// SPEED: the servers and the contacts see it. Direct connections (lib/direct.ts) are on: Erevos asks
// nothing before what shows the address, and a call goes straight between the two phones, the
// fastest way, through the call relay only where it cannot.
// ANONYMOUS: only the servers see it, never the contacts. Direct connections are off: each warning is
// said once, before (lib/ip-warning.ts), and calls go through a call relay, or between two phones on
// the same network, as before Direct connections.
// INVISIBLE: no one sees it. Everything of the space goes through Tor, files too (the Tor way 'all'),
// and there are no calls, which never go through Tor: trying one says why, and one from a contact
// does not ring (lib/calls.ts, lib/group-calls.ts).
//
// The mode is not kept by itself. It is read from what the space keeps, its Direct connections, its
// Tor way and Nostr's own Tor switch (modeOf), so the Tor and Nostr screens, which change these too,
// always leave the space in one of the three; choosing one sets them (modeChange).

export type Mode = 'speed' | 'anonymous' | 'invisible';

/** The three, as Settings lists them. */
export const MODES: readonly Mode[] = ['speed', 'anonymous', 'invisible'];

/** Their names, the same in every language. */
export const MODE_NAMES: Record<Mode, string> = { speed: 'SPEED', anonymous: 'ANONYMOUS', invisible: 'INVISIBLE' };

type Kept = { direct: boolean; tor: string; nostr: { tor?: boolean } };

/** The mode a space's data says: INVISIBLE with everything through Tor, SPEED with Direct connections on (which count only with nothing through Tor), else ANONYMOUS. */
export function modeOf(data: Kept): Mode {
  if (data.tor === 'all') return 'invisible';
  return directOf(data) ? 'speed' : 'anonymous';
}

/** The open space's mode now; ANONYMOUS while no space is open. */
export function modeNow(): Mode {
  if (throughTor()) return 'invisible';
  return directNow() ? 'speed' : 'anonymous';
}

/**
 * Whether calls that cannot go through the app's own VPN are off now: INVISIBLE, as a call never
 * goes through Tor; or the app's VPN is on (lib/vpn.ts), which such a call would go around. What
 * a call that knows the way through the VPN asks is callsOffHere.
 */
export function callsOff(): boolean {
  return throughTor() || vpnOn();
}

/**
 * Whether a call that cannot go through the app's VPN (Element Call's, the other networks') may be
 * made around it now, once asked each time (askAroundVpn, lib/call-around-vpn.ts; his 12-14): the
 * VPN is on, without «Never without the VPN», and the space is not INVISIBLE. Else there is no such
 * call at all (callsNone).
 */
export function callsAroundVpn(): boolean {
  return vpnOn() && !vpnNow().never && !throughTor();
}

/** Whether the app's VPN is on with «Never without the VPN»: nothing goes around it, not even a call asked for (his 12-14). */
function vpnNever(): boolean {
  return vpnOn() && vpnNow().never;
}

/**
 * Whether there is no call around the VPN at all now, not even asked: INVISIBLE (everything through
 * Tor), or the app's VPN on with «Never without the VPN». Calls that go through the VPN ask callsOffHere.
 */
export function callsNone(): boolean {
  return throughTor() || vpnNever();
}

/**
 * Whether calls are off now for a call that, with `throughVpn`, goes through the app's VPN while
 * it is on: Erevos's own calls do, through the call server alone, reached through the VPN
 * (lib/vpn.ts callRelayThroughVpn, lib/call.ts connectionConfig). Off in INVISIBLE all the same;
 * and with the VPN on where the build cannot take a call through it, as in the desktop app.
 */
export function callsOffHere(throughVpn: boolean): boolean {
  return throughTor() || (vpnOn() && !(throughVpn && vpnCallsCan()));
}

/** What a call that could not be made says, when the VPN is on and no call server can be reached through it. */
export function callsVpnNote(): string {
  return t('No call now: while the VPN of the app is on a call goes only through a call server, reached through the VPN, and there is none it can reach that way.');
}

/** What a call tried while calls are off says: why there is none, and how to have them again. */
export function callsOffNote(): string {
  if (vpnNever() && !throughTor()) {
    return t('No call around the VPN while «Never without the VPN» is on: it would show your internet address. To make one, turn that off in Settings, Server and networks, VPN.');
  }
  if (vpnOn() && !throughTor()) {
    return t('No calls while the VPN of the app is on: a call does not go through it yet, and would show your internet address. To call, turn the VPN off in Settings, Server and networks.');
  }
  return t('No calls in INVISIBLE: a call would show your internet address. To call, choose ANONYMOUS or SPEED at the top of Settings.');
}

/** Whether, with the app's VPN on, `relay` is not a call server reached through it: no call can be made with it, or with none. */
export function callsVpnShut(relay: { vpn?: true } | null): boolean {
  return vpnOn() && !relay?.vpn;
}

/** What is said when a contact tried to call and it could not ring for that. */
export function callsVpnMissed(name: string): string {
  return t('{name} tried to call. While the VPN of the app is on a call goes only through a call server, reached through the VPN, and there is none it can reach that way.', { name });
}

/** What is said when a contact tried to call while calls are off: it did not ring, and why. */
export function callsOffMissed(name: string): string {
  if (vpnNever() && !throughTor()) {
    return t('{name} tried to call. A call around the VPN does not ring while «Never without the VPN» is on, as it would show your internet address. To take one, turn that off in Settings, Server and networks, VPN.', { name });
  }
  if (vpnOn() && !throughTor()) {
    return t('{name} tried to call. While the VPN of the app is on no call rings, as a call does not go through it yet. To take calls, turn the VPN off in Settings, Server and networks.', { name });
  }
  return t('{name} tried to call. In INVISIBLE no call rings, as a call would show your internet address. To take calls, choose ANONYMOUS or SPEED at the top of Settings.', { name });
}

/** How the line of a call that did not ring here, as calls were off, ends (lib/call-lines.ts). */
export const CALLS_OFF_LINE = ', in INVISIBLE';
/** The same, when it was the app's VPN that had them off. */
export const CALLS_VPN_LINE = ', with the VPN on';
/** The one that is true now. */
export function callsOffLine(): string {
  return vpnOn() && !throughTor() ? CALLS_VPN_LINE : CALLS_OFF_LINE;
}

/** What a screen that changed the mode by the way says, as the Tor and Nostr screens do: the mode now, and what it means. */
export function modeSaid(mode: Mode): string {
  if (mode === 'invisible') return t('This space is now INVISIBLE: everything goes through Tor, and there are no calls.');
  if (mode === 'anonymous') return t('This space is now ANONYMOUS: only the server sees your address. SPEED comes back only when you choose it at the top of Settings.');
  return t('This space is now SPEED: the servers and your contacts see your address.');
}

/**
 * What the space keeps once `mode` is chosen. SPEED: Direct connections on, Tor off, Nostr's own Tor
 * switch off. ANONYMOUS: Direct connections off; Tor off when everything went through it, while a
 * way of messages only stays. INVISIBLE: everything through Tor, Direct connections off.
 */
export function modeChange<N extends { tor?: boolean }>(data: { direct: boolean; tor: TorWay; nostr: N }, mode: Mode): { direct: boolean; tor: TorWay; nostr: N } {
  if (mode === 'speed') return { direct: true, tor: 'off', nostr: data.nostr.tor === true ? { ...data.nostr, tor: false } : data.nostr };
  if (mode === 'anonymous') return { direct: false, tor: data.tor === 'all' ? 'off' : data.tor, nostr: data.nostr };
  return { direct: false, tor: 'all', nostr: data.nostr };
}
