// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark } from './i18n';

// A WireGuard .conf as a provider hands it out, read to show what it is and to say what is wrong
// before anything is saved. The same rules as the core's own reading of it, which is the one the
// tunnel runs on (crates/erevos-vpn/src/conf.rs): one [Interface] and one [Peer], a file with more
// peers refused rather than read half. checks/vpn.check.ts holds the two to the same files.

export type ConfError =
  | 'no-interface'
  | 'no-private-key'
  | 'bad-private-key'
  | 'no-address'
  | 'bad-address'
  | 'bad-dns'
  | 'bad-mtu'
  | 'no-peer'
  | 'many-peers'
  | 'no-public-key'
  | 'bad-public-key'
  | 'bad-preshared'
  | 'no-endpoint'
  | 'bad-endpoint'
  | 'no-allowed'
  | 'bad-allowed'
  | 'bad-keepalive'
  | 'bad-line';

export type ConfRead = {
  /** The provider's server, as the file writes it. */
  host: string;
  port: number;
  /** The phone's addresses inside the tunnel. */
  addresses: string[];
  /** The name servers inside the tunnel; none: Erevos asks Quad9's through the tunnel. */
  dns: string[];
  /** Whether the file sends everything through the tunnel (0.0.0.0/0 or ::/0), or only some networks. */
  everything: boolean;
  allowed: string[];
  /** Whether the file gives a PresharedKey, mixed into the tunnel's keys beside WireGuard's own (#228). */
  preshared: boolean;
};

/** What each refusal says to the person. */
export const CONF_ERRORS: Record<ConfError, string> = {
  'no-interface': mark('This is not a WireGuard file: it has no [Interface] part.'),
  'no-private-key': mark('The file has no PrivateKey. Download it again from your provider.'),
  'bad-private-key': mark('The PrivateKey in the file is not a WireGuard key.'),
  'no-address': mark('The file has no Address.'),
  'bad-address': mark('An Address in the file is not an address.'),
  'bad-dns': mark('A DNS entry in the file is not an address.'),
  'bad-mtu': mark('The MTU in the file is not a size WireGuard can use.'),
  'no-peer': mark('The file has no [Peer] part: it names no server.'),
  'many-peers': mark('The file names more than one server ([Peer]). Erevos takes a file with one.'),
  'no-public-key': mark('The file has no PublicKey for the server.'),
  'bad-public-key': mark('The PublicKey in the file is not a WireGuard key.'),
  'bad-preshared': mark('The PresharedKey in the file is not a WireGuard key.'),
  'no-endpoint': mark('The file has no Endpoint: it does not say where the server is.'),
  'bad-endpoint': mark('The Endpoint in the file is not a name or address with a port.'),
  'no-allowed': mark('The file has no AllowedIPs: nothing would go through the VPN.'),
  'bad-allowed': mark('An AllowedIPs entry in the file is not a network.'),
  'bad-keepalive': mark('The PersistentKeepalive in the file is not a number of seconds.'),
  'bad-line': mark('A line of the file is not written as WireGuard writes it.'),
};

const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isV4(text: string): boolean {
  const m = V4.exec(text);
  return !!m && m.slice(1).every((part) => Number(part) <= 255 && (part === '0' || !part.startsWith('0')));
}

function isV6(text: string): boolean {
  if (!text.includes(':') || !/^[0-9a-fA-F:.]+$/.test(text)) return false;
  let rest = text;
  // An IPv4 address at the end counts for two groups.
  if (rest.includes('.')) {
    const dot = rest.lastIndexOf(':');
    if (!isV4(rest.slice(dot + 1))) return false;
    rest = `${rest.slice(0, dot)}:0:0`;
  }
  const halves = rest.split('::');
  if (halves.length > 2) return false;
  const groups = (part: string) => (part === '' ? [] : part.split(':'));
  const all = [...groups(halves[0]), ...(halves.length === 2 ? groups(halves[1]) : [])];
  if (!all.every((group) => /^[0-9a-fA-F]{1,4}$/.test(group))) return false;
  return halves.length === 2 ? all.length < 8 : all.length === 8;
}

/** Whether `text` is an IPv4 or IPv6 address. */
export const isIp = (text: string): boolean => isV4(text) || isV6(text);

function key(text: string): boolean {
  const value = text.trim();
  // 32 bytes in base64: 43 characters and one "=".
  return /^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/.test(value);
}

function net(text: string): boolean {
  const value = text.trim();
  const slash = value.indexOf('/');
  const addr = slash < 0 ? value : value.slice(0, slash).trim();
  const bits = slash < 0 ? null : value.slice(slash + 1).trim();
  const most = isV4(addr) ? 32 : isV6(addr) ? 128 : -1;
  if (most < 0) return false;
  return bits === null || (/^\d{1,3}$/.test(bits) && Number(bits) <= most);
}

