// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, ScrollView, View, type ScrollViewInstance, type ViewInstance } from 'react-native';

import { columnOf, dayOf, DAY_MINUTES, draggedTo, minutesOf, SNAP, wholeDays, type AgendaItem, type Placed } from '../lib/agenda';
import { clockOf } from '../lib/appointment-words';
import { tap } from '../lib/haptics';
import { locale, t } from '../lib/i18n';
import { laterDay, laterLabel } from '../lib/later';
import { withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { Text } from './ui';

// The Agenda's week, or three days of it, as a grid (his word of 12-31): the days side by side, the hours down, and
// each event where it is, held and dragged to another time or day. A finger holds it for a moment
// first, so a scroll never moves an event; a mouse drags it at once. While it is dragged it stands
// on quarters of an hour and says its new time, and near the top or bottom the grid scrolls on.
// Those of other calendars are only shown. A screen reader moves one with its own actions.

/** An hour's height. */
const HOUR = 52;
/** The column of the hours. */
const HOURS_WIDE = 36;
/** How long a finger holds an event before it moves. */
const HOLD_MS = 260;
const EDGE = 56;
const px = (minutes: number) => (minutes / 60) * HOUR;

/** A whole day's look: one proposed and not answered is an outline only. */
const wholeLook = (item: AgendaItem, color: string) => (item.asked ? { borderWidth: 1, borderStyle: 'dashed' as const, borderColor: color } : { backgroundColor: withAlpha(color, 0.3) });

type Drag = { key: string; days: number; minutes: number };

export function AgendaWeek({ first, count, items, now, onOpen, onNew, onMove, busy }: {
  /** The first day shown, and how many. */
  first: number;
  count: number;
  items: readonly AgendaItem[];
  now: number;
  onOpen: (item: AgendaItem) => void;
  onNew: (start: number) => void;
  onMove: (item: AgendaItem, start: number) => void;
  /** A move is being kept: nothing else is dragged meanwhile. */
  busy: boolean;
}) {
  const colors = useColors();
  const days = useMemo(() => Array.from({ length: count }, (_, n) => dayOf(first, n)), [first, count]);
  const today = dayOf(now);
  const [wide, setWide] = useState(0);
  const column = wide > 0 ? (wide - HOURS_WIDE) / count : 0;
  const columns = useMemo(() => days.map((day) => columnOf(items, day)), [items, days]);
  const whole = useMemo(() => days.map((day) => wholeDays(items, day)), [items, days]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const scroller = useRef<ScrollViewInstance>(null);
  const at = useRef(0);
  const box = useRef({ top: 0, height: 0 });
  const boxed = useRef<ViewInstance>(null);
  const measure = () => boxed.current?.measureInWindow((_x, y, _w, h) => (box.current = { top: y, height: h }));
  // It opens at the morning, or an hour before now with today in it.
  useEffect(() => {
    if (wide === 0) return;
    const top = today >= first && today < dayOf(first, count) ? Math.max(0, minutesOf(now) - 90) : 7.5 * 60;
    const timer = setTimeout(() => scroller.current?.scrollTo({ y: px(top), animated: false }), 0);
    return () => clearTimeout(timer);
    // Once for the days shown, not as the clock goes on.
  }, [first, count, wide > 0]);

  // Dragged near an edge, the grid scrolls on under the event, which moves by as much.
  const edge = useRef<{ timer: ReturnType<typeof setInterval>; by: number } | null>(null);
  const stopEdge = () => {
    if (edge.current) clearInterval(edge.current.timer);
    edge.current = null;
  };
  useEffect(() => stopEdge, []);
  const nearEdge = (y: number, moved: () => void) => {
    const { top, height } = box.current;
    const by = height === 0 ? 0 : y < top + EDGE ? -9 : y > top + height - EDGE ? 9 : 0;
    if (by === 0) return stopEdge();
    if (edge.current?.by === by) return;
    stopEdge();
    edge.current = {
      by,
      timer: setInterval(() => {
        const next = Math.max(0, Math.min(24 * HOUR - box.current.height, at.current + by));
        if (next === at.current) return;
        at.current = next;
        scroller.current?.scrollTo({ y: next, animated: false });
        moved();
      }, 16),
    };
  };
  const weekday = (day: number, style: 'narrow' | 'short') => {
    try {
      return new Date(day).toLocaleDateString(locale(), { weekday: style });
    } catch {
      return '';
    }
  };
  const anyWhole = whole.some((list) => list.length > 0);
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', paddingLeft: HOURS_WIDE, paddingBottom: 6 }}>
        {days.map((day) => {
          const on = day === today;
          return (
            <View key={day} accessible accessibilityLabel={on ? `${laterDay(day)}, ${t('Today')}` : laterDay(day)} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <Text variant="caption" tone={on ? undefined : 'muted'} color={on ? colors.accentText : undefined} numberOfLines={1}>
                {weekday(day, column > 64 ? 'short' : 'narrow')}
              </Text>
              <View style={{ minWidth: 30, height: 30, borderRadius: 15, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : 'transparent' }}>
                <Text variant="bodyStrong" color={on ? colors.onPrimary : undefined}>
                  {new Date(day).getDate()}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
      {anyWhole ? (
        <View style={{ flexDirection: 'row', paddingLeft: HOURS_WIDE, paddingBottom: 4 }}>
          {whole.map((list, n) => (
            <View key={days[n]} style={{ flex: 1, gap: 2, paddingHorizontal: 1 }}>
              {list.slice(0, 3).map((item) => (
                <Pressable key={item.key} onPress={() => onOpen(item)} accessibilityRole="button" accessibilityLabel={`${item.title}, ${laterDay(days[n])}${item.from ? `, ${item.from.name}` : ''}${item.asked ? `, ${t('Not answered yet')}` : ''}`} style={{ borderRadius: 5, paddingHorizontal: 4, paddingVertical: 3, ...wholeLook(item, item.from?.color ?? colors.primary) }}>
                  <Text style={{ fontSize: 11, lineHeight: 14 }} numberOfLines={1}>
                    {item.title}
                  </Text>
                </Pressable>
              ))}
              {list.length > 3 ? (
                <Text style={{ fontSize: 10, lineHeight: 13, textAlign: 'center' }} tone="muted">
                  +{list.length - 3}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
      <View ref={boxed} onLayout={measure} style={{ flex: 1, borderTopWidth: 1, borderColor: colors.border }}>
        <ScrollView
          ref={scroller}
          scrollEnabled={drag === null}
          scrollEventThrottle={16}
          onScroll={(e) => {
            if (!edge.current) at.current = e.nativeEvent.contentOffset.y;
          }}
          contentContainerStyle={{ height: 24 * HOUR, flexDirection: 'row' }}
        >
          <View style={{ width: HOURS_WIDE }} importantForAccessibility="no-hide-descendants" aria-hidden>
            {Array.from({ length: 23 }, (_, h) => (
              <Text key={h} tone="faint" style={{ position: 'absolute', top: (h + 1) * HOUR - 7, right: 6, fontSize: 11, lineHeight: 14 }}>
                {String(h + 1).padStart(2, '0')}
              </Text>
            ))}
          </View>
          {days.map((day, n) => (
            <View key={day} style={{ flex: 1, borderLeftWidth: 1, borderColor: withAlpha(colors.border, 0.7), backgroundColor: day === today ? withAlpha(colors.primary, 0.05) : undefined }}>
              {Array.from({ length: 24 }, (_, h) => (
                <Pressable
                  key={h}
                  // An hour with nothing in it, tapped: a new event then.
                  onPress={() => onNew(new Date(new Date(day).getFullYear(), new Date(day).getMonth(), new Date(day).getDate(), h).getTime())}
                  accessibilityLabel={t('New event, {when}', { when: `${laterDay(day)} ${String(h).padStart(2, '0')}:00` })}
                  accessibilityRole="button"
                  style={({ pressed }) => ({ height: HOUR, borderBottomWidth: 1, borderColor: withAlpha(colors.border, 0.45), backgroundColor: pressed ? withAlpha(colors.primary, 0.12) : undefined })}
                />
              ))}
              {column > 0
                ? columns[n].map((placed) => (
                    <EventBlock
                      key={placed.item.key}
                      placed={placed}
                      day={n}
                      last={count - 1}
                      column={column}
                      now={now}
                      drag={drag?.key === placed.item.key ? drag : null}
                      still={busy || !placed.item.note}
                      offset={() => at.current}
                      onLift={(lifted) => {
                        measure();
                        setDrag(lifted ? { key: placed.item.key, days: 0, minutes: 0 } : null);
                        if (!lifted) stopEdge();
                      }}
                      onDrag={(next, y, moved) => {
                        setDrag((was) => (was && was.days === next.days && was.minutes === next.minutes ? was : { key: placed.item.key, ...next }));
                        nearEdge(y, moved);
                      }}
                      onOpen={() => onOpen(placed.item)}
                      onMove={(start) => onMove(placed.item, start)}
                    />
                  ))
                : null}
              {day === today ? (
                <View pointerEvents="none" style={{ position: 'absolute', left: -3, right: 0, top: px(minutesOf(now)) - 4, flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger }} />
                  <View style={{ flex: 1, height: 2, backgroundColor: colors.danger }} />
                </View>
              ) : null}
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

function EventBlock({ placed, day, last: lastDay, column, now, drag, still, offset, onLift, onDrag, onOpen, onMove }: {
  placed: Placed;
  /** Which of the days shown it stands in, from 0, and the last of them. */
  day: number;
  last: number;
  column: number;
  now: number;
  drag: Drag | null;
  still: boolean;
  /** How far the grid is scrolled. */
  offset: () => number;
  onLift: (lifted: boolean) => void;
  onDrag: (to: { days: number; minutes: number }, y: number, moved: () => void) => void;
  onOpen: () => void;
  onMove: (start: number) => void;
}) {
  const colors = useColors();
  const { item, top, bottom, lane, lanes } = placed;
  // The gesture's handlers are made once: what they look at is the latest.
  const live = useRef({ item, day, lastDay, column, still, onLift, onDrag, onOpen, onMove, offset });
  live.current = { item, day, lastDay, column, still, onLift, onDrag, onOpen, onMove, offset };
  const pan = useMemo(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lifted = false;
    let scrolled = 0;
    let last = { dx: 0, dy: 0 };
    let went = false;
    let mouse = false;
    const to = () => {
      const { item, day, lastDay, column, offset } = live.current;
      const days = Math.max(-day, Math.min(lastDay - day, Math.round(last.dx / column)));
      const minutes = ((last.dy + offset() - scrolled) / HOUR) * 60;
      const start = draggedTo(item.start, days, minutes);
      return { start, days, minutes: minutesOf(start) - minutesOf(item.start) };
    };
    const lift = () => {
      if (live.current.still) return;
      lifted = true;
      scrolled = live.current.offset();
      tap();
      live.current.onLift(true);
    };
    const end = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      if (lifted) live.current.onLift(false);
      lifted = false;
    };
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => lifted,
      // Until it is held, a scroll that begins on an event is a scroll.
      onPanResponderTerminationRequest: () => !lifted,
      onShouldBlockNativeResponder: () => false,
      onPanResponderGrant: () => {
        last = { dx: 0, dy: 0 };
        went = false;
        timer = setTimeout(lift, HOLD_MS);
      },
      onPanResponderMove: (event, g) => {
        last = { dx: g.dx, dy: g.dy };
        if (Math.abs(g.dx) + Math.abs(g.dy) > 6) went = true;
        if (!lifted) {
          if (!went) return;
          if (timer) clearTimeout(timer);
          timer = null;
          // A mouse has no scroll to mistake it for.
          if (mouse) lift();
          if (!lifted) return;
        }
        const drawn = () => live.current.onDrag(to(), event.nativeEvent.pageY, drawn);
        live.current.onDrag(to(), g.moveY || event.nativeEvent.pageY, drawn);
      },
      onPanResponderRelease: () => {
        const was = lifted;
        const { start } = to();
        end();
        if (!was) {
          if (!went) live.current.onOpen();
        } else if (start !== live.current.item.start) live.current.onMove(start);
        else if (!went) live.current.onOpen();
      },
      onPanResponderTerminate: end,
    });
    return { ...responder.panHandlers, ...(Platform.OS === 'web' ? { onPointerDown: (e: { nativeEvent: { pointerType?: string } }) => void (mouse = e.nativeEvent.pointerType === 'mouse') } : {}) };
  }, []);
  const color = item.from?.color ?? (item.missed ? colors.warning : colors.primary);
  const past = item.start + Math.max(item.long, 1) * 60_000 <= now;
  const wide = (column - 3) / lanes;
  const start = drag ? draggedTo(item.start, drag.days, drag.minutes) : item.start;
  const said = `${item.title}, ${laterLabel(item.start)}${item.place ? `, ${item.place}` : ''}${item.from ? `, ${item.from.name}` : ''}${item.asked ? `, ${t('Not answered yet')}` : ''}`;
  const step = (days: number, minutes: number) => onMove(draggedTo(item.start, days, minutes));
  return (
    <View
      {...pan}
      accessible
      focusable
      accessibilityRole="button"
      accessibilityLabel={said}
      accessibilityActions={[
        { name: 'activate' },
        ...(still
          ? []
          : [
              { name: 'later', label: t('15 minutes later') },
              { name: 'earlier', label: t('15 minutes earlier') },
              { name: 'next', label: t('A day later') },
              { name: 'before', label: t('A day earlier') },
            ]),
      ]}
      onAccessibilityAction={(e) => {
        const name = e.nativeEvent.actionName;
        if (name === 'activate') onOpen();
        else if (name === 'later') step(0, SNAP);
        else if (name === 'earlier') step(0, -SNAP);
        else if (name === 'next') step(1, 0);
        else if (name === 'before') step(-1, 0);
      }}
      style={{
        position: 'absolute',
        top: px(top + (drag?.minutes ?? 0)) + 1,
        height: Math.max(22, px(Math.min(bottom, DAY_MINUTES) - top) - 2),
        left: 1 + (drag ? drag.days * column : lane * wide),
        width: drag ? column - 3 : wide - 1,
        zIndex: drag ? 20 : 1 + lane,
        borderRadius: 7,
        borderLeftWidth: 3,
        // Proposed and not answered: an outline only, as it may never be.
        ...(item.asked ? { borderWidth: 1, borderLeftWidth: 1, borderStyle: 'dashed' as const } : {}),
        borderColor: color,
        paddingHorizontal: 3,
        paddingVertical: 2,
        overflow: 'hidden',
        opacity: past && !drag ? 0.6 : 1,
        backgroundColor: colors.surface,
        boxShadow: drag ? `0px 8px 22px ${withAlpha('#000000', 0.35)}` : undefined,
        // The page is not picked as text, nor scrolled by the finger that drags it.
        ...(Platform.OS === 'web' ? ({ userSelect: 'none', cursor: still ? 'pointer' : 'grab', touchAction: drag ? 'none' : 'pan-y' } as object) : {}),
      }}
    >
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: withAlpha(color, drag ? 0.45 : item.asked ? 0.07 : 0.24) }} />
      {drag || column > 90 ? (
        <Text style={{ fontSize: 11, lineHeight: 14, fontWeight: '700' }} numberOfLines={1}>
          {clockOf(start)}
        </Text>
      ) : null}
      <Text style={{ fontSize: 11, lineHeight: 14 }} numberOfLines={Math.max(1, Math.floor((px(bottom - top) - 6) / 14) - (drag || column > 90 ? 1 : 0))}>
        {item.title}
      </Text>
    </View>
  );
}
