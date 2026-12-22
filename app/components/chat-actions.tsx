// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ask, confirm } from '../lib/alert';
import { deleteChatHere, importedStay } from '../lib/chat-delete';
import { archiveChat, arrangeChats, chatListOf, forgetArchived, isArchived, isPinnedHere, mutedNotify, onChatListChanged, pinChat, type Arranged, type ChatListPlace } from '../lib/chat-list';
import { t } from '../lib/i18n';
import { shownName, type InboxRow } from '../lib/inbox';
import { matrixNow, matrixSetNotify, matrixTag } from '../lib/matrix-store';
import { showWhere, type NetworkWhere } from '../lib/network-place';
import { FolderPick } from './chat-folders';
import { nostrDmNow, nostrDmSetNotify } from '../lib/nostr-dm-store';
import { EDITION } from '../lib/edition';
import { chatKey } from '../lib/person-links';
import { placeChats } from '../lib/place-chats';
import { placeGroupsAt } from '../lib/place-groups';
import { kindOf } from '../lib/read-all';
import { spaceChats } from '../lib/space-chats';
import { spaceGroupsAt } from '../lib/space-groups';
import { xmppNow, xmppSetNotify } from '../lib/xmpp-store';
import { EMPTY_CHAT_LIST, MAX_CHAT_PINS, type ChatListData } from '../lock/chat-list-data';
import { radius, space, type Colors } from '../theme/colors';
import { useStyles, useTheme } from '../theme/context';
import { canNotifyChats } from './chat-notify-sheet';
import { Sheet, Text } from './ui';
import { offerUndo } from './undo-bar';
import { plainError } from '../lib/error-text';

// What can be done to a chat from a list of chats, held down (lib/chat-list.ts): pin it at the top or
// take the pin away, archive it or take it out of the Archive, and mute it for good or no longer, as
// its own Notifications do (lock/chat-notify.ts). For every chat that is not an SMS conversation,
// which has its own (components/sms-actions.tsx): an Erevos contact's, a group's, a Matrix room's, an
// XMPP chat's and a Nostr one's, the space's on home and a hidden place's in its hidden chats, each
// list kept apart. A Matrix room is pinned as our favourite (m.favourite), in our Matrix account.
// Delete messages (#100) deletes a chat's messages and keeps the contact or the group. On home a
// contact's go from this phone, after one question, without its chat opening (lib/chat-delete.ts);
// in hidden chats they are asked about as the chat's Details ask (`onDeleteContact`, app/chat.tsx
// deleteMessages: This phone or Both phones). A group's go from this phone only. Not for a chat
// locked with a PIN, whose messages go only once it is open. Asked for only by a tap here, never
// by an address, which any app or web page can open.

const errorText = (error: unknown) => plainError(error);

const notDone = (error: unknown) => ask(t('Not done'), errorText(error), [{ text: t('OK') }]);

// Does what the account of `where` is to do, as if its screen were on top: the network's stores act
// on the account of the screen on top (lib/network-place.ts), and take it as they are called.
function onAccount<T>(where: NetworkWhere, act: () => Promise<T>): Promise<T> {
  const gone = showWhere(where);
  try {
    return act();
  } finally {
    gone();
  }
}

/** A list's order (`place`, kept the same while it is the same place), read again as it changes;
 *  null until read. One that cannot be read is an empty one. */
export function useChatList(place: ChatListPlace | null): ChatListData | null {
  const [data, setData] = useState<ChatListData | null>(null);
  useEffect(() => {
    setData(null);
    if (!place) return;
    let active = true;
    const read = () =>
      void chatListOf(place).then(
        (kept) => active && setData(kept),
        () => active && setData(EMPTY_CHAT_LIST),
      );
    read();
    const stop = onChatListChanged(read);
    return () => {
      active = false;
      stop();
    };
  }, [place]);
  return data;
}

/** The rows of a list arranged by its order (lib/chat-list.ts arrangeChats), null until both are
 *  read; an archived chat a message brought back has its mark forgotten. */
