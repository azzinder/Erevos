// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { requireOptionalNativeModule } from 'expo-modules-core';
import { mediaDevices, RTCPeerConnection } from 'react-native-webrtc';

import type { Connection, Rtc, Stream } from './call';
import type { FrameKeys } from './call-frames';
import { t } from './i18n';
import { watchScreenRecording } from './screen-recording';
import { lentOnly, vpnCallsCan, vpnOn } from './vpn-now';

// WebRTC on the phone (react-native-webrtc, Google's WebRTC built by Jitsi, with no Google
// services in it). lib/webrtc.web.ts is the browser's own. The camera turns front to back, and
// back, by its own switch (Track._switchCamera).

// Video as most phones send it well over mobile data: 720p at most, 30 frames a second.
const VIDEO = { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };

// A call's frames encrypted once more (lib/call-frames.ts): the core makes the C++ encryptors
// WebRTC takes (crates/erevos-ffi/src/call_frames.rs), and sets them on the connection found by the
// number react-native-webrtc gave it (app/modules/erevos-core/android/.../CallFrames.kt).
type Frames = { callFramesCan?(): boolean; callFrames?(connection: number, send: Uint8Array, receive: Uint8Array): Promise<boolean> };
const native = requireOptionalNativeModule<Frames>('ErevosCore');
let can: boolean | null = null;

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
  media: async ({ audio, video }) => (await mediaDevices.getUserMedia({ audio, video: video ? VIDEO : false })) as unknown as Stream,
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
  async frames(connection: Connection, keys: FrameKeys) {
    const id = (connection as unknown as { _pcId?: unknown })._pcId;
    if (typeof id !== 'number' || !native?.callFrames) return false;
    return native.callFrames(id, keys.send, keys.receive).catch(() => false);
  },
};
