// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, PanResponder, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { moveCorner, MOST_PAGES, nearestCorner, WHOLE_PAGE, type Corners } from '../lib/paper-pages';
import { drawPage, findCorners, scanName, scanPdf, type PageLook } from '../lib/paper-scan';
import { choosePhotos, type ChosenPhoto } from '../lib/pick-photo';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

import { ScreenModal } from './behind-lock';
import { CloseIcon, PlusIcon } from './icons';
import { Button, Chip, Row, Text } from './ui';

type Page = { photo: ChosenPhoto; corners: Corners; look: PageLook; found: boolean };
export type Scanned = { name: string; bytes: Uint8Array };

const asPage = async (photo: ChosenPhoto): Promise<Page> => ({ photo, ...(await findCorners(photo)), look: 'white' });

/**
 * Papers photographed, before they go to `to` as one PDF: each with its corners, found or put by a
 * finger, how it looks, and more pages. Nothing goes until Send; the photos are let go of as it closes.
 */
function PaperScan({ first, to, onClose, onSend }: { first: Page; to: string; onClose: () => void; onSend: (made: Scanned) => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [pages, setPages] = useState([first]);
  const [at, setAt] = useState(0);
  const [drawn, setDrawn] = useState<ChosenPhoto | null>(null);
  const [busy, setBusy] = useState<'send' | 'add' | 'look' | null>(null);
  const [said, setSaid] = useState(first.found ? '' : t('The paper’s edge was not found. Put the four corners on it.'));
  const alive = useRef(true);
  const held = useRef({ pages, drawn });
  held.current = { pages, drawn };
  useEffect(
    () => () => {
      alive.current = false;
      for (const page of held.current.pages) page.photo.drop();
      held.current.drawn?.drop();
    },
    [],
  );
  const page = pages[Math.min(at, pages.length - 1)];
  const { photo } = page;
  const roomWide = Math.max(160, Math.min(window.width - 2 * space.md, 900));
  const roomTall = Math.max(160, window.height - insets.top - insets.bottom - 300);
  const size = drawn ?? photo;
  const scale = Math.min(roomWide / Math.max(1, size.w), roomTall / Math.max(1, size.h));
  const wide = Math.max(1, Math.round(size.w * scale));
  const tall = Math.max(1, Math.round(size.h * scale));

  const now = useRef({ corners: page.corners, wide, tall, stays: false, at: 0, start: [0, 0] });
  Object.assign(now.current, { corners: page.corners, wide, tall, stays: !!drawn || busy !== null });
  const change = (patch: Partial<Page>) => setPages((was) => was.map((one) => (one.photo === photo ? { ...one, ...patch } : one)));
  const changeNow = useRef(change);
  changeNow.current = change;
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !now.current.stays,
        onMoveShouldSetPanResponder: () => !now.current.stays,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const n = now.current;
          n.at = nearestCorner(n.corners, e.nativeEvent.locationX / n.wide, e.nativeEvent.locationY / n.tall, n.wide, n.tall);
          // The corner moves as the finger does, from where it is: it stays in sight beside it.
          n.start = [n.corners[n.at * 2], n.corners[n.at * 2 + 1]];
        },
        onPanResponderMove: (_, g) => {
          const n = now.current;
          changeNow.current({ corners: moveCorner(n.corners, n.at, n.start[0] + g.dx / n.wide, n.start[1] + g.dy / n.tall) });
        },
      }),
    [],
  );

  // Shown as it will go, until it is touched again.
  async function look() {
    if (drawn) {
      drawn.drop();
      return setDrawn(null);
    }
    setBusy('look');
    setSaid('');
    try {
      const made = await drawPage(photo, page.corners, page.look);
      if (!alive.current) return made.drop();
      setDrawn(made);
    } catch (error) {
      if (alive.current) setSaid(plainError(error));
    }
    if (alive.current) setBusy(null);
  }
  const back = () => {
    drawn?.drop();
    setDrawn(null);
  };

  async function add() {
    back();
    setBusy('add');
    try {
      const [more] = await choosePhotos('camera', 1);
      if (more) {
        const made = await asPage(more);
        if (!alive.current) return more.drop();
        setPages((was) => [...was, made]);
        setAt(pages.length);
        setSaid(made.found ? '' : t('The paper’s edge was not found. Put the four corners on it.'));
      }
    } catch (error) {
      if (alive.current) setSaid(plainError(error));
    }
    if (alive.current) setBusy(null);
  }

  function takeOut(i: number) {
    if (pages.length === 1) return onClose();
    back();
    pages[i].photo.drop();
    setPages(pages.filter((_, n) => n !== i));
    setAt((was) => (was > i || was === pages.length - 1 ? Math.max(0, was - 1) : was));
  }

  async function send() {
    back();
    setBusy('send');
    try {
      const bytes = await scanPdf(pages);
      if (alive.current) onSend({ name: scanName(new Date()), bytes });
    } catch (error) {
      // As it was, to try again.
      if (!alive.current) return;
      setBusy(null);
      setSaid(plainError(error));
    }
  }

  const c = page.corners;
  const point = (i: number) => `${(c[i * 2] * wide).toFixed(1)} ${(c[i * 2 + 1] * tall).toFixed(1)}`;
  return (
    <ScreenModal visible animationType="slide" onRequestClose={drawn ? back : onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.sm, paddingHorizontal: space.md, gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Button title={t('Cancel')} kind="ghost" compact onPress={onClose} />
          <Text variant="label" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
            {t('To {name}', { name: to })}
          </Text>
          <Button title={drawn ? t('Corners') : t('See it')} kind="secondary" compact loading={busy === 'look'} disabled={busy !== null} onPress={() => void look()} />
        </Row>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View {...responder.panHandlers} accessibilityLabel={drawn ? t('The page as it will go') : t('The photo of the paper. Move the corners with a finger.')} style={{ width: wide, height: tall }}>
            <Image source={{ uri: size.uri }} style={{ width: wide, height: tall }} resizeMode="stretch" pointerEvents="none" />
            {drawn ? null : (
              <Svg width={wide} height={tall} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
                <Path d={`M0 0H${wide}V${tall}H0ZM${point(0)}L${point(3)}L${point(2)}L${point(1)}Z`} fill="rgba(0,0,0,0.5)" fillRule="evenodd" />
                <Path d={`M${point(0)}L${point(1)}L${point(2)}L${point(3)}Z`} fill="none" stroke={colors.primary} strokeWidth={2.5} />
                {[0, 1, 2, 3].map((i) => (
                  <Circle key={i} cx={c[i * 2] * wide} cy={c[i * 2 + 1] * tall} r={12} fill="#FFFFFF" fillOpacity={0.9} stroke={colors.primary} strokeWidth={3} />
                ))}
              </Svg>
            )}
          </View>
        </View>
        <Text variant="caption" tone="muted" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
          {said || t('Page {n} of {count}. All of it stays on the phone until you send it.', { n: Math.min(at, pages.length - 1) + 1, count: pages.length })}
        </Text>
        <Row wrap style={{ justifyContent: 'center' }}>
          {(['white', 'colour', 'photo'] as const).map((one) => (
            <Chip
              key={one}
              label={one === 'white' ? t('Black and white') : one === 'colour' ? t('With colours') : t('As the photo')}
              selected={page.look === one}
              onPress={() => {
                back();
                change({ look: one });
              }}
            />
          ))}
          {c !== WHOLE_PAGE && !drawn ? <Button title={t('Whole photo')} kind="ghost" compact onPress={() => change({ corners: WHOLE_PAGE })} /> : null}
        </Row>
        <Row style={{ alignItems: 'center', gap: space.sm }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: space.sm, paddingVertical: 4 }}>
            {pages.map((one, i) => (
              <View key={one.photo.uri}>
                <Pressable
                  disabled={busy !== null}
                  onPress={() => {
                    back();
                    setSaid('');
                    setAt(i);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('Page {n}', { n: i + 1 })}
                  accessibilityState={{ selected: one === page }}
                >
                  <Image source={{ uri: one.photo.uri }} style={{ width: 52, height: 68, borderRadius: radius.md, borderWidth: one === page ? 3 : 0, borderColor: colors.primary }} resizeMethod="resize" />
                </Pressable>
                <Pressable
                  disabled={busy !== null}
                  onPress={() => takeOut(i)}
                  accessibilityRole="button"
                  accessibilityLabel={t('Take out page {n}', { n: i + 1 })}
                  hitSlop={8}
                  style={{ position: 'absolute', right: 2, top: 2, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.65)' }}
                >
                  <CloseIcon color="#FFFFFF" size={11} />
                </Pressable>
              </View>
            ))}
            {pages.length < MOST_PAGES ? (
              <Pressable
                disabled={busy !== null}
                onPress={() => void add()}
                accessibilityRole="button"
                accessibilityLabel={t('Photograph another page')}
                style={{ width: 52, height: 68, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textFaint }}
              >
                <PlusIcon color={colors.textMuted} size={22} />
              </Pressable>
            ) : null}
          </ScrollView>
          <Button title={t('Send PDF')} loading={busy === 'send'} disabled={busy !== null} onPress={() => void send()} />
        </Row>
      </View>
    </ScreenModal>
  );
}

type Asked = { first: Page; to: string; done: (made: Scanned | null) => void };

/** The scan for a screen: `ask` opens the camera, then the pages, and gives the PDF, or null when the owner went back; `sheet` goes in the screen. */
export function usePaperScan(): { ask: (to: string) => Promise<Scanned | null>; sheet: ReactNode } {
  const [asked, setAsked] = useState<Asked | null>(null);
  const open = useRef<Asked | null>(null);
  open.current = asked;
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
      open.current?.done(null);
    },
    [],
  );
  const ask = useCallback(async (to: string) => {
    const [photo] = await choosePhotos('camera', 1);
    if (!photo) return null;
    const first = await asPage(photo);
    // The screen closed, or the space locked, while the paper was photographed.
    if (!alive.current) {
      photo.drop();
      return null;
    }
    return new Promise<Scanned | null>((done) => setAsked({ first, to, done }));
  }, []);
  const end = (made: Scanned | null) => {
    open.current = null;
    setAsked(null);
    asked?.done(made);
  };
  return { ask, sheet: asked ? <PaperScan first={asked.first} to={asked.to} onClose={() => end(null)} onSend={end} /> : null };
}
