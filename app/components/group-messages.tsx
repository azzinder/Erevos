// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { BackHandler, Platform, Pressable, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { airSentIn } from '../lib/air';
import { ask } from '../lib/alert';
import { bytesSource, readFile, takeOffRelay } from '../lib/attachments';
import { cardWords } from '../lib/card-share';
import { chatText, exportAsked, exportName } from '../lib/chat-export';
import { AnswersPill } from './face-stack';
import { choose as chooseOption, editableWords, joinedText, placeWords, pollOpen, pollWords, stillEditable, threadRoots, threadSizes, threadWriters, type Air, type Place, type Poll } from '../lib/chat-parts';
import { CAN_COPY, copyText } from '../lib/clipboard';
import type { Among } from '../lib/contact-book';
import { canForward, forwardToGroup, handForward, type Forwardable } from '../lib/forward';
import { sendGroupFile } from '../lib/group-media';
import { asChatMessage, seenMark, type Marked } from '../lib/group-parts';
import { groupKey } from '../lib/group-rows';
import { memberName, type GroupInfo } from '../lib/groups';
import { useOpenHiddenPlace } from '../lib/hidden-contacts';
import { plural, t } from '../lib/i18n';
import { firstLink, fitPreview, previewWay } from '../lib/link-preview';
import { groupLiveKey, hiddenLive, live } from '../lib/live-place';
import { CAN_PREVIEW, makePreview } from '../lib/make-preview';
import { mentionsIn } from '../lib/mentions';
import { messageLine } from '../lib/message-line';
import { searchMessages, type Findable } from '../lib/message-search';
import { CAN_COLLECT, importFromChat } from '../lib/collection-import';
import { useModules } from '../lib/modules';
import { keepAsSticker, stickerMeta } from '../lib/own-stickers';
import { CAN_PLACE } from '../lib/place';
import { throughTor } from '../lib/relay';
import { IpStop } from '../lib/ip-warning';
import { groupIpGate } from './ip-warning';
import { saveText } from '../lib/save-file';
import { stickerOf } from '../lib/stickers';
import type { FileRef } from '../lock/attachment-files';
import type { GroupMessage, GroupParts } from '../lock/group-data';
import { openOwnSticker, type OwnSticker } from '../lock/sticker-data';
import { space } from '../theme/colors';
import { useColors, useMotion, useTheme } from '../theme/context';
import { litGlow, personDrawn, pickedColour } from '../lib/person-colour';
import { groupWord } from '../lib/protection';
import { firstUp } from '../lib/chat-screen';
import { threadOn } from './thread-row';

import { AirCard, airHere, useAir } from './air-card';
import { CardBubble, CardSheet, saveCard } from './card-share';
import type { Answering, ComposerTile, DraftBox, Editing } from './composer';
import { useGroupsWhere } from './groups-at';
import { ReactionsSheet } from './reactions-sheet';
import type { MessageListHandle } from './message-list';
import { MessageMenu, type MenuAction } from './message-menu';
import { PlaceCard, Pinned, PreviewCard, Quote, Reactions } from './message-parts';
import { PersonColourSheet } from './person-colour-sheet';
import { PlaceSheet } from './place-sheet';
import { standing, takeAppointment, onHanded, type Draft } from '../lib/appointment';
import { followSent } from '../lib/calendar-changes';
import { appointedInGroup } from '../lib/groups';
import { AppointmentCard } from './appointment-card';
import { AppointmentSheet, type Proposed } from './event-sheet';
import { PollCard, PollSheet } from './poll';
import { canReadAloud, readAloud, spokenOf, stopReading } from '../lib/read-aloud';
import { readTrouble } from './read-aloud';
import { SpeechSheet } from './speech-sheet';
import { TranslateSheet } from './translate-sheet';
import { canWriteOut } from '../lib/speech';
import { canTranslate } from '../lib/translate';
import { languageOf } from '../lib/translate-ways';
import { SelectBar, selectAction, useSelection } from './select-bar';
import { PLAYS_LAST, StickerPicker, StickerView } from './stickers';
import { Button, Input, Row, Sheet, Text, TextButton } from './ui';
import { WhoRead } from './who-read';
import { plainError } from '../lib/error-text';

// What a group's messages do beyond words and files (lib/group-parts.ts), in its thread
// (components/group-chat.tsx), as in a contact's chat: a message held down opens its menu (react, reply,
// forward, star, pin, copy, delete), and its bubble shows what it answers, a sticker, a place, a
// poll, a link's preview, its reactions, and that it was forwarded or is starred. The messages
// pinned show over the thread; a search goes through the group's messages. Under "+", and the
// message bar's sticker button: a sticker, built in or one of the space's made from photos (sent as
// a photo is); under "+" too, where you are, and a poll.
// Photos, files and voice messages themselves are components/group-media.tsx's.
// Ours, in a group that is not public, are marked as a contact's chat marks them: ✓ sent, ✓✓ once
// it reached the phone of every member who was in the group then, ✓✓✓ once every one read it
// (lib/group-parts.ts seenMark); held down, Who read it lists each member, and when.
// A message answered shows how many answers its thread has (answer after answer, lib/chat-parts.ts
// threadRoots); tapped, or Reply in thread, the thread shows alone, and what is sent there answers
// its first message, or the one answered: an Erevos from before shows them as answers. Select, in
// the menu, chooses several messages to copy, forward or delete together (components/select-bar.tsx).
// Its sender ends a poll (End poll), and a contact card goes under "+" (components/card-share.tsx).

const MARKS = ['✓', '✓✓', '✓✓✓'];
// The group opened at a message goes to it this long after it is there (ms): its list's first rows laid out.
const GOAL_AFTER_MS = 400;
// A message outside the thread shown alone is gone to this long after the thread closes (ms), as its top line does.
const THREAD_CLOSE_MS = 350;

const errorText = (error: unknown) => plainError(error);

type Asked = 'search' | 'export';

