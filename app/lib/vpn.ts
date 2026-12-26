// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The VPN for the app alone (#218): what Erevos sends goes out through the person's own VPN
// provider, and the rest of the phone goes on as it was. On Android the core runs it (WireGuard
// inside the app, or a SOCKS5 or HTTPS proxy: crates/erevos-vpn, modules/erevos-core ErevosVpn.kt);
// on a computer the desktop app sends its traffic through a proxy (desktop/main.js /__vpn); the
// web app, in a browser, has none.
//
// The setting is the app's, not a space's: every space, the hidden ones too, goes the same way,
// and it starts with the app, before any space opens. It is kept in the system's keystore
// (lib/secure.ts), encrypted, on this device only: no backup carries it.
//
// "Never without the VPN" (on unless turned off): while the VPN is not up nothing goes out the
// direct way; what is sent waits (lib/vpn-now.ts vpnHolds). A call goes through the VPN by a port
// lent to its call server (vpnForward, callRelayThroughVpn) and by no other way; where none can be
// lent, as in the desktop app, there are no calls while the VPN is on (lib/modes.ts callsOffHere).

import { vpnCore } from './core';
import { networkChanged, onNetworkChange } from './network-change';
import { OUR_ROAD, ROAD_LOOK_MS, ROAD_REST_MS, roadStep } from './road-auto';
import { reachAnew, reachNow } from './road-reach';
import { spaceOpenNow } from '../lock/keys';
import { onTorStarting, torRunning } from './tor';
import { onTorWay, torOff, wayOutChanged, type CallRelay } from './relay';
import { secureDelete, secureGet, secureSet } from './secure';
import { SHELL, shellFetch } from './shell';
import { ssKeyFine } from './proxy-link';
import { confServer, isIp, readConf } from './vpn-conf';
import { lentOnly, setRoadAsks, setVpnCalls, setVpnNow, setVpnPlain, vpnNow, vpnOn, vpnRan, type VpnState } from './vpn-now';

/**
 * soar: the DNS road (transports/inproc/soar.go), only in the Android app: a Soar server's zone and key.
 * ss: a Shadowsocks 2022 server (#247, crates/erevos-vpn/src/shadow.rs), only in the Android app:
 * its method in `user`, its key (base64) in `pass`.
 */
export type VpnKind = 'wire' | 'socks5' | 'https' | 'soar' | 'ss';

/** The kinds that are a proxy. */
export type VpnProxyKind = 'socks5' | 'https' | 'ss';

/** What the person keeps: one of each. */
export type VpnPart = 'wire' | 'proxy' | 'road';

/** A proxy kept for while WireGuard does not answer; a Shadowsocks server with its method in `user` and its key in `pass`, as in VpnKind. */
export type VpnSpare = { kind: 'socks5' | 'https' | 'ss'; host: string; port: number; user: string; pass: string };

/**
 * One of each is kept side by side (#272): a WireGuard file, a proxy and a DNS road. `kind` says
 * which one runs; the others stay as they are, and are not used until the person chooses them.
 */
export type VpnSetting = {
  on: boolean;
  kind: VpnKind;
  /** The WireGuard file's name, as the person sees it. A proxy goes by its address, a DNS road by its zone (vpnName). */
  name: string;
  /** WireGuard: the provider's file, whole. */
  conf: string;
  /** A proxy: which kind it is ('' for none kept), where it is, and the name and password it asks for, if any. */
  proxy: VpnProxyKind | '';
  host: string;
  port: number;
  user: string;
  pass: string;
  /** Beside a WireGuard file: the proxy to go through while its server does not answer, if one is set. */
  spare: VpnSpare | null;
  /** The DNS road: the zone its server answers for, and that server's public key (base64 or hex, 32 bytes). */
  zone: string;
  key: string;
  /** Never without the VPN. */
  never: boolean;
  /** Devices of the home network are reached straight. */
  home: boolean;
  /** The address a server saw without the VPN, asked once as the VPN was first turned on. */
  own: string;
  /** The address a server saw through the VPN, and when it was asked. */
  seen: string;
  seenAt: number;
  /** The public key of the server whose tunnel the person was told is not post-quantum: said once for a file. */
  plainTold: string;
};

export const NO_VPN: VpnSetting = { on: false, kind: 'wire', name: '', conf: '', proxy: '', host: '', port: 0, user: '', pass: '', spare: null, zone: '', key: '', never: true, home: false, own: '', seen: '', seenAt: 0, plainTold: '' };

const KEY = 'erevos.vpn';

/** How long a VPN just turned on may take to hear its server before it counts as down. */
export const STARTING_MS = 12_000;
const LOOK_MS = 2000;
const LOOK_UP_MS = 5000;

