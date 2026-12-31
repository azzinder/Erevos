// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { cameraCount, callNow, connectionConfig, CONNECT_MS, currentCall, candidateFits, capVideo, describedSdp, newCallId, otherCallOn, RECONNECT_MS, relayToAnswer, remoteSdp, RING_MS, turnCamera, type Connection, type Rtc, type Stream } from './call';
import { frameKeys, newFrameHalf, videoIsVp8, vp8Only, type FrameKeys } from './call-frames';
import type { GroupCallSignal } from './group-call-signal';
import type { CallRelay } from './relay';
import { t } from './i18n';

// A group's call, voice or video: a WebRTC connection between each two members in it (a mesh),
// each set up as a call with a contact is (lib/call.ts), with signals sent in the group's own
// end-to-end encrypted messages (lib/group-call-signal.ts). Each member's sound and picture go
// straight to each other member, encrypted between the two (DTLS-SRTP), through the call relay
// when there is one. Each phone sends its picture to every other one, which only a few phones'
// uplinks carry: with more than MAX_VIDEO in a video call, the pictures pause and the sound goes on.
//
// Whoever starts it is in it at once, and it rings on the others' phones. Whoever joins says so to
// the group, and each member already in it offers a connection to them: so two members never
// offer to each other, but for two joining at once, when the one with the lower identity's offer
// counts. A phone has one call at a time, a group's or a contact's.
//
// A video call can be joined with voice only: the camera is not opened, the others' pictures come,
// and ours does not go for the rest of the call, as a connection, once set up, is never changed.
//
// An XMPP private group's call is the same mesh, with Jingle for its signals (lib/xmpp-muji.ts).
//
// In Erevos's own groups each connection's frames are also encrypted once more, as a call with a
// contact's are (lib/call-frames.ts), with a key whose halves go in that connection's offer and
// answer, sealed in the group's encryption: post-quantum in a group that is (X-Wing, lib/groups.ts).
// A member whose Erevos is from before says no half, and that connection goes as before.

/** The most members in a group call: each sends its sound to each other one. */
export const MAX_GROUP_CALL = 8;
/** The most members in a video call whose pictures show: each sends its picture to each other one. */
export const MAX_VIDEO = 4;
/** How often a member in a call says it still is, milliseconds. */
export const HERE_EVERY = 60_000;

export type GroupCallState = 'incoming' | 'in' | 'ended';

export type CallPeer = {
  /** Their identity, hex. */
  identity: string;
  state: 'connecting' | 'connected';
  remote: Stream | null;
  /** Whether the frames between us are encrypted once more with the key agreed in the group (lib/call-frames.ts). */
  frames?: boolean;
};

export type GroupCallEvents = {
  /** Something about the call changed: its state, who is in it, mute. */
  onChange(call: GroupCall): void;
  /** Says something to the group about the call. Rejects when it could not be sent. */
  send(signal: GroupCallSignal): Promise<void>;
};

export type GroupCallOptions = {
  group: string;
  video: boolean;
  /** This phone's identity, hex. */
  me: string;
  /** The call relay, or null to connect directly on the same network. */
  relay: CallRelay | null;
  /** Answers through the call relay too, whether or not the offer has an address of one: an XMPP
   *  app's offer tells its addresses after it (lib/xmpp-muji.ts). */
  relayAlways?: boolean;
  /** Joined without the camera, each connection still says video goes both ways, as other XMPP
   *  apps expect (lib/xmpp-muji.ts); else only theirs comes. */
  bothWays?: boolean;
  rtc: Rtc;
  events: GroupCallEvents;
  /** Erevos's own group: offers and answers carry the halves of each connection's frame key (lib/call-frames.ts). */
  frames?: boolean;
};

type Candidate = { candidate: string; sdpMid: string };

type Peer = CallPeer & {
  connection: Connection;
  /** We offered: their answer is still to come, or came. */
  offered: boolean;
  answered: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  /** Their description is set: addresses that come apart from it are tried at once. */
  described: boolean;
  /** Their addresses that came before their description was set. */
  candidates: Candidate[];
  /** With no call relay: our description says only our addresses on this network. */
  direct: boolean;
  /** Our half of the connection's frame key, said in our offer or answer: '' with none. */
  half: string;
  /** The connection's frame keys, once both halves are known (lib/call-frames.ts). */
  keys: FrameKeys | null;
};

let current: GroupCall | null = null;

/** The group call on this phone, if any. */
export function currentGroupCall(): GroupCall | null {
  return current && current.state !== 'ended' ? current : null;
}

