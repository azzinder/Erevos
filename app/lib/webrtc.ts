// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { requireOptionalNativeModule } from 'expo-modules-core';
import { AppState, Dimensions, PixelRatio, Platform } from 'react-native';
import { mediaDevices, RTCPeerConnection } from 'react-native-webrtc';

import { device } from '../modules/erevos-device';
import type { Connection, Rtc, Stream, Track } from './call';
import { blurCamera } from './around-blur';
import type { FrameKeys } from './call-frames';
import { helpHand } from './help';
import { t } from './i18n';
import { keepPrivate } from './screen-privacy';
import { watchScreenRecording } from './screen-recording';
import { phoneScreens, type Phone } from './screen-share';
import { lentOnly, vpnCallsCan, vpnOn } from './vpn-now';

// WebRTC on the phone (react-native-webrtc, Google's WebRTC built by Jitsi, with no Google
// services in it). lib/webrtc.web.ts is the browser's own. The camera turns front to back, and
// back, by its own switch (Track._switchCamera).

// Video as most phones send it well over mobile data: 720p at most, 30 frames a second.
const VIDEO = { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };

// A call's frames encrypted once more (lib/call-frames.ts): the core makes the C++ encryptors
// WebRTC takes (crates/erevos-ffi/src/call_frames.rs), and sets them on the connection found by the
// number react-native-webrtc gave it (app/modules/erevos-core/android/.../CallFrames.kt).
type Frames = {
  callFramesCan?(): boolean;
  callFrames?(connection: number, send: Uint8Array, receive: Uint8Array): Promise<boolean>;
  callTapeStart?(connection: number): Promise<boolean>;
  callTapeTake?(connection: number): Promise<Uint8Array | null>;
  callTapeStop?(connection: number): Promise<Uint8Array | null>;
};
const native = requireOptionalNativeModule<Frames>('ErevosCore');
let can: boolean | null = null;

// This phone's screen shown in a call (lib/screen-share.ts, ScreenShare.kt), on Android alone.
const phone: Phone | null =
  Platform.OS === 'android' && device?.screenSharePrepare
    ? {
        async capture(scale) {
          const stream = await mediaDevices.getDisplayMedia({ android: { resolutionScale: scale } });
          const [track] = stream.getVideoTracks();
          return { track: track as unknown as Track & { release?(): void } };
        },
        size: () => {
          const { width, height } = Dimensions.get('screen');
          return { width: PixelRatio.getPixelSizeForLayoutSize(width), height: PixelRatio.getPixelSizeForLayoutSize(height) };
        },
        keepOut: (on) => keepPrivate('sharing', on),
        prepare: (channel) => device?.screenSharePrepare?.(channel) === true,
        notice: (title, text, stop, back) => device?.screenShareNotice?.(title, text, stop, back),
        stop: () => device?.screenShareStop?.(),
        locked: () => device?.screenLocked?.() === true,
        onStop: (told) => {
          const heard = device?.addListener('onScreenShare', (event) => told(event.why));
          return () => heard?.remove();
        },
        inFront: () => AppState.currentState === 'active',
        onFront: (told) => {
          const heard = AppState.addEventListener('change', told);
          return () => heard.remove();
        },
        arrowAllowed: () => device?.arrowAllowed?.() === true,
        arrowAt: (x, y, name) => device?.arrowAt?.(x, y, name),
      }
    : null;

export const rtc: Rtc = {
  connect: (config) => {
    // The last gate: a WebRTC connection goes around the app's own VPN, so while that is on none
    // is made, whoever asks, but the one that can only go through it: through call servers alone,
    // each of them a port the VPN lent (lib/vpn.ts vpnForward; calls and direct links are refused
    // before this, with their own words).
    const through = config.iceTransportPolicy === 'relay' && config.iceServers.length > 0 && config.iceServers.every((server) => lentOnly(server.urls));
    if (vpnOn() && !(vpnCallsCan() && through)) throw new Error(t('Not while the VPN of the app is on.'));
    return new RTCPeerConnection(config) as unknown as Connection;
  },
  media: async ({ audio, video }) => {
    const stream = await mediaDevices.getUserMedia({ audio, video: video ? VIDEO : false });
    blurCamera(stream.getVideoTracks()[0]);
    return stream as unknown as Stream;
  },
  cameras: async () => ((await mediaDevices.enumerateDevices()) as { kind?: string }[]).filter((device) => device.kind === 'videoinput').length,
  framesCan() {
    if (can === null) {
      try {
        can = native?.callFramesCan?.() === true;
      } catch {
        can = false;
      }
    }
    return can;
  },
  // Android 15 and later: whether the screen is being recorded (lib/screen-recording.ts).
  recording: watchScreenRecording,
  screen: phoneScreens(phone),
  help: helpHand,
  async frames(connection: Connection, keys: FrameKeys) {
    const id = (connection as unknown as { _pcId?: unknown })._pcId;
    if (typeof id !== 'number' || !native?.callFrames) return false;
    return native.callFrames(id, keys.send, keys.receive).catch(() => false);
  },
  // The core copies it where it encrypts the frames (crates/erevos-ffi/src/call_tape.rs).
  tape(connection: Connection) {
    const id = (connection as unknown as { _pcId?: unknown })._pcId;
    const { callTapeStart: start, callTapeTake: take, callTapeStop: stop } = native ?? {};
    if (typeof id !== 'number' || !start || !take || !stop) return null;
    return { start: () => start(id), take: () => take(id), stop: () => stop(id) };
  },
};