/** What this build can do: WireGuard and a proxy (Android), a proxy only (the computer), or nothing (a browser, Sailfish OS). */
export function vpnCan(): 'full' | 'proxy' | 'none' {
  if (vpnCore()) return 'full';
  return SHELL === 'electron' ? 'proxy' : 'none';
}

const text = (v: unknown, most: number): string => (typeof v === 'string' ? v.slice(0, most) : '');

/** A spare proxy as kept, or null when there is none or it could not be reached as written. */
export function checkedSpare(value: unknown): VpnSpare | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const host = text(v.host, 253).trim();
  const port = typeof v.port === 'number' && Number.isInteger(v.port) && v.port > 0 && v.port < 65536 ? v.port : 0;
  if (!hostFine(host) || !port) return null;
  const user = text(v.user, 255);
  const pass = text(v.pass, 255);
  // A key the core would refuse would keep WireGuard itself from starting.
  if (v.kind === 'ss') return ssKeyFine(user, pass) ? { kind: 'ss', host, port, user, pass } : null;
  return { kind: v.kind === 'https' ? 'https' : 'socks5', host, port, user, pass };
}

/** A kept setting made whole: anything not as it should be is as in NO_VPN, and one that cannot run is off. */
export function checkedVpn(value: unknown): VpnSetting {
  if (!value || typeof value !== 'object') return NO_VPN;
  const v = value as Record<string, unknown>;
  const kind: VpnKind = v.kind === 'socks5' || v.kind === 'https' || v.kind === 'soar' || v.kind === 'ss' ? v.kind : 'wire';
  const port = typeof v.port === 'number' && Number.isInteger(v.port) && v.port > 0 && v.port < 65536 ? v.port : 0;
  // The proxy kept says its own kind; one kept before #272 was the one in use, and says it in `kind`.
  const proxy: VpnSetting['proxy'] = kind === 'socks5' || kind === 'https' || kind === 'ss' ? kind : v.proxy === 'socks5' || v.proxy === 'https' || v.proxy === 'ss' ? v.proxy : '';
  const next: VpnSetting = {
    on: v.on === true,
    kind,
    name: text(v.name, 60),
    conf: text(v.conf, 8192),
    proxy,
    host: text(v.host, 253).trim(),
    port,
    user: text(v.user, 255),
    pass: text(v.pass, 255),
    spare: checkedSpare(v.spare),
    zone: text(v.zone, 253).trim().toLowerCase().replace(/\.$/, ''),
    key: text(v.key, 100).trim(),
    never: v.never !== false,
    home: v.home === true,
    own: isIp(text(v.own, 45)) ? text(v.own, 45) : '',
    seen: isIp(text(v.seen, 45)) ? text(v.seen, 45) : '',
    seenAt: typeof v.seenAt === 'number' && v.seenAt > 0 ? v.seenAt : 0,
    plainTold: text(v.plainTold, 44),
  };
  return usable(next) ? next : { ...next, on: false };
}

/** Whether there is something to turn on: a file that reads, or a proxy's address and port. */
export function usable(setting: VpnSetting): boolean {
  if (setting.kind === 'wire') return typeof readConf(setting.conf) === 'object';
  if (setting.kind === 'soar') return zoneFine(setting.zone) && roadKeyFine(setting.key);
  if (setting.kind === 'ss') return hostFine(setting.host) && setting.port > 0 && ssKeyFine(setting.user, setting.pass);
  return hostFine(setting.host) && setting.port > 0;
}

export const partOf = (kind: VpnKind): VpnPart => (kind === 'wire' ? 'wire' : kind === 'soar' ? 'road' : 'proxy');

/** `setting` with `part` as the one that runs, or null when none of it is kept that could. What was seen through the other is not said of this one. */
export function choosePart(setting: VpnSetting, part: VpnPart): VpnSetting | null {
  const kind: VpnKind | '' = part === 'wire' ? 'wire' : part === 'road' ? 'soar' : setting.proxy;
  if (!kind) return null;
  const next: VpnSetting = { ...setting, kind, seen: '', seenAt: 0 };
  return usable(next) ? next : null;
}

/** What is kept and could run, whichever of it does. */
export function keptParts(setting: VpnSetting): VpnPart[] {
  return (['wire', 'proxy', 'road'] as const).filter((part) => choosePart(setting, part) !== null);
}

/** What the person sees `part` called: the file's name, the proxy's address, the DNS road's zone. */
export function vpnName(setting: VpnSetting, part: VpnPart = partOf(setting.kind)): string {
  if (part === 'wire') return setting.name;
  return part === 'road' ? setting.zone : `${setting.host}:${setting.port}`;
}

/**
 * `setting` with `part` deleted, the backup proxy with the file it stands beside. When it was the
 * one in use, the VPN is off and another that is kept, if any, is the next to turn on: it never
 * takes over by itself. With nothing left, as before any was added.
 */
