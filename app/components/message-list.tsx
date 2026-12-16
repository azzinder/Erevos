// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { FlatList, Platform, View, type NativeScrollEvent, type NativeSyntheticEvent, type ListViewToken, type StyleProp, type ViewStyle } from 'react-native';

import { afterRows, AT_END, awayOf, drawnIndex, drawnMore, drawnTo, FIRST_ROWS, guessOffset, isNear, JUMP_TRIES, jumpRows, keepsPlace, keptRows, keyStep, offsetAfterMore, SCROLL_SAID_PHONE, SCROLL_SAID_WEB, stillComes, wantsMore } from '../lib/message-list';
import { listMeasures } from '../lib/scroll-measure';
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
  head,
  tail,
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
  /** Above the oldest row, and scrolled with the rows: what a chat says of itself before its messages. */
  head?: ReactNode;
  /** Under the newest row, and scrolled with the rows: what waits to be sent there. */
  tail?: ReactNode;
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
  // How smooth it is, in the log for testing while that is on (lib/scroll-measure.ts): how long a chat
  // took to show its messages, and the frames a second of each scroll. Numbers only, never which chat.
  const [measures] = useState(() => listMeasures());
  const measured = useRef({ chat, sized: false });
  if (measured.current.chat !== chat) {
    measured.current = { chat, sized: false };
    measures.opening();
  }
  useEffect(() => () => measures.stop(), [measures]);
  useEffect(() => {
    if (shown && measured.current.sized) measures.shown(count);
  }, [shown, chat]);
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
  // How many rows from the last drawn the list lays out at once (lib/message-list.ts keptRows).
  const [firstRows, setFirstRows] = useState(FIRST_ROWS);
  // On a phone, rows after the last drawn were asked for and the list has not said yet where it is
  // read with them (lib/message-list.ts offsetAfterMore, FABLE! ν6). Not once it is drawn anew for
  // a jump or to its end: its height then is another list's, not rows that came.
  const moreComes = useRef(false);
  // How tall the list was as they were asked for (FABLE! ν8).
  const moreHeight = useRef(0);
  /** Draws the list up to row `to` (not included), or to its end, `kept` rows of it at once. */
  const drawTo = useCallback((to: number, kept = FIRST_ROWS) => {
    const { rows: all, count: n, keyOf: key } = now.current;
    moreComes.current = false;
    setFirstRows(kept);
    setLastKey(to >= n || to <= 0 ? null : key(all[to - 1]));
  }, []);

  // Where it is: away from its start and its end, for the arrows; how far it is from its end.
  const [away, setAway] = useState({ start: false, end: false });
  const at = useRef({ offset: 0, seen: 0, height: 0 });
  const moreAsked = useRef(-1);
  // On the web, while the list is put back where it was read after rows came at its end; and its
  // rows as they are in the page, by their keys.
  const keepBusy = useRef(false);
  const cells = useRef(new Map<string, WebNode>()).current;
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    measures.moved();
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    at.current = { offset: contentOffset.y, seen: layoutMeasurement.height, height: contentSize.height };
    // Said before the rows asked for came (a finger moving it the while), it says nothing of them:
    // they are still counted as they come (FABLE! ν8).
    moreComes.current = stillComes(moreComes.current, moreHeight.current, contentSize.height);
    placed();
  };
  // Where it is now, as it is scrolled, laid out or grows, and as a jump ends: the arrows, and more
  // rows if it is drawn short of its end. Not only from its scrolling: what is drawn after a jump may
  // not fill what shows, and then nothing can be scrolled (FABLE! φ5).
  const placed = () => {
    const page = scrollerOf(list.current);
    if (page) saw(shownKeys(page, cells));
    const { offset, seen, height } = at.current;
    const next = awayOf(offset, seen, height);
    setAway((was) => (was.start === next.start && was.end === next.end ? was : next));
    // All drawn and at its end again: as few rows laid out at once as when it opens.
    if (now.current.end >= now.current.count && offset <= AT_END) setFirstRows((was) => (was === FIRST_ROWS ? was : FIRST_ROWS));
    moreIfNear();
  };
  // Drawn short of its end and read near the last row drawn, or not filling what shows: more of
  // the rows after it, once each time.
  const moreIfNear = () => {
    const { end: to, count: n } = now.current;
    if (to >= n || jump.current || keepBusy.current || !wantsMore(at.current.offset, at.current.seen) || moreAsked.current === to) return;
    moreAsked.current = to;
    const more = drawnMore(to, n);
    // (On the web the rows in sight were just read from the page: placed.)
    const seen = seenRows.current;
    drawTo(more, Platform.OS === 'web' ? keptRows(more, seen.to < seen.from ? -1 : seen.from) : FIRST_ROWS);
    // (On the web the list is put back by hand, and says where it is as that is done: keep.)
    moreComes.current = Platform.OS !== 'web';
    moreHeight.current = at.current.height;
  };
  const placedNow = useRef(placed);
  placedNow.current = placed;
  // Which rows are in sight: for where it was left, and for what is read near them.
  const [inSight, setInSight] = useState<ReadonlySet<string>>(new Set());
  const sight = useRef<ReadonlySet<string>>(inSight);
  const seenRows = useRef({ from: 0, to: -1 });
  const saw = useRef((keys: readonly string[]) => {
    let from = Infinity;
    let to = -Infinity;
    for (const key of keys) {
      const index = now.current.keyIndex.get(key);
      if (index === undefined) continue;
      from = Math.min(from, index);
      to = Math.max(to, index);
    }
    const was = sight.current;
    if (was.size !== keys.length || !keys.every((key) => was.has(key))) {
      const next = new Set(keys);
      sight.current = next;
      setInSight(next);
    } else if (seenRows.current.from === from && seenRows.current.to === to) return;
    if (to < from) return;
    seenRows.current = { from, to };
    now.current.onSeen?.(from, to);
  }).current;
  // The list says which (not on the web: there it knows a row's place only as it was when the row
  // was drawn, and every row that comes after it moves it; they are read from the page, in placed).
  const viewable = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    saw(viewableItems.flatMap((item) => (item.key ? [item.key] : [])));
  }).current;
  const seeing = useRef({ itemVisiblePercentThreshold: 10 }).current;
  const leftRow = leftKey ? keyIndex.has(leftKey) : false;
  // Out of sight only once the list has said what is in sight: not in the moment before, as it opens;
  // and as it was, in the moment a far jump leaves nothing in sight.
  const seenWas = useRef(false);
  if (inSight.size > 0 || !leftKey || !leftRow) seenWas.current = !!leftKey && leftRow && inSight.size > 0 && !inSight.has(leftKey);
  const seenAway = seenWas.current;
  const awayEnd = away.end || !full;
  const fresh = useFreshAway(awayEnd, theirs, chat);

  // A jump to a row. Near what shows, the list scrolls to it. Far from it, the list is drawn around
  // it first (up to a few rows after it), so it is among the first rows laid out, and goes there at
  // once. Either way it looks again a moment later, and tries again until the row is in sight.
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
          // The jump is over: where the list is now, and more rows if those drawn for it are few.
          jump.current = null;
          placedNow.current();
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
      const after = afterRows(at.current.seen, place);
      drawTo(drawnTo(row, n, after), jumpRows(after));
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
    moreComes.current = false;
    endUntil.current = Date.now() + 500;
    keeping.current += 1;
    setFirstRows(FIRST_ROWS);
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
    // Drawn from its end up (turned over), the list's rows go down as its scrolling grows. There
    // only once that row is where it was: not while the list is still too short for it.
    const settle = () => {
      const cell = cells.get(before.key);
      if (!cell) return false;
      node.scrollTop += aboveBottom(node, cell) - before.above;
      at.current.offset = node.scrollTop;
      return Math.abs(aboveBottom(node, cell) - before.above) < 1;
    };
    if (settle()) return;
    const row = now.current.keyIndex.get(before.key);
    const drawn = row === undefined ? -1 : drawnIndex(row, now.current.end);
    if (drawn < 0) return;
    const turn = (keeping.current += 1);
    keepBusy.current = true;
    if (!cells.has(before.key)) list.current?.scrollToIndex({ index: drawn, viewPosition: 0, viewOffset: before.above, animated: false });
    // Again for some frames: its rows are measured as they are drawn. No longer once nothing in it
    // moves any more: shorter than what shows, the list cannot be scrolled to where the row was.
    let frames = 0;
    let settled = 0;
    let still = 0;
    let was = { top: node.scrollTop, tall: node.scrollHeight };
    const again = () => {
      if (keeping.current !== turn) return;
      frames += 1;
      if (!jump.current && settle()) settled += 1;
      still = was.top === node.scrollTop && was.tall === node.scrollHeight ? still + 1 : 0;
      was = { top: node.scrollTop, tall: node.scrollHeight };
      if (!jump.current && frames < KEEP_FRAMES && settled < 3 && still < KEEP_STILL) requestAnimationFrame(again);
      else {
        keepBusy.current = false;
        placedNow.current();
      }
    };
    requestAnimationFrame(again);
  }, [newestKey, full]);
  // As more rows are drawn: where the list is now, a frame later (they are laid out, and on the web
  // the list is back where it was read). Rows that do not fill what shows change neither its size
  // nor its scrolling, so nothing else would say that the next ones are wanted.
  useEffect(() => {
    const frame = requestAnimationFrame(() => placedNow.current());
    return () => cancelAnimationFrame(frame);
  }, [end]);
  // Said to the screen (which shows the thread once its size stays the same a moment, #222) only as
  // rows at its end are laid out: the first ones, and any that come there after. The list goes on
  // laying out rows above what shows for a while, in batches, and those move nothing in sight; counted
  // too, a long chat showed late.
  const sizedFor = useRef<string | null>(null);
  const onContentSizeChange = (_: number, height: number) => {
    measured.current.sized = true;
    if (shown) measures.shown(count);
    if (endUntil.current > Date.now()) list.current?.scrollToOffset({ offset: 0, animated: false });
    // Taller by the rows asked for after the last drawn, on a phone: read that much further from
    // its end, before it says so itself, so the rows after those are not asked for at once (ν6).
    const grew = moreComes.current ? height - at.current.height : 0;
    if (grew > 0) moreComes.current = false;
    // Shorter than where it was read: it is held to its length, with or without a scroll said.
    at.current = { ...at.current, height, offset: at.current.seen > 0 ? offsetAfterMore(at.current.offset, grew, at.current.seen, height) : at.current.offset };
    placed();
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
      // Only while the list is what shows there (no menu or other screen over it), with the focus
      // on nothing or inside it.
      const box = node.getBoundingClientRect();
      const top = page.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2);
      const focus = page.activeElement;
      const inside = (node as unknown as { contains: (other: unknown) => boolean }).contains;
      if (!top || !inside.call(node, top) || (focus && focus !== page.body && !inside.call(node, focus))) {
        here = false;
        return;
      }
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
        // A View, not a Fragment: the list turns over only a View it is given, so a Fragment showed upside down.
        ListEmptyComponent={empty ? <View style={EMPTY_CELL}>{empty}</View> : undefined}
        // Turned over, the list draws its footer above its oldest row and its header under its newest.
        ListFooterComponent={head ? <>{head}</> : undefined}
        ListHeaderComponent={tail ? <>{tail}</> : undefined}
        initialNumToRender={firstRows}
        // Android's clipping of rows off the screen closed Erevos on Fabric (a row added twice).
        removeClippedSubviews={false}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={40}
        windowSize={11}
        maintainVisibleContentPosition={keeps}
        onScroll={onScroll}
        onLayout={(event) => {
          at.current = { ...at.current, seen: event.nativeEvent.layout.height };
          placed();
        }}
        // On a phone every scroll is said, so none the list does itself is let go (φ6).
        scrollEventThrottle={Platform.OS === 'web' ? SCROLL_SAID_WEB : SCROLL_SAID_PHONE}
        onContentSizeChange={onContentSizeChange}
        onViewableItemsChanged={Platform.OS === 'web' ? undefined : viewable}
        viewabilityConfig={seeing}
        onScrollToIndexFailed={notLaidOut}
        onScrollBeginDrag={() => {
          measures.begin(count);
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

// What the list shows when it has no rows: it fills the list, and the list turns it the right way up.
const EMPTY_CELL = { flexGrow: 1 } as const;

// On the web, for how many frames at most the list is put back where it was read, as its rows are drawn.
const KEEP_FRAMES = 30;
// And after how many frames with nothing moving in it that is given up.
const KEEP_STILL = 6;

// On the web: a row of the list in the page, or its scrolling, to see where it is.
type WebNode = { getBoundingClientRect: () => { top: number; bottom: number; left: number; right: number } };
type WebScroller = WebNode & { scrollTop: number; scrollHeight: number; clientHeight: number };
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
  activeElement: unknown;
  elementFromPoint: (x: number, y: number) => unknown;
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

/** The rows drawn that show now, on the web: a tenth of each at least, as the list counts them elsewhere. */
function shownKeys(scroller: WebScroller, cells: Map<string, WebNode>): string[] {
  const { top, bottom } = scroller.getBoundingClientRect();
  const keys: string[] = [];
  for (const [key, cell] of cells) {
    const at = cell.getBoundingClientRect();
    const part = Math.min(at.bottom, bottom) - Math.max(at.top, top);
    if (part > 0 && (part >= (at.bottom - at.top) * 0.1 || part >= bottom - top)) keys.push(key);
  }
  return keys;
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
