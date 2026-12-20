// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, AppState, PanResponder, PermissionsAndroid, Pressable, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { deleteCameraFile } from '../lib/camera-cache';
import { note as noteLog } from '../lib/debug-log';
import { cameraCopies } from '../lib/camera-copies';
import {
  cameraInks,
  clockOf,
  effectFor,
  evName,
  exposureAt,
  exposureFraction,
  focusName,
  focusScale,
  isoScale,
  nextFlash,
  nextTimer,
  pinchedZoom,
  proStep,
  shutterName,
  shutterScale,
  swipedMode,
  troubleOf,
  zoomName,
  zoomStops,
  type CameraMode as Mode,
  type CameraTrouble,
} from '../lib/camera-controls';
import { dropPicture, dropRaw, dropRecording, keepPicture, keepRaw, keepRecording, type TakenPhoto } from '../lib/collection-camera';
import { t } from '../lib/i18n';
import { isPicking, whilePicking } from '../lib/picking';
import { type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { EDITION } from '../lib/edition';
import { cameraView, type CameraHandle, type CameraProps, type CameraReady } from '../modules/erevos-collection';
import { space } from '../theme/colors';
import { useMotion, useTheme } from '../theme/context';
import { CameraGlyph, type CameraIconName } from './camera-icons';
import { gradientStyle } from './glass';
import { Button, Text } from './ui';
import { ScreenModal } from './behind-lock';

// Erevos's own camera, for the Collection (CameraPreview.kt, lib/collection-camera.ts): no other
// app sees what it takes. A photo is taken into memory, drawn anew as a JPEG with nothing in it
// but its picture (no place, no time, no phone), and encrypted into the Collection: it is never
// written anywhere, not even for a moment. A video is recorded into the app's cache, encrypted
// from there, and that copy deleted as soon as it is in, or fails to be. Where the phone's maker
// offers them (CameraX Extensions), there are night photos, HDR and portraits, made on the phone
// by its own system. A tap focuses there; two fingers zoom, down to the wide lens where there is
// one. The camera stays open for the next one, and closes when Erevos goes to the background,
// and so with the space.
//
// With Erevos locked (`sealTo`: app/_layout.tsx) it takes the same way, with no space's key in
// hand: each photo or video is encrypted as it is taken and its key sealed for the space opened
// last (lock/camera-drop.ts), so it shows in that space's Collection once its password is given.
// Nothing of the Collection shows here then, nor of what was taken: only how many were.
//
// For a card (components/card-maker.tsx, `handOver`) it takes photos the same way, into memory, and
// hands each over as it is: nothing goes into the Collection, nor to the gallery or anywhere else;
// the maker keeps it in the card, encrypted once the card is saved, or lets it go.

type Quality = CameraProps['quality'];
type Flash = CameraProps['flash'];

// What the owner chose last, kept while Erevos runs (never written anywhere).
const chosen: { quality: Quality; silent: boolean; grid: boolean; timer: 0 | 3 | 10; hdr: boolean; hdrVideo: boolean; histogram: boolean; ultraHdr: boolean; raw: boolean } = {
  histogram: false,
  ultraHdr: true,
  raw: false,
  quality: '1080p',
  silent: false,
  grid: false,
  timer: 0,
  hdr: true,
  hdrVideo: false,
};
const QUALITIES: Quality[] = ['720p', '1080p', '2160p'];
const QUALITY_NAMES: Record<Quality, string> = { '720p': 'HD', '1080p': 'Full HD', '2160p': '4K' };

// How long Close, or Back, waits for what was just taken to be kept before it closes the camera all
// the same, milliseconds: a photo takes a few seconds at most, even at night.
const CLOSE_WAIT_MS = 15_000;

// What went wrong, in the owner's language: never the camera's own English words.
function cameraTrouble(trouble: CameraTrouble): string {
  switch (trouble) {
    case 'open':
      return t('The camera could not be opened. Another app may be using it.');
    case 'stopped':
      return t('The camera stopped. Another app may be using it.');
    case 'not-ready':
      return t('The camera is not ready yet. Try again in a moment.');
    case 'photo':
      return t('The photo could not be taken. Try again.');
    case 'video':
      return t('The video could not be recorded. Try again.');
    case 'keep-photo':
      return t('The photo could not be kept in the Collection.');
    case 'keep-video':
      return t('The video could not be kept in the Collection.');
  }
}

const NONE: CameraReady = { effects: [], minZoom: 1, maxZoom: 1, exposure: false, exposureMin: 0, exposureMax: 0, exposureStep: 0, hdrVideo: false, flash: false, front: true };

type Allowed = 'yes' | 'no' | 'never' | 'asking';

export function ErevosCamera({
  visible,
  place,
  folder,
  sealTo = null,
  onClose,
  onAdded,
  onTaken,
  handOver,
}: {
  visible: boolean;
  /** The Collection it takes into; null with Erevos locked, when `sealTo` says whom it takes for. */
  place: CollectionPlace | null;
  folder: string;
  /** With Erevos locked: the public key of the space it takes for. */
  sealTo?: Uint8Array | null;
  onClose: () => void;
  onAdded?: (item: CollectionItem) => void;
  /** One more was taken and kept. */
  onTaken?: () => void;
  /**
   * For a card: each photo goes to `onPhoto` as the camera took it, in memory, and nowhere else,
   * not into the Collection nor its copies; `note` says on the screen what becomes of it. Photos only.
   */
  handOver?: { note: string; onPhoto: (photo: TakenPhoto) => Promise<void> };
}) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const Camera = cameraView();
  const camera = useRef<CameraHandle>(null);
  const [allowed, setAllowed] = useState<Allowed>('asking');
  const [mode, setMode] = useState<Mode>('photo');
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [flash, setFlash] = useState<Flash>('off');
  const [can, setCan] = useState<CameraReady>(NONE);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(-1);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [taken, setTaken] = useState(0);
  const [note, setNote] = useState('');
  const [zoom, setZoom] = useState(1);
  const [exposure, setExposure] = useState(0);
  const [focus, setFocus] = useState<{ x: number; y: number } | null>(null);
  const [torch, setTorch] = useState(false);
  const [quality, setQuality] = useState<Quality>(chosen.quality);
  const [silent, setSilent] = useState(chosen.silent);
  const [grid, setGrid] = useState(chosen.grid);
  const [timer, setTimer] = useState<0 | 3 | 10>(chosen.timer);
  const [hdr, setHdr] = useState(chosen.hdr);
  const [hdrVideo, setHdrVideo] = useState(chosen.hdrVideo);
  // Macro and the histogram (#230): Macro starts off each time, as it asks for another lens.
  const [macro, setMacro] = useState(false);
  const [histogram, setHistogram] = useState(chosen.histogram);
  // Ultra HDR, RAW and Pro (#230). Pro starts off each time, its settings Automatic.
  const [ultraHdr, setUltraHdr] = useState(chosen.ultraHdr);
  const [raw, setRaw] = useState(chosen.raw);
  const [pro, setPro] = useState(false);
  const [proIso, setProIso] = useState(0);
  const [proShutter, setProShutter] = useState(0);
  const [proFocus, setProFocus] = useState(-1);
  // The histogram's bars come a few times a second: only its own panel is drawn again for them.
  const histogramFeed = useRef<((bins: number[]) => void) | null>(null);
  const [counting, setCounting] = useState(0);
  const [more, setMore] = useState(false);
  const [closing, setClosing] = useState(false);
  const countdown = useRef<ReturnType<typeof setInterval> | null>(null);
  const focusGone = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hint, setHint] = useState('');
  const [lockOpen, setLockOpen] = useState(false);
  const [fresh, setFresh] = useState(false);
  const hintGone = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lockGone = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bump = useRef(new Animated.Value(1)).current;
  const { scheme } = useTheme();
  const motion = useMotion();
  // The camera's glass follows the look: dark or light, with the edition's accent.
  const ink = useMemo(() => cameraInks(scheme, EDITION === 'plus'), [scheme]);
  const light = scheme === 'light';
  Object.assign(chosen, { quality, silent, grid, timer, hdr, hdrVideo, histogram, ultraHdr, raw });

  // A tap focuses there; two fingers zoom: apart, in; together, out.
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const moved = useRef(false);
  const now = useRef({ zoom, can, exposure });
  now.current = { zoom, can, exposure };
  // What the gestures, made once, call: set anew each time it is drawn.
  const exposing = useRef<(step: number) => void>(() => undefined);
  const swiping = useRef<(dx: number, dy: number) => void>(() => undefined);
  const fingers = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          pinch.current = null;
          moved.current = false;
        },
        onPanResponderMove: (event, gesture) => {
          const touches = event.nativeEvent.touches;
          if (Math.abs(gesture.dx) > 8 || Math.abs(gesture.dy) > 8) moved.current = true;
          if (touches.length < 2) return;
          moved.current = true;
          const distance = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
          const { zoom: z, can: c } = now.current;
          if (!pinch.current) pinch.current = { distance, zoom: z };
          else setZoom(pinchedZoom(pinch.current.zoom, pinch.current.distance, distance, c.minZoom, c.maxZoom));
        },
        onPanResponderRelease: (event, gesture) => {
          // One finger along the picture: the next mode.
          if (moved.current && !pinch.current) swiping.current(gesture.dx, gesture.dy);
          if (!moved.current && !pinch.current) {
            const x = event.nativeEvent.locationX;
            const y = event.nativeEvent.locationY;
            void camera.current
              ?.focusAt(x, y)
              .then((done) => {
                if (!done) return;
                setFocus({ x, y });
                keepFocus();
              })
              .catch(() => undefined);
          }
          pinch.current = null;
        },
        onPanResponderTerminate: () => {
          pinch.current = null;
        },
      }),
    [],
  );

  // The focus square stays 3 seconds after the tap, or after its sun was last moved.
  function keepFocus() {
    if (focusGone.current) clearTimeout(focusGone.current);
    focusGone.current = setTimeout(() => setFocus(null), 3000);
  }
  const focusing = useRef(keepFocus);
  focusing.current = keepFocus;

  // The sun beside the focus square: up brighter, down darker, a step every 14 points.
  const sunFrom = useRef(0);
  const sun = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          sunFrom.current = now.current.exposure;
          focusing.current();
        },
        onPanResponderMove: (_event, gesture) => {
          exposing.current(sunFrom.current - gesture.dy / 14);
          focusing.current();
        },
      }),
    [],
  );

  async function ask() {
    const status = await whilePicking(() => PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA)).catch(() => PermissionsAndroid.RESULTS.DENIED);
    setAllowed(status === PermissionsAndroid.RESULTS.GRANTED ? 'yes' : status === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'never' : 'no');
  }

  useEffect(() => {
    if (!visible) return;
    setTaken(0);
    setNote('');
    setReady(false);
    setZoom(1);
    setExposure(0);
    setTorch(false);
    setMore(false);
    setHint('');
    setLockOpen(false);
    setFresh(false);
    setMacro(false);
    proOff();
    setProcessing(-1);
    setClosing(false);
    void PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA)
      .then((yes) => (yes ? setAllowed('yes') : ask()))
      .catch(() => setAllowed('no'));
  }, [visible]);

  // Leaving Erevos closes the camera: nothing goes on filming behind the lock. Android's question
  // for the camera or the microphone is not leaving it (whilePicking).
  useEffect(() => {
    if (!visible) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && !isPicking()) {
        stopCounting();
        void camera.current?.stopRecording().catch(() => undefined);
        onClose();
      }
    });
    return () => subscription.remove();
  }, [visible, onClose]);

  // Close, or Back, while a photo or video is still being taken or kept: the camera closes once it
  // is kept, not before. Closed at once, it let go of the camera in the middle of a photo whose
  // shutter was already heard, and the photo was lost unseen: with Erevos locked, the password then
  // opened a Collection without it, and it never came. Should it not be kept, the camera stays
  // open and says why. Leaving Erevos still closes it at once (above), and so does a wait of
  // CLOSE_WAIT_MS: a photo the camera never gives back must not hold it open, and what is still
  // being kept then goes on being kept with the camera closed, as a long video may be.
  const failed = useRef(false);
  const closingSince = useRef(0);
  function close() {
    if (recording) return;
    stopCounting();
    if (!busy) {
      onClose();
      return;
    }
    if (!closing) closingSince.current = Date.now();
    setClosing(true);
  }
  useEffect(() => {
    if (!closing) return;
    if (!busy) {
      setClosing(false);
      if (!failed.current) onClose();
      return;
    }
    const late = setTimeout(() => {
      setClosing(false);
      onClose();
    }, Math.max(0, closingSince.current + CLOSE_WAIT_MS - Date.now()));
    return () => clearTimeout(late);
  }, [closing, busy, onClose]);

  useEffect(() => {
    if (!recording) return;
    setSeconds(0);
    const ticking = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(ticking);
  }, [recording]);

  // Macro only where a back camera focuses near enough, and never with night or portrait, which are
  // the phone's own Extensions (CameraPreview.kt macro).
  const macroHere = !!can.macro && facing === 'back' && !handOver && (mode === 'photo' || mode === 'video');
  useEffect(() => {
    if (macro && ready && !macroHere) setMacro(false);
  }, [macro, ready, macroHere]);

  // RAW only for photos; Pro for photos and videos, where the camera lets its sensor be set by hand.
  // Both, like Macro, never with night, portrait or HDR, which are the phone's own Extensions.
  const rawHere = !!can.raw && mode === 'photo' && !handOver;
  const proHere = !!can.pro && !handOver && (mode === 'photo' || mode === 'video');
  const rawOn = raw && rawHere;
  // Night where the maker gives none: Erevos's own, several photos merged into one (CameraPreview.kt
  // stack); like the maker's, without the flash.
  const stackOn = mode === 'night' && !can.effects.includes('night') && !!can.stack;
  const proOn = pro && proHere;
  useEffect(() => {
    if (pro && ready && !proHere) proOff();
  }, [pro, ready, proHere]);

  function proOff() {
    setPro(false);
    setProIso(0);
    setProShutter(0);
    setProFocus(-1);
  }

  // A mode this camera has not (night or portrait on the front one, say) goes back to photo.
  useEffect(() => {
    if (!ready) return;
    if ((mode === 'night' && !can.effects.includes('night') && !can.stack) || (mode === 'portrait' && !can.effects.includes('bokeh'))) setMode('photo');
  }, [ready, can, mode]);

  function stopCounting() {
    if (countdown.current) clearInterval(countdown.current);
    countdown.current = null;
    setCounting(0);
  }

  useEffect(
    () => () => {
      stopCounting();
      for (const timeout of [focusGone, hintGone, lockGone]) if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  // One more taken: said for 2.5 seconds above the zoom, and the Collection's count springs, with
  // the motion effects on (not with the phone's reduce motion).
  useEffect(() => {
    if (taken === 0) return;
    setFresh(true);
    const gone = setTimeout(() => setFresh(false), 2500);
    if (motion) {
      bump.setValue(1.18);
      Animated.spring(bump, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
    }
    return () => clearTimeout(gone);
  }, [taken, motion, bump]);

  // The camera is bound again when what it is bound with changes: it says when it is ready.
  function rebinding(change: () => void) {
    setReady(false);
    change();
  }

  // The shutter: at once, or after the timer's seconds, counted down on the screen; a tap while
  // it counts stops it.
  function press() {
    if (counting > 0) {
      stopCounting();
      return;
    }
    const go = () => void (mode === 'video' ? film() : shoot());
    if (timer === 0 || recording) {
      go();
      return;
    }
    let left = timer;
    setCounting(left);
    countdown.current = setInterval(() => {
      left -= 1;
      if (left > 0) {
        setCounting(left);
        return;
      }
      stopCounting();
      go();
    }, 1000);
  }

  // One more is in the Collection: copies of it go where the Collection's settings say (the
  // gallery, an Immich server: lib/camera-copies.ts), while the camera goes on; why one did not go
  // to the gallery shows below.
  function kept(into: CollectionPlace, item: CollectionItem) {
    onAdded?.(item);
    void cameraCopies(into, [item])
      .then((whole) => {
        if (!whole) setNote(t('It is in the Collection, but its copy for the phone’s gallery could not be written yet: it is tried again later.'));
      })
      .catch(() => undefined);
  }

  async function shoot() {
    if (!camera.current || (!place && !sealTo && !handOver) || busy || !ready) return;
    setBusy(true);
    setNote('');
    failed.current = false;
    if (mode === 'night') setProcessing(0);
    try {
      const photo = await camera.current.takePhoto(silent);
      setProcessing(-1);
      // Night of our own: how many photos, and their size and the size made, in megapixels (#230).
      // Only for the space's own Collection, and as every note of what is done in a chat: never while
      // hidden chats are open, so a hidden place's photo leaves no line in the space's log.
      if (photo.night && place?.holder === 'space')
        noteLog('camera', 'night', { photos: photo.night.photos, taken: Math.round(photo.night.taken / 100_000) / 10, made: Math.round(photo.night.made / 100_000) / 10 });
      try {
        if (handOver) await handOver.onPhoto(photo);
        else if (sealTo) await dropPicture(sealTo, photo);
        else if (place) kept(place, await keepPicture(place, folder, photo));
      } catch (error) {
        // The photo did not go in: its RAW copy is not left unencrypted in the cache either.
        if (photo.raw) deleteCameraFile(photo.raw);
        throw error;
      }
      // Its RAW copy goes in beside it (no copy of it goes to the gallery or a server); that copy
      // in the cache is deleted whatever comes of it.
      let rawLost = !!photo.rawLost;
      if (photo.raw) {
        if (handOver || (!sealTo && !place)) deleteCameraFile(photo.raw);
        else {
          try {
            if (sealTo) await dropRaw(sealTo, photo.raw);
            else if (place) onAdded?.(await keepRaw(place, folder, photo.raw));
          } catch {
            rawLost = true;
          }
        }
      }
      if (rawLost) setNote(t('The photo is in the Collection, but its RAW copy could not be kept.'));
      setTaken((n) => n + 1);
      onTaken?.();
    } catch (error) {
      failed.current = true;
      setNote(cameraTrouble(troubleOf(error, 'photo')));
    }
    setProcessing(-1);
    setBusy(false);
  }

  async function film() {
    if (!camera.current || (!place && !sealTo) || !ready) return;
    if (recording) {
      void camera.current.stopRecording().catch(() => undefined);
      return;
    }
    setNote('');
    let mic = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO).catch(() => false);
    if (!mic) {
      const status = await whilePicking(() => PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO)).catch(() => PermissionsAndroid.RESULTS.DENIED);
      mic = status === PermissionsAndroid.RESULTS.GRANTED;
      if (!mic) setNote(t('Erevos may not use the microphone, so the video has no sound. Allow it in the phone settings for sound.'));
    }
    if (!camera.current) return;
    setRecording(true);
    let uri: string | undefined;
    try {
      uri = (await camera.current.record(!mic, silent)).uri;
    } catch (error) {
      setNote(cameraTrouble(troubleOf(error, 'video')));
    }
    setRecording(false);
    if (!uri) return;
    setBusy(true);
    failed.current = false;
    try {
      if (sealTo) await dropRecording(sealTo, uri);
      else if (place) kept(place, await keepRecording(place, folder, uri));
      setTaken((n) => n + 1);
      onTaken?.();
    } catch (error) {
      failed.current = true;
      setNote(cameraTrouble(troubleOf(error, 'video')));
    }
    setBusy(false);
  }

  function brighter(step: number) {
    exposeAt(exposure + step);
  }

  // The exposure step `next`, kept within the camera's: the slider in More, the sun beside the focus.
  function exposeAt(next: number) {
    const kept = Math.min(can.exposureMax, Math.max(can.exposureMin, Math.round(next)));
    if (kept === now.current.exposure) return;
    now.current.exposure = kept;
    setExposure(kept);
    void camera.current?.setExposure(kept).catch(() => undefined);
  }
  exposing.current = exposeAt;

  // A long press on a sign says its name, for a moment, under the top row.
  function hintOf(label: string) {
    setHint(label);
    if (hintGone.current) clearTimeout(hintGone.current);
    hintGone.current = setTimeout(() => setHint(''), 1500);
  }

  // The lock's word opens to the whole sentence for 3 seconds.
  function openLock() {
    setLockOpen(true);
    if (lockGone.current) clearTimeout(lockGone.current);
    lockGone.current = setTimeout(() => setLockOpen(false), 3000);
  }

  const effect = (macro && macroHere) || rawOn || proOn ? 'none' : effectFor(mode, hdr, can.effects);
  const stops = zoomStops(can.minZoom, can.maxZoom);
  const modes: Mode[] = handOver ? ['photo'] : [...(can.effects.includes('night') || can.stack ? (['night'] as const) : []), ...(can.effects.includes('bokeh') ? (['portrait'] as const) : []), 'photo', 'video'];
  const modeNames: Record<Mode, string> = { night: t('Night'), portrait: t('Portrait'), photo: t('Photo'), video: t('Video') };
  const ev = exposure * can.exposureStep;

  // A sideways swipe over the picture goes to the next mode (lib/camera-controls.ts swipedMode).
  swiping.current = (dx: number, dy: number) => {
    if (recording || busy || modes.length < 2) return;
    const next = swipedMode(modes, mode, dx, dy);
    if (next !== mode) rebinding(() => setMode(next));
  };
  // What the lock's word opens to.
  const lockSentence = handOver
    ? handOver.note
    : sealTo
      ? t('Encrypted as it is taken. Shown after the password.')
      : t('Straight into the Collection, encrypted');
  // What shows for a moment above the zoom.
  const toast =
    processing >= 0
      ? processing > 0
        ? t('Hold still… {n}%', { n: processing })
        : t('Hold still…')
      : closing
        ? t('Keeping what was just taken, then closing…')
        : fresh && taken > 0
          ? sealTo
            ? t('Taken: {n}. Shown after the password.', { n: taken })
            : t('{n} in the Collection', { n: taken })
          : '';
  const flashLabel = flash === 'off' ? t('Flash off') : flash === 'on' ? t('Flash on') : t('Flash auto');
  const flashIcon: CameraIconName = flash === 'off' ? 'flashOff' : flash === 'on' ? 'flashOn' : 'flashAuto';
  const lightLabel = torch ? t('Light on') : t('Light off');
  const moreLabel = more ? t('Fewer') : t('More');
  const sideways = (n: number) => `${n}″`;

  // The round glass buttons of the top row and the sides.
  const glassButton = (
    key: string,
    icon: CameraIconName,
    label: string,
    onPress: () => void,
    options: { on?: boolean; disabled?: boolean; size?: number; selected?: boolean } = {},
  ): ReactNode => {
    const size = options.size ?? 46;
    return (
      <Pressable
        key={key}
        onPress={onPress}
        onLongPress={() => hintOf(label)}
        disabled={options.disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={options.selected === undefined ? { disabled: !!options.disabled } : { disabled: !!options.disabled, selected: options.selected }}
        hitSlop={4}
        style={({ pressed }) => [
          styles.round,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: options.on ? ink.sign : ink.glass, borderColor: ink.edge },
          options.disabled && styles.dim,
          pressed && styles.pressed,
        ]}
      >
        <CameraGlyph name={icon} color={options.on ? ink.onSign : ink.sign} size={size >= 56 ? 24 : 22} />
      </Pressable>
    );
  };

  // A tile of More: its sign, its name, filled with the edition's deeper accent while on.
  const tile = (key: string, icon: CameraIconName, name: string, label: string, on: boolean, onPress: () => void, disabled = false, value = ''): ReactNode => (
    <Pressable
      key={key}
      onPress={onPress}
      onLongPress={() => hintOf(label)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled }} aria-checked={on}
      style={({ pressed }) => [styles.tile, { backgroundColor: on ? ink.accentDeep : ink.tile }, disabled && styles.dim, pressed && styles.pressed]}
    >
      <CameraGlyph name={icon} color={on ? '#FFFFFF' : ink.sign} size={24} />
      <Text color={on ? '#FFFFFF' : ink.sign} variant="caption" numberOfLines={2} style={styles.tileName}>
        {name}
      </Text>
      {value ? (
        <Text color={on ? '#FFFFFF' : ink.sign} variant="caption" numberOfLines={1} style={styles.tileName}>
          {value}
        </Text>
      ) : null}
    </Pressable>
  );

  // Pro: whether the exposure is set by hand (then Brightness, which asks the camera's own, goes),
  // and what is set by hand, in one short line.
  const byHand = proOn && (proIso > 0 || proShutter > 0);

  // The exposure by hand is ISO and shutter both (the camera sets neither then): a step of one
  // sets the other too, to its usual middle step, and Automatic is for both.
  function exposeByHand(isoBy: 0 | 1 | -1, shutterBy: 0 | 1 | -1) {
    const ranges = can.pro;
    if (!ranges) return;
    const iso = isoScale(ranges.isoMin, ranges.isoMax);
    const shutter = shutterScale(ranges.shutterMin, ranges.shutterMax);
    setProIso((v) => (isoBy !== 0 ? proStep(iso, v, isoBy) : v > 0 ? v : proStep(iso, 0, 1)));
    setProShutter((v) => (shutterBy !== 0 ? proStep(shutter, v, shutterBy) : v > 0 ? v : proStep(shutter, 0, 1)));
  }
  function exposeAuto() {
    setProIso(0);
    setProShutter(0);
  }
  const proLine = [proIso > 0 ? `ISO ${proIso}` : '', proShutter > 0 ? shutterName(proShutter) : '', proFocus >= 0 ? focusName(proFocus) : ''].filter(Boolean).join(' · ');

  const tiles: ReactNode[] = [tile('grid', 'grid', t('Grid'), grid ? t('Grid on') : t('Grid off'), grid, () => setGrid((on) => !on))];
  tiles.push(
    tile('histogram', 'histogram', t('Histogram'), histogram ? t('Histogram on') : t('Histogram off'), histogram, () => setHistogram((on) => !on)),
  );
  if (mode === 'photo' && can.effects.includes('hdr')) tiles.push(tile('hdr', 'hdr', 'HDR', hdr ? t('HDR on') : t('HDR off'), hdr && !rawOn && !proOn, () => rebinding(() => setHdr((on) => !on)), busy || rawOn || proOn));
  if (mode === 'photo' && can.ultraHdr && !rawOn)
    tiles.push(tile('ultraHdr', 'ultraHdr', 'Ultra HDR', ultraHdr ? t('Ultra HDR on') : t('Ultra HDR off'), ultraHdr, () => rebinding(() => setUltraHdr((on) => !on)), busy));
  if (rawHere) tiles.push(tile('raw', 'raw', 'RAW', raw ? t('RAW on') : t('RAW off'), raw, () => rebinding(() => setRaw((on) => !on)), busy));
  if (proHere) tiles.push(tile('pro', 'pro', 'Pro', pro ? t('Pro on') : t('Pro off'), pro, () => rebinding(() => (pro ? proOff() : setPro(true))), busy || recording));
  if (mode === 'video' && can.hdrVideo) tiles.push(tile('hdrVideo', 'hdrVideo', t('HDR video'), hdrVideo ? t('HDR video on') : t('HDR video off'), hdrVideo, () => rebinding(() => setHdrVideo((on) => !on))));
  tiles.push(tile('timer', 'timer', t('Timer'), timer === 0 ? t('Timer off') : t('Timer {n} s', { n: timer }), timer > 0, () => setTimer(nextTimer), false, timer === 0 ? '' : sideways(timer)));
  tiles.push(tile('sound', silent ? 'silent' : 'sound', t('Sound of the shutter'), silent ? t('Shutter silent') : t('Shutter sound'), !silent, () => setSilent((on) => !on)));
  if (mode === 'video')
    tiles.push(
      tile('quality', 'quality', QUALITY_NAMES[quality], QUALITY_NAMES[quality], quality !== '1080p', () =>
        rebinding(() => setQuality((q) => QUALITIES[(QUALITIES.indexOf(q) + 1) % QUALITIES.length])),
      ),
    );

  const showModes = modes.length > 1 && !recording;
  const showCollection = !handOver && !recording;

  return (
    <ScreenModal
      visible={visible}
      animationType="slide"
      onRequestClose={close}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.screen}>
        {allowed === 'yes' && Camera ? (
          <Camera
            ref={camera}
            style={StyleSheet.absoluteFill}
            facing={facing}
            mode={mode === 'video' ? 'video' : 'photo'}
            effect={effect}
            quality={quality}
            hdrVideo={hdrVideo}
            flash={byHand || stackOn ? 'off' : flash}
            stack={stackOn}
            torch={mode === 'video' && torch}
            zoom={zoom}
            macro={macro && macroHere}
            histogram={histogram}
            ultraHdr={ultraHdr}
            raw={rawOn}
            pro={proOn}
            proIso={proOn ? proIso : 0}
            proShutter={proOn ? proShutter : 0}
            proFocus={proOn ? proFocus : -1}
            onHistogram={(event) => histogramFeed.current?.(event.nativeEvent.bins)}
            onReady={(event) => {
              const told = event.nativeEvent;
              setCan(told);
              setReady(true);
              setExposure(0);
              now.current.exposure = 0;
              setZoom((z) => Math.min(told.maxZoom, Math.max(told.minZoom, z)));
            }}
            onFail={(event) => setNote(cameraTrouble(event.nativeEvent.kind === 'stopped' ? 'stopped' : 'open'))}
            onProcessing={(event) => setProcessing(event.nativeEvent.progress)}
          />
        ) : null}

        {/* Soft shade above and below, so the signs read on any picture. */}
        <View pointerEvents="none" style={[styles.shadeTop, gradientStyle('linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 100%)'), light && styles.shadeLight]} />
        <View pointerEvents="none" style={[styles.shadeBottom, gradientStyle('linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 100%)'), light && styles.shadeLight]} />

        {allowed === 'yes' ? (
          <View style={StyleSheet.absoluteFill} {...fingers.panHandlers}>
            {grid ? (
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                {[1, 2].map((i) => (
                  <View key={`v${i}`} style={[styles.gridLine, { left: `${(i * 100) / 3}%`, top: 0, bottom: 0, width: 1 }]} />
                ))}
                {[1, 2].map((i) => (
                  <View key={`h${i}`} style={[styles.gridLine, { top: `${(i * 100) / 3}%`, left: 0, right: 0, height: 1 }]} />
                ))}
              </View>
            ) : null}
            {focus ? (
              <>
                <View pointerEvents="none" style={[styles.focus, { left: focus.x - FOCUS / 2, top: focus.y - FOCUS / 2 }]} />
                {can.exposure ? (
                  <View
                    {...sun.panHandlers}
                    accessibilityRole="adjustable"
                    accessibilityLabel={t('Brightness')}
                    accessibilityValue={{ text: evName(ev) }}
                    accessibilityActions={[
                      { name: 'increment', label: t('Brighter') },
                      { name: 'decrement', label: t('Darker') },
                    ]}
                    onAccessibilityAction={(event) => brighter(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
                    hitSlop={14}
                    style={[styles.sun, { left: focus.x + FOCUS / 2 + 28 <= screenWidth ? focus.x + FOCUS / 2 + 4 : focus.x - FOCUS / 2 - 28, top: focus.y - 12 }]}
                  >
                    <CameraGlyph name="sun" color={FOCUS_INK} size={20} />
                  </View>
                ) : null}
              </>
            ) : null}
            {counting > 0 ? (
              <View pointerEvents="none" style={styles.center}>
                <Text color="#FFFFFF" style={[styles.count, styles.shadow]}>
                  {counting}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* The top row: Close, the lock (or the clock while it records), the flash (the light for videos), More. */}
        <View style={[styles.top, { paddingTop: insets.top + space.sm }]}>
          <Pressable onPress={close} disabled={recording || closing} accessibilityRole="button" accessibilityLabel={t('Close')} onLongPress={() => hintOf(t('Close'))} hitSlop={4} style={({ pressed }) => [styles.round, styles.round46, { backgroundColor: ink.glass, borderColor: ink.edge }, (recording || closing) && styles.dim, pressed && styles.pressed]}>
            <CameraGlyph name="close" color={ink.sign} />
          </Pressable>
          <View style={styles.middle}>
            {recording ? (
              <View accessibilityRole="timer" accessibilityLabel={clockOf(seconds)} style={[styles.pill, styles.clock, { backgroundColor: ink.glass, borderColor: ink.edge }]}>
                <View style={styles.redDot} />
                <Text color={ink.sign} style={styles.clockText}>
                  {clockOf(seconds)}
                </Text>
              </View>
            ) : handOver ? null : (
              <Pressable
                onPress={openLock}
                accessibilityRole="button"
                accessibilityLabel={lockSentence}
                style={({ pressed }) => [styles.pill, styles.lock, { backgroundColor: ink.glass, borderColor: ink.edge }, pressed && styles.pressed]}
              >
                <CameraGlyph name="lock" color={ink.accent} size={16} />
                <Text color={ink.sign} variant="caption" numberOfLines={1} style={styles.lockText}>
                  {t('All encrypted')}
                </Text>
              </Pressable>
            )}
          </View>
          {can.flash
            ? mode === 'video'
              ? glassButton('light', 'light', lightLabel, () => setTorch((on) => !on), { on: torch, selected: torch })
              : // With the exposure by hand the camera meters no flash: none then.
                glassButton('flash', flashIcon, flashLabel, () => setFlash(nextFlash), { disabled: byHand || stackOn })
            : null}
          {recording ? null : glassButton('more', 'more', moreLabel, () => setMore((m) => !m), { on: more, selected: more })}
        </View>

        {/* More: the tiles, and Brightness below them. */}
        {more && !recording ? (
          <View style={[styles.sheet, { top: insets.top + space.sm + 46 + space.sm, backgroundColor: ink.sheet, borderColor: ink.edge }]}>
            <View style={styles.tiles}>{tiles}</View>
            {can.exposure && !byHand ? (
              <View style={styles.slideRow}>
                <CameraGlyph name="sun" color={ink.sign} size={20} />
                <Text color={ink.sign} variant="caption" style={styles.bold}>
                  {t('Brightness')}
                </Text>
                <Slide fraction={exposureFraction(exposure, can.exposureMin, can.exposureMax)} ink={ink} onSlide={(f) => exposeAt(exposureAt(f, can.exposureMin, can.exposureMax))} onStep={brighter} value={evName(ev)} />
                <Pressable onPress={() => exposeAt(0)} disabled={exposure === 0} accessibilityRole="button" accessibilityLabel={`${t('Brightness')} ${evName(ev)}`} hitSlop={8}>
                  <Text color={ink.sign} variant="caption" style={styles.ev}>
                    {evName(ev)}
                  </Text>
                </Pressable>
              </View>
            ) : null}
            {proOn && can.pro ? (
              <View style={styles.proRows}>
                <ProRow ink={ink} name={t('Sensitivity (ISO)')} value={proIso > 0 ? String(proIso) : t('Automatic')} onStep={(by) => exposeByHand(by, 0)} onAuto={exposeAuto} />
                <ProRow ink={ink} name={t('Shutter speed')} value={proShutter > 0 ? shutterName(proShutter) : t('Automatic')} onStep={(by) => exposeByHand(0, by)} onAuto={exposeAuto} />
                {can.pro.focusNear > 0 ? (
                  <ProRow ink={ink} name={t('Focus')} value={proFocus >= 0 ? focusName(proFocus) : t('Automatic')} onStep={(by) => setProFocus((v) => proStep(focusScale(can.pro!.focusNear), v, by))} onAuto={() => setProFocus(-1)} />
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Pro's settings, while More is closed: what is set by hand (#230). */}
        {proOn && !more && proLine ? (
          <View pointerEvents="none" accessible accessibilityLabel={`Pro: ${proLine}`} style={[styles.proChip, { top: insets.top + space.sm + 46 + space.sm + ((lockOpen || handOver) && !recording ? 56 : 0), backgroundColor: ink.glass, borderColor: ink.edge }]}>
            <Text color={ink.sign} variant="caption" style={styles.bold} numberOfLines={1}>
              {proLine}
            </Text>
          </View>
        ) : null}

        {/* The histogram: how bright the picture is, dark at the left, bright at the right (#230). */}
        {histogram && !more ? (
          <HistogramPanel feed={histogramFeed} ink={ink} top={insets.top + space.sm + 46 + space.sm + ((lockOpen || handOver) && !recording ? 56 : 0)} />
        ) : null}

        {/* The lock's whole sentence (and what a card's photo becomes), in a pill of its own under the row. */}
        {(lockOpen || handOver) && !recording && !more ? (
          <View pointerEvents="none" style={[styles.hint, { top: insets.top + space.sm + 46 + space.sm }]}>
            <View style={[styles.pill, styles.toast, styles.sentence, { backgroundColor: ink.sheet, borderColor: ink.edge }]}>
              <CameraGlyph name="lock" color={ink.accent} size={16} />
              <Text color={ink.sign} variant="caption" style={[styles.bold, styles.sentenceText]}>
                {lockSentence}
              </Text>
            </View>
          </View>
        ) : null}

        {hint ? (
          <View pointerEvents="none" style={[styles.hint, { top: insets.top + space.sm + 46 + space.sm + ((lockOpen || handOver) && !recording && !more ? 56 : 0) }]}>
            <View style={[styles.pill, styles.toast, { backgroundColor: ink.sheet, borderColor: ink.edge }]}>
              <Text color={ink.sign} variant="caption">
                {hint}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Without the camera, or when something went wrong: a card in the middle that says why. */}
        {allowed !== 'yes' && allowed !== 'asking' ? (
          <View style={styles.cardRoom} pointerEvents="box-none">
            <View style={[styles.card, { backgroundColor: ink.sheet, borderColor: ink.edge }]}>
              <Text color={ink.sign} style={styles.centered}>
                {t('Erevos may not use the camera. Allow it in the phone settings to take photos.')}
              </Text>
              {allowed === 'no' ? <Button title={t('Allow the camera')} compact onPress={() => void ask()} /> : null}
            </View>
          </View>
        ) : note ? (
          <View style={styles.cardRoom} pointerEvents="box-none">
            <View style={[styles.card, { backgroundColor: ink.sheet, borderColor: ink.edge }]}>
              <Text color={ink.sign} style={styles.centered}>
                {note}
              </Text>
              <Button title={t('OK')} compact onPress={() => setNote('')} />
            </View>
          </View>
        ) : null}

        <View style={[styles.bottom, { paddingBottom: insets.bottom + space.lg }]} pointerEvents="box-none">
          {toast ? (
            <View accessibilityLiveRegion="polite" style={[styles.pill, styles.toast, { backgroundColor: ink.glass, borderColor: ink.edge }]}>
              <CameraGlyph name={processing >= 0 ? 'moon' : 'lock'} color={ink.accent} size={18} />
              <Text color={ink.sign} variant="caption" style={styles.bold}>
                {toast}
              </Text>
            </View>
          ) : null}
          {stops.length > 1 || macroHere ? (
            <View style={[styles.zooms, { backgroundColor: ink.glass, borderColor: ink.edge }]}>
              {macroHere ? (
                <Pressable
                  key="macro"
                  disabled={recording || busy}
                  onPress={() => rebinding(() => setMacro((on) => !on))}
                  onLongPress={() => hintOf(macro ? t('Macro on') : t('Macro off'))}
                  accessibilityRole="switch"
                  accessibilityLabel={t('Macro')}
                  accessibilityState={{ checked: macro }} aria-checked={macro}
                  hitSlop={4}
                  style={[styles.zoom, macro && [styles.zoomOn, { backgroundColor: ink.sign }]]}
                >
                  <CameraGlyph name="macro" color={macro ? ink.onSign : ink.sign} size={18} />
                </Pressable>
              ) : null}
              {(stops.length > 1 ? stops : []).map((stop, i) => {
                const next = stops[i + 1] ?? Infinity;
                const on = zoom >= stop - 0.05 && zoom < next - 0.05;
                return (
                  <Pressable
                    key={stop}
                    onPress={() => setZoom(stop)}
                    accessibilityRole="button"
                    accessibilityLabel={t('Zoom {n}', { n: zoomName(stop) })}
                    accessibilityState={{ selected: on }}
                    hitSlop={4}
                    style={[styles.zoom, on && [styles.zoomOn, { backgroundColor: ink.sign }]]}
                  >
                    <Text color={on ? ink.onSign : ink.sign} variant="caption" style={on ? styles.zoomOnText : styles.bold}>
                      {on ? zoomName(Math.round(zoom * 10) / 10) : zoomName(stop).replace('×', '')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {showModes ? (
            <View style={styles.modes}>
              {modes.map((m) => (
                <Pressable
                  key={m}
                  disabled={recording || busy}
                  onPress={() => m !== mode && rebinding(() => setMode(m))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: mode === m }}
                  hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}
                  style={styles.mode}
                >
                  <Text color="#FFFFFF" variant="body" style={[styles.shadow, mode === m ? styles.modeOn : styles.modeOff]}>
                    {modeNames[m]}
                  </Text>
                  <View style={[styles.modeDot, { backgroundColor: mode === m ? ink.accent : 'transparent' }]} />
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={styles.controls}>
            {showCollection ? (
              <View style={styles.sideColumn}>
                <Animated.View
                  accessible
                  accessibilityLabel={t('{n} in the Collection', { n: taken })}
                  style={[styles.collection, { backgroundColor: ink.glass, borderColor: ink.edge, transform: [{ scale: bump }] }]}
                >
                  <CameraGlyph name="lock" color={ink.accent} size={15} />
                  <Text color={ink.sign} style={styles.collectionCount}>
                    {taken}
                  </Text>
                </Animated.View>
                <Text color="#FFFFFF" style={[styles.collectionWord, styles.shadow]} numberOfLines={1} importantForAccessibility="no">
                  {t('in the Collection')}
                </Text>
              </View>
            ) : (
              <View style={styles.side} />
            )}
            <Pressable
              onPress={press}
              disabled={allowed !== 'yes' || !ready || (busy && !recording) || closing}
              accessibilityRole="button"
              accessibilityLabel={mode !== 'video' ? t('Take a photo') : recording ? t('Stop') : t('Record a video')}
              style={({ pressed }) => [styles.shutter, (busy || !ready) && !recording && processing < 0 && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.shutterInside, mode === 'video' && styles.shutterVideo, recording && styles.shutterStop, processing >= 0 && styles.shutterWaiting]} />
              {processing >= 0 ? (
                <Svg width={RING} height={RING} style={styles.ring} pointerEvents="none">
                  <Circle cx={RING / 2} cy={RING / 2} r={RING / 2 - 3} stroke="rgba(255,255,255,0.3)" strokeWidth={4} fill="none" />
                  <Circle
                    cx={RING / 2}
                    cy={RING / 2}
                    r={RING / 2 - 3}
                    stroke={ink.accent}
                    strokeWidth={4}
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${(2 * Math.PI * (RING / 2 - 3) * Math.min(100, Math.max(1, processing))) / 100} 999`}
                    transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
                  />
                </Svg>
              ) : null}
            </Pressable>
            {can.front
              ? glassButton('flip', 'flip', t('Turn the camera'), () => rebinding(() => setFacing((f) => (f === 'back' ? 'front' : 'back'))), { disabled: recording || busy, size: 56 })
              : <View style={styles.side} />}
          </View>
        </View>
      </View>
    </ScreenModal>
  );
}

// The Brightness slider in More: a drag along it, or TalkBack's up and down, sets the exposure.
function Slide({ fraction, ink, onSlide, onStep, value }: { fraction: number; ink: ReturnType<typeof cameraInks>; onSlide: (fraction: number) => void; onStep: (step: number) => void; value: string }) {
  const width = useRef(1);
  const start = useRef(0);
  const slide = useRef(onSlide);
  slide.current = onSlide;
  const fingers = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          start.current = event.nativeEvent.locationX;
          slide.current(start.current / width.current);
        },
        onPanResponderMove: (_event, gesture) => slide.current((start.current + gesture.dx) / width.current),
      }),
    [],
  );
  const at = `${Math.min(1, Math.max(0, fraction)) * 100}%` as const;
  return (
    <View
      {...fingers.panHandlers}
      onLayout={(event: LayoutChangeEvent) => (width.current = Math.max(1, event.nativeEvent.layout.width))}
      accessibilityRole="adjustable"
      accessibilityLabel={t('Brightness')}
      accessibilityValue={{ text: value }}
      accessibilityActions={[
        { name: 'increment', label: t('Brighter') },
        { name: 'decrement', label: t('Darker') },
      ]}
      onAccessibilityAction={(event) => onStep(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={styles.slide}
    >
      <View pointerEvents="none" style={[styles.track, { backgroundColor: ink.track }]}>
        <View style={[styles.trackFill, { width: at, backgroundColor: ink.accent }]} />
      </View>
      <View pointerEvents="none" style={[styles.thumb, { left: at }]} />
    </View>
  );
}

const FOCUS = 72;
const FOCUS_INK = '#FDE68A';
const RING = 98;

// One setting of Pro (#230): its name, a step down, its value (a tap sets it back to Automatic), a
// step up; for TalkBack one control, its up and down the steps.
function ProRow({ ink, name, value, onStep, onAuto }: { ink: ReturnType<typeof cameraInks>; name: string; value: string; onStep: (by: 1 | -1) => void; onAuto: () => void }) {
  const button = (by: 1 | -1) => (
    <Pressable onPress={() => onStep(by)} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden hitSlop={6} style={({ pressed }) => [styles.proStep, { backgroundColor: ink.tile }, pressed && styles.pressed]}>
      <Text color={ink.sign} style={styles.proSign}>
        {by > 0 ? '+' : '−'}
      </Text>
    </Pressable>
  );
  return (
    <View
      style={styles.proRow}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={name}
      accessibilityValue={{ text: value }}
      accessibilityHint={t('Tap to set it back to automatic')}
      accessibilityActions={[{ name: 'increment', label: t('Step up') }, { name: 'decrement', label: t('Step down') }, { name: 'activate' }]}
      onAccessibilityAction={(event) => {
        const action = event.nativeEvent.actionName;
        if (action === 'activate') onAuto();
        else onStep(action === 'increment' ? 1 : -1);
      }}
    >
      <Text color={ink.sign} variant="caption" style={[styles.bold, styles.proName]} numberOfLines={1}>
        {name}
      </Text>
      {button(-1)}
      <Pressable onPress={onAuto} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden hitSlop={4} style={styles.proValue}>
        <Text color={ink.sign} variant="caption" style={styles.bold} numberOfLines={1}>
          {value}
        </Text>
      </Pressable>
      {button(1)}
    </View>
  );
}

// The histogram (#230): how bright the picture is, dark at the left, bright at the right, as the
// camera tells it (CameraPreview.kt histogramOf). Its bars are its own state, fed by the camera's
// event through `feed`, so the rest of the camera is not drawn again for them.
function HistogramPanel({ feed, ink, top }: { feed: { current: ((bins: number[]) => void) | null }; ink: { glass: string; edge: string; sign: string }; top: number }) {
  const [bins, setBins] = useState<number[]>([]);
  useEffect(() => {
    feed.current = setBins;
    return () => {
      feed.current = null;
    };
  }, [feed]);
  if (bins.length === 0) return null;
  return (
    <View pointerEvents="none" accessible accessibilityLabel={t('Histogram')} style={[styles.histogram, { top, backgroundColor: ink.glass, borderColor: ink.edge }]}>
      {bins.map((value, i) => (
        <View key={i} style={[styles.histogramBar, { height: `${Math.max(2, Math.min(100, value / 10))}%`, backgroundColor: ink.sign }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' },
  shadow: { textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  shadeTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 170 },
  shadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 300 },
  shadeLight: { opacity: 0.45 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  middle: { flex: 1, alignItems: 'center' },
  round: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  round46: { width: 46, height: 46, borderRadius: 23 },
  dim: { opacity: 0.45 },
  pressed: { opacity: 0.7 },
  pill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  lock: { minHeight: 34, borderRadius: 17, gap: 7, paddingLeft: 10, paddingRight: 13, paddingVertical: 6, maxWidth: '100%' },
  lockText: { fontWeight: '600', flexShrink: 1 },
  clock: { height: 36, borderRadius: 18, gap: 8, paddingHorizontal: 14 },
  clockText: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  redDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#EF4444', boxShadow: '0 0 10px #EF4444' },
  hint: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  sheet: { position: 'absolute', left: 12, right: 12, borderRadius: 26, padding: 14, borderWidth: 1 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // At least 80 points, so a long name («Χρονόμετρο», «Temporizador») keeps whole on a line; more
  // than fit in a row go on to the next.
  tile: { flexGrow: 1, flexBasis: 80, minWidth: 80, minHeight: 72, borderRadius: 18, paddingTop: 12, paddingBottom: 10, paddingHorizontal: 3, alignItems: 'center', gap: 4 },
  tileName: { fontWeight: '600', textAlign: 'center', fontSize: 12, lineHeight: 15 },
  sentence: { marginHorizontal: 14 },
  sentenceText: { flexShrink: 1 },
  slideRow: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  bold: { fontWeight: '600' },
  ev: { fontWeight: '600', minWidth: 36, textAlign: 'right', fontVariant: ['tabular-nums'] },
  slide: { flex: 1, height: 44, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  trackFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 3 },
  thumb: { position: 'absolute', top: 11, width: 22, height: 22, marginLeft: -11, borderRadius: 11, backgroundColor: '#FFFFFF', boxShadow: '0 1px 6px rgba(0,0,0,0.35)' },
  cardRoom: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  card: { borderRadius: 26, borderWidth: 1, padding: space.lg, gap: space.md, alignItems: 'center', maxWidth: 360 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: 14 },
  toast: { borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10, gap: 10, maxWidth: '92%' },
  zooms: { flexDirection: 'row', alignItems: 'center', height: 44, borderRadius: 22, padding: 4, gap: 2, borderWidth: 1 },
  histogram: { position: 'absolute', left: space.lg, width: 136, height: 56, borderRadius: 12, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 6, flexDirection: 'row', alignItems: 'flex-end', gap: 0.5, opacity: 0.92 },
  proRows: { marginTop: 10, gap: 6 },
  proRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  proName: { flex: 1 },
  proStep: { width: 44, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  proSign: { fontSize: 20, lineHeight: 24, fontWeight: '600' },
  proValue: { minWidth: 76, alignItems: 'center', paddingVertical: 8 },
  proChip: { position: 'absolute', right: space.lg, maxWidth: 220, height: 32, borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, justifyContent: 'center', opacity: 0.92 },
  histogramBar: { flex: 1, borderTopLeftRadius: 1, borderTopRightRadius: 1, opacity: 0.85 },
  zoom: { minWidth: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  zoomOn: { minWidth: 44 },
  zoomOnText: { fontWeight: '700' },
  modes: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 20 },
  mode: { alignItems: 'center', gap: 4, minHeight: 32, justifyContent: 'center' },
  modeOn: { fontWeight: '800' },
  modeOff: { fontWeight: '600', opacity: 0.75 },
  modeDot: { width: 6, height: 6, borderRadius: 3 },
  controls: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  side: { width: 56, height: 56 },
  sideColumn: { width: 56, alignItems: 'center', gap: 4 },
  collection: { width: 56, height: 56, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 1 },
  collectionCount: { fontSize: 16, lineHeight: 20, fontWeight: '800' },
  collectionWord: { fontSize: 11, fontWeight: '600', width: 84, textAlign: 'center' },
  shutter: { width: 82, height: 82, borderRadius: 41, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 24px rgba(0,0,0,0.35)' },
  shutterInside: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#FFFFFF' },
  shutterVideo: { backgroundColor: '#EF4444' },
  shutterStop: { width: 30, height: 30, borderRadius: 8 },
  shutterWaiting: { opacity: 0.85 },
  ring: { position: 'absolute', left: (82 - 8 - RING) / 2, top: (82 - 8 - RING) / 2 },
  gridLine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.38)' },
  focus: { position: 'absolute', width: FOCUS, height: FOCUS, borderRadius: 20, borderWidth: 1.5, borderColor: FOCUS_INK },
  sun: { position: 'absolute', width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 96, lineHeight: 110, fontWeight: '700' },
});
