// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { frameKeys, newFrameHalf, videoIsVp8, vp8Only, type FrameKeys } from './call-frames';
import { wayIsStraight } from './call-quality';
import { CallCheck, type CheckHand } from './call-check';
import { CallHelp, type HelpHand } from './call-help';
import { CallRecording, type TapeHand } from './call-record';
import { MAX_SDP, type CallEnd, type CallSignal } from './call-signal';
import type { Taped } from './call-tape';
import { randomBytes, toHex } from './crypto';
import { forgetCallRelays, type CallRelay } from './relay';
import { t } from './i18n';
import { callsVpnNote } from './modes';
import { vpnOn } from './vpn-now';

// One voice or video call with a contact, over WebRTC (lib/webrtc.ts on the phone). It is set up
// with call signals sent in the chat's end-to-end encrypted messages (lib/call-signal.ts), and the
// sound and picture then go straight between the two phones, encrypted between them (DTLS-SRTP).
//
// With a call relay beside the chat's relay (a TURN server, see crates/erevos-relay/src/turn.rs),
// the call goes only through it: each phone offers only call relay addresses, so neither learns the
// other's IP address. Without one, the phones can only reach each other on the same network, and
// then each sees the other's address there; the chat says so before such a call. With Direct
// connections on (lib/direct.ts: SPEED, lib/modes.ts), a phone calls straight over the internet
// instead (CallOptions.open): it says every address it has, its internet address too, as a helper
// server tells it (STUN), and takes every address of theirs, so each of the two sees the other's.
// With a call relay too, it says the relay's addresses beside its own: WebRTC tries every way at
// once, and keeps the straight one where it works, so the call goes through the relay only where
// it cannot go straight (his word, 2026-11-26: straight first, the server if that fails). A side
// with Direct connections off still goes only through its call relay, and only the other's address
// shows.
//
// A call that rings is answered with the camera or with voice only. While it goes on, either side
// may send a new description of it (reoffer), sealed as the offer is: video added to a voice call,
// which the other side's screen asks about, or a camera turned on in a video call answered without
// it, which it takes at once. Only between phones whose offer and answer said they take one: an
// Erevos from before is sent none. XMPP's and Matrix's calls do the same their own way
// (CallEvents.addMedia). On a computer, the camera switches to the next one it has.
//
// With the other side's Erevos new enough, and a phone or computer that can, the call's sound and
// picture are encrypted once more, frame by frame, with a key the two agree in the chat's own
// post-quantum encryption (lib/call-frames.ts): DTLS-SRTP agrees its key with X25519 alone, which
// a quantum computer could one day break on a recording of the call. Its pictures then go as VP8.
//
// A phone has one call at a time.

/** How long a call rings before it is missed, milliseconds. */
export const RING_MS = 45_000;
/** How long an answered call may take to connect, milliseconds. */
export const CONNECT_MS = 30_000;
/** How long a connection that dropped may take to come back, milliseconds. */
export const RECONNECT_MS = 10_000;
// How often a call says again that our screen is being recorded, while it is.
export const RECORDING_AGAIN_MS = 20_000;
/** How long to wait for the addresses to try before sending what there is, milliseconds. */
export const GATHER_MS = 5_000;
/** Through a call relay, how long after its first relayed address over UDP the others still may come:
 *  only relayed addresses are tried, so that one is enough to start, and waiting for every one (the
 *  relay over TCP, say, where a network holds it back) kept a call from starting for up to GATHER_MS
 *  on each side. */
export const RELAYED_GRACE_MS = 300;
/** Straight over the internet, how long after the first address a helper server told the others still may come, milliseconds. */
export const OPEN_GRACE_MS = 500;
/** Straight over the internet, how long a helper server's answer is waited for before the addresses found by then go: less than
 *  GATHER_MS, so two phones on a Wi-Fi with no internet, where no helper answers, still ring soon, milliseconds. */
export const OPEN_WAIT_MS = 2_500;
/** An offer older than this when it comes is a missed call, not one that rings, milliseconds. */
export const OFFER_FRESH_MS = 60_000;
/**
 * How long a call we make waits, once its offer went, for their phone to say it rings, beyond
 * OFFER_FRESH_MS: their phone still rings for an offer that long on the way, and its word that it
 * does takes a while to come back, milliseconds. Once it rings there, it rings RING_MS from then, so
 * an offer that came late does not ring there only to stop at once.
 */
export const RINGING_BACK_MS = 15_000;
/** How long a new description of ours, as video is added to a call, waits for their answer: their screen asks them, milliseconds. */
export const ADD_MS = 60_000;
/** How long their asking to add video waits for a yes here before it is a no: less than they wait, milliseconds. */
export const ASK_MS = 50_000;

// How far this phone's clock is behind its relay's, as last measured (lib/receiver.ts): calls are
// stamped, and judged fresh, by the relay's time, so a phone whose clock is off by minutes still
// rings and is rung. 0 with no relay to say, or one from before it: this phone's own clock.
let clockOffset = 0;

/** This phone's clock is `ms` behind its relay's (ahead, when less than 0). */
export function setClockOffset(ms: number): void {
  clockOffset = ms;
}

/** Now, by the relay's clock as far as this phone knows it: what a call's stamp is made and judged by. */
export function callNow(): number {
  return Date.now() + clockOffset;
}

/** Whether an offer stamped `at` is too old to ring: a missed call. */
export function offerMissed(at: number, now = callNow()): boolean {
  return now - at > OFFER_FRESH_MS;
}

/** How much longer an offer stamped `at` may wait to be answered: never more than OFFER_FRESH_MS, though its stamp is ahead. */
export function offerRingsFor(at: number, now = callNow()): number {
  return Math.min(OFFER_FRESH_MS, Math.max(0, at + OFFER_FRESH_MS - now));
}

// What lib/call.ts needs of WebRTC: the phone's (react-native-webrtc) and the browser's both fit.
export interface Track {
  readonly kind: string;
  /** The browser's and the phone's have one: a view of a camera is made anew when it changes. */
  readonly id?: string;
  enabled: boolean;
  stop(): void;
  _switchCamera?(): void;
  /** Another size of picture from the same camera, while it goes on. */
  applyConstraints?(constraints: { width: { ideal: number }; height: { ideal: number }; frameRate: { ideal: number } }): Promise<void>;
  /** The system ended it (a shared screen stopped from outside Erevos). */
  addEventListener?(type: 'ended', listener: () => void): void;
  /** Which camera it is: `environment` is one facing away, whose picture is not mirrored. */
  getSettings?(): { deviceId?: string; facingMode?: string };
}
/** What sends one of our tracks to them. */
export interface Sender {
  readonly track: Track | null;
  replaceTrack?(track: Track | null): Promise<void>;
}
/** One kind of media of a connection, its sending and its receiving. */
export interface Transceiver {
  direction: string;
  readonly sender: Sender;
  readonly receiver: { readonly track: Track | null };
}
export interface Stream {
  getTracks(): Track[];
  getAudioTracks(): Track[];
  getVideoTracks(): Track[];
  /** A camera's track joins the stream of a call's sound, as video is added to a voice call. */
  addTrack?(track: Track): void;
  removeTrack?(track: Track): void;
}
// A rollback takes back an offer of ours that the other side would not have.
type Description = { type: 'offer' | 'answer' | 'rollback'; sdp: string };
export interface Connection {
  readonly iceGatheringState: string;
  readonly connectionState: string;
  readonly localDescription: { sdp: string } | null;
  addTrack(track: Track, stream: Stream): unknown;
  removeTrack?(sender: unknown): void;
  createOffer(): Promise<Description>;
  createAnswer(): Promise<Description>;
  setLocalDescription(description: Description): Promise<void>;
  setRemoteDescription(description: Description): Promise<void>;
  addEventListener(type: 'icegatheringstatechange' | 'connectionstatechange', listener: () => void): void;
  addEventListener(type: 'track', listener: (event: { streams: readonly Stream[]; track?: Track }) => void): void;
  addEventListener(type: 'icecandidate', listener: (event: { candidate?: { candidate: string } | null }) => void): void;
  /** One more address of theirs to try, as XMPP's calls send them one at a time (lib/xmpp-calls.ts). */
  addIceCandidate?(candidate: { candidate: string; sdpMid: string }): Promise<void>;
  getSenders?(): Sender[];
  getTransceivers?(): Transceiver[];
  /** What WebRTC measures of the connection (lib/call-quality.ts). */
  getStats?(): Promise<{ forEach(each: (value: unknown) => void): void }>;
  /** Media with no track of ours on it: their picture, in a video call we are in without our camera. */
  addTransceiver?(kind: 'audio' | 'video', init: { direction: string }): unknown;
  /** A data channel, both sides opening the same one by its number (lib/typing-links.ts). */
  createDataChannel?(label: string, init: { negotiated: boolean; id: number; ordered?: boolean; maxRetransmits?: number }): DataChannel;
  close(): void;
}
/** A data channel of a connection: words (lib/typing-links.ts), or a file's bytes (lib/straight-files.ts). */
export interface DataChannel {
  readonly readyState: string;
  send(data: string | Uint8Array): void;
  close(): void;
  addEventListener(type: 'open' | 'close', listener: () => void): void;
  addEventListener(type: 'message', listener: (event: { data?: unknown }) => void): void;
}
export type IceServer = { urls: string[]; username?: string; credential?: string };
export type ConnectionConfig = { iceServers: IceServer[]; iceTransportPolicy: 'relay' | 'all' };
export interface Rtc {
  connect(config: ConnectionConfig): Connection;
  media(constraints: { audio: boolean; video: boolean }): Promise<Stream>;
  /** How many cameras there are, as told once one was opened. */
  cameras?(): Promise<number>;
  /** The next camera's track after `current`'s, where a camera is switched by opening the next (a
   *  browser's); null when there is no other. */
  nextCamera?(current: Track): Promise<Track | null>;
  /** Whether this phone or computer can encrypt a call's frames once more (lib/call-frames.ts). */
  framesCan?(): boolean;
  /** Sets the frame keys on every sender and receiver of `connection`, those added since too:
   *  called again after each change to its media. False when it could not. */
  frames?(connection: Connection, keys: FrameKeys): Promise<boolean>;
  /** Watches whether this phone's screen is being recorded, told at once and as it changes, until
   *  the function it gives back is called; null where it cannot tell (lib/screen-recording.ts). */
  recording?(told: (recorded: boolean) => void): (() => void) | null;
  /** This device's screen, shown in a call. */
  screen?: Screens;
  /** What takes the sound of `connection` where its frames are encrypted, for the call's recording
   *  (lib/call-record.ts); null where this phone or computer cannot. Only once `frames` was set on it. */
  tape?(connection: Connection): TapeHand | null;
  /** Erevos Help on this phone (lib/help.ts), for one who helps on its screen while it is shown. */
  help?: HelpHand;
}