export function useArrangedChats(rows: readonly InboxRow[] | null, place: ChatListPlace | null): Arranged | null {
  const data = useChatList(place);
  const arranged = useMemo(() => (rows && data ? arrangeChats(rows, data) : null), [rows, data]);
  const back = arranged?.back.join('\n') ?? '';
  useEffect(() => {
    if (place && arranged && arranged.back.length > 0) void forgetArchived(place, arranged.back).catch(() => undefined);
  }, [place, back]);
  return arranged;
}

/** Mutes a chat of the list for good, or no longer: as its Notifications do. */
async function muteChat(row: InboxRow, on: boolean, place: ChatListPlace, where: NetworkWhere): Promise<void> {
  const kind = kindOf(row);
  switch (kind.kind) {
    case 'contact': {
      const { e2e } = place.pocket === undefined ? await spaceChats() : await placeChats(place.space, place.pocket, place.key);
      await e2e.setNotify(kind.identity, mutedNotify(e2e.notifyOf(kind.identity), on));
      return;
    }
    case 'group': {
      const groups = await (place.pocket === undefined ? spaceGroupsAt : placeGroupsAt(place.space, place.pocket, place.key)).groups();
      await groups.setNotify(kind.id, mutedNotify(groups.list().find((g) => g.id === kind.id)?.notify, on));
      return;
    }
    case 'matrix':
      return onAccount(where, () => matrixSetNotify(kind.room, mutedNotify(matrixNow(where).state?.rooms[kind.room]?.notify, on)));
    case 'xmpp':
      return onAccount(where, () => xmppSetNotify(kind.jid, mutedNotify(xmppNow(where).state?.chats[kind.jid]?.notify, on)));
    case 'nostr':
      return onAccount(where, () => nostrDmSetNotify(kind.key, mutedNotify(nostrDmNow(where).state?.chats[kind.key]?.notify, on)));
    case 'sms':
      return;
  }
}

/** Deletes the messages of the open space's chat with a contact on this phone, after one question. */
async function clearContact(row: InboxRow, identity: string): Promise<void> {
  const name = shownName(row);
  const question = (await importedStay(identity))
    ? t('Delete the messages with {name} on this phone? They cannot be brought back. Imported messages stay: delete them in Imported chats. To delete them on their phone too, open the chat, tap its name and then Delete messages.', { name })
    : t('Delete the messages with {name} on this phone? They cannot be brought back. To delete them on their phone too, open the chat, tap its name and then Delete messages.', { name });
  if (!(await confirm(t('Delete messages'), question, t('Delete')))) return;
  await deleteChatHere(identity);
}

/** Deletes every message of a group on this phone, after one question. */
async function clearGroup(row: InboxRow, id: string, place: ChatListPlace): Promise<void> {
  if (!(await confirm(t('Delete messages'), t('Delete the messages of {name} on this phone? They cannot be brought back. The members keep theirs, and the group stays.', { name: shownName(row) }), t('Delete')))) return;
  const groups = await (place.pocket === undefined ? spaceGroupsAt : placeGroupsAt(place.space, place.pocket, place.key)).groups();
  await groups.clearHere(id);
}

/**
 * Archives a chat, or brings it back from the Archive, with Undo after it where `undo` (home):
 * what holding it down does, and a swipe to the left on its row (#139, components/swipe-row.tsx).
 * `data`: the list's order as read; `pinned`: whether it was pinned, to pin it again on Undo.
 */
export function archiveRow(place: ChatListPlace, row: InboxRow, data: ChatListData, undo: boolean, pinned: boolean): void {
  // One person's row (#245) is each of their chats: archived when all are, and each goes with it.
  const ids = idsOf(row);
  if (ids.length === 0) return;
  const archived = ids.every((id) => isArchived(data, id));
  const was = new Map(ids.map((id) => [id, data.archived.find((mark) => mark.id === id)?.at ?? 0]));
  const each = (run: (id: string) => Promise<unknown>) => ids.reduce<Promise<unknown>>((done, id) => done.then(() => run(id)), Promise.resolve());
  each((id) => archiveChat(place, id, !archived))
    .then(() => {
      if (!undo) return;
      offerUndo(
        archived
          ? { text: t('Back in the list.'), undo: () => each((id) => archiveChat(place, id, true, was.get(id) || Date.now())) }
          : {
              text: t('Archived. A new message from them brings it back.'),
              undo: () =>
                each(async (id) => {
                  await archiveChat(place, id, false);
                  if (pinned) await pinChat(place, id, true);
                }),
            },
      );
    })
    .catch(notDone);
}

