// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What a proxy's QR code holds (#247, Settings → VPN): a socks5:// or https:// link, or a
// Shadowsocks 2022 ss:// link (SIP002, as a server's erevos-proxy-user prints it). Read here only, to
// fill the proxy's fields; nothing is saved or reached until Test and save. A WireGuard .conf in a
// QR code is read by lib/vpn-conf.ts.

import { mark } from './i18n';

/** A SOCKS5 or HTTPS proxy, as its link gives it. */
export type ProxyLink = { kind: 'socks5' | 'https'; host: string; port: number; user: string; pass: string };

/** A Shadowsocks server, as its ss:// link gives it. */
export type SsLink = { kind: 'ss'; method: string; password: string; host: string; port: number };

/** Why a link was not taken. */
export type LinkRefusal = 'not-proxy' | 'plain-http' | 'bad-link' | 'ss-method';

/** What each refusal says to the person. */
export const LINK_REFUSALS: Record<LinkRefusal, string> = {
  'not-proxy': mark('This code holds no proxy: a socks5://, https:// or ss:// link, or a WireGuard file.'),
  'plain-http': mark('This is a plain HTTP proxy: what goes to it would cross the network readable. Erevos takes HTTPS, SOCKS5 and Shadowsocks.'),
  'bad-link': mark('The link in this code is not written as a proxy link should be.'),
  'ss-method': mark('This Shadowsocks server uses an older cipher. Erevos takes the 2022 ones (2022-blake3-…).'),
};

/** The Shadowsocks ciphers taken: the 2022 ones (crates/erevos-vpn/src/shadow.rs), with their key's length. */
export const SS_METHODS = ['2022-blake3-aes-128-gcm', '2022-blake3-aes-256-gcm', '2022-blake3-chacha20-poly1305'] as const;

// The most the setting keeps of a key (lib/vpn.ts checkedVpn): a longer one would be cut.
const KEY_MOST = 255;

/**
 * Whether `key` is a key of `method`: base64 (or base64url) of 16 bytes for AES-128, else 32. A
 * server with many users, as the proxy of an Erevos server, gives two apart by «:», its own and the
 * user's (SIP023, the AES ciphers only): the core takes them so (shadow.rs keys_of).
 */
export function ssKeyFine(method: string, key: string): boolean {
  if (!(SS_METHODS as readonly string[]).includes(method) || key.length > KEY_MOST) return false;
  const keys = key.trim().split(':');
  return (keys.length === 1 || method !== '2022-blake3-chacha20-poly1305') && keys.every((one) => oneKeyFine(method, one));
}

function oneKeyFine(method: string, key: string): boolean {
  const body = key.trim().replace(/=+$/, '');
  if (!/^[A-Za-z0-9+/_-]+$/.test(body)) return false;
  const bytes = Math.floor((body.length * 3) / 4);
  return body.length % 4 !== 1 && bytes === (method === '2022-blake3-aes-128-gcm' ? 16 : 32);
}

const MOST = 2048;

// A host as a link writes it: a name, an IPv4 address, or an IPv6 one in brackets.
function hostPort(text: string): { host: string; port: number } | null {
  const m = /^(\[[0-9A-Fa-f:.]+\]|[A-Za-z0-9.-]+):(\d{1,5})\/?$/.exec(text);
  if (!m) return null;
  const port = Number(m[2]);
  if (port < 1 || port > 65535) return null;
  const host = m[1].startsWith('[') ? m[1].slice(1, -1) : m[1];
  return host ? { host: host.toLowerCase(), port } : null;
}

function undo(text: string): string | null {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}

// Base64, standard or URL-safe, with or without padding; null when it is not.
function fromBase64Text(text: string): string | null {
  const plain = text.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  if (!/^[A-Za-z0-9+/]*$/.test(plain) || plain.length % 4 === 1) return null;
  try {
    const bytes = Uint8Array.from(atob(plain + '='.repeat((4 - (plain.length % 4)) % 4)), (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function ssOf(rest: string): SsLink | LinkRefusal {
  // SIP002: ss://userinfo@host:port[/][?plugin…][#name]; userinfo base64(method:password), or
  // for the 2022 ciphers method:password percent-encoded. The old form: ss://base64(all)[#name].
  const body = rest.split('#')[0];
  if (body.includes('?')) return 'bad-link';
  let userinfo: string | null;
  let place: string;
  const at = body.lastIndexOf('@');
  if (at < 0) {
    const all = fromBase64Text(body.replace(/\/$/, ''));
    const inner = all?.lastIndexOf('@') ?? -1;
    if (!all || inner < 0) return 'bad-link';
    userinfo = all.slice(0, inner);
    place = all.slice(inner + 1);
  } else {
    const raw = body.slice(0, at);
    userinfo = raw.includes(':') ? undo(raw) : fromBase64Text(raw);
    place = body.slice(at + 1);
  }
  const where = hostPort(place);
  const colon = userinfo?.indexOf(':') ?? -1;
  if (!userinfo || colon < 1 || !where) return 'bad-link';
  const method = userinfo.slice(0, colon).toLowerCase();
  const password = userinfo.slice(colon + 1);
  if (!password) return 'bad-link';
  if (!(SS_METHODS as readonly string[]).includes(method)) return 'ss-method';
  if (!ssKeyFine(method, password)) return 'bad-link';
  return { kind: 'ss', method, password: password.trim(), ...where };
}

/** What `text`, read from a QR code, gives: a proxy, a Shadowsocks server, or why not. */
export function readProxyLink(text: string): ProxyLink | SsLink | LinkRefusal {
  const link = text.trim();
  if (link.length > MOST || /\s/.test(link)) return 'not-proxy';
  const m = /^([a-z0-9]+):\/\/(.*)$/i.exec(link);
  if (!m) return 'not-proxy';
  const scheme = m[1].toLowerCase();
  if (scheme === 'ss') return ssOf(m[2]);
  if (scheme === 'http') return 'plain-http';
  const kind = scheme === 'https' ? 'https' : scheme === 'socks5' || scheme === 'socks5h' || scheme === 'socks' ? 'socks5' : null;
  if (!kind) return 'not-proxy';
  const at = m[2].lastIndexOf('@');
  const where = hostPort(at < 0 ? m[2] : m[2].slice(at + 1));
  if (!where) return 'bad-link';
  let user = '';
  let pass = '';
  if (at >= 0) {
    const who = m[2].slice(0, at);
    const colon = who.indexOf(':');
    const u = undo(colon < 0 ? who : who.slice(0, colon));
    const p = colon < 0 ? '' : undo(who.slice(colon + 1));
    if (u === null || p === null || u.length > 255 || p.length > 255) return 'bad-link';
    user = u;
    pass = p;
  }
  return { kind, ...where, user, pass };
}