export class GroupCall {
  readonly id: string;
  readonly group: string;
  /** Who started it, hex: empty for this phone. */
  readonly startedBy: string;
  readonly video: boolean;
  state: GroupCallState;
  /** Why it ended: hung up here, or it rang here without an answer, was turned down, or was
   *  answered on another device of the account. */
  ended: 'hangup' | 'missed' | 'decline' | 'failed' | 'elsewhere' | null = null;
  /** Why it could not be joined, when it was not the microphone. */
  problem = '';
  local: Stream | null = null;
  muted = false;
  cameraOff = false;
  /** How many cameras the phone or computer has, once one was opened; 0 while not known. */
  cameras = 0;
  /** When this phone joined, milliseconds, or 0. */
  joinedAt = 0;
  private readonly peerMap = new Map<string, Peer>();
  // Addresses of members whose connection is not there yet.
  private readonly early = new Map<string, Candidate[]>();
  private readonly options: GroupCallOptions;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private here: ReturnType<typeof setInterval> | null = null;
  /** Our screen is being recorded now, as this phone tells (lib/screen-recording.ts). */
  weRecord = false;
  // The members whose screen is being recorded, as their phones said; and what stops watching ours.
  private readonly recording = new Set<string>();
  private stopWatching: (() => void) | null = null;
  /** Our hand is up (raiseHand). */
  handUp = false;
  // The members whose hand is up, in the order they raised it as heard here.
  private readonly hands = new Set<string>();

  private constructor(id: string, startedBy: string, state: GroupCallState, options: GroupCallOptions) {
    this.id = id;
    this.group = options.group;
    this.startedBy = startedBy;
    this.video = options.video;
    this.state = state;
    this.options = options;
  }

  /** Starts a call in the group. Throws if a call is already in progress. */
  static async start(options: GroupCallOptions): Promise<GroupCall> {
    busy();
    const call = new GroupCall(newCallId(), '', 'incoming', options);
    current = call;
    await call.enter({ id: call.id, kind: 'start', at: callNow(), video: call.video });
    return call;
  }

  /** Joins a call going on in the group, without its ringing here. Throws if a call is already in progress. */
  static async join(id: string, startedBy: string, options: GroupCallOptions): Promise<GroupCall> {
    busy();
    const call = new GroupCall(id, startedBy, 'incoming', options);
    current = call;
    await call.enter({ id, kind: 'join' });
    return call;
  }

  /** A call someone started that rings here. Null if a call is already in progress. */
  static incoming(id: string, startedBy: string, options: GroupCallOptions): GroupCall | null {
    if (currentCall() || currentGroupCall() || otherCallOn()) return null;
    const call = new GroupCall(id, startedBy, 'incoming', options);
    current = call;
    call.timer = setTimeout(() => call.end('missed'), RING_MS);
    return call;
  }

  /** Who else is in the call with this phone. */
  peers(): CallPeer[] {
    return [...this.peerMap.values()].map(({ identity, state, remote, frames }) => ({ identity, state, remote, frames }));
  }

  /** The members in the call whose screen is being recorded now, as their phones said (lib/screen-recording.ts). */
  recorders(): string[] {
    return [...this.recording].filter((identity) => this.peerMap.has(identity));
  }

  /** The members in the call whose hand is up, the first to raise it first. */
  raised(): string[] {
    return [...this.hands].filter((identity) => this.peerMap.has(identity));
  }

  /** Whether a hand can be raised: in Erevos's own groups, whose signals carry it. */
  get canRaise(): boolean {
    return this.options.frames === true;
  }

  /** Raises our hand, or lowers it: said to the group at once, inside its encryption, and it changes nothing else of the call. */
  raiseHand(up: boolean): void {
    if (this.state !== 'in' || !this.canRaise || up === this.handUp) return;
    this.handUp = up;
    this.sayHere();
    this.changed();
  }

  /** Whether every connection of the call has its frames encrypted once more: false with any that has not, null with none yet. */
  get framesAll(): boolean | null {
    if (!this.options.frames || this.peerMap.size === 0) return null;
    return [...this.peerMap.values()].every((peer) => peer.frames === true);
  }

  /**
   * Whether the call is post-quantum in a group that is (`group`) or is not: every connection's frames
   * are encrypted with keys said in the group, so the call is as the group. Null while that is not
   * known: of the group, or with nobody else in yet, or not connected.
   */
  postQuantumIn(group: boolean | undefined): boolean | null {
    if (group === undefined) return null;
    if (!group) return false;
    const peers = [...this.peerMap.values()];
    if (peers.some((peer) => peer.state === 'connected' && peer.frames !== true)) return false;
    return peers.length > 0 && peers.every((peer) => peer.frames === true) ? true : null;
  }