/** Why a shared screen of ours is no longer shown: stopped here; from outside Erevos, by the notice or the
 *  system; the phone locked; the owner or the system refused; or it did not go. */
export type ScreenEnd = 'here' | 'outside' | 'locked' | 'refused' | 'failed' | 'theirs';
/** This device's screen, while it is shown in a call (lib/screen-share.ts). */
export interface OpenScreen {
  readonly track: Track;
  /** Lets go of it all: the capture, its notice, the arrow, what kept Erevos out of the picture. */
  close(): void;
}
export interface Screens {
  /** Whether this device can show its screen. */
  can(): boolean;
  /** Asks the owner, through the system, and opens it; null when they say no. `ended`: it stopped from
   *  outside the call; `changed`: `covered` or `arrow` below may have. */
  open(told: { ended(why: ScreenEnd): void; changed(): void }): Promise<OpenScreen | null>;
  /** Whether Erevos is in front now, so the picture is black; whether the arrow can be shown over other apps. */
  covered(): boolean;
  arrow(): boolean;
  /** Shows the arrow there, `x` across and `y` down the screen, 0 to 1. */
  point(x: number, y: number): void;
}

export type CallState =
  // Ours, before their phone rings.
  | 'calling'
  // Ours, ringing on their phone.
  | 'ringing'
  // Theirs, ringing here.
  | 'incoming'
  | 'connecting'
  | 'connected'
  | 'ended';

/** How a call ended, and who ended it. `elsewhere`: another device of the account answered it, or turned it down (lib/devices.ts). */
export type Ended = { reason: CallEnd; byUs: boolean; elsewhere?: boolean };

export type CallEvents = {
  /** Something about the call changed: its state, its streams, mute or camera. */
  onChange(call: Call): void;
  /** Sends a call signal to the contact. Rejects when the relay did not take it. */
  send(signal: CallSignal): Promise<void>;
  /** The offer of a call that rang before its offer came, asked for as it is answered: XMPP's
   *  calls ring first, and the caller sends the offer once one of the person's devices answers
   *  (lib/xmpp-calls.ts). */
  offer?(): Promise<string>;
  /** Asks them to take the video our new description `sdp` adds to the call, and answers their
   *  whole description for it; rejects when they would not. XMPP's content-add (lib/xmpp-calls.ts);
   *  a call without it cannot have video added. */
  addMedia?(id: string, sdp: string): Promise<string>;
  /** Our answer to their asking to add video: our whole description, or null for no. A call with
   *  neither (Erevos's own) says both with its own signals (reoffer, reanswer). */
  answerMedia?(id: string, sdp: string | null): Promise<void>;
  /** addMedia only adds media to the call (XMPP's content-add): our camera is not turned on with it
   *  in a video call answered without it. */
  addsOnly?: boolean;
  /** An answer without our camera still says video goes both ways, as other XMPP apps expect: our
   *  camera, turned on later, goes on it with nothing more to say. */
  bothWays?: boolean;
  /** The contact's name, when the owner let them ask to help on this phone and checked their key in
   *  person; null when not (lib/help.ts). Without it nobody may ask. */
  helper?(): Promise<string | null>;
  /** Keeps a piece of the call's recording in its chat, encrypted. Rejects when it could not. Without it a call is not recorded. */
  keep?(piece: Taped): Promise<void>;
  /** What the chat does for a check of the contact by pictures (lib/call-check.ts). Without it there is none. */
  check?: CheckHand;
};

export type CallOptions = {
  peer: string;
  video: boolean;
  /** The call relay, or null with none: then directly, on the same network, unless `open`. */
  relay: CallRelay | null;
  /**
   * The helper servers (STUN, lib/direct.ts callHelpers) asked for this phone's internet address,
   * for a call straight between the two phones over the internet, where each sees the other's
   * address: with a call relay too, straight where it can, through the relay where it cannot. In
   * groups: those of the first are asked, and those of the next only when none of the ones before
   * answered (answeringHelpers), so a reserve sees the address only then. No group: no helper is
   * asked. Null or left out: only through the call relay, or with none on the same network only.
   */
  open?: string[][] | null;
  rtc: Rtc;
  events: CallEvents;
  /** Erevos's own call, whose signals can carry the halves of a frame key (lib/call-frames.ts); not
   *  an XMPP or Matrix one. */
  frames?: boolean;
};

let current: Call | null = null;

/** The call in progress on this phone, if any. */
export function currentCall(): Call | null {
  return current && current.state !== 'ended' ? current : null;
}

// A call not of Erevos's own, on this phone (a Matrix one, lib/matrix-calls.ts): none of ours starts
// or rings meanwhile.
let other: () => boolean = () => false;

/** How to know whether a call not of Erevos's own is on. */
export function callsOther(busy: () => boolean): void {
  other = busy;
}

/** Whether a call not of Erevos's own is on. */
export function otherCallOn(): boolean {
  return other();
}

/** `promise`, or `fallback` if it has not settled within `ms`: for a relay that may take long to
 *  fail, as on a Wi-Fi with no internet. */
export function soon<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([promise, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))]);
}

export function newCallId(): string {
  return toHex(randomBytes(8));
}

/** The most a camera sends, in bits a second, on a call through the call relay: the relay carries
 *  each picture. 720p at 1 Mbps looks much the same on a phone and takes about half (his choice,
 *  2026-11-14). A call that may go straight over the internet (CallOptions.open) starts so too, until
 *  it is seen to go straight. A call direct on the same network is not held back. */
export const RELAY_VIDEO_BITRATE = 1_000_000;
/** The same once the call is seen to go straight from phone to phone, on Wi-Fi and on mobile data (his
 *  choice, 2026-12-26): no relay carries it. As much as WebRTC itself gives 720p. */
export const STRAIGHT_VIDEO_BITRATE = 2_500_000;
/** The quality of our picture in a call, as chosen on its screen: by itself (AUTO); LOW, for less data;
 *  or HIGH, 1080p, only while the call goes straight (his choice, 2026-12-26). */
export type PictureQuality = 'low' | 'auto' | 'high';
/** The most our picture takes in LOW, half as wide and as high (360p), and in HIGH. */
export const LOW_VIDEO_BITRATE = 400_000;
export const HIGH_VIDEO_BITRATE = 4_500_000;
/** How often the one who shows its screen says so again, milliseconds: word of it lost on the way would leave
 *  their screen without the picture, or with a black one for a frozen one. */
export const SCREEN_AGAIN_MS = 20_000;
/** At most one point of the arrow in this time goes to them, milliseconds: the last one of those tapped. */
export const POINT_EVERY_MS = 500;
/** How long after our screen stopped being shown the phone may still say it is recorded because of it, milliseconds. */
export const SCREEN_SETTLES_MS = 3_000;
/** How long after word of less data could not be sent it is tried again, milliseconds. */
export const SAVE_AGAIN_MS = 5_000;
/** How often a call that may go straight looks at which way it goes, milliseconds. */
export const WAY_EVERY_MS = 5_000;
// How long WebRTC may take to say it; later, the call counts as through a relay.
const WAY_WAIT_MS = 3_000;

type Encodings = { encodings?: { maxBitrate?: number; scaleResolutionDownBy?: number }[] };
type Held = { getParameters?(): Encodings; setParameters?(parameters: Encodings): Promise<void> };

// Of each sender held: what each of its encodings was held to before us, what we last held it to, and
// the last change asked, as a browser refuses two at once.
const held = new WeakMap<object, { before: number[]; at: string; last: Promise<void> }>();

/** Holds `sender`, a camera's, to `most` bits a second, or to what the platform held it to before if
 *  that is less, its picture `scale` times smaller each way. One change after the other, in the order asked. Where the platform cannot, the picture
 *  goes at the bitrate WebRTC chooses, or as held before. */
export function holdVideo(sender: unknown, most: number, scale = 1): Promise<void> {
  if (!sender || typeof sender !== 'object') return Promise.resolve();
  const s = sender as Held;
  const mark = held.get(sender) ?? { before: [], at: `${Infinity} 1`, last: Promise.resolve() };
  held.set(sender, mark);
  const at = `${most} ${scale}`;
  mark.last = mark.last.then(async () => {
    if (mark.at === at) return;
    try {
      const parameters = s.getParameters?.();
      if (!parameters || !s.setParameters) return;
      const encodings = parameters.encodings?.length ? parameters.encodings : [{}];
      // Once only: the phone's own object keeps what we asked even where it failed.
      if (!mark.before.length) mark.before = encodings.map((encoding) => encoding.maxBitrate ?? Infinity);
      parameters.encodings = encodings.map(({ maxBitrate: _was, ...encoding }, i) => {
        const now = Math.min(mark.before[i] ?? Infinity, most);
        return { ...encoding, ...(scale !== 1 || encoding.scaleResolutionDownBy !== undefined ? { scaleResolutionDownBy: scale } : {}), ...(now === Infinity ? {} : { maxBitrate: now }) };
      });
      await s.setParameters(parameters);
      mark.at = at;
    } catch {
      // Not here, or not now: tried again the next time it is asked.
    }
  });
  return mark.last;
}

/** Holds a camera's `sender` (what addTrack gave) to RELAY_VIDEO_BITRATE when the call goes through the
 *  relay, or may go over the internet (`throughRelay`); sound, and a call on the same network, as they are. */
export async function capVideo(sender: unknown, track: Track, throughRelay: boolean): Promise<void> {
  if (throughRelay && track.kind === 'video') await holdVideo(sender, RELAY_VIDEO_BITRATE);
}

// What each camera was last asked for: its picture's height, 720 as it opens (lib/webrtc.ts).
const heights = new WeakMap<object, number>();

/** Asks a camera for a picture `high` lines high, where it is not at it already. One that cannot stays as it is. */
function sizeCamera(track: Track, high: 720 | 1080): void {
  if (!track.applyConstraints || (heights.get(track) ?? 720) === high) return;
  heights.set(track, high);
  void track.applyConstraints({ width: { ideal: (high * 16) / 9 }, height: { ideal: high }, frameRate: { ideal: 30 } }).catch(() => undefined);
}

