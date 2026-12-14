// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { FlatList, Platform, View, type NativeScrollEvent, type NativeSyntheticEvent, type ListViewToken, type StyleProp, type ViewStyle } from 'react-native';

import { AT_END, awayOf, drawnIndex, drawnMore, drawnTo, FIRST_ROWS, guessOffset, isNear, JUMP_TRIES, keepsPlace, keyStep } from '../lib/message-list';
import { Arrive, Unplaced, type ThreadRise } from './rise';
import { ThreadArrows, useFreshAway } from './thread-arrows';

// The one list of a chat's messages (his word 12-14): only what is near the screen is drawn
// (FlatList), from the newest at the bottom up, so a chat opens at its end with nothing to scroll
// there, and earlier messages that come (read later, asked for) go above what is read without moving
// it. In it: the staircase as the chat opens (Arrive, on the thread's one clock), the arrows to the
// start, to where it was left («Εκεί που έμεινες») and to the end with how many came meanwhile, and
// the jumps to any message (a quote tapped, one found, a day). Any chat gives it its rows, oldest
// first, and draws each.

/** What a screen can ask of its list. */
export type MessageListHandle = {
  /** To the newest message. */
  toNewest: (animated?: boolean) => void;
  /** To the first message of the chat. */
  toOldest: () => void;
  /** To the row with this key, in the middle of what shows: false if the list has no such row. */
  toKey: (key: string) => boolean;
};

