// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useCallback, useEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react';
import { View } from 'react-native';

import { leftOff } from '../lib/left-off';
import { oursCame } from '../lib/message-list';
import { justSent, networkKey, networkRows, type NetworkRow } from '../lib/network-rows';
import { space } from '../theme/colors';
import { MessageList, type MessageListHandle } from './message-list';
import type { ThreadRise } from './rise';

// The chats with Matrix, XMPP and Nostr take the one message list a contact's chat, a group and an
// SMS conversation have (components/message-list.tsx, his word 12-14): only what is near the screen
// is drawn, from the newest up, so the chat opens at its end at once; what is read stays where it is
// as messages come, and earlier ones fetched go above it without moving it; the staircase, the
// arrows to the first message, to where it was left and to the last with how many came meanwhile,
// and the jumps to a message (a quote tapped, a pin, a starred one) are the list's own.
//
// The screen is as the Erevos chat's: the chat's name and buttons fixed at the top (`top`), the
// list under them with what the chat says of itself above its first message (`head`: the topic, how
// it is protected, a pin, «Load earlier messages»), and under the list, not scrolled with it, the
// message field and the buttons under it (`foot`). The screen ends above the keyboard
// (KeyboardPaddedView), so the field sits on it, and the few messages of a short chat stay at the top.

/** As wide and as far in as a page (Page, components/ui.tsx): the fixed top, the list and the foot. */
const WIDTH = { width: '100%', maxWidth: 760, alignSelf: 'center' } as const;
/** How far the chat is from the sides: what opens under the field (the "+" panel) reaches them. */
export const THREAD_SIDE = space.xl - 4;
/** The room under the buttons at the foot, as the Erevos chat's field has it. */
export const THREAD_FOOT = space.md;
const TOP = { ...WIDTH, paddingHorizontal: THREAD_SIDE, paddingTop: space.sm, paddingBottom: space.xs } as const;
// The list's rows, apart as they were in the page; few stay at the top (the list is drawn from its end up).
const LIST = { ...WIDTH, flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: THREAD_SIDE, paddingVertical: space.sm, gap: space.md } as const;
const FOOT = { ...WIDTH, paddingHorizontal: THREAD_SIDE, paddingTop: space.sm, gap: space.md } as const;
// The group opened at a message goes to it this long after it is there (ms): its list's first rows laid out.
const GOAL_AFTER_MS = 400;

/**
 * The list of a chat with another network. `opening` names what opened (a room, a thread of it, a
 * contact): each is a list of its own. `messages` are the thread, the oldest first; `unread` how
 * many of the newest, not `mine`, were not read as it opened, for where it was left. Opened at a
 * message (`at`, a starred one), it goes there once it is among the messages, and `onAt` is told
 * whether it was here.
 */