const holds = (stream: Stream, track: Track) => stream.getTracks().some((t) => t === track || (t.id !== undefined && t.id === track.id));

/** The stream their picture and sound show from, as a track of theirs comes in `came`: never one
 *  with their sound only in place of one with their picture, whichever came first, as a phone may say
 *  them in streams of their own; the track said with it joins it if it is not in it yet. */
export function theirStream(shown: Stream | null, came: Stream, track?: Track): Stream {
  if (track && !holds(came, track)) came.addTrack?.(track);
  if (!shown || shown === came || came.getVideoTracks().length > 0 || shown.getVideoTracks().length === 0) {
    // Their sound, when it came in a stream of its own before: in this one too.
    if (shown && shown !== came) for (const t of shown.getTracks()) if (t.kind === 'audio' && !holds(came, t)) came.addTrack?.(t);
    return came;
  }
  for (const t of came.getTracks()) if (!holds(shown, t)) shown.addTrack?.(t);
  return shown;
}

/**
 * The connection set-up for a call: through the call relay only; or, with `open` (CallOptions.open),
 * every way, over the internet too, asking its helper servers for this phone's address there, and
 * through the call relay where there is one, the way WebRTC keeps only when no other works; or,
 * with neither, direct on the same network. While the app's own VPN is on (lib/vpn.ts): through
 * the call relay only, whatever else was asked, and only one reached through the VPN
 * (callRelayThroughVpn); with none, there is no call, as any other way would go around the VPN.
 */
export function connectionConfig(relay: CallRelay | null, open: string[] | null = null): ConnectionConfig {
  if (vpnOn()) {
    if (!relay?.vpn) throw new Error(callsVpnNote());
    return { iceServers: [{ urls: relay.urls, username: relay.username, credential: relay.credential }], iceTransportPolicy: 'relay' };
  }
  const helpers = open?.length ? [{ urls: open }] : [];
  if (!relay) return { iceServers: helpers, iceTransportPolicy: 'all' };
  const turn = { urls: relay.urls, username: relay.username, credential: relay.credential };
  return open ? { iceServers: [...helpers, turn], iceTransportPolicy: 'all' } : { iceServers: [turn], iceTransportPolicy: 'relay' };
}

// An address on this network only: private IPv4, link-local, loopback, unique-local IPv6, or a
// name the network's own mDNS gives (`….local`), which no one outside it can reach.
export function isLocalAddress(address: string): boolean {
  const a = address.toLowerCase().replace(/^\[|\]$/g, '');
  if (a.endsWith('.local')) return true;
  const v4 = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(a);
  if (v4) {
    const [x, y] = [Number(v4[1]), Number(v4[2])];
    return x === 10 || x === 127 || (x === 172 && y >= 16 && y <= 31) || (x === 192 && y === 168) || (x === 169 && y === 254);
  }
  if (a.includes(':')) return a === '::1' || /^fe[89ab]/.test(a) || /^f[cd]/.test(a);
  return false;
}

// The address of an SDP candidate line (`a=candidate:…` or `candidate:…`), its fifth field.
const candidateAddress = (line: string): string => line.replace(/^a=/, '').split(' ')[4] ?? '';

/** Whether every address an SDP offers is on its own network only (none at all counts so). */
export function offersOnlyLocal(sdp: string): boolean {
  return sdp
    .split(/\r?\n/)
    .filter((line) => line.startsWith('a=candidate:'))
    .every((line) => isLocalAddress(candidateAddress(line)));
}

/** An SDP without the addresses that are not on its own network only: what a direct call, with
 *  no call relay, may say of this device, so that it never shows its internet address. */
export function localOnlySdp(sdp: string): string {
  const eol = sdp.includes('\r\n') ? '\r\n' : '\n';
  return sdp
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('a=candidate:') || isLocalAddress(candidateAddress(line)))
    .join(eol);
}

/** The other side's description as this device takes it: `direct`, with no call relay, only its
 *  addresses on this network, so that this device's checks never reach an internet address and
 *  show it its own. */
export function remoteSdp(sdp: string, direct: boolean): string {
  return direct ? localOnlySdp(sdp) : sdp;
}

/** Whether a candidate the other side sent apart may be tried: any through a call relay, only one
 *  on this network when `direct`. */
export function candidateFits(candidate: { candidate: string }, direct: boolean): boolean {
  return !direct || isLocalAddress(candidateAddress(candidate.candidate));
}

const hasCandidate = (sdp: string): boolean => /^a=candidate:/m.test(sdp);

/** An SDP that fits in a call signal (MAX_SDP): as it is when it does; else without its addresses
 *  over TCP, the last tried and seldom the ones that connect, which a phone with several networks
 *  says many of when it says every address it has. */
export function fittingSdp(sdp: string): string {
  if (sdp.length <= MAX_SDP) return sdp;
  const eol = sdp.includes('\r\n') ? '\r\n' : '\n';
  return sdp
    .split(/\r?\n/)
    .filter((line) => !/^a=candidate:\S+ \d+ tcp /i.test(line))
    .join(eol);
}

/** A connection's session description once the addresses to try are in it, or after GATHER_MS
 *  with those found by then. `direct`: with no call relay, only its addresses on this network.
 *  `open`: straight over the internet (CallOptions.open): every address it has, soon after the
 *  first a helper server told, or after OPEN_WAIT_MS with none; with a call relay too (`relayed`),
 *  soon after the first address it relays, as through a call relay only, so that the call can go
 *  through it where it cannot go straight. */
export function describedSdp(connection: Connection, direct = false, open = false, relayed = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const done = () => {
      clearTimeout(timer);
      const given = connection.localDescription?.sdp ?? '';
      const sdp = direct ? localOnlySdp(given) : open ? fittingSdp(given) : given;
      if (!sdp || sdp.length > MAX_SDP) reject(new Error('No session description to send.'));
      else resolve(sdp);
    };
    let timer = setTimeout(done, open && !relayed ? OPEN_WAIT_MS : GATHER_MS);
    // «Complete» with no address in it yet is not taken: WebRTC 155 on Android says it before it
    // has seen the phone's networks (found on a Pixel, 2026-11-18), and its addresses come a moment
    // later. Sent without them, the other side has nothing to try, and both stay at «Connecting».
    const complete = () => connection.iceGatheringState === 'complete' && hasCandidate(connection.localDescription?.sdp ?? '');
    if (complete()) done();
    else {
      connection.addEventListener('icegatheringstatechange', () => complete() && done());
      let soon = false;
      connection.addEventListener('icecandidate', ({ candidate }) => {
        if (soon) return;
        // The last word (no candidate) after the addresses came: what there is goes.
        if (!candidate) {
          if (complete()) done();
          return;
        }
        // Through a call relay: soon after the first address it relays over UDP, not after every one.
        // Direct on one network: soon after an address there, should «complete» have come already.
        // Straight over the internet: soon after the first address a helper server told, over UDP; a
        // helper that does not answer is not waited for longer than OPEN_WAIT_MS. With a call relay
        // too: soon after the first address it relays, with the moment more of straight over the
        // internet for one a helper told, which mostly came already.
        const enough = direct ? connection.iceGatheringState === 'complete' : open && !relayed ? / udp .* typ srflx/i.test(candidate.candidate) : / udp .* typ relay/i.test(candidate.candidate);
        if (!enough) return;
        soon = true;
        clearTimeout(timer);
        timer = setTimeout(done, open ? OPEN_GRACE_MS : RELAYED_GRACE_MS);
      });
    }
  });
}

/** How long a group of helper servers is waited for before the next is asked (answeringHelpers), milliseconds. */
export const HELPER_WAIT_MS = 1_200;

/**
 * Asks `helpers` (STUN) what this phone's internet address is, on a connection of its own that
 * carries nothing and is closed at once: how long the first answer took, milliseconds; null when
 * none came within `wait`; or 'cannot' where a connection cannot be made only to ask.
 */
export function askHelpers(rtc: Rtc, helpers: string[], wait = HELPER_WAIT_MS): Promise<number | null | 'cannot'> {
  return new Promise((resolve) => {
    // With the app's VPN on nobody is asked: the question would go around it.
    if (helpers.length === 0 || vpnOn()) return resolve(null);
    const began = Date.now();
    let connection: Connection | null = null;
    let over = false;
    const done = (answer: boolean | 'cannot') => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      try {
        connection?.close();
      } catch {
        // Closed already.
      }
      resolve(answer === 'cannot' ? 'cannot' : answer ? Date.now() - began : null);
    };
    const timer = setTimeout(() => done(false), wait);
    try {
      const asking = rtc.connect(connectionConfig(null, helpers));
      connection = asking;
      if (!asking.addTransceiver) return done('cannot');
      // An address a helper told is said as one of its own kind (srflx). «Complete» is not waited
      // for: it may be said before any address came (describedSdp).
      asking.addEventListener('icecandidate', ({ candidate }) => {
        if (candidate && / typ srflx/i.test(candidate.candidate)) done(true);
      });
      asking.addTransceiver('audio', { direction: 'recvonly' });
      asking
        .createOffer()
        .then((offer) => asking.setLocalDescription(offer))
        .catch(() => done(false));
    } catch {
      done('cannot');
    }
  });
}

/**
 * Which helper servers a call straight over the internet asks (CallOptions.open): the first of
 * `groups` one of whose servers answers within `wait`, each group asked only when none of those
 * before it answered. None, when no group answers: the call then says only the addresses the phone
 * has by itself, which is enough on the same network, or with an address of its own on the
 * internet. Where a connection cannot be made only to ask, the first group, asked in the call itself.
 */
export async function answeringHelpers(rtc: Rtc, groups: string[][], wait = HELPER_WAIT_MS): Promise<string[]> {
  for (const [i, group] of groups.entries()) {
    const took = await askHelpers(rtc, group, wait);
    if (took === 'cannot') return i === 0 ? group : [];
    if (took !== null) return group;
  }
  return [];
}

/** Whether an offer reaches beyond its own network: it says a call relay's address, or an internet
 *  address of its own. One that says only addresses on its own network, as from a phone with no
 *  internet on the same Wi-Fi, can only be answered there. */
export function offersBeyond(offer: string): boolean {
  return / typ relay/.test(offer) || !offersOnlyLocal(offer);
}