export function withoutPart(setting: VpnSetting, part: VpnPart): VpnSetting {
  const left: VpnSetting = {
    ...setting,
    ...(part === 'wire' ? { name: '', conf: '', spare: null, plainTold: '' } : part === 'road' ? { zone: '', key: '' } : { proxy: '' as const, host: '', port: 0, user: '', pass: '' }),
  };
  const others = keptParts(left);
  if (others.length === 0) return NO_VPN;
  if (part !== partOf(setting.kind)) return left;
  return { ...choosePart(left, others[0]!)!, on: false };
}

/**
 * What a switch of the VPN shows (app/vpn.tsx, "Never without the VPN" and "Home devices outside
 * the VPN"): its choice once there is a VPN for it to act on (`has`, usable), and off before one is
 * added, when it cannot be changed either (#226). "Never without the VPN" is on from the moment a
 * VPN is added, unless turned off after; shown on with no VPN, it read as if nothing could go out.
 * And nothing is kept while there is no VPN (keep), so a choice made then was lost on the way back.
 */
export function vpnChoice(has: boolean, chosen: boolean): boolean {
  return has && chosen;
}

/** Whether `host` is a name or an address a proxy can be at. */
export function hostFine(host: string): boolean {
  return host.length > 0 && host.length <= 253 && (isIp(host) || /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/.test(host));
}

/** A Soar server's zone: a name of two labels or more (t.example.org), as soar.go takes it. */
export function zoneFine(zone: string): boolean {
  const name = zone.trim().toLowerCase().replace(/\.$/, '');
  return name.length <= 253 && /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(name);
}

/** A Soar server's public key as soar-server pubkey prints it (base64), or hex: 32 bytes. */
export function roadKeyFine(key: string): boolean {
  const k = key.trim();
  if (/^[0-9a-fA-F]{64}$/.test(k)) return true;
  const body = k.replace(/=+$/, '');
  return body.length === 43 && /^[A-Za-z0-9+/_-]+$/.test(body) && 'AEIMQUYcgkosw048'.includes(body[42]!);
}

export async function loadVpn(): Promise<VpnSetting> {
  try {
    return checkedVpn(JSON.parse((await secureGet(KEY)) ?? 'null'));
  } catch {
    return NO_VPN;
  }
}

async function keep(setting: VpnSetting): Promise<void> {
  if (!setting.conf && !setting.host && !setting.zone && !setting.on) await secureDelete(KEY);
  else await secureSet(KEY, JSON.stringify(setting));
}

// A backup proxy as the core takes it: a Shadowsocks server's method and key by their own names.
function spareWire(spare: VpnSpare): Record<string, unknown> {
  return spare.kind === 'ss' ? { kind: 'ss', host: spare.host, port: spare.port, method: spare.user, key: spare.pass } : spare;
}

/** What the core and the desktop app are told to run. */
export function wireOf(setting: VpnSetting): Record<string, unknown> {
  if (setting.kind === 'soar') return { kind: 'soar', zone: setting.zone, key: setting.key, never: setting.never, home: setting.home };
  if (setting.kind === 'ss') return { kind: 'ss', host: setting.host, port: setting.port, method: setting.user, key: setting.pass, never: setting.never, home: setting.home };
  return setting.kind === 'wire'
    ? { kind: 'wire', conf: setting.conf, never: setting.never, home: setting.home, ...(setting.spare ? { spare: spareWire(setting.spare) } : {}) }
    : { kind: setting.kind, host: setting.host, port: setting.port, user: setting.user, pass: setting.pass, never: setting.never, home: setting.home };
}

export type VpnLive = {
  /** Running in the core, or applied in the desktop app. */
  on: boolean;
  up: boolean;
  /** Everything is held back at the door, as the VPN has not started yet. */
  held: boolean;
  /** WireGuard does not answer, and the spare proxy carries what is sent (then `up` says whether the proxy answers). */
  spare: boolean;
  /** The tunnel has a key agreed post-quantum with the provider, inside the file's own tunnel. */
  quantum: boolean;
  /** Seconds since WireGuard's last handshake. */
  handshake: number | null;
  /** WireGuard's round trip to the server, in milliseconds. */
  rtt: number | null;
  sent: number;
  received: number;
  /** Where the server's name led. */
  endpoint: string;
  /** The name server in use inside the tunnel. */
  names: string;
};

const NOT_LIVE: VpnLive = { on: false, up: false, held: false, spare: false, quantum: false, handshake: null, rtt: null, sent: 0, received: 0, endpoint: '', names: '' };