/** The chats a row of the list stands for, by identity: one person's every chat (#245) but an SMS
 *  conversation, whose own order is the SMS's (lib/sms-folders.ts), or its own. */
const idsOf = (row: InboxRow): string[] => (row.person ? row.person.rows.filter((part) => !part.sms).map((part) => part.identity) : [row.identity]);

/** The same from a row swiped, which has not read the list's order: it reads it first. */
export function archiveSwiped(place: ChatListPlace, row: InboxRow): void {
  const matrix = row.network === 'matrix' && !row.person;
  chatListOf(place)
    .then((data) => archiveRow(place, row, data, true, !matrix && idsOf(row).some((id) => isPinnedHere(data, id))))
    .catch(notDone);
}

/** Mutes a chat, or lets it sound again; `onChanged` for its row to show it. */
export function muteRow(row: InboxRow, place: ChatListPlace, where: NetworkWhere, onChanged?: () => void): void {
  // One person's row (#245): each of their chats, muted or not as the row is told.
  const on = !row.muted;
  const parts = row.person ? row.person.rows : [row];
  parts
    .reduce<Promise<void>>((done, part) => done.then(() => muteChat(part, on, place, where)), Promise.resolve())
    .then(() => onChanged?.())
    .catch(notDone);
}

/**
 * The actions of the chat held down (`target`), in a sheet. `place`: where the list keeps its order;
 * `where`: whose network accounts it shows. `undo`: Undo shows after archiving, as on home (not in
 * hidden chats, where the bar of the next screen would tell of them). `onChanged`: something of the
 * chat changed that its row shows (muted, or its messages deleted), for the list to read it again.
 * `onDeleteContact`: in hidden chats, asks to delete the messages of a contact's chat (by identity),
 * as its Details do; without it, home's own way (lib/chat-delete.ts).
 */
