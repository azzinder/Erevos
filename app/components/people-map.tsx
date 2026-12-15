// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home's People map (Χάρτης προσώπων, his card 12-12; placing in lib/people-map.ts): «You» in the
// middle, three rings, Today, This week and Older, and on them the faces of the latest chats, each in
// the look's shape (lib/face-shape.ts), with its name under it. Something new: a ring of the accent
// round the face and its number. A tap picks a face: a thick ring, a line to the middle, and a card
// under the map with its last message, «Open the chat» and, for an Erevos contact, «Call»; a second
// tap on the face picked opens its chat. One Svg draws the rings and the line; the faces are plain
// views, with no blur of their own (#173). For a screen reader the map is a list, ring by ring, each
// ring's word a heading, and a face opens its chat at once.

import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { handOverCall } from '../lib/call-handoff';
import { press, tap } from '../lib/haptics';
import { plural, t } from '../lib/i18n';
import { rowTime, shownName, type InboxRow } from '../lib/inbox';
import { MAP_RINGS, mapHeight, mapRows, mapSide, NAME_ROOM, placeFaces, type MapFace } from '../lib/people-map';
import { type TimeBand } from '../lib/clear-home';
import { radius, space, withAlpha } from '../theme/colors';
import { useMotion, useTheme } from '../theme/context';
import { faceCorners } from '../lib/face-shape';
import { rowHref, RowFace, rowShape } from './chat-row';
import { Button, Text } from './ui';

const RING_WORDS: Record<TimeBand, string> = { today: 'Today', week: 'This week', older: 'Older' };

/** An Erevos contact's own chat (its key in hex), which can be called from the card. */
const callable = (row: InboxRow) => !row.sms && !row.network && !row.locked && /^[0-9a-f]{64}$/.test(row.identity);

export function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((now) => live && setOn(now));
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return on;
}

/** Opens a row's chat as the list does: `own` where the list gives one (a wide screen's pane), else its screen. */
function openRow(row: InboxRow, own: (() => void) | undefined): void {
  if (own) own();
  else router.push(rowHref(row) as Href);
}