/** How the VPN is now, asked of whoever runs it. */
export async function vpnLive(): Promise<VpnLive> {
  const core = vpnCore();
  if (core) {
    const v = JSON.parse(await core.vpnStatus()) as Record<string, unknown>;
    const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
    return {
      on: v.on === true,
      up: v.up === true,
      held: v.held === true,
      spare: v.spare === true,
      quantum: v.quantum === true,
      handshake: num(v.handshake),
      rtt: num(v.rtt),
      sent: num(v.sent) ?? 0,
      received: num(v.received) ?? 0,
      endpoint: typeof v.endpoint === 'string' ? v.endpoint : '',
      names: typeof v.names === 'string' ? v.names : '',
    };
  }
  if (SHELL === 'electron') {
    const v = (await (await shellFetch('/__vpn')).json()) as { on?: boolean };
    // A proxy has no handshake to ask about: it counts as up while it is set, and what fails says so itself.
    return { ...NOT_LIVE, on: v.on === true, up: v.on === true };
  }
  return NOT_LIVE;
}

// The setting running now, and since when; whether its server was ever heard.
let running: VpnSetting = NO_VPN;
// What the person set (NO_VPN for none), which runs again once the road that opened by itself closes.
let chosen: VpnSetting = NO_VPN;
// The DNS road opened by itself (lib/road-auto.ts), and since when; null while it is not open.
let road: { since: number } | null = null;
// Until when it stays closed, after it was no help.
let restUntil = 0;
let since = 0;
let heard = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let watch = 0;

/** The setting running now (NO_VPN while none). */
export const vpnRunning = (): VpnSetting => running;

function stateOf(live: VpnLive): VpnState {
  if (!running.on) return 'off';
  if (live.up) return 'up';
  return !heard && Date.now() - since < STARTING_MS ? 'starting' : 'down';
}

// Whether the backup proxy carried things when last looked.
let onSpare = false;

/**
 * Whether what runs is a WireGuard tunnel with no post-quantum key: the file gives no PresharedKey and
 * the provider agreed none. Every provider's file is asked of the same way; the tunnel works all the same.
 */
export function plainTunnel(setting: VpnSetting, live: Pick<VpnLive, 'up' | 'spare' | 'quantum'>): boolean {
  if (!setting.on || setting.kind !== 'wire' || !live.up || live.spare || live.quantum) return false;
  const read = readConf(setting.conf);
  return typeof read === 'object' && !read.preshared;
}

// Keeps whether the person was told of the tunnel running; known here at once, before the keystore has it.
async function keepTold(plainTold: string): Promise<void> {
  running = { ...running, plainTold };
  if (chosen.on) chosen = { ...chosen, plainTold };
  await keep(running);
}

/** Whether the person said OK to this file's tunnel being without a post-quantum key. */
const toldOf = (setting: VpnSetting): boolean => setting.plainTold !== '' && setting.plainTold === confServer(setting.conf);

/** The person read that the VPN running is not post-quantum: not said again for this file, unless its provider agrees a key and then does not. */
export async function vpnPlainSeen(): Promise<void> {
  setVpnPlain(false);
  if (!running.on || road !== null) return;
  await keepTold(confServer(running.conf)).catch(() => undefined);
}

function weighPlain(run: number, live: VpnLive): void {
  setVpnPlain(plainTunnel(running, live) && !toldOf(running));
  if (!live.up || !live.quantum || live.spare || running.plainTold === '') return;
  // A key was agreed: the OK was for a tunnel that had none, and one that loses it is said again.
  const told = running.plainTold;
  void keepTold('').catch(() => {
    // Not kept: tried again at the next look.
    if (run === watch && running.on) running = { ...running, plainTold: told };
  });
}

// `setting` with what the person was told of its file as it is now: a screen's own copy may be older.
async function withTold(setting: VpnSetting): Promise<VpnSetting> {
  const last = running.on && road === null ? running : await loadVpn();
  return { ...setting, plainTold: last.conf === setting.conf ? last.plainTold : '' };
}

function look(run: number): void {
  if (timer) clearTimeout(timer);
  timer = null;
  if (run !== watch || !running.on) return;
  void vpnLive()
    .catch(() => NOT_LIVE)
    .then((live) => {
      if (run !== watch || !running.on) return;
      const was = vpnNow().state;
      if (live.up) heard = true;
      const state = stateOf(live);
      setVpnNow({ state, never: running.never, road: road !== null });
      // WireGuard answers again after the backup proxy carried things: what was opened meanwhile
      // still goes through the proxy, so those who hold a connection are told, and open it anew.
      if (onSpare && !live.spare && live.up) wayOutChanged();
      onSpare = live.spare;
      weighPlain(run, live);
      // Back up: what waited goes now, and whoever waits at a server asks again.
      if (state === 'up' && was !== 'up') networkChanged(true);
      timer = setTimeout(() => look(run), state === 'up' ? LOOK_UP_MS : LOOK_MS);
    });
}

/**
 * Runs `setting`, in place of what ran: starts the VPN, or stops it. Every connection open now
 * goes the wrong way, so those who hold one are told (lib/relay.ts wayOutChanged) and those who
 * wait at a server ask again. Throws what the core says when it cannot start (a file's word, as
 * lib/vpn-conf.ts CONF_ERRORS names them); with "Never without the VPN" everything stays held then.
 */
