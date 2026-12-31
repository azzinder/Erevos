// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { isFrameHalf } from './call-frames';
import { isCallId, MAX_SDP } from './call-signal';

// What phones say to each other about a group's call (lib/group-call.ts), inside the group's
// own end-to-end encrypted messages (lib/groups.ts). A group call is a WebRTC connection between
// each two members in it, as a call with a contact is (lib/call-signal.ts): the one already in the
// call offers to the one joining, and the session descriptions carry the fingerprint of the key
// that encrypts each connection, sealed in the group's encryption.
//
// `start`, `join`, `here` and `leave` go to every member; `offer` and `answer` only to the member
// named in `to`, and are dropped by any other. The offer and the answer of a phone that can also
// carry each half of a key that encrypts that connection's frames once more (lib/call-frames.ts).

export type GroupCallSignal =
  // Someone started a call, a video call or a voice one: it rings. `at`: when, milliseconds, so a
  // phone that only sees it later does not ring.
  | { id: string; kind: 'start'; at: number; video: boolean }
  // Someone is in the call now: those already in it offer to them.
  | { id: string; kind: 'join' }
  // Still in the call: said now and then, so a call whose last member's phone went quiet stops
  // showing. Says whether it is a video call, for those who never saw it start. `rec`: the screen of
  // the member who says it is being recorded now (lib/screen-recording.ts); said at once as that
  // starts or ends, and with each `here` while it goes on. One from before says nothing of it.
  // `hand`: they raised their hand, said at once as it goes up or down, and with each `here` while it is up.
  | { id: string; kind: 'here'; video: boolean; rec?: true; hand?: true }
  | { id: string; kind: 'leave' }
  // `to`: the identity of the member it is for, hex.
  // `fk2`: this side's half of the key that encrypts the connection's frames once more (lib/call-frames.ts).
  | { id: string; kind: 'offer'; to: string; sdp: string; fk2?: string }
  | { id: string; kind: 'answer'; to: string; sdp: string; fk2?: string };

const isIdentity = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const isSdp = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= MAX_SDP && value.startsWith('v=0');

/** A group call signal from a group message, or null when it is not one. */
export function decodeGroupCall(value: unknown): GroupCallSignal | null {
  const v = value as Record<string, unknown> | null;
  if (!v || !isCallId(v.id)) return null;
  const id = v.id;
  switch (v.kind) {
    case 'start':
      return typeof v.at === 'number' && Number.isFinite(v.at) && v.at > 0 ? { id, kind: 'start', at: v.at, video: v.video === true } : null;
    case 'here':
      return { id, kind: 'here', video: v.video === true, ...(v.rec === true ? { rec: true as const } : {}), ...(v.hand === true ? { hand: true as const } : {}) };
    case 'join':
    case 'leave':
      return { id, kind: v.kind };
    case 'offer':
    case 'answer':
      return isIdentity(v.to) && isSdp(v.sdp) ? { id, kind: v.kind, to: v.to, sdp: v.sdp, ...(isFrameHalf(v.fk2) ? { fk2: v.fk2 } : {}) } : null;
    default:
      return null;
  }
}
