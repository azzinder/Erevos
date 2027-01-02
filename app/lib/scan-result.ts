// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { fillText } from './contacts';
import { utf8Encode } from './crypto';
import { readIcs, type IcsEvent } from './ics';
import { outsideHref, pastedLink } from './open-link';
import { parseInvite } from './relay-invite';
import { contactFromQr } from './vcard';

// What a QR code read by the scanner opened on its own holds (app/scan.tsx: the Quick Settings tile,
// #238, or erevos://scan, #243), and the one screen of Erevos it may open. A code is someone's to
// make, so of Erevos's own links only those that ask before anything is done are opened: a contact's
// page, an invite, a server's invite, a channel to follow; never a screen that acts (Panic, settings, a send). A web
// address is offered to open, as any link in a chat. Anything else is words, to keep in Chat with
// myself or send to an Erevos contact: never to another app, a web address, Bluetooth or the like.
// A Wi-Fi (WIFI:, #239), a place (geo:, #240) and calendar events (VEVENT, #241) are read too:
// app/scan.tsx offers to join, shows on the map, and adds as reminders.

/** The screens of Erevos a scanned code may open: each asks before it does anything. */
export const SCAN_OPENS: ReadonlySet<string> = new Set(['/channel', '/contact', '/text-invite', '/relay-invite']);

export type ScanWhat =
  /** A contact card (vCard, MECARD): a new contact filled with it, to look over and keep. */
  | { kind: 'card'; href: string }
  /** An Erevos link or invite: its screen, which asks first. */
  | { kind: 'erevos'; href: string }
  /** A web address, https or http. */
  | { kind: 'web'; url: string }
  /** A Wi-Fi to join (#239): its name, password, kind (WPA, SAE, WEP or nopass) and whether it hides. */
  | { kind: 'wifi'; wifi: ScanWifi }
  /** A place (geo:, #240): shown on Erevos's own map, never sent to another app. */
  | { kind: 'place'; lat: number; lon: number; label: string }
  /** Calendar events (VEVENT, #241): to add as reminders, as a calendar file is. */
  | { kind: 'events'; events: IcsEvent[] }
  /** Anything else: words. */
  | { kind: 'text' };

export type ScanWifi = { ssid: string; password: string; kind: string; hidden: boolean };

// The fields of a WIFI: code, as Android and the ZXing format write them: T, S, P, H, each up to an
// unescaped ';', with \\ \; \, \: and \" kept as the character.
function wifiOf(text: string): ScanWifi | null {
  if (!/^WIFI:/i.test(text)) return null;
  const fields = new Map<string, string>();
  let i = 5;
  while (i < text.length) {
    const colon = text.indexOf(':', i);
    if (colon < 0) break;
    const name = text.slice(i, colon).toUpperCase();
    let value = '';
    let j = colon + 1;
    for (; j < text.length && text[j] !== ';'; j++) {
      if (text[j] === '\\' && j + 1 < text.length) j++;
      value += text[j];
    }
    if (name && !fields.has(name)) fields.set(name, value);
    i = j + 1;
    while (text[i] === ';') i++;
  }
  // A name or password in double quotes, as the format allows, is the words inside them.
  const unquote = (value: string) => (value.length >= 2 && value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value);
  const ssid = unquote(fields.get('S') ?? '');
  if (!ssid || ssid.length > 64) return null;
  const given = (fields.get('T') ?? '').toUpperCase();
  const password = unquote(fields.get('P') ?? '');
  // EAP (WPA2-EAP, a company's Wi-Fi) needs more than a password: shown, not joined from here.
  const kind = given.includes('EAP') ? 'EAP' : given === 'WEP' ? 'WEP' : given === 'SAE' || given === 'WPA3' ? 'SAE' : given === 'NOPASS' || (!given && !password) ? 'nopass' : 'WPA';
  return { ssid, password: kind === 'nopass' ? '' : password, kind, hidden: /^true$/i.test(fields.get('H') ?? '') };
}

// A geo: link (RFC 5870), or one that names the place in ?q=lat,lon, as maps apps write it.
function placeOf(text: string): { lat: number; lon: number; label: string } | null {
  const geo = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,[-\d.]+)?(?:;[^?]*)?(?:\?(.*))?$/i.exec(text);
  if (!geo) return null;
  let lat = Number(geo[1]);
  let lon = Number(geo[2]);
  let label = '';
  const q = /(?:^|&)q=([^&]*)/.exec(geo[3] ?? '');
  if (q) {
    let asked = q[1];
    try {
      asked = decodeURIComponent(asked.replace(/\+/g, ' '));
    } catch {
      // Left as written.
    }
    const at = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*(?:\((.*)\))?\s*$/.exec(asked);
    if (at) {
      lat = Number(at[1]);
      lon = Number(at[2]);
      label = (at[3] ?? '').trim();
    } else if (lat === 0 && lon === 0) return null;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon, label: label.slice(0, 200) };
}

/** Whether a Wi-Fi read from a code may be handed to Android: an open one, WEP (Android then says no), or WPA or WPA3 with a password; never EAP. */
export function joinable(wifi: ScanWifi): boolean {
  return wifi.kind === 'nopass' || wifi.kind === 'WEP' || ((wifi.kind === 'WPA' || wifi.kind === 'SAE') && wifi.password.length > 0);
}

/** What `text`, read from a QR code, holds. */
export function scanWhat(text: string): ScanWhat {
  const trimmed = text.trim();
  if (!trimmed) return { kind: 'text' };
  const wifi = wifiOf(trimmed);
  if (wifi) return { kind: 'wifi', wifi };
  const place = placeOf(trimmed);
  if (place) return { kind: 'place', ...place };
  if (/BEGIN:VEVENT/i.test(trimmed)) {
    const events = readIcs(utf8Encode(trimmed));
    if (events.length > 0) return { kind: 'events', events };
  }
  const card = contactFromQr(trimmed);
  if (card) return { kind: 'card', href: `/contact-edit?fill=${encodeURIComponent(fillText(card))}` };
  const invite = parseInvite(trimmed);
  if (invite) return { kind: 'erevos', href: `/relay-invite?relay=${encodeURIComponent(invite.relayUrl)}&code=${encodeURIComponent(invite.code)}` };
  // A code is a link from outside: only the screens such a link may open (lib/open-link.ts).
  const href = outsideHref(pastedLink(trimmed));
  if (href && SCAN_OPENS.has(href.split('?')[0])) return { kind: 'erevos', href };
  if (/^https?:\/\/[^\s]+$/i.test(trimmed)) return { kind: 'web', url: trimmed };
  return { kind: 'text' };
}
