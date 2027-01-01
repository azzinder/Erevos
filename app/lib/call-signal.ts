// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { isFrameHalf } from './call-frames';
import { decodeCheck, type CheckSignal } from './call-check';
import { checkedAct, isHelpEnd, type HelpAct, type HelpEnd } from './call-help';

// What two phones say to each other to set up a call, inside end-to-end encrypted messages
// (lib/e2e.ts). A call is a WebRTC connection (lib/call.ts). The offer and the answer carry each
// side's session description: the codecs, the addresses to try, which go through a call relay
// when there is one, and the fingerprint of the key that encrypts the call (DTLS-SRTP). Since
// that fingerprint comes sealed in the chat's end-to-end encryption, no one in between, the call
// relay included, can put their own key in its place and listen in.
//
// A phone that takes word of the other's screen being recorded says so in its offer or answer
// (`rec`, lib/screen-recording.ts); one from before says nothing, and is told nothing.
//
// The offer and the answer of a phone that can also carry each half of a key that encrypts the
// call's frames once more (`fk2`, lib/call-frames.ts): that key comes from the chat's post-quantum
// encryption alone, which DTLS-SRTP's does not. A phone from before says none, and reads none.
//
// The descriptions hold every address to try (no trickling one at a time): the relay is only
// looked at every few seconds, so one message each way is quicker than many.

/**
 * Why a call ended: hung up, turned down, already in another call, not answered, or it could not
 * connect; or, from the caller to the other devices of the account it called, answered on another
 * of them (`taken`, docs/multi-device.md, Calls).
 */
export type CallEnd = 'hangup' | 'decline' | 'busy' | 'missed' | 'failed' | 'taken';

export type CallSignal =
  // `at`: when the call was made, milliseconds, so a phone that only sees it later does not ring.
  // `reoffer`: the phone that offers, or answers, takes a new description of the call once it goes
  // on (below); one from before says nothing of it, and is sent none.
  // `fk2`: this side's half of the frame key (lib/call-frames.ts), hex; none from a phone that cannot.
  // `rec`: it takes `recording` below; `sav`: it takes `saving`; `scr`: it takes `screen` and `point`,
  // and a `reoffer` that adds a screen; `tap`: it can be asked whether the call may be recorded (`tape`);
  // `pic`: it can be checked by pictures (`check`).
  | { id: string; kind: 'offer'; video: boolean; sdp: string; at: number; reoffer?: true; fk2?: string; rec?: true; sav?: true; scr?: true; tap?: true; pic?: true }
  | { id: string; kind: 'answer'; sdp: string; reoffer?: true; fk2?: string; rec?: true; sav?: true; scr?: true; tap?: true; pic?: true }
  // Ringing on their phone now: the caller hears it ring rather than wait in silence.
  | { id: string; kind: 'ringing' }
  // `by`: from the caller, which device of the account called answered (`taken`) or turned it down:
  // its endpoint (hex), or '' for the account itself. The others stop ringing; that one goes on.
  | { id: string; kind: 'end'; reason: CallEnd; by?: string }
  // While the call goes on, a new description of it from either side, as video is added to it or a
  // camera turned on (lib/call.ts); and the other side's answer, or with no `sdp`, its no.
  // `scr`: what it adds is the screen of the one who offers, only to be seen (lib/call.ts shareScreen):
  // taken without asking, as it turns no camera on.
  | { id: string; kind: 'reoffer'; sdp: string; scr?: true }
  | { id: string; kind: 'reanswer'; sdp?: string }
  // The screen of the phone that says it is being recorded now (`on`), or no longer: said only to a
  // phone whose offer or answer said `rec`, and only where Android tells (lib/screen-recording.ts).
  | { id: string; kind: 'recording'; on: boolean }
  // The one who says it wants to use less data (`on`), or no longer: the other's picture goes small.
  // Said only to a phone whose offer or answer said `sav`.
  | { id: string; kind: 'saving'; on: boolean }
  // The one who says it shows its screen in the call (`on`), or no longer. `covered`: Erevos itself is
  // in front there now, so the picture is black; `arrow`: it can show `point` on its screen; `help`: the
  // one who sees it may ask to tap there too (lib/call-help.ts). `n` counts
  // these up, so one that comes late or twice is not taken. Said only to a phone whose offer or
  // answer said `scr`.
  | { id: string; kind: 'screen'; on: boolean; n: number; covered?: true; arrow?: true; help?: true }
  // Where the one who sees a shared screen points: how far across and down it, 0 to 1. Counted as above.
  | { id: string; kind: 'point'; x: number; y: number; n: number }
  // The one who sees a shared screen asks to tap on it too (`on`), or no longer asks or taps. Said only to
  // a phone whose `screen` said `help`. `at`: when, by the sender's clock, so what comes late is let go.
  | { id: string; kind: 'helpask'; on: boolean; n: number; at: number }
  // The one whose screen it is: they may (`on`), `left` milliseconds more, but not where they are now
  // (`blocked`), or not while the owner's finger is on it (`waits`); or they may not, and `why`.
  | { id: string; kind: 'helping'; on: boolean; n: number; left?: number; blocked?: true; waits?: true; why?: HelpEnd }
  // What the one who helps did on that screen.
  | { id: string; kind: 'act'; n: number; at: number; act: HelpAct }
  // The one who says it asks whether it may record the call's sound (`ask`), records it now (`on`), or
  // asks or records no longer (`off`): lib/call-record.ts. `n` counts these up. Said only to a phone whose
  // offer or answer said `tap`.
  | { id: string; kind: 'tape'; do: 'ask' | 'on' | 'off'; n: number }
  // The other's yes or no to the asking numbered `of`; a no after a yes stops the recording.
  | { id: string; kind: 'tapeok'; yes: boolean; of: number }
  // The two check each other by six pictures (lib/call-check.ts). Said only to a phone whose offer or answer said `pic`.
  | CheckSignal;

