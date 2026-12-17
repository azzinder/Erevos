// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { fillText } from './contacts';
import { linkHref, pastedLink } from './open-link';
import { parseInvite } from './relay-invite';
import { contactFromQr } from './vcard';

// What a QR code read by the scanner opened on its own holds (app/scan.tsx: the Quick Settings tile,
// #238, or erevos://scan, #243), and the one screen of Erevos it may open. A code is someone's to
// make, so of Erevos's own links only those that ask before anything is done are opened: a contact's
// page, an invite, a server's invite; never a screen that acts (Panic, settings, a send). A web
// address is offered to open, as any link in a chat. Anything else is words, to keep in Chat with
// myself or send to an Erevos contact: never to another app, a web address, Bluetooth or the like.

/** The screens of Erevos a scanned code may open: each asks before it does anything. */
export const SCAN_OPENS: ReadonlySet<string> = new Set(['/contact', '/text-invite', '/relay-invite']);

export type ScanWhat =
  /** A contact card (vCard, MECARD): a new contact filled with it, to look over and keep. */
  | { kind: 'card'; href: string }
  /** An Erevos link or invite: its screen, which asks first. */
  | { kind: 'erevos'; href: string }
  /** A web address, https or http. */
  | { kind: 'web'; url: string }
  /** Anything else: words. */
  | { kind: 'text' };

/** What `text`, read from a QR code, holds. */
export function scanWhat(text: string): ScanWhat {
  const trimmed = text.trim();
  if (!trimmed) return { kind: 'text' };
  const card = contactFromQr(trimmed);
  if (card) return { kind: 'card', href: `/contact-edit?fill=${encodeURIComponent(fillText(card))}` };
  const invite = parseInvite(trimmed);
  if (invite) return { kind: 'erevos', href: `/relay-invite?relay=${encodeURIComponent(invite.relayUrl)}&code=${encodeURIComponent(invite.code)}` };
  const href = linkHref(pastedLink(trimmed));
  if (href && SCAN_OPENS.has(href.split('?')[0])) return { kind: 'erevos', href };
  if (/^https?:\/\/[^\s]+$/i.test(trimmed)) return { kind: 'web', url: trimmed };
  return { kind: 'text' };
}
