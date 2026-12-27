// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { RTCView, type MediaStream } from 'react-native-webrtc';
import type { StyleProp, ViewStyle } from 'react-native';

import type { Stream } from '../lib/call';

/** A call's picture: the other phone's, or our own camera (`own`; `mirror` while it faces us). `onSize`: told how large the picture that comes is, as it changes. */
export function CallVideo({ stream, own = false, mirror = false, cover = true, onSize, style }: { stream: Stream; own?: boolean; mirror?: boolean; cover?: boolean; onSize?: (width: number, height: number) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <RTCView
      streamURL={(stream as unknown as MediaStream).toURL()}
      mirror={mirror}
      objectFit={cover ? 'cover' : 'contain'}
      // Our own picture over theirs, whichever way the camera faces.
      zOrder={own ? 1 : 0}
      onDimensionsChange={onSize ? (event) => onSize(event.nativeEvent.width, event.nativeEvent.height) : undefined}
      style={style}
    />
  );
}
