// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useDrawCounted } from '../lib/busy-draw';
import { cardNumbers, cardSmsLinks, type CardNumbers } from '../lib/card-sms';
import { router, useFocusEffect, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, BackHandler, FlatList, Image, Keyboard, PermissionsAndroid, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClearOffer } from '../components/clear-offer';
import { PeopleMap, PickedCard, useScreenReader } from '../components/people-map';
import { slowStep } from '../lib/debug-log';
import { TOP_HIDES_AFTER, topHidesRoom } from '../lib/home-top-hides';
import { Segments } from '../components/segments';
import { useWallFresh, Wall } from '../components/wall';
import { canWall } from '../lib/space-channels';
import { archiveSwiped, ChatActions, muteRow, useArrangedChats, useChatList } from '../components/chat-actions';
import { FolderChips, FolderEdit } from '../components/chat-folders';
import { canNotifyChats } from '../components/chat-notify-sheet';
import { Rise } from '../components/rise';
import { sameRow } from '../lib/same-row';
import { shutSwipedRow, SwipeRow } from '../components/swipe-row';
import { ChatRow, MyselfRow, rowHref } from '../components/chat-row';
import { OutingRows, useOutingsShown } from '../components/outing-row';
import { NewSmsSheet } from '../components/new-sms-sheet';
import { FirstHome, NoPlaceCard } from '../components/first-home';
import { firstServer, onFirstServer } from '../lib/open-place';
import { FoundRow } from '../components/found-row';
import { BackIcon, BellIcon, ChatsIcon, ChevronIcon, CloseIcon, GearIcon, MoreIcon, PencilIcon, PinIcon, PlusIcon, SearchIcon } from '../components/icons';
import { LaterPicker } from '../components/later-picker';
import { KeyboardPaddedView, KeyboardStickyView } from '../components/keyboard';
import { usePhoneFlag } from '../lib/phone-flag';
import { searchByThumb } from '../lib/search-place';
import { usePanelBack } from '../components/panel-close';
import { ReceiveReadyLine, useReceiveReady } from '../components/receive-ready';
import { usePublicFeed } from '../components/public-feed';
import { useBackdropSpec } from '../components/backdrop';
import { BottomBar, useBarRoom, SideRail } from '../components/bottom-bar';
import { ChatView } from './chat';
import GroupScreen from './group';
import MatrixChatScreen from './matrix-chat';
import NostrChatScreen from './nostr-chat';
import SmsScreen from './sms';
import XmppChatScreen from './xmpp-chat';
import { paneChatOf, paneRouteOf, PaneRouteProvider, type PaneRoute } from '../lib/pane-route';
import { ClearHomeTop, ClearProblemCard, ClearRowButton } from '../components/clear-home';
import { clearProblem, inTimeBands, type TimeBand } from '../lib/clear-home';
import { HomeStack } from '../components/home-stack';
import { GradientWords, LiveIsland, PinnedFaces, SummaryCards, type FacesEnd } from '../components/home-top';
import { LockSign, ShortcutTile } from '../components/shortcut-tile';
import { FABS_NAMED_WIDTH, PANEL_WIDTH, SIDE_FAB_ICON, SPLIT_WIDTH, listWidth } from '../lib/bottom-bar';
import { detailsRoomOf, paneWidth, RAIL_WIDTHS, setPaneWidth, useDetailsHidden, usePaneWidth, useRailShape } from '../lib/pane-widths';
import { onSpaceGatedChange, spaceGated } from '../lib/space-running';
import { PaneEdge } from '../components/pane-edge';
import { greeting, splitPinned } from '../lib/home-summary';
import { ListSection, Services, type Service } from '../components/services';
import { SmsActions, type SmsTarget } from '../components/sms-actions';
import { SmsHome } from '../components/sms-home';
import { SwipeTabs } from '../components/swipe-tabs';
import { Halo } from '../components/halo';
import { Button, Chip, font, fontStyle, Input, Row, Sheet, Text } from '../components/ui';
import { AtLock } from '../components/behind-lock';
import { DeskKeys } from '../components/desk-keys';
import { stepIn } from '../lib/desk-keys';
import { samePane } from '../lib/pane-paths';
import { offerUndo, UndoBar, UNDO_SHOWS } from '../components/undo-bar';
import { ask } from '../lib/alert';
import { canGroup, canNostrChat, canPublicGroup, hasCore } from '../lib/core';
import { againNote, copyNote, linkedRole } from '../lib/devices';
import { memberName, noteText } from '../lib/groups';
import { handOverHidden } from '../lib/hidden-handoff';
import { press } from '../lib/haptics';
import { homeCardsOf, inFolder, markUnread, type ChatListPlace } from '../lib/chat-list';
import { unreadApart } from '../lib/home-cards';
import { setHomeNow, type HomeNow } from '../lib/home-rows';
import { lang, locale, mark, plural, t, tFor } from '../lib/i18n';
import { accentTint } from '../lib/tile-tint';
import { greetedName } from '../lib/greet-name';
import { myNameAt } from '../lib/my-name';
import { spaceGroupsAt } from '../lib/space-groups';
import { followNow } from '../lib/calendar-now';
import { armReminders, myNotes, onNotesChanged, writeNote, type Note } from '../lib/myself';
import { CURRENT_BUILD } from '../lib/release-look';
import { loadNotice, onNotice, shownRelease, type Told } from '../lib/release-notice';
import Constants from 'expo-constants';
import { whatsNewFor } from '../lib/whats-new';
import { toldNow, toldSeen } from '../lib/whats-new-told';
import { setNoticeRows } from '../lib/in-app-notice';
import { buildInbox, filterInbox, groupRows, inboxParts, matrixInboxRows, mergeRows, nostrInboxRows, rowOn, showsIn, shownName, tabUnread, xmppInboxRows, type InboxGroup, type InboxRow, type InboxShow, type InboxSms } from '../lib/inbox';
import { askReadAll, readAll as readRows, toRead, toReadIn } from '../lib/read-all';
import { moduleOn, onModulesChange, useModules } from '../lib/modules';
import { arrangeServices, hideService, moveService, servicePart, startOn, startPart, useServiceOrder } from '../lib/service-order';
import { matrixLearnJoins, matrixNow, onMatrixChange } from '../lib/matrix-store';
import { directOther, matrixPresence } from '../lib/matrix';
import { nearbyOn } from '../lib/nearby-links';
import { isOn } from '../lib/net-presence';
import { xmppOnline } from '../lib/xmpp';
import { onXmppChange, xmppNow } from '../lib/xmpp-store';
import { nostrDmNow, onNostrDmChange } from '../lib/nostr-dm-store';
import { isPublicItem, isPublicRoom, type PublicItem } from '../lib/public-feed';
import { findBy, findMessages, foundAt, foundName, groupFindables, type Findable, type FindFilter, type Found } from '../lib/message-search';
import { filtered, FoundPhotos, SearchFilters } from '../components/search-filters';
import { checksOffered, offerChecks } from '../lib/permissions';
import { loadSetupAfter } from '../lib/setup-after';
import { HAS_LINKS, HAS_RADIO } from '../lib/radio';
import { MAX_NOTE_TEXT } from '../lock/myself-data';
import { findNotes } from '../lib/note-text';
import { onReceived } from '../lib/receiver';
import { partsOf, personRows } from '../lib/person-thread';
import { loadPlace, onSealedChange, spacePlace } from '../lib/sealed-contacts';
import type { OtherLink } from '../lock/contacts-data';
import { spaceChats } from '../lib/space-chats';
import { groupMemberSaid, publicMemberName, spaceGroups } from '../lib/space-groups';
import { arrangeRows, dueTrash, emptyTrash, onSmsOrderChanged, sortSms } from '../lib/sms-folders';
import { sameNumber } from '../lib/sms-invite';
import { SmsLink } from '../lib/sms-link';
import { sweepSpaceSms } from '../lib/sms-rules';
import { homeDrew, unlockDrew } from '../lib/unlock-drawn';
import { hiddenSign, onSignsChange, spacesSign } from '../lib/unread-signs';
import { deleteSmsThread, onSmsEvent, onSmsRead, smsMirrored, smsStatus, smsToolsReady } from '../modules/erevos-sms';
import { NO_SMS, smsRows, type SmsList } from '../lib/sms-rows';
import { Archive } from '../lock/archive';
import type { ChatNotify } from '../lock/chat-notify';
import { useLock } from '../lock/context';
import { loadE2EData } from '../lock/e2e-data';
import { Logo } from '../lock/gate';
import { searchHidden, searchOpens } from '../lock/hidden';
import { filtersClosed, focusInside, searchEmpty, searchKept, SEARCH_CLOSES_AFTER_MS } from '../lib/home-search';
import { History, type Message } from '../lock/history';
import { loadInboxCache, saveInboxCache } from '../lock/inbox-cache';
import { currentSpace } from '../lock/keys';
import { editionNote } from '../lib/edition-notice';
import { EDITION, editionName, named, type Edition } from '../lib/edition';
import { answerAsked, invitesToAsk, onInvitesToAsk } from '../lib/sms-relay';
import { loadCurrentSpaceData } from '../lock/space-data';
import { keepRelayLine, knownRelayLine, relayLineOf, type RelayLine } from '../lib/relay-line';
import { BackupBanner, DamagedBanner } from '../components/backup-banner';
import { GoesBanner } from '../components/goes-banner';
import { VoiceBar } from '../components/voice-bar';
import { VpnBanner } from '../components/vpn-banner';
import { waysNow } from '../lib/ways';
import { HUES, NO_INPUT, stateColor, useWays } from '../lib/ways-read';
import { inkOn, radius, shape, space, withAlpha, type Colors } from '../theme/colors';
import { useGlassPane } from '../components/glass-blur';
import { useMotion, useStyles, useTheme } from '../theme/context';
import Contacts from './contacts';
import { plainError } from '../lib/error-text';
import type { StoreKey } from '../lib/store-key';

// The home screen: the space's chats, newest first, as a messenger shows them, with a search over
// names and last messages, and the messages found under them, the relay's state, and the rest of
// the app behind the menu. It is read
// again each time it comes back into view, so a chat just written in moves to the top, and each
// time a message comes while it shows (lib/receiver.ts). Hidden
// chats never show here: their PIN, typed in the search or after holding New chat down, opens
// them, in every space alike.

// What the line under the top bar says of the relay: nothing until the space's data was read (lib/relay-line.ts).
type Relay = RelayLine;

// The places of Erevos; its settings are in Settings (lib/settings.ts), the Phone and Contacts in
// the tiles at the top. `links`: where there are links to phones nearby.
// `erevos`: part of Erevos's own chats, so only while they are on (lib/modules.ts).
const MENU: { title: string; detail: string; href: Href; links?: boolean; erevos?: boolean }[] = [
  // Right under the panic button, for an emergency: the SOS to the contacts chosen (lib/sos.ts).
  { title: mark('SOS'), detail: mark('Ask chosen contacts for help, with where you are'), href: '/sos', erevos: true },
  { title: mark('New group'), detail: mark('A group chat with your contacts, end-to-end encrypted'), href: '/new-group', erevos: true },
  // An outing with no internet (#125): made here as a group is, then pinned at the top of the chats while it lasts.
  { title: mark('New outing'), detail: mark('Out with no internet: where each is, SOS, short texts'), href: '/outing?new=1', erevos: true },
  { title: mark('Public groups'), detail: mark('Make a group anyone with its link can join, or join one by a link'), href: '/public-groups', erevos: true },
  { title: mark('Starred messages'), detail: mark('The messages you starred, in all your chats'), href: '/starred' },
  {
    title: mark('Nearby phones'),
    detail: HAS_RADIO ? mark('Your contacts over Bluetooth and Wi-Fi, without internet') : mark('Your contacts on the same Wi-Fi, without internet'),
    href: '/chat',
    links: true,
    erevos: true,
  },
  { title: mark('User guide'), detail: mark('How Erevos works, and what is not protected yet'), href: '/guide' },
];

// The open space, or none for a moment as it closes.
function openSpace(): { space: number; key: StoreKey } | null {
  try {
    return currentSpace();
  } catch {
    return null;
  }
}

// The spaces whose Trash was looked at since Erevos started: what was there long enough goes from
// the phone once each time.
const trashLooked = new Set<number>();

// Which of the list shows: all of it, or one network's chats, the SMS, the Erevos chats, the
// Matrix ones, the XMPP ones or the Nostr ones (lib/inbox.ts, showsIn), each with its chip while its
// module is on, once two are; and the Public feed (components/public-feed.tsx), with its chip when the
// space has a Nostr key or a public Matrix room.
// Erevos's widget and its icons in the launcher open on one of them (erevos://?show=sms), again
// each time they are tapped (`opened`, app/_layout.tsx).
const showOf = (show: unknown): InboxShow => (show === 'sms' || show === 'erevos' || show === 'matrix' || show === 'xmpp' || show === 'nostr' || show === 'public' ? show : 'all');
const SHOW_LABELS: Record<InboxShow, () => string> = { all: () => t('All messages'), sms: () => t('SMS'), erevos: () => editionName(), matrix: () => 'Matrix', xmpp: () => 'XMPP', nostr: () => 'Nostr', public: () => t('Public') };

// A section's title in the list of chats: Unread, then Recent (components/services.tsx ListSection).
type Section = { section: 'unread' | 'recent' | TimeBand };
const isSection = (item: object): item is Section => 'section' in item;

// How long New chat is held down before it asks for a PIN of hidden chats, in milliseconds: a little
// longer than a hold anywhere else, so an ordinary one does not open it. A short buzz says it opened.
const DOOR_HOLD = 600;
const DOOR_BUZZ = 40;

// With only the SMS or the Contacts open (app/_layout.tsx), the home screen is their list alone.
// How often home reads the ways out again, for its line under the top bar.
const WAYS_EVERY = 10_000;

export default function HomeScreen() {
  const only = useLock().only;
  return only === 'hidden' ? <UnderHidden /> : only === 'sms' ? <SmsHome /> : only === 'contacts' ? <Contacts /> : <Home />;
}

// How long the hidden chats opened from the password screen may take to come over the home screen.
const HIDDEN_COMES_MS = 3_000;

// Under hidden chats opened from the password screen with their pattern (lock/hidden-way.ts), whose
// space is still locked: nothing at all. Come back to, or never left, the password screen shows.
function UnderHidden() {
  const { colors } = useTheme();
  const { lockNow } = useLock();
  const lock = useRef(lockNow);
  lock.current = lockNow;
  const left = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (left.current) lock.current();
      const timer = setTimeout(() => lock.current(), HIDDEN_COMES_MS);
      return () => {
        left.current = true;
        clearTimeout(timer);
      };
    }, []),
  );
  return <View style={{ flex: 1, backgroundColor: colors.ground }} />;
}