// What a public group's own screen (app/public-group.tsx), which has its search and export, asked
// of the group's thread it goes to.
let askedOf: { id: string; what: Asked } | null = null;

/** Has group `id`'s thread, as it shows next, open its search or write the group out. */
/** How long one of ours kept as being sent says so; after it, that it may not have gone. */
const SENDING_SHOWS = 2 * 60_000;

export function askThread(id: string, what: Asked): void {
  askedOf = { id, what };
}

type Target = { key: string; name: string; go: () => Promise<void> };

/**
 * The parts of group `id`'s messages (`messages`, as `info` says the group is), with `name` naming
 * a member by identity and `onNote` showing what went wrong. `list` is the thread's one message list
 * (components/message-list.tsx), to go to a message; `at`, the tag of one to go to once it is
 * there; `draft`, what the message bar holds, which takes the words of one of ours to edit.
 */
export function useGroupMessages({ id, info, messages, name, onNote, list, at, draft, canLive = false }: {
  id: string;
  info: GroupInfo | null;
  messages: GroupMessage[];
  name: (identity: string) => string;
  onNote: (text: string) => void;
  list: RefObject<MessageListHandle | null>;
  at?: string;
  draft?: DraftBox;
  /** Whether where this phone is can be shared live with the group (not a public group's). */
  canLive?: boolean;
}) {
  const colors = useColors();
  const moving = useMotion();
  const look = useTheme().look;
  const { liveWhere, chatView, clear } = look;
  // A Thread (12-12): where it is in words alone, in place of the ticks.
  const threadView = threadOn({ chatView, clear });
  const where = useGroupsWhere();
  const { at: groupsAt } = where;
  const [menuFor, setMenuForNow] = useState<GroupMessage | null>(null);
  // The message whose reactions are listed, who and when (#145 Ν).
  const [reactionsFor, setReactionsFor] = useState<GroupMessage | null>(null);
  // Each opening of a message's menu, so each is a menu of its own (components/message-menu.tsx).
  const [menuTurn, setMenuTurn] = useState(0);
  const setMenuFor = (m: GroupMessage | null) => {
    if (m) setMenuTurn((n) => n + 1);
    setMenuForNow(m);
  };
  const [replying, setReplying] = useState<GroupMessage | null>(null);
  // The message of ours the bar gives new words, while it does.
  // In which row each of photos sent together is (lib/albums.ts), as the thread draws them.
  const albumHome = useRef(new Map<string, string>());
  const [editing, setEditing] = useState<GroupMessage | null>(null);
  // The messages being forwarded (one, or those chosen), while where is picked.
  const [forwarding, setForwarding] = useState<GroupMessage[] | null>(null);
  // One of ours whose readers are shown.
  const [readers, setReaders] = useState<GroupMessage | null>(null);
  // The member whose bubbles are being given a colour (components/person-colour-sheet.tsx).
  const [colouring, setColouring] = useState<string | null>(null);
  // A voice message being written out (components/speech-sheet.tsx): how its sound is read.
  const [hearing, setHearing] = useState<(() => Promise<Uint8Array | null>) | null>(null);
  const [translating, setTranslating] = useState<string | null>(null);
  const [targets, setTargets] = useState<Target[]>([]);
  const [stickering, setStickering] = useState(false);
  const [polling, setPolling] = useState(false);
  // A contact's card being chosen to send: among the space's contacts, or the hidden chats'.
  const [sharingCard, setSharingCard] = useState(false);
  const hiddenLent = useOpenHiddenPlace();
  const among: Among = where.at.hidden ? hiddenLent : 'space';
  // The thread shown alone, by the tag of its first message (null: the whole group).
  const [thread, setThread] = useState<string | null>(null);
  // The messages chosen to copy, forward or delete together, by tag.
  const selection = useSelection<string>();
  // Plays the radio stations and TV channels sent in the group, at a tap (components/air-card.tsx).
  const air = useAir(groupsAt.hidden === true, onNote);
  const [placing, setPlacing] = useState(false);
  const [pinShown, setPinShown] = useState(0);
  const [previews, setPreviews] = useState(false);
  const [previewsTor, setPreviewsTor] = useState(false);
  // What is looked for in the group (null: no search), and which of what it found is gone to.
  const [searching, setSearching] = useState<string | null>(null);
  const [searchAt, setSearchAt] = useState(0);
  // The message to go to once it is there, and the one lit.
  const goal = useRef(at ?? null);
  const [lit, setLit] = useState<string | null>(null);
  // What a public group's own screen asked, taken as the thread shows.
  const [asked, setAsked] = useState<Asked | null>(null);

  const out = !info || info.status !== 'in';
  // An appointment being proposed: a new one, or one handed over from the Agenda or its own card.
  const [proposing, setProposing] = useState<{ draft: Draft | null } | null>(null);
  const appointments = useMemo(() => ({ standing: standing(appointedInGroup(messages)), ...(out ? {} : { propose: (draft: Draft) => setProposing({ draft }) }) }), [messages, out]);
  useEffect(() => {
    if (out) return;
    const take = () => {
      const draft = takeAppointment(`group:${id}`);
      if (draft) setProposing({ draft });
    };
    take();
    return onHanded(take);
  }, [id, out]);
  function sendAppointment({ poll, follow }: Proposed) {
    const from = proposing?.draft;
    setProposing(null);
    send(pollWords(poll), { poll })
      // Followed only once it went, or waits to go, in the chat.
      .then(() => (follow && from ? followSent(where.notes(), from, `group:${id}`, follow) : undefined))
      .catch((error) => {
        if (!(error instanceof IpStop)) onNote(errorText(error));
      });
  }
  // The stickers made from photos of the space, or of the hidden place the group is in.
  const stickerPlace = useMemo(() => where.stickers(), [where]);
  const modules = useModules();
  // The last few messages play their sticker as they show.
  const playing = new Set(messages.slice(-PLAYS_LAST).map((m) => m.tag));

  useEffect(() => {
    where.previews().then(setPreviews, () => setPreviews(false));
    where.previewsTor().then(setPreviewsTor, () => setPreviewsTor(false));
  }, [where]);

  // Who else is in the group, by identity: null in a public group, whose members say nothing of
  // what came and was read. Each one's latest joining, so one of ours waits only for who was there.
  const [others, setOthers] = useState<string[] | null>(null);
  useEffect(() => {
    let active = true;
    void groupsAt
      .groups()
      .then(async (groups) => (groups.isPublic(id) ? null : (await groups.members(id)).flatMap((m) => (m.about && !m.me ? [m.about.id] : []))))
      .then((list) => {
        if (active) setOthers(list);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [id, groupsAt, info]);
  const joined = useMemo(() => {
    const at = new Map<string, number>();
    for (const m of messages) if (m.note && m.text.endsWith('|joined')) at.set(m.text.slice(0, m.text.indexOf('|')), m.at);
    return at;
  }, [messages]);
  const meantFor = (m: GroupMessage) => (others ?? []).filter((member) => (joined.get(member) ?? 0) <= m.at);
  // How far one of ours went, as its mark; none for a member's, or in a public group.
  // With «Where the message is, live» on (#139), where it is in words beside the marks.
  const markOf = (m: GroupMessage) => {
    if (m.from || !m.tag || m.unsent || others === null) return '';
    // Kept before it goes: said as being sent, or, should Erevos have stopped meanwhile, as one
    // that may not have gone.
    if (m.sending) return Date.now() - m.sending < SENDING_SHOWS ? t('sending…') : t('may not have gone');
    const seen = seenMark(m, meantFor(m));
    if (threadView) return firstUp(groupWord(seen));
    return liveWhere ? `${MARKS[seen]} ${groupWord(seen)}` : MARKS[seen];
  };

  useFocusEffect(
    useCallback(() => {
      if (askedOf?.id !== id) return;
      setAsked(askedOf.what);
      askedOf = null;
    }, [id]),
  );

  useEffect(() => {
    if (!asked) return;
    setAsked(null);
    if (asked === 'export') {
      void exportGroup();
      return;
    }
    setSearching('');
    setSearchAt(0);
  }, [asked]);

  useEffect(() => {
    if (!lit) return;
    const timer = setTimeout(() => setLit(null), 1600);
    return () => clearTimeout(timer);
  }, [lit]);

  // What is read aloud stops as the group is left.
  useEffect(() => stopReading, [id]);
  const byTag = (tag: string) => messages.find((m) => !m.note && m.tag === tag);
  const who = (m: GroupMessage) => (m.from ? name(m.from) : t('You'));
  const lineOf = (m: GroupMessage) => messageLine(asChatMessage(m));

  // Each message's thread, by tag, and how many answers each thread has.
  const roots = useMemo(() => threadRoots(messages.filter((m) => !m.note && m.tag)), [messages]);
  // The messages shown: those of the thread shown alone, or all; the same array while neither changes (FABLE! σ3).
  const lines = useMemo(() => (thread ? messages.filter((m) => !m.note && roots.get(m.tag) === thread) : messages), [messages, thread, roots]);
  const sizes = useMemo(() => threadSizes(roots), [roots]);
  // Who answered in each thread, for the faces beside its count (#145 Ι): members, not us.
  const answerers = useMemo(() => {
    const at = new Map<string, GroupMessage>();
    for (const m of messages) if (!m.note && m.tag && !at.has(m.tag)) at.set(m.tag, m);
    const writers = threadWriters(roots, (tag) => (at.has(tag) ? (at.get(tag)!.from ?? '') : undefined), (tag) => at.get(tag)?.at ?? 0);
    const people = new Map<string, { identity: string; name: string }[]>();
    for (const [root, list] of writers) people.set(root, list.filter((w) => w !== '').map((identity) => ({ identity, name: name(identity) })));
    return people;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roots, messages]);
  // A thread whose first message is gone shows no more; another group shown leaves it, and the choosing.
  useEffect(() => {
    if (thread && !roots.has(thread)) setThread(null);
  }, [thread, roots]);
  useEffect(() => {
    setThread(null);
    selection.clear();
  }, [id]);
  // Back ends the choosing, then leaves the thread.
  useEffect(() => {
    if (!selection.on && !thread) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selection.on) selection.clear();
      else setThread(null);
      return true;
    });
    return () => subscription.remove();
  }, [selection.on, thread]);

  // Shows a thread alone, from its first message.
  function openThread(root: string) {
    selection.clear();
    setReplying(null);
    setThread(root);
  }

  // Goes to one of the group's messages, by its tag (the list draws it there if it is not), and
  // lights it a moment.
  function goTo(tag: string) {
    // One outside the thread shown alone (found, pinned): the thread closes first, and the whole
    // group's list goes to it once it is there (FABLE! σ1).
    if (tag && thread && messages.some((m) => m.tag === tag && (m.note || roots.get(m.tag) !== thread))) {
      setThread(null);
      clearTimeout(goalTimer.current ?? undefined);
      goalTimer.current = setTimeout(() => goNow.current(tag), THREAD_CLOSE_MS);
      return;
    }
    if (!tag || !list.current?.toKey(albumHome.current.get(tag) ?? groupKey(tag))) {
      onNote(t('That message is not on this phone.'));
      return;
    }
    setLit(tag);
  }
  // The group opened at a message (a starred one, or one found): gone to once it is among those shown,
  // a moment after, as the list has laid out its first rows.
  const goNow = useRef(goTo);
  goNow.current = goTo;
  const goalTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const wanted = goal.current;
    if (!wanted || !messages.some((m) => m.tag === wanted)) return;
    goal.current = null;
    goalTimer.current = setTimeout(() => goNow.current(wanted), GOAL_AFTER_MS);
  }, [messages]);
  useEffect(() => () => clearTimeout(goalTimer.current ?? undefined), []);

  // Says something of a message for every member; what went wrong shows.
  async function mark(marked: Marked): Promise<GroupMessage | null> {
    try {
      return await (await groupsAt.groups()).mark(id, marked, groupsAt.transport);
    } catch (error) {
      onNote(t('Not sent. {reason}', { reason: errorText(error) }));
      return null;
    }
  }

  function react(m: GroupMessage, emoji: string) {
    void mark({ t: 'react', tag: m.tag, emoji: m.reactions?.[''] === emoji ? '' : emoji });
  }

  function vote(m: GroupMessage, option: number) {
    if (!m.poll || !pollOpen(m)) return;
    void mark({ t: 'vote', tag: m.tag, chose: chooseOption(m.votes?.[''] ?? [], option, !!m.poll.m) });
  }

  // Ends a poll of ours, for every member: it takes no more votes. An Erevos from before shows it still open.
  function endPoll(m: GroupMessage) {
    if (m.from || !pollOpen(m)) return;
    void mark({ t: 'close', tag: m.tag });
  }

  function star(m: GroupMessage) {
    void groupsAt
      .groups()
      .then((groups) => groups.star(id, m.tag, !m.starred))
      .catch((error) => onNote(errorText(error)));
  }

  async function copy(m: GroupMessage) {
    onNote((await copyText(m.text)) ? t('Copied. Any app that reads the clipboard can read it now.') : t('Not copied.'));
  }

  // Deletes a message here, or, ours, for every member: then its file leaves our relay too.
  function remove(m: GroupMessage) {
    ask(t('Delete message'), t('Delete this message? It cannot be brought back.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('This phone'), onPress: () => void deleteHere([m]) },
      ...(!m.from && !out ? [{ text: t('Everyone'), style: 'destructive' as const, onPress: () => void eraseForEveryone([m]) }] : []),
    ]);
  }

  // Deletes messages from this phone only.
  async function deleteHere(list: GroupMessage[]) {
    try {
      const groups = await groupsAt.groups();
      for (const m of list) await groups.deleteHere(id, m.tag);
    } catch (error) {
      onNote(errorText(error));
    }
  }

  // Deletes messages of ours for every member, one by one as one alone goes: each one's file leaves our relay too.
  async function eraseForEveryone(list: GroupMessage[]) {
    for (const m of list) {
      const gone = await mark({ t: 'erase', tag: m.tag });
      if (!gone) return;
      if (gone.put) await takeOffRelay(await groupsAt.relay(), gone.put).catch(() => undefined);
    }
  }

  // Deletes the messages chosen, after one question, each as Delete does it alone: for every member
  // too when all of them are ours.
  function removeChosen(list: GroupMessage[]) {
    if (list.length === 0) return;
    const ours = !out && list.every((m) => !m.from);
    ask(t('Delete messages'), plural(list.length, 'Delete this message? It cannot be brought back.', 'Delete these {n} messages? They cannot be brought back.'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('This phone'),
        onPress: () => {
          selection.clear();
          void deleteHere(list);
        },
      },
      ...(ours
        ? [
            {
              text: t('Everyone'),
              style: 'destructive' as const,
              onPress: () => {
                selection.clear();
                void eraseForEveryone(list);
              },
            },
          ]
        : []),
    ]);
  }

  // Copies the words of the messages chosen, one after the other: of several, each with when and who wrote it.
  async function copyChosen(list: GroupMessage[]) {
    selection.clear();
    const lines = list.map((m) => ({ at: m.at, who: who(m), text: m.text && !m.sticker && !m.place && !m.poll && !m.file ? m.text : lineOf(m) }));
    onNote((await copyText(joinedText(lines))) ? t('Copied. Any app that reads the clipboard can read it now.') : t('Not copied.'));
  }

  const forwardable = (m: GroupMessage): Forwardable => {
    const { text, file, ms, sticker, place, poll, preview, card, air } = m;
    return { text, file, ms, sticker, place, poll, preview, card, air };
  };

  // Asks where messages go (one, or those chosen, in the order they were sent): to a contact's chat,
  // or another group, of the space or the hidden place.
  async function startForward(chosen: GroupMessage[]) {
    const list = [...chosen].sort((a, b) => a.at - b.at);
    setForwarding(list);
    setTargets([]);
    const [chats, groups] = await Promise.all([groupsAt.chats().catch(() => null), groupsAt.groups().catch(() => null)]);
    const contacts: Target[] = (chats?.e2e.contacts() ?? [])
      .filter((c) => !c.request)
      .map((c) => ({
        key: `contact:${c.identity}`,
        name: memberName(c.identity, [c]),
        go: async () => {
          for (const m of list) handForward(`contact:${c.identity}`, forwardable(m));
          where.openContact(c.identity);
        },
      }));
    const others: Target[] = (groups?.list() ?? [])
      .filter((g) => g.status === 'in')
      .map((g) => ({
        key: `group:${g.id}`,
        name: t('{name} (group)', { name: g.name }),
        go: async () => {
          onNote(t('Forwarding…'));
          for (const m of list) await forwardToGroup(g.id, forwardable(m), groupsAt);
          onNote('');
          if (g.id !== id) where.openGroup(g.id);
        },
      }));
    setTargets([...contacts, ...others]);
  }

  // Whether a message of ours can take new words, for every member: words of our own (lib/chat-parts.ts)
  // the phone sent, within the last day (EDIT_FOR).
  const canEdit = (m: GroupMessage) => !out && !m.from && !m.note && !!m.tag && !m.unsent && editableWords(m) && stillEditable(m.at, Date.now());

  function startEditing(m: GroupMessage) {
    setReplying(null);
    setEditing(m);
    draft?.set(m.text);
  }

  function stopEditing() {
    setEditing(null);
    draft?.set('');
  }

  function menuActions(m: GroupMessage): MenuAction[] {
    const actions: MenuAction[] = [];
    if (!out) actions.push({ title: t('Reply'), onPress: () => setReplying(m) });
    if (!thread && !out) actions.push({ title: t('Reply in thread'), onPress: () => openThread(roots.get(m.tag) ?? m.tag) });
    if (canForward(m)) actions.push({ title: t('Forward'), onPress: () => void startForward([m]) });
    actions.push({ title: m.starred ? t('Unstar') : t('Star'), onPress: () => star(m) });
    if (!out) actions.push({ title: m.pinned ? t('Unpin') : t('Pin'), onPress: () => void mark({ t: 'pin', tag: m.tag, on: !m.pinned }) });
    if (CAN_COPY && m.text && !m.sticker && !m.place && !m.poll) actions.push({ title: t('Copy'), onPress: () => void copy(m) });
    if (canTranslate() && m.text && !m.sticker && !m.place && !m.poll && languageOf(m.text)) {
      const said = m.text;
      actions.push({ title: t('Translate'), onPress: () => setTranslating(said) });
    }
    if (canReadAloud() && m.text && !m.sticker && !m.place && !m.poll && !m.air) actions.push({ title: t('Read aloud'), onPress: () => readAloud(`group|${m.tag}`, spokenOf(m.text, t('link')), (why) => onNote(readTrouble(why))) });
    // One to hear once is never written out: its words would be heard again, as often as asked.
    if (m.file && m.ms !== undefined && !m.file.from && !m.file.once && canWriteOut()) {
      const file = m.file;
      actions.push({ title: t('In words'), onPress: () => setHearing(() => () => readFile(file)) });
    }
    if (canEdit(m)) actions.push({ title: t('Edit'), onPress: () => startEditing(m) });
    if (!out && !m.from && !m.unsent && pollOpen(m)) actions.push({ title: m.poll?.w ? t('Cancel the appointment') : t('End poll'), onPress: () => endPoll(m) });
    if (markOf(m)) actions.push({ title: t('Who read it'), onPress: () => setReaders(m) });
    if (m.file?.sticker && !m.file.from) actions.push({ title: t('Add to my stickers'), onPress: () => void addToStickers(m.file!) });
    // A photo or file that is here goes into the Collection of the group's place too: the space's, or the hidden place's the group lives in.
    if (m.file && !m.file.sticker && !m.file.once && !m.file.from && CAN_COLLECT && modules.has('collection')) actions.push({ title: t('Save to the Collection'), onPress: () => void saveToCollection(m.file!) });
    if (m.from && !clear) actions.push({ title: t('Colour for {name}', { name: name(m.from) }), onPress: () => setColouring(m.from) });
    actions.push(selectAction(() => selection.start(m.tag)));
    actions.push({ title: t('Delete'), danger: true, onPress: () => remove(m) });
    return actions;
  }

  // The preview of the first link in words typed, when this phone makes them, only through Tor
  // with their own Tor switch on (lib/link-preview.ts previewWay, lib/make-preview.ts).
  async function previewOf(text: string): Promise<GroupParts> {
    const way = CAN_PREVIEW ? previewWay(previews, previewsTor, throughTor()) : 'none';
    const link = way !== 'none' ? firstLink(text) : null;
    if (!link) return {};
    onNote(t('Making the link’s preview…'));
    const made = await makePreview(link, way === 'tor');
    onNote('');
    const preview = made && fitPreview(text, made);
    return preview ? { preview } : {};
  }

  /**
   * Sends words, typed (with what they answer and a link's preview) or, given `parts`, a sticker's, a
   * place's or a poll's; or, while one of ours is edited, gives it the words typed, for every member.
   */
  async function send(text: string, parts?: GroupParts): Promise<void> {
    if (!parts && editing) {
      if (text !== editing.text) {
        try {
          await (await groupsAt.groups()).mark(id, { t: 'edit', tag: editing.tag, text }, groupsAt.transport);
        } catch (error) {
          throw new Error(t('Not edited. {reason}', { reason: errorText(error) }));
        }
        onNote(t('Edited for everyone.'));
      }
      setEditing(null);
      return;
    }
    // That the relays that carry it see this phone's internet address is said once for the group,
    // before (components/ip-warning.tsx). Cancel there sends nothing, and says nothing more.
    if (!(await groupIpGate(id, groupsAt.hidden))) throw new IpStop();
    const groups = await groupsAt.groups();
    // The members named with @ and their whole name (lib/mentions.ts): told in a muted group too.
    const named = parts ? [] : mentionsIn(text, (await groups.members(id).catch(() => [])).flatMap((m) => (m.about && !m.me ? [{ identity: m.about.id, name: name(m.about.id) }] : [])));
    // In a thread, what goes answers the one answered, or else its first message.
    const re = replying?.tag ?? thread ?? undefined;
    const carried = parts ? { ...(thread && !parts.re ? { re: thread } : {}), ...parts } : { ...(re ? { re } : {}), ...(await previewOf(text)), ...(named.length > 0 ? { named } : {}) };
    await groups.send(id, text, groupsAt.transport, carried);
    if (!parts) setReplying(null);
  }

  function sendParts(text: string, parts: GroupParts) {
    send(text, parts).catch((error) => {
      if (!(error instanceof IpStop)) onNote(errorText(error));
    });
  }

  // Sends a sticker made from a photo: as a photo goes, marked as a sticker (lib/own-stickers.ts).
  async function sendOwnSticker(sticker: OwnSticker) {
    setStickering(false);
    try {
      const picture = await openOwnSticker(sticker);
      if (!picture) throw new Error(t('This sticker\'s picture is gone.'));
      onNote(t('Sending the sticker…'));
      await sendGroupFile(await groupsAt.groups(), id, await groupsAt.relay(), bytesSource(picture), stickerMeta(picture), undefined, groupsAt.transport, undefined, thread ? { re: thread } : {});
      onNote('');
    } catch (error) {
      onNote(t('Not sent. {reason}', { reason: errorText(error) }));
    }
  }

  // Keeps a sticker that came as one of the space's own.
  async function addToStickers(file: FileRef) {
    try {
      await keepAsSticker(stickerPlace, file);
      onNote(t('Added to your stickers.'));
    } catch (error) {
      onNote(errorText(error));
    }
  }

  // Copies a photo or file of the group, as the same bytes, into the Collection of this group's place.
  async function saveToCollection(file: FileRef) {
    try {
      await importFromChat(stickerPlace, file);
      onNote(t('Saved to the Collection.'));
    } catch (error) {
      onNote(t('Not added. {error}', { error: errorText(error) }));
    }
  }

  // Writes the group out as text where the owner picks (lib/chat-export.ts), once they say so.
  async function exportGroup() {
    if (!info) return;
    // A hidden place's group: the question says first that the file shows it is there.
    const asked = exportAsked({ hidden: !!where.at.hidden });
    const go = await new Promise<boolean>((resolve) =>
      ask(t('Export this chat?'), asked, [
        { text: t('Cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('Export'), onPress: () => resolve(true) },
      ]),
    );
    if (!go) return;
    const now = Date.now();
    const written = messages
      .filter((m) => !m.note)
      .map((m) => ({
        ...asChatMessage(m),
        mine: !m.from,
        by: m.from ? name(m.from) : undefined,
        reactedBy: Object.entries(m.reactions ?? {}).map(([member, emoji]) => ({ emoji, name: member ? name(member) : t('You') })),
        votedBy: Object.entries(m.votes ?? {}).map(([member, chose]) => ({ chose, name: member ? name(member) : t('You') })),
      }));
    try {
      const where = await saveText(exportName(info.name, now), chatText(written, info.name, now));
      if (where) onNote(t('Saved in {where}. There it is outside Erevos, not encrypted.', { where }));
    } catch (error) {
      onNote(t('Not saved. {error}', { error: errorText(error) }));
    }
  }

  // The messages chosen, in the thread's order, those still here.
  const chosenNow = selection.on ? messages.filter((m) => !m.note && m.tag && selection.chosen.has(m.tag)) : [];
  const pins = messages.filter((m) => !m.note && m.pinned).sort((a, b) => b.pinned! - a.pinned!);
  const pinnedNow = pins.length > 0 ? pins[pinShown % pins.length] : null;
  const findable: Findable[] = messages.filter((m) => !m.note).map((m) => ({ ...asChatMessage(m), peer: `group:${id}`, mine: !m.from }));
  const hits = searching ? searchMessages(findable, searching) : [];
  const goToHit = (n: number) => {
    const hit = hits[n];
    if (!hit) return;
    setSearchAt(n);
    goTo(hit.tag);
  };

  return {
    /** How this group's appointments stand, for their cards (components/appointment-card.tsx). */
    appointments,
    albumHome,
    /** Opens the colour of a member's bubbles. */
    pickColour: setColouring,
    /** Opens a message's menu. */
    hold: (m: GroupMessage) => {
      if (!m.note && m.tag) setMenuFor(m);
    },
    /** What a double tap on a message does: a reaction, once it went, and not while messages are chosen. */
    quickReact: (m: GroupMessage): ((emoji: string) => void) | undefined => (out || m.note || !m.tag || m.unsent || m.file || selection.on ? undefined : (emoji) => react(m, emoji)),
    /** Puts our last message in the bar to change it, if it still can be; false when it cannot. */
    editLast: (): boolean => {
      const last = editing ? undefined : messages.findLast((m) => !m.from && !m.note);
      if (!last || !canEdit(last)) return false;
      startEditing(last);
      return true;
    },
    /** Goes to one of the group's messages, by its tag, and lights it a moment. */
    goTo,
    /** A bubble's look while it is the one gone to. */
    // Gone to from an answer: lit for a moment in the colour of who wrote it (#185).
    litStyle: (m: GroupMessage): StyleProp<ViewStyle> => {
      if (!lit || m.tag !== lit) return null;
      if (!m.from) return litGlow(colors.primary, moving);
      const their = personDrawn(colors, look, m.from, pickedColour(info?.colours, m.from));
      return litGlow(their.ink, moving, their.glow);
    },
    /** What a message answers, at the top of its bubble. */
    quote: (m: GroupMessage, ink: StyleProp<TextStyle>): ReactNode => {
      if (!m.re) return null;
      const quoted = byTag(m.re);
      return <Quote name={quoted ? who(quoted) : ''} line={quoted ? lineOf(quoted) : ''} ink={ink} onPress={() => goTo(m.re!)} />;
    },
    /** A sticker, a place, a poll, a contact card, or a station or channel, in place of the words; null for others. */
    body: (m: GroupMessage, ink: StyleProp<TextStyle>): ReactNode => {
      if (m.sticker) return <StickerView name={m.sticker} fallback={m.text} play={playing.has(m.tag)} tap onLongPress={() => setMenuFor(m)} />;
      if (m.place) return <PlaceCard place={m.place} ink={ink} />;
      if (m.poll) {
        if (m.poll.w) {
          const others = Object.entries(m.votes ?? {}).filter(([member]) => member).map(([member, chose]) => ({ name: name(member), chose }));
          return <AppointmentCard w={m.poll.w} tag={m.tag} mine={!m.from} voters={others} chose={m.votes?.[''] ?? []} closed={!!m.closed} onChoose={out || m.unsent ? undefined : (option) => vote(m, option)} onEnd={out || m.unsent || m.from ? undefined : () => endPoll(m)} ink={ink} />;
        }
        const voters = Object.entries(m.votes ?? {}).map(([member, chose]) => ({ name: member ? name(member) : t('You'), chose }));
        return <PollCard poll={m.poll} voters={voters} mine={m.votes?.[''] ?? []} onChoose={out ? undefined : (option) => vote(m, option)} ink={ink} ended={!!m.closed} />;
      }
      if (m.card) return <CardBubble card={m.card} ink={ink} onSave={() => saveCard(m.card!, where.at.hidden)} />;
      if (airHere(m)) {
        return <AirCard message={m} ink={ink} onPlay={() => void air.play(m, { sentIn: airSentIn(!m.from, !!m.forwarded, `group ${id.slice(0, 48)}`) })} onOpen={air.open} onLongPress={() => setMenuFor(m)} />;
      }
      return null;
    },
    /** Under a message answered, outside a thread: how many answers its thread has, to show it. */
    threadCount: (m: GroupMessage): ReactNode => {
      const n = thread || m.note ? 0 : (sizes.get(m.tag) ?? 0);
      if (!n) return null;
      return <AnswersPill count={n} people={answerers.get(m.tag) ?? []} mine={!m.from && !threadView} onPress={() => openThread(m.tag)} />;
    },
    /** The thread shown alone, by the tag of its first message, or null. */
    thread,
    /** Whether a message shows: in the thread shown, or any while none is. */
    inThread: (m: GroupMessage): boolean => !thread || (!m.note && roots.get(m.tag) === thread),
    /** The messages shown: those of the thread shown alone, or all. */
    lines,
    /** Shows the whole group again. */
    closeThread: () => setThread(null),
    /** Messages are being chosen: a tap on one adds it or takes it out. */
    choosing: selection.on,
    /** Whether a message is one of those chosen. */
    chosen: (m: GroupMessage): boolean => selection.on && selection.chosen.has(m.tag),
    /** Adds a message to those chosen, or takes it out. */
    choose: (m: GroupMessage) => {
      if (!m.note && m.tag) selection.toggle(m.tag);
    },
    /** The bar over the thread while messages are chosen, in place of the group's. */
    selectBar: selection.on ? (
      <SelectBar
        count={chosenNow.length}
        onCancel={selection.clear}
        onAll={() => selection.set(messages.filter((m) => !m.note && m.tag && (!thread || roots.get(m.tag) === thread)).map((m) => m.tag))}
        onCopy={CAN_COPY && chosenNow.length > 0 ? () => void copyChosen(chosenNow) : undefined}
        onForward={chosenNow.length > 0 && chosenNow.every(canForward) ? () => void startForward(chosenNow) : undefined}
        onDelete={chosenNow.length > 0 ? () => removeChosen(chosenNow) : undefined}
      />
    ) : null,
    /** A link's preview, under the words. */
    preview: (m: GroupMessage, ink: StyleProp<TextStyle>): ReactNode => (m.preview && !m.file ? <PreviewCard preview={m.preview} ink={ink} /> : null),
    /** What goes beside a message's time: that it was forwarded or edited, its star, and, on a linked device, that the phone could not send it. */
    caption: (m: GroupMessage): string => [m.forwarded ? t('Forwarded') : '', m.edited ? t('Edited') : '', m.starred ? '★' : '', m.unsent ? t('Not sent by the phone') : '', markOf(m)].filter(Boolean).join('  ·  '),
    /** The reactions under a bubble. */
    reactions: (m: GroupMessage): ReactNode => (
      <Reactions signs={Object.values(m.reactions ?? {})} mine={m.reactions?.['']} mineSide={!m.from && !threadView} onPress={() => setReactionsFor(m)} />
    ),
    /** The messages pinned, over the thread. */
    pinned: pinnedNow ? (
      <Pinned
        line={lineOf(pinnedNow)}
        index={pinShown % pins.length}
        count={pins.length}
        onPress={() => {
          goTo(pinnedNow.tag);
          setPinShown((n) => (n + 1) % pins.length);
        }}
      />
    ) : null,
    /** The search, over the thread while it is open. */
    search:
      searching !== null ? (
        <Row style={{ paddingHorizontal: space.lg }}>
          <Input
            value={searching}
            onChangeText={(text) => {
              setSearching(text);
              setSearchAt(0);
            }}
            onSubmitEditing={() => goToHit(searchAt)}
            placeholder={t('Search in this chat')}
            autoFocus
            returnKeyType="search"
            style={{ flex: 1 }}
          />
          <Text variant="caption" tone="muted">
            {searching.trim() ? (hits.length > 0 ? t('{n} of {count}', { n: searchAt + 1, count: hits.length }) : t('None')) : ''}
          </Text>
          <Step sign="▲" label={t('Earlier')} onPress={() => goToHit(Math.min(hits.length - 1, searchAt + 1))} />
          <Step sign="▼" label={t('Later')} onPress={() => goToHit(Math.max(0, searchAt - 1))} />
          <Step sign="✕" label={t('Close')} onPress={() => setSearching(null)} />
        </Row>
      ) : null,
    /** Opens the search. */
    startSearch: () => {
      setSearching('');
      setSearchAt(0);
    },
    exportGroup: () => void exportGroup(),
    /** What the next message answers, over the field, with ✕ to drop it. */
    answering: replying && !editing ? ({ name: who(replying), line: lineOf(replying), onPress: () => goTo(replying.tag), onClose: () => setReplying(null) } satisfies Answering) : null,
    /** The message of ours the bar edits, over the field, with ✕ to stop. */
    editing: editing ? ({ line: lineOf(editing), onClose: stopEditing } satisfies Editing) : null,
    send,
    /** Opens the stickers, from the message bar's button. */
    openStickers: () => setStickering(true),
    /** The panel's tiles after the photos and files: a sticker, where you are, a poll, a contact card. */
    attachMore: (afterPanel: (then: () => void) => void): ComposerTile[] => [
      { key: 'sticker', title: t('Sticker'), icon: 'sticker', onPress: () => afterPanel(() => setStickering(true)) },
      ...(CAN_PLACE ? [{ key: 'place', title: t('Location'), icon: 'place' as const, onPress: () => afterPanel(() => setPlacing(true)) }] : []),
      { key: 'appointment', title: t('Appointment'), icon: 'appointment', onPress: () => afterPanel(() => setProposing({ draft: null })) },
      { key: 'poll', title: t('Poll'), icon: 'poll', onPress: () => afterPanel(() => setPolling(true)) },
      { key: 'card', title: t('Contact card'), icon: 'contact', onPress: () => afterPanel(() => setSharingCard(true)) },
    ],
    /** Sends a radio station or TV channel picked in the Collection for this group (lib/air.ts). */
    sendAir: (one: { text: string; air: Air }) => sendParts(one.text, { air: one.air }),
    sheets: (
      <>
        {air.screens}
        <ReactionsSheet
          visible={reactionsFor !== null}
          list={Object.entries(messages.find((m) => m.tag === reactionsFor?.tag)?.reactions ?? {}).map(([who, emoji]) => ({
            who,
            emoji,
            at: messages.find((m) => m.tag === reactionsFor?.tag)?.reactedAt?.[who],
          }))}
          nameOf={(who) => (who ? name(who) : t('You'))}
          onClose={() => setReactionsFor(null)}
        />
        <MessageMenu
          key={`menu-${menuTurn}`}
          visible={menuFor !== null}
          onClose={() => setMenuFor(null)}
          line={menuFor ? lineOf(menuFor) : ''}
          mine={!!menuFor && !menuFor.from}
          reaction={menuFor?.reactions?.['']}
          onReact={menuFor && !out ? (emoji) => react(menuFor, emoji) : undefined}
          actions={menuFor ? menuActions(menuFor) : []}
        />
        <Sheet visible={!!forwarding} onClose={() => setForwarding(null)} title={t('Forward to')}>
          {forwarding ? (
            <>
              <Text variant="caption" tone="muted" numberOfLines={2}>
                {forwarding.map(lineOf).join(' · ')}
              </Text>
              {targets.map((target) => (
                <TextButton
                  key={target.key}
                  title={target.name}
                  onPress={() => {
                    setForwarding(null);
                    selection.clear();
                    setTimeout(() => void target.go().catch((error) => onNote(t('Not sent. {reason}', { reason: errorText(error) }))), Platform.OS === 'web' ? 0 : 300);
                  }}
                />
              ))}
              <Text variant="caption" tone="muted">
                {t('It goes as a copy, sent anew and end-to-end encrypted, marked as forwarded but not from where.')}
              </Text>
            </>
          ) : null}
        </Sheet>
        <PersonColourSheet
          who={colouring}
          nameOf={name}
          colours={info?.colours}
          choose={(member, hex) => void groupsAt.groups().then((groups) => groups.setMemberColour(id, member, hex)).catch((error) => onNote(errorText(error)))}
          onClose={() => setColouring(null)}
        />
        <SpeechSheet sound={hearing} onClose={() => setHearing(null)} />
        <TranslateSheet text={translating} onClose={() => setTranslating(null)} />
        <Sheet visible={!!readers} onClose={() => setReaders(null)} title={t('Who read it')}>
          {readers ? <Readers m={readers} members={meantFor(readers)} name={name} /> : null}
        </Sheet>
        <Sheet visible={stickering} onClose={() => setStickering(false)} title={t('Send a sticker')}>
          <StickerPicker
            onPick={(sticker) => {
              setStickering(false);
              const drawn = stickerOf(sticker);
              if (drawn) sendParts(drawn.emoji, { sticker });
            }}
            mine={{ place: stickerPlace, onPick: (sticker) => void sendOwnSticker(sticker) }}
          />
        </Sheet>
        <PollSheet
          visible={polling}
          onClose={() => setPolling(false)}
          onSend={(poll: Poll) => {
            setPolling(false);
            sendParts(pollWords(poll), { poll });
          }}
        />
        <AppointmentSheet visible={proposing !== null} draft={proposing?.draft ?? null} asks={where.at.hidden} onSend={sendAppointment} onClose={() => setProposing(null)} />
        <CardSheet
          visible={sharingCard}
          onClose={() => setSharingCard(false)}
          among={among}
          onSend={(card) => {
            setSharingCard(false);
            sendParts(cardWords(card), { card });
          }}
        />
        <PlaceSheet
          visible={placing}
          onClose={() => setPlacing(false)}
          onSend={(place: Place) => {
            setPlacing(false);
            sendParts(placeWords(place), { place });
          }}
          onLive={
            canLive
              ? (place: Place, minutes: number) => {
                  setPlacing(false);
                  const shares = where.at.hidden ? hiddenLive : live;
                  void shares.start(groupLiveKey(id), minutes).then(() => shares.moved({ ...place, at: Date.now() }));
                }
              : undefined
          }
          liveSaid={t('Where you go is sent to every member of the group each minute, end-to-end encrypted with its key, never over LoRa. It shows on the group map, with only those who share theirs. A notice shows while it goes, with Stop.')}
          said={t('Everyone in {name} gets this place once, end-to-end encrypted. Erevos does not follow where you go after.', { name: info?.name ?? '' })}
        />
      </>
    ),
  };
}

// Each member one of ours was for: who read it and when, whose phone it reached and when, and who has neither yet.
function Readers({ m, members, name }: { m: GroupMessage; members: string[]; name: (identity: string) => string }) {
  const read = members.flatMap((member) => (m.read?.[member] !== undefined ? [{ key: member, name: name(member), at: m.read[member] }] : []));
  const came = members.flatMap((member) => (m.read?.[member] === undefined && m.got?.[member] !== undefined ? [{ key: member, name: name(member), at: m.got[member] }] : []));
  const waiting = members.filter((member) => m.read?.[member] === undefined && m.got?.[member] === undefined).map((member) => ({ key: member, name: name(member) }));
  return <WhoRead read={read} came={came} waiting={waiting} note={t('Each member’s phone tells you, end-to-end encrypted. A member whose Erevos is older than these marks tells nothing, and stays under Not yet.')} />;
}

function Step({ sign, label, onPress }: { sign: string; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => ({ padding: 6, opacity: pressed ? 0.6 : 1 })}>
      <View>
        <Text style={{ fontSize: 16, color: colors.accentText }}>{sign}</Text>
      </View>
    </Pressable>
  );
}