export async function applyVpn(setting: VpnSetting, byRoad = false): Promise<void> {
  // What the person runs, or turns off: the road that opened by itself is closed by it.
  if (!byRoad) {
    chosen = setting.on ? setting : NO_VPN;
    road = null;
    // A way the person set: what failed before was of another way, counted anew.
    reachAnew();
  }
  const run = ++watch;
  setVpnPlain(false);
  const core = vpnCore();
  const was = running.on;
  running = setting.on ? setting : NO_VPN;
  since = Date.now();
  heard = false;
  onSpare = false;
  try {
    if (core) {
      if (setting.on) await core.vpnStart(JSON.stringify(wireOf(setting)));
      else await core.vpnStop(true);
    } else if (SHELL === 'electron') {
      await shellFetch('/__vpn', { method: 'PUT', body: JSON.stringify(setting.on ? wireOf(setting) : { kind: 'off' }) });
    } else if (setting.on) {
      throw new Error('no-vpn');
    }
  } catch (e) {
    if (run === watch) setVpnNow(setting.on ? { state: 'down', never: setting.never, road: road !== null } : { state: 'off', never: false });
    throw e;
  } finally {
    if (run === watch && (was || setting.on)) {
      vpnRan();
      wayOutChanged();
      networkChanged(true);
    }
  }
  if (run !== watch) return;
  setVpnNow(setting.on ? { state: 'starting', never: setting.never, road: road !== null } : { state: 'off', never: false });
  look(run);
}

/** Keeps what was learned of the VPN running (the address a server saw), without starting it again. */
export async function keepVpn(setting: VpnSetting): Promise<void> {
  const next = await withTold(checkedVpn(setting));
  await keep(next);
  if (chosen.on && next.on) chosen = next;
  if (running.on && next.on && road === null) running = next;
}

/** Keeps `setting` and runs it. */
export async function setVpn(setting: VpnSetting): Promise<void> {
  const next = await withTold(checkedVpn(setting));
  if (!next.on) {
    // Off first, kept after: a keystore that fails must not leave everything held back.
    await applyVpn(next);
    await keep(next);
    return;
  }
  // Kept first, so that what holds everything back at the next start has a setting to start.
  await keep(next);
  await applyVpn(next);
}

let started: Promise<void> | null = null;

/**
 * As the app starts, before any space opens, and before it listens with no screen as the phone
 * turns on: the kept VPN runs again. Once for each start; until it has, Android holds everything
 * back at the door (ErevosVpn.kt, armed), and so does the desktop app.
 */
export function startVpn(): Promise<void> {
  return (started ??= (async () => {
    // Whether a call can go through the VPN here, said before anything asks whether calls are off.
    setVpnCalls(!!vpnCore()?.vpnForward);
    if (vpnCan() === 'none') return;
    let kept: VpnSetting;
    try {
      kept = checkedVpn(JSON.parse((await secureGet(KEY)) ?? 'null'));
    } catch {
      // The keystore did not answer: whatever is held back stays held, and the banner says the VPN
      // is down, with the way to its settings, where turning it off lets everything go again.
      const live = await vpnLive().catch(() => NOT_LIVE);
      if (live.held || live.on) setVpnNow({ state: 'down', never: true });
      return;
    }
    roadWatch();
    if (kept.on) {
      await applyVpn(kept).catch(() => undefined);
      return;
    }
    // Off, by the setting: nothing may stay held from a start that thought otherwise.
    const live = await vpnLive().catch(() => NOT_LIVE);
    if (live.held || live.on) await applyVpn(NO_VPN).catch(() => undefined);
  })());
}

const ROAD_KEY = 'erevos.road-auto';
// What the person answered: 'on', 'off', or nothing yet ('ask'): then the road never opens by
// itself, and the first time it would, the person is asked (null until read).
let roadSet: 'on' | 'off' | 'ask' | null = null;
let roadTimer: ReturnType<typeof setInterval> | null = null;
let roadBusy = false;

/** What the person answered about the DNS road that opens by itself: 'ask' until they did. */
export async function roadAutoSet(): Promise<'on' | 'off' | 'ask'> {
  if (roadSet === null) {
    const kept = await secureGet(ROAD_KEY).catch(() => null);
    roadSet = kept === 'on' ? 'on' : kept === 'off' ? 'off' : 'ask';
  }
  return roadSet;
}

/** Whether the DNS road may open by itself when nothing else gets out: only once the person said so. */
export async function roadAutoOn(): Promise<boolean> {
  return (await roadAutoSet()) === 'on';
}

/** Turns the DNS road that opens by itself on or off, as the person's answer; off closes it at once, if open. */
export async function setRoadAuto(on: boolean): Promise<void> {
  roadSet = on ? 'on' : 'off';
  setRoadAsks(false);
  await secureSet(ROAD_KEY, on ? 'on' : 'off');
  if (!on && road !== null) await roadClose(0);
}

