// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { t } from '../lib/i18n';
import { CAN_FIND_FACES, drawMarks, findFaces } from '../lib/photo-edit';
import { boxOf, changed, COVER_INK, gripAt, isCut, LEAST_COVER, LINE_WIDTHS, linePoint, MOST_COVERS, moveGrip, NO_MARKS, pointsOf, WHOLE_PHOTO, type Box, type Grip, type Line, type Marks } from '../lib/photo-marks';
import type { ChosenPhoto } from '../lib/pick-photo';
import { SKETCH_INKS } from '../lib/sketch';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

import { ScreenModal } from './behind-lock';
import { Button, Chip, Row, Text } from './ui';

type Mode = 'cover' | 'cut' | 'draw';

const INKS = ['#FFFFFF', ...SKETCH_INKS];

/**
 * A photo before it goes: a finger over a face or a name covers it with solid black, cuts the photo,
 * or draws on it (lib/photo-marks.ts). Done gives the photo drawn anew (`onDone`); the one it was
 * stays as it is until then. A window of its own, as the sketch: a sheet would scroll under a finger.
 */
export function PhotoEdit({ photo, onClose, onDone }: { photo: ChosenPhoto; onClose: () => void; onDone: (photo: ChosenPhoto) => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const roomWide = Math.max(160, Math.min(window.width - 2 * space.md, 900));
  const roomTall = Math.max(160, window.height - insets.top - insets.bottom - 270);
  const scale = Math.min(roomWide / Math.max(1, photo.w), roomTall / Math.max(1, photo.h));
  const wide = Math.max(1, Math.round(photo.w * scale));
  const tall = Math.max(1, Math.round(photo.h * scale));
  const [mode, setMode] = useState<Mode>('cover');
  const [marks, setMarks] = useState<Marks>(NO_MARKS);
  // The marks before each change, for Undo.
  const [before, setBefore] = useState<Marks[]>([]);
  const [under, setUnder] = useState<Marks | null>(null);
  const [ink, setInk] = useState(INKS[2]);
  const [pen, setPen] = useState(LINE_WIDTHS[1]);
  const [busy, setBusy] = useState<'faces' | 'done' | null>(null);
  const [said, setSaid] = useState('');
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  // What the finger does, kept current without making the responder anew on each point.
  const now = useRef({ mode, marks, ink, pen, wide, tall, busy, start: [0, 0] as [number, number], grip: null as Grip | null, line: null as Line | null, next: null as Marks | null });
  Object.assign(now.current, { mode, marks, ink, pen, wide, tall, busy });
  function keep(next: Marks) {
    setBefore((was) => [...was, now.current.marks]);
    setMarks(next);
    setSaid('');
  }
  const responder = useMemo(() => {
    const at = (x: number, y: number): [number, number] => [x / now.current.wide, y / now.current.tall];
    const end = () => {
      const { next } = now.current;
      now.current.next = null;
      now.current.line = null;
      setUnder(null);
      if (next) keep(next);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !now.current.busy,
      onMoveShouldSetPanResponder: () => !now.current.busy,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const n = now.current;
        n.start = at(e.nativeEvent.locationX, e.nativeEvent.locationY);
        if (n.mode === 'cut') n.grip = gripAt(n.marks.cut, ...n.start, { x: 36 / n.wide, y: 36 / n.tall });
        if (n.mode === 'draw') {
          n.line = linePoint({ ink: n.ink, width: n.pen, points: [] }, ...n.start, pointsOf(n.marks.lines));
          n.next = n.line.points.length > 0 ? { ...n.marks, lines: [...n.marks.lines, n.line] } : null;
          setUnder(n.next);
        }
      },
      onPanResponderMove: (_, g) => {
        const n = now.current;
        const [dx, dy] = at(g.dx, g.dy);
        const [x, y] = [n.start[0] + dx, n.start[1] + dy];
        if (n.mode === 'cover') {
          if (n.marks.covers.length >= MOST_COVERS || Math.hypot(g.dx, g.dy) < 6) return;
          n.next = { ...n.marks, covers: [...n.marks.covers, boxOf(...n.start, x, y, LEAST_COVER)] };
        } else if (n.mode === 'cut') {
          if (!n.grip) return;
          n.next = { ...n.marks, cut: moveGrip(n.marks.cut, n.grip, dx, dy) };
        } else {
          if (!n.line) return;
          const line = linePoint(n.line, x, y, pointsOf(n.marks.lines));
          if (line === n.line) return;
          n.line = line;
          n.next = { ...n.marks, lines: [...n.marks.lines, line] };
        }
        setUnder(n.next);
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }, []);

  const shown = under ?? marks;

  function undo() {
    const last = before.at(-1);
    if (!last) return;
    setBefore(before.slice(0, -1));
    setMarks(last);
  }

  async function lookForFaces() {
    setBusy('faces');
    const faces: Box[] = await findFaces(photo).catch(() => []);
    if (!alive.current) return;
    setBusy(null);
    if (faces.length > 0) keep({ ...now.current.marks, covers: [...now.current.marks.covers, ...faces].slice(0, MOST_COVERS) });
    setSaid(faces.length > 0 ? t('Look at the whole photo: a face turned to the side, or small, is not always found. Cover it with your finger.') : t('No face was found. Cover it with your finger.'));
  }

  async function done() {
    if (!changed(marks)) return onClose();
    setBusy('done');
    try {
      const made = await drawMarks(photo, marks);
      // Closed meanwhile: nothing takes the new one.
      if (!alive.current) return made.drop();
      onDone(made);
    } catch {
      if (!alive.current) return;
      setBusy(null);
      setSaid(t('The photo could not be changed. It is as it was.'));
    }
  }

  const cut = shown.cut;
  const veil = 'rgba(0,0,0,0.6)';
  return (
    <ScreenModal visible animationType="fade" onRequestClose={() => (before.length > 0 ? undo() : onClose())} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.sm, paddingHorizontal: space.md, gap: space.md }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Button title={t('Cancel')} kind="ghost" compact onPress={onClose} />
          <Button title={t('Undo')} kind="ghost" compact disabled={before.length === 0 || busy !== null} onPress={undo} />
          <Button title={t('Done')} compact loading={busy === 'done'} disabled={busy !== null} onPress={() => void done()} />
        </Row>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View {...responder.panHandlers} accessibilityLabel={t('The photo. Move a finger over it.')} style={{ width: wide, height: tall }}>
            <Image source={{ uri: photo.uri }} style={{ width: wide, height: tall }} resizeMode="stretch" pointerEvents="none" />
            <Svg width={wide} height={tall} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
              {shown.lines.map((line, i) => (
                <Path key={i} d={pathOf(line.points, wide, tall)} stroke={line.ink} strokeWidth={Math.max(1, line.width * Math.max(wide, tall))} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              ))}
              {shown.covers.map((box, i) => (
                <Rect key={i} x={box.x * wide} y={box.y * tall} width={box.w * wide} height={box.h * tall} fill={COVER_INK} stroke={mode === 'cover' ? '#FFFFFF' : undefined} strokeOpacity={0.5} strokeWidth={1} />
              ))}
              {mode === 'cut' || isCut(shown) ? (
                <>
                  <Rect x={0} y={0} width={wide} height={cut.y * tall} fill={veil} />
                  <Rect x={0} y={(cut.y + cut.h) * tall} width={wide} height={(1 - cut.y - cut.h) * tall} fill={veil} />
                  <Rect x={0} y={cut.y * tall} width={cut.x * wide} height={cut.h * tall} fill={veil} />
                  <Rect x={(cut.x + cut.w) * wide} y={cut.y * tall} width={(1 - cut.x - cut.w) * wide} height={cut.h * tall} fill={veil} />
                  {mode === 'cut' ? (
                    <>
                      <Rect x={cut.x * wide} y={cut.y * tall} width={cut.w * wide} height={cut.h * tall} fill="none" stroke="#FFFFFF" strokeWidth={2} />
                      {[
                        [cut.x, cut.y],
                        [cut.x + cut.w, cut.y],
                        [cut.x, cut.y + cut.h],
                        [cut.x + cut.w, cut.y + cut.h],
                      ].map(([x, y], i) => (
                        <Rect key={i} x={x * wide - 9} y={y * tall - 9} width={18} height={18} rx={9} fill="#FFFFFF" stroke="#000000" strokeOpacity={0.4} />
                      ))}
                    </>
                  ) : null}
                </>
              ) : null}
            </Svg>
          </View>
        </View>
        {said ? (
          <Text variant="caption" tone="muted" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
            {said}
          </Text>
        ) : (
          <Text variant="caption" tone="faint" style={{ textAlign: 'center' }}>
            {mode === 'cover' ? t('Draw a box over a face, a name or a number: it goes solid black, and nothing under it leaves the phone.') : mode === 'cut' ? t('Move the corners, or the whole frame.') : t('Draw with your finger.')}
          </Text>
        )}
        {mode === 'draw' ? (
          <Row style={{ justifyContent: 'center', gap: space.xs, flexWrap: 'wrap' }}>
            {INKS.map((one, i) => (
              <Pressable
                key={one}
                onPress={() => setInk(one)}
                accessibilityRole="button"
                accessibilityState={{ selected: ink === one }}
                accessibilityLabel={t('Ink {n}', { n: i + 1 })}
                style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: ink === one ? 3 : 0, borderColor: colors.text }}
              >
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: one, borderWidth: 1, borderColor: withAlpha(colors.text, 0.45) }} />
              </Pressable>
            ))}
            {LINE_WIDTHS.map((one, i) => (
              <Pressable
                key={one}
                onPress={() => setPen(one)}
                accessibilityRole="button"
                accessibilityState={{ selected: pen === one }}
                accessibilityLabel={[t('Fine pen'), t('Middle pen'), t('Broad pen')][i]}
                style={{ width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pen === one ? withAlpha(colors.primary, 0.18) : 'transparent' }}
              >
                <View style={{ width: 22, height: 3 + i * 4, borderRadius: 6, backgroundColor: colors.text }} />
              </Pressable>
            ))}
          </Row>
        ) : null}
        <Row wrap style={{ justifyContent: 'center' }}>
          <Chip label={t('Cover')} selected={mode === 'cover'} onPress={() => setMode('cover')} />
          <Chip label={t('Cut')} selected={mode === 'cut'} onPress={() => setMode('cut')} />
          <Chip label={t('Draw')} selected={mode === 'draw'} onPress={() => setMode('draw')} />
          {mode === 'cover' && CAN_FIND_FACES ? <Button title={t('Find the faces')} kind="secondary" compact loading={busy === 'faces'} disabled={busy !== null} onPress={() => void lookForFaces()} /> : null}
          {mode === 'cut' && isCut(marks) ? <Button title={t('Whole photo')} kind="secondary" compact onPress={() => keep({ ...marks, cut: WHOLE_PHOTO })} /> : null}
        </Row>
      </View>
    </ScreenModal>
  );
}

function pathOf(points: readonly number[], wide: number, tall: number): string {
  let path = '';
  for (let i = 0; i + 1 < points.length; i += 2) path += `${i === 0 ? 'M' : 'L'}${(points[i] * wide).toFixed(1)} ${(points[i + 1] * tall).toFixed(1)}`;
  return points.length === 2 ? `${path}l0.1 0` : path;
}