  /** Whether our camera's picture goes to the others: not in a video call joined with voice only. */
  get hasCamera(): boolean {
    return (this.local?.getVideoTracks().length ?? 0) > 0;
  }

  /** Answers the call that rings here: in a video call with the camera (`video`), or with voice only. */
  async answer(video = this.video): Promise<void> {
    if (this.state !== 'incoming') return;
    this.stopRinging();
    await this.enter({ id: this.id, kind: 'join' }, video).catch(() => undefined);
  }

  /** Turns down the call that rings here. */
  decline(): void {
    if (this.state === 'incoming') this.end('decline');
  }

  /** Leaves the call. */
  hangUp(): void {
    if (this.state === 'ended') return;
    if (this.state === 'in') this.say({ id: this.id, kind: 'leave' });
    this.end(this.state === 'in' ? 'hangup' : 'decline');
  }

  /** Nobody is in the call any more, while it rang here. */
  missed(): void {
    if (this.state === 'incoming') this.end('missed');
  }

  /** Another device of the account answered the call that rings here. */
  endedElsewhere(): void {
    if (this.state === 'incoming') this.end('elsewhere');
  }

  /** A member's addresses that came apart from their description, tried once it is set. */
  addCandidates(from: string, candidates: Candidate[]): void {
    if (this.state === 'ended' || !candidates.length) return;
    const peer = this.peerMap.get(from);
    if (!peer) {
      this.early.set(from, [...(this.early.get(from) ?? []), ...candidates]);
      return;
    }
    peer.candidates.push(...candidates);
    if (peer.described) this.tryCandidates(peer);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.local?.getAudioTracks().forEach((track) => (track.enabled = !muted));
    this.changed();
  }

  setCameraOff(off: boolean): void {
    this.cameraOff = off;
    this.changed();
  }

  /** Front camera to back, or back; in a browser, the next camera there is, to each member. */
  switchCamera(): void {
    const connections = [...this.peerMap.values()].map((peer) => peer.connection);
    void turnCamera(this.options.rtc, this.local, connections, () => this.state !== 'ended').then((turned) => {
      if (!turned) return;
      this.changed();
      // The phone says which way it faces once it turned: its picture is mirrored only facing us.
      setTimeout(() => this.state !== 'ended' && this.changed(), 600);
    });
  }

  /** A video call with too many in it for pictures: only the sound goes on. */
  get videoPaused(): boolean {
    return this.video && this.peerMap.size + 1 > MAX_VIDEO;
  }

  /** What a member said about this call. */
  receive(from: string, signal: GroupCallSignal): void {
    if (signal.id !== this.id || this.state !== 'in' || from === this.options.me) return;
    switch (signal.kind) {
      case 'join':
        if (!this.peerMap.has(from) && this.peerMap.size < MAX_GROUP_CALL - 1) void this.offer(from);
        break;
      case 'offer': {
        const ours = this.peerMap.get(from);
        // Both offered, as both joined at once: the offer of the lower identity counts.
        if (ours?.offered && !ours.answered && this.options.me < from) return;
        if (ours) this.drop(from);
        if (this.peerMap.size >= MAX_GROUP_CALL - 1) return;
        void this.answerOffer(from, signal.sdp, signal.fk2 ?? '');
        break;
      }
      case 'answer': {
        const peer = this.peerMap.get(from);
        if (!peer?.offered || peer.answered) return;
        peer.answered = true;
        // Their half answers ours: the frames are encrypted once more, set before their description is.
        if (peer.half && signal.fk2) peer.keys = frameKeys(this.pairId(this.options.me, from), peer.half, signal.fk2, true);
        else peer.half = '';
        const connection = peer.connection;
        const take = () => connection.setRemoteDescription({ type: 'answer', sdp: remoteSdp(signal.sdp, peer.direct) });
        // With no keys their description is set at once, as before.
        (peer.keys ? this.seal(peer).then(take) : take())
          .then(() => this.seal(peer))
          .then(() => this.described(peer))
          .catch(() => this.drop(from));
        break;
      }
      case 'leave':
        this.recording.delete(from);
        this.hands.delete(from);
        this.drop(from);
        break;
      case 'here':
        if ((signal.rec === true) !== this.recording.has(from)) {
          if (signal.rec) this.recording.add(from);
          else this.recording.delete(from);
          this.changed();
        }
        if ((signal.hand === true) !== this.hands.has(from)) {
          if (signal.hand) this.hands.add(from);
          else this.hands.delete(from);
          this.changed();
        }
        break;
      default:
        break;
    }
  }