/** The call relay to answer an offer with: none when the offer has no call relay address and
 *  offers only addresses on its own network, as from a phone with no internet on the same Wi-Fi,
 *  where only a direct connection can work. One with no call relay but an internet address is
 *  answered through ours all the same: a direct connection would show each side's address, which
 *  only Direct connections let it do, straight too (lib/calls.ts callSignal). */
export function relayToAnswer(offer: string, relay: CallRelay | null): CallRelay | null {
  // With the app's VPN on there is no other way than the call relay, reached through it.
  return offersBeyond(offer) || vpnOn() ? relay : null;
}

/** How many cameras `rtc` says there are; 0 when it cannot say. */
export async function cameraCount(rtc: Rtc): Promise<number> {
  try {
    return (await rtc.cameras?.()) ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Turns the camera of `local` to the next one: on the phone front to back, and back, by its own
 * switch; in a browser to the next camera it has, whose track then goes on each of `connections` in
 * place of the one before. `live`: whether the call still goes on. Resolves with whether it turned.
 */
export async function turnCamera(rtc: Rtc, local: Stream | null, connections: Connection[], live: () => boolean): Promise<boolean> {
  const [track] = local?.getVideoTracks() ?? [];
  if (!local || !track) return false;
  if (track._switchCamera) {
    track._switchCamera();
    return true;
  }
  if (!rtc.nextCamera) return false;
  const next = await rtc.nextCamera(track).catch(() => null);
  if (!next) return false;
  if (!live() || !local.getVideoTracks().includes(track)) {
    next.stop();
    return false;
  }
  next.enabled = track.enabled;
  for (const connection of connections) {
    const sender = connection.getSenders?.().find((s) => s.track === track);
    await sender?.replaceTrack?.(next).catch(() => undefined);
  }
  local.removeTrack?.(track);
  local.addTrack?.(next);
  track.stop();
  // It ended meanwhile: the camera goes off with it.
  if (!live()) next.stop();
  return true;
}

export class Call {
  readonly id: string;
  readonly peer: string;
  /** Video goes both ways: from the start, or once added to a voice call. A video call answered
   *  without the camera is one too: their picture comes, and ours goes once the camera is on. */
  video: boolean;
  readonly outgoing: boolean;
  /** Video is being added to the call from here, until they say yes or no; or our camera turned on. */
  addingVideo = false;
  state: CallState;
  ended: Ended | null = null;
  local: Stream | null = null;
  remote: Stream | null = null;
  muted = false;
  cameraOff = false;
  /** How many cameras the phone or computer has, once one was opened; 0 while not known. */
  cameras = 0;
  /** When it connected, milliseconds, or 0. */
  connectedAt = 0;
  /** When it was made or came; when their phone rang, ours; and when it was answered here, or their answer came: milliseconds, or 0 (lib/call-quality.ts). */
  readonly madeAt = Date.now();
  ringingAt = 0;
  answeredAt = 0;
  /** Their screen is being recorded now, as their phone said; ours, as this one tells (lib/screen-recording.ts). */
  theyRecord = false;
  weRecord = false;
  /** Our screen: not shown, on its way (the system asks, or they have not taken it yet), or shown to them; and why it last stopped. */
  sharing: 'no' | 'asking' | 'on' = 'no';
  shareEnded: ScreenEnd | null = null;
  /** Their screen is shown to us; it is black, as they are in Erevos now; and they can show where we point. */
  theyShare = false;
  theyCovered = false;
  theyTakePoints = false;
  private connection: Connection | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly options: CallOptions;
  // The offer, for a call that rings here.
  private offer: string;
  // Their addresses that came before their description was set, and whether it is.
  private candidates: { candidate: string; sdpMid: string }[] = [];
  private described = false;
  // Their description that adds video, while they wait for our yes or no, and how long it waits.
  private videoOffer: string | null = null;
  private askTimer: ReturnType<typeof setTimeout> | null = null;
  // An offer of ours could not be taken back: the call goes on, but nothing more is added to it.
  private settled = false;
  // They take a new description of the call while it goes on, as their offer or answer said
  // (CallSignal's reoffer); an Erevos from before does not, and is sent none.
  private theyChange = false;
  // They take word of our screen being recorded (CallSignal's rec); and what stops watching it.
  private theyTakeRecording = false;
  private stopWatching: (() => void) | null = null;
  // While our screen is being recorded, said again now and then: one word lost on the way would
  // leave them never told while our screen says they are (FABLE! 2 σ1).
  private recordingAgain: ReturnType<typeof setInterval> | null = null;
  private wayTimer: ReturnType<typeof setInterval> | null = null;
  // The quality of our picture as chosen here; whether they asked us for less data; whether the call was
  // last seen to go straight over the internet.
  private chosen: PictureQuality = 'auto';
  private theySave = false;
  private seenStraight = false;
  private theyTakeSaving = false;
  private savingAgain: ReturnType<typeof setTimeout> | null = null;
  // They take a shared screen (CallSignal's scr). Ours while it is shown, what sends it, and our camera
  // that waits meanwhile; what of the last one is still being put away.
  private theyTakeScreen = false;
  // They can be asked whether the call may be recorded (CallSignal's tap).
  private theyTakeTape = false;
  // They can be checked by pictures (CallSignal's pic).
  private theyTakeCheck = false;
  private screen: { open: OpenScreen; sender: Sender | null; camera: Track | null } | null = null;
  private screenBusy = false;
  private stopAsked: ScreenEnd | null = null;
  private screenAgain: ReturnType<typeof setInterval> | null = null;
  // How many of our words about the screen, and points, went; the last of theirs taken.
  private saidScreen = 0;
  private saidPoints = 0;
  private heardScreen = 0;
  private heardPoint = 0;
  private pointing: { x: number; y: number } | null = null;
  private pointTimer: ReturnType<typeof setTimeout> | null = null;
  // What sends pictures from here in a call whose screen or camera went: used again, as a new one
  // would come beside it, and their screen shows the first.
  private spare: Sender | null = null;
  // Whether the phone says its screen is recorded, also while that is our own sharing.
  private recorded = false;
  private settling: ReturnType<typeof setTimeout> | null = null;
  private lookingAtWay = false;
  // A voice call answered with the camera: video is asked for once it connects.
  private videoWanted = false;
  // A video call answered without the camera, where the answer still said video goes both ways
  // (CallEvents.bothWays): what sends our camera, once it is turned on.
  private idle: Sender | null = null;
  // Our new description, waiting for their answer as Erevos's own signals say it.
  private reanswered: ((sdp: string | null) => void) | null = null;
  // Their new description being taken; and the last one of Erevos's own signals, so one come twice is taken once.
  private taking = false;
  private lastChange = '';
  // Our half of the frame key, said in our offer or answer, and theirs from their offer: '' with none
  // (lib/call-frames.ts). The keys, once both halves are known; and whether every sender and
  // receiver of the connection has them.
  private half = '';
  private theirHalf = '';
  private keys: FrameKeys | null = null;
  private keysSet = false;

  /** Help on the screen that is shown (lib/call-help.ts), on either side. */
  readonly help: CallHelp;
  /** The call's recording, on either side (lib/call-record.ts). */
  readonly recording: CallRecording;
  /** Checking the contact by six pictures both phones show (lib/call-check.ts). */
  readonly check: CallCheck;

  private constructor(id: string, outgoing: boolean, offer: string, options: CallOptions) {
    this.id = id;
    this.peer = options.peer;
    this.video = options.video;
    this.outgoing = outgoing;
    this.state = outgoing ? 'calling' : 'incoming';
    this.offer = offer;
    this.options = options;
    const { helper } = options.events;
    this.help = new CallHelp({
      id,
      say: (signal) => this.say(signal),
      changed: () => this.changed(),
      sharing: () => this.sharing === 'on',
      covered: () => options.rtc.screen?.covered() === true,
      watching: () => this.theyShare && this.state === 'connected',
      theyCovered: () => this.theyCovered,
      sayScreen: () => this.sayScreen(),
      hand: options.frames ? options.rtc.help : undefined,
      ...(helper ? { helper } : {}),
    });
    this.recording = new CallRecording({
      id,
      say: (signal) => this.say(signal),
      changed: () => this.changed(),
      live: () => this.state === 'connected',
      takes: () => this.theyTakeTape && this.keysSet,
      hand: () => this.tapeHand(),
      keep: (piece) => options.events.keep?.(piece) ?? Promise.reject(new Error('Nowhere to keep it.')),
    });
    this.check = new CallCheck({
      id,
      outgoing,
      say: (signal) => this.say(signal),
      changed: () => this.changed(),
      live: () => this.state === 'connected',
      takes: () => this.theyTakeCheck,
      hand: options.frames ? options.events.check : undefined,
    });
  }

  /** Calls a contact. Throws if a call is already in progress. */
  static start(options: CallOptions): Call {
    if (currentCall() || otherCallOn()) throw new Error(t('There is a call already.'));
    const call = new Call(newCallId(), true, '', options);
    current = call;
    void call.dial();
    return call;
  }

  /** A contact's call that rings here, from their offer. Null if a call is already in progress. */
  static incoming(signal: Extract<CallSignal, { kind: 'offer' }>, options: Omit<CallOptions, 'video'>): Call | null {
    if (currentCall() || otherCallOn()) return null;
    const call = new Call(signal.id, false, signal.sdp, { ...options, video: signal.video });
    call.theyChange = signal.reoffer === true;
    call.theyTakeRecording = signal.rec === true;
    call.theyTakeSaving = signal.sav === true;
    call.theyTakeScreen = signal.scr === true;
    call.theyTakeTape = signal.tap === true;
    call.theyTakeCheck = signal.pic === true;
    call.theirHalf = signal.fk2 ?? '';
    current = call;
    call.wait(RING_MS, 'missed', true);
    call.say({ id: call.id, kind: 'ringing' });
    return call;
  }

  /** What WebRTC measures of the connection now, or null with none (lib/call-quality.ts). */
  async stats(): Promise<{ forEach(each: (value: unknown) => void): void } | null> {
    return (await this.connection?.getStats?.().catch(() => null)) ?? null;
  }

  /** Whether the call has a call relay to go through, which sees this phone's internet address: only through it, or, straight over the internet too (CallOptions.open), where it cannot go straight. */
  get throughRelay(): boolean {
    return this.options.relay !== null;
  }

  /** Whether the call goes from here straight to them over the internet, with no call relay of ours (CallOptions.open): they see this phone's internet address. */
  get direct(): boolean {
    return this.options.relay === null && !!this.options.open;
  }

  /** Whether the call ended without ever connecting straight between the two phones (CallOptions.open), where no call relay of ours could carry it instead. */
  get failedDirect(): boolean {
    return this.direct && !this.connectedAt && this.ended?.reason === 'failed';
  }

  // With no call relay, and not straight over the internet: only addresses on this network are said, and taken.
  private get nearOnly(): boolean {
    return this.options.relay === null && !this.options.open;
  }

  // Our description of the call, with the addresses to try as its way says them.
  private ourSdp(connection: Connection): Promise<string> {
    return describedSdp(connection, this.nearOnly, !!this.options.open, this.throughRelay);
  }

  /** Whether our camera is on its way to them: not in a call answered with voice only, until it is turned on. */
  get hasCamera(): boolean {
    return (this.local?.getVideoTracks().length ?? 0) > 0;
  }

  /** Whether this call, ringing here, can be answered with video: a video call, or a voice call whose way can add video. */
  get canAnswerWithVideo(): boolean {
    return this.video || this.theyChange;
  }

  /**
   * Whether the call's frames are encrypted once more with the key agreed in the chat, which is
   * post-quantum (lib/call-frames.ts): null while it is not known yet, or for a call not of Erevos's
   * own; false once answered without it, as their Erevos is from before.
   */
  get postQuantum(): boolean | null {
    if (!this.options.frames) return null;
    if (this.keys) return this.keysSet;
    return this.state === 'connecting' || this.state === 'connected' || (this.state === 'ended' && this.connectedAt > 0) ? false : null;
  }

  // Whether this call can carry a frame key: Erevos's own, where the phone or computer can.
  private framesCan(): boolean {
    if (!this.options.frames || !this.options.rtc.frames) return false;
    try {
      return this.options.rtc.framesCan?.() === true;
    } catch {
      return false;
    }
  }

  // The frame keys on every sender and receiver of the connection, once there are keys: again after
  // each change to its media. Throws when they could not be set, as the other side then encrypts,
  // or opens, what this side would not: the call cannot go on.
  private async seal(connection: Connection): Promise<void> {
    if (!this.keys) return;
    const done = await this.options.rtc.frames!(connection, this.keys).catch(() => false);
    if (!done) {
      this.keysSet = false;
      throw new Error('The frame keys could not be set.');
    }
    if (!this.keysSet) {
      this.keysSet = true;
      this.changed();
    }
  }

  // A description of ours as it is sent: its pictures as VP8 only, while the frames are, or may be, encrypted once more.
  private sent(sdp: string): string {
    return this.half ? vp8Only(sdp) : sdp;
  }

  /**
   * Answers a call that rings here, with the camera (`video`) or with voice only. A voice call
   * answered with the camera asks them, once it connects, to take its video and send theirs; a
   * video call answered without it gets their picture, and ours goes only once the camera is on.
   */
  async answer(video = this.video): Promise<void> {
    if (this.outgoing || this.state !== 'incoming') return;
    this.answeredAt = Date.now();
    this.set('connecting');
    this.wait(CONNECT_MS, 'failed', true);
    this.videoWanted = video && !this.video;
    const camera = video && this.video;
    if (this.video && !camera) this.cameraOff = true;
    try {
      if (!this.offer && this.options.events.offer) this.offer = await this.options.events.offer();
      if ((this.state as CallState) === 'ended') return;
      // Their half of a frame key came: ours goes with the answer, where this side can, and their
      // pictures go as VP8, which the frames need.
      if (this.theirHalf && this.framesCan() && videoIsVp8(this.offer)) {
        this.half = newFrameHalf();
        this.keys = frameKeys(this.id, this.theirHalf, this.half, false);
      }
      const connection = await this.connect(camera);
      await connection.setRemoteDescription({ type: 'offer', sdp: remoteSdp(this.offer, this.nearOnly) });
      this.described = true;
      this.addCandidates([]);
      if (this.video && !camera && this.options.events.bothWays) this.keepBothWays(connection);
      await this.seal(connection);
      await connection.setLocalDescription(await connection.createAnswer());
      await this.seal(connection);
      const sdp = await this.ourSdp(connection);
      // Hung up while it connected.
      if ((this.state as CallState) === 'ended') return;
      await this.options.events.send({ id: this.id, kind: 'answer', sdp, reoffer: true, ...(this.half ? { fk2: this.half } : {}), ...this.takes() });
    } catch {
      this.end('failed', true);
    }
  }

  /** Turns down a call that rings here. */
  decline(): void {
    if (this.state === 'incoming') this.end('decline', true);
  }

  /**
   * Stops a call that rings here, or was just answered here, as another device of the account
   * answered it first, or turned it down (`declined`). Nothing is said to the contact: that device did.
   */
  endedElsewhere(declined: boolean): void {
    if (this.outgoing || (this.state !== 'incoming' && this.state !== 'connecting')) return;
    this.end(declined ? 'decline' : 'hangup', true, true);
  }

  /** Ends the call from here. */
  hangUp(): void {
    if (this.state === 'ended') return;
    // Ours, not answered: to them, a call they missed.
    this.end(this.outgoing && this.state !== 'connecting' && this.state !== 'connected' ? 'missed' : 'hangup', true);
  }

  /** What the contact's phone said about this call. */
  receive(signal: CallSignal): void {
    if (signal.id !== this.id || this.state === 'ended') return;
    if (signal.kind === 'ringing' && this.state === 'calling') {
      this.ringingAt = Date.now();
      this.set('ringing');
      this.wait(RING_MS, 'missed', true);
    } else if (signal.kind === 'answer' && this.outgoing && (this.state === 'calling' || this.state === 'ringing')) {
      if (signal.reoffer) this.theyChange = true;
      if (signal.rec) this.theyTakeRecording = true;
      if (signal.sav) this.theyTakeSaving = true;
      if (signal.scr) this.theyTakeScreen = true;
      if (signal.tap) this.theyTakeTape = true;
      if (signal.pic) this.theyTakeCheck = true;
      this.answeredAt = Date.now();
      this.set('connecting');
      this.wait(CONNECT_MS, 'failed', true);
      // Their half of the frame key, answering ours: each side's frames are encrypted once more,
      // set before their description is, so no frame goes, or comes, before.
      if (this.half && signal.fk2) this.keys = frameKeys(this.id, this.half, signal.fk2, true);
      // No half in their answer: their Erevos is from before; WebRTC's own encryption alone.
      else this.half = '';
      const connection = this.connection;
      if (!connection) return;
      const take = () => connection.setRemoteDescription({ type: 'answer', sdp: remoteSdp(signal.sdp, this.nearOnly) });
      // With no keys their description is set at once, as before.
      (this.keys ? this.seal(connection).then(take) : take())
        .then(() => this.seal(connection))
        .then(() => {
          this.described = true;
          this.addCandidates([]);
        })
        .catch(() => this.end('failed', true));
    } else if (signal.kind === 'end') {
      this.end(signal.reason, false);
    } else if (signal.kind === 'reoffer' && this.theyChange) {
      // The same that came twice, through the account's phone and straight: taken once.
      if (signal.sdp === this.lastChange) return;
      this.lastChange = signal.sdp;
      this.videoAsked(signal.sdp, true, signal.scr === true);
    } else if (signal.kind === 'reanswer') {
      this.reanswered?.(signal.sdp ?? null);
    } else if (signal.kind === 'recording' && this.theyRecord !== signal.on) {
      this.theyRecord = signal.on;
      this.changed();
    } else if (signal.kind === 'saving' && this.theySave !== signal.on) {
      this.theySave = signal.on;
      this.setPictures();
      this.changed();
    } else if (signal.kind === 'screen' && this.theyTakeScreen && signal.n > this.heardScreen) {
      this.heardScreen = signal.n;
      this.theirScreen(signal.on, signal.covered === true, signal.arrow === true, signal.help === true);
    } else if (signal.kind === 'helpask' || signal.kind === 'helping' || signal.kind === 'act') {
      if (this.theyTakeScreen && this.state === 'connected') this.help.receive(signal);
    } else if (signal.kind === 'tape' || signal.kind === 'tapeok') {
      if (this.options.frames) this.recording.receive(signal);
    } else if (signal.kind === 'check') {
      if (this.options.frames) this.check.receive(signal);
    } else if (signal.kind === 'point' && this.sharing === 'on' && signal.n > this.heardPoint) {
      this.heardPoint = signal.n;
      const screens = this.options.rtc.screen;
      // Nothing to point at while Erevos itself is in front.
      if (screens && !screens.covered()) screens.point(signal.x, signal.y);
    }
  }

  /** Their addresses that came apart from their description, tried once it is set. */
  addCandidates(candidates: { candidate: string; sdpMid: string }[]): void {
    this.candidates.push(...candidates);
    const connection = this.connection;
    if (!this.described || !connection?.addIceCandidate || this.state === 'ended') return;
    for (const candidate of this.candidates.splice(0)) if (candidateFits(candidate, this.nearOnly)) connection.addIceCandidate(candidate).catch(() => undefined);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.local?.getAudioTracks().forEach((track) => (track.enabled = !muted));
    this.changed();
  }

  setCameraOff(off: boolean): void {
    // No camera to turn on: one answered with voice only is turned on by turnCameraOn.
    if (!off && !this.hasCamera) return;
    this.cameraOff = off;
    // While our screen is shown in its place it stays off, and comes back as chosen here.
    this.local?.getVideoTracks().forEach((track) => (track.enabled = !off && !this.screen));
    // Its size, should it have changed while it was off.
    this.setPictures();
    this.changed();
  }

  /** The quality of our picture as chosen here. */
  get pictureQuality(): PictureQuality {
    return this.chosen;
  }

  /** Whether 1080p can go now: only while the call goes straight. */
  get canHigh(): boolean {
    return this.nearOnly || this.seenStraight;
  }

  /** Whether they asked us for less data, so our picture goes small whatever is chosen here. */
  get theyWantLess(): boolean {
    return this.theySave;
  }

  /** Whether LOW makes their picture small too: their Erevos takes word of it. */
  get lowBothWays(): boolean {
    return this.theyTakeSaving;
  }

  /** Changes the quality of our picture, with no new description of the call; LOW asks them for less too, where their Erevos takes it. */
  choosePicture(quality: PictureQuality): void {
    if (this.state === 'ended' || quality === this.chosen) return;
    const saved = this.chosen === 'low';
    this.chosen = quality;
    this.setPictures();
    if (this.theyTakeSaving && saved !== (quality === 'low')) this.saySaving();
    this.changed();
  }

  // Our wish for less data as it is now, said again until it goes: one lost would leave their picture
  // small, or large, for the rest of the call.
  private saySaving() {
    if (this.savingAgain) clearTimeout(this.savingAgain);
    this.savingAgain = null;
    const on = this.chosen === 'low';
    this.options.events.send({ id: this.id, kind: 'saving', on }).catch(() => {
      if (this.state === 'ended' || this.savingAgain || on !== (this.chosen === 'low')) return;
      this.savingAgain = setTimeout(() => this.saySaving(), SAVE_AGAIN_MS);
    });
  }

  /** Front camera to back, or back; in a browser, the next camera there is. */
  switchCamera(): void {
    if (this.screen) return;
    void turnCamera(this.options.rtc, this.local, this.connection ? [this.connection] : [], () => this.state !== 'ended').then((turned) => {
      if (!turned) return;
      this.setPictures();
      this.changed();
      // The phone says which way it faces once it turned: its picture is mirrored only facing us.
      setTimeout(() => this.state !== 'ended' && this.changed(), 600);
    });
  }

  // A change of the call can be asked for now: where its way can, connected, nothing else being changed.
  private get changeable(): boolean {
    return this.theyChange && this.state === 'connected' && !this.addingVideo && !this.taking && this.videoOffer === null && !this.settled && this.sharing === 'no' && !this.screenBusy;
  }

  /** Whether video can be added to this voice call from here: once it is connected, where its way of calling can. */
  get canAddVideo(): boolean {
    return !this.video && this.changeable && !this.theyShare;
  }

  /** Whether our camera can be turned on in a video call answered without it. */
  get canTurnCameraOn(): boolean {
    if (!this.video || this.hasCamera || this.state !== 'connected' || this.addingVideo || this.sharing !== 'no' || this.screenBusy) return false;
    return !!this.idle || (this.changeable && !this.options.events.addsOnly);
  }

  /** Whether they ask to add video to this voice call, waiting for acceptVideo or declineVideo. */
  get askingVideo(): boolean {
    return this.videoOffer !== null;
  }

  /** Turns the camera on in a voice call, and asks them to take its video and send theirs; in a
   *  video call answered without the camera, turns it on (turnCameraOn). */
  async addVideo(): Promise<void> {
    const connection = this.connection;
    if (!connection || !(this.canAddVideo || (this.canTurnCameraOn && !this.idle))) return;
    this.addingVideo = true;
    this.changed();
    let camera: { track: Track; sender: unknown; again?: Sender } | null = null;
    let offered = false;
    try {
      camera = await this.camera(connection);
      await connection.setLocalDescription(await connection.createOffer());
      offered = true;
      await this.seal(connection);
      const sdp = this.sent(await this.ourSdp(connection));
      const answer = await this.changeMedia(sdp);
      if ((this.state as CallState) === 'ended') return;
      await connection.setRemoteDescription({ type: 'answer', sdp: remoteSdp(answer, this.nearOnly) });
      await this.seal(connection);
      this.video = true;
      this.cameraOff = false;
    } catch {
      // They would not, or it did not go: the call goes on as it was.
      if ((this.state as CallState) !== 'ended') await this.takeBack(connection, camera, offered);
    } finally {
      this.addingVideo = false;
      this.changed();
    }
  }

  /**
   * Turns our camera on in a video call answered without it: at once where the answer kept video
   * both ways (CallEvents.bothWays), else as a new description of the call, which their phone takes
   * without asking, as it sends its own picture already.
   */
  async turnCameraOn(): Promise<void> {
    if (!this.canTurnCameraOn) return;
    const idle = this.idle;
    if (!idle) return this.addVideo();
    this.idle = null;
    this.addingVideo = true;
    this.changed();
    let track: Track | undefined;
    try {
      const camera = await this.options.rtc.media({ audio: false, video: true });
      camera.getAudioTracks().forEach((t) => t.stop());
      track = camera.getVideoTracks()[0];
      if (!track || !idle.replaceTrack) throw new Error('No camera.');
      if ((this.state as CallState) === 'ended') throw new Error(t('The call ended.'));
      await idle.replaceTrack(track);
      void capVideo(idle, track, !this.nearOnly);
      if ((this.state as CallState) === 'ended') throw new Error(t('The call ended.'));
      this.local?.addTrack?.(track);
      this.cameraOff = false;
      this.setPictures();
      void this.countCameras();
    } catch {
      track?.stop();
      this.idle = idle;
    } finally {
      this.addingVideo = false;
      this.changed();
    }
  }

  /**
   * Their new description of the call, while it goes on. In a voice call it asks to add video, and
   * waits ASK_MS for acceptVideo or declineVideo; in a video call it is taken at once, as their
   * camera turned on. `ask` false: taken at once in either (Matrix's calls, which have no no).
   * `screen`: it adds their screen, only to be seen, so nothing of ours turns on: taken at once.
   */
  videoAsked(sdp: string, ask = true, screen = false): void {
    // Where media can only be added (XMPP's), more of it in a video call is not taken.
    const more = this.video && !!this.options.events.addsOnly;
    // Pictures other than VP8, while the frames are encrypted once more: they could not be read.
    const unfit = this.keys !== null && !videoIsVp8(sdp);
    if (more || unfit || (this.sharing !== 'no' && (screen || !this.video)) || this.screenBusy || this.state !== 'connected' || this.addingVideo || this.taking || this.videoOffer !== null || this.settled) {
      this.answerChange(null).catch(() => undefined);
      return;
    }
    if (this.video || !ask || screen) {
      void this.takeChange(sdp, screen);
      return;
    }
    this.videoOffer = sdp;
    this.askTimer = setTimeout(() => this.declineVideo(), ASK_MS);
    this.changed();
  }

  /** Yes to their video: our camera goes on too. */
  async acceptVideo(): Promise<void> {
    const connection = this.connection;
    const offer = this.videoOffer;
    if (!connection || offer === null) return;
    this.stopAsking();
    this.taking = true;
    this.changed();
    let camera: { track: Track; sender: unknown; again?: Sender } | null = null;
    try {
      camera = await this.camera(connection);
      await connection.setRemoteDescription({ type: 'offer', sdp: remoteSdp(offer, this.nearOnly) });
      await connection.setLocalDescription(await connection.createAnswer());
      await this.seal(connection);
      const sdp = await this.ourSdp(connection);
      if ((this.state as CallState) === 'ended') return;
      await this.answerChange(sdp);
      this.video = true;
      this.cameraOff = false;
    } catch {
      if (camera) this.dropCamera(connection, camera);
      this.answerChange(null).catch(() => undefined);
      // Their offer was taken, but no answer went: nothing more can be added.
      this.settled = true;
    } finally {
      this.taking = false;
      this.changed();
    }
  }

  /** No to their video: the call goes on as a voice call. */
  declineVideo(): void {
    if (this.videoOffer === null) return;
    this.stopAsking();
    this.answerChange(null).catch(() => undefined);
    this.changed();
  }

  private stopAsking(): void {
    this.videoOffer = null;
    if (this.askTimer) clearTimeout(this.askTimer);
    this.askTimer = null;
  }

  // Their answer to our new description: the call's way's (XMPP's content-add, Matrix's
  // negotiate), or Erevos's own signals, waiting ADD_MS for theirs.
  private changeMedia(sdp: string, screen = false): Promise<string> {
    const add = this.options.events.addMedia;
    if (add) return add(this.id, sdp);
    return new Promise((resolve, reject) => {
      const done = (answer: string | null) => {
        clearTimeout(timer);
        if (this.reanswered === done) this.reanswered = null;
        if (answer) resolve(answer);
        else reject(new Error('They did not take it.'));
      };
      const timer = setTimeout(() => done(null), ADD_MS);
      this.reanswered = done;
      this.options.events.send({ id: this.id, kind: 'reoffer', sdp, ...(screen ? { scr: true as const } : {}) }).catch(() => done(null));
    });
  }

  // Our answer to their new description, or with null our no.
  private answerChange(sdp: string | null): Promise<void> {
    const answer = this.options.events.answerMedia;
    if (answer) return answer(this.id, sdp);
    return this.options.events.send(sdp === null ? { id: this.id, kind: 'reanswer' } : { id: this.id, kind: 'reanswer', sdp });
  }

  // Their new description taken as it is, with nothing of ours added: their camera turned on in a
  // video call, or (Matrix's) whatever they changed, their picture added to a voice call too.
  private async takeChange(offer: string, screen = false): Promise<void> {
    const connection = this.connection;
    if (!connection) return;
    this.taking = true;
    try {
      await connection.setRemoteDescription({ type: 'offer', sdp: remoteSdp(offer, this.nearOnly) });
      await connection.setLocalDescription(await connection.createAnswer());
      await this.seal(connection);
      const sdp = await this.ourSdp(connection);
      if ((this.state as CallState) === 'ended') return;
      await this.answerChange(sdp);
      if (screen) {
        // Their screen: seen, and the call stays what it was. Whether it is covered comes with their next word.
        this.theirScreen(true, this.theyCovered, this.theyTakePoints, this.help.mayAsk);
        return;
      }
      // Their picture, added to a voice call: it shows, and our camera stays off until turned on.
      if (!this.video && /^m=video /m.test(offer)) {
        this.video = true;
        this.cameraOff = true;
      }
    } catch {
      if ((this.state as CallState) !== 'ended') {
        this.settled = true;
        this.answerChange(null).catch(() => undefined);
      }
    } finally {
      this.taking = false;
      this.changed();
    }
  }

  // The camera's track, in the stream of the call's sound and on its way to them.
  private async camera(connection: Connection): Promise<{ track: Track; sender: unknown; again?: Sender }> {
    const camera = await this.options.rtc.media({ audio: false, video: true });
    camera.getAudioTracks().forEach((track) => track.stop());
    const [track] = camera.getVideoTracks();
    if (!track) throw new Error('No camera.');
    if ((this.state as CallState) === 'ended') {
      track.stop();
      throw new Error(t('The call ended.'));
    }
    const local = this.local ?? camera;
    if (local !== camera) local.addTrack?.(track);
    let sender: unknown;
    const spare = this.spare;
    if (spare?.replaceTrack) {
      this.spare = null;
      await spare.replaceTrack(track);
      sender = spare;
    } else sender = connection.addTrack(track, local);
    void capVideo(sender, track, !this.nearOnly);
    this.setPictures();
    void this.countCameras();
    // Its sender gets our frame key before a picture of it goes.
    await this.seal(connection);
    return { track, sender, ...(spare && sender === spare ? { again: spare } : {}) };
  }

  private dropCamera(connection: Connection, camera: { track: Track; sender: unknown; again?: Sender }): void {
    try {
      // What sent a screen before is kept for the next picture, as it was.
      if (camera.again) {
        this.spare = camera.again;
        void camera.again.replaceTrack?.(null).catch(() => undefined);
      } else connection.removeTrack?.(camera.sender);
    } catch {
      // Gone with the connection.
    }
    this.local?.removeTrack?.(camera.track);
    camera.track.stop();
  }

  // Back to the voice call as it was: our offer taken back, the camera off.
  private async takeBack(connection: Connection, camera: { track: Track; sender: unknown; again?: Sender } | null, offered: boolean): Promise<void> {
    if (offered) {
      try {
        await connection.setLocalDescription({ type: 'rollback', sdp: '' });
      } catch {
        this.settled = true;
      }
    }
    if (camera) this.dropCamera(connection, camera);
  }

  // XMPP's: the answer still says video goes both ways, with nothing of ours on it until the camera is on.
  private keepBothWays(connection: Connection): void {
    const idle = connection.getTransceivers?.().find((t) => t.receiver.track?.kind === 'video' && !t.sender.track);
    if (!idle) return;
    try {
      idle.direction = 'sendrecv';
      this.idle = idle.sender;
    } catch {
      // As it came: their picture only.
    }
  }

  private async countCameras(): Promise<void> {
    const count = await cameraCount(this.options.rtc);
    if (count === this.cameras || this.state === 'ended') return;
    this.cameras = count;
    this.changed();
  }

  private async dial(): Promise<void> {
    this.wait(RING_MS, 'missed', true);
    try {
      // Our half of a frame key goes with the offer, where this side can (lib/call-frames.ts).
      if (this.framesCan()) this.half = newFrameHalf();
      const connection = await this.connect(this.video);
      await connection.setLocalDescription(await connection.createOffer());
      const sdp = this.sent(await this.ourSdp(connection));
      if (this.state === 'ended') return;
      await this.options.events.send({ id: this.id, kind: 'offer', video: this.video, sdp, at: callNow(), reoffer: true, ...(this.half ? { fk2: this.half } : {}), ...this.takes() });
      // Gone: their phone may ring for it until it is OFFER_FRESH_MS old (calls.ts), so this waits
      // that long for it to say so, unless it said so already, or answered.
      if (this.state === 'calling') this.wait(OFFER_FRESH_MS + RINGING_BACK_MS, 'missed', true);
    } catch {
      this.end('failed', true);
    }
  }

  // The microphone, and the camera when `camera`, and the connection carrying them.
  private async connect(camera: boolean): Promise<Connection> {
    // Straight over the internet, with a call relay or not: which helper servers answer is asked
    // meanwhile, a reserve only when those before it do not (answeringHelpers).
    const asked = this.options.open ? answeringHelpers(this.options.rtc, this.options.open) : null;
    const local = await this.options.rtc.media({ audio: true, video: camera });
    if (this.state === 'ended') {
      local.getTracks().forEach((track) => track.stop());
      throw new Error(t('The call ended.'));
    }
    this.local = local;
    if (camera) void this.countCameras();
    const helpers = await asked;
    if ((this.state as CallState) === 'ended') throw new Error(t('The call ended.'));
    const connection = this.options.rtc.connect(connectionConfig(this.options.relay, helpers));
    this.connection = connection;
    local.getTracks().forEach((track) => void capVideo(connection.addTrack(track, local), track, !this.nearOnly));
    connection.addEventListener('track', ({ streams, track }) => {
      // Their video, added to a voice call, comes in the stream of its sound: shown anew all the same.
      if (streams[0]) {
        this.remote = theirStream(this.remote, streams[0], track);
        this.changed();
      } else if (track && this.remote && !this.remote.getTracks().includes(track)) {
        // One said with no stream of its own (from an answer that kept video both ways): with their sound's.
        this.remote.addTrack?.(track);
        this.changed();
      }
    });
    connection.addEventListener('connectionstatechange', () => this.connectionChanged(connection.connectionState));
    this.changed();
    return connection;
  }

  private connectionChanged(state: string) {
    if (this.state === 'ended') return;
    if (state === 'connected') {
      this.stopWaiting();
      if (!this.connectedAt) this.connectedAt = Date.now();
      this.watchRecording();
      this.watchWay();
      this.set('connected');
      // Answered with the camera: their phone is asked to take its video now.
      if (this.videoWanted) {
        this.videoWanted = false;
        if (this.canAddVideo) void this.addVideo();
      }
    } else if (state === 'disconnected' && this.state === 'connected') {
      // Wi-Fi to mobile data, a tunnel: give it a moment to come back, by whichever way.
      if (this.wayTimer) this.goesStraight(false);
      this.wait(RECONNECT_MS, 'failed', true);
    } else if (state === 'failed') {
      this.end('failed', true);
    }
  }

  private end(reason: CallEnd, byUs: boolean, elsewhere = false): void {
    if (this.state === 'ended') return;
    // Through the call relay and never connected: its credentials kept are asked for anew next time.
    if (reason === 'failed' && this.options.relay && !this.connectedAt) forgetCallRelays();
    this.stopWaiting();
    this.stopAsking();
    this.dropScreen();
    // Before the connection goes: what was recorded of it is kept.
    this.recording.drop();
    this.check.drop();
    this.ended = { reason, byUs, ...(elsewhere ? { elsewhere } : {}) };
    this.state = 'ended';
    this.keys?.send.fill(0);
    this.keys?.receive.fill(0);
    this.local?.getTracks().forEach((track) => track.stop());
    try {
      this.connection?.close();
    } catch {
      // Closed already.
    }
    if (current === this) current = null;
    this.stopWatching?.();
    this.stopWatching = null;
    if (this.recordingAgain) clearInterval(this.recordingAgain);
    this.recordingAgain = null;
    if (this.wayTimer) clearInterval(this.wayTimer);
    this.wayTimer = null;
    if (this.savingAgain) clearTimeout(this.savingAgain);
    this.savingAgain = null;
    // Our new description waits no more.
    this.reanswered?.(null);
    if (byUs && !elsewhere) this.say({ id: this.id, kind: 'end', reason });
    this.changed();
  }

  // A call that may go straight over the internet: once connected, our picture is let be clearer while
  // the call goes straight, and held as through the relay while it does not, or cannot be told. WebRTC
  // may change the way in the middle of a call without a word, so it is looked at again and again.
  private watchWay() {
    if (!this.options.open) return;
    void this.lookAtWay();
    this.wayTimer ??= setInterval(() => void this.lookAtWay(), WAY_EVERY_MS);
  }

  private async lookAtWay(): Promise<void> {
    if (this.lookingAtWay || (!this.hasCamera && !this.screen)) return;
    this.lookingAtWay = true;
    try {
      const report = await soon(this.stats(), WAY_WAIT_MS, null);
      if ((this.state as CallState) === 'ended') return;
      // Dropped while it was asked: what it said is of the way before.
      this.goesStraight(report !== null && this.connection?.connectionState === 'connected' && wayIsStraight(report));
    } finally {
      this.lookingAtWay = false;
    }
  }

  private goesStraight(straight: boolean) {
    const changed = straight !== this.seenStraight;
    this.seenStraight = straight;
    this.setPictures();
    if (changed) this.changed();
  }

  // Our picture as it should go now: by what was chosen here, what they asked, and the way the call
  // goes. Asked for again as any of them changes; what is so already is left alone.
  private setPictures() {
    if (this.state === 'ended') return;
    const low = this.chosen === 'low' || this.theySave;
    const high = !low && this.chosen === 'high' && this.canHigh;
    const most = low ? LOW_VIDEO_BITRATE : high ? HIGH_VIDEO_BITRATE : this.nearOnly ? Infinity : this.seenStraight ? STRAIGHT_VIDEO_BITRATE : RELAY_VIDEO_BITRATE;
    for (const sender of this.connection?.getSenders?.() ?? []) if (sender.track?.kind === 'video') void holdVideo(sender, most, low ? 2 : 1);
    // A camera that is off is not asked: a new size would turn it on.
    if (!this.cameraOff && !this.screen) this.local?.getVideoTracks().forEach((track) => sizeCamera(track, high ? 1080 : 720));
  }

  // Erevos's own calls say they take word of the other's screen being recorded, of their wish for
  // less data, of their screen being shown, of the call's own recording, and of a check by pictures; XMPP's and Matrix's cannot.
  private takes(): { rec?: true; sav?: true; scr?: true; tap?: true; pic?: true } {
    return this.options.frames ? { rec: true, sav: true, scr: true, tap: true, pic: true } : {};
  }

  // Once connected, Erevos's own call watches whether this phone's screen is being recorded, where
  // it can tell, and says so to them as it changes, if their phone takes it. Their screen says it;
  // ours does too, so the owner knows they were told.
  private watchRecording() {
    if (this.stopWatching || !this.options.frames || !this.options.rtc.recording) return;
    this.stopWatching = this.options.rtc.recording((recorded) => {
      this.recorded = recorded;
      this.tellRecording();
    });
  }

  // While our own screen is shown in the call Android says it is recorded, which is only that: not
  // told. One that began before stays told, and one still on a moment after is told then.
  private tellRecording() {
    const recorded = this.recorded;
    if (this.state === 'ended' || recorded === this.weRecord) return;
    if (recorded && (this.sharing !== 'no' || this.settling)) return;
    this.weRecord = recorded;
    if (this.recordingAgain) clearInterval(this.recordingAgain);
    this.recordingAgain = null;
    if (this.theyTakeRecording) {
      const say = () => this.say({ id: this.id, kind: 'recording', on: recorded });
      say();
      if (recorded) this.recordingAgain = setInterval(say, RECORDING_AGAIN_MS);
    }
    this.changed();
  }

  // What takes this call's sound: Erevos's own, with somewhere to keep it, on a phone or computer that can.
  private tapeHand(): TapeHand | undefined {
    if (!this.options.frames || !this.options.events.keep || !this.connection) return undefined;
    try {
      return this.options.rtc.tape?.(this.connection) ?? undefined;
    } catch {
      return undefined;
    }
  }

  /** Whether our screen could be shown in this call: this device can, and theirs takes it. */
  get canShareScreen(): boolean {
    if (!this.screens || !this.theyTakeScreen || this.state !== 'connected' || this.sharing !== 'no' || this.screenBusy || this.theyShare) return false;
    return (!!this.pictureSender() && !this.addingVideo && !this.taking && this.videoOffer === null) || this.changeable;
  }

  /** Whether this device could show its screen, but their Erevos is too old to take it. */
  get screenTooOld(): boolean {
    return !!this.screens && this.state === 'connected' && !this.theyTakeScreen;
  }

  private get screens(): Screens | null {
    const screens = this.options.frames ? this.options.rtc.screen : undefined;
    try {
      return screens?.can() ? screens : null;
    } catch {
      return null;
    }
  }

  // What sends our camera, or sent a picture of ours before.
  private pictureSender(): Sender | null {
    const camera = this.local?.getVideoTracks()[0];
    const sender = camera ? this.connection?.getSenders?.().find((s) => s.track === camera || (!!s.track && s.track.id !== undefined && s.track.id === camera.id)) : this.spare;
    return sender?.replaceTrack ? sender : null;
  }

  private idles(sender: unknown): sender is Sender {
    return !!sender && typeof sender === 'object' && typeof (sender as Sender).replaceTrack === 'function' && !(sender as Sender).track;
  }

  /**
   * Shows this device's screen to them, once its owner says yes to the system's own question. Where
   * our camera's picture goes already, or went, the screen goes in its place, and the camera waits,
   * off; else the call is described anew with it, which their phone takes without asking. Their
   * camera is not touched, and nothing of theirs turns on.
   */
  async shareScreen(): Promise<void> {
    const screens = this.screens;
    const connection = this.connection;
    if (!screens || !connection || !this.canShareScreen) return;
    this.sharing = 'asking';
    this.screenBusy = true;
    this.shareEnded = null;
    this.stopAsked = null;
    this.changed();
    let why: ScreenEnd | null = null;
    try {
      let gone: ScreenEnd | null = null;
      let mine: OpenScreen | null = null;
      const open = await screens.open({
        ended: (end) => {
          gone = end;
          if (mine && this.screen?.open === mine) this.stopScreen(end);
        },
        changed: () => {
          if (mine && this.screen?.open === mine && this.sharing === 'on') this.sayScreen();
        },
      });
      mine = open;
      if (!open) why = 'refused';
      else if (gone || this.stopAsked || (this.state as CallState) !== 'connected' || this.theyShare) {
        open.close();
        why = gone ?? this.stopAsked ?? (this.theyShare ? 'theirs' : 'failed');
      } else {
        const sender = this.pictureSender();
        const camera = this.local?.getVideoTracks()[0] ?? null;
        if (camera) camera.enabled = false;
        this.screen = { open, sender, camera };
        if (sender) {
          if (!camera) this.spare = null;
          await sender.replaceTrack!(open.track);
        } else await this.offerScreen(connection, open.track);
        // Stopped, or the call over, while it was on its way.
        if ((this.state as CallState) === 'ended') return;
        if (this.stopAsked) why = this.stopAsked;
        else {
          this.sharing = 'on';
          this.sayScreen();
          this.screenAgain = setInterval(() => {
            this.sayScreen();
            void this.help.look();
          }, SCREEN_AGAIN_MS);
          void this.help.look();
          void this.lookAtWay();
          this.setPictures();
        }
      }
    } catch {
      why = this.stopAsked ?? 'failed';
    }
    if ((this.state as CallState) === 'ended') return;
    if (why) await this.putAway(why);
    this.screenBusy = false;
    this.changed();
  }

  /** Our screen is shown no more: the call goes on, our camera as it was before. */
  stopScreen(why: ScreenEnd = 'here'): void {
    if (this.sharing === 'no' || this.state === 'ended' || this.stopAsked) return;
    this.stopAsked = why;
    this.help.stop(why === 'locked' ? 'locked' : 'stopped');
    // At once, whatever still waits: nothing more of the screen is taken.
    this.screen?.open.close();
    // On its way to them: put away once their answer came, or did not.
    if (this.sharing === 'asking') {
      this.changed();
      return;
    }
    this.screenBusy = true;
    void this.putAway(why).then(() => {
      this.screenBusy = false;
      if (this.state !== 'ended') this.changed();
    });
  }

  // The screen as a new picture in the call: its description anew, taken there without asking.
  private async offerScreen(connection: Connection, track: Track): Promise<void> {
    let offered = false;
    let answered = false;
    try {
      connection.addTrack(track, this.local!);
      const sender = connection.getSenders?.().find((s) => s.track === track || (!!s.track && s.track.id !== undefined && s.track.id === track.id)) ?? null;
      if (this.screen) this.screen.sender = sender;
      void capVideo(sender, track, !this.nearOnly);
      // Its sender gets our frame key before a picture of it goes.
      await this.seal(connection);
      await connection.setLocalDescription(await connection.createOffer());
      offered = true;
      await this.seal(connection);
      const answer = await this.changeMedia(this.sent(await this.ourSdp(connection)), true);
      if ((this.state as CallState) === 'ended') return;
      await connection.setRemoteDescription({ type: 'answer', sdp: remoteSdp(answer, this.nearOnly) });
      answered = true;
      await this.seal(connection);
    } catch (error) {
      if ((this.state as CallState) === 'ended') return;
      const sender = this.screen?.sender ?? null;
      if (offered && !answered) {
        try {
          await connection.setLocalDescription({ type: 'rollback', sdp: '' });
        } catch {
          this.settled = true;
        }
      }
      if (!answered) {
        try {
          connection.removeTrack?.(sender);
        } catch {
          // Gone with the connection.
        }
        if (this.screen) this.screen.sender = null;
      }
      throw error;
    }
  }

  // What the screen took is put back: the camera on what sends it, or nothing on it until there is something.
  private async putAway(why: ScreenEnd): Promise<void> {
    const screen = this.screen;
    this.screen = null;
    this.sharing = 'no';
    this.shareEnded = why;
    if (this.screenAgain) clearInterval(this.screenAgain);
    this.screenAgain = null;
    screen?.open.close();
    // Whether they took it or not: their answer may be what was lost.
    if (screen) this.sayScreen();
    this.changed();
    const camera = screen?.camera && this.local?.getVideoTracks().includes(screen.camera) ? screen.camera : null;
    if (camera) camera.enabled = !this.cameraOff;
    await screen?.sender?.replaceTrack?.(camera).catch(() => undefined);
    if (this.idles(screen?.sender)) this.spare = screen.sender;
    this.stopAsked = null;
    this.setPictures();
    this.settle();
  }

  // The phone says a moment later that its screen is recorded no more: until then what it says is of our own sharing.
  private settle() {
    if (this.settling) clearTimeout(this.settling);
    this.settling = setTimeout(() => {
      this.settling = null;
      this.tellRecording();
    }, SCREEN_SETTLES_MS);
  }

  // The call is over: all of it goes, with nothing said.
  private dropScreen() {
    this.help.drop();
    this.screen?.open.close();
    this.screen = null;
    this.stopAsked ??= 'here';
    this.sharing = 'no';
    this.theyShare = false;
    this.spare = null;
    this.pointing = null;
    if (this.screenAgain) clearInterval(this.screenAgain);
    if (this.pointTimer) clearTimeout(this.pointTimer);
    if (this.settling) clearTimeout(this.settling);
    this.screenAgain = this.pointTimer = this.settling = null;
  }

  // How our screen is shown now, to them.
  private sayScreen() {
    const on = this.sharing === 'on';
    const screens = this.options.rtc.screen;
    this.say({ id: this.id, kind: 'screen', on, n: ++this.saidScreen, ...(on && screens?.covered() ? { covered: true as const } : {}), ...(on && screens?.arrow() ? { arrow: true as const } : {}), ...(on && this.help.may ? { help: true as const } : {}) });
  }

  private theirScreen(on: boolean, covered: boolean, arrow: boolean, help: boolean) {
    // Both at once: the caller's goes on, the other's stops, on both phones the same. One the system
    // still asks about here gives way to theirs.
    if (on && this.sharing !== 'no') {
      if (this.outgoing && this.screen) return;
      this.stopScreen('theirs');
    }
    const was = `${this.theyShare} ${this.theyCovered} ${this.theyTakePoints}`;
    this.theyShare = on;
    this.theyCovered = on && covered;
    this.theyTakePoints = on && arrow;
    const other = this.help.screen(on, help);
    if (other || was !== `${this.theyShare} ${this.theyCovered} ${this.theyTakePoints}`) this.changed();
  }

  /** Points at their screen, `x` across and `y` down it, 0 to 1: at most one in POINT_EVERY_MS goes, the last. */
  pointAt(x: number, y: number): void {
    if (!this.theyShare || !this.theyTakePoints || this.theyCovered || this.state !== 'connected') return;
    const part = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 10_000) / 10_000;
    this.pointing = { x: part(x), y: part(y) };
    if (this.pointTimer) return;
    const go = () => {
      const at = this.pointing;
      this.pointing = null;
      this.pointTimer = null;
      if (!at || !this.theyShare || this.theyCovered || this.state !== 'connected') return;
      this.say({ id: this.id, kind: 'point', ...at, n: ++this.saidPoints });
      this.pointTimer = setTimeout(go, POINT_EVERY_MS);
    };
    go();
  }

  /** Whether they are told when this phone's screen is being recorded: their Erevos takes it. */
  get toldOfRecording(): boolean {
    return this.theyTakeRecording;
  }

  // A signal whose loss only means the other phone finds out later (by its own timeout).
  private say(signal: CallSignal) {
    this.options.events.send(signal).catch(() => undefined);
  }

  private wait(ms: number, reason: CallEnd, byUs: boolean) {
    this.stopWaiting();
    this.timer = setTimeout(() => this.end(reason, byUs), ms);
  }

  private stopWaiting() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private set(state: CallState) {
    if (this.state === state || this.state === 'ended') return;
    this.state = state;
    this.changed();
  }

  private changed() {
    this.options.events.onChange(this);
  }
}
