// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A call to start with a contact as their chat opens, asked for by a tap in Erevos (the Call
// buttons on a contact card), held in memory until the chat screen takes it. A route's address can
// come from outside, from any app or web page (erevos://chat?contact=…), so it never carries a
// call: then opening a link could turn on the camera and microphone towards a contact without a tap.

/** How long a call asked for waits for its chat to open. */
const KEEP_MS = 30_000;

let held: { contact: string; kind: 'voice' | 'video'; at: number } | null = null;

/** Asks for a call with the contact whose identity this is (hex), as their chat opens. */
export function handOverCall(contact: string, kind: 'voice' | 'video', now = Date.now()): void {
  held = { contact, kind, at: now };
}

/** The call asked for with this contact, once: taking it clears it. Null when none was asked for
 *  here, it was for someone else, or it came too long ago. */
export function takeCall(contact: string, now = Date.now()): 'voice' | 'video' | null {
  const call = held;
  held = null;
  return call && call.contact === contact && now - call.at <= KEEP_MS ? call.kind : null;
}

// The same for a phone number its owner tied to a contact from the number's SMS conversation
// (app/sms.tsx): as a detail of the chat's address (…&phone=), a link written by someone else tied
// a number of their choosing to a contact, with no question, and SMS then went as that contact's
// (12-21 AI-assisted security review).
let number: { contact: string; number: string; at: number } | null = null;

/** Asks that `phone` be linked to the contact whose identity this is (hex), as their chat opens. */
export function handOverNumber(contact: string, phone: string, now = Date.now()): void {
  number = { contact, number: phone, at: now };
}

/** The number asked to be linked to this contact, once; '' when none was asked for here. */
export function takeNumber(contact: string, now = Date.now()): string {
  const asked = number;
  number = null;
  return asked && asked.contact === contact && now - asked.at <= KEEP_MS && /^\+?\d{3,20}$/.test(asked.number) ? asked.number : '';
}