export function MessageList<T>({
  rows,
  keyOf,
  renderRow,
  rise,
  freshOf,
  shown = true,
  leftKey,
  onLeft,
  theirs,
  chat,
  empty,
  onOlder,
  onSeen,
  onSizeChange,
  style,
  contentStyle,
  ref,
}: {
  /** The chat's rows, the oldest first. */
  rows: readonly T[];
  keyOf: (row: T) => string;
  /** Draws a row, by its place among the rows (oldest first). */
  renderRow: (row: T, index: number) => ReactNode;
  /** The thread's staircase as it opens (useThreadRise). */
  rise: ThreadRise;
  /** One of ours just sent: it comes up from the message bar. */
  freshOf?: (row: T) => boolean;
  /** Not shown (yet) while false: the thread shows once it has settled (#222). */
  shown?: boolean;
  /** Where the chat was left: the key of the first row that was new when it opened, and going there. */
  leftKey?: string | null;
  onLeft?: () => void;
  /** How many of their messages the chat has, and which chat it is: for «↓ N new». */
  theirs: number;
  chat: string;
  /** What shows with no rows. */
  empty?: ReactNode;
  /** Near the first row: earlier ones there may be to read. */
  onOlder?: () => void;
  /** The rows in sight now, from..to among the rows (oldest first). */
  onSeen?: (from: number, to: number) => void;
  onSizeChange?: () => void;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  ref?: Ref<MessageListHandle>;
}) {
  const list = useRef<FlatList<T>>(null);
  const count = rows.length;
  const keyIndex = useMemo(() => {
    const index = new Map<string, number>();
    rows.forEach((row, i) => index.set(keyOf(row), i));
    return index;
  }, [rows, keyOf]);
  // Drawn to its end, or, gone to a message far from it, only up to a row after that one (`lastKey`),
  // those after it drawn as it is scrolled towards them: the list lays out its rows from its end, so
  // a row far from it would take long to reach.
  const [lastKey, setLastKey] = useState<string | null>(null);
  const lastAt = lastKey === null ? undefined : keyIndex.get(lastKey);
  const end = lastAt === undefined ? count : lastAt + 1;
  const full = end >= count;
  // Drawn from the newest: the list's first row is the last drawn.
  const data = useMemo(() => (full ? [...rows] : rows.slice(0, end)).reverse(), [rows, end, full]);
  const first = count > 0 ? keyOf(rows[0]) : null;
  const now = useRef({ rows, count, end, keyIndex, first, keyOf, onSeen, onOlder });
  now.current = { rows, count, end, keyIndex, first, keyOf, onSeen, onOlder };
  /** Draws the list up to row `to` (not included), or to its end. */
  const drawTo = useCallback((to: number) => {
    const { rows: all, count: n, keyOf: key } = now.current;
    setLastKey(to >= n || to <= 0 ? null : key(all[to - 1]));
  }, []);

  // Where it is: away from its start and its end, for the arrows; how far it is from its end.
  const [away, setAway] = useState({ start: false, end: false });
  const at = useRef({ offset: 0, seen: 0, height: 0 });
  const moreAsked = useRef(-1);
  // On the web, while the list is put back where it was read after rows came at its end.
  const keepBusy = useRef(false);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    at.current = { offset: contentOffset.y, seen: layoutMeasurement.height, height: contentSize.height };
    const next = awayOf(contentOffset.y, layoutMeasurement.height, contentSize.height);
    setAway((was) => (was.start === next.start && was.end === next.end ? was : next));
    moreIfNear();
  };
  // Drawn short of its end and read near the last row drawn: more of those after it, once each time.
  const moreIfNear = () => {
    const { end: to, count: n } = now.current;
    const { offset, seen } = at.current;
    if (to >= n || jump.current || keepBusy.current || seen <= 0 || offset >= seen * 1.5 || moreAsked.current === to) return;
    moreAsked.current = to;
    drawTo(drawnMore(to, n));
  };
  // Which rows are in sight: for where it was left, and for what is read near them.
  const [inSight, setInSight] = useState<ReadonlySet<string>>(new Set());
  const seenRows = useRef({ from: 0, to: -1 });
  const viewable = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const keys = new Set<string>();
    let from = Infinity;
    let to = -Infinity;
    for (const item of viewableItems) {
      if (item.key) keys.add(item.key);
      const index = item.key ? now.current.keyIndex.get(item.key) : undefined;
      if (index === undefined) continue;
      from = Math.min(from, index);
      to = Math.max(to, index);
    }
    setInSight(keys);
    if (to < from) return;
    seenRows.current = { from, to };
    now.current.onSeen?.(from, to);
  }).current;
  const seeing = useRef({ itemVisiblePercentThreshold: 10 }).current;
  const leftRow = leftKey ? keyIndex.has(leftKey) : false;
  // Out of sight only once the list has said what is in sight: not in the moment before, as it opens.
  const seenAway = !!leftKey && leftRow && inSight.size > 0 && !inSight.has(leftKey);
  const awayEnd = away.end || !full;
  const fresh = useFreshAway(awayEnd, theirs, chat);

  // A jump to a row. Near what shows, the list scrolls to it. Far from it, the list is drawn around
  // it first (up to a few rows after it), so it is among the first rows laid out, and goes there at
  // once. Either way it looks again a moment later, and tries again until the row is in sight.
  const sight = useRef<ReadonlySet<string>>(inSight);
  sight.current = inSight;
  const jump = useRef<{ key: string; place: number; tries: number } | null>(null);
  const jumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Going to its end, and which keeping of a place on the web is the latest.
  const toEnd = useRef(false);
  const endUntil = useRef(0);
  const keeping = useRef(0);
  const tryJump = useCallback(() => {
    const wanted = jump.current;
    if (!wanted) return;
    const index = now.current.keyIndex.get(wanted.key);
    const drawn = index === undefined ? -1 : drawnIndex(index, now.current.end);
    if (drawn < 0) {
      jump.current = null;
      return;
    }
    list.current?.scrollToIndex({ index: drawn, viewPosition: wanted.place, animated: wanted.tries === 0 });
    if (jumpTimer.current) clearTimeout(jumpTimer.current);
    jumpTimer.current = setTimeout(
      () => {
        jumpTimer.current = null;
        if (jump.current !== wanted) return;
        if (sight.current.has(wanted.key) || wanted.tries >= JUMP_TRIES) {
          jump.current = null;
          return;
        }
        wanted.tries += 1;
        tryJump();
      },
      wanted.tries === 0 ? 450 : 140,
    );
  }, []);
  const jumpTo = useCallback(
    (key: string, place: number) => {
      const { keyIndex: index, count: n, end: to } = now.current;
      const row = index.get(key);
      if (row === undefined) return;
      if (jumpTimer.current) clearTimeout(jumpTimer.current);
      if (row < to && isNear(row, seenRows.current.from, seenRows.current.to)) {
        jump.current = { key, place, tries: 0 };
        tryJump();
        return;
      }
      // Far: drawn around it, and gone to once that is drawn (not sliding over what lies between).
      jump.current = { key, place, tries: 1 };
      moreAsked.current = -1;
      drawTo(drawnTo(row, n));
      jumpTimer.current = setTimeout(tryJump, 30);
    },
    [tryJump, drawTo],
  );
  const notLaidOut = useCallback((info: { index: number; averageItemLength: number }) => {
    list.current?.scrollToOffset({ offset: guessOffset(info.index, info.averageItemLength), animated: false });
  }, []);
  useEffect(() => () => clearTimeout(jumpTimer.current ?? undefined), []);
  const toNewest = useCallback((animated = true) => {
    jump.current = null;
    if (jumpTimer.current) clearTimeout(jumpTimer.current);
    const short = now.current.end < now.current.count;
    if (!short) {
      list.current?.scrollToOffset({ offset: 0, animated });
      return;
    }
    // Drawn short of its end: drawn to it again, and there at once (nothing kept in place).
    // For a moment it goes back there as its rows are laid out, unless the person takes hold of it.
    toEnd.current = true;
    endUntil.current = Date.now() + 500;
    keeping.current += 1;
    setLastKey(null);
    list.current?.scrollToOffset({ offset: 0, animated: false });
    jumpTimer.current = setTimeout(() => list.current?.scrollToOffset({ offset: 0, animated: false }), 30);
  }, []);
  const toOldest = useCallback(() => {
    const oldest = now.current.first;
    if (oldest !== null) jumpTo(oldest, 1);
  }, [jumpTo]);
  useImperativeHandle(
    ref,
    () => ({
      toNewest,
      toOldest,
      toKey: (key) => {
        if (!now.current.keyIndex.has(key)) return false;
        jumpTo(key, 0.5);
        return true;
      },
    }),
    [toNewest, toOldest, jumpTo],
  );

  // On the web nothing keeps what is read in place as rows come at the end (a new message, or more
  // of the rows after a message gone to), so the list does: how far above the list's bottom one of
  // the rows in sight is, is read as the rows change, and once they are drawn the list is moved so
  // that row is there again, before any of it shows. Many rows come at once and that row is not
  // drawn any more: the list goes to about where it is, and to its very place once it is drawn.
  const newestKey = data.length > 0 ? keyOf(data[0]) : '';
  const cells = useRef(new Map<string, WebNode>()).current;
  const web = useRef({ newest: newestKey, full, before: null as { key: string; above: number; offset: number; full: boolean } | null });
  if (Platform.OS === 'web' && web.current.newest !== newestKey && !web.current.before && !toEnd.current) {
    const node = scrollerOf(list.current);
    const key = node ? inView(node, cells) : undefined;
    if (node && key !== undefined) web.current.before = { key, above: aboveBottom(node, cells.get(key)!), offset: node.scrollTop, full: web.current.full };
  }
  useLayoutEffect(() => {
    const before = web.current.before;
    web.current = { newest: newestKey, full, before: null };
    toEnd.current = false;
    const node = before && !jump.current ? scrollerOf(list.current) : null;
    keepBusy.current = false;
    if (!before || !node || !keepsPlace(before.offset, before.full)) return;
    // Drawn from its end up (turned over), the list's rows go down as its scrolling grows.
    const settle = () => {
      const cell = cells.get(before.key);
      if (!cell) return false;
      node.scrollTop += aboveBottom(node, cell) - before.above;
      at.current.offset = node.scrollTop;
      return true;
    };
    if (settle()) return;
    const row = now.current.keyIndex.get(before.key);
    const drawn = row === undefined ? -1 : drawnIndex(row, now.current.end);
    if (drawn < 0) return;
    const turn = (keeping.current += 1);
    keepBusy.current = true;
    list.current?.scrollToIndex({ index: drawn, viewPosition: 0, viewOffset: before.above, animated: false });
    // Again for a few frames: its rows are measured as they are drawn.
    let frames = 0;
    let settled = 0;
    const again = () => {
      if (keeping.current !== turn) return;
      frames += 1;
      if (!jump.current && settle()) settled += 1;
      if (!jump.current && frames < 12 && settled < 3) requestAnimationFrame(again);
      else keepBusy.current = false;
    };
    requestAnimationFrame(again);
  }, [newestKey, full]);
  // Said to the screen (which shows the thread once its size stays the same a moment, #222) only as
  // rows at its end are laid out: the first ones, and any that come there after. The list goes on
  // laying out rows above what shows for a while, in batches, and those move nothing in sight; counted
  // too, a long chat showed late.
  const sizedFor = useRef<string | null>(null);
  const onContentSizeChange = () => {
    if (endUntil.current > Date.now()) list.current?.scrollToOffset({ offset: 0, animated: false });
    moreIfNear();
    if (sizedFor.current === newestKey) return;
    sizedFor.current = newestKey;
    onSizeChange?.();
  };
  // At its end a new message shows at once; read higher, or drawn short of its end, what is read
  // stays where it is. Not at its end in the very render that draws it to its end again.
  const wasFull = useRef(full);
  const follows = full && wasFull.current;
  useEffect(() => {
    wasFull.current = full;
  }, [full]);
  const keeps = useMemo(() => (follows ? { minIndexForVisible: 0, autoscrollToTopThreshold: AT_END } : { minIndexForVisible: 0 }), [follows]);

  const renderItem = useCallback(
    ({ item, index }: { item: T; index: number }) => (
      // `index` counts from the newest drawn: the staircase rises from the bottom up.
      <Unplaced>
        <Arrive order={index} rise={rise} fresh={freshOf?.(item) ?? false}>
          {Platform.OS === 'web' ? <WebCell name={now.current.keyOf(item)} cells={cells}>{renderRow(item, now.current.keyIndex.get(now.current.keyOf(item)) ?? 0)}</WebCell> : renderRow(item, now.current.keyIndex.get(now.current.keyOf(item)) ?? 0)}
        </Arrive>
      </Unplaced>
    ),
    [rise, freshOf, renderRow, cells],
  );
  const keyExtractor = useCallback((item: T) => keyOf(item), [keyOf]);

  // On the web the keys scroll a list turned over the wrong way (react-native-web turns only the
  // wheel): after a click in the thread, the arrows, Page Up and Down, Space, Home and End are done
  // here (lib/message-list.ts keyStep). Not while writing, nor Space on a button.
  useEffect(() => {
    const page = Platform.OS === 'web' ? (globalThis as unknown as { document?: WebPage }).document : undefined;
    if (!page) return;
    let here = false;
    const pressed = (event: { target: unknown }) => {
      const node = scrollerOf(list.current) as unknown as { contains?: (other: unknown) => boolean } | null;
      here = !!node?.contains?.(event.target);
    };
    const key = (event: WebKey) => {
      const node = scrollerOf(list.current);
      if (!here || !node || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const on = event.target;
      if (on && (on.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(on.tagName ?? ''))) return;
      if (event.key === ' ' && on && on !== page.body && (on.tabIndex ?? -1) >= 0) return;
      const step = keyStep(event.key, event.shiftKey, node.clientHeight);
      if (step === null) return;
      event.preventDefault();
      jump.current = null;
      if (step === 'start') toOldest();
      else if (step === 'end') toNewest(false);
      else node.scrollTop += step;
    };
    page.addEventListener('pointerdown', pressed, true);
    page.addEventListener('keydown', key);
    return () => {
      page.removeEventListener('pointerdown', pressed, true);
      page.removeEventListener('keydown', key);
    };
  }, [toOldest, toNewest]);

  return (
    <>
      <FlatList
        ref={list}
        data={data}
        inverted
        style={shown ? style : [style, { opacity: 0 }]}
        contentContainerStyle={contentStyle}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={empty ? <>{empty}</> : undefined}
        initialNumToRender={FIRST_ROWS}
        // Android's clipping of rows off the screen closed Erevos on Fabric (a row added twice).
        removeClippedSubviews={false}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={40}
        windowSize={11}
        maintainVisibleContentPosition={keeps}
        onScroll={onScroll}
        scrollEventThrottle={100}
        onContentSizeChange={onContentSizeChange}
        onViewableItemsChanged={viewable}
        viewabilityConfig={seeing}
        onScrollToIndexFailed={notLaidOut}
        onScrollBeginDrag={() => {
          jump.current = null;
          endUntil.current = 0;
        }}
        onEndReached={() => now.current.onOlder?.()}
        onEndReachedThreshold={1}
      />
      {/* None over a thread not shown yet (#222). */}
      {shown ? <ThreadArrows start={away.start} end={awayEnd} seen={seenAway} onSeen={onLeft} fresh={fresh} onStart={toOldest} onEnd={() => toNewest(true)} /> : null}
    </>
  );
}