function Home() {
  // Each drawing of the home screen right after a fast unlock is counted, with how long it took,
  // for the log for testing (lib/unlock-drawn.ts, #220): none is the aim.
  const drawBegan = Date.now();
  useLayoutEffect(() => homeDrew(Date.now() - drawBegan));
  useDrawCounted();
  // Any drawing of it that is slow is noted (lib/debug-log.ts slowStep).
  const drawing = slowStep('list', 'home-draw');
  useLayoutEffect(() => void drawing());
  // The bar's room at the foot: taller in Clear view (Κ2).
  const barRoom = useBarRoom();
  const styles = useStyles(makeStyles);
  const { colors, scheme, look, setLook } = useTheme();
  // Clear view (Κ3): its own top, its own rows, no tiles and no floating buttons.
  const clear = look.clear;
  const insets = useSafeAreaInsets();
  // LPHL's server for this space, as lib/open-place.ts knows it, followed without reading it again:
  // a free place it let go and cannot give again now shows above the chats.
  const [server, setServer] = useState(firstServer);
  useEffect(() => onFirstServer(() => setServer(firstServer())), []);
  const lock = useLock();
  // Only the modules on show (lib/modules.ts): their chats, tiles, menu and buttons.
  const modules = useModules();
  const erevosOn = modules.has('erevos');
  const phoneOn = modules.has('phone');
  const collectionOn = modules.has('collection');
  // Whether any module that brings messages is on: with none (the Phone alone), there is no list.
  const messagesOn = erevosOn || modules.has('sms') || modules.has('nostr') || modules.has('matrix') || modules.has('xmpp');
  // Whether a module on receives while Erevos is in the background (lib/modules.ts): the SMS and the Phone come by Android.
  const receivesAway = erevosOn || modules.has('nostr') || modules.has('matrix') || modules.has('xmpp');
  const [rows, setRows] = useState<InboxRow[] | null>(null);
  // The rows the strip over another chat reads its who and its line from (lib/in-app-notice.ts).
  const rowsShown = useRef<readonly InboxRow[]>([]);
  rowsShown.current = rows ?? [];
  useEffect(() => setNoticeRows(() => rowsShown.current), []);
  // As last read while this space is open, so that back from the password screen the line shows
  // what holds from its first drawing, never "No relay yet" while the chats are still read.
  const [relay, setRelay] = useState<Relay>(() => {
    try {
      return knownRelayLine(currentSpace().space);
    } catch {
      return 'unknown';
    }
  });
  const [query, setQuery] = useState('');
  // The search narrowed by its chips (#145 Κ), and whether its field has the keyboard, to show them.
  const [findFilter, setFindFilter] = useState<FindFilter>({});
  const [searchFocus, setSearchFocus] = useState(false);
  // The search is a button beside the services (#157): tapped, its frame floats open under it.
  const [searchOpen, setSearchOpen] = useState(false);
  // It closes by itself as the home screen goes out of view (lib/home-search.ts, #225): a chat it
  // found opened, or any other screen. Once that screen covers this one, so the list is not seen
  // to change under it; with no search open nothing changes, and nothing is drawn again.
  const searchCloses = useRef<ReturnType<typeof setTimeout> | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (searchCloses.current) clearTimeout(searchCloses.current);
      searchCloses.current = null;
      return () => {
        searchCloses.current = setTimeout(() => {
          searchCloses.current = null;
          setQuery('');
          setFindFilter((was) => filtersClosed(was, filtered(was)));
          setSearchOpen(false);
        }, SEARCH_CLOSES_AFTER_MS);
      };
    }, []),
  );
  // Whether its field has the keyboard now, and what is in it, for when it loses it.
  const searchField = useRef(false);
  const searchHas = useRef({ query, filter: findFilter });
  searchHas.current = { query, filter: findFilter };
  // Its field and its frame, and whether a list of its filters is open over it («In which chat»,
  // «From whom»): the keyboard gone to one of its own chips, or to that list, has not left the
  // search (lib/home-search.ts searchKept).
  const searchInput = useRef<ComponentRef<typeof TextInput>>(null);
  const searchFrame = useRef<ComponentRef<typeof View>>(null);
  const searchChoosing = useRef(false);
  const searchLeaves = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Asked a moment after the keyboard left its field, or anything of its frame, so a tap on a chip
  // lands before they go: left for good, its filters go, and with nothing in it the search closes
  // by itself (#225).
  const searchLeft = useCallback(() => {
    if (searchLeaves.current) clearTimeout(searchLeaves.current);
    searchLeaves.current = setTimeout(() => {
      searchLeaves.current = null;
      // Only a browser has a page to ask where the keyboard went.
      if (searchKept(searchField.current, searchChoosing.current, Platform.OS === 'web' && focusInside(searchFrame.current))) return;
      setSearchFocus(false);
      if (!searchEmpty(searchHas.current.query, filtered(searchHas.current.filter))) return;
      setQuery('');
      setSearchOpen(false);
    }, 300);
  }, []);
  useEffect(
    () => () => {
      if (searchLeaves.current) clearTimeout(searchLeaves.current);
    },
    [],
  );
  // One of the two lists opened or closed. Closed with nothing chosen, the keyboard goes back to
  // the field, as before the list; and whether the search was left is asked again.
  const searchChose = useCallback(
    (open: boolean) => {
      searchChoosing.current = open;
      if (open) return;
      if (searchEmpty(searchHas.current.query, filtered(searchHas.current.filter))) searchInput.current?.focus();
      searchLeft();
    },
    [searchLeft],
  );
  const params = useLocalSearchParams<{ show?: string; opened?: string; from?: string; remind?: string }>();
  // Erevos's launcher icon (from=launcher) and a start with no link open on the part the owner
  // chose (lib/service-order.ts startPart), All messages when none; any other link on its own part.
  const start = startPart(useServiceOrder());
  const linked = typeof params.show === 'string' && params.from !== 'launcher';
  const [chosenShow, setShow] = useState<InboxShow>(showOf(linked ? params.show : start));
  // The wall (components/wall.tsx) in place of the chats, until the chats are chosen again or Back. A
  // linked device has none: the phone alone holds the channels' conversations.
  const hasWall = modules.has('erevos') && canWall() && linkedRole() !== 'linked';
  const [wallChosen, setWallChosen] = useState(params.show === 'wall');
  const wallOn = hasWall && wallChosen;
  const wallFresh = useWallFresh(hasWall);
  // A part whose module is off (an icon or the widget may still name it) shows all.
  // The public feed is of the Nostr and the Matrix parts: with both off it shows all too.
  const show: InboxShow = chosenShow === 'all' || (chosenShow === 'public' ? modules.has('nostr') || modules.has('matrix') : modules.has(chosenShow)) ? chosenShow : 'all';
  useEffect(() => {
    setShow(showOf(linked ? params.show : start));
    setWallChosen(params.show === 'wall');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a link, or the icon again; the part chosen to open on below
  }, [params.show, params.opened, linked]);
  useFocusEffect(
    useCallback(() => {
      if (!wallOn) return;
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        setWallChosen(false);
        return true;
      });
      return () => back.remove();
    }, [wallOn]),
  );
  useEffect(() => {
    if (!linked) setShow(showOf(start));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the part to open on is read or chosen
  }, [start]);
  // After a new version, the permissions check shows by itself once, when calls and messages in
  // the background need something (lib/permissions.ts), and on Android once after a backup was
  // restored; in the web app after a new signed release, when messages, calls or the data need
  // something (lib/permissions.web.ts). A moment later, and only if nothing else opened meanwhile
  // (a link, the widget, a call): then the next start offers it.
  const navigation = useNavigation();
  useEffect(() => {
    let active = true;
    const wait = setTimeout(() => {
      // The first start's steps not done yet, or going on after a backup was restored
      // (lib/setup-after.ts), come first: they ask for what the modules need, as the check would.
      void loadSetupAfter().then(async (after) => {
        if (after) {
          if (!active || !navigation.isFocused()) return;
          void checksOffered();
          router.push('/first-steps');
          return;
        }
        const offer = await offerChecks();
        if (!offer || !active || !navigation.isFocused()) return;
        void checksOffered();
        router.push(`/permissions?after=${offer}`);
      });
    }, 1500);
    return () => {
      active = false;
      clearTimeout(wait);
    };
  }, [navigation]);
  // The space's messages as last read, and its chats' names, for the search.
  const [searched, setSearched] = useState<{ messages: Findable[]; names: Map<string, string> }>({ messages: [], names: new Map() });

  // A search sent with the keyboard's search key is also tried as a PIN of hidden chats. A right
  // one opens those and the search empties; a wrong one is a search like any other.
  // A search sent is tried as a PIN of hidden chats and as another space's password
  // (lock/hidden.ts searchOpens): what it opens opens, and anything else stays a search.
  // One try at a time from here: one sent again while the last is being checked is let go.
  const trying = useRef(false);
  async function searchSubmitted() {
    if (trying.current) return;
    trying.current = true;
    const found = await searchOpens(currentSpace().space, query, moduleOn('erevos'))
      .catch(() => null)
      .finally(() => {
        trying.current = false;
      });
    if (!found) return;
    setQuery('');
    setFindFilter({});
    if ('space' in found) {
      lock.openSpace(found.space);
      return;
    }
    handOverHidden(found.place);
    router.push('/chat?hidden=open');
  }
  // New chat held down asks for a PIN of hidden chats, alike in every space: a right one opens
  // them, a wrong one only closes it, as a search that finds nothing.
  const [door, setDoor] = useState(false);
  const [doorPin, setDoorPin] = useState('');
  const closeDoor = () => {
    setDoor(false);
    setDoorPin('');
  };
  async function openDoor() {
    const pin = doorPin;
    closeDoor();
    if (trying.current) return;
    trying.current = true;
    const place = await searchHidden(currentSpace().space, pin)
      .catch(() => null)
      .finally(() => {
        trying.current = false;
      });
    if (!place) return;
    handOverHidden(place);
    router.push('/chat?hidden=open');
  }
  const [menu, setMenu] = useState(false);
  // Chat with myself, always at the top of the chats, and Remind me beside New chat (lib/myself.ts).
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [reminding, setReminding] = useState(false);
  // From «Others» in Clear view (Κ6 2), which has Remind me in place of the home's button: asked
  // once, and the word taken off the address, so coming back to home does not ask again.
  useEffect(() => {
    if (params.remind !== '1') return;
    setReminding(true);
    router.setParams({ remind: undefined });
  }, [params.remind]);
  const [reminder, setReminder] = useState('');
  const [reminderSaid, setReminderSaid] = useState('');
  const windowWidth = useWindowDimensions().width;
  const wide = windowWidth >= 400;
  // Remind me and Invite say their names only where the row of three still fits, named, beside Add
  // a contact; on a phone they are round, so the row never runs off the screen (#163).
  const fabsNamed = windowWidth >= FABS_NAMED_WIDTH;
  // A wide screen, the computer's or a browser's (#139 Δ3): the bar stands at the left, the list
  // beside it, and a chat opens in the pane beside the list instead of a screen of its own.
  const split = Platform.OS === 'web' && windowWidth >= SPLIT_WIDTH;
  // The list's width beside the chat, moved by its edge and kept on this computer (lib/pane-widths.ts).
  const keptList = usePaneWidth('list');
  const keptDetails = usePaneWidth('details');
  const detailsHidden = useDetailsHidden();
  const detailsRoom = windowWidth >= PANEL_WIDTH ? detailsRoomOf(detailsHidden, keptDetails) : 0;
  const railRoom = RAIL_WIDTHS[useRailShape()];
  const shownListWidth = paneWidth(keptList ?? listWidth(windowWidth), windowWidth, detailsRoom, railRoom);
  // A contact's chat in the pane, with a number to link to them when one opened it so (app/sms.tsx).
  const [paneContact, setPaneContact] = useState<{ contact: string; phone?: string } | null>(null);
  // Any other chat in the pane (#215): an SMS conversation, a group, a Matrix room, an XMPP or Nostr chat.
  const [paneRoute, setPaneRoute] = useState<PaneRoute | null>(null);
  // The home screen stays behind the password screen (app/_layout.tsx, #220): the chat in its pane
  // closes as it locks, as it did when the screens were made again, so none shows again with the
  // password alone, a chat locked with a PIN of its own neither.
  useEffect(
    () =>
      onSpaceGatedChange(() => {
        if (!spaceGated()) return;
        setPaneContact(null);
        setPaneRoute(null);
      }),
    [],
  );
  /** On a wide screen, a chat of any kind opens in the pane; an invitation, or anything else, as its own screen. */
  const openOf = (row: InboxRow): (() => void) | undefined => {
    if (!split || row.invited || row.person) return undefined;
    if (!row.sms && !row.network && /^[0-9a-f]{64}$/.test(row.identity)) {
      return () => {
        setPaneRoute(null);
        setPaneContact({ contact: row.identity });
      };
    }
    const route = paneRouteOf(rowHref(row));
    if (!route) return undefined;
    return () => {
      setPaneContact(null);
      setPaneRoute(route);
    };
  };
  /** From a chat in the pane, another in its place (FABLE! φ1 on #215): a contact's, or any for the pane; false for one that is not. */
  const openInPane = (href: string): boolean => {
    const chat = paneChatOf(href);
    if (chat) {
      setPaneRoute(null);
      setPaneContact(chat);
      return true;
    }
    const route = paneRouteOf(href);
    if (!route) return false;
    setPaneContact(null);
    setPaneRoute(route);
    return true;
  };
  // A row marked not read by hand (#145) loses its mark as it is opened from the list.
  const openMarked = (row: InboxRow): (() => void) | undefined => {
    // One person's row (#245) opens their one view, which shows every message of theirs: each of
    // their chats is read as it opens, and loses its mark.
    if (row.person) {
      const place = listPlace;
      const parts = row.person.rows;
      return () => {
        if (place) for (const part of parts) if (row.marked) void markUnread(place, part.identity, false).catch(() => undefined);
        void readRows(toRead(parts), { sms: smsListed.current, onOwnRead: () => reload.current() }).then(() => reload.current(), () => undefined);
        router.push(rowHref(row) as Href);
      };
    }
    const open = openOf(row);
    if (!row.marked || !listPlace) return open;
    const place = listPlace;
    return () => {
      void markUnread(place, row.identity, false).catch(() => undefined);
      if (open) open();
      else router.push(rowHref(row) as Href);
    };
  };
  // A new Erevos, told by Erevos itself above the chats until it is installed (lib/release-notice.ts),
  // and whether Updates was opened since it was told.
  const [release, setRelease] = useState<(Told & { seen: boolean }) | null>(null);
  useEffect(() => {
    let live = true;
    const load = () =>
      void loadNotice().then((kept) => {
        const shown = shownRelease(kept, CURRENT_BUILD);
        if (live) setRelease(shown ? { ...shown, seen: kept.seen } : null);
      }, () => undefined);
    load();
    const off = onNotice(load);
    return () => {
      live = false;
      off();
    };
  }, []);
  // Erevos was updated (#191): said once at the top of the chats, until opened or closed (lib/whats-new-told.ts).
  const [updated, setUpdated] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const running = whatsNewFor(APP_VERSION).find((v) => v.version === APP_VERSION);
    void toldNow(APP_VERSION, CURRENT_BUILD, (running?.forYou.length ?? 0) > 0).then((v) => live && setUpdated(v), () => undefined);
    return () => {
      live = false;
    };
  }, []);
  const updatedSeen = (open: boolean) => {
    setUpdated(null);
    void toldSeen(APP_VERSION, CURRENT_BUILD).catch(() => undefined);
    if (open) router.push('/whats-new');
  };
  // The notes, read again whenever they change; reminders still to come are asked of the phone
  // again, as after a backup was put back.
  useEffect(() => {
    let live = true;
    const load = () =>
      myNotes().then(
        (list) => {
          if (!live) return;
          setNotes(list);
          armReminders(list);
          followNow();
        },
        () => undefined,
      );
    void load();
    const off = onNotesChanged(() => void load());
    return () => {
      live = false;
      off();
    };
  }, []);
  const closeReminder = () => {
    setReminding(false);
    setReminder('');
    setReminderSaid('');
  };
  async function keepReminder(due: number) {
    const text = reminder.trim();
    if (!text) {
      setReminderSaid(t('Write what to remind you of first.'));
      return;
    }
    try {
      await writeNote({ text: text.slice(0, MAX_NOTE_TEXT), due });
      closeReminder();
    } catch (error) {
      setReminderSaid(t('Not kept. {reason}', { reason: plainError(error) }));
    }
  }
  const closeMenu = () => setMenu(false);
  const [now, setNow] = useState(Date.now());
  // The contacts whose phones said they are open, and not long ago (lib/e2e.ts).
  const [online, setOnline] = useState<Set<string>>(new Set());
  // The phone's SMS as last read: the list shows them while they are read again.
  const smsShown = useRef<SmsList>(NO_SMS);
  // Those of them in the list (not archived, spam nor in the Trash), and how the list is read again:
  // for Mark all as read (lib/read-all.ts).
  const smsListed = useRef<InboxSms[]>([]);
  const reload = useRef<() => void>(() => undefined);
  // Read again, as when the names were just turned on, or a module was turned on or off.
  const [again, setAgain] = useState(0);
  useEffect(() => onModulesChange(() => setAgain((n) => n + 1)), []);
  // How many SMS conversations are in the space's Archive, Spam and Trash.
  const [folders, setFolders] = useState({ archived: 0, spam: 0, trash: 0 });
  // The dots that say messages came unread where these chats do not show them, each only where it was
  // asked for (lib/unread-signs.ts): on the search, for hidden chats; on the lock, for the other spaces.
  const [signs, setSigns] = useState({ hidden: false, spaces: false });
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const read = () => {
        void Promise.all([hiddenSign().catch(() => false), spacesSign().catch(() => false)]).then(([hidden, spaces]) => {
          if (active) setSigns((was) => (was.hidden === hidden && was.spaces === spaces ? was : { hidden, spaces }));
        });
      };
      read();
      const stop = onSignsChange(read);
      return () => {
        active = false;
        stop();
      };
    }, []),
  );
  // My name (Settings), for the greeting (#166): read again each time the home is in view, as it may have changed.
  const [myName, setMyName] = useState('');
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void myNameAt(spaceGroupsAt)
        .then((name) => {
          if (active) setMyName(name);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );
  // The SMS conversation held down, whose actions show; and any other chat held down (components/chat-actions.tsx).
  const [target, setTarget] = useState<SmsTarget | null>(null);
  const [chatTarget, setChatTarget] = useState<InboxRow | null>(null);
  // The SMS conversations archived, and whether the list shows what is archived instead of itself.
  const [smsArchived, setSmsArchived] = useState<InboxSms[]>([]);
  const [archiveShown, setArchiveShown] = useState(false);
  // The Unread card tapped (#139): only the chats with messages not read, until tapped again.
  const [unreadOnly, setUnreadOnly] = useState(false);
  const smsRead = useRef(false);
  // Whether the list read now shows, or still the copy kept from last time (lock/inbox-cache.ts).
  const readShown = useRef(false);
  const copyShown = useRef(false);

  useFocusEffect(
    useCallback(() => {
      // None open for a moment as it closes: the space went behind the lock while home was out of
      // view, as under the phone's own call screen, and home comes into view again before the lock
      // screen does. Nothing is read then; the space opened again reads it all from the start.
      const opened = openSpace();
      if (!opened) return () => undefined;
      let active = true;
      const { space: current, key } = opened;
      const quiet = <T,>(promise: Promise<T>, fallback: T) => promise.catch(() => fallback);
      // The chats as the chat screen and the receiver have them (lib/space-chats.ts), or, in a
      // build that cannot encrypt, as kept on the phone.
      const chats = (): Promise<[{ identity: string; name: string; timer: number; phone?: string; locked?: boolean; notify?: ChatNotify; verified?: boolean }[], Message[]]> =>
        hasCore()
          ? spaceChats().then(({ e2e, history }) => {
              const phones = new Map(e2e.phones().map((p) => [p.identity, p.phone]));
              // Checked in person, as the chat's label says it: never on a linked device, which is not told the phone's checks.
              const linked = e2e.onLinkedDevice();
              return [e2e.contacts().map((c) => ({ ...c, phone: phones.get(c.identity), verified: !linked && e2e.verifiedAt(c.identity) > 0 })), history.messages()];
            })
          : Promise.all([loadE2EData('space', current, key).then((d) => d.contacts.map((c) => ({ ...c, locked: !!c.pin, verified: !!c.verified }))), History.open('space', current, key).then((h) => h.messages())]);
      // The chats show as soon as they are read; the phone's SMS, slower to read (a hundred
      // conversations), join them when they are.
      const load = () => {
        // The relay's line needs only the space's own data: read at once and alone, it never waits
        // for the chats. Data that could not be read says nothing, and what was known stays.
        void quiet(loadCurrentSpaceData(), null).then((data) => {
          const line = relayLineOf(data);
          if (!active || !line) return;
          keepRelayLine(current, line);
          setRelay(line);
        });
        let chatsRead: ((sms: SmsList) => void) | null = null;
        // The phone's SMS show only once Erevos is its SMS app.
        let smsFirst = false;
        // Erevos's own chats, groups and those brought in from other apps only with Erevos on.
        const erevos = moduleOn('erevos');
        if (smsStatus()?.isDefault && moduleOn('sms')) {
          smsFirst = smsRead.current === false;
          void quiet(smsRows(current, key), smsShown.current).then((sms) => {
            if (!active) return;
            smsShown.current = sms;
            smsRead.current = true;
            smsFirst = false;
            chatsRead?.(sms);
          });
          if (smsToolsReady() && !trashLooked.has(current)) {
            trashLooked.add(current);
            void SmsLink.open(current, key)
              .then((link) => emptyTrash(link, dueTrash(link.state.trash, Date.now()), deleteSmsThread))
              .then((gone) => active && gone > 0 && load())
              .catch(() => undefined);
          }
          // What a conversation's timer took goes from the phone (lib/sms-rules.ts).
          void sweepSpaceSms(current, key)
            .then((gone) => active && gone > 0 && load())
            .catch(() => undefined);
        } else smsShown.current = NO_SMS;
        const groupsOn = erevos && canGroup();
        void Promise.all([
          erevos ? quiet(chats(), [[], []]) : Promise.resolve<Awaited<ReturnType<typeof chats>>>([[], []]),
          erevos ? quiet(Archive.open('space', current, key).then((a) => a.chats()), []) : Promise.resolve([]),
          groupsOn ? quiet(spaceGroups().then((g) => g.list() as InboxGroup[]), []) : Promise.resolve([] as InboxGroup[]),
          groupsOn ? quiet(spaceGroups().then((g) => g.list().flatMap((group) => groupFindables(group.id, g.messages(group.id)))), []) : Promise.resolve([]),
        ]).then(([[contacts, messages], imported, groups, said]) => {
          if (!active) return;
          const name = (identity: string) => publicMemberName(identity) ?? memberName(identity, contacts, groupMemberSaid);
          const phones = contacts.flatMap((c) => (c.phone ? [c.phone] : []));
          // The search finds nothing said in a chat locked with its PIN, only its name.
          const locked = new Set([...contacts.filter((c) => c.locked).map((c) => `contact:${c.identity}`), ...groups.filter((g) => g.locked).map((g) => `group:${g.id}`)]);
          setSearched({
            messages: [...messages, ...said].filter((m) => !locked.has(m.peer)),
            names: new Map([...contacts.map((c): [string, string] => [`contact:${c.identity}`, shownName(c)]), ...groups.map((g): [string, string] => [`group:${g.id}`, g.name])]),
          });
          chatsRead = (sms) => {
            const at = Date.now();
            // Archived, spam and those in the Trash are not in the list; pinned ones are at its top.
            const order = sms.order;
            const sorted = order ? sortSms(sms.threads, order, sms.blocked, (t) => !!t.name || phones.some((p) => sameNumber(p, t.address))) : null;
            smsListed.current = sorted?.list ?? sms.threads;
            const merged = mergeRows(buildInbox(contacts, messages, imported, at, smsListed.current), groupRows(groups, name, (text) => noteText(text, name)));
            const list = order ? arrangeRows(merged, order.pinned, order.drafts) : merged;
            setFolders({ archived: sorted?.archived.length ?? 0, spam: sorted?.spam.length ?? 0, trash: order?.trash.length ?? 0 });
            setSmsArchived(sorted?.archived ?? []);
            if (sorted && sorted.back.length > 0) void SmsLink.open(current, key).then((link) => link.unarchive(sorted.back)).catch(() => undefined);
            // Not "No chats yet", nor the kept copy without its SMS, while the SMS are still being
            // read the first time.
            if (smsFirst && (list.length === 0 || copyShown.current)) return;
            setNow(at);
            setRows(list);
            readShown.current = true;
            if (smsFirst) return;
            copyShown.current = false;
            void saveInboxCache(current, key, list).catch(() => undefined);
          };
          chatsRead(smsShown.current);
        });
      };
      reload.current = load;
      // Who shows online, again when the first of them is due to show no more, as it lasts only a
      // while, and as something comes; every half minute at least. A chat that appears offline does
      // not see it.
      let onlineTimer: ReturnType<typeof setTimeout> | null = null;
      const lookOnline = () => {
        if (onlineTimer) clearTimeout(onlineTimer);
        onlineTimer = null;
        let next = 30_000;
        void (hasCore() && moduleOn('erevos') ? spaceChats() : Promise.reject())
          .then(({ e2e }) => {
            const at = Date.now();
            const ids: string[] = [];
            for (const c of e2e.contacts()) {
              const until = c.hide ? 0 : e2e.onlineUntil(c.identity, at);
              if (until <= 0) continue;
              ids.push(c.identity);
              next = Math.min(next, until - at + 50);
            }
            if (active) setOnline((before) => (before.size === ids.length && ids.every((id) => before.has(id)) ? before : new Set(ids)));
          })
          .catch(() => undefined)
          .finally(() => {
            if (active && !onlineTimer) onlineTimer = setTimeout(lookOnline, Math.max(250, next));
          });
      };
      // The list as it showed last time, at once, until the one read now replaces it.
      if (!readShown.current) {
        void loadInboxCache(current, key)
          .then(({ rows: kept }) => {
            if (!active || readShown.current || kept.length === 0) return;
            copyShown.current = true;
            setNow(Date.now());
            setRows(kept);
          })
          .catch(() => undefined);
      }
      load();
      lookOnline();
      // Once, in a linked device's chats restored from its backup: that they are read, not written in, here.
      // Else once, on a phone a backup was put back on, that its devices can be asked to link again;
      // or on a linked device, that its phone asks it to.
      void copyNote().then(async (text) => {
        if (text) {
          if (active) ask(t('Linked devices'), text, [{ text: t('OK') }]);
          return;
        }
        const again = await againNote();
        if (again && active) ask(t('Linked devices'), again, [{ text: t('Not now'), style: 'cancel' }, { text: t('Open'), onPress: () => router.push('/devices') }]);
      });
      // An SMS invite from a number not known here waits for the owner: its sender can be made up.
      let asking = false;
      const askInvite = () => {
        const from = invitesToAsk()[0];
        if (!from || asking || !active) return;
        asking = true;
        const done = (yes: boolean) => {
          asking = false;
          answerAsked(from, yes);
        };
        ask(t('An invite by SMS'), t('{number} sent you an Erevos invite by SMS. Answer it with your contact link, so they can write to you here? Only if you know this number: the sender of an SMS can be made up.', { number: from }), [
          { text: t('No'), style: 'cancel', onPress: () => done(false) },
          { text: t('Answer it'), onPress: () => done(true) },
        ]);
      };
      askInvite();
      const stopAsk = onInvitesToAsk(askInvite);
      // Once in a space, in the plain Erevos: its accounts on networks only Erevos+ has are kept.
      void editionNote(current, key)
        .then((text) => {
          if (text && active) ask('Erevos+', text, [{ text: t('OK') }]);
        })
        .catch(() => undefined);
      // What comes while this screen shows moves its chat to the top.
      const stop = onReceived(() => {
        load();
        lookOnline();
      });
      // And the server, once the place on LPHL's open server is taken (lib/open-place.ts).
      const stopServer = onFirstServer(() => {
        if (firstServer().kind === 'ready') load();
      });
      // And an SMS, as Erevos is the SMS app, and a change of the space's order of its SMS.
      const sms = onSmsEvent('onSms', load);
      const stopOrder = onSmsOrderChanged(load);
      // And a conversation read: one left at once is read a moment after home shows again (#254).
      const stopRead = onSmsRead(() => load());
      // And what comes in a group.
      let stopGroups = () => undefined as void;
      if (canGroup()) {
        void spaceGroups()
          .then((g) => {
            if (active) stopGroups = g.onChange(load);
          })
          .catch(() => undefined);
      }
      return () => {
        active = false;
        if (onlineTimer) clearTimeout(onlineTimer);
        stop();
        sms?.remove();
        stopOrder();
        stopRead();
        stopGroups();
        stopAsk();
        stopServer();
      };
    }, [again]),
  );

  // The Matrix rooms, the XMPP chats and the chats with other Nostr apps join the list while the
  // space has them (lib/matrix-store.ts, lib/xmpp-store.ts, lib/nostr-dm-store.ts).
  const [matrixTick, setMatrixTick] = useState(0);
  useEffect(() => onMatrixChange(() => setMatrixTick((n) => n + 1)), []);
  const [xmppTick, setXmppTick] = useState(0);
  useEffect(() => onXmppChange(() => setXmppTick((n) => n + 1)), []);
  const [nostrTick, setNostrTick] = useState(0);
  useEffect(() => onNostrDmChange(() => setNostrTick((n) => n + 1)), []);
  const matrix = modules.has('matrix') ? matrixNow().state : null;
  const xmpp = modules.has('xmpp') ? xmppNow().state : null;
  const nostrAccount = nostrDmNow();
  const nostr = modules.has('nostr') ? nostrAccount.state : null;
  // The space's chats joined to one person (lib/person-links.ts): never a hidden place's.
  // Read again as a space opens: one open after home was drawn, or another after the lock.
  const linksSpace = openSpace()?.space ?? null;
  const [personLinks, setPersonLinks] = useState<OtherLink[]>([]);
  // The cards with numbers and what was kept apart of them, for their own SMS conversations (#248, lib/card-sms.ts).
  const [personCards, setPersonCards] = useState<{ cards: CardNumbers[]; apart: OtherLink[] }>({ cards: [], apart: [] });
  useEffect(() => {
    let live = true;
    setPersonLinks([]);
    setPersonCards({ cards: [], apart: [] });
    const read = () => {
      // With no space open (closing, or at the lock), nothing is read: it throws.
      let place;
      try {
        place = spacePlace();
      } catch {
        return;
      }
      void loadPlace(place).then((data) => {
        if (!live) return;
        setPersonLinks(data.others);
        void cardNumbers(data).then((cards) => live && setPersonCards({ cards, apart: data.apart }), () => undefined);
      }, () => undefined);
    };
    read();
    const stop = onSealedChange(read);
    return () => {
      live = false;
      stop();
    };
  }, [linksSpace]);
  const mergedRows = useMemo(() => {
    if (!rows) return rows;
    // Made slowly, it is noted with how many rows (lib/debug-log.ts slowStep).
    const making = slowStep('list', 'rows');
    // The copy kept from last time may still have a module's rows that is off now.
    let all = rows.filter((row) => rowOn(row, modules));
    if (matrix) all = mergeRows(all, matrixInboxRows(matrix));
    if (xmpp) all = mergeRows(all, xmppInboxRows(xmpp));
    if (nostr) all = mergeRows(all, nostrInboxRows(nostr));
    // One person's chats of every network, joined by hand (#141), are one row (#245).
    // A card's own SMS conversations are its chats too (#248), as the SMS rows here show them.
    const links = [...personLinks, ...cardSmsLinks(personCards.cards, all.flatMap((row) => (row.identity.startsWith('sms:') ? [row.sms] : [])), personCards.apart)];
    if (links.length) all = personRows(all, links);
    making({ rows: all.length });
    return all;
  }, [rows, modules, matrix, matrixTick, xmpp, xmppTick, nostr, nostrTick, personLinks, personCards]);
  // The space's order of its chats (lib/chat-list.ts): pinned ones at the top of the list, archived
  // ones out of it, under Archived with the archived SMS conversations, until a message comes from them.
  const here = openSpace();
  const listPlace = useMemo((): ChatListPlace | null => (here ? { holder: 'space', space: here.space, key: here.key } : null), [here?.space, here?.key]);
  const ordered = useArrangedChats(mergedRows, listPlace);
  // The owner's folders (#188): a chip under the services shows one folder's chats only.
  const listData = useChatList(listPlace);
  const [folder, setFolder] = useState<number | null>(null);
  const [folderEdit, setFolderEdit] = useState<number | null>(null);
  const everyRow = ordered?.list ?? null;
  const archivedRows = useMemo(
    () => (ordered ? mergeRows(ordered.archived, buildInbox([], [], [], now, smsArchived)).filter((row) => showsIn(row, show)) : []),
    [ordered, smsArchived, now, show],
  );
  const archiveOn = archiveShown && show !== 'public';
  // The folders' chips show on the ordinary home, out of the archive: a folder filters the list only
  // while they do, so turning Clear view on, or opening the archive, never leaves a folder's few chats
  // with no chip to go back by (FABLE! φ2).
  const chipsOn = !archiveOn && !clear && !wallOn;
  const folderOn = chipsOn && folder !== null && !!listData?.folders?.[folder] ? folder : null;
  // Who shows online: Erevos contacts (lookOnline), and Matrix and XMPP ones as their servers say.
  const xmppConnected = modules.has('xmpp') && xmppNow().online;
  const allOnline = useMemo(() => {
    const ids = new Set(online);
    if (xmpp && xmppConnected) for (const jid of xmppOnline(xmpp)) ids.add(`xmpp:${jid}`);
    if (matrix) {
      for (const room of Object.values(matrix.rooms)) {
        const one = directOther(matrix, room);
        if (one && isOn(matrixPresence(matrix, one))) ids.add(`matrix:${room.id}`);
      }
    }
    return ids;
  }, [online, xmpp, xmppConnected, xmppTick, matrix, matrixTick]);
  // A service hidden in the Services window (lib/service-order.ts) leaves its chats out of All
  // messages too, and out of its number; a search still finds them, and its own part still shows them.
  const serviceOrder = useServiceOrder();
  const allRows = useMemo(() => {
    if (!everyRow || serviceOrder.hidden.length === 0) return everyRow;
    return everyRow.filter((row) => !serviceOrder.hidden.includes(servicePart(row)));
  }, [everyRow, serviceOrder]);
  // The home screen as a stack of cards (components/home-stack.tsx), chosen in Appearance: never in
  // Clear view. The list of chats lies behind it: one of its cards opens it (`allChats`), as a search,
  // a folder and a network's part do, and Back, or the tab of home again, comes back to the cards.
  // Before the first chat, the first home shows, which says what to do then.
  const stackChosen = !clear && look.homeView === 'stack' && messagesOn;
  const [allChats, setAllChats] = useState(false);
  const stackHere = stackChosen && !wallOn && !allChats && show === 'all' && folder === null && !query.trim() && !findFilter.kind && !archiveShown && everyRow?.length !== 0;
  const allThere = useMemo(() => (ordered ? [...ordered.list, ...ordered.archived, ...buildInbox([], [], [], now, smsArchived)] : []), [ordered, smsArchived, now]);
  // For choosing the cards (app/home-cards.tsx); filled below, once the networks that are on are known.
  const thereNow = useRef<HomeNow>({ rows: [], parts: [] });
  useEffect(() => setHomeNow(() => thereNow.current), []);
  const shown = useMemo(() => {
    if (archiveOn) return filterInbox(archivedRows, query);
    const found = filterInbox((show === 'all' && !query.trim() ? allRows : everyRow) ?? [], query);
    return inFolder(found.filter((row) => showsIn(row, show)), listData, folderOn);
  }, [everyRow, allRows, query, show, archiveOn, archivedRows, listData, folderOn]);
  // A folder's number: its chats' messages not read, muted ones left out, as a service's.
  const folderUnread = (index: number) => inFolder(allRows ?? [], listData, index).reduce((sum, row) => sum + (row.muted ? 0 : row.unread), 0);
  // With no search, the chats with messages not read come first, under Unread, and the rest under
  // Recent, each in the order they had (an SMS conversation pinned stays first of its own). A muted
  // chat's messages wait under Recent, as its number is left out of the service's.
  // On All with no search, the pinned chats are the row of faces above the list (#139), not rows in it.
  // The cards and the first rows rise one after another as home first shows its chats (#139 Ε2),
  // not again as the list is read anew or scrolled.
  const moving = useMotion();
  const [rising, setRising] = useState(true);
  const hasRows = (everyRow?.length ?? 0) > 0;
  useEffect(() => {
    if (!hasRows || !rising) return;
    const done = setTimeout(() => setRising(false), 1600);
    return () => clearTimeout(done);
  }, [hasRows, rising]);
  const rise = moving && rising;
  // The wallpaper softens under the list as it scrolls over it (#139 Ε3): a veil of the ground that
  // thickens over the first 240 points, where there is a wallpaper and the effects are on.
  const walled = useBackdropSpec() !== null;
  const scrolled = useRef(new Animated.Value(0)).current;
  const onListScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { y: scrolled } } }], { useNativeDriver: false }), [scrolled]);
  const veil = scrolled.interpolate({ inputRange: [0, 240], outputRange: [0, 0.5], extrapolate: 'clamp' });
  const facesOn = show === 'all' && !query.trim() && !findFilter.kind && !archiveOn && !stackHere;
  const { faces, rest: unpinned } = useMemo(() => splitPinned(shown, facesOn), [shown, facesOn]);
  const listed = useMemo((): (InboxRow | Section)[] => {
    // Looking for a kind of message with no words, only what is found shows, not the chats (#145 Κ).
    if (findFilter.kind && !query.trim()) return [];
    if (query.trim() || archiveOn) return shown;
    // Marked not read by hand (#145) counts as not read here, never in the numbers.
    const notRead = (row: InboxRow) => (row.unread > 0 || !!row.marked) && !row.muted;
    const waiting = unpinned.filter(notRead);
    if (unreadOnly) return waiting;
    const rest = unpinned.filter((row) => !notRead(row));
    // Clear view (Κ7 1): New, then what is read under Today, This week and Older; no empty heading.
    if (clear) return [...(waiting.length ? [{ section: 'unread' } as Section, ...waiting] : []), ...inTimeBands(rest, now)];
    if (waiting.length === 0) return unpinned;
    return [{ section: 'unread' }, ...waiting, ...(rest.length ? [{ section: 'recent' } as Section, ...rest] : [])];
  }, [shown, unpinned, unreadOnly, query, archiveOn, findFilter.kind, clear, now]);
  // The People map (his card 12-12, components/people-map.tsx): chosen in Appearance or by the switch
  // under the greeting, never in Clear view. It takes the chats the list would show, all of them
  // (the pinned too), as the search, the part and Unread leave them; with a search, the archive or a
  // kind of message looked for, the list shows instead.
  const mapChosen = !clear && look.homeView === 'map' && messagesOn;
  const mapShown = mapChosen && !query.trim() && !archiveOn && !findFilter.kind && show !== 'public';
  // The face picked on the map: its card stands above the bar, in sight wherever the map is scrolled.
  const [mapPicked, setMapPicked] = useState<string | null>(null);
  const mapPickedRow = mapShown && mapPicked ? (shown.find((row) => row.identity === mapPicked) ?? null) : null;
  const mapPeople = useMemo(
    () => (mapShown ? (unreadOnly ? shown.filter((row) => (row.unread > 0 || !!row.marked) && !row.muted) : shown) : []),
    [mapShown, unreadOnly, shown],
  );
  // The chats of the part shown with messages not read, whatever the search says, for Mark all as
  // read in the menu (lib/read-all.ts): none in the public feed.
  const unreadShown = useMemo(() => toReadIn((show === 'all' ? allRows : everyRow) ?? [], show), [everyRow, allRows, show]);
  // The choice shows once two parts are on, each with its chip even with no chat yet: otherwise,
  // in a space with only SMS so far, leaving the Erevos chats (as Erevos's icon opens them) for All
  // hid the chips, with no way back.
  const publicRooms = !!matrix && Object.values(matrix.rooms).some((room) => isPublicRoom(matrix, room));
  const parts = inboxParts(everyRow ?? [], {
    erevos: erevosOn,
    sms: modules.has('sms'),
    matrix: modules.has('matrix'),
    xmpp: modules.has('xmpp'),
    nostr: modules.has('nostr'),
    feed: !!nostr || publicRooms,
  });
  const networks = parts.filter((part) => part !== 'public');
  thereNow.current = { rows: allThere, parts: networks.map((key) => ({ key, name: SHOW_LABELS[key]() })) };
  // The parts in the order chosen in the Services window, those hidden there left out (lib/service-order.ts):
  // a hidden part's chats still show under All messages. One opened by an icon or the widget shows even so.
  const arranged = arrangeServices(['all', ...parts] as InboxShow[], serviceOrder);
  const tabs: InboxShow[] = [...arranged.shown, ...(show !== 'all' && !arranged.shown.includes(show) ? [show] : [])];
  const mixed = tabs.length > 2;
  // Where New chat goes: on Matrix's part, a Matrix chat (app/matrix.tsx); on XMPP's, an XMPP one
  // (app/xmpp.tsx); on Nostr's, one with another Nostr app (app/nostr-chats.tsx); on the SMS's, a new
  // SMS; otherwise an Erevos chat, or, with Erevos off, the first other part on, a new SMS last. None without chats,
  // and none on the Public part, which has New post instead, for a space with a Nostr key.
  const newChat: Href | 'sms' | null =
    show === 'public' ? null : show === 'matrix' ? '/matrix' : show === 'xmpp' ? '/xmpp' : show === 'nostr' ? '/nostr-chats' : show === 'sms' ? 'sms' : erevosOn ? '/chat?setup=1' : modules.has('matrix') ? '/matrix' : modules.has('xmpp') ? '/xmpp' : modules.has('nostr') ? '/nostr-chats' : modules.has('sms') ? 'sms' : null;
  // New post, on the Public part, for a space with a Nostr key: its public posts are signed with it.
  const newPost = show === 'public' && !!nostr;
  const [writingSms, setWritingSms] = useState(false);
  // The one + of the stack's home: a contact, an SMS, a reminder.
  const [adding, setAdding] = useState(false);
  // The services, for the button under the search and its window (components/services.tsx): each
  // part of the list with its messages not read, and whether its network is connected. Erevos's is
  // its relay; Matrix's its account read with no problem; XMPP's its connection open; Nostr's its
  // inbox's relays read. The SMS and the public feed have none to show.
  const services: Service[] = tabs.map((tab) => ({
    key: tab,
    label: SHOW_LABELS[tab](),
    count: tabUnread((tab === 'all' ? allRows : everyRow) ?? [], tab),
    link: linkOf(tab),
  }));
  function linkOf(tab: InboxShow): Service['link'] {
    // Erevos's relay: a dot while it is ready; none while it is read or when none is set (the line
    // above says so), so the button never says Erevos is offline only because it is still starting.
    if (tab === 'erevos') return relay === 'ready' ? 'on' : null;
    if (tab === 'matrix') return matrix ? (matrixNow().problem ? 'off' : 'on') : null;
    if (tab === 'xmpp') {
      const now = xmppNow();
      return now.online ? 'on' : now.problem ? 'off' : null;
    }
    if (tab === 'nostr') return nostrAccount.reading > 0 ? 'on' : nostrAccount.problem ? 'off' : null;
    return null;
  }
  // Every chat of the part shown read at once, asked first, as each would be opened.
  const readAll = unreadShown.length > 0 ? () => askReadAll(ask, unreadShown, { sms: smsListed.current, onOwnRead: () => reload.current() }, () => reload.current()) : undefined;
  // Names, once there are SMS conversations: they unlock the names of their numbers.
  const hasSmsRows = (everyRow ?? []).some((row) => row.sms !== '');
  // The Public tab (components/public-feed.tsx): the posts of the people the space's Nostr key
  // follows and the messages of its public Matrix rooms, in one list. A search shows the chats it finds, as in every tab.
  const feedShown = show === 'public' && !query.trim();
  const feed = usePublicFeed(!nostrAccount.loaded ? 'loading' : nostr ? 'ready' : 'none', publicRooms, feedShown);
  // Which Matrix rooms are public is learned once, so the Public chip is there with them.
  const matrixAccount = !!matrix;
  useEffect(() => {
    if (matrixAccount) void matrixLearnJoins().catch(() => 0);
  }, [matrixAccount]);

  // Turns the names of SMS numbers on, as under Settings → Phone and SMS → SMS (Android asks first), or off.
  async function toggleNames() {
    const on = !smsShown.current.names;
    if (on && Platform.OS === 'android') {
      const answer = await PermissionsAndroid.request('android.permission.READ_CONTACTS').catch(() => null);
      if (answer !== PermissionsAndroid.RESULTS.GRANTED) {
        ask(t('Not done'), t("Erevos may not read the phone's contacts, so numbers stay as they are."), [{ text: t('OK') }]);
        return;
      }
    }
    const { space: current, key } = currentSpace();
    const link = await SmsLink.open(current, key).catch(() => null);
    if (!link) return;
    await link.setNames(on);
    smsShown.current = { ...smsShown.current, names: on };
    setAgain((n) => n + 1);
  }
  // Messages with what is looked for in them, once it is two letters or more.
  // With a kind of message chosen, every one of that kind is found, words or none (#145 Κ).
  const finding = filtered(findFilter);
  const hits = useMemo(() => findMessages(searched.messages, query.trim().length >= 2 ? query : '', findFilter, Date.now(), finding ? 120 : 50), [searched, query, findFilter, finding]);
  const nameOf = (peer: string) => searched.names.get(peer) ?? shownName({ identity: peer.replace(/^contact:/, ''), name: '' });
  const hitName = (hit: Found) => foundName(hit, nameOf(hit.peer));
  const foundPhotos = useMemo(() => hits.filter((hit) => hit.photo), [hits]);
  const foundLines = useMemo(() => hits.filter((hit) => !hit.photo), [hits]);
  // Notes of Chat with myself with the words looked for (#231), while no filter is chosen: each opens the chat at it.
  const noteHits = useMemo(() => (finding || !erevosOn ? [] : findNotes(notes ?? [], query, 20)), [notes, query, finding, erevosOn]);
  // What the chips choose from: the chats with messages to look through, and who wrote in them.
  const findChats = useMemo(() => {
    const peers = new Set(searched.messages.map((m) => m.peer));
    return [...peers].map((peer) => ({ peer, name: nameOf(peer) })).sort((a, b) => a.name.localeCompare(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searched]);
  const findPeople = useMemo(() => {
    const people = new Set(searched.messages.map(findBy).filter((by) => by !== ''));
    return [...people].map((by) => ({ by, name: nameOf(`contact:${by}`) })).sort((a, b) => a.name.localeCompare(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searched]);
  const filtersShown = messagesOn && !archiveOn && show !== 'public' && (searchFocus || !!query || finding);
  /** The chat after (1) or before (-1) the one in the pane, as the list shows them (components/desk-keys.tsx). */
  const stepChat = (by: 1 | -1) => {
    const inPane = [...faces, ...listed].filter((row): row is InboxRow => !('section' in row) && !!openOf(row));
    const open = paneContact ? inPane.findIndex((row) => !row.sms && !row.network && row.identity === paneContact.contact) : paneRoute ? inPane.findIndex((row) => samePane(paneRouteOf(rowHref(row)), paneRoute)) : -1;
    const next = inPane[stepIn(inPane.length, open, by)];
    if (next) openMarked(next)?.();
  };
  // The frame stays while something is typed or chosen in it; ✕ or Back closes it and clears it.
  const searchShown = messagesOn && (searchOpen || !!query || finding);
  // The search is the chats': it opens over them.
  useEffect(() => {
    if (searchShown) setWallChosen(false);
  }, [searchShown]);
  const closeSearch = () => {
    Keyboard.dismiss();
    setQuery('');
    setFindFilter({});
    setSearchOpen(false);
  };
  // As the password screen comes in front (the home screen stays drawn behind it, #220): what was
  // typed may be a PIN of hidden chats or another space's password, typed wrong.
  const closeAtLock = () => {
    setQuery('');
    setFindFilter((was) => filtersClosed(was, filtered(was)));
    setSearchFocus(false);
    setSearchOpen(false);
    closeDoor();
  };
  // Android's back closes the search first, only while the home screen is in view: a chat opened
  // from a found row goes back as usual (FABLE! π1), and the search has closed behind it by then (#225).
  // To the cards from the list behind them; registered before the search's, so that one goes first.
  const toCards = () => {
    setWallChosen(false);
    setAllChats(false);
    setShow('all');
    setFolder(null);
    setArchiveShown(false);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };
  // A card opened low on the screen goes up, so what is in it is in sight.
  const stackAt = useRef(0);
  const cardShown = (y: number) => {
    const top = stackAt.current + y;
    if (top - listAt.current > listHigh * 0.4) listRef.current?.scrollToOffset({ offset: Math.max(0, top - 8), animated: moving });
  };
  const listOpened = stackChosen && (wallOn || (!stackHere && !searchShown && everyRow?.length !== 0));
  usePanelBack(listOpened, toCards);
  usePanelBack(searchShown, closeSearch);
  const searchLow = usePhoneFlag(searchByThumb) && !clear;
  // Real glass on the phone for the search's button, as the tiles (#173).
  const glassPane = useGlassPane();
  // The search's button: a tap opens its frame; a dot when hidden chats elsewhere have news.
  const searchButton = messagesOn ? (
    <Pressable
      onPress={() => (searchShown ? closeSearch() : setSearchOpen(true))}
      accessibilityRole="button"
      accessibilityLabel={searchShown ? t('Close the search') : t('Search chats')}
      accessibilityState={{ expanded: searchShown }}
      style={({ pressed }) => [styles.searchButton, glassPane, searchShown && { borderColor: withAlpha(colors.primary, 0.7) }, pressed && styles.pressed]}
    >
      <SearchIcon color={searchShown ? colors.primary : colors.text} size={20} />
      {signs.hidden ? <View accessible accessibilityLabel={t('Unread messages elsewhere')} style={[styles.searchDot, styles.searchButtonDot, { backgroundColor: colors.primary, borderColor: colors.surfaceAlt }]} /> : null}
    </Pressable>
  ) : null;

  const relayText = relay === 'no-queue' ? t('Server set · no queue yet') : t('No server yet · tap to set one');
  // The ways out of the space, for the line under the top bar (lib/ways-read.ts); Tor covers others and has no dot.
  const waysRead = useWays(WAYS_EVERY);
  const waysWaiting = waysRead?.waiting ?? 0;
  const waysShown = waysNow(waysRead?.input ?? NO_INPUT, waysWaiting);
  // Clear view's one card (Κ6 4, lib/clear-home.ts): what is wrong, or nothing when all is well.
  const receive = useReceiveReady(clear && receivesAway);
  const problem = clear ? clearProblem({ erevos: erevosOn, relay, ways: waysRead ? waysShown.state : null, waiting: waysWaiting, receive }) : null;
  // With the cards, the Ways show only when something is wrong: not while messages go out, nor before that is known.
  const waysQuiet = relay === 'unknown' || (relay === 'ready' && (!waysRead || ((waysShown.state === 'sends' || waysShown.state === 'starts') && waysWaiting === 0)));
  // Until the ways were read once, no dot: one drawn from nothing would say the relay is off.
  const shownWays = waysRead ? waysShown.ways.filter((way) => way.id !== 'tor') : [];
  // The tiles at the top (#139, #145 Η): not before the first chat, nor while searching or in the archive.
  const tilesOn = !clear && !stackChosen && messagesOn && (everyRow?.length ?? 0) > 0 && !query.trim() && !finding && !archiveOn && show !== 'public';
  // With the tiles there, the Ways are one of them, and the line under the greeting gives way.
  const waysInTiles = tilesOn && relay === 'ready' && shownWays.length > 0;
  // In a word after it, whether messages go, wait or have no way (lib/ways.ts), once read.
  const waysLabel = waysRead ? `${t('Ways')}, ${waysShown.word}, ${waysShown.lead} ${waysShown.waiting}` : t('Ways');

  const servicesShown = mixed || arranged.hidden.length > 0;
  // With a card for each network, the services' button says nothing more: a search field takes its place.
  const searchLine = stackHere && !searchLow && !searchShown && unreadApart(homeCardsOf(listData));
  // «Καλημέρα, Νεκτάριε» (#166): the greeting by the hour with the first word of My name, called; the
  // name on a line of its own, so both stay large (#179, his word on APK 133).
  const calledName = greetedName(myName, lang());
  const greetingLine = calledName ? t('{greeting},\n{name}', { greeting: t(greeting(new Date(now).getHours())), name: calledName }) : t(greeting(new Date(now).getHours()));
  // The bar at the top, with the name and its buttons, stays where it is while the list scrolls (#12).
  // One accent only (#182): the lock in the tile colour nearest the accent, not a second one.
  const lockTint = accentTint(colors.primary);
  const lockTile = (
    <ShortcutTile
      label={lock.passwordLock ? t('Lock now') : t('Lock and second password')}
      tint={lockTint}
      onPress={() => (lock.passwordLock ? lock.lockNow() : router.push('/security'))}
      // Held down, the panic button at once (#10): found fast in an emergency, never pressed by a tap.
      onLongPress={() => router.push('/panic')}
      hint={t('Hold down for the panic button')}
      dot={lock.passwordLock && signs.spaces ? { color: colors.primary, ring: colors.background, label: t('Unread messages elsewhere') } : null}
    >
      <LockSign tint={lockTint} />
    </ShortcutTile>
  );
  const menuButton = (
    <IconButton label={t('Menu')} onPress={() => setMenu(true)}>
      <MoreIcon color={colors.text} />
    </IconButton>
  );
  // Held down, New chat (or Clear view's Write) asks for the PIN of hidden chats, which are Erevos's
  // own: only a buzz, nothing seen, so nothing tells that there are any.
  const askDoor = () => {
    if (!moduleOn('erevos')) return;
    try {
      Vibration.vibrate(DOOR_BUZZ);
    } catch {
      // A phone without a vibrator: nothing to feel.
    }
    setDoor(true);
  };
  // Who what is not read came from, newest first, for Clear view's line (Κ3).
  const newsFrom = useMemo(
    () => (allRows ?? []).filter((row) => row.unread > 0 && !row.muted).sort((a, b) => b.at - a.at).map((row) => shownName(row)),
    [allRows],
  );
  // The stack's top: the greeting in one line, with the day under it; over the list behind it, what the list is.
  const stackTop = (
    <View style={[styles.topBar, styles.stackTop]}>
      {listOpened ? (
        <IconButton label={t('Back')} onPress={toCards}>
          <BackIcon color={colors.text} />
        </IconButton>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        {listOpened ? (
          <Text variant="title" numberOfLines={1} accessibilityRole="header">
            {wallOn ? t('Wall') : show !== 'all' ? SHOW_LABELS[show]() : t('All chats')}
          </Text>
        ) : (
          <>
            <GradientWords words={greetingLine.replace('\n', ' ')} size={wide ? 30 : 26} />
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {dayWords(now)}
            </Text>
          </>
        )}
      </View>
      <View style={styles.tools}>
        {servicesShown || searchLow || searchLine ? null : searchButton}
        {lockTile}
        {menuButton}
      </View>
    </View>
  );
  const viewSwitch = (
    <View style={styles.homeView}>
      <Segments<'list' | 'map' | 'wall'>
        items={[
          { key: 'list' as const, label: hasWall ? t('Chats') : t('List'), count: wallOn ? tabUnread(allRows ?? [], 'all') : 0 },
          ...(messagesOn && !clear ? [{ key: 'map' as const, label: t('Map') }] : []),
          ...(hasWall ? [{ key: 'wall' as const, label: t('Wall'), count: wallOn ? 0 : wallFresh }] : []),
        ]}
        current={wallOn ? 'wall' : clear || look.homeView === 'stack' ? 'list' : look.homeView}
        onPick={(view) => {
          setWallChosen(view === 'wall');
          if (view !== 'wall' && !clear) void setLook({ homeView: view });
        }}
      />
    </View>
  );
  const topBar = clear ? (
    <>
    {erevosOn ? <LiveIsland /> : null}
    <ClearHomeTop
      news={tabUnread(allRows ?? [], 'all')}
      from={newsFrom}
      onWrite={newChat ? () => (newChat === 'sms' ? setWritingSms(true) : router.push(newChat)) : null}
      onWriteLong={newChat ? askDoor : undefined}
      writeHold={DOOR_HOLD}
      onSearch={messagesOn ? () => (searchShown ? closeSearch() : setSearchOpen(true)) : null}
      searching={searchShown}
      // In the plate, on the name's line (Κ6 1); Remind me, Invite and what ⋯ held are in «Others».
      lock={{
        label: lock.passwordLock ? t('Lock now') : t('Lock and second password'),
        hint: t('Hold down for the panic button'),
        onPress: () => (lock.passwordLock ? lock.lockNow() : router.push('/security')),
        onLongPress: () => router.push('/panic'),
        dot: lock.passwordLock && signs.spaces ? t('Unread messages elsewhere') : null,
      }}
    />
    {hasWall ? viewSwitch : null}
    </>
  ) : stackChosen ? (
    <>
    {erevosOn ? <LiveIsland /> : null}
    {stackTop}
    <ClearOffer />
    </>
  ) : (
    <>
    {erevosOn ? <LiveIsland /> : null}
    <View style={styles.topBar}>
      {/* A greeting by the hour and what it is (#139); Phone, Contacts and the Collection are in the bar at the foot. */}
      <View style={[styles.brand, { flex: 1, minWidth: 0 }]}>
        {/* As wide as the bar leaves it, so a long greeting is fitted to that room (#145 Η). */}
        <View style={{ flex: 1, minWidth: 0 }}>
          <GradientWords words={greetingLine} size={wide ? 46 : 38} lines={2} />
        </View>
      </View>
      <View style={styles.tools}>
        {/* With no services button to stand beside, the search's button is here (#157). */}
        {servicesShown || searchLow ? null : searchButton}
        {lockTile}
        {menuButton}
      </View>
    </View>
    {/* The chats, as a list or the People map (his card 12-12), or the wall (his card 01-02): the chats
        start as Appearance says, and a change here is kept there. */}
    {messagesOn || hasWall ? viewSwitch : null}
    <ClearOffer />
    </>
  );

  // Archived, Spam and Trash at the end of the faces' strip (#205), where the faces show; else in their own row.
  const facesShown = facesOn && (everyRow?.length ?? 0) > 0;
  // A moment after home shows, as the map or as the list, the lines at its top (Unread and Ways, the
  // pinned faces) move up out of sight by themselves, so more of the map or the chats fits (his word
  // 12-13): as a scroll of the list, so a pull down brings them back. Once each time home shows them,
  // and not if the list was touched first, nor when it is already past them. Not in Clear view, nor
  // with a screen reader on (the screen would move under its finger).
  const listRef = useRef<FlatList<InboxRow | PublicItem | Section>>(null);
  const [topEnds, setTopEnds] = useState(0);
  const [listHigh, setListHigh] = useState(0);
  const listAt = useRef(0);
  const listTouched = useRef(false);
  const reader = useScreenReader();
  const topHides = !clear && !reader && (tilesOn || facesShown);
  const mapHasPeople = mapShown && mapPeople.length > 0;
  // Where the top lines end, as last measured: read when the time comes, so that a time that began
  // before they were measured (home just unlocked, its rows still loading) still knows it (#219).
  const topEndsNow = useRef(0);
  topEndsNow.current = topEnds;
  // The time came before the top lines were measured: they go up as soon as they are.
  const hideOwed = useRef(false);
  const hideTop = useCallback(() => {
    const ends = topEndsNow.current;
    if (listTouched.current) return;
    if (ends <= 0) {
      hideOwed.current = true;
      return;
    }
    if (listAt.current >= ends - 1) return;
    listRef.current?.scrollToOffset({ offset: ends, animated: moving });
  }, [moving]);
  useEffect(() => {
    if (!topHides) return;
    listTouched.current = false;
    hideOwed.current = false;
    const settle = setTimeout(hideTop, TOP_HIDES_AFTER);
    return () => {
      clearTimeout(settle);
      hideOwed.current = false;
    };
    // A card growing does not start the time again: where the lines end is read when it comes.
  }, [topHides, mapHasPeople, show, hideTop]);
  useEffect(() => {
    if (!hideOwed.current || topEnds <= 0 || listHigh <= 0) return;
    // A moment for the list to take its room (topHidesRoom) before it goes up that far. Still owed
    // until that moment has passed: lines measured again meanwhile (a card, the faces loading) only
    // begin the moment again, and never lose it.
    const soon = setTimeout(() => {
      hideOwed.current = false;
      hideTop();
    }, 60);
    return () => clearTimeout(soon);
  }, [topEnds, listHigh, hideTop]);
  // The list always has room to go up that far, however few its chats (topHidesRoom): else it would
  // stop short, with the faces cut in half.
  const topRoom = topHides && topEnds > 0 && listHigh > 0 ? topHidesRoom(listHigh, topEnds) : null;
  // The folder's name is its line «Trash · {n}» without the number: one text, said the same way in every language.
  const folderEnd = (kind: FacesEnd['kind'], label: (n: number) => string, count: number, onPress: () => void): FacesEnd => ({
    kind,
    label: label(count),
    name: label(count).replace(` · ${count}`, ''),
    count,
    onPress,
  });
  const folderEnds: FacesEnd[] = [
    ...(archivedRows.length ? [folderEnd('archived', (n) => t('Archived · {n}', { n }), archivedRows.length, () => setArchiveShown(true))] : []),
    ...(folders.spam ? [folderEnd('spam', (n) => t('Spam · {n}', { n }), folders.spam, () => router.push('/sms-folder?folder=spam'))] : []),
    ...(folders.trash ? [folderEnd('trash', (n) => t('Trash · {n}', { n }), folders.trash, () => router.push('/sms-folder?folder=trash'))] : []),
  ];

  // What the strips under it are (#204, his notes on APK 136): under the services, just over the
  // strips it names (FABLE! ν2), no longer under the greeting.
  const summaryLine = stackChosen ? null : (
    <Text variant="caption" tone="muted" numberOfLines={mapShown ? 2 : 1} style={{ marginBottom: -space.xs }}>
      {mapShown ? t('The nearer someone is, the more lately you spoke') : t('Your summary for today')}
    </Text>
  );

  // The services: one button, which opens them all in a window (components/services.tsx), so
  // however many there are, the list starts at once under it. It stays under the top bar while the
  // list scrolls, so another part is a tap away from anywhere in it.
  const servicesBar = servicesShown ? (
    <Services
      services={services}
      hidden={arranged.hidden.map((key) => ({ key, label: SHOW_LABELS[key]() }))}
      plain={clear}
      current={show}
      onPick={(key) => setShow(key as InboxShow)}
      onAdd={() => router.push('/modules')}
      onReadAll={readAll}
      onMove={(key, by) => void moveService(tabs, key, by)}
      start={start}
      onStart={(key) => void startOn(key)}
      onHide={(key, hide) => {
        void hideService(key, hide);
        if (hide && show === key) setShow('all');
      }}
    />
  ) : null;

  // The search and the Ways stay under the top bar with the services while the list scrolls (as
  // the services do): a search or another way out is a tap away from anywhere in the list.
  const outingsShown = useOutingsShown();
  // A chat swiped to the right is marked read only once its Undo has gone (#145 Θ1, ρ1): reading it
  // is what opening it does (the other side may be told, timed messages start), so it can be taken
  // back until then. One swiped again while it waits is left as it is.
  const readLater = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  // Held down, what a swipe to the right does (#148): read, or not read, or nothing.
  function readMarkOf(item: InboxRow): { label: string; run: () => void } | null {
    if (!listPlace || item.invited) return null;
    if (toRead([item]).length > 0) return { label: t('Mark as read'), run: () => swipeRead(item) };
    if (item.marked) return { label: t('Mark as read'), run: () => markEach(item, false) };
    // A person's row (#245) marks their chats that keep marks; an SMS conversation keeps none (FABLE! f2).
    if ((item.sms && !item.person) || item.locked || (item.person && item.person.rows.every((part) => part.sms))) return null;
    return { label: t('Mark as not read'), run: () => markEach(item, true) };
  }

  /** Marks a row not read by hand, or no longer: one person's row (#245), each of their chats. */
  function markEach(item: InboxRow, on: boolean) {
    if (!listPlace) return;
    const place = listPlace;
    for (const part of partsOf(item)) if (!part.sms) void markUnread(place, part.identity, on, on ? item.at : undefined).catch(() => undefined);
  }

  function swipeRead(item: InboxRow) {
    const key = item.identity;
    if (readLater.current.has(key)) return;
    const go = setTimeout(() => {
      readLater.current.delete(key);
      void readRows([item], { sms: smsListed.current, onOwnRead: () => reload.current() }).then(
        () => reload.current(),
        () => undefined,
      );
    }, UNDO_SHOWS * 1000);
    readLater.current.set(key, go);
    offerUndo({
      text: t('Marked read in a moment, as if you opened it.'),
      undo: () => {
        clearTimeout(go);
        readLater.current.delete(key);
      },
    });
  }

  // What a row's tap, hold and swipes do, as the list is now: HomeChatRow reads them as they
  // happen, so its closures never hold it back from staying as it is.
  const rowActs = useRef<RowActs>(null!);
  rowActs.current = {
    open: (row) => openOf(row),
    openMarked: (row) => openMarked(row),
    smsLong: (row) => setTarget({ address: row.sms!, name: shownName(row), at: row.at, folder: archiveOn ? 'archived' : 'list' }),
    chatLong: (row) => setChatTarget(row),
    mute: (row) => listPlace && muteRow(row, listPlace, 'space', () => reload.current()),
    archive: (row) => listPlace && archiveSwiped(listPlace, row),
    read: (row) => swipeRead(row),
    unread: (row, on) => markEach(row, on),
  };

  // The search's frame (#157), floating open under its button, or by the thumb where the owner
  // chose it so (lib/search-place.ts): the field, the filters, and the list shows what is found. In
  // a browser the keyboard leaving any of its controls is said here too (it bubbles): asked again then.
  const searchFrameShown = (
    <View ref={searchFrame} style={styles.searchFrame} onBlur={searchLeft}>
        <View style={styles.search}>
          <SearchIcon color={colors.textFaint} />
          <TextInput
            ref={searchInput}
            autoFocus
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => {
              press();
              void searchSubmitted();
            }}
            placeholder={t('Search chats')}
            placeholderTextColor={colors.textFaint}
            style={styles.searchInput}
            autoCorrect={false}
            returnKeyType="search"
            onFocus={() => {
              searchField.current = true;
              setSearchFocus(true);
            }}
            onBlur={() => {
              searchField.current = false;
              searchLeft();
            }}
          />
          <Pressable onPress={closeSearch} accessibilityRole="button" accessibilityLabel={t('Close the search')} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
            <CloseIcon color={colors.textMuted} size={16} />
          </Pressable>
        </View>
        {filtersShown ? <SearchFilters filter={findFilter} onChange={setFindFilter} chats={findChats} people={findPeople} onChoosing={searchChose} /> : null}
        </View>
  );

  const pinned = messagesOn || erevosOn ? (
    <View style={styles.pinned}>
      {/* The search's frame (#157), here or by the thumb (lib/search-place.ts). */}
      {searchShown && !searchLow ? searchFrameShown : null}
      {/* The relay is Erevos's own (lib/modules.ts). */}
      {/* Invite went down beside Remind me and Add a contact (#157): with the Ways in the tiles, no line. */}
      {erevosOn && !clear && !(relay === 'ready' && waysInTiles) && !(stackChosen && waysQuiet) ? (
        <View style={styles.statusRow}>
          {/* With a relay, the line is the Ways (app/ways.tsx): a dot for each way out, full when it
              works, faint when it is on but reaches no one, a ring when it is off; in a word, whether
              messages go, wait or have no way; and how many of the space's own messages wait to go.
              Before, it says what the relay still needs. */}
          {relay === 'ready' ? (
            // With the tiles there, the Ways are one of them, and this line gives way (#145 Η).
            waysInTiles ? null : (
            <Pressable
              onPress={() => router.push('/ways')}
              accessibilityRole="button"
              accessibilityLabel={waysLabel}
              style={({ pressed }) => [styles.status, styles.statusWraps, pressed && styles.pressed]}
            >
              {/* In two parts, each kept together: where the line is too long for the screen (a narrow one, large
                  letters, a long word), what waits goes under the word, with the chevron, never past the edge. */}
              <View style={styles.statusPart}>
                <View style={styles.wayDots}>
                  {shownWays.map((way) => {
                    const hue = HUES[way.id][scheme === 'dark' ? 1 : 0];
                    return (
                      <View
                        key={way.id}
                        style={[styles.dot, way.look === 'off' ? { borderWidth: 1.5, borderColor: colors.textFaint, borderStyle: 'dashed' } : { backgroundColor: way.look === 'up' ? hue : withAlpha(hue, 0.35) }]}
                      />
                    );
                  })}
                </View>
                <Text variant="caption" tone="muted" style={styles.statusText}>
                  {t('Ways')}
                </Text>
                {waysRead ? (
                  <Text variant="caption" color={stateColor(waysShown.state, colors)} style={[styles.statusText, fontStyle('600')]}>
                    {`· ${waysShown.word}`}
                  </Text>
                ) : null}
                {waysWaiting > 0 ? null : <ChevronIcon color={colors.textFaint} size={12} />}
              </View>
              {waysWaiting > 0 ? (
                <View style={styles.statusPart}>
                  <Text variant="caption" color={colors.warning} style={[styles.statusText, fontStyle('600')]}>
                    {plural(waysWaiting, '· {n} waits to go', '· {n} wait to go')}
                  </Text>
                  <ChevronIcon color={colors.textFaint} size={12} />
                </View>
              ) : null}
            </Pressable>
            )
          ) : relay === 'unknown' ? (
            // Not read yet: the line's place is kept, and it says nothing it does not know.
            <View style={[styles.status, styles.statusUnknown]} accessible={false} importantForAccessibility="no-hide-descendants">
              <Text variant="caption" style={styles.statusText}>
                {' '}
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push('/chat?setup=1')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.status, pressed && styles.pressed]}
            >
              <View style={[styles.dot, { backgroundColor: relay === 'no-queue' ? colors.warning : colors.textFaint }]} />
              <Text variant="caption" tone="muted" style={styles.statusText}>
                {relayText}
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}
      {/* The VPN of the app is down (#218): what waits, and the way back. */}
      <VpnBanner />
      {/* A voice message that plays on after its chat was left. */}
      <VoiceBar />
      {/* What goes out now, once the server has been out of reach a while, and when it is back (#89). */}
      {erevosOn && relay === 'ready' ? <GoesBanner input={waysRead?.input ?? null} /> : null}
      {/* No backup for two weeks (#132): once, until Not now or a backup. Not on a linked device. */}
      <DamagedBanner />
      {linkedRole() !== 'linked' ? <BackupBanner /> : null}
    </View>
  ) : null;

  const header = (
    <View style={styles.headerBlock}>
      {clear ? null : summaryLine}
      {/* What is not read and the Ways, then the pinned chats as faces (#139, #159). */}
      {/* Not before the first chat: the first home says what to do then. */}
      {tilesOn || facesShown ? (
        // Where these end is where the list goes up to a moment after home shows (TOP_HIDES_AFTER).
        <View style={styles.headerBlockTop} onLayout={(event) => setTopEnds(Math.round(event.nativeEvent.layout.y + event.nativeEvent.layout.height))}>
      {tilesOn ? (
        <Rise index={0} on={rise}>
          <SummaryCards
            rows={shown}
            unreadOnly={unreadOnly}
            onUnread={() => setUnreadOnly(!unreadOnly)}
            ways={relay === 'ready' ? shownWays : []}
            waiting={waysWaiting}
          />
        </Rise>
      ) : null}
      {facesShown ? (
        <Rise index={1} on={rise}>
          <PinnedFaces
            rows={faces}
            online={allOnline}
            myself={erevosOn && notes !== null}
            onOpen={openMarked}
            onLong={(row) => (row.sms && !row.person ? setTarget({ address: row.sms, name: shownName(row), at: row.at, folder: 'list' }) : setChatTarget(row))}
            ends={clear ? [] : folderEnds}
          />
        </Rise>
      ) : null}
      {/* Where the pinned end and the others begin. */}
      {facesShown && listed.length > 0 && !clear ? <View style={{ height: StyleSheet.hairlineWidth, marginHorizontal: space.sm, backgroundColor: colors.border }} /> : null}
        </View>
      ) : null}
      {/* A free place LPHL's server let go and cannot give again now: why, above the chats (the first home says it with none). */}
      {erevosOn && listed.length > 0 && (server.kind === 'refused' || server.kind === 'failed') ? <NoPlaceCard server={server} /> : null}
      {hasSmsRows && !smsMirrored() && show === 'sms' ? (
        <Row wrap>
          <Chip label={t('Names')} selected={smsShown.current.names} onPress={() => void toggleNames()} />
        </Row>
      ) : null}
      {feedShown ? feed.intro : null}
      {archiveOn ? (
        <Text variant="caption" tone="muted">
          {t('Chats you archived. One comes back to the list when a new message comes from them. Hold one down for more.')}
        </Text>
      ) : null}
      {!clear && !facesShown && !stackHere && (archivedRows.length + folders.spam + folders.trash > 0 || archiveOn) ? (
        <Row wrap>
          {/* What is archived, every chat's of the part shown, in place of the list until tapped again. */}
          {archivedRows.length || archiveOn ? <Chip label={t('Archived · {n}', { n: archivedRows.length })} selected={archiveOn} onPress={() => setArchiveShown(!archiveOn)} /> : null}
          {folders.spam ? <Chip label={t('Spam · {n}', { n: folders.spam })} onPress={() => router.push('/sms-folder?folder=spam')} /> : null}
          {folders.trash ? <Chip label={t('Trash · {n}', { n: folders.trash })} onPress={() => router.push('/sms-folder?folder=trash')} /> : null}
        </Row>
      ) : null}
      {/* Whether this phone is ready to receive with Erevos closed (components/receive-ready.tsx), where a module on receives in
          the background, above the chats: the first home, with none yet, names what is missing itself. */}
      {receivesAway && !clear && listed.length > 0 && !query.trim() && !archiveOn && (show === 'all' || show === 'erevos') ? <ReceiveReadyLine served={!erevosOn || relay === 'ready'} /> : null}
      {/* A new Erevos, then Chat with myself, stay first, whatever comes in, but for one network alone and a search. */}
      {release && !query.trim() && !archiveOn && (show === 'all' || show === 'erevos') ? <ReleaseRow release={release} /> : null}
      {updated && !release && !query.trim() && !archiveOn && (show === 'all' || show === 'erevos') ? <UpdatedRow version={updated} onOpen={() => updatedSeen(true)} onClose={() => updatedSeen(false)} /> : null}
      {erevosOn && notes !== null && !query.trim() && !archiveOn && (show === 'erevos' || (show === 'all' && (everyRow?.length ?? 0) === 0)) ? <MyselfRow notes={notes} /> : null}
    </View>
  );

  // What the cards of the stack show from (components/home-card-kinds.tsx).
  const world =
    stackHere && everyRow
      ? {
          rows: allThere,
          live: everyRow,
          list: allRows ?? everyRow,
          parts: networks,
          partName: (part: string) => SHOW_LABELS[showOf(part)](),
          notes,
          now,
          online: allOnline,
          onOpen: (row: InboxRow) => (openMarked(row) ?? (() => router.push(rowHref(row) as Href)))(),
          onHold: (row: InboxRow) => (row.sms && !row.person ? setTarget({ address: row.sms, name: shownName(row), at: row.at, folder: 'list' }) : row.invited ? undefined : setChatTarget(row)),
          // Answered from its card, it is read at once; else with the Undo of a swipe.
          onRead: (row: InboxRow, answered?: boolean) => {
            if (!answered && toRead([row]).length > 0) swipeRead(row);
            else if (answered) void readRows(toRead([row]), { sms: smsListed.current, onOwnRead: () => reload.current() }).then(() => reload.current(), () => undefined);
            if (row.marked) markEach(row, false);
          },
          onWall: () => setWallChosen(true),
          onList: (at: { show?: InboxShow; folder?: number }) => {
            if (at.show) setShow(at.show);
            if (at.folder !== undefined) setFolder(at.folder);
            setAllChats(true);
            listRef.current?.scrollToOffset({ offset: 0, animated: false });
          },
        }
      : null;

  // The list ends above the keyboard while the search is typed in, and New chat floats above it.
  return (
    <View style={styles.split}>
    {split ? <SideRail current="messages" unread={tabUnread(allRows ?? [], 'all')} onAgain={listOpened ? toCards : undefined} /> : null}
    <View style={split ? [styles.splitList, { width: shownListWidth }] : styles.splitWhole}>
    <KeyboardPaddedView inset={insets.bottom} style={styles.container}>
      {walled && moving ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: veil }]} /> : null}
      {/* A swipe to the side goes to the chip beside (All messages, SMS, Erevos, Matrix, XMPP, Public, Nostr), on the rows too:
          an SMS conversation is archived or deleted by holding it down. */}
      <View style={[styles.list, styles.fixedBar]}>
        {topBar}
        {wallOn ? null : clear ? (
          <>
            {/* Clear view (Κ6 3, 4): one card only when something is wrong, then one row: Services and Trash. */}
            {problem && !query.trim() && !archiveOn ? (
              <View style={styles.fixedServices}>
                <ClearProblemCard problem={problem} />
              </View>
            ) : null}
            {servicesBar || archivedRows.length + folders.spam + folders.trash > 0 || archiveOn ? (
              <View style={[styles.fixedServices, styles.clearRow]}>
                {servicesBar ? <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>{servicesBar}</View> : null}
                {archivedRows.length || archiveOn ? <ClearRowButton label={t('Archived · {n}', { n: archivedRows.length })} selected={archiveOn} onPress={() => setArchiveShown(!archiveOn)} /> : null}
                {folders.spam ? <ClearRowButton label={t('Spam · {n}', { n: folders.spam })} onPress={() => router.push('/sms-folder?folder=spam')} /> : null}
                {folders.trash ? <ClearRowButton bin label={t('Trash · {n}', { n: folders.trash })} onPress={() => router.push('/sms-folder?folder=trash')} /> : null}
              </View>
            ) : null}
          </>
        ) : searchLine ? (
          <View style={styles.fixedServices}>
            <Pressable onPress={() => setSearchOpen(true)} accessibilityRole="button" accessibilityLabel={t('Search chats')} style={({ pressed }) => [styles.search, pressed && styles.pressed]}>
              <SearchIcon color={colors.textFaint} />
              <Text color={colors.textFaint} numberOfLines={1} style={{ flex: 1 }}>
                {t('Search chats')}
              </Text>
              {signs.hidden ? <View accessible accessibilityLabel={t('Unread messages elsewhere')} style={[styles.searchDot, { backgroundColor: colors.primary, borderColor: colors.surfaceAlt }]} /> : null}
            </Pressable>
          </View>
        ) : servicesBar ? (
          <View style={[styles.fixedServices, styles.servicesRow]}>
            <View style={{ flex: 1, minWidth: 0 }}>{servicesBar}</View>
            {searchLow ? null : searchButton}
          </View>
        ) : null}
        {stackHere ? null : <>{chipsOn ? <FolderChips data={listData} current={folderOn} unreadIn={folderUnread} onPick={setFolder} onEdit={setFolderEdit} /> : null}</>}
        {pinned}
        {/* The outings going on and the invites, always in sight above the chats while they last (#125). */}
        {erevosOn && !query.trim() && !archiveOn ? <OutingRows {...outingsShown} /> : null}
      </View>
      {wallOn ? (
        <Wall style={{ flex: 1 }} contentStyle={[styles.list, { paddingBottom: insets.bottom + barRoom + 40 }]} onScroll={moving && walled ? onListScroll : undefined} />
      ) : (
      <SwipeTabs tabs={mixed && !stackHere ? tabs : []} current={show} onChange={setShow}>
        <FlatList<InboxRow | PublicItem | Section>
          ref={listRef}
          // The Public tab's posts are rows of the same list, so the search above them stays as it is.
          data={feedShown ? feed.items : stackHere || (mapShown && mapPeople.length > 0) ? [] : listed}
          // Android's clipping of rows off the screen closed Erevos on Fabric (a row added twice).
          removeClippedSubviews={false}
          // Rows are made in small batches as the list moves, so a fast scroll over many chats (all the
          // services) leaves the screen time to draw between them.
          initialNumToRender={12}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={32}
          windowSize={11}
          keyExtractor={(item) => (isSection(item) ? `section:${item.section}` : isPublicItem(item) ? item.id : item.identity)}
          ListHeaderComponent={
            stackHere ? (
              <>
                {header}
                {world && listData && listPlace ? (
                  <View onLayout={(event) => void (stackAt.current = event.nativeEvent.layout.y)}>
                    <HomeStack world={world} data={listData} place={listPlace} onShown={cardShown} />
                  </View>
                ) : null}
              </>
            ) : mapShown && mapPeople.length > 0 ? (
              <>
                {header}
                <PeopleMap rows={mapPeople} now={now} online={allOnline} picked={mapPicked} onPick={setMapPicked} onOpen={openMarked} onLong={(row) => (row.sms && !row.person ? setTarget({ address: row.sms, name: shownName(row), at: row.at, folder: 'list' }) : setChatTarget(row))} onList={() => void setLook({ homeView: 'list' })} />
              </>
            ) : (
              header
            )
          }
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + barRoom + 120 }, topRoom]}
          onScrollBeginDrag={() => {
            listTouched.current = true;
            shutSwipedRow();
          }}
          onScroll={(event) => {
            listAt.current = event.nativeEvent.contentOffset.y;
            if (moving && walled) onListScroll(event);
          }}
          onLayout={(event) => setListHigh(Math.round(event.nativeEvent.layout.height))}
          scrollEventThrottle={32}
          renderItem={({ item, index }) =>
            isSection(item) ? (
              item.section === 'unread' ? (
                <ListSection title={clear ? t('New') : t('Unread · {n}', { n: tabUnread(unpinned, 'all') })} action={readAll ? t('Mark all as read') : undefined} onAction={readAll} />
              ) : item.section === 'today' ? (
                <ListSection title={t('Today')} />
              ) : item.section === 'week' ? (
                <ListSection title={t('This week')} />
              ) : item.section === 'older' ? (
                <ListSection title={t('Older')} />
              ) : (
                <ListSection title={t('Recent')} />
              )
            ) : isPublicItem(item) ? (
              feed.render(item)
            ) : (
              // Drawn again only when what it shows changes: what a tap or a swipe does is
              // read as it happens (rowActs), so the list's other changes leave the rows as they are.
              <HomeChatRow
                row={item}
                kind={item.sms && !item.person ? 'sms' : item.invited || item.locked || !listPlace || item.person?.rows.every((part) => part.sms) ? 'plain' : 'swipe'}
                now={now}
                online={allOnline.has(item.identity)}
                archived={archiveOn}
                place={listPlace}
                split={split}
                rise={rise && index < 9}
                index={index}
                acts={rowActs}
              />
            )
          }
          extraData={feedShown ? feed.extra : allOnline}
          refreshControl={feed.refreshControl}
          onEndReached={feed.more}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            feedShown ? (feed.empty ?? undefined) : stackHere ? undefined : mapShown && mapPeople.length > 0 ? undefined : everyRow === null || hits.length > 0 || noteHits.length > 0 || (findFilter.kind && !query.trim()) ? undefined : archiveOn && !query ? (
              <Text tone="muted" style={styles.emptyText}>
                {t('Nothing archived.')}
              </Text>
            ) : query ? (
              <Text tone="muted" style={styles.emptyText}>
                {t('No chat has “{query}” in it.', { query: query.trim() })}
              </Text>
            ) : shown.length > 0 ? (
              // Chats there are, but none in the list: all read while Unread is on, or all pinned above (#139).
              <Text tone="muted" style={styles.emptyText}>
                {unreadOnly ? t('All read. Tap Unread again to see every chat.') : t('All your chats are pinned, above.')}
              </Text>
            ) : show === 'matrix' ? (
              <Text tone="muted" style={styles.emptyText}>
                {t('No Matrix chats yet.')}
              </Text>
            ) : show === 'xmpp' ? (
              <Text tone="muted" style={styles.emptyText}>
                {t('No XMPP chats yet.')}
              </Text>
            ) : show === 'nostr' ? (
              <Text tone="muted" style={styles.emptyText}>
                {t('No Nostr chats yet.')}
              </Text>
            ) : show === 'sms' ? (
              // The SMS chip shows while the SMS are on, also before Erevos is the SMS app, which
              // alone may read them: Settings → Phone and SMS → SMS makes it that.
              smsStatus()?.isDefault ? (
                <Text tone="muted" style={styles.emptyText}>
                  {t('No SMS yet.')}
                </Text>
              ) : (
                <View style={styles.empty}>
                  <Text tone="muted" style={styles.emptyText}>
                    {t('Erevos is not the SMS app')}
                  </Text>
                  <Button title={t('Make Erevos the SMS app')} compact onPress={() => router.push('/sms-settings')} />
                </View>
              )
            ) : !messagesOn ? (
              // The Phone alone (lib/modules.ts): no chats, nor SMS, to list.
              <View style={styles.empty}>
                <Logo size={64} />
                <Text variant="heading" style={styles.emptyText}>
                  {t('Only the Phone is on')}
                </Text>
                <Text tone="muted" style={styles.emptyText}>
                  {t('Erevos shows no chats, as no part with messages is on. More parts can be turned on in Settings → General → Modules.')}
                </Text>
                <Row wrap style={{ justifyContent: 'center' }}>
                  <Button title={t('Phone')} compact onPress={() => router.push('/phone')} />
                  <Button title={t('Modules')} kind="secondary" compact onPress={() => router.push('/modules')} />
                </Row>
              </View>
            ) : (
              erevosOn && linkedRole() !== 'linked' ? (
                // Ready, with the first person to add (components/first-home.tsx).
                <FirstHome />
              ) : (
                // No chats (#145 Θ6): the logo in a soft halo, and the first step one tap away.
                <View style={styles.empty}>
                  <Halo size={72}>
                    <Logo size={64} />
                  </Halo>
                  <Text variant="heading" style={styles.emptyText}>
                    {t('No chats yet')}
                  </Text>
                  {erevosOn ? (
                    <Text tone="muted" style={styles.emptyText}>
                      {t("No account and no phone number. Share your contact link or QR code, or add someone else's, to start a chat.")}
                    </Text>
                  ) : null}
                  {erevosOn && newChat && newChat !== 'sms' ? <Button title={t('Add a contact')} compact onPress={() => router.push(newChat)} /> : null}
                </View>
              )
            )
          }
          ListFooterComponent={
            feedShown ? (feed.footer ?? undefined) : hits.length > 0 || noteHits.length > 0 ? (
              <View style={styles.found}>
                {noteHits.length > 0 ? (
                  <Text variant="overline" tone="muted">
                    {t('Notes')}
                  </Text>
                ) : null}
                {noteHits.map((hit) => (
                  <FoundRow
                    key={`note|${hit.id}`}
                    name={hit.folder ? `${t('Chat with myself')} · ${hit.folder}` : t('Chat with myself')}
                    line={hit.line}
                    at={hit.at}
                    now={now}
                    query={query}
                    onPress={() => router.push(`/myself?show=${hit.id}`)}
                  />
                ))}
                {foundLines.length > 0 ? (
                  <Text variant="overline" tone="muted" style={noteHits.length > 0 ? { marginTop: space.md } : null}>
                    {t('Messages')}
                  </Text>
                ) : null}
                {foundLines.map((hit) => (
                  <FoundRow
                    key={`${hit.peer}|${hit.tag}`}
                    name={hitName(hit)}
                    line={hit.line}
                    at={hit.at}
                    now={now}
                    query={query}
                    onPress={() => router.push(foundAt(hit))}
                  />
                ))}
                {foundPhotos.length > 0 ? (
                  <Text variant="overline" tone="muted" style={foundLines.length > 0 ? { marginTop: space.md } : null}>
                    {t('Photos')}
                  </Text>
                ) : null}
                {foundPhotos.length > 0 ? <FoundPhotos key={`${query.trim()}|${JSON.stringify(findFilter)}`} hits={foundPhotos} now={now} nameOf={hitName} onOpen={(hit) => router.push(foundAt(hit))} /> : null}
              </View>
            ) : finding && (!!findFilter.kind || query.trim().length >= 2) ? (
              <Text tone="muted" style={styles.emptyText}>
                {t('Nothing found with these filters.')}
              </Text>
            ) : finding ? (
              // A chat, a person or a time alone finds nothing yet: it narrows words or a kind.
              <Text tone="muted" style={styles.emptyText}>
                {t('Type what to find, or choose Photos, Links, Voice messages or Files.')}
              </Text>
            ) : undefined
          }
        />
      </SwipeTabs>
      )}
      {/* Remind me, named where there is room for it beside New chat: Remind me only with Erevos, as it
          goes in Chat with myself, and New chat with any part that has chats (lib/modules.ts). */}
      {/* Clear view has Write at its top instead (Κ3). */}
      {wallOn ? null : stackChosen && newChat && !newPost && !(searchLow && searchShown) ? (
        <View style={[styles.fabs, !split && styles.fabsCentred, { bottom: insets.bottom + barRoom + space.sm }, styles.fabsEnd]}>
          {searchLow ? searchButton : null}
          <Pressable
            onPress={() => setAdding(true)}
            onLongPress={askDoor}
            delayLongPress={DOOR_HOLD}
            accessibilityRole="button"
            accessibilityLabel={t('Add')}
            style={({ pressed }) => [styles.fab, styles.addRound, shape.glow && { boxShadow: `0px 0px 18px ${withAlpha(colors.primary, 0.6)}` }, pressed && styles.fabPressed]}
          >
            <PlusIcon color={colors.onPrimary} size={26} />
          </Pressable>
        </View>
      ) : searchLow && searchShown ? null : (newChat && !clear) || newPost || (searchLow && searchButton) ? (
        <View style={[styles.fabs, !split && styles.fabsCentred, { bottom: insets.bottom + barRoom + space.sm }]}>
          {searchLow ? searchButton : null}
          {erevosOn && ((newChat && !clear) || newPost) ? (
            <Pressable
              onPress={() => setReminding(true)}
              accessibilityRole="button"
              accessibilityLabel={t('Remind me')}
              // The same look as Add a contact beside it (#250); Invite is one of Add a contact's ways, so
              // it has no button of its own here any more.
              style={({ pressed }) => [
                styles.fab,
                !fabsNamed && styles.remindRound,
                shape.glow && { boxShadow: `0px 0px 18px ${withAlpha(colors.primary, 0.6)}` },
                pressed && styles.fabPressed,
              ]}
            >
              <BellIcon color={colors.onPrimary} size={SIDE_FAB_ICON} />
              {fabsNamed ? (
                <Text variant="label" color={colors.onPrimary}>
                  {t('Remind me')}
                </Text>
              ) : null}
            </Pressable>
          ) : null}
          {newPost ? (
            <Pressable
              onPress={feed.post}
              accessibilityRole="button"
              accessibilityLabel={t('New post')}
              style={({ pressed }) => [styles.fab, shape.glow && { boxShadow: `0px 0px 18px ${withAlpha(colors.primary, 0.6)}` }, pressed && styles.fabPressed]}
            >
              <PencilIcon color={colors.onPrimary} size={20} />
              <Text variant="label" color={colors.onPrimary}>
                {t('New post')}
              </Text>
            </Pressable>
          ) : !newChat || clear ? null : (
            <Pressable
              onPress={() => (newChat === 'sms' ? setWritingSms(true) : newChat && router.push(newChat))}
              onLongPress={askDoor}
              delayLongPress={DOOR_HOLD}
              accessibilityRole="button"
              accessibilityLabel={t('Add a contact')}
              style={({ pressed }) => [
                styles.fab,
                // A long name in a narrow window gives way, cut short, so the row never runs off (#163, FABLE! ν1).
                { flexShrink: 1, minWidth: 0 },
                // Neon and Matrix: lit, so it glows.
                shape.glow && { boxShadow: `0px 0px 18px ${withAlpha(colors.primary, 0.6)}` },
                pressed && styles.fabPressed,
              ]}
            >
              <PlusIcon color={colors.onPrimary} size={20} />
              <Text variant="label" color={colors.onPrimary} numberOfLines={1} style={{ flexShrink: 1 }}>
                {newChat === 'sms' ? t('New SMS') : t('Add a contact')}
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}
      {/* The search by the thumb: over the bar, and right over the keyboard while it is up. */}
      {searchLow && searchShown ? (
        <KeyboardStickyView style={[styles.lowSearch, { bottom: insets.bottom + barRoom + space.sm }]} offset={{ closed: 0, opened: insets.bottom + barRoom }}>
          {searchFrameShown}
        </KeyboardStickyView>
      ) : null}
      <NewSmsSheet visible={writingSms} onClose={() => setWritingSms(false)} />
      {mapPickedRow ? (
        <View style={[styles.mapCard, { bottom: insets.bottom + barRoom + space.sm }]}>
          <PickedCard row={mapPickedRow} now={now} onOpen={openMarked(mapPickedRow)} onClose={() => setMapPicked(null)} />
        </View>
      ) : null}
      <UndoBar bottom={insets.bottom + barRoom + space.xl + 56 + space.md} />
      {/* Messages · Calls · Contacts · Collection · Devices (#139), not while a search is typed. */}
      {query || split ? null : <BottomBar current="messages" unread={tabUnread(allRows ?? [], 'all')} onAgain={listOpened ? toCards : undefined} />}
      <SmsActions target={target} onClose={() => setTarget(null)} />
      {folderEdit !== null && listPlace && listData ? (
        <FolderEdit place={listPlace} data={listData} index={folderEdit} onClose={() => setFolderEdit(null)} onDeleted={() => setFolder(null)} />
      ) : null}
      <ChatActions
        target={chatTarget}
        place={listPlace}
        where="space"
        undo
        onClose={() => setChatTarget(null)}
        onChanged={() => reload.current()}
        readMark={chatTarget ? readMarkOf(chatTarget) : null}
        onSamePerson={(key, name) => router.push(`/person?key=${encodeURIComponent(key)}&name=${encodeURIComponent(name)}` as Href)}
      />
      {feed.sheet}
      {/* Behind the password screen nothing typed here is kept: the search closes and empties, and
          the PIN asked by New chat held down goes (#225). Only while one of them is there. */}
      <DeskKeys
        onSearch={() => {
          if (messagesOn) setSearchOpen(true);
          searchInput.current?.focus();
        }}
        onStep={split && messagesOn ? stepChat : null}
      />
      {searchShown || door ? <AtLock run={closeAtLock} /> : null}
      <Sheet visible={door} onClose={closeDoor}>
        <Input
          value={doorPin}
          onChangeText={setDoorPin}
          placeholder={t('PIN')}
          secureTextEntry
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => {
            press();
            void openDoor();
          }}
        />
        <Button title={t('Open')} onPress={() => void openDoor()} />
      </Sheet>
      <Sheet visible={adding} onClose={() => setAdding(false)}>
        {[
          ...(newChat && newChat !== 'sms' ? [{ title: t('Add a contact'), run: () => router.push(newChat) }] : []),
          ...(modules.has('sms') ? [{ title: t('New SMS'), run: () => setWritingSms(true) }] : []),
          ...(erevosOn ? [{ title: t('Remind me'), run: () => setReminding(true) }] : []),
        ].map((one) => (
          <Pressable
            key={one.title}
            accessibilityRole="button"
            onPress={() => {
              setAdding(false);
              one.run();
            }}
            style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
          >
            <Text variant="bodyStrong">{one.title}</Text>
          </Pressable>
        ))}
      </Sheet>
      <Sheet visible={reminding} onClose={closeReminder} title={t('Remind me')}>
        <Input value={reminder} onChangeText={setReminder} placeholder={t('What to remind you of')} multiline maxLength={MAX_NOTE_TEXT} autoFocus />
        <LaterPicker remind onPick={(at) => void keepReminder(at)} />
        {reminderSaid ? (
          <Text variant="caption" color={colors.danger}>
            {reminderSaid}
          </Text>
        ) : (
          <Text variant="caption" tone="muted">
            {t('It goes in Chat with myself, and only says “Reminder” on the phone at that time.')}
          </Text>
        )}
      </Sheet>
      <Sheet visible={menu} onClose={closeMenu}>
        {/* The panic button first and red, so it is found at once in an emergency (#10). It opens
            its screen, where Wipe now is first and asks once more, so a slip wipes nothing. */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMenu(false);
            router.push('/panic');
          }}
          style={({ pressed }) => [styles.panicRow, { backgroundColor: withAlpha(colors.danger, 0.12), borderColor: colors.danger }, pressed && styles.pressed]}
        >
          <View style={[styles.panicSign, { backgroundColor: colors.danger }]}>
            <Text variant="bodyStrong" color={inkOn(colors.danger)} style={styles.panicMark}>
              !
            </Text>
          </View>
          <View style={styles.settingsText}>
            <Text variant="bodyStrong" color={colors.danger}>
              {t('Panic button')}
            </Text>
            <Text variant="caption" tone="muted">
              {t('Wipe Erevos at once')}
            </Text>
          </View>
        </Pressable>
        {/* A linked device has the phone's groups, but makes and joins none (lib/devices.ts). */}
        {MENU.map((item) => (item.links && !nearbyOn() ? { ...item, detail: mark('Off on this phone. Tap to turn on Look for phones nearby.'), href: '/chat?setup=nearby' as Href } : item)).filter((item) => (!item.erevos || erevosOn) && (item.href !== '/starred' || messagesOn) && (!item.links || HAS_LINKS) && (item.href !== '/new-group' || (canGroup() && linkedRole() !== 'linked')) && (item.href !== '/public-groups' || (canPublicGroup() && linkedRole() !== 'linked'))).map((item) => (
          <Pressable
            key={item.title}
            accessibilityRole="button"
            onPress={() => {
              setMenu(false);
              router.push(item.href);
            }}
            style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
          >
            <Text variant="bodyStrong">{t(item.title)}</Text>
            <Text variant="caption" tone="muted">
              {t(item.detail)}
            </Text>
          </Pressable>
        ))}
        {/* With the cards as home: which ones, and the way back to the list or the map. */}
        {stackChosen ? (
          <>
            {hasWall && !wallOn ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setMenu(false);
                  setWallChosen(true);
                }}
                style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
              >
                <Text variant="bodyStrong">{t('Wall')}</Text>
                <Text variant="caption" tone="muted">
                  {wallFresh > 0 ? `${t('New on the wall')}: ${wallFresh}` : t('The channels you follow, and what your own people write for you')}
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenu(false);
                router.push('/home-cards' as Href);
              }}
              style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
            >
              <Text variant="bodyStrong">{t('Cards of the home screen')}</Text>
              <Text variant="caption" tone="muted">
                {t('Which ones, in what order, and how each looks')}
              </Text>
            </Pressable>
            <View style={{ paddingVertical: space.sm }}>
            <Segments
              items={[
                { key: 'stack' as const, label: t('Cards') },
                { key: 'list' as const, label: t('List') },
                { key: 'map' as const, label: t('Map') },
              ]}
              current={look.homeView}
              onPick={(homeView) => {
                setMenu(false);
                void setLook({ homeView });
              }}
            />
            </View>
          </>
        ) : null}
        {/* Every chat of the part shown read at once, asked first, as each would be opened. */}
        {readAll ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setMenu(false);
              readAll();
            }}
            style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
          >
            <Text variant="bodyStrong">{t('Mark all as read')}</Text>
            <Text variant="caption" tone="muted">
              {plural(unreadShown.length, '{n} chat', '{n} chats')}
            </Text>
          </Pressable>
        ) : null}
        {/* Named in English too, so the language is found in one that cannot be read. */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMenu(false);
            router.push('/settings');
          }}
          style={({ pressed }) => [styles.menuRow, styles.settingsRow, pressed && styles.pressed]}
        >
          <GearIcon color={colors.accentText} size={22} />
          <View style={styles.settingsText}>
            <Text variant="bodyStrong">{lang() === 'en' ? 'Settings' : `${t('Settings')} · Settings`}</Text>
            <Text variant="caption" tone="muted">
              {t('Language, appearance, privacy, the server and more')}
            </Text>
          </View>
        </Pressable>
      </Sheet>
    </KeyboardPaddedView>
    {split ? <PaneEdge side="left" width={shownListWidth} onWidth={(width) => setPaneWidth('list', paneWidth(width, windowWidth, detailsRoom, railRoom))} onReset={() => setPaneWidth('list', null)} /> : null}
    </View>
    {split ? (
      <View style={styles.pane}>
        {paneContact ? (
          <ChatView key={paneContact.contact} params={paneContact} onClose={() => setPaneContact(null)} />
        ) : paneRoute ? (
          <PaneRouteProvider key={`${paneRoute.path}?${new URLSearchParams(paneRoute.params).toString()}`} value={{ params: paneRoute.params, close: () => setPaneRoute(null), open: openInPane }}>
            <PaneScreen path={paneRoute.path} />
          </PaneRouteProvider>
        ) : (
          <View style={styles.paneEmpty}>
            <ChatsIcon color={colors.textFaint} size={40} />
            <Text tone="muted">{t('Choose a chat to read it here.')}</Text>
          </View>
        )}
      </View>
    ) : null}
    </View>
  );
}