/** Whether the road that opens by itself is open now. */
export const roadOpen = (): boolean => road !== null;

/** Why the road would not open by itself here, if anything stops it: the switch, Tor, Never without the VPN, a road of the person's own, or a build without it. */
export function roadHeldBy(): 'switch' | 'tor' | 'tor-runs' | 'never' | 'own' | 'build' | 'closed' | null {
  if (!vpnCore()) return 'build';
  if (roadSet === 'off') return 'switch';
  // No space open: its Tor way is not known then (closed, it reads as off), and nothing of it is to reach.
  if (!spaceOpenNow()) return 'closed';
  // Tor for anything (the space's way, a chat through Tor, an account of another network): it would
  // start again through the road, and the road's DNS questions would go outside it.
  if (!torOff()) return 'tor';
  // Tor running for anything else is not said as this space's (it may be another space's, or hidden chats').
  if (torRunning()) return 'tor-runs';
  if (chosen.on && chosen.never) return 'never';
  if (chosen.on && chosen.kind === 'soar') return 'own';
  return null;
}

const ourRoad = (): VpnSetting => ({ ...NO_VPN, on: true, kind: 'soar', name: OUR_ROAD.zone, zone: OUR_ROAD.zone, key: OUR_ROAD.key, never: false, home: chosen.home });

// Closes the road that opened by itself, and runs again what the person set; `rest` ms before it may open again.
async function roadClose(rest: number): Promise<void> {
  road = null;
  restUntil = rest > 0 ? Date.now() + rest : 0;
  reachAnew();
  await applyVpn(chosen, true).catch(() => undefined);
}

/** Weighs once whether the road opens or closes by itself (every ROAD_LOOK_MS once the app started; checks call it). */
export async function roadWeigh(): Promise<void> {
  if (roadBusy) return;
  roadBusy = true;
  try {
    await roadAutoOn();
    const now = Date.now();
    // The person's own VPN up, or starting: it is given its time first.
    const vpnUp = road === null && chosen.on && (vpnNow().state === 'up' || vpnNow().state === 'starting');
    const step = roadStep({ allowed: roadHeldBy() === null, vpnUp, since: road?.since ?? null, reach: reachNow(), restUntil, now });
    // Not answered yet: nothing opens; the person is asked for as long as it would have.
    if (roadSet === 'ask') {
      setRoadAsks(step === 'start');
      return;
    }
    if (step === 'start') {
      road = { since: now };
      try {
        await applyVpn(ourRoad(), true);
      } catch {
        // This build or this network cannot run it: what the person set runs again, and it rests.
        await roadClose(ROAD_REST_MS);
      }
    } else if (step === 'close' || step === 'aside') {
      await roadClose(0);
    } else if (step === 'rest') {
      await roadClose(ROAD_REST_MS);
    }
  } finally {
    roadBusy = false;
  }
}

// A space that sends anything through Tor closes the road at once, not at the next weighing; what
// failed before was of the way before.
onTorWay(() => {
  // What failed went another way (through Tor, or not): counted anew.
  reachAnew();
  if (road !== null && !torOff()) void roadClose(0);
});
// Tor asked to start for anything while the road is open: closed at once.
onTorStarting(() => (road !== null ? roadClose(0) : undefined));

// Weighs now and then whether the road opens or closes by itself: only where this build has it.
function roadWatch(): void {
  if (roadTimer || !vpnCore()) return;
  roadTimer = setInterval(() => void roadWeigh().catch(() => undefined), ROAD_LOOK_MS);
}

/** Where what cannot use the app's own connections (an engine with its own sockets) is to connect while the VPN is on. */
export type VpnDoor = {
  /** socks5: SOCKS5 with a name and password, names sent as names. https: an HTTPS proxy (the desktop app, when that is the proxy set). */
  kind: 'socks5' | 'https';
  host: string;
  port: number;
  user: string;
  password: string;
  /** The same as one address: socks5h://user:password@host:port, or https://… */
  url: string;
  /** Nothing listens there: the VPN is wanted and has not started, so what connects fails and does not go around. */
  shut: boolean;
};

const SHUT_PORT = 1;

function doorOf(kind: VpnDoor['kind'], host: string, port: number, user: string, password: string, shut: boolean): VpnDoor {
  const at = host.includes(':') ? `[${host}]` : host;
  const who = user || password ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}@` : '';
  return { kind, host, port, user, password, url: `${kind === 'socks5' ? 'socks5h' : 'https'}://${who}${at}:${port}`, shut };
}