export function PeopleMap({ rows, now, online, picked, onPick, onOpen, onLong, onList }: {
  /** The chats the list would show, hidden chats never among them. */
  rows: InboxRow[];
  now: number;
  online: Set<string>;
  /** Opens a chat as the list does (a wide screen opens it beside); undefined: its own screen. */
  onOpen: (row: InboxRow) => (() => void) | undefined;
  /** Held down: what can be done to it, as in the list. */
  onLong: (row: InboxRow) => void;
  /** «+N more»: the List. */
  onList: () => void;
  /** The face picked, whose card the home shows above the bar (PickedCard), and picking one. */
  picked: string | null;
  onPick: (key: string | null) => void;
}) {
  const { colors, look } = useTheme();
  const moving = useMotion();
  const reader = useScreenReader();
  const [side, setSide] = useState(0);
  const [room, setRoom] = useState(0);
  const { shown, more: beyond } = useMemo(() => mapRows(rows.filter((row) => !row.invited)), [rows]);
  // Those a ring had no room for go to the next ring out, or past the last into «+N more».
  const { faces, left } = useMemo(() => (side > 0 ? placeFaces(shown, now, side) : { faces: [], left: [] }), [shown, now, side]);
  const more = beyond + left.length;
  const byKey = useMemo(() => new Map(shown.map((row) => [row.identity, row])), [shown]);
  const pickedFace = picked ? faces.find((face) => face.key === picked) : undefined;
  // The faces come out of the middle as the map opens, with the motion effects on.
  const out = useRef(new Animated.Value(moving ? 0 : 1)).current;
  useEffect(() => {
    if (!moving || side === 0) return;
    Animated.timing(out, { toValue: 1, duration: 420, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [moving, side, out]);
  // A face picked that is no longer on the map (read elsewhere, archived) lets go.
  useEffect(() => {
    if (picked && side > 0 && !faces.some((face) => face.key === picked)) onPick(null);
  }, [picked, faces, side, onPick]);

  // Opened, the face lets go: back on Home, the map shows no card (#229).
  const open = (row: InboxRow) => {
    openRow(row, onOpen(row));
    onPick(null);
  };
  const middle = side / 2;
  const faceOf = new Map(faces.map((face) => [face.key, face]));

  const drawFace = (row: InboxRow, face: MapFace) => {
    const on = picked === row.identity;
    const lit = (row.unread > 0 || !!row.marked) && !row.muted;
    const name = shownName(row);
    const ring = on ? 4 : lit ? 3 : 0;
    const corner = faceCorners(face.size + ring * 2 + (ring ? 4 : 0), rowShape(row, look));
    const said = [name, row.unread ? plural(row.unread, '{n} new message', '{n} new messages') : row.marked ? t('Marked as not read') : ''].filter(Boolean).join(', ');
    const shift = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
    return (
      <Animated.View
        key={row.identity}
        style={{
          position: 'absolute',
          left: face.x - 44,
          top: face.y - face.size / 2 - ring - 2,
          width: 88,
          alignItems: 'center',
          opacity: out,
          transform: [{ translateX: Animated.multiply(shift, middle - face.x) }, { translateY: Animated.multiply(shift, middle - face.y) }],
        }}
      >
        <Pressable
          onPress={() => {
            // With a screen reader the face opens its chat at once; else the first tap picks it.
            if (reader || on) return open(row);
            tap();
            onPick(row.identity);
          }}
          onLongPress={() => {
            press();
            onLong(row);
          }}
          accessibilityRole="button"
          accessibilityLabel={said}
          accessibilityHint={reader ? undefined : on ? t('Tap again to open the chat') : t('Tap to see the last message')}
          hitSlop={4}
          style={{ alignItems: 'center' }}
        >
          <View
            style={{
              padding: ring ? 2 : 0,
              borderWidth: ring,
              borderColor: on ? colors.text : colors.primary,
              ...corner,
            }}
          >
            <RowFace row={row} size={face.size} online={online.has(row.identity)} />
          </View>
          {row.unread ? (
            <View style={{ position: 'absolute', top: -4, right: 14, minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: 11, backgroundColor: row.muted ? colors.textMuted : colors.primary, borderWidth: 2, borderColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
              <Text variant="caption" color={colors.onPrimary} style={{ fontWeight: '700', fontSize: 11, lineHeight: 14 }}>
                {row.unread > 99 ? '99+' : row.unread}
              </Text>
            </View>
          ) : null}
          <Text variant="caption" numberOfLines={1} color={face.band === 'older' ? colors.textMuted : colors.text} style={{ maxWidth: NAME_ROOM.width, marginTop: 1, fontSize: 12, lineHeight: 15, fontWeight: lit ? '700' : '500' }}>
            {name}
          </Text>
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <View style={{ gap: space.md }}>
      <View
        onLayout={(event: LayoutChangeEvent) => {
          const width = event.nativeEvent.layout.width;
          setRoom(Math.round(width));
          setSide((was) => mapSide(was, width));
        }}
        style={{ alignSelf: 'stretch', height: side ? mapHeight(side) : undefined, aspectRatio: side ? undefined : 1 }}
      >
        {side > 0 ? (
          // In the middle of its room, when the room is a little wider than the map (mapSide).
          <View style={{ position: 'absolute', top: 0, bottom: 0, width: side, left: Math.max(0, Math.round((room - side) / 2)) }}>
            <Svg width={side} height={side} style={{ position: 'absolute' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              {MAP_RINGS.map((ring) => (
                <Circle
                  key={ring.band}
                  cx={middle}
                  cy={middle}
                  r={ring.radius * side}
                  stroke={withAlpha(colors.text, ring.band === 'today' ? 0.32 : 0.22)}
                  strokeWidth={1.2}
                  strokeDasharray={ring.band === 'today' ? undefined : '4 5'}
                  fill="none"
                />
              ))}
              {pickedFace ? <Line x1={middle} y1={middle} x2={pickedFace.x} y2={pickedFace.y} stroke={colors.text} strokeOpacity={0.7} strokeWidth={2} /> : null}
              <Circle cx={middle} cy={middle} r={9} fill={colors.primary} />
            </Svg>
            <Text variant="caption" color={colors.textMuted} importantForAccessibility="no" accessibilityElementsHidden style={{ position: 'absolute', left: 0, right: 0, top: middle + 12, textAlign: 'center' }}>
              {t('You')}
            </Text>
            {/* Ring by ring: its word (a heading for a screen reader), then its faces. */}
            {MAP_RINGS.map((ring) => {
              // In the order of time, on the ring each was placed on.
              const these = faces.filter((face) => face.band === ring.band).map((face) => byKey.get(face.key)!).sort((a, b) => b.at - a.at);
              return [
                <View
                  key={`word-${ring.band}`}
                  accessible={these.length > 0}
                  accessibilityRole="header"
                  accessibilityLabel={t(RING_WORDS[ring.band])}
                  style={{ position: 'absolute', left: 0, right: 0, top: middle - ring.radius * side - 11, alignItems: 'center' }}
                >
                  <View style={{ paddingHorizontal: 8, paddingVertical: 1, borderRadius: radius.pill, backgroundColor: colors.background, borderWidth: 1, borderColor: withAlpha(colors.text, 0.22) }}>
                    <Text variant="caption" color={ring.band === 'today' ? colors.accentText : colors.textMuted} style={{ fontSize: 12, lineHeight: 16 }}>
                      {t(RING_WORDS[ring.band])}
                    </Text>
                  </View>
                </View>,
                ...these.map((row) => {
                  const face = faceOf.get(row.identity);
                  return face ? drawFace(row, face) : null;
                }),
              ];
            })}
          </View>
        ) : null}
      </View>
      {more > 0 ? (
        <Button title={plural(more, '+{n} more chat', '+{n} more chats')} kind="secondary" compact onPress={onList} />
      ) : null}
    </View>
  );
}

/**
 * The card of the face picked, which the home shows over the list, above the bar, so it is in sight
 * wherever the map is scrolled: its face, name, «Verified contact» and when, its last message, «Open
 * the chat» and, for an Erevos contact, «Call». Either closes it (#229): back on Home, it is gone.
 */
export function PickedCard({ row, now, onOpen, onClose }: { row: InboxRow; now: number; onOpen: (() => void) | undefined; onClose: () => void }) {
  const { colors } = useTheme();
  const name = shownName(row);
  const first = name.split(/\s+/)[0] ?? name;
  const last = row.locked ? t('Locked with a PIN') : row.last ? `${row.mine ? t('You') : first}: ${row.last}` : row.imported ? t('Imported chat, goes on here') : t('No messages yet');
  const kind = row.sms ? 'SMS' : row.network === 'matrix' ? 'Matrix' : row.network === 'xmpp' ? 'XMPP' : row.network === 'nostr' ? 'Nostr' : row.identity.startsWith('group:') ? t('Group') : '';
  return (
    <View style={{ gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.popover, borderWidth: 1, borderColor: colors.border, boxShadow: '0px 6px 24px rgba(0, 0, 0, 0.28)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <RowFace row={row} size={48} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {name}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {[row.verified ? `✓ ${t('Verified contact')}` : '', kind, rowTime(row.at, now)].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Close')} hitSlop={8} style={{ padding: 6 }}>
          <Text tone="muted" style={{ fontSize: 18 }}>
            ✕
          </Text>
        </Pressable>
      </View>
      <Text numberOfLines={3} tone={row.last ? undefined : 'muted'}>
        {last}
      </Text>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <View style={{ flexGrow: 1 }}>
          <Button
            title={t('Open the chat')}
            onPress={() => {
              openRow(row, onOpen);
              onClose();
            }}
          />
        </View>
        {callable(row) ? (
          <View style={{ flexGrow: 1 }}>
            <Button
              title={t('Call')}
              kind="secondary"
              onPress={() => {
                // As a contact card's Call: held in memory for the chat to take (lib/call-handoff.ts).
                handOverCall(row.identity, 'voice');
                openRow(row, onOpen);
                onClose();
              }}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
