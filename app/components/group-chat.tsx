// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatLookSheet } from './chat-look';
import { canNotifyChats, ChatNotifySheet } from './chat-notify-sheet';
import { notifyLevel, withNotifyLevel, type NotifyLevel } from '../lock/chat-notify';
import { lastSeenText } from '../lib/last-seen';
import { ChatPinGate } from './chat-pin-gate';
import { DayMark, InThread } from './chat-thread-lines';
import { MessageList, type MessageListHandle } from './message-list';
import { useListRise } from './rise';
import { useThreadView } from './thread-row';
import { CLEAR_BAR_WRAP, ClearActions } from './clear-word';
import { DraftComposer, IconButton, useDraft } from './composer';
import { useGlassBlur } from './glass';
import { GlassUnder, useGlassGround } from './glass-blur';
import { GroupLiveCard } from './group-live-card';
import { useGroupMedia } from './group-media';
import { GROW_ASK, GrowingCard } from './group-growing';
import { AppointmentsHere } from './appointment-card';
import { useGroupMessages } from './group-messages';
import { useGroupsWhere } from './groups-at';
import { BackIcon, MoreIcon, ShieldIcon } from './icons';
import { KeyboardPaddedView } from './keyboard';
import { PasswordSheet } from './PasswordSheet';
import { FaceStack } from './face-stack';
import { ThreadTop } from './message-parts';
import { KeyFace } from './key-face';
import { LinkedText } from './linked-text';
import { DoubleTapPressable } from './double-tap';
import { FoldText } from './fold-text';
import { VoiceBar } from './voice-bar';
import { AddVoice } from './read-aloud';
import { usePublicGroup } from './public-group';
import { ChosenMark, chosenStyle } from './select-bar';
import { PhoneSign, ShortcutTile, VideoSign } from './shortcut-tile';
import { Button, Card, Chip, Field, Input, Row, Sheet, Text, TextButton } from './ui';
import { choose, confirm } from '../lib/alert';
import { screenOfGroup, showOnScreen } from '../lib/background';
import { takeAir } from '../lib/air';
import { forwardedTo } from '../lib/forward';
import { gatherAlbums, type Gathered } from '../lib/albums';
import { withGoing } from '../lib/file-goes';
import { PHOTO_WIDE } from '../lib/photo-box';
import { groupKey, groupRows, type GroupRow } from '../lib/group-rows';
import { oursCame } from '../lib/message-list';
import { useDrawCounted } from '../lib/busy-draw';
import { currentCall } from '../lib/call';
import { sameDay } from '../lib/day-mark';
import { shownLine } from '../lib/call-lines';
import { callPermissions } from '../lib/call-permissions';
import { hiddenLive, live } from '../lib/live-place';
import { callsOffHere, callsOffNote } from '../lib/modes';
import { currentGroupCall } from '../lib/group-call';
import { groupCallGoingOn, joinGroupCall, onGroupCallChange, startGroupCall } from '../lib/group-calls';
import { MAX_GROUP_NAME } from '../lib/group-signal';
import { canGrowGroups, canPqGroups } from '../lib/core';
import { ASK_AGAIN, MAX_GROUP_DESC, MAX_GROUP_TEXT, memberName, GREW, MOST_PQ_MEMBERS, noteText, type GroupInfo, type GroupMember } from '../lib/groups';
import { leftOff } from '../lib/left-off';
import { namesFor, typingMention, withMention } from '../lib/mentions';
import { takeShared } from '../lib/share-in';
import { press } from '../lib/haptics';
import { plural, t } from '../lib/i18n';
import { appShown, onAppShown, onPlaceAppShown, placeAppShown } from '../lib/receiver';
import { keepPrivate } from '../lib/screen-privacy';
import { GROUP_TYPING_EVERY, onGroupTyping, sayGroupTyping } from '../lib/space-typing';
import { TYPING_SHOWS } from '../lib/chat-screen';
import { rtc } from '../lib/webrtc';
import { makeChatPin, opensChat, RELOCK_MS } from '../lock/chat-pin';
import { ownSpaceKey } from '../lock/config';
import { useLock } from '../lock/context';
import { currentSpace } from '../lock/keys';
import { MAX_NAME } from '../lock/e2e-data';
import type { GroupMessage } from '../lock/group-data';
import { radius, space, withAlpha, type Colors } from '../theme/colors';
import { bubbleStyles, NO_GLOSS, THREAD_FLAT, type Bubbles } from '../theme/bubbles';
import { isClearColors } from '../theme/clear';
import { PERSON_EDGE, personDrawn, personHue, pickedColour } from '../lib/person-colour';
import { faceCorners } from '../lib/face-shape';
import { TheirsChosenInks, useStyles, useTheme } from '../theme/context';
import type { ChatLook } from '../theme/chat-theme';
import { ContactPicker, groupableContacts } from './contact-picker';
import { useDirectNow } from './mode-picker';
import { ChatMedia } from './chat-media';
import { groupMedia } from '../lib/chat-media';
import { wordsToSend } from '../lib/link-clean';
import { IpStop } from '../lib/ip-warning';
import { throughTor } from '../lib/relay';
import { IpQuiet, quietLineShows } from './ip-warning';
import { plainError } from '../lib/error-text';

// A group chat (lib/groups.ts), of the space or of a hidden place (components/groups-at.tsx): its messages, each of others' with the sender's name, notes of who
// joined and left, and the message bar to write in (components/composer.tsx). Its members sheet,
// under ⋯, lists who is in it and what the group is about (its description); the admin adds
// contacts, takes members out, renames it and says what it is about, and anyone can leave. The call button at the top starts a call in the group (lib/group-calls.ts), and
// the members sheet a video call; the call going on shows above the messages, to join. "+" and the
// microphone in the bar send photos, files and voice messages (components/group-media.tsx).
// A message held down opens its menu, and its bubble shows what it answers, a sticker, a place, a
// poll, a contact card or a link's preview, its reactions, and how many answers its thread has; a
// thread shows alone, and messages chosen together have the top bar (components/group-messages.tsx).
// `at`: the tag of a message to go to, starred or found.
// In a group that is not public, the members sheet asks a member who is not a contact for their
// contact link (Add as contact), and names a contact who has no name yet; a member who asks for
// this phone's shows as a card over the messages, to Send or not (lib/groups.ts `askContact`),
// unless they are a contact here already. Asking and answering are the phone's, which holds the
// account's keys: a linked device names contacts, and the phone takes the name.
// A hidden place's group has no PIN of its own, as its hidden chats have none, and is never public.

type Contact = { identity: string; name: string };