/**
 * The way out for what opens its own sockets, as Erevos+'s other networks do: null while the app
 * has no VPN on, and then such an engine connects as it always did. With the VPN on, on Android,
 * the VPN's own door on 127.0.0.1, which speaks SOCKS5 on the port it speaks HTTP: `name` is the
 * caller's label (any), the password opens it. The door keeps "Never without the VPN" itself: with
 * the VPN down it refuses, and opens nothing straight. In the desktop app, the proxy the person set.
 * The port and password change each time the VPN starts: ask again after lib/relay.ts onTorWay
 * says the way out changed. Names must be sent as names (socks5h), or they are looked up outside.
 */
export async function vpnSocks(name: string): Promise<VpnDoor | null> {
  // Not before the kept VPN has run again: until then nobody knows whether one is wanted.
  await startVpn();
  const core = vpnCore();
  if (core) {
    const held = async () => (await vpnLive().catch(() => NOT_LIVE)).held;
    if (!core.vpnSocks) return running.on || (await held()) ? doorOf('socks5', '127.0.0.1', SHUT_PORT, name, '', true) : null;
    const said = await core.vpnSocks();
    if (!said) return null;
    const door = JSON.parse(said) as { port?: unknown; password?: unknown };
    const port = typeof door.port === 'number' && Number.isInteger(door.port) && door.port > 0 && door.port < 65536 ? door.port : SHUT_PORT;
    const password = typeof door.password === 'string' ? door.password : '';
    return doorOf('socks5', '127.0.0.1', port, name, password, port === SHUT_PORT || !password);
  }
  if (SHELL === 'electron') {
    if (!running.on) return (await vpnLive().catch(() => NOT_LIVE)).on ? doorOf('socks5', '127.0.0.1', SHUT_PORT, '', '', true) : null;
    if (running.kind === 'wire' || running.kind === 'ss') return doorOf('socks5', '127.0.0.1', SHUT_PORT, '', '', true);
    return doorOf(running.kind === 'socks5' ? 'socks5' : 'https', running.host, running.port, running.user, running.pass, false);
  }
  return null;
}

/**
 * A way through the VPN for a call, which can use no door: a port on this device that leads to the
 * call server at `host:port` alone, by the door's own rules ("Never without the VPN", the backup
 * proxy). With `tls` the VPN speaks TLS to the server itself, checking its certificate for `host`,
 * and the caller speaks to the port in the clear: for `turns:host:port`, WebRTC is given
 * `turn:127.0.0.1:<port>?transport=tcp`. TCP only. null while the app has no VPN on: the server
 * is then reached as it always was. With the VPN on and no way to lend one (the desktop app, a
 * build before it, the VPN not started) it throws, and the call is not made: never straight.
 * The port changes each time the VPN starts: asked at the start of each call.
 */