function endpoint(text: string): { host: string; port: number } | null {
  const value = text.trim();
  let host: string;
  let port: string;
  if (value.startsWith('[')) {
    const end = value.indexOf(']:');
    if (end < 0) return null;
    host = value.slice(1, end);
    port = value.slice(end + 2);
    if (!isV6(host)) return null;
  } else {
    const colon = value.lastIndexOf(':');
    if (colon < 0) return null;
    host = value.slice(0, colon);
    port = value.slice(colon + 1);
  }
  if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) return null;
  if (!host || host.length > 253 || !/^[A-Za-z0-9.\-:_]+$/.test(host)) return null;
  return { host, port: Number(port) };
}

/** Reads a .conf: what it says, or why it is refused. */
export function readConf(text: string): ConfRead | ConfError {
  let at: 'start' | 'interface' | 'peer' | 'other' = 'start';
  let interfaces = 0;
  let peers = 0;
  let privateKey = false;
  let publicKey = false;
  let preshared = false;
  let end: { host: string; port: number } | null = null;
  const addresses: string[] = [];
  const dns: string[] = [];
  const allowed: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim().replace(/^﻿/, '');
    if (!line) continue;
    if (line.startsWith('[')) {
      if (!line.endsWith(']')) return 'bad-line';
      const name = line.slice(1, -1).trim().toLowerCase();
      if (name === 'interface') {
        interfaces++;
        at = 'interface';
      } else if (name === 'peer') {
        peers++;
        at = 'peer';
      } else at = 'other';
      if (interfaces > 1) return 'bad-line';
      if (peers > 1) return 'many-peers';
      continue;
    }
    const eq = line.indexOf('=');
    if (eq < 0) return 'bad-line';
    const name = line.slice(0, eq).trim().toLowerCase();
    const value = line.slice(eq + 1).trim();
    const list = () => value.split(',').map((one) => one.trim()).filter((one) => one !== '');
    if (at === 'start') return 'no-interface';
    if (at === 'interface' && name === 'privatekey') {
      if (!key(value)) return 'bad-private-key';
      privateKey = true;
    } else if (at === 'interface' && name === 'address') {
      for (const one of list()) {
        if (!net(one)) return 'bad-address';
        addresses.push(one);
      }
    } else if (at === 'interface' && name === 'dns') {
      for (const one of list()) {
        if (isIp(one)) dns.push(one);
        // A search domain: a name, never something that only looks like an address.
        else if (!/[A-Za-z]/.test(one) || one.includes(':')) return 'bad-dns';
      }
    } else if (at === 'interface' && name === 'mtu') {
      if (!/^\d{1,5}$/.test(value) || Number(value) < 576 || Number(value) > 1500) return 'bad-mtu';
    } else if (at === 'peer' && name === 'publickey') {
      if (!key(value)) return 'bad-public-key';
      publicKey = true;
    } else if (at === 'peer' && name === 'presharedkey') {
      if (!key(value)) return 'bad-preshared';
      preshared = true;
    } else if (at === 'peer' && name === 'endpoint') {
      end = endpoint(value);
      if (!end) return 'bad-endpoint';
    } else if (at === 'peer' && name === 'allowedips') {
      for (const one of list()) {
        if (!net(one)) return 'bad-allowed';
        allowed.push(one);
      }
    } else if (at === 'peer' && name === 'persistentkeepalive') {
      const low = value.toLowerCase();
      if (low !== 'off' && (!/^\d{1,5}$/.test(value) || Number(value) > 65535)) return 'bad-keepalive';
    }
  }
  if (interfaces === 0) return 'no-interface';
  if (!privateKey) return 'no-private-key';
  if (addresses.length === 0) return 'no-address';
  if (peers === 0) return 'no-peer';
  if (!publicKey) return 'no-public-key';
  if (!end) return 'no-endpoint';
  if (allowed.length === 0) return 'no-allowed';
  const everything = allowed.some((one) => /\/0$/.test(one.replace(/\s/g, '')));
  return { host: end.host, port: end.port, addresses, dns, everything, allowed, preshared };
}

/** The public key of the server a file leads to, which tells one server from another; '' when there is none. */
export const confServer = (text: string): string => /^[ \t]*PublicKey[ \t]*=[ \t]*([A-Za-z0-9+/]{43}=)/im.exec(text)?.[1] ?? '';

/** A name for a file's VPN when the file has none: its server's, without the port. */
export function confName(fileName: string, read: ConfRead): string {
  const base = fileName.replace(/\.conf$/i, '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim();
  return (base || read.host).slice(0, 40);
}