export function useNetworkList<M>({
  opening,
  messages,
  idOf,
  mine,
  atOf,
  unread,
  at,
  onAt,
}: {
  opening: string;
  messages: readonly M[];
  idOf: (message: M) => string;
  mine: (message: M) => boolean;
  /** When a message was sent (ms). */
  atOf: (message: M) => number;
  unread: number;
  at?: string;
  onAt?: (found: boolean) => void;
}) {
  const list = useRef<MessageListHandle>(null);
  // Made anew at each drawing: a chat's messages are changed in place as they come (lib/matrix.ts, lib/xmpp.ts).
  const rows = networkRows(messages, idOf);

  // Where the chat was left: the first of the messages that were new when it opened, taken once.
  const left = useRef<{ opening: string; id: string | null } | null>(null);
  if (left.current?.opening !== opening && messages.length > 0) left.current = { opening, id: leftOff(messages, unread, idOf, mine) };
  const leftId = left.current?.opening === opening ? left.current.id : null;

  /** Goes to a message, by its id (the list draws it there if it is not): false if it is not here. */
  const goTo = useCallback((id: string) => !!id && !!list.current?.toKey(networkKey(id)), []);
  /** To the newest message. */
  const toEnd = useCallback(() => list.current?.toNewest(true), []);

  // Opened at a message: gone to once it is among those shown, a moment after, as the list has laid
  // out its first rows; or said not to be here once the messages are.
  const goal = useRef<string | null>(at || null);
  const said = useRef(onAt);
  said.current = onAt;
  const goalTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const wanted = goal.current;
    if (!wanted || messages.length === 0) return;
    goal.current = null;
    if (!messages.some((message) => idOf(message) === wanted)) {
      said.current?.(false);
      return;
    }
    goalTimer.current = setTimeout(() => said.current?.(goTo(wanted)), GOAL_AFTER_MS);
  });
  useEffect(() => () => clearTimeout(goalTimer.current ?? undefined), []);

  // What is written here shows at the thread's end: read higher up, the thread goes back there; not
  // as one of ours becomes the newest for a later one gone, nor as earlier ones come (lib/message-list.ts oursCame).
  const newest = messages[messages.length - 1];
  const newestMine = newest !== undefined && mine(newest) ? idOf(newest) : null;
  const mineWas = useRef<{ newest: string | null; count: number }>({ newest: null, count: 0 });
  useEffect(() => {
    const now = { newest: newestMine, count: messages.length };
    const came = oursCame(mineWas.current, now);
    mineWas.current = now;
    if (came) list.current?.toNewest(true);
  }, [newestMine, messages.length]);

  // Theirs, for «↓ N new» (#145 Ι); one of ours just sent comes up from the message field.
  const theirs = messages.reduce((n, message) => (mine(message) ? n : n + 1), 0);
  const freshOf = useCallback((row: NetworkRow<M>) => justSent(mine(row.message), atOf(row.message), Date.now()), [mine, atOf]);

  return { list, rows, leftKey: leftId ? networkKey(leftId) : null, onLeft: leftId ? () => goTo(leftId) : undefined, goTo, toEnd, theirs, freshOf };
}

const keyOfRow = (row: { key: string }) => row.key;

/** A chat screen with another network: its fixed top, its one message list, and its foot under it. */
export function NetworkListScreen<M>({
  opening,
  top,
  head,
  tail,
  foot,
  footRoom,
  parts,
  renderRow,
  rise,
  shown,
  ground,
}: {
  opening: string;
  /** The chat's name and its buttons, fixed over the list. */
  top: ReactElement | null;
  /** Above the first message, scrolled with the list. */
  head?: ReactNode;
  /** Under the last message, scrolled with the list. */
  tail?: ReactNode;
  /** The message field and its buttons, under the list. */
  foot: ReactNode;
  /** The room under the foot: none while the panel "+" opens ends the screen. */
  footRoom: number;
  parts: {
    list: RefObject<MessageListHandle | null>;
    rows: readonly NetworkRow<M>[];
    leftKey: string | null;
    onLeft?: () => void;
    theirs: number;
    freshOf: (row: NetworkRow<M>) => boolean;
  };
  renderRow: (row: NetworkRow<M>, index: number) => ReactNode;
  rise: ThreadRise;
  /** Not shown (yet) while false: the thread shows once it has settled (#222). */
  shown?: boolean;
  /** The screen's ground. */
  ground: string;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: ground }}>
      {top ? <View style={TOP}>{top}</View> : null}
      <View style={{ flex: 1 }}>
        <MessageList
          // Each opening is a list of its own: at its end, nothing kept.
          key={opening}
          ref={parts.list}
          rows={parts.rows}
          keyOf={keyOfRow}
          renderRow={renderRow}
          rise={rise}
          freshOf={parts.freshOf}
          shown={shown}
          leftKey={parts.leftKey}
          onLeft={parts.onLeft}
          theirs={parts.theirs}
          chat={opening}
          head={head}
          tail={tail}
          style={{ flex: 1 }}
          contentStyle={LIST}
        />
      </View>
      <View style={[FOOT, { paddingBottom: footRoom }]}>{foot}</View>
    </View>
  );
}