/** The screen of a chat that is not a contact's, in the pane (#215). */
/** What HomeChatRow's tap, hold and swipes do, as the list is when they happen. */
type RowActs = {
  open: (row: InboxRow) => (() => void) | undefined;
  openMarked: (row: InboxRow) => (() => void) | undefined;
  smsLong: (row: InboxRow) => void;
  chatLong: (row: InboxRow) => void;
  mute: (row: InboxRow) => unknown;
  archive: (row: InboxRow) => unknown;
  read: (row: InboxRow) => void;
  unread: (row: InboxRow, on: boolean) => unknown;
};

/**
 * A chat's row on the home list: an SMS one, one held down only (an invitation, one locked
 * with its PIN, or with no list place), or one that swipes too. Drawn again only when what it shows
 * changes: with all the services, rows came and changed so often that every row on the list was
 * drawn again each time, and the list stuttered as it scrolled.
 */
const HomeChatRow = memo(
  function HomeChatRow({ row, kind, now, online, archived, place, split, rise, index, acts }: {
    row: InboxRow;
    kind: 'sms' | 'plain' | 'swipe';
    now: number;
    online: boolean;
    archived: boolean;
    place: ChatListPlace | null;
    split: boolean;
    rise: boolean;
    index: number;
    acts: { current: RowActs };
  }) {
    // Each row drawn right after a fast unlock is counted for the log for testing (lib/unlock-drawn.ts, #220).
    unlockDrew('rows');
    // On a wide screen, a tap opens the chat in the pane; else ChatRow goes to it (rowHref).
    const opens = split && !!acts.current.open(row);
    const open = opens ? () => acts.current.open(row)?.() : undefined;
    if (kind === 'sms') return <ChatRow row={row} now={now} onOpen={open} onLong={() => acts.current.smsLong(row)} />;
    if (kind === 'plain')
      // An invitation is answered on its own screen.
      return <ChatRow row={row} now={now} online={online} onLong={row.invited ? undefined : () => acts.current.chatLong(row)} onOpen={row.invited ? undefined : open} />;
    const marked = !!row.marked && !!place;
    return (
      // Held down, what can be done to it; swiped to the left, Mute and Archive (#139).
      <Rise index={index + 2} on={rise}>
        <SwipeRow
          muted={!!row.muted}
          archived={archived}
          onMute={canNotifyChats ? () => void acts.current.mute(row) : null}
          onArchive={() => void acts.current.archive(row)}
          onRead={toRead([row]).length > 0 ? () => acts.current.read(row) : marked ? () => void acts.current.unread(row, false) : null}
          onUnread={place && !(row.sms && !row.person) && !(row.person && row.person.rows.every((part) => part.sms)) && !row.marked && !row.locked ? () => void acts.current.unread(row, true) : null}
        >
          <ChatRow row={row} now={now} online={online} onLong={() => acts.current.chatLong(row)} onOpen={opens || marked || row.person ? () => (acts.current.openMarked(row) ?? (() => router.push(rowHref(row) as Href)))() : undefined} />
        </SwipeRow>
      </Rise>
    );
  },
  (a, b) => a.kind === b.kind && a.now === b.now && a.online === b.online && a.archived === b.archived && a.place === b.place && a.split === b.split && a.rise === b.rise && (!a.rise || a.index === b.index) && sameRow(a.row, b.row),
);