export function ChatActions({ target, place, where, undo = false, onClose, onChanged, onDeleteContact, readMark = null, onSamePerson }: {
  target: InboxRow | null;
  /** Opens the same person's chats on other networks (#141, app/person.tsx), by the chat's name for joins. */
  onSamePerson?: (key: string, name: string) => void;
  /** Mark as read, or as not read, as a swipe to the right does on home (#148): null where neither is. */
  readMark?: { label: string; run: () => void } | null;
  place: ChatListPlace | null;
  where: NetworkWhere;
  undo?: boolean;
  onClose: () => void;
  onChanged?: () => void;
  onDeleteContact?: (identity: string) => void;
}) {
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  const [data, setData] = useState<ChatListData | null>(null);
  // The chat's folders (#188), from its menu: read live, as each tap changes them.
  const [folderOf, setFolderOf] = useState<InboxRow | null>(null);
  const live = useChatList(folderOf ? place : null);

  useEffect(() => {
    setData(null);
    if (!target || !place) return;
    let active = true;
    void chatListOf(place).then(
      (kept) => active && setData(kept),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [target?.identity, place]);

  if (folderOf && place && live) return <FolderPick place={place} data={live} id={folderOf.identity} title={t('Folders for {name}', { name: shownName(folderOf) })} onClose={() => { setFolderOf(null); onClose(); }} />;
  if (!target || !place) return null;
  const row = target;
  const id = row.identity;
  // One person's row (#245) stands for each of their chats, pinned here, never as a Matrix favourite.
  const ids = idsOf(row);
  const matrixRoom = row.network === 'matrix' && !row.person ? id.slice('matrix:'.length) : null;
  // A Matrix room is pinned as our favourite; the others here.
  const pinned = matrixRoom ? !!row.pinned : !!data && ids.some((one) => isPinnedHere(data, one));
  const archived = !!data && ids.every((one) => isArchived(data, one));

  function pin() {
    onClose();
    if (matrixRoom) {
      onAccount(where, () => matrixTag(matrixRoom, pinned ? null : 'favourite')).catch(notDone);
      return;
    }
    // One person's row pins each of their chats, or none: past the most pins, those pinned now are
    // unpinned again, and it says so.
    const changed: string[] = [];
    ids
      .reduce<Promise<boolean>>(
        (all, one) =>
          all.then(async (fine) => {
            if (!fine) return false;
            if (!(await pinChat(place!, one, !pinned))) return false;
            changed.push(one);
            return true;
          }),
        Promise.resolve(true),
      )
      .then(async (done) => {
        if (done) return;
        for (const one of changed) await pinChat(place!, one, pinned);
        throw new Error(t('At most {n} conversations stay pinned. Unpin one first.', { n: MAX_CHAT_PINS }));
      })
      .catch(notDone);
  }

  function archive() {
    onClose();
    if (data) archiveRow(place!, row, data, undo, matrixRoom ? false : pinned);
  }

  function mute() {
    onClose();
    muteRow(row, place!, where, onChanged);
  }

  function deleteMessages() {
    onClose();
    const kind = kindOf(row);
    if (kind.kind === 'contact') {
      if (onDeleteContact) onDeleteContact(kind.identity);
      else clearContact(row, kind.identity).then(() => onChanged?.()).catch(notDone);
    }
    else if (kind.kind === 'group') clearGroup(row, kind.id, place!).then(() => onChanged?.()).catch(notDone);
  }

  // A person of SMS conversations only (#248): the SMS keeps their order and mute itself, so no
  // pin, archive or mute here to do nothing (FABLE! f3); each opens from the one view.
  const actsOn = !row.person || idsOf(row).length > 0;
  const rows: { label: string; run: () => void; note?: string; danger?: boolean }[] = !actsOn ? [] : [
    {
      label: pinned ? t('Unpin') : t('Pin to the top'),
      run: pin,
      ...(matrixRoom
        ? { note: t('As your favourite on Matrix: your other Matrix apps show it so too.') }
        : row.person?.rows.some((part) => part.network === 'matrix' && part.pinned)
          ? // One person's row (#245) with a Matrix room of theirs our favourite: at the top for that, here or not.
            { note: t('A Matrix room of theirs is your favourite: it keeps them at the top until you take it off in that room.') }
          : {}),
    },
    { label: archived ? t('Unarchive') : t('Archive'), run: archive },
  ];
  // The same person's chats on other networks (#141, app/person.tsx), in Erevos+, which has them: any chat but a group's or a group's MMS (#248: an SMS conversation's too).
  const key = chatKey(row);
  if (key && onSamePerson && EDITION === 'plus' && place.pocket === undefined && !row.locked) {
    const open = onSamePerson;
    rows.push({
      label: t('Same person elsewhere'),
      run: () => {
        onClose();
        open(key, shownName(row));
      },
    });
  }
  // Folders (#188): any chat of the list but an SMS conversation, whose order is the SMS's own.
  // Home's alone: the hidden chats' list has no chips to show them.
  // One person's row (#245): their chats keep their own folders, chosen in each chat's own row.
  if (!row.sms && !row.locked && !row.person && place.pocket === undefined) rows.push({ label: t('Folders…'), run: () => setFolderOf(row) });
  if (readMark) {
    const mark = readMark;
    rows.push({
      label: mark.label,
      run: () => {
        onClose();
        mark.run();
      },
    });
  }
  if (canNotifyChats && actsOn) rows.push({ label: row.muted ? t('Unmute this chat') : t('Mute this chat'), run: mute });
  const kind = kindOf(row).kind;
  // One person's row (#245) deletes nothing: it stands for several chats, each deleted in its own.
  if (!row.locked && !row.person && ((kind === 'contact' && (onDeleteContact || place.pocket === undefined)) || kind === 'group')) rows.push({ label: t('Delete messages'), run: deleteMessages, danger: true });

  return (
    <Sheet visible onClose={onClose} title={shownName(row)}>
      {rows.map((item) => (
        <Pressable key={item.label} accessibilityRole="button" disabled={!data} onPress={item.run} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <Text variant="bodyStrong" tone={data ? undefined : 'faint'} color={data && item.danger ? colors.danger : undefined}>
            {item.label}
          </Text>
          {item.note ? (
            <Text variant="caption" tone="muted">
              {item.note}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </Sheet>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    row: { paddingVertical: space.md, paddingHorizontal: space.sm, borderRadius: radius.md, gap: 2 },
    pressed: { backgroundColor: colors.surfacePressed },
  });
