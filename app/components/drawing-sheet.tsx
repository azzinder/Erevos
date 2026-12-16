// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { DRAW_H, DRAW_INKS, DRAW_MOST_POINTS, DRAW_MOST_STROKES, DRAW_W, DRAW_WIDTHS, drawnPoints, drawPoint, erase, onPage, packDrawing } from '../lib/drawing';
import { t } from '../lib/i18n';
import { SKETCH_GROUND, strokePath, type Stroke } from '../lib/sketch';
import { useColors } from '../theme/context';
import { radius, space, withAlpha } from '../theme/colors';
import { Button, Row, Text } from './ui';
import { ScreenModal } from './behind-lock';

// A drawing kept as a note (#231 phase Δ, lib/drawing.ts): a white page to draw on with a finger or
// a pen, four pens (the finest for handwriting), the inks of the sketch (#189), an eraser that takes
// a whole stroke it touches, Undo and Redo, and Keep. Opened again on a drawing kept, it goes on
// from it. A window of its own, not a sheet: a sheet scrolls, and would take the strokes for a scroll.

/** A drawing's strokes on its page, `shown` points across: drawn anew only when a stroke is added or taken. */
export const DrawnPage = memo(function DrawnPage({ strokes, shown }: { strokes: readonly Stroke[]; shown: number }) {
  return (
    <Svg width={shown} height={(shown * DRAW_H) / DRAW_W} viewBox={`0 0 ${DRAW_W} ${DRAW_H}`} pointerEvents="none">
      <Rect width={DRAW_W} height={DRAW_H} fill={SKETCH_GROUND} />
      {strokes.map((stroke, i) => (
        <Path key={i} d={strokePath(stroke.points)} stroke={stroke.ink} strokeWidth={stroke.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
});

/** At most so wide the page is shown, on a tablet or a computer. */
const MOST_SHOWN = 560;
/** The most steps Undo goes back. */
const MOST_UNDO = 100;

type Tool = 'pen' | 'erase';

export function DrawingSheet({ visible, from, onClose, onKeep }: { visible: boolean; from: readonly Stroke[] | null; onClose: () => void; onKeep: (d: string) => Promise<void> | void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // The page as large as the window leaves it, under the title and above the tools.
  const shown = Math.max(140, Math.floor(Math.min(width - 2 * space.md, ((height - insets.top - insets.bottom - 360) * DRAW_W) / DRAW_H, MOST_SHOWN)));
  const [strokes, setStrokes] = useState<readonly Stroke[]>([]);
  const [drawing, setDrawing] = useState<Stroke | null>(null);
  const [ink, setInk] = useState(DRAW_INKS[0]);
  const [pen, setPen] = useState(DRAW_WIDTHS[0]);
  const [tool, setTool] = useState<Tool>('pen');
  // The strokes before each change, for Undo, and those undone, for Redo.
  const [back, setBack] = useState<(readonly Stroke[])[]>([]);
  const [ahead, setAhead] = useState<(readonly Stroke[])[]>([]);
  const [keeping, setKeeping] = useState(false);
  const [failed, setFailed] = useState('');
  const [leaving, setLeaving] = useState(false);
  // The strokes it opened with: changed, once the strokes are others.
  const start = useRef<readonly Stroke[]>([]);
  useEffect(() => {
    if (!visible) return;
    start.current = from ?? [];
    now.current.strokes = start.current;
    setStrokes(start.current);
    setDrawing(null);
    setBack([]);
    setAhead([]);
    setTool('pen');
    setKeeping(false);
    setFailed('');
    setLeaving(false);
  }, [visible, from]);

  // What the responder reads, kept current without making it anew on each point.
  const now = useRef({ shown, ink, pen, tool, strokes: strokes as readonly Stroke[], stroke: null as Stroke | null, erasing: false });
  now.current.shown = shown;
  now.current.ink = ink;
  now.current.pen = pen;
  now.current.tool = tool;
  now.current.strokes = strokes;

  /** The strokes as `next`, the ones before kept for Undo; nothing undone stays to redo. */
  function changeTo(next: readonly Stroke[], step = true) {
    const was = now.current.strokes;
    if (next === was) return;
    if (step) setBack((b) => [...b, was].slice(-MOST_UNDO));
    setAhead([]);
    now.current.strokes = next;
    setStrokes(next);
    setLeaving(false);
  }

  function eraseAt(x: number, y: number) {
    const next = erase(now.current.strokes, x, y);
    if (next === now.current.strokes) return;
    // One drag of the eraser is one step back.
    changeTo(next, !now.current.erasing);
    now.current.erasing = true;
  }

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const [x, y] = onPage(e.nativeEvent.locationX, e.nativeEvent.locationY, now.current.shown);
          if (now.current.tool === 'erase') {
            now.current.erasing = false;
            eraseAt(x, y);
            return;
          }
          const stroke = drawPoint({ ink: now.current.ink, width: now.current.pen, points: [] }, x, y, drawnPoints(now.current.strokes));
          now.current.stroke = stroke;
          setDrawing(stroke);
        },
        onPanResponderMove: (e) => {
          const [x, y] = onPage(e.nativeEvent.locationX, e.nativeEvent.locationY, now.current.shown);
          if (now.current.tool === 'erase') {
            eraseAt(x, y);
            return;
          }
          const stroke = now.current.stroke;
          if (!stroke) return;
          const next = drawPoint(stroke, x, y, drawnPoints(now.current.strokes));
          if (next === stroke) return;
          now.current.stroke = next;
          setDrawing(next);
        },
        onPanResponderRelease: () => finish(),
        onPanResponderTerminate: () => finish(),
      }),
    [],
  );
  function finish() {
    now.current.erasing = false;
    const stroke = now.current.stroke;
    now.current.stroke = null;
    setDrawing(null);
    if (stroke && stroke.points.length >= 2 && now.current.strokes.length < DRAW_MOST_STROKES) changeTo([...now.current.strokes, stroke]);
  }

  const changed = strokes !== start.current;
  /** Leaving with a change made asks once; with none it leaves. */
  function leave() {
    if (changed && !leaving) setLeaving(true);
    else onClose();
  }
  function undo() {
    const was = back[back.length - 1];
    if (!was) return;
    setBack(back.slice(0, -1));
    setAhead((a) => [...a, strokes]);
    now.current.strokes = was;
    setStrokes(was);
  }
  function redo() {
    const next = ahead[ahead.length - 1];
    if (!next) return;
    setAhead(ahead.slice(0, -1));
    setBack((b) => [...b, strokes]);
    now.current.strokes = next;
    setStrokes(next);
  }

  async function keep() {
    if (!strokes.length || keeping) return;
    setKeeping(true);
    setFailed('');
    try {
      await onKeep(packDrawing(strokes));
    } catch (error) {
      setFailed((error instanceof Error ? error.message : String(error)).split('\n')[0]);
    }
    setKeeping(false);
  }

  const tall = (shown * DRAW_H) / DRAW_W;
  const full = drawnPoints(strokes) >= DRAW_MOST_POINTS - 50 || strokes.length >= DRAW_MOST_STROKES;
  return (
    <ScreenModal visible={visible} animationType="slide" onRequestClose={leave} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.sm, paddingHorizontal: space.md, gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="title" accessibilityRole="header">
            {t('Drawing')}
          </Text>
          <Button title={t('Cancel')} kind="ghost" compact onPress={leave} />
        </Row>
        <View style={{ alignItems: 'center' }}>
          <View
            {...responder.panHandlers}
            accessibilityLabel={tool === 'erase' ? t('Touch a stroke to erase it') : t('Draw or write here with your finger')}
            style={{ width: shown, height: tall, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: withAlpha(colors.text, 0.15), backgroundColor: SKETCH_GROUND }}
          >
            <DrawnPage strokes={strokes} shown={shown} />
            {drawing ? (
              <View style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
                <Svg width={shown} height={tall} viewBox={`0 0 ${DRAW_W} ${DRAW_H}`}>
                  <Path d={strokePath(drawing.points)} stroke={drawing.ink} strokeWidth={drawing.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </View>
            ) : null}
          </View>
        </View>
        <Row style={{ justifyContent: 'center', gap: space.xs, flexWrap: 'wrap' }}>
          {DRAW_INKS.map((one, i) => (
            <Pressable
              key={one}
              onPress={() => {
                setInk(one);
                setTool('pen');
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: tool === 'pen' && ink === one }}
              accessibilityLabel={t('Ink {n}', { n: i + 1 })}
              hitSlop={4}
              style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: tool === 'pen' && ink === one ? 3 : 0, borderColor: colors.text }}
            >
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: one, borderWidth: 1, borderColor: withAlpha(colors.text, 0.45) }} />
            </Pressable>
          ))}
        </Row>
        <Row style={{ justifyContent: 'center', gap: space.xs, flexWrap: 'wrap' }}>
          {DRAW_WIDTHS.map((one, i) => (
            <Pressable
              key={one}
              onPress={() => {
                setPen(one);
                setTool('pen');
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: tool === 'pen' && pen === one }}
              accessibilityLabel={[t('Pen for handwriting'), t('Fine pen'), t('Middle pen'), t('Broad pen')][i]}
              style={{ width: 52, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: tool === 'pen' && pen === one ? withAlpha(colors.primary, 0.18) : 'transparent' }}
            >
              <View style={{ width: 40, height: 28, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: SKETCH_GROUND }}>
                <View style={{ width: 28, height: Math.max(1.5, Math.round(one / 2.5)), borderRadius: 8, backgroundColor: ink }} />
              </View>
            </Pressable>
          ))}
          <Pressable
            onPress={() => setTool(tool === 'erase' ? 'pen' : 'erase')}
            accessibilityRole="button"
            accessibilityState={{ selected: tool === 'erase' }}
            accessibilityLabel={t('Eraser')}
            style={{ minWidth: 52, height: 44, paddingHorizontal: space.sm, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: tool === 'erase' ? withAlpha(colors.primary, 0.18) : 'transparent', borderWidth: 1, borderColor: withAlpha(colors.text, 0.2) }}
          >
            <Text>{t('Eraser')}</Text>
          </Pressable>
        </Row>
        {full ? (
          <Text tone="muted" style={{ textAlign: 'center' }}>
            {t('The drawing is full: erase something to draw more.')}
          </Text>
        ) : null}
        {failed ? (
          <Text tone="muted" style={{ textAlign: 'center' }}>
            {failed}
          </Text>
        ) : null}
        {leaving ? (
          <View accessibilityRole="alert" style={{ gap: space.sm, alignItems: 'center' }}>
            <Text style={{ textAlign: 'center' }}>{t('Leave without keeping the changes?')}</Text>
            <Row style={{ justifyContent: 'center', gap: space.sm }}>
              <Button title={t('Leave')} kind="secondary" compact onPress={onClose} />
              <Button title={t('Keep drawing')} compact onPress={() => setLeaving(false)} />
            </Row>
          </View>
        ) : null}
        <Row style={{ justifyContent: 'center', gap: space.sm, flexWrap: 'wrap' }}>
          <Button title={t('Undo')} kind="secondary" compact disabled={!back.length || keeping} onPress={undo} />
          <Button title={t('Redo')} kind="secondary" compact disabled={!ahead.length || keeping} onPress={redo} />
          <Button title={t('Erase all')} kind="secondary" compact disabled={!strokes.length || keeping} onPress={() => changeTo([])} />
          <Button title={t('Keep')} compact disabled={!strokes.length || !changed} loading={keeping} onPress={() => void keep()} />
        </Row>
      </View>
    </ScreenModal>
  );
}