function PaneScreen({ path }: { path: string }) {
  if (path === '/sms') return <SmsScreen />;
  if (path === '/group') return <GroupScreen />;
  if (path === '/matrix-chat') return <MatrixChatScreen />;
  if (path === '/xmpp-chat') return <XmppChatScreen />;
  if (path === '/nostr-chat') return <NostrChatScreen />;
  return null;
}

function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

// The day, under the stack's greeting.
function dayWords(at: number): string {
  try {
    const words = new Date(at).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    return words.slice(0, 1).toLocaleUpperCase(locale()) + words.slice(1);
  } catch {
    return '';
  }
}

const EREVOS_FACE = require('../assets/icon/favicon.png');
const APP_VERSION = Constants.expoConfig?.version ?? '0.0.0';

// A new Erevos, as a message from Erevos itself at the top of the chats: in amber with a mark until
// Updates was opened, then plainly, until it is installed.
function ReleaseRow({ release }: { release: Told & { seen: boolean } }) {
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  // A release of the plain Erevos (7.0.x), told in Erevos+ whose Updates chose it, says Erevos's name.
  // 7.2.x were the plain Erevos's, before Erevos Lite took the second number 2.
  const of: Edition = /^(?:\d+\.0|7\.2)\.\d/.test(release.name) ? 'erevos' : /^\d+\.2\.\d/.test(release.name) ? 'lite' : EDITION;
  const said = tFor(of, 'Erevos {name} is out. Tap to see what is new and update.', { name: release.name });
  return (
    <Pressable
      onPress={() => router.push('/updates')}
      accessibilityRole="button"
      accessibilityLabel={`${editionName(of)}, ${said}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Image source={EREVOS_FACE} style={{ width: 52, height: 52, borderRadius: 26 }} accessibilityIgnoresInvertColors />
      <View style={styles.rowBody}>
        <View style={styles.rowLine}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.rowName}>
            {editionName(of)}
          </Text>
          <PinIcon color={colors.textFaint} size={13} />
        </View>
        <View style={styles.rowLine}>
          <View style={styles.previewLine}>
            <Text numberOfLines={2} variant="caption" tone={release.seen ? 'muted' : undefined} color={release.seen ? undefined : colors.warning} style={[styles.preview, release.seen ? null : styles.previewUnread]}>
              {said}
            </Text>
          </View>
          {release.seen ? null : (
            <View style={[styles.badge, { backgroundColor: colors.warning }]}>
              <Text variant="caption" color={inkOn(colors.warning)} style={styles.badgeText}>
                1
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

// Erevos was updated (#191), as a message from Erevos itself at the top of the chats: a tap opens
// What's new, its × closes it; either way it goes until the next update.
function UpdatedRow({ version, onOpen, onClose }: { version: string; onOpen: () => void; onClose: () => void }) {
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  const said = t('Erevos was updated to {version}. Tap to see what is new.', { version });
  return (
    <View style={styles.row}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${editionName(EDITION)}, ${said}`} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }, pressed && styles.pressed]}>
        <Image source={EREVOS_FACE} style={{ width: 52, height: 52, borderRadius: 26 }} accessibilityIgnoresInvertColors />
        <View style={styles.rowBody}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.rowName}>
            {editionName(EDITION)}
          </Text>
          <Text numberOfLines={2} variant="caption" color={colors.accentText} style={styles.preview}>
            {said}
          </Text>
        </View>
      </Pressable>
      <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Close')} style={({ pressed }) => [{ padding: space.xs }, pressed && styles.pressed]}>
        <CloseIcon color={colors.textFaint} size={18} />
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.ground,
    },
    split: { flex: 1, flexDirection: 'row' },
    splitList: { borderRightWidth: 1, borderRightColor: colors.border },
    splitWhole: { flex: 1 },
    pane: { flex: 1 },
    paneEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
    list: {
      width: '100%',
      maxWidth: 760,
      alignSelf: 'center',
      paddingHorizontal: space.lg,
    },
    headerBlockTop: {
      gap: space.md,
    },
    headerBlock: {
      gap: space.md,
      paddingTop: space.md,
      paddingBottom: space.sm,
    },
    fixedBar: {
      paddingTop: space.md,
    },
    fixedServices: {
      paddingTop: space.md,
    },
    pinned: {
      gap: space.md,
      paddingTop: space.md,
    },
    // The lock and ⋯ at the top, by the greeting's first line, not halfway down by the name (#196).
    // The card of the face picked on the People map, over the list and its buttons, above the bar.
    mapCard: {
      position: 'absolute',
      left: space.md,
      right: space.md,
      zIndex: 5,
    },
    // The List | Map switch under the greeting (his card 12-12).
    homeView: {
      marginTop: space.sm,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },
    stackTop: { alignItems: 'center', gap: space.sm },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    tools: {
      flexDirection: 'row',
      gap: space.xs,
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      backgroundColor: colors.surfacePressed,
    },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      height: 46,
      paddingHorizontal: space.md,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: withAlpha(colors.border, 0.6),
    },
    clearRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    servicesRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: space.sm,
    },
    searchButton: {
      width: 54,
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.lg,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: withAlpha(colors.border, 0.6),
    },
    searchButtonDot: {
      top: 10,
      right: 10,
    },
    // Floating open under its button (#157): lifted from the list, edged in the accent.
    lowSearch: { position: 'absolute', left: space.md, right: space.md, zIndex: 6 },
    searchFrame: {
      gap: space.sm,
      padding: space.sm,
      borderRadius: radius.xl,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: withAlpha(colors.primary, 0.45),
      boxShadow: `0px 16px 40px ${withAlpha('#000000', 0.45)}, 0px 0px 0px 3px ${withAlpha(colors.primary, 0.12)}`,
    },
    searchDot: {
      position: 'absolute',
      top: -3,
      right: -4,
      width: 10,
      height: 10,
      borderRadius: 5,
      borderWidth: 2,
    },
    searchInput: {
      flex: 1,
      height: '100%',
      color: colors.text,
      fontSize: 16,
      ...(fontStyle('400') ?? {}),
      ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
    },
    // Never wider than the screen: a text too long for its line goes on in the next (statusText).
    status: {
      flexDirection: 'row',
      maxWidth: '100%',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: space.sm,
      paddingVertical: 6,
      paddingHorizontal: space.md,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: withAlpha(colors.border, 0.6),
    },
    // The Ways line: what does not fit beside the rest goes under it, each part (statusPart) kept together.
    statusWraps: {
      flexWrap: 'wrap',
      rowGap: 2,
    },
    statusPart: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flexShrink: 1,
    },
    statusText: {
      fontSize: 12,
      flexShrink: 1,
    },
    // The line before the relay's state is read: its height only, nothing drawn.
    statusUnknown: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    },
    statusRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: space.sm,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    wayDots: {
      flexDirection: 'row',
      gap: 3,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.sm + 2,
      paddingHorizontal: space.sm,
      marginHorizontal: -space.sm,
      borderRadius: radius.lg,
    },
    rowBody: {
      flex: 1,
      gap: 3,
    },
    rowLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    rowName: {
      flex: 1,
    },
    previewLine: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    preview: {
      flex: 1,
      fontSize: 14,
    },
    previewUnread: {
      ...font('600'),
    },
    badge: {
      minWidth: 22,
      height: 22,
      paddingHorizontal: 6,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
    badgeText: {
      fontSize: 12,
      ...font('700'),
    },
    empty: {
      alignItems: 'center',
      gap: space.md,
      paddingTop: space.xxl * 2,
      paddingHorizontal: space.xl,
    },
    emptyText: {
      textAlign: 'center',
    },
    // The messages the search found, under the chats it found.
    found: {
      gap: space.sm,
      paddingHorizontal: space.lg,
      paddingTop: space.lg,
    },
    fabs: {
      position: 'absolute',
      right: space.xl,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    // On a phone, the row stands in the middle over the bar, with room on both sides (#163).
    fabsCentred: {
      left: space.md,
      right: space.md,
      justifyContent: 'center',
    },
    fab: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      height: 56,
      paddingHorizontal: space.xl - 4,
      borderRadius: 28,
      backgroundColor: colors.primary,
      boxShadow: `0px 8px 24px ${withAlpha('#000000', 0.35)}`,
    },
    fabPressed: {
      backgroundColor: colors.primaryPressed,
    },
    remindRound: {
      width: 56,
      paddingHorizontal: 0,
      justifyContent: 'center',
    },
    fabsEnd: { justifyContent: 'flex-end' },
    addRound: { width: 56, paddingHorizontal: 0, justifyContent: 'center' },
    menuRow: {
      gap: 2,
      paddingVertical: space.sm + 2,
      paddingHorizontal: space.sm,
      borderRadius: radius.md,
    },
    settingsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      paddingTop: space.md,
    },
    settingsText: {
      flex: 1,
      gap: 2,
    },
    panicRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      padding: space.md,
      marginBottom: space.sm,
      borderWidth: 2,
      borderRadius: radius.lg,
    },
    panicSign: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    panicMark: {
      fontSize: 19,
    },
  });