  // Still in the call, said to the group; with `rec` while our screen is being recorded.
  private sayHere() {
    this.say({ id: this.id, kind: 'here', video: this.video, ...(this.weRecord ? { rec: true as const } : {}), ...(this.handUp ? { hand: true as const } : {}) });
  }

  // In Erevos's own group, whether this phone's screen is being recorded is watched while in the
  // call, where it can tell, and said to the group at once as it changes (lib/screen-recording.ts).
  private watchRecording() {
    if (this.stopWatching || !this.options.frames || !this.options.rtc.recording) return;
    this.stopWatching = this.options.rtc.recording((recorded) => {
      if (this.state !== 'in' || recorded === this.weRecord) return;
      this.weRecord = recorded;
      this.sayHere();
      this.changed();
    });
  }

  // The microphone, and in a video call the camera unless `camera` is false, then into the call, saying `signal` to the group.
  private async enter(signal: GroupCallSignal, camera = this.video): Promise<void> {
    try {
      const local = await this.options.rtc.media({ audio: true, video: this.video && camera });
      if (this.state === 'ended') {
        local.getTracks().forEach((track) => track.stop());
        return;
      }
      this.local = local;
      if (this.video && !camera) this.cameraOff = true;
      if (this.hasCamera) void cameraCount(this.options.rtc).then((count) => {
        if (count === this.cameras || this.state === 'ended') return;
        this.cameras = count;
        this.changed();
      });
      local.getAudioTracks().forEach((track) => (track.enabled = !this.muted));
      this.state = 'in';
      this.joinedAt = Date.now();
      this.here = setInterval(() => this.sayHere(), HERE_EVERY);
      this.watchRecording();
      this.changed();
      await this.options.events.send(signal);
    } catch (error) {
      // Not the microphone: saying so to the others could not be done.
      if (this.local) this.problem = error instanceof Error ? error.message : String(error);
      this.end('failed');
      throw error;
    }
  }

  // A connection to a member: through our call relay, or direct when answering an offer without one.
  private connect(identity: string, offered: boolean, offer = ''): Peer {
    const relay = offered || this.options.relayAlways ? this.options.relay : relayToAnswer(offer, this.options.relay);
    const connection = this.options.rtc.connect(connectionConfig(relay));
    const peer: Peer = { identity, state: 'connecting', remote: null, connection, offered, answered: false, timer: null, described: false, candidates: this.early.get(identity) ?? [], direct: !relay, half: '', keys: null };
    this.early.delete(identity);
    this.peerMap.set(identity, peer);
    const local = this.local!;
    local.getTracks().forEach((track) => void capVideo(connection.addTrack(track, local), track, !!relay));
    // In a video call without our camera: their picture still comes, to an offer of ours too.
    if (offered && this.video && !this.hasCamera) {
      try {
        connection.addTransceiver?.('video', { direction: this.options.bothWays ? 'sendrecv' : 'recvonly' });
      } catch {
        // Their sound only.
      }
    }
    connection.addEventListener('track', ({ streams }) => {
      if (streams[0] && peer.remote !== streams[0]) {
        peer.remote = streams[0];
        this.changed();
      }
    });
    connection.addEventListener('connectionstatechange', () => this.connectionChanged(peer, connection.connectionState));
    this.waitFor(peer, CONNECT_MS);
    this.changed();
    return peer;
  }

  // Whether this call can carry a frame key: Erevos's own group's, where the phone or computer can.
  private framesCan(): boolean {
    if (!this.options.frames || !this.options.rtc.frames) return false;
    try {
      return this.options.rtc.framesCan?.() === true;
    } catch {
      return false;
    }
  }

  // Each connection's keys are its own: made from its two halves, for this call and these two members.
  private pairId(offerer: string, answerer: string): string {
    return `${this.id} ${offerer} ${answerer}`;
  }

  // The connection's frame keys on each of its senders and receivers, once it has keys. Throws when
  // they could not be set: the other side encrypts what this one would not read.
  private async seal(peer: Peer): Promise<void> {
    if (!peer.keys) return;
    if (!(await this.options.rtc.frames!(peer.connection, peer.keys).catch(() => false))) throw new Error('The frame keys could not be set.');
    if (!peer.frames) {
      peer.frames = true;
      this.changed();
    }
  }

