// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { vpnHolds } from './vpn-now';
import { mark, t } from './i18n';

// How a chat is protected, said the same way in every chat (#136): in words and a colour, never by a
// lock alone, and never more than the chat's way of sending gives.
//   verified    end-to-end encrypted, and its key checked in person (by the code, the pictures, emoji)
//   unverified  end-to-end encrypted, the key not checked: the name alone proves nothing
//   e2e         end-to-end encrypted, with nothing to say here of a check (a linked device, Nostr)
//   unchecked   end-to-end encrypted, but the keys of their devices were taken as the server gave them and
//               not compared here (an OMEMO chat or group on XMPP, an encrypted Matrix room)
//   server      encrypted only on the way to the server, which can read it (a Matrix room or an XMPP chat
//               not encrypted, an XMPP channel)
//   none        not encrypted at all (plain SMS: the phone company reads it)
export type Protection = 'verified' | 'unverified' | 'unchecked' | 'e2e' | 'server' | 'none';

/** The tone of each: the colour the label takes (components/protection-label.tsx). */
export const PROTECTION_TONE: Record<Protection, 'success' | 'warning' | 'muted' | 'danger'> = {
  verified: 'success',
  unverified: 'warning',
  unchecked: 'warning',
  e2e: 'success',
  server: 'muted',
  none: 'danger',
};

const SHORT: Record<Protection, string> = {
  verified: mark('Encrypted · Verified'),
  unverified: mark('Encrypted · Not verified'),
  unchecked: mark('Encrypted · Keys not compared'),
  e2e: mark('End-to-end encrypted'),
  server: mark('Only to the server'),
  none: mark('Not encrypted'),
};

// Fewer words, where the header has a status beside it (online, typing, last seen).
const SHORTER: Record<Protection, string> = {
  verified: mark('Verified'),
  unverified: mark('Not verified'),
  unchecked: mark('Not verified'),
  e2e: mark('Encrypted'),
  server: mark('Only to the server'),
  none: mark('Not encrypted'),
};

/** The label's words; `short`, fewer, beside a status. */
export function protectionLabel(level: Protection, short = false): string {
  return t((short ? SHORTER : SHORT)[level]);
}

/** What the label says when tapped: what is kept from whom, and what is not, one line each. */
export function protectionTold(level: Protection, name: string, onCall = false): { good: string[]; bad: string[] } {
  const e2e = t('No one in between reads the messages, not the server either.');
  if (level === 'verified') return { good: [e2e, onCall ? t('You checked on a call that it is {name}, by the same six pictures on both phones.', { name }) : t('You checked in person that it is {name}.', { name })], bad: [] };
  if (level === 'unverified')
    return {
      good: [e2e],
      bad: [t('You have not checked yet that it is {name}. When you meet, take a photo of the code on their phone. On a call, compare the safety number.', { name })],
    };
  if (level === 'unchecked') return { good: [e2e], bad: [t('The keys of their devices were not compared here: the server could add one.')] };
  if (level === 'e2e') return { good: [e2e], bad: [] };
  if (level === 'server') return { good: [t('No one on the way to the server reads it.')], bad: [t('The server, and whoever runs it, can read this chat.')] };
  return { good: [], bad: [t('Not encrypted: the phone company can read these messages.')] };
}

/**
 * Whether a chat's messages are post-quantum now, as its label says when tapped (lib/e2e.ts pqWith):
 * a line of what is kept, or of what is not yet and why; nothing while it is not known. Its start is
 * post-quantum either way (PQXDH); what the ratchet after it adds is what this says (docs/spqr.md).
 * It speaks of «their app», not of an edition: Erevos+ and Lite rename Erevos in their words.
 */
export function pqTold(pq: boolean | null | undefined): { good: string[]; bad: string[] } {
  if (pq === true) return { good: [t('Post-quantum: each message mixes in a post-quantum key as well, made to hold against a quantum computer built later.')], bad: [] };
  if (pq === false) return { good: [], bad: [t('Post-quantum only at its start: the messages after it are protected with classic keys, until their app is new enough and writes to you.')] };
  return { good: [], bad: [] };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** When their devices changed (#187), as the chat says it: the time today, else the day and time. */
export function devicesWhen(at: number, now = Date.now()): string {
  const d = new Date(at);
  const clock = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.toDateString() === new Date(now).toDateString() ? clock : `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${clock}`;
}

/** What the chat says when their devices changed (#187): what happened, and what it would mean if it was not them. */
export function devicesTold(name: string, at: number, now = Date.now()): string {
  return t('{name} linked or unlinked a device; this phone learned it at {time}. If it was not them, whoever has it reads what you send.', { name, time: devicesWhen(at, now) });
}

/** Where a message of ours is now, by its mark, in the words every chat uses: only what this phone
 *  was told. `mark`: -1 waits here (lock/history.ts WAITING), 0 sent, 1 reached their phone, 2 read. */
export function whereNow(m: { mark?: number; nostr?: boolean; route?: string }): string {
  if (m.mark === -1) return t('Waits on this phone: it has not left yet.');
  if (m.mark === 2) return t('Read.');
  if (m.mark === 1) return t('Reached their phone.');
  if (m.nostr) return t('On the Nostr relays, encrypted.');
  if (m.route === 'relay' || m.route === 'relay-lora') return t('On the server, encrypted.');
  return t('Sent from this phone.');
}

/** Whether `whereNow` already says the way (the server, Nostr), so the way need not be said again. */
export function whereSaysWay(m: { mark?: number; nostr?: boolean; route?: string }): boolean {
  return (m.mark ?? 0) === 0 && (m.nostr ? m.route !== 'relay-lora' : m.route === 'relay');
}

/**
 * Where a message of ours is, in a word or two for the line under it (#139, «Where the message is,
 * live»): waits here, reached the server (or the Nostr relays), reached their device, read. Only
 * what is known: a message gone another way (nearby, by radio, carried) says only that it was sent.
 */
export function whereWord(m: { mark?: number; nostr?: boolean; route?: string }): string {
  // Held back by the VPN of the app, down just now (lib/vpn-now.ts): said, so the wait has a reason.
  if (m.mark === -1) return vpnHolds() ? t('waits here · VPN') : t('waits here');
  if (m.mark === 2) return t('was read');
  if (m.mark === 1) return t('reached their device');
  if (m.nostr && m.route !== 'relay-lora') return t('reached the Nostr relays');
  if (m.route === 'relay' || m.route === 'relay-lora') return t('reached the server');
  return t('sent');
}

/**
 * The same for a group message of ours: sent, at every member's device, read by them all. A group
 * message keeps no way it went (the server, nearby, the radio), so before it arrives it says only sent.
 */
export function groupWord(mark: number): string {
  if (mark >= 2) return t('read by all');
  if (mark === 1) return t('reached all their devices');
  return t('sent');
}
