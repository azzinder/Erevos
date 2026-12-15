// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import Svg, { Circle, Path, Rect } from 'react-native-svg';

// The line icons of Erevos's own camera (components/erevos-camera.tsx), in one colour, drawn on a
// 24 × 24 grid with round ends, as the camera's mock-up (erevos-ui-preview/camera).

export type CameraIconName =
  | 'close'
  | 'flashOff'
  | 'flashOn'
  | 'flashAuto'
  | 'more'
  | 'lock'
  | 'flip'
  | 'grid'
  | 'hdr'
  | 'hdrVideo'
  | 'timer'
  | 'sound'
  | 'silent'
  | 'light'
  | 'quality'
  | 'sun'
  | 'moon'
  | 'macro'
  | 'histogram'
  | 'ultraHdr'
  | 'raw'
  | 'pro';

function parts(name: CameraIconName, color: string) {
  const line = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  switch (name) {
    case 'close':
      return <Path {...line} d="M6 6l12 12M18 6L6 18" />;
    case 'flashOff':
      return <Path {...line} d="M13 2L4 14h7l-1 8 4.5-6M16.5 12H20l-3 4M3 3l18 18" />;
    case 'flashOn':
      return <Path {...line} d="M13 2L4 14h7l-1 8 9-12h-7z" />;
    case 'flashAuto':
      return (
        <>
          <Path {...line} d="M11 2L3 13h6l-1 8 8-11h-6z" />
          <Path {...line} d="M16 21l2.5-7 2.5 7M16.8 19h3.4" />
        </>
      );
    case 'more':
      return (
        <>
          <Path {...line} d="M4 7h10M18 7h2M4 17h2M10 17h10" />
          <Circle {...line} cx={16} cy={7} r={2} />
          <Circle {...line} cx={8} cy={17} r={2} />
        </>
      );
    case 'lock':
      return (
        <>
          <Rect {...line} x={5} y={11} width={14} height={10} rx={2.5} />
          <Path {...line} d="M8 11V8a4 4 0 0 1 8 0v3" />
        </>
      );
    case 'flip':
      return (
        <>
          <Path {...line} d="M20 11a8 8 0 0 0-14.5-4.5M4 4v3h3" />
          <Path {...line} d="M4 13a8 8 0 0 0 14.5 4.5M20 20v-3h-3" />
        </>
      );
    case 'grid':
      return (
        <>
          <Rect {...line} x={3} y={3} width={18} height={18} rx={3} />
          <Path {...line} d="M9 3v18M15 3v18M3 9h18M3 15h18" />
        </>
      );
    case 'hdr':
      return (
        <>
          <Rect {...line} x={2} y={6} width={20} height={12} rx={3} />
          <Path {...line} d="M6 10v4M6 12h2M8 10v4M11 10v4h1a2 2 0 0 0 0-4zM16 14v-4h1.5a1.2 1.2 0 0 1 0 2.4H16M17.5 12.4L19 14" />
        </>
      );
    case 'hdrVideo':
      return (
        <>
          <Rect {...line} x={2} y={6} width={14} height={12} rx={3} />
          <Path {...line} d="M16 10l6-3v10l-6-3M6 10v4M9 10v4" />
        </>
      );
    case 'timer':
      return (
        <>
          <Circle {...line} cx={12} cy={13} r={8} />
          <Path {...line} d="M12 9v4l2.5 2M9 2h6" />
        </>
      );
    case 'sound':
      return <Path {...line} d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />;
    case 'silent':
      return <Path {...line} d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6" />;
    case 'light':
      return <Path {...line} d="M9 2h6l-1 6H10zM10 8v6a2 2 0 0 0 4 0V8M12 18v4" />;
    case 'quality':
      return (
        <>
          <Rect {...line} x={3} y={5} width={18} height={14} rx={3} />
          <Path {...line} d="M7 9v6M7 12h3M10 9v6M13.5 9v6h1.5a3 3 0 0 0 0-6z" />
        </>
      );
    case 'sun':
      return (
        <>
          <Circle {...line} cx={12} cy={12} r={4} />
          <Path {...line} d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </>
      );
    case 'moon':
      return <Path {...line} d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />;
    case 'macro':
      // A tulip on its stem, as cameras mark close focus.
      return <Path {...line} d="M12 13v8M12 21c-3 0-5-2-6-4 2.5 0 4.5 1 6 4zM12 21c3 0 5-2 6-4-2.5 0-4.5 1-6 4zM7 5l2.5 2L12 3l2.5 4L17 5v4a5 5 0 0 1-10 0z" />;
    case 'histogram':
      return <Path {...line} d="M3 20h18M5 20v-3M8.5 20v-7M12 20V7M15.5 20v-9M19 20v-5" />;
    case 'ultraHdr':
      // A sun over a frame: light beyond what a usual photo holds.
      return (
        <>
          <Rect {...line} x={2} y={9} width={20} height={12} rx={3} />
          <Path {...line} d="M12 2v2M6.5 4.5l1.2 1.2M17.5 4.5l-1.2 1.2M8.5 9a3.5 3.5 0 0 1 7 0M6 17l3.5-3.5 2.5 2.5 2-2 4 3" />
        </>
      );
    case 'raw':
      // A film frame: the sensor's own picture.
      return (
        <>
          <Rect {...line} x={3} y={4} width={18} height={16} rx={2.5} />
          <Path {...line} d="M7 4v16M17 4v16M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4" />
        </>
      );
    case 'pro':
      // Three dials, each set by hand.
      return (
        <>
          <Path {...line} d="M4 4v16M12 4v16M20 4v16" />
          <Circle {...line} cx={4} cy={9} r={2} />
          <Circle {...line} cx={12} cy={15} r={2} />
          <Circle {...line} cx={20} cy={7} r={2} />
        </>
      );
  }
}

/** One of the camera's icons, `size` across, in `color`. */
export function CameraGlyph({ name, color, size = 22 }: { name: CameraIconName; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" pointerEvents="none">
      {parts(name, color)}
    </Svg>
  );
}