// What asking for a contact link says, on the card and before Send in the members sheet: `who` is
// a member's label, which starts in small letters.
const askTitle = (who: string) => upperFirst(t('{who} asks for your contact link', { who }));
const upperFirst = (text: string) => {
  const [first = '', ...rest] = [...text];
  return first.toLocaleUpperCase() + rest.join('');
};
// The touch area around a control under a member's name: the line is short, the finger is not.
const TALL = { top: 14, bottom: 14, left: 8, right: 8 };
// The messages drawn while a group's PIN is asked for.
const NONE: GroupMessage[] = [];
// A row of the thread by its key (lib/group-rows.ts): one function, so the list keeps its rows.
const keyOfRow = (row: { key: string }) => row.key;
// Few messages stay at the top of the thread, which is drawn from its end up.
const FROM_TOP = { flexGrow: 1, justifyContent: 'flex-end' } as const;
const askBody = () => t('Only you see this. Send yours if you know who they are: you become each other’s contacts. If you don’t, they are not told.');

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (at: number) => {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/**
 * Group `id`'s chat; `onBack` goes back from it. Its own look, and how to keep a new one, goes to
 * `onLook`, for the screen that draws the chat in it (components/chat-look.tsx, app/chat.tsx).
 */
export function GroupChat({ id, at, onBack, onLook }: { id: string; at?: string; onBack: () => void; onLook: (chat: ChatLook | null) => void }) {
  useDrawCounted();
  const { at: groupsAt, linked: groupsLinked } = useGroupsWhere();
  const hidden = groupsAt.hidden;
  // Whether Erevos shows, to this group: a hidden place's shows also with its space still locked.
  const showsNow = hidden ? placeAppShown : appShown;
  // Direct connections (lib/direct.ts), read again as the switch or a Tor setting changes.
  const directOn = useDirectNow();
  const styles = useStyles(makeStyles);
  const { colors, look } = useTheme();
  const barBlur = useGlassBlur();
  // The phone's own blur under the bar (#165), and its lighter glass over it.
  const barGround = useGlassGround();
  const b = useMemo(() => bubbleStyles(look.bubbles, colors, look.textSize, look.chatView), [look.bubbles, colors, look.textSize, look.chatView]);
  // A Thread (12-12): no bubbles; the time, a line and a dot at the left (components/thread-row.tsx).
  const thread = useThreadView();
  // Each person's colour (#184): on their name and at the edge of their messages; not in Clear view,
  const coloured = !isClearColors(colors);
  const insets = useSafeAreaInsets();
  // A narrow phone (360 wide): the top bar's picture is smaller, and what it is goes without its
  // shield, so the words fit beside the buttons, as in a contact's chat.
  const narrow = useWindowDimensions().width < 400;
  const [info, setInfo] = useState<GroupInfo | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  // How each member's messages are drawn: in the colour chosen for them here, their bubble and every ink
  // in it, or in their own of the six as above.
  const colours = info?.colours;
  const drawnOf = useMemo(() => {
    const kept = new Map<string, { ink: string; filled: string; b: Bubbles }>();
    return (key: string) => {
      let drawn = kept.get(key);
      if (!drawn) {
        const picked = pickedColour(colours, key);
        const made = personDrawn(colors, look, key, picked);
        drawn = { ink: made.ink, filled: made.filled ? picked : '', b: made.filled ? bubbleStyles(look.bubbles, made.colors, look.textSize, look.chatView) : b };
        kept.set(key, drawn);
      }
      return drawn;
    };
  }, [colors, look, colours, b]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  // Words passed on from another app's Share (app/share.tsx, lib/forward.ts) start in the field.
  const { draft } = useDraft(() => forwardedTo(`group:${id}`)?.text ?? '');
  const [note, setNote] = useState('');
  const [sheet, setSheet] = useState(false);
  // A public group's ⋯: its video call, and its own screen.
  const [publicMenu, setPublicMenu] = useState(false);
  // Whether the group's own notifications show (lock/chat-notify.ts), and its own look (theme/look.ts).
  const [notifying, setNotifying] = useState(false);
  const [styling, setStyling] = useState(false);
  const [answering, setAnswering] = useState(false);
  // The group's photos, files, voice messages and links, apart (components/chat-media.tsx).
  const [mediaOpen, setMediaOpen] = useState(false);
  const [, setCalls] = useState(0);
  // The thread (components/message-list.tsx): only what is near the screen is drawn, from its end up.
  const list = useRef<MessageListHandle>(null);
  // Where the group was left: the first message that was new when it opened, taken before it is read.
  const left = useRef<string | null | undefined>(undefined);
  // A public group (app/public-group.tsx): its members by the names they chose, and its own screen for them.
  const pub = usePublicGroup(id);
  // The names members go by, as their keys last said (lib/groups.ts saidName): shown for those who are no named contact.
  const [said, setSaid] = useState<Readonly<Record<string, string>>>({});
  const name = (identity: string) => (pub.isPublic ? pub.name(identity) : memberName(identity, contacts, (i) => said[i] ?? ''));
  // The name a member's picture takes its letter from: none for one who is not a named contact, as
  // "member 1a2b…" would give each the same letter.
  const faceName = (identity: string) => (pub.isPublic ? pub.name(identity) : (contacts.find((c) => c.identity === identity)?.name ?? ''));
  // A group locked with a PIN of its own (lock/chat-pin.ts) shows only once its PIN is typed, until
  // it closes or Erevos was away more than RELOCK_MS. Meanwhile it is not read, and none of its
  // messages is drawn: nothing of it lies under the gate (ChatPinGate).
  const [unlocked, setUnlocked] = useState(false);
  const gated = !hidden && !!info?.locked && !unlocked;
  const shown = gated ? NONE : messages;
  // Replies, reactions, pins, stickers, places, polls and the rest: the menu, sheets, and bubble parts.
  // The group map (lib/groups.ts canLive): not in public groups, nor in one too large for it.
  const [liveOk, setLiveOk] = useState(false);
  useEffect(() => {
    let active = true;
    void groupsAt
      .groups()
      .then((groups) => groups.canLive(id))
      .then((ok) => {
        if (active) setLiveOk(ok);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [id, groupsAt, info?.status, messages.length]);
  const parts = useGroupMessages({ id, info, messages: shown, name, onNote: setNote, list, at, draft, canLive: liveOk && !pub.isPublic });
  // The @word being typed (lib/mentions.ts), and the members, but this phone, to name with it.
  const [typedName, setTypedName] = useState<string | null>(null);
  const [others, setOthers] = useState<string[]>([]);
  const naming = typedName !== null;
  useEffect(() => {
    if (!naming) return;
    let active = true;
    void groupsAt
      .groups()
      .then((groups) => groups.members(id))
      .then((list) => {
        if (active) setOthers(list.flatMap((m) => (m.about && !m.me ? [m.about.id] : [])));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [naming, id, groupsAt]);
  const nameable = typedName === null ? [] : namesFor(typedName, others.map((identity) => ({ identity, name: name(identity) })));
  // Photos, files and voice messages: the panel under the bar, the microphone, sheets, and their place in the bubbles.
  const media = useGroupMedia(id, shown, setNote, parts.attachMore, parts.thread, info?.name);

  // A photo or file shared from another app goes as the group opens (lib/share-in.ts), and a station
  // or channel picked in the Collection for it.
  useEffect(() => {
    const air = takeAir(`group:${id}`);
    if (air) parts.sendAir(air);
    let sending = Promise.resolve();
    for (let shared = takeShared(`group:${id}`); shared; shared = takeShared(`group:${id}`)) {
      const one = shared;
      sending = sending.then(() => media.sendShared(one));
    }
  }, [id]);

  const opened = useRef(false);
  opened.current = unlocked;
  useEffect(() => {
    let away = 0;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') away = Date.now();
      else if (state === 'active' && away) {
        if (Date.now() - away > RELOCK_MS) setUnlocked(false);
        away = 0;
      }
    });
    return () => subscription.remove();
  }, []);
  const [pinAsk, setPinAsk] = useState<'on' | 'off' | null>(null);
  const lock = useLock();
  // Opened with its PIN, it keeps out of screenshots and the recent apps preview, as hidden chats do.
  const pinOpen = !hidden && !!info?.locked && unlocked;
  useEffect(() => {
    if (!pinOpen) return;
    keepPrivate('chat', true);
    return () => keepPrivate('chat', false);
  }, [pinOpen]);

  // On the screen, what comes in the group only sounds (lib/background.ts); in hidden chats, as they say.
  const focused = useIsFocused();
  useEffect(() => (id && focused && !gated && !hidden ? showOnScreen(screenOfGroup(id)) : undefined), [id, focused, gated, hidden]);
  // What comes while it is not on the screen stays not read, for the number on Erevos's icon (lib/background.ts).
  const focusedNow = useRef(focused);
  focusedNow.current = focused;

  // A call going on in the group shows, until its members' phones go quiet.
  useEffect(() => {
    const stop = onGroupCallChange(() => setCalls((n) => n + 1));
    const timer = setInterval(() => setCalls((n) => n + 1), 30_000);
    return () => {
      stop();
      clearInterval(timer);
    };
  }, []);

  // Who writes in the group now, until when (#123, lib/space-typing.ts): through the server, or
  // straight in SPEED; in hidden places' groups too, never in public ones. A message of theirs ends it.
  const [writers, setWriters] = useState<Record<string, number>>({});
  const typingSaid = useRef(0);
  useEffect(() => {
    return onGroupTyping((group, from) => {
      if (group !== id) return;
      // One that came straight says only who sent it: a member of the group, or nothing shows.
      void groupsAt
        .groups()
        .then((groups) => groups.members(id))
        .then((members) => {
          if (members.some((m) => !m.me && m.about?.id === from)) setWriters((now) => ({ ...now, [from]: Date.now() + TYPING_SHOWS }));
        })
        .catch(() => undefined);
    });
  }, [id, groupsAt]);
  useEffect(() => {
    const until = Math.max(0, ...Object.values(writers));
    if (until <= Date.now()) return;
    const timer = setTimeout(() => setWriters((now) => Object.fromEntries(Object.entries(now).filter(([, at]) => at > Date.now()))), until - Date.now() + 50);
    return () => clearTimeout(timer);
  }, [writers]);
  useEffect(() => {
    setWriters((now) => {
      const left = Object.entries(now).filter(([from, until]) => !messages.some((m) => m.from === from && !m.note && m.at > until - TYPING_SHOWS));
      return left.length === Object.keys(now).length ? now : Object.fromEntries(left);
    });
  }, [messages]);
  // Says that this phone writes here now, every few seconds at most, while Erevos shows (SpaceData.sayTyping).
  function typedHere(text: string) {
    if (pub.isPublic || info?.status !== 'in' || !text.trim() || !showsNow()) return;
    if (Date.now() - typingSaid.current < GROUP_TYPING_EVERY) return;
    typingSaid.current = Date.now();
    void (async () => sayGroupTyping(directOn ? rtc : null, await groupsAt.groups(), id, groupsAt.transport, hidden))().catch(() => undefined);
  }

  // Their chats' contacts, read again whenever the group changes: one added from it gets their name.
  const readContacts = useCallback(() => {
    void groupsAt
      .chats()
      .then(({ e2e }) => setContacts(e2e.contacts().map((c) => ({ identity: c.identity, name: c.name }))))
      .catch(() => undefined);
  }, [groupsAt]);

  // The group's own look, told to the screen that draws it, until the chat closes.
  const ownLook = info?.look ?? null;
  const lookChat = useMemo<ChatLook>(() => ({ look: ownLook, save: async (look) => (await groupsAt.groups()).setLook(id, look) }), [ownLook, groupsAt, id]);
  useEffect(() => onLook(lookChat), [onLook, lookChat]);
  useEffect(() => () => onLook(null), [onLook]);

  const load = useCallback(async () => {
    const groups = await groupsAt.groups();
    const listed = groups.list().find((g) => g.id === id) ?? null;
    const loaded = groups.messages(id);
    if (left.current === undefined && listed) {
      left.current = leftOff(
        loaded,
        listed.unread,
        (m) => m.tag,
        (m) => !m.from || !!m.note,
      );
    }
    setInfo(listed);
    setMessages(loaded);
    if (focusedNow.current && showsNow() && (hidden || !listed?.locked || opened.current)) await groups.markRead(id, groupsAt.transport);
  }, [id, groupsAt, hidden]);

  // On the screen again, what came meanwhile is read then.
  useEffect(() => {
    if (!focused) return;
    void load().catch(() => undefined);
    return (hidden ? onPlaceAppShown : onAppShown)((shown) => void (shown && load().catch(() => undefined)));
  }, [focused, load]);

  // Opens it, locked with its PIN, once that is typed, and reads it then.
  async function openWithPin(pin: string): Promise<boolean> {
    const groups = await groupsAt.groups();
    const kept = groups.pinOf(id);
    if (kept && !(await opensChat(pin, kept))) return false;
    setUnlocked(true);
    opened.current = true;
    await groups.markRead(id, groupsAt.transport).catch(() => undefined);
    return true;
  }

  // Takes its PIN off with the password that opens the space, its PIN forgotten.
  async function forgotPin(password: string): Promise<boolean> {
    if (!(await ownSpaceKey(currentSpace().space, password))) return false;
    const groups = await groupsAt.groups();
    await groups.setPin(id, null);
    setUnlocked(true);
    opened.current = true;
    await groups.markRead(id, groupsAt.transport).catch(() => undefined);
    setNote(t('The PIN of {name} is off.', { name: info?.name ?? '' }));
    return true;
  }

  async function lockWithPin(pin: string) {
    const groups = await groupsAt.groups();
    await groups.setPin(id, await makeChatPin(pin));
    setUnlocked(true);
    opened.current = true;
    setPinAsk(null);
    setNote(t('{name} is locked with a PIN now: it asks for it each time the chat opens.', { name: info?.name ?? '' }));
  }

  async function takePinOff(pin: string): Promise<boolean> {
    const groups = await groupsAt.groups();
    const kept = groups.pinOf(id);
    if (kept && !(await opensChat(pin, kept))) return false;
    await groups.setPin(id, null);
    setPinAsk(null);
    return true;
  }

  useEffect(() => {
    let stop = () => undefined as void;
    let active = true;
    readContacts();
    void groupsAt
      .groups()
      .then((groups) => {
        if (!active) return;
        void load();
        setSaid(groups.saidNames());
        // Reading the members learns the names they go by now.
        void groups.members(id).catch(() => undefined);
        // Marking it read changes it too: only what came reloads it.
        let seen = groups.messages(id).length;
        stop = groups.onChange(() => {
          setSaid(groups.saidNames());
          const now = groups.messages(id).length;
          const listed = groups.list().find((g) => g.id === id) ?? null;
          setInfo(listed);
          readContacts();
          if (now !== seen) {
            seen = now;
            void load();
          }
        });
      })
      .catch((error) => setNote(plainError(error)));
    return () => {
      active = false;
      stop();
    };
  }, [id, groupsAt, load, readContacts]);

  async function send() {
    const text = wordsToSend(draft.text().trim());
    if (!text) return;
    draft.set('');
    setNote('');
    try {
      await parts.send(text);
    } catch (error) {
      draft.set(text);
      // Not sent at the owner's own Cancel (components/ip-warning.tsx): the words stay, and nothing is said.
      if (!(error instanceof IpStop)) setNote(plainError(error));
    }
  }

  // The card's Send or Don't, for the member who asked first.
  async function answer(member: string, send: boolean) {
    setNote('');
    setAnswering(true);
    try {
      const groups = await groupsAt.groups();
      if (send) await groups.answerContact(id, member, groupsAt.transport);
      else await groups.declineContact(id, member);
    } catch (error) {
      setNote(plainError(error));
    } finally {
      setAnswering(false);
    }
  }

  // Starts a call, or joins the one going on, as it is: voice or video.
  async function call(asked: boolean) {
    setNote('');
    // On a linked device the group is the phone's, and so are its calls (lib/devices.ts).
    if (groupsLinked()) {
      setNote(t('Group calls ring on the phone that holds this account, for now. Call from there.'));
      return;
    }
    // INVISIBLE (lib/modes.ts): no calls, and it is said before anything is asked.
    if (callsOffHere(true)) {
      setNote(callsOffNote());
      return;
    }
    if (currentCall() || currentGroupCall()) {
      setNote(t('There is a call already.'));
      return;
    }
    const going = groupCallGoingOn(id);
    const video = going ? going.video : asked;
    if (!(await callPermissions(video))) {
      setNote(video ? t('A video call needs the camera and the microphone.') : t('A call needs the microphone.'));
      return;
    }
    try {
      const relay = await groupsAt.calls.callRelay();
      const direct = t(
        "Your server has no call server beside it, so the call would go straight between the phones. That only works on the same Wi-Fi, and each phone in the call sees the others' addresses on it. With a call server, none does.",
      );
      if (!relay && !(await confirm(t('Call without a call server?'), direct, t('Call')))) return;
      if (going) await joinGroupCall(groupsAt.calls, id, relay, rtc);
      else await startGroupCall(groupsAt.calls, id, video, relay, rtc);
    } catch (error) {
      setNote(t('Could not call. {reason}', { reason: plainError(error) }));
    }
  }

  // The bar at the top, on the bars' glass from the top of the screen, behind the status bar: while
  // messages are chosen, what can be done to them. Back leaves a thread shown alone, then the group.
  const bar = (children: ReactNode) => (
    <View style={[styles.topBar, { marginTop: -insets.top, paddingTop: insets.top + 2 }, barBlur, barGround]}>
      <GlassUnder />
      {parts.selectBar ?? (
        <View style={[styles.header, look.clear && CLEAR_BAR_WRAP]}>
          <IconButton label={t('Back')} onPress={parts.thread ? parts.closeThread : onBack}>
            <BackIcon color={colors.text} size={24} />
          </IconButton>
          {children}
        </View>
      )}
    </View>
  );

  // Before any early return: a hook below «if (!info)» runs only once the group is known, so a
  // group that opens before its record is read (a locked chat after its PIN) crashed (#154).
  // The messages shown: those of the thread shown alone, or all.
  // With ours on their way after them, photos and files (lib/file-goes.ts): in a thread, those that answer it.
  const { goesHere, isGoing } = media;
  const lines = useMemo(() => withGoing(parts.lines, parts.thread ? goesHere.filter((one) => one.message.re === parts.thread) : goesHere, Date.now()), [parts.lines, parts.thread, goesHere]);
  // One on its way is not there yet to choose, or to open its menu.
  const hold = (m: GroupMessage) => !isGoing(m) && parts.hold(m);
  const choose = (m: GroupMessage) => !isGoing(m) && parts.choose(m);
  // As the group or a thread of it opens, what shows rises as a staircase, as in every chat (#222).
  const opening = `${id}|${parts.thread ?? ''}`;
  const rise = useListRise(opening, lines.length > 0);
  // Its rows for the one message list, each with a key that stays its own (lib/group-rows.ts), and
  // how many are members', for «↓ N new» (#145 Ι).
  // Photos sent together are one row, with the words they went with (lib/albums.ts).
  const { rows, home: albumHome } = useMemo(
    () => gatherAlbums(groupRows(lines), ({ message: m }) => (m.note || !m.tag ? null : { message: m, view: { tag: m.tag, writer: m.from, at: m.at, al: m.file?.al, re: m.re, words: !!m.text && !m.file && !m.sticker && !m.place && !m.poll && !m.card && !m.air } })),
    [lines],
  );
  parts.albumHome.current = albumHome;
  const theirs = useMemo(() => lines.reduce((n, m) => (m.from ? n + 1 : n), 0), [lines]);
  // What is written here shows at the thread's end: read higher up, the thread goes back there.
  const newest = lines[lines.length - 1];
  const newestMine = newest && !newest.from && !newest.note && newest.tag ? newest.tag : null;
  const mineWas = useRef<{ newest: string | null; count: number }>({ newest: null, count: 0 });
  useEffect(() => {
    const now = { newest: newestMine, count: lines.length };
    const came = oursCame(mineWas.current, now);
    mineWas.current = now;
    if (came) list.current?.toNewest(true);
  }, [newestMine, lines.length]);

  if (!info) {
    return (
      <View style={styles.screen}>
        {bar(<View style={{ flex: 1 }} />)}
        <View style={[styles.center, { flex: 1 }]}>
          <Text tone="muted">{note || t('This group is not here.')}</Text>
        </View>
      </View>
    );
  }

  const out = info.status !== 'in';
  const going = out ? null : groupCallGoingOn(id);
  // Who asks for this phone's contact link, but a contact here already: the first, the rest wait
  // in the members sheet.
  const asks = info.asks.filter((a) => !contacts.some((c) => c.identity === a.id));
  const asker = out || pub.isPublic || groupsLinked() ? null : (asks[0] ?? null);
  // The panel under "+" closes first: it is not left open under what opens.
  const openMembers = () => {
    media.setAttaching(false);
    if (pub.isPublic) router.push(`/public-group?id=${id}`);
    else setSheet(true);
  };
  const writing = out || pub.isPublic ? [] : Object.keys(writers).filter((from) => (writers[from] ?? 0) > Date.now());
  const caption = out
    ? info.status === 'leaving'
      ? t('Leaving')
      : t('You are not in this group')
    : writing.length === 1
      ? t('{name} is typing…', { name: name(writing[0]) })
      : writing.length === 2
        ? t('{a} and {b} are typing…', { a: name(writing[0]), b: name(writing[1]) })
        : writing.length > 2
          ? t('{n} are typing…', { n: writing.length })
        : (pub.caption ?? (info.pq ? t('Group · encrypted · PQ') : t('Group · encrypted')));
  // A row of the thread (components/message-list.tsx), by its place among the rows, the oldest first.
  const drawRow = (row: GroupRow<GroupMessage> & Gathered<GroupMessage>, i: number) => {
    const m = row.message;
    const { album, said } = row;
    // The time and the ticks under photos sent together are the last one's.
    const last = said ?? album?.at(-1) ?? m;
    const over = rows[i - 1];
    const before = over?.said ?? over?.album?.at(-1) ?? over?.message;
    // The day over the first line of each day, as in every chat.
    const newDay = !!m.at && (!before?.at || !sameDay(before.at, m.at));
    const day = newDay ? <DayMark at={m.at} /> : null;
    if (m.note) {
      return (
        <View>
          {day}
          <Text variant="caption" tone="muted" style={styles.noteLine}>
            {noteText(m.text, name)}
          </Text>
        </View>
      );
    }
    const mine = !m.from;
    const first = newDay || !before || before.note || before.from !== m.from;
    const their = drawnOf(m.from);
    const ink = mine ? b.mineText : their.b.theirsText;
    const caption = [last, ...(album ?? [])].some(isGoing) ? t('sending…') : parts.caption(last);
    // A sticker, built in or made from a photo, shows on its own, with no bubble.
    const stuck = !!m.sticker || !!m.file?.sticker;
    const chosen = parts.chosen(m);
    return (
      <View>
        {day}
        {/* While messages are chosen, a tap adds it or takes it out, and nothing in it acts. */}
        <Pressable
          disabled={!parts.choosing || !!album}
          accessible={parts.choosing && !album}
          focusable={parts.choosing}
          onPress={() => choose(m)}
          onLongPress={() => choose(m)}
          accessibilityRole={parts.choosing ? 'checkbox' : undefined}
          accessibilityState={parts.choosing ? { checked: chosen } : undefined}
          accessibilityLabel={parts.choosing ? `${mine ? t('You') : name(m.from)}: ${m.text}` : undefined}
          style={chosen ? chosenStyle(colors, 3) : undefined}
        >
          {parts.choosing && !album ? <ChosenMark on={chosen} mine={mine} side={chosen ? space.lg : 0} /> : null}
          <InThread
            on={thread}
            at={m.at}
            mine={mine}
            who={mine ? t('You') : name(m.from)}
            whoColor={!mine && coloured ? their.ink : undefined}
            onLongPress={
              parts.choosing
                ? undefined
                : () => {
                    press();
                    hold(m);
                  }
            }
          >
          <View pointerEvents={parts.choosing ? 'none' : 'auto'}>
            <TheirsChosenInks on={!mine && !!colors.bubbleTheirs} colour={mine ? '' : their.filled}>
            <DoubleTapPressable
              react={isGoing(m) ? undefined : parts.quickReact(m)}
              onLongPress={() => {
                press();
                hold(m);
              }}
              accessibilityHint={t('Hold for more')}
              style={[
                styles.bubble,
                mine ? b.mine : their.b.theirs,
                // Filled with the colour chosen for them, it needs no line of it.
                !mine && coloured && !stuck && !thread && !their.filled && { borderLeftWidth: PERSON_EDGE, borderLeftColor: their.ink },
                m.file?.kind === 'photo' && !stuck && (mine || !first) && styles.photoBubble,
                stuck && styles.stickerBubble,
                thread && THREAD_FLAT,
                parts.litStyle(m),
              ]}
            >
              {!mine && first && !thread ? (
                <Text variant="label" color={!coloured ? colors.accentText : stuck && their.filled ? colors.text : their.ink}>
                  {name(m.from)}
                </Text>
              ) : null}
              {parts.quote(m, ink)}
              {(album ? media.album(album, parts.choosing ? parts.chosen : undefined, parts.choosing ? choose : undefined, hold) : null) ??
                media.content(m, ink, () => hold(m)) ??
                parts.body(m, ink) ?? (
                  <FoldText text={m.text} style={ink}>
                    <LinkedText text={shownLine(m.text)} />
                  </FoldText>
                )}
              {said ? (
                // The words photos went with: a message of its own, with its own menu.
                <Pressable
                  disabled={parts.choosing && !album}
                  onPress={parts.choosing ? () => choose(said) : undefined}
                  onLongPress={() => (parts.choosing ? choose(said) : hold(said))}
                  style={[{ maxWidth: PHOTO_WIDE, paddingHorizontal: space.xs, paddingTop: 4 }, parts.choosing && parts.chosen(said) ? { backgroundColor: withAlpha(colors.primary, 0.16), borderRadius: radius.md } : undefined]}
                >
                  <FoldText text={said.text} style={ink}>
                    <LinkedText text={shownLine(said.text)} />
                  </FoldText>
                </Pressable>
              ) : null}
              {parts.preview(m, ink)}
              {thread ? (
                caption ? <Text style={[ink, styles.time, mine ? b.mineTime : their.b.theirsTime]}>{caption}</Text> : null
              ) : (
                <Text style={[ink, styles.time, mine ? b.mineTime : their.b.theirsTime, stuck && { color: colors.textMuted }]}>{caption ? `${clock(last.at)}  ·  ${caption}` : clock(last.at)}</Text>
              )}
            </DoubleTapPressable>
            </TheirsChosenInks>
            {parts.reactions(m)}
            {parts.threadCount(m)}
          </View>
          </InThread>
        </Pressable>
      </View>
    );
  };
  // One of ours just sent: it comes up from the message bar.
  const freshRow = (row: GroupRow<GroupMessage>) => !row.message.from && !row.message.note && Date.now() - row.message.at < 2500;

  return (
    <KeyboardPaddedView bottom={insets.bottom} style={styles.screen}>
      {bar(
        <>
          <Pressable
            onPress={openMembers}
            accessibilityRole="button"
            accessibilityLabel={`${info.name}, ${out || pub.caption || writing.length > 0 ? caption : info.pq ? t('Group · end-to-end encrypted, post-quantum') : t('Group · end-to-end encrypted')}`}
            accessibilityHint={t('Members and settings')}
            style={({ pressed }) => [styles.top, pressed && styles.pressed]}
          >
            <KeyFace identity={id} name={info.name} size={narrow ? 36 : 40} group />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="heading" numberOfLines={look.clear ? 2 : 1} style={styles.name}>
                {parts.thread ? t('Thread · {name}', { name: info.name }) : info.name}
              </Text>
              <View style={styles.subtitle}>
                {/* Who is typing, by their faces as well as their names (#145 Ι). */}
                {writing.length > 0 && !out ? (
                  <FaceStack people={writing.map((identity) => ({ identity, name: name(identity) }))} size={14} />
                ) : out || narrow ? null : (
                  <ShieldIcon color={colors.success} size={11} />
                )}
                <Text variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
                  {caption}
                </Text>
              </View>
            </View>
          </Pressable>
          {/* A video call and a voice call, as in a contact's chat; one going on is joined as it is, by its own tile alone. */}
          {/* Easy-read view (#201): on a row of their own under the name. */}
          <ClearActions>
          {out || going ? null : (
            <ShortcutTile label={t('Video call')} tint="blue" onPress={() => void call(true)}>
              <VideoSign />
            </ShortcutTile>
          )}
          {out ? null : going?.video ? (
            <ShortcutTile label={t('A group video call is going on · Join')} word={t('Join')} tint="blue" onPress={() => void call(true)}>
              <VideoSign />
            </ShortcutTile>
          ) : (
            <ShortcutTile label={going ? t('A group call is going on · Join') : t('Voice call')} word={going ? t('Join') : undefined} tint="green" onPress={() => void call(false)}>
              <PhoneSign />
            </ShortcutTile>
          )}
          {/* Apart from the call, so a slip on it calls no one; upright on Android, as its apps have it. */}
          <View style={look.clear ? null : styles.moreGap}>
            <IconButton label={t('Members and settings')} word={t('Members')} onPress={() => (pub.isPublic && !out ? setPublicMenu(true) : openMembers())}>
              <MoreIcon color={colors.text} size={Platform.OS === 'web' ? 20 : 18} upright={Platform.OS !== 'web'} />
            </IconButton>
          </View>
          </ClearActions>
        </>,
      )}
      {/* In a thread shown alone, back to it in the whole group (#145 Ι). */}
      {parts.thread ? (
        <ThreadTop
          onPress={() => {
            const root = parts.thread!;
            parts.closeThread();
            setTimeout(() => parts.goTo(root), 350);
          }}
        />
      ) : null}
      {going ? (
        <Pressable onPress={() => void call(going.video)} accessibilityRole="button" style={({ pressed }) => [styles.going, pressed && styles.pressed]}>
          <Text variant="bodyStrong" color={colors.accentText}>
            {going.video ? t('A group video call is going on · Join') : t('A group call is going on · Join')}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {going.people.map(name).join(', ')}
          </Text>
        </Pressable>
      ) : null}
      {asker ? (
        <View style={styles.ask}>
          <Row>
            <KeyFace identity={asker.id} name={faceName(asker.id)} size={36} />
            <Text variant="bodyStrong" style={{ flex: 1 }}>
              {askTitle(name(asker.id))}
            </Text>
          </Row>
          <Text variant="caption" tone="muted">
            {askBody()}
          </Text>
          <Row>
            <Button title={t('Send')} compact disabled={answering} onPress={() => void answer(asker.id, true)} />
            <Button title={t('Don’t')} kind="secondary" compact disabled={answering} onPress={() => void answer(asker.id, false)} />
          </Row>
          {asks.length > 1 ? (
            <TextButton
              title={plural(asks.length - 1, '{n} more member asks too, in the members list.', '{n} more members ask too, in the members list.')}
              onPress={openMembers}
            />
          ) : null}
        </View>
      ) : null}
      {pub.isPublic || !info ? null : <GroupLiveCard shares={hidden ? hiddenLive : live} group={id} groupName={info.name} name={name} />}
      <VoiceBar chat={`${hidden ? 'hidden:' : ''}group:${id}`} />
      {parts.pinned}
      {parts.search}
      <View style={{ flex: 1 }}>
        {/* The one message list (components/message-list.tsx), as in a contact's chat: only what is
            near the screen drawn, from the newest up; the staircase, the arrows and the jumps to a
            message are its own. */}
        <AppointmentsHere.Provider value={parts.appointments}>
        <MessageList
          // Each opening, of the group or of a thread of it, is a list of its own: at its end, nothing kept.
          key={opening}
          ref={list}
          rows={rows}
          keyOf={keyOfRow}
          renderRow={drawRow}
          rise={rise}
          freshOf={freshRow}
          leftKey={left.current ? (albumHome.get(left.current) ?? groupKey(left.current)) : null}
          onLeft={() => left.current && parts.goTo(left.current)}
          theirs={theirs}
          chat={opening}
          style={{ flex: 1 }}
          // Few messages stay at the top, as they were (the list is drawn from its end up).
          contentStyle={[styles.list, FROM_TOP]}
        />
        </AppointmentsHere.Provider>
      </View>
      {note ? (
        <Text variant="caption" color={colors.danger} style={styles.noteText}>
          {note}
        </Text>
      ) : media.said ? (
        <Text variant="caption" tone="muted" style={styles.noteText}>
          {media.said}
        </Text>
      ) : null}
      <AddVoice note={note} onNote={setNote} inset={space.lg} />
      {out || nameable.length === 0 ? null : (
        <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.names}>
          {nameable.map((member) => (
            <Chip
              key={member.identity}
              label={`@${member.name}`}
              onPress={() => {
                draft.set((typed) => withMention(typed, member.name));
                setTypedName(null);
              }}
            />
          ))}
        </ScrollView>
      )}
      {out || throughTor() || (directOn && !quietLineShows(hidden)) ? null : <IpQuiet />}
      {out ? null : (
        <DraftComposer
          draft={draft}
          onChangeText={(text) => {
            setTypedName(typingMention(text));
            typedHere(text);
          }}
          placeholder={parts.thread ? t('Answer in the thread…') : t('Message {name}', { name: info.name })}
          maxLength={MAX_GROUP_TEXT}
          onSend={() => void send()}
          voice={media.voice}
          onEditLast={parts.editLast}
          answering={parts.answering}
          editing={parts.editing}
          onSticker={parts.openStickers}
          panel={media.panel}
          panelOpen={media.attaching}
          onPanel={media.setAttaching}
        />
      )}
      {media.sheets}
      {parts.sheets}
      <ChatMedia
        visible={mediaOpen && !gated}
        items={mediaOpen ? groupMedia(shown, name) : []}
        name={info.name}
        onClose={() => setMediaOpen(false)}
        onShow={(item) => parts.goTo(item.tag)}
      />
      <MembersSheet
        visible={sheet}
        onClose={() => setSheet(false)}
        onOpen={() => setSheet(true)}
        info={info}
        name={name}
        faceName={faceName}
        contacts={contacts}
        onContacts={readContacts}
        onNote={setNote}
        onSearch={parts.startSearch}
        onMedia={() => {
          setSheet(false);
          setTimeout(() => setMediaOpen(true), Platform.OS === 'web' ? 0 : 300);
        }}
        onExport={parts.exportGroup}
        onVideo={() => void call(true)}
        onLevel={canNotifyChats ? (level) => void groupsAt.groups().then((groups) => groups.setNotify(id, withNotifyLevel(info.notify, level))).catch((error) => setNote(plainError(error))) : undefined}
        onNotify={
          canNotifyChats
            ? () => {
                setSheet(false);
                setTimeout(() => setNotifying(true), Platform.OS === 'web' ? 0 : 300);
              }
            : undefined
        }
        onColour={(member) => {
          setSheet(false);
          setTimeout(() => parts.pickColour(member), Platform.OS === 'web' ? 0 : 300);
        }}
        onStyle={() => {
          setSheet(false);
          setTimeout(() => setStyling(true), Platform.OS === 'web' ? 0 : 300);
        }}
        onPin={
          hidden
            ? undefined
            : () => {
                setSheet(false);
                setTimeout(() => setPinAsk(info.locked ? 'off' : 'on'), Platform.OS === 'web' ? 0 : 300);
              }
        }
        onGone={onBack}
      />
      <PasswordSheet
        visible={pinAsk === 'on'}
        title={t('Lock this chat with a PIN')}
        repeat
        hint={t('Asked each time the chat opens. Only this phone knows it.')}
        submitLabel={t('Lock')}
        onClose={() => setPinAsk(null)}
        onSubmit={lockWithPin}
      />
      <PasswordSheet visible={pinAsk === 'off'} title={t('Type its PIN to take it off')} repeat={false} submitLabel={t('Take it off')} onClose={() => setPinAsk(null)} onSubmit={takePinOff} />
      <ChatNotifySheet
        visible={notifying}
        onClose={() => setNotifying(false)}
        title={t('Notifications for {name}', { name: info.name || t('Group') })}
        notify={info.notify ?? null}
        hidden={hidden}
        answers={!info.locked}
        onChange={async (next) => (await groupsAt.groups()).setNotify(id, next)}
      />
      <ChatLookSheet visible={styling} onClose={() => setStyling(false)} name={info.name || t('Group')} chat={lookChat} />
      <Sheet visible={publicMenu} onClose={() => setPublicMenu(false)} title={info.name}>
        <Row wrap>
          <Button
            title={going ? t('A group video call is going on · Join') : t('Video call')}
            kind="secondary"
            compact
            onPress={() => {
              setPublicMenu(false);
              void call(true);
            }}
          />
          <Button
            title={t('Members and settings')}
            kind="secondary"
            compact
            onPress={() => {
              setPublicMenu(false);
              openMembers();
            }}
          />
          {canNotifyChats ? (
            <Button
              title={t('Notifications')}
              kind="secondary"
              compact
              onPress={() => {
                setPublicMenu(false);
                setTimeout(() => setNotifying(true), Platform.OS === 'web' ? 0 : 300);
              }}
            />
          ) : null}
          <Button
            title={t('Chat look')}
            kind="secondary"
            compact
            onPress={() => {
              setPublicMenu(false);
              setTimeout(() => setStyling(true), Platform.OS === 'web' ? 0 : 300);
            }}
          />
        </Row>
      </Sheet>
      {gated ? <ChatPinGate name={info.name} active={focused} open={openWithPin} forgot={lock.passwordLock ? forgotPin : undefined} onBack={onBack} /> : null}
    </KeyboardPaddedView>
  );
}

function MembersSheet({ visible, onClose, onOpen, info, name, faceName, contacts, onContacts, onNote, onSearch, onMedia, onExport, onVideo, onLevel, onNotify, onColour, onStyle, onPin, onGone }: {
  visible: boolean;
  onClose: () => void;
  onOpen: () => void;
  info: GroupInfo;
  name: (identity: string) => string;
  /** The name a member's picture takes its letter from (GroupScreen `faceName`). */
  faceName: (identity: string) => string;
  /** Their chats' contacts, and how to read them again once one is named here. */
  contacts: Contact[];
  onContacts: () => void;
  onNote: (text: string) => void;
  /** Opens the search through the group's messages, and writes the group out as text. */
  onSearch: () => void;
  /** Opens the group's media, links and files. */
  onMedia: () => void;
  onExport: () => void;
  /** Starts a video call in the group, or joins the call going on. */
  onVideo: () => void;
  /** Everything, only names with @, or nothing (#145 Λ): where chats can have notifications of their own. */
  onLevel?: (level: NotifyLevel) => void;
  /** The group's own notifications (lock/chat-notify.ts): where chats can have them. */
  onNotify?: () => void;
  /** Opens the colour of a member's bubbles (components/person-colour-sheet.tsx). */
  onColour: (member: string) => void;
  /** The group's own look (components/chat-look.tsx). */
  onStyle: () => void;
  /** Locks the group with a PIN of its own, or takes it off (lock/chat-pin.ts): none in hidden chats. */
  onPin?: () => void;
  /** Leaves its chat, once it is deleted here. */
  onGone: () => void;
}) {
  const { colors, look } = useTheme();
  const { at: groupsAt, linked: groupsLinked } = useGroupsWhere();
  const [members, setMembers] = useState<GroupMember[]>([]);
  // Members who are contacts and share when they were last open (lib/last-seen.ts): online, or when
  // last, by identity. None in hidden chats, as a contact's chat there shows none either.
  const [presence, setPresence] = useState<ReadonlyMap<string, { online: boolean; seen: number }>>(new Map());
  const [adding, setAdding] = useState<Contact[] | null>(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [rename, setRename] = useState('');
  // What the group is about, as the admin types it.
  const [about, setAbout] = useState('');
  const [busy, setBusy] = useState(false);
  // The contact being named, and the name typed for it.
  const [naming, setNaming] = useState('');
  const [contactName, setContactName] = useState('');

  useEffect(() => {
    if (!visible) return;
    setAdding(null);
    setChosen(new Set());
    setRename(info.name);
    setAbout(info.desc);
    setNaming('');
    void groupsAt
      .groups()
      .then((groups) => groups.members(info.id))
      .then(async (list) => {
        setMembers(list);
        if (groupsAt.hidden) return setPresence(new Map());
        const { e2e } = await groupsAt.chats();
        const now = Date.now();
        const seen = new Map<string, { online: boolean; seen: number }>();
        for (const m of list) {
          const identity = m.about?.id;
          if (!identity || m.me) continue;
          const online = e2e.onlineUntil(identity, now) > 0;
          const last = online ? 0 : e2e.lastSeen(identity);
          if (online || last) seen.set(identity, { online, seen: last });
        }
        setPresence(seen);
      })
      .catch(() => setMembers([]));
  }, [visible, info.id, info.name, info.desc, groupsAt]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      onNote(plainError(error));
    } finally {
      setBusy(false);
    }
  };

  async function startAdding() {
    const ids = new Set(members.map((m) => m.about?.id));
    const all = await groupableContacts(groupsAt.chats);
    setAdding(all.filter((c) => !ids.has(c.identity) && !info.asked.includes(c.identity)));
  }

  // The question shows once the sheet is gone: on the web, over it, it would not show.
  const closeThenConfirm = (title: string, message: string, action?: string) => {
    onClose();
    return confirm(title, message, action);
  };
  // As closeThenConfirm, for what destroys nothing (asking for a contact link, sending one): over the
  // sheet on a phone, so the member's row shows what came of it, and on the web the sheet opens again.
  const thenChoose = async (title: string, message: string, action: string) => {
    if (Platform.OS !== 'web') return choose(title, message, t('Cancel'), action);
    onClose();
    const ok = await choose(title, message, t('Cancel'), action);
    onOpen();
    return ok;
  };

  const out = info.status !== 'in';
  const linked = groupsLinked();

  // Asks a member for their contact link, once they said what it does.
  const askFor = (identity: string) =>
    void thenChoose(
      t('Add as contact'),
      t('Erevos asks {name} for their contact link, in a message only they get, and gives them yours. If they send theirs, you are each other’s contacts. If they don’t, you are not told.', {
        name: name(identity),
      }),
      t('Ask'),
    ).then((ok) => {
      if (ok) void run(async () => (await groupsAt.groups()).askContact(info.id, identity, groupsAt.transport));
    });

  // Under a member's name: asking them for their contact link, what came of it, or naming them.
  // On a linked device only naming: asking is the phone's.
  const contactControl = (identity: string) => {
    const contact = contacts.find((c) => c.identity === identity);
    if (contact) {
      return contact.name ? null : (
        <TextButton
          title={t('Name')}
          hitSlop={TALL}
          onPress={() => {
            setNaming(identity);
            setContactName('');
          }}
        />
      );
    }
    if (linked) return null;
    if (info.asks.some((a) => a.id === identity)) {
      return (
        <Row>
          <Text variant="caption" tone="muted" style={{ flexShrink: 1 }}>
            {t('Asks for your contact link')}
          </Text>
          <TextButton
            title={t('Send')}
            hitSlop={TALL}
            onPress={() =>
              void thenChoose(askTitle(name(identity)), askBody(), t('Send')).then((ok) => {
                if (ok) void run(async () => (await groupsAt.groups()).answerContact(info.id, identity, groupsAt.transport));
              })
            }
          />
        </Row>
      );
    }
    // Not suggested here (Not needed, or their chat left this space's chats): only the way back.
    if (info.quiet.includes(identity)) {
      return <TextButton title={t('Suggest again')} hitSlop={TALL} onPress={() => void run(async () => (await groupsAt.groups()).quietMember(info.id, identity, false))} />;
    }
    const asked = info.wants.find((w) => w.id === identity);
    if (asked && Date.now() - asked.at < ASK_AGAIN) {
      return (
        <Text variant="caption" tone="muted">
          {t('Asked')}
        </Text>
      );
    }
    return (
      <Row>
        <TextButton title={asked ? t('Ask again') : t('Add as contact')} hitSlop={TALL} onPress={() => askFor(identity)} />
        <TextButton title={t('Not needed')} hitSlop={TALL} onPress={() => void run(async () => (await groupsAt.groups()).quietMember(info.id, identity))} />
      </Row>
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={info.name}>
      <ScrollView nestedScrollEnabled style={{ maxHeight: 520 }} contentContainerStyle={{ gap: space.sm }}>
        {adding ? (
          <>
            <Text variant="bodyStrong">{t('Add to the group')}</Text>
            {adding.length === 0 ? (
              <Text tone="muted">{t('Every contact is in the group or asked already.')}</Text>
            ) : (
              <ContactPicker
                contacts={adding}
                chosen={chosen}
                onToggle={(identity) =>
                  setChosen((before) => {
                    const next = new Set(before);
                    if (next.has(identity)) next.delete(identity);
                    else next.add(identity);
                    return next;
                  })
                }
              />
            )}
            <Row>
              <Button
                title={t('Ask them')}
                compact
                disabled={busy || chosen.size === 0}
                onPress={() => {
                  const ask = [...chosen];
                  // Past what a post-quantum group holds, its admin says whether it grows.
                  const grows = info.pq && !info.growing && !linked && canGrowGroups() && members.length + info.asked.length + ask.length > MOST_PQ_MEMBERS;
                  if (!grows) {
                    void run(async () => {
                      await (await groupsAt.groups()).add(info.id, ask, groupsAt.transport);
                      onClose();
                    });
                    return;
                  }
                  void closeThenConfirm(t('More than {count} members', { count: MOST_PQ_MEMBERS }), GROW_ASK(), t('Let it grow')).then((ok) => {
                    if (ok) void run(async () => (await groupsAt.groups()).grow(info.id, true, groupsAt.transport, ask));
                  });
                }}
              />
              <TextButton title={t('Back')} onPress={() => setAdding(null)} />
            </Row>
          </>
        ) : (
          <>
            {info.desc && !(info.admin && !out && !linked) ? (
              <Text>
                <LinkedText text={info.desc} />
              </Text>
            ) : null}
            <Text variant="caption" tone="muted">
              {out
                ? t('You are no longer in this group. Its messages stay here until you delete it.')
                : t("{n} in the group. Each has their own keys: the group's messages are end-to-end encrypted for those in it now.", {
                    n: members.length,
                  })}
            </Text>
            {/* Post-quantum or not, and why (#228). */}
            {out || members.length === 0 || (!info.pq && !canPqGroups()) ? null : (
              <Text variant="caption" tone="muted">
                {info.pq
                  ? t('The group is post-quantum: not even a quantum computer will open its messages later.')
                  : info.grown
                    ? t(GREW)
                  : members.length + info.asked.length > MOST_PQ_MEMBERS
                    ? t('The group is not post-quantum: with those asked to join, it has more than 30 members. A quantum computer built later could open its messages.')
                    : t('The group is not post-quantum yet: it becomes so once every member has an app new enough.')}
              </Text>
            )}
            {out || !info.growing ? null : (
              <GrowingCard
                answered={members.filter((m) => !m.me && m.about && info.growing!.includes(m.about.id)).length}
                waits={members.filter((m) => !m.me && !(m.about && info.growing!.includes(m.about.id))).map((m) => name(m.about?.id ?? ''))}
                busy={busy}
                onStay={() => void run(async () => (await groupsAt.groups()).grow(info.id, false, groupsAt.transport))}
              />
            )}
            {out ? null : (
              <Button
                title={t('Video call')}
                kind="secondary"
                compact
                onPress={() => {
                  onClose();
                  onVideo();
                }}
              />
            )}
            {members.map((m) => (
              <View key={m.leaf} style={{ gap: space.sm }}>
                <Row>
                  {/* Round their face, their colour, as on their name in the chat (#184). */}
                  <View style={{ padding: 2, borderWidth: 2, borderColor: m.me || !m.about || isClearColors(colors) ? 'transparent' : personHue(m.about.id, colors, pickedColour(info.colours, m.about.id)), ...faceCorners(44, look.personShape) }}>
                    <KeyFace identity={m.about?.id ?? ''} name={m.me ? t('You') : faceName(m.about?.id ?? '')} size={36} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 2 }}>
                    <Text numberOfLines={1} style={{ alignSelf: 'stretch' }}>
                      {m.me ? t('You') : name(m.about?.id ?? '')}
                      {m.leaf === 0 ? t('  · admin') : ''}
                    </Text>
                    {m.about && presence.get(m.about.id) ? <Presence {...presence.get(m.about.id)!} /> : null}
                    {m.me || !m.about || out ? null : contactControl(m.about.id)}
                  </View>
                  {/* The colour of their bubbles, to change: Easy-read view draws every message alike. */}
                  {m.me || !m.about || isClearColors(colors) ? null : (
                    <Pressable
                      onPress={() => onColour(m.about!.id)}
                      accessibilityRole="button"
                      accessibilityLabel={t('Colour for {name}', { name: name(m.about.id) })}
                      style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
                    >
                      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border, backgroundColor: personHue(m.about.id, colors, pickedColour(info.colours, m.about.id)) }} />
                    </Pressable>
                  )}
                  {info.admin && !m.me && !out ? (
                    <TextButton
                      title={t('Take out')}
                      onPress={() =>
                        void closeThenConfirm(t('Take out'), t('{name} will read nothing the group says from now on.', { name: name(m.about?.id ?? '') })).then(
                          (ok) => {
                            if (ok) void run(async () => (await groupsAt.groups()).remove(info.id, m.leaf, groupsAt.transport));
                          },
                        )
                      }
                    />
                  ) : null}
                </Row>
                {naming && naming === m.about?.id ? (
                  <Card>
                    <Field label={t('Name')}>
                      <Input value={contactName} onChangeText={setContactName} maxLength={MAX_NAME} autoFocus />
                    </Field>
                    <Row>
                      <Button
                        title={t('Save')}
                        compact
                        disabled={busy || !contactName.trim()}
                        onPress={() =>
                          void run(async () => {
                            await (await groupsAt.chats()).e2e.rename(naming, contactName);
                            setNaming('');
                            onContacts();
                          })
                        }
                      />
                      <TextButton title={t('Cancel')} onPress={() => setNaming('')} />
                    </Row>
                  </Card>
                ) : null}
              </View>
            ))}
            {out ? null : (
              <Text variant="caption" color={colors.textFaint}>
                {linked
                  ? t('Members who are not your contacts show by the start of their key. Ask them for their contact links on the phone that holds this account.')
                  : t('Members who are not your contacts show by the start of their key. Tap Add as contact under a member’s name to ask them, in a message only they get, for their contact link. Once they send it, you are each other’s contacts, and Name gives them a name. Not needed stops suggesting them here, and Suggest again undoes it.')}
              </Text>
            )}
            {info.asked.length > 0 ? (
              <Text variant="caption" tone="muted">
                {t('Asked, joining once Erevos is open on their phone: {names}', { names: info.asked.map(name).join(', ') })}
              </Text>
            ) : null}
            {info.admin && !out ? (
              <Card>
                <Field label={t('Group name')}>
                  <Input value={rename} onChangeText={setRename} maxLength={MAX_GROUP_NAME} />
                </Field>
                <Row wrap>
                  <Button
                    title={t('Rename')}
                    kind="secondary"
                    compact
                    disabled={busy || !rename.trim() || rename.trim() === info.name}
                    onPress={() => void run(async () => (await groupsAt.groups()).rename(info.id, rename, groupsAt.transport))}
                  />
                  <Button title={t('Add members')} kind="secondary" compact disabled={busy} onPress={() => void startAdding()} />
                </Row>
              </Card>
            ) : null}
            {out ? null : (
              <Card>
                <Text variant="overline" tone="muted">
                  {t('Who sends photos and videos')}
                </Text>
                {info.admin && !linked ? (
                  <Row wrap>
                    <Chip label={t('All members')} selected={info.photos !== 'admin'} onPress={() => void run(async () => (await groupsAt.groups()).allowPhotos(info.id, 'all', groupsAt.transport))} />
                    <Chip label={t('Only the admin')} selected={info.photos === 'admin'} onPress={() => void run(async () => (await groupsAt.groups()).allowPhotos(info.id, 'admin', groupsAt.transport))} />
                  </Row>
                ) : (
                  <Text>{info.photos === 'admin' ? t('Only the admin') : t('All members')}</Text>
                )}
                <Text variant="caption" tone="muted">
                  {t('Phones with an Erevos from before this rule do not follow it: photos and videos they send anyway are not shown on the others.')}
                </Text>
                <Text variant="overline" tone="muted">
                  {t('Who adds members')}
                </Text>
                <Text variant="caption" tone="muted">
                  {t('Only the admin: the group takes changes from its admin alone, so no server has to put them in order.')}
                </Text>
              </Card>
            )}
            {onLevel ? (
              <Card>
                <Text variant="overline" tone="muted">
                  {t('Notifications')}
                </Text>
                <Row wrap>
                  <Chip label={t('Everything')} selected={notifyLevel(info.notify) === 'all'} onPress={() => onLevel('all')} />
                  <Chip label={t('Only when named')} selected={notifyLevel(info.notify) === 'named'} onPress={() => onLevel('named')} />
                  <Chip label={t('Mute chat')} selected={notifyLevel(info.notify) === 'none'} onPress={() => onLevel('none')} />
                </Row>
                <Text variant="caption" tone="muted">
                  {notifyLevel(info.notify) === 'named'
                    ? t('Only a message that names you with @ tells you. Calls still ring.')
                    : notifyLevel(info.notify) === 'none'
                      ? t('Nothing tells you, not even a message that names you. Calls still ring.')
                      : t('Every message tells you, as the app’s settings say.')}
                </Text>
              </Card>
            ) : null}
            {info.admin && !out && !linked ? (
              <Card>
                <Field label={t('Description')}>
                  <Input value={about} onChangeText={setAbout} maxLength={MAX_GROUP_DESC} multiline />
                </Field>
                <Button
                  title={t('Save')}
                  kind="secondary"
                  compact
                  disabled={busy || about.trim() === info.desc}
                  onPress={() => void run(async () => (await groupsAt.groups()).describe(info.id, about, groupsAt.transport))}
                />
              </Card>
            ) : null}
            <Row wrap>
              <Button
                title={t('Search in this chat')}
                kind="secondary"
                compact
                onPress={() => {
                  onClose();
                  onSearch();
                }}
              />
              <Button title={t('Media, links and files')} kind="secondary" compact onPress={onMedia} />
              <Button
                title={t('Export chat')}
                kind="secondary"
                compact
                onPress={() => {
                  onClose();
                  setTimeout(onExport, Platform.OS === 'web' ? 0 : 300);
                }}
              />
              {onNotify ? <Button title={t('Notifications')} kind="secondary" compact onPress={onNotify} /> : null}
              <Button title={t('Chat look')} kind="secondary" compact onPress={onStyle} />
              {onPin ? <Button title={info.locked ? t('Take the PIN off') : t('Lock with a PIN')} kind="secondary" compact onPress={onPin} /> : null}
            </Row>
            {/* The messages go, the group stays (#100): as a contact's Delete messages, on this phone only. */}
            <Button
              title={t('Delete messages')}
              kind="secondary"
              disabled={busy}
              onPress={() =>
                void closeThenConfirm(
                  t('Delete messages'),
                  t('Delete the messages of {name} on this phone? They cannot be brought back. The members keep theirs, and the group stays.', { name: info.name }),
                  t('Delete'),
                ).then((ok) => {
                  if (ok) void run(async () => (await groupsAt.groups()).clearHere(info.id));
                })
              }
            />
            {out ? (
              <Button
                title={t('Delete the group here')}
                kind="secondary"
                onPress={() =>
                  void closeThenConfirm(t('Delete the group'), t('Its messages are deleted from this phone.'), t('Delete')).then(
                    (ok) => {
                      if (!ok) return;
                      void run(async () => {
                        await (await groupsAt.groups()).forget(info.id);
                        onGone();
                      });
                    },
                  )
                }
              />
            ) : (
              <Button
                title={info.admin ? t('Close the group') : t('Leave the group')}
                kind="secondary"
                disabled={busy}
                onPress={() =>
                  void closeThenConfirm(
                    info.admin ? t('Close the group') : t('Leave the group'),
                    info.admin
                      ? t('You are its admin: closing it takes every member out, and no one can write in it again.')
                      : t('The admin takes you out the next time Erevos is open on their phone. You read nothing the group says after.'),
                    info.admin ? t('Close') : t('Leave'),
                  ).then((ok) => {
                    if (ok) void run(async () => (await groupsAt.groups()).leave(info.id, groupsAt.transport));
                  })
                }
              />
            )}
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}

/** A member's presence, as their contact chat would show it: a full dot online, an empty one with when they were last. Not by colour alone. */
function Presence({ online, seen }: { online: boolean; seen: number }) {
  const { colors } = useTheme();
  return (
    <Row style={{ gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: online ? colors.success : colors.textMuted, backgroundColor: online ? colors.success : 'transparent' }} />
      <Text variant="caption" tone="muted" numberOfLines={1}>
        {online ? t('Online') : lastSeenText(seen)}
      </Text>
    </Row>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      width: '100%',
      maxWidth: 760,
      alignSelf: 'center',
    },
    center: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: space.xl,
    },
    // The group's bar at the top, across the screen and behind the status bar, on the bars' glass.
    topBar: {
      backgroundColor: colors.sheet,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    // The buttons' own room (44 across, the icon in the middle) spaces them, so the name has the rest.
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 60,
    },
    name: {
      fontSize: 17,
      lineHeight: 22,
    },
    subtitle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    // ⋯ keeps apart from the call beside it, so a slip on it calls no one.
    moreGap: {
      marginLeft: space.sm,
    },
    // A member's ask for this phone's contact link, over the messages.
    ask: {
      marginHorizontal: space.lg,
      marginTop: space.sm,
      padding: space.md,
      borderRadius: radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      gap: space.sm,
    },
    going: {
      marginHorizontal: space.lg,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.md,
      backgroundColor: withAlpha(colors.primary, 0.16),
      gap: 2,
    },
    // The group's picture and name: tapped, its members.
    top: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 6,
      paddingLeft: 2,
      paddingRight: 2,
      borderRadius: radius.lg,
    },
    pressed: {
      backgroundColor: colors.surfacePressed,
    },
    list: {
      gap: 3,
      paddingHorizontal: space.lg,
      paddingVertical: space.sm,
    },
    bubble: {
      maxWidth: '82%',
      paddingTop: space.sm,
      paddingBottom: 6,
      paddingHorizontal: space.md,
      gap: 2,
      marginBottom: 3,
    },
    // A photo fills its bubble, with a thin edge.
    photoBubble: {
      paddingTop: 4,
      paddingHorizontal: 4,
    },
    // A sticker stands on its own, with no bubble behind it.
    stickerBubble: {
      ...NO_GLOSS,
      backgroundColor: 'transparent',
      borderWidth: 0,
      paddingHorizontal: 0,
      shadowOpacity: 0,
      elevation: 0,
    },
    time: {
      fontSize: 11,
      alignSelf: 'flex-end',
    },
    noteLine: {
      alignSelf: 'center',
      textAlign: 'center',
      paddingVertical: space.xs,
    },
    noteText: {
      paddingHorizontal: space.lg,
    },
    names: {
      gap: space.xs,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
    },
  });