  private async offer(identity: string): Promise<void> {
    const peer = this.connect(identity, true);
    if (this.framesCan()) peer.half = newFrameHalf();
    try {
      await peer.connection.setLocalDescription(await peer.connection.createOffer());
      const described = await describedSdp(peer.connection, peer.direct);
      // With a frame key: pictures as VP8 only, which the frames need (lib/call-frames.ts).
      const sdp = peer.half ? vp8Only(described) : described;
      if (this.peerMap.get(identity) !== peer) return;
      await this.options.events.send({ id: this.id, kind: 'offer', to: identity, sdp, ...(peer.half ? { fk2: peer.half } : {}) });
    } catch {
      if (this.peerMap.get(identity) === peer) this.drop(identity);
    }
  }

  private async answerOffer(identity: string, offer: string, theirHalf: string): Promise<void> {
    const peer = this.connect(identity, false, offer);
    if (theirHalf && this.framesCan() && videoIsVp8(offer)) {
      peer.half = newFrameHalf();
      peer.keys = frameKeys(this.pairId(identity, this.options.me), theirHalf, peer.half, false);
    }
    try {
      await peer.connection.setRemoteDescription({ type: 'offer', sdp: remoteSdp(offer, peer.direct) });
      await this.seal(peer);
      this.described(peer);
      if (this.video && !this.hasCamera && this.options.bothWays) {
        const idle = peer.connection.getTransceivers?.().find((t) => t.receiver.track?.kind === 'video' && !t.sender.track);
        try {
          if (idle) idle.direction = 'sendrecv';
        } catch {
          // As it came: their picture only.
        }
      }
      await peer.connection.setLocalDescription(await peer.connection.createAnswer());
      await this.seal(peer);
      const sdp = await describedSdp(peer.connection, peer.direct);
      if (this.peerMap.get(identity) !== peer) return;
      await this.options.events.send({ id: this.id, kind: 'answer', to: identity, sdp, ...(peer.half ? { fk2: peer.half } : {}) });
    } catch {
      if (this.peerMap.get(identity) === peer) this.drop(identity);
    }
  }

  private described(peer: Peer) {
    peer.described = true;
    this.tryCandidates(peer);
  }

  private tryCandidates(peer: Peer) {
    const connection = peer.connection;
    if (this.peerMap.get(peer.identity) !== peer || !connection.addIceCandidate) return;
    for (const candidate of peer.candidates.splice(0)) if (candidateFits(candidate, peer.direct)) connection.addIceCandidate(candidate).catch(() => undefined);
  }

  private connectionChanged(peer: Peer, state: string) {
    if (this.peerMap.get(peer.identity) !== peer) return;
    if (state === 'connected') {
      if (peer.timer) clearTimeout(peer.timer);
      peer.timer = null;
      if (peer.state !== 'connected') {
        peer.state = 'connected';
        this.changed();
      }
    } else if (state === 'disconnected') {
      // Wi-Fi to mobile data, a tunnel: give it a moment to come back.
      this.waitFor(peer, RECONNECT_MS);
    } else if (state === 'failed') {
      this.drop(peer.identity);
    }
  }

  private waitFor(peer: Peer, ms: number) {
    if (peer.timer) clearTimeout(peer.timer);
    peer.timer = setTimeout(() => this.drop(peer.identity), ms);
  }

  private drop(identity: string) {
    const peer = this.peerMap.get(identity);
    if (!peer) return;
    this.peerMap.delete(identity);
    if (peer.timer) clearTimeout(peer.timer);
    peer.keys?.send.fill(0);
    peer.keys?.receive.fill(0);
    try {
      peer.connection.close();
    } catch {
      // Closed already.
    }
    this.changed();
  }

  private end(reason: NonNullable<GroupCall['ended']>): void {
    if (this.state === 'ended') return;
    this.stopRinging();
    if (this.here) clearInterval(this.here);
    this.stopWatching?.();
    this.stopWatching = null;
    this.here = null;
    for (const identity of [...this.peerMap.keys()]) this.drop(identity);
    this.early.clear();
    this.local?.getTracks().forEach((track) => track.stop());
    this.ended = reason;
    this.state = 'ended';
    if (current === this) current = null;
    this.changed();
  }

  private stopRinging() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  // A signal whose loss only means the others find out later.
  private say(signal: GroupCallSignal) {
    this.options.events.send(signal).catch(() => undefined);
  }

  private changed() {
    // Our picture goes out only while it shows.
    const sends = !this.cameraOff && !this.videoPaused;
    this.local?.getVideoTracks().forEach((track) => (track.enabled = sends));
    this.options.events.onChange(this);
  }
}

function busy() {
  if (currentCall() || currentGroupCall() || otherCallOn()) throw new Error(t('There is a call already.'));
}