// On the web: a row of the list in the page, or its scrolling, to see where it is.
type WebNode = { getBoundingClientRect: () => { top: number; bottom: number } };
type WebScroller = WebNode & { scrollTop: number; clientHeight: number };
type WebKey = {
  key: string;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  defaultPrevented: boolean;
  preventDefault: () => void;
  target: { isContentEditable?: boolean; tagName?: string; tabIndex?: number } | null;
};
type WebPage = {
  body: unknown;
  addEventListener: (type: string, heard: (event: never) => void, capture?: boolean) => void;
  removeEventListener: (type: string, heard: (event: never) => void, capture?: boolean) => void;
};

/** The list's scrolling in the page (web only). */
function scrollerOf(list: unknown): WebScroller | null {
  if (Platform.OS !== 'web') return null;
  return ((list as { getScrollableNode?: () => unknown } | null)?.getScrollableNode?.() as WebScroller | null | undefined) ?? null;
}

/** How far above the bottom of what shows of the list a row's own bottom is, on the web. */
function aboveBottom(scroller: WebScroller, cell: WebNode): number {
  return scroller.getBoundingClientRect().bottom - cell.getBoundingClientRect().bottom;
}

/** A row on the web, known by its key while it is drawn. */
function WebCell({ name, cells, children }: { name: string; cells: Map<string, WebNode>; children: ReactNode }) {
  return (
    <View
      ref={(node) => {
        if (node) cells.set(name, node as unknown as WebNode);
        else cells.delete(name);
      }}
    >
      {children}
    </View>
  );
}

/** One of the rows drawn that is in sight now, on the web: the first found. */
function inView(scroller: WebScroller, cells: Map<string, WebNode>): string | undefined {
  const { top, bottom } = scroller.getBoundingClientRect();
  for (const [key, cell] of cells) {
    const at = cell.getBoundingClientRect();
    if (at.bottom > top && at.top < bottom) return key;
  }
  return undefined;
}