/** Longest session description sent: it must fit in one message with room to spare. */
export const MAX_SDP = 12_000;

// The frame key's half, and whether it takes word of recording, of less data, of a shared screen, of the call's own recording, and of a check by pictures.
const also = (v: Record<string, unknown>) => ({ ...(isFrameHalf(v.fk2) ? { fk2: v.fk2 } : {}), ...(v.rec === true ? { rec: true as const } : {}), ...(v.sav === true ? { sav: true as const } : {}), ...(v.scr === true ? { scr: true as const } : {}), ...(v.tap === true ? { tap: true as const } : {}), ...(v.pic === true ? { pic: true as const } : {}) });

const ENDS: CallEnd[] = ['hangup', 'decline', 'busy', 'missed', 'failed', 'taken'];
const isBy = (v: unknown): v is string => typeof v === 'string' && (v === '' || /^[0-9a-f]{64}$/.test(v));

export function isCallId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{16}$/.test(value);
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;
const isTime = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;
const isPart = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1;

const isSdp = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= MAX_SDP && value.startsWith('v=0');

/** A call signal from an opened message, or null when it is not one. */
export function decodeCall(value: unknown): CallSignal | null {
  const v = value as Record<string, unknown> | null;
  if (!v || !isCallId(v.id)) return null;
  const id = v.id;
  switch (v.kind) {
    case 'offer':
      return isSdp(v.sdp) && typeof v.at === 'number' && Number.isFinite(v.at) && v.at > 0
        ? { id, kind: 'offer', video: v.video === true, sdp: v.sdp, at: v.at, ...(v.reoffer === true ? { reoffer: true as const } : {}), ...also(v) }
        : null;
    case 'answer':
      return isSdp(v.sdp) ? { id, kind: 'answer', sdp: v.sdp, ...(v.reoffer === true ? { reoffer: true as const } : {}), ...also(v) } : null;
    case 'reoffer':
      return isSdp(v.sdp) ? { id, kind: 'reoffer', sdp: v.sdp, ...(v.scr === true ? { scr: true as const } : {}) } : null;
    case 'reanswer':
      if (v.sdp === undefined) return { id, kind: 'reanswer' };
      return isSdp(v.sdp) ? { id, kind: 'reanswer', sdp: v.sdp } : null;
    case 'ringing':
      return { id, kind: 'ringing' };
    case 'recording':
      return typeof v.on === 'boolean' ? { id, kind: 'recording', on: v.on } : null;
    case 'saving':
      return typeof v.on === 'boolean' ? { id, kind: 'saving', on: v.on } : null;
    case 'screen':
      return typeof v.on === 'boolean' && isCount(v.n)
        ? { id, kind: 'screen', on: v.on, n: v.n, ...(v.covered === true ? { covered: true as const } : {}), ...(v.arrow === true ? { arrow: true as const } : {}), ...(v.help === true ? { help: true as const } : {}) }
        : null;
    case 'point':
      return isPart(v.x) && isPart(v.y) && isCount(v.n) ? { id, kind: 'point', x: v.x, y: v.y, n: v.n } : null;
    case 'helpask':
      return typeof v.on === 'boolean' && isCount(v.n) && isTime(v.at) ? { id, kind: 'helpask', on: v.on, n: v.n, at: v.at } : null;
    case 'helping':
      return typeof v.on === 'boolean' && isCount(v.n)
        ? { id, kind: 'helping', on: v.on, n: v.n, ...(Number.isSafeInteger(v.left) && (v.left as number) >= 0 && (v.left as number) <= 3_600_000 ? { left: v.left as number } : {}), ...(v.blocked === true ? { blocked: true as const } : {}), ...(v.waits === true ? { waits: true as const } : {}), ...(isHelpEnd(v.why) ? { why: v.why } : {}) }
        : null;
    case 'act': {
      const act = checkedAct(v.act);
      return act && isCount(v.n) && isTime(v.at) ? { id, kind: 'act', n: v.n, at: v.at, act } : null;
    }
    case 'tape':
      return (v.do === 'ask' || v.do === 'on' || v.do === 'off') && isCount(v.n) ? { id, kind: 'tape', do: v.do, n: v.n } : null;
    case 'tapeok':
      return typeof v.yes === 'boolean' && isCount(v.of) ? { id, kind: 'tapeok', yes: v.yes, of: v.of } : null;
    case 'check':
      return decodeCheck(id, v);
    case 'end':
      if (!ENDS.includes(v.reason as CallEnd)) return null;
      // One answered elsewhere says where; without it, it says nothing.
      if (v.reason === 'taken' && !isBy(v.by)) return null;
      return { id, kind: 'end', reason: v.reason as CallEnd, ...(isBy(v.by) ? { by: v.by } : {}) };
    default:
      return null;
  }
}
