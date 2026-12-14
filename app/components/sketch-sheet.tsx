// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { t } from '../lib/i18n';
import { onSquare, pointCount, SKETCH_GROUND, SKETCH_INKS, SKETCH_PICTURE, SKETCH_SIDE, SKETCH_WIDTHS, sketchSvg, strokePath, withPoint, type Stroke } from '../lib/sketch';
import { svgImage } from '../lib/sticker-image';
import { useColors } from '../theme/context';
import { radius, space, withAlpha } from '../theme/colors';
import { Button, Row, Text } from './ui';
import { ScreenModal } from './behind-lock';

// A sketch with a finger (#189, Wire 6): a white square to draw on, a few inks and three widths,
// Undo and Clear, and Send, which makes the drawing a picture (lib/sketch.ts) and sends it as a photo
// goes, encrypted. A window of its own, not a sheet: a sheet scrolls, and would take the finger's
// strokes for a scroll.

/** The strokes already drawn: drawn anew only when one is added or taken, not on each point of the one under the finger. */
const Drawn = memo(function Drawn({ strokes, k }: { strokes: Stroke[]; k: number }) {
  return (
    <>
      {strokes.map((stroke, i) => (
        <Path key={i} d={strokePath(stroke.points)} transform={`scale(${k})`} stroke={stroke.ink} strokeWidth={stroke.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  );
});

/** At most so wide the square is shown, on a tablet or a computer. */
const MOST_SHOWN = 520;

export function SketchSheet({ visible, onClose, onSend }: { visible: boolean; onClose: () => void; onSend: (png: Uint8Array) => Promise<void> | void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // The square as large as the window leaves it, under the title and above the inks and the buttons.
  const shown = Math.max(160, Math.floor(Math.min(width - 2 * space.md, height - insets.top - insets.bottom - 260, MOST_SHOWN)));
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [drawing, setDrawing] = useState<Stroke | null>(null);
  const [ink, setInk] = useState(SKETCH_INKS[0]);
  const [pen, setPen] = useState(SKETCH_WIDTHS[1]);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  // What «Erase all» took, which Undo brings back; and whether leaving was asked with a drawing made.
  const [erased, setErased] = useState<Stroke[] | null>(null);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setErased(null);
    setLeaving(false);
    setStrokes([]);
    setDrawing(null);
    setSending(false);
    setFailed(false);
  }, [visible]);

  // What the responder reads, kept current without making it anew on each point.
  const now = useRef({ shown, ink, pen, held: 0, stroke: null as Stroke | null });
  now.current.shown = shown;
  now.current.ink = ink;
  now.current.pen = pen;
  now.current.held = pointCount(strokes);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const [x, y] = onSquare(e.nativeEvent.locationX, e.nativeEvent.locationY, now.current.shown);
          const stroke = withPoint({ ink: now.current.ink, width: now.current.pen, points: [] }, x, y, now.current.held);
          now.current.stroke = stroke;
          setDrawing(stroke);
        },
        onPanResponderMove: (e) => {
          const stroke = now.current.stroke;
          if (!stroke) return;
          const [x, y] = onSquare(e.nativeEvent.locationX, e.nativeEvent.locationY, now.current.shown);
          const next = withPoint(stroke, x, y, now.current.held);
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
    const stroke = now.current.stroke;
    now.current.stroke = null;
    setDrawing(null);
    if (stroke && stroke.points.length >= 2) {
      setErased(null);
      setLeaving(false);
      setStrokes((was) => [...was, stroke]);
    }
  }
  /** Leaving with a drawing made asks once; with none it leaves. */
  function leave() {
    if (strokes.length && !leaving) setLeaving(true);
    else onClose();
  }
  function undo() {
    if (erased) {
      setStrokes(erased);
      setErased(null);
    } else setStrokes((was) => was.slice(0, -1));
  }
  function eraseAll() {
    setErased(strokes);
    setStrokes([]);
  }

  async function send() {
    if (!strokes.length || sending) return;
    setSending(true);
    setFailed(false);
    const png = await svgImage(sketchSvg(strokes), SKETCH_PICTURE);
    if (!png) {
      setSending(false);
      setFailed(true);
      return;
    }
    await onSend(png);
    setSending(false);
  }

  const k = shown / SKETCH_SIDE;
  return (
    <ScreenModal visible={visible} animationType="slide" onRequestClose={leave} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.sm, paddingHorizontal: space.md, gap: space.md }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="title" accessibilityRole="header">
            {t('Sketch')}
          </Text>
          <Button title={t('Cancel')} kind="ghost" compact onPress={leave} />
        </Row>
        <View style={{ alignItems: 'center' }}>
          <View
            {...responder.panHandlers}
            accessibilityLabel={t('Draw here with your finger')}
            style={{ width: shown, height: shown, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: withAlpha(colors.text, 0.15), backgroundColor: SKETCH_GROUND }}
          >
            <Svg width={shown} height={shown} pointerEvents="none">
              <Rect width={shown} height={shown} fill={SKETCH_GROUND} />
              <Drawn strokes={strokes} k={k} />
              {drawing ? <Path d={strokePath(drawing.points)} transform={`scale(${k})`} stroke={drawing.ink} strokeWidth={drawing.width} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
            </Svg>
          </View>
        </View>
        <Row style={{ justifyContent: 'center', gap: space.sm, flexWrap: 'wrap' }}>
          {SKETCH_INKS.map((one, i) => (
            <Pressable
              key={one}
              onPress={() => setInk(one)}
              accessibilityRole="button"
              accessibilityState={{ selected: ink === one }}
              accessibilityLabel={t('Ink {n}', { n: i + 1 })}
              hitSlop={4}
              style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: ink === one ? 3 : 0, borderColor: colors.text }}
            >
              {/* A thin ring in the text's colour: the dark ink shows on a dark ground too. */}
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: one, borderWidth: 1, borderColor: withAlpha(colors.text, 0.45) }} />
            </Pressable>
          ))}
        </Row>
        <Row style={{ justifyContent: 'center', gap: space.sm }}>
          {SKETCH_WIDTHS.map((one, i) => (
            <Pressable
              key={one}
              onPress={() => setPen(one)}
              accessibilityRole="button"
              accessibilityState={{ selected: pen === one }}
              accessibilityLabel={[t('Fine pen'), t('Middle pen'), t('Broad pen')][i]}
              style={{ width: 52, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pen === one ? withAlpha(colors.primary, 0.18) : 'transparent' }}
            >
              {/* The pen on the sketch's own ground, so every ink shows as it will be drawn. */}
              <View style={{ width: 40, height: 28, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: SKETCH_GROUND }}>
                <View style={{ width: 28, height: Math.max(2, Math.round(one / 2.5)), borderRadius: 8, backgroundColor: ink }} />
              </View>
            </Pressable>
          ))}
        </Row>
        {failed ? (
          <Text tone="muted" style={{ textAlign: 'center' }}>
            {t('The sketch could not be made into a picture. Try again.')}
          </Text>
        ) : null}
        {leaving ? (
          <View accessibilityRole="alert" style={{ gap: space.sm, alignItems: 'center' }}>
            <Text style={{ textAlign: 'center' }}>{t('Throw the sketch away?')}</Text>
            <Row style={{ justifyContent: 'center', gap: space.sm }}>
              <Button title={t('Throw it away')} kind="secondary" compact onPress={onClose} />
              <Button title={t('Keep drawing')} compact onPress={() => setLeaving(false)} />
            </Row>
          </View>
        ) : null}
        <Row style={{ justifyContent: 'center', gap: space.sm }}>
          <Button title={t('Undo')} kind="secondary" compact disabled={(!strokes.length && !erased) || sending} onPress={undo} />
          <Button title={t('Erase all')} kind="secondary" compact disabled={!strokes.length || sending} onPress={eraseAll} />
          <Button title={t('Send')} compact disabled={!strokes.length} loading={sending} onPress={() => void send()} />
        </Row>
      </View>
    </ScreenModal>
  );
}