export async function vpnForward(host: string, port: number, tls: boolean): Promise<{ host: '127.0.0.1'; port: number } | null> {
  // Not before the kept VPN has run again: until then nobody knows whether one is wanted.
  await startVpn();
  const core = vpnCore();
  const wanted = running.on || vpnOn() || (core ? (await vpnLive().catch(() => NOT_LIVE)).held : SHELL === 'electron' && (await vpnLive().catch(() => NOT_LIVE)).on);
  if (!wanted) return null;
  if (!core?.vpnForward) throw new Error('no-forward');
  if (!(isIp(host) || hostFine(host)) || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error('bad-host');
  const said = JSON.parse(await core.vpnForward(JSON.stringify({ host, port, tls }))) as { port?: unknown };
  if (typeof said.port !== 'number' || !Number.isInteger(said.port) || said.port < 1 || said.port > 65535) throw new Error('no-forward');
  return { host: '127.0.0.1', port: said.port };
}

/** One address of a call server, read: `turn:` or `turns:`, the place, and how it is reached. */
export function turnPlace(url: string): { secure: boolean; host: string; port: number; udp: boolean } | null {
  const m = /^(turns?):(\[[0-9a-fA-F:]+\]|[^:?\[\]\s]+)(?::(\d{1,5}))?(?:\?transport=(udp|tcp))?$/i.exec(url.trim());
  if (!m) return null;
  const secure = m[1].toLowerCase() === 'turns';
  const port = m[3] ? Number(m[3]) : secure ? 5349 : 3478;
  const host = m[2].replace(/^\[|\]$/g, '');
  if (port < 1 || port > 65535 || !(isIp(host) || hostFine(host))) return null;
  return { secure, host, port, udp: !secure && (m[4] ?? 'udp').toLowerCase() === 'udp' };
}

/** The most addresses of a call server taken through the VPN: each is a port kept open. */
const MOST_LENT = 3;

/**
 * The call server for a call made now: `relay` as it is while the app has no VPN on. With the VPN
 * on, the same server reached through the VPN only: each of its addresses that TCP reaches
 * (`turns:`, over TLS, first; then `turn:` over TCP; then `turn:` with no word of how, which most
 * call servers answer over TCP too) becomes a port on this device (vpnForward), and those said
 * for UDP alone are left out, as the VPN carries none. null when it has none, or no way could be
 * lent: with the VPN on the call is then not made (lib/call.ts connectionConfig).
 */
export async function callRelayThroughVpn(relay: CallRelay | null): Promise<CallRelay | null> {
  await startVpn();
  if (!vpnOn()) return relay;
  if (!relay) return null;
  if (relay.vpn && lentOnly(relay.urls)) return relay;
  const places = relay.urls.map((url) => ({ url, at: turnPlace(url) })).filter((one): one is { url: string; at: NonNullable<ReturnType<typeof turnPlace>> } => !!one.at);
  // Said for UDP in so many words: not through the VPN.
  const tcp = places.filter(({ url, at }) => at.secure || !/\?transport=udp$/i.test(url));
  const rank = ({ url, at }: (typeof tcp)[number]) => (at.secure ? 0 : /\?transport=tcp$/i.test(url) ? 1 : 2);
  tcp.sort((a, b) => rank(a) - rank(b));
  const urls: string[] = [];
  for (const { at } of tcp) {
    if (urls.length >= MOST_LENT) break;
    try {
      const lent = await vpnForward(at.host, at.port, at.secure);
      if (!lent) return vpnOn() ? null : relay;
      const url = `turn:127.0.0.1:${lent.port}?transport=tcp`;
      if (!urls.includes(url)) urls.push(url);
    } catch {
      // This address has no way through: the next.
    }
  }
  return urls.length > 0 ? { urls, username: relay.username, credential: relay.credential, vpn: true } : null;
}

/** Try the server again now: asked by hand, or as the network changed. */
export function vpnAgain(): void {
  // With the road open by itself: the usual way is tried again at once, and the road opens again if it is still shut.
  if (road !== null) {
    void roadClose(0);
    return;
  }
  if (!running.on) return;
  // The DNS road: with the name servers of the network as it is now (the core's vpnAgain does nothing for a proxy).
  if (running.kind === 'soar' && vpnCore()) {
    void applyVpn(running).catch(() => undefined);
    return;
  }
  void vpnCore()?.vpnAgain().catch(() => undefined);
  since = Date.now();
  if (vpnNow().state === 'down') {
    heard = false;
    setVpnNow({ state: 'starting', never: running.never, road: road !== null });
  }
  look(++watch);
}

onNetworkChange((own) => {
  // Another network: what failed was of the one before. The road opened by itself closes, and
  // opens again only if nothing gets out here either.
  if (!own) {
    reachAnew();
    restUntil = 0;
    if (road !== null) {
      void roadClose(0);
      return;
    }
  }
  if (!running.on) return;
  // The DNS road goes through the name servers of the network the phone is on: on another network
  // it starts again with that one's, up or not (ErevosVpn.kt throughRoad, which leaves a road whose
  // name servers are the same as it is, its connections too). Not for the word applyVpn says
  // itself as it starts: that is no new network, and would start it again at once.
  if (running.kind === 'soar' && vpnCore()) {
    if (!own) void applyVpn(running).catch(() => undefined);
    return;
  }
  if (vpnNow().state !== 'up') void vpnCore()?.vpnAgain().catch(() => undefined);
});

/** `turn:host:3480?transport=tcp` and the like: where a call server answers STUN over TCP. */
export function stunPlace(urls: string[]): { host: string; port: number } | null {
  for (const url of urls) {
    const m = /^turns?:(\[[0-9a-fA-F:]+\]|[^:?\[\]]+)(?::(\d{1,5}))?(\?.*)?$/.exec(url.trim());
    if (!m || url.startsWith('turns:')) continue;
    if (m[3] && !/transport=tcp/i.test(m[3])) continue;
    const port = m[2] ? Number(m[2]) : 3478;
    if (port > 0 && port < 65536) return { host: m[1].replace(/^\[|\]$/g, ''), port };
  }
  return null;
}

/**
 * The address the call server at `place` sees this phone come from: through the VPN, or straight
 * (`through` false: asked only while the VPN is off). Android only; throws where it cannot be asked,
 * and in a space where Tor is on, whose server is to see neither address.
 */
export async function seenAddress(place: { host: string; port: number }, through: boolean): Promise<string> {
  // A space that sends anything through Tor shows its server no address at all: it is not asked,
  // straight or through the VPN. And never straight while a VPN runs, which would undo it.
  if (!torOff()) throw new Error('tor-space');
  if (!through && running.on) throw new Error('vpn-on');
  const core = vpnCore();
  if (!core) throw new Error('no-vpn');
  const ip = (await core.vpnSeen(JSON.stringify({ host: place.host, port: place.port, through }))).trim();
  if (!isIp(ip)) throw new Error('no-answer');
  return ip;
}

/** How much went through, in words a person reads: 1.2 MB. */
export function bytesSaid(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
