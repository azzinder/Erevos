// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { adminLabel } from '../lib/admin-label';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSlowOpen } from '../lib/slow-open';
import { useDrawCounted } from '../lib/busy-draw';
import { callChatChanged, lastLines, setCallChat } from '../lib/call-chat';
import type { SlashCommand } from '../lib/slash-commands';
import { AppState, BackHandler, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { takeCall, takeNumber } from '../lib/call-handoff';
import { CAN_KEEP_PRIVATE, keepPrivate, loadScreenPrivacy } from '../lib/screen-privacy';
import { hearOnceFile, isHearOnce, notYoursToSee } from '../lib/see-once';
import { CAN_DIRECT, canLora, HAS_LINKS, HAS_RADIO, lora, SAMSUNG } from '../lib/radio';
import { loraSent, loraSentState, loraWhy } from '../lib/lora-sent';
import { loraLaterOf, loraLaterSend, sendLoraLater } from '../lib/lora-later';
import { hiddenLive, live, liveGroupOf } from '../lib/live-place';
import { followGroupMap, tellGroup } from '../lib/group-live';
import { joinedWhileSharing } from '../lib/group-live-ask';
import { outings } from '../lib/outing';
import { CAN_GIVE } from '../lib/give-app';
import { pastedLink } from '../lib/open-link';
import { nearbyOn as nearbyOnNow, nearbySettings, setAwareKept, setCarryingKept, setDirectKept, setLanKept, setNearbyKept } from '../lib/nearby-links';
import { MAX_SLOW, Nearby, nearby, SMS_LINK, TooLargeForSlowWayError, TooLargeForSmsError, type Delivery, type NearHeard } from '../lib/nearby';
import { openHeldIn, openPlaceNearby, placeNear, unopenedNearby, type PlaceOpener } from '../lib/place-nearby';
import { useGoing, useGoingPhotos } from '../components/going';
import { dropGoing, goesFile, onGone, startGoing, withGoing, type Goes, type GoesHandle } from '../lib/file-goes';
import { GROUP_TAKE, isTaking, onTakes, startTake, stopTakes, takesNow, takesPlace } from '../lib/file-takes';
import { fileMostFrom, tooLargeToSend, useFileMost } from '../lib/file-most';
import { forgetWhy, tryFailed, type Step } from '../lib/waiting-why';
import { canWait, dropHeld, goAfter, goingNow, handOverHidden, heldAfter, heldFor, keepUnsent, newWay, onTriesDue, Owed, OwedError, sendWaiting, takeBack, waitsBefore, type SendPlace, type Unsent, type Went } from '../lib/waiting';
import { currentCall, soon } from '../lib/call';
import { currentGroupCall } from '../lib/group-call';
import { inMatrixCall, onMatrixCallChange } from '../lib/matrix-calls';
import { callPermissions } from '../lib/call-permissions';
import { callsOffHere, callsOffNote } from '../lib/modes';
import { callLineMessage, callSignal, endCallsOf, keptLineMessage, keepTaped, onCallChange, startCall as beginCall, tapeKeeping, type CallPlace } from '../lib/calls';
import { inviteLine, isInviteCame, isTaped, shownLine } from '../lib/call-lines';
import type { Taped } from '../lib/call-tape';
import { checkHand, onCallCheck } from '../lib/call-check';
import { onSpaceCallLine, spaceCalls } from '../lib/space-calls';
import { asksStraight, cameRef, canStraight, giveStraight, hiddenStraightFor, onFileAgain, straightSignal } from '../lib/space-straight';
import { carriesStraight, hiddenLinks, hiddenLinksFor, linkSignal, linksFor, linksShownBy, onLinkTyping, sayStraight, sayTypingNow, setSayTyping, spaceLinks, takeStraight } from '../lib/space-typing';
import { rtc } from '../lib/webrtc';
import { canChangeVoice, clearLeftovers, playVoice, useVoiceRecorder } from '../lib/audio';
import { healLine } from '../lib/chat-heal';
import { VOICE_KINDS, VOICE_NAMES, type VoiceKind } from '../lib/voice-change';
import { isWeakSecret, WEAK_SECRET } from '../lib/password-strength';
import { MAX_VOICE_MS, MIN_VOICE_MS, soundOf, VoiceAssembler } from '../lib/voice';
import { deleteClip, loadClip, saveClip, type VoiceRef } from '../lock/voice-clips';
import { RemindSheet, remindPlace, type RemindOf } from '../components/chat-writing';
import { IcsSheet, ReminderForSheet } from '../components/ics-sheet';
import { randomBytes } from '../lib/crypto';
import { ICS_BYTES, isIcs, readIcs, writeIcs, type IcsEvent } from '../lib/ics';
import { AUTO_TAKE, FileGoneError, fileSize, keepFile, OLD_MOST, offerRef, onRelay, PiecesMissingError, readFile, sendFile, takeFile, takeOffRelay, takesItself, TakeStoppedError, uploadFile, bytesSource, refSource, sizeKind, type FileOffer, type Source } from '../lib/attachments';
import { canRingInBackground, loadMessageNotices, loadRingInBackground, messageCameAt, messageGone, screenOfChat, screenOfHidden, showOnScreen, wantNotices } from '../lib/background';
import { cleanFileName, cleanMime, deleteChunks, mimeOf, type FileKind, type FileMeta, type FileRef } from '../lock/attachment-files';
import { CAN_TAKE_PHOTOS, NoCameraError, type PhotoQuality, readyChosen, type ChosenPhoto } from '../lib/pick-photo';
import { readQrPhoto } from '../lib/read-qr';
import { answerIntro, introduce, introsAsked, introsMade, takeIntro, type IntroSend } from '../lib/intros';
import { keepPieceFrom } from '../lib/pieces-kept';
import { sendsWithPlace } from '../lib/photo-place';
import { askVideo, mayCut } from '../lib/video-cut';
import { pickSource, TooLargeError } from '../lib/pick-file';
import { watchHiddenAway } from '../lib/hidden-away';
import { isPicking } from '../lib/picking';
import { loadPhotoQuality, savePhotoQuality } from '../lib/photo-quality';
import { saveFile, saveText } from '../lib/save-file';
import { chatText, exportAsked, exportName, importedWritten } from '../lib/chat-export';
import { measured as measuredLog, measuredSince, note as noteLog, noteFile, notePlace, slowStep } from '../lib/debug-log';
import { FileViewer, openRefWith, shownOf, useShownPhotos } from '../components/attachment';
import { useGoesShown } from '../components/goes-banner';
import { usePhotosSheet } from '../components/photos-sheet';
import { usePaperScan } from '../components/paper-scan';
import { CAN_SCAN } from '../lib/paper-scan';
import { VoiceBar } from '../components/voice-bar';
import { useVpnNow } from '../components/vpn-banner';
import { CLEAR_BAR_WRAP, ClearActions } from '../components/clear-word';
import { ComposerPanel, DraftComposer, IconButton, useDraft, type ComposerTile, type ComposerWay, type SendWay } from '../components/composer';
import { ConnectPicker, useCanConnect } from '../components/connect-picker';
import { KeyboardAwareScrollView, KeyboardPaddedView } from '../components/keyboard';
import { PasswordSheet } from '../components/PasswordSheet';
import { ChatStatusBar } from '../components/chat-look';
import { ChatPinGate } from '../components/chat-pin-gate';
import { canNotifyChats, ChatNotifySheet, notifyValue } from '../components/chat-notify-sheet';
import { QrCode } from '../components/QrCode';
import { ContactPicker } from '../components/contact-picker';
import { HiddenWaySheet } from '../components/hidden-way-sheet';
import { RelayInvites } from '../components/relay-invites';
import { RelaySignIn } from '../components/relay-signin';
import { OwnServerCard, ServerChoice } from '../components/own-server';
import { NamedLinks } from '../components/named-links';
import { WebsiteLink } from '../components/website-link';
import { WelcomeInvite } from '../components/welcome-invite';
import { ConnectStatus, MyQrCard, QrTile, WayCard } from '../components/connect-cards';
import { Doors, Joined, Rest, type Door } from '../components/new-chat-doors';
import { NearMe } from '../components/near-me';
import { NearbyRest } from '../components/nearby-rest';
import { TouchFlow } from '../components/touch-phones';
import { FarCode } from '../components/shown-code';
import { canPairWithCode, TheirCode } from '../components/their-code';
import { RelayKeyNote, useRelayCheck } from '../components/relay-key-note';
import { erevosPeopleOf } from '../lib/contacts';
import { BackIcon, GlobeIcon, MoreIcon, PlusIcon, ShieldIcon, TimerIcon } from '../components/icons';
import { canDial, DialTile } from '../components/dial-tile';
import { useDirectNow } from '../components/mode-picker';
import { CollectionSign, PhoneSign, ShortcutTile, VideoSign } from '../components/shortcut-tile';
import { Halo } from '../components/halo';
import { AVATAR_COLORS, AVATAR_SIGNS, KeyFace } from '../components/key-face';
import { MessageList, type MessageListHandle } from '../components/message-list';
import { nearRows, oursCame } from '../lib/message-list';
import { gatherAlbums, type Gathered } from '../lib/albums';
import { rowKeyOf, threadRows, type ThreadRow } from '../lib/thread-rows';
import { Button, Chip, Field, Input, Page, Row, Sheet, Text, TextButton } from '../components/ui';
import { TorSwitch } from '../components/tor-switch';
import { useGlassBlur } from '../components/glass';
import { GlassUnder, useGlassGround } from '../components/glass-blur';
import { LaterPicker } from '../components/later-picker';
import { MessageMenu, type MenuAction } from '../components/message-menu';
import { deleteSms, maySendSms, sendSmsAgain, SmsForward, useChatSms } from '../components/sms-message';
import { UndoBar } from '../components/undo-bar';
import { SwipeBack } from '../components/swipe-back';
import { Pinned, ThreadTop } from '../components/message-parts';
import { PLAYS_LAST, StickerPicker } from '../components/stickers';
import { LiveCard } from '../components/live-card';
import { PlaceSheet } from '../components/place-sheet';
import { CardSheet, saveCard } from '../components/card-share';
import { useAir } from '../components/air-card';
import { ProtectionLabel } from '../components/protection-label';
import { ClearOffline } from '../components/clear-offline';
import { TakesDetails, TakesLine, TakesSheet } from '../components/phone-takes';
import { SelectBar, selectAction, useSelection } from '../components/select-bar';
import { PollSheet } from '../components/poll';
import { SketchSheet } from '../components/sketch-sheet';
import { SKETCH_PICTURE, sketchName } from '../lib/sketch';
import { SpeechPlaceProvider } from '../components/speech-language';
import { SpeechSheet } from '../components/speech-sheet';
import { heardTurn, keepHeard, takeHeard } from '../lib/voice-kept';
import { playRun, seekVoice, speedVoice, stopVoice, useVoiceNow, voiceRun } from '../lib/voice-now';
import { TranslateSheet } from '../components/translate-sheet';
import { canWriteOut } from '../lib/speech';
import { canTranslate } from '../lib/translate';
import { languageOf } from '../lib/translate-ways';
import { whatGoes } from '../lib/ways';
import { useWays } from '../lib/ways-read';
import { handAppointment, onHanded, standing, takeAppointment, type Draft } from '../lib/appointment';
import { changesToAsk, followSent } from '../lib/calendar-changes';
import { CalendarAsks, NO_ASKS, type Asks } from '../components/calendar-asks';
import { moveAppointed } from '../lib/appointed';
import { waitingIn, type AgendaChats } from '../lib/agenda-chats';
import { AppointmentsHere } from '../components/appointment-card';
import { AppointmentSheet, type Proposed } from '../components/event-sheet';
import { acts, checkedChoices, choose as chooseOption, contentOf, editableWords, joinedText, placeWords, pollWords, pollOpen, previewAfterEdit, stillEditable, threadRoots, threadSizes, threadWriters, withoutPreview, type Carried, type Content, type Place, type Poll } from '../lib/chat-parts';
import { cardWords } from '../lib/card-share';
import { wordsToSend } from '../lib/link-clean';
import { firstLink, fitPreview, previewWay } from '../lib/link-preview';
import { CAN_PREVIEW, makePreview } from '../lib/make-preview';
import { CAN_PLACE } from '../lib/place';
import { keepAsSticker, stickerMeta } from '../lib/own-stickers';
import { stickerOf } from '../lib/stickers';
import { CAN_COPY, copyText } from '../lib/clipboard';
import { checkCode } from '../lib/check-code';
import { searchMessages, type Findable } from '../lib/message-search';
import { chatLines, isSmsLine, plainSmsHref, smsFailed, smsLineId, smsFindables } from '../lib/sms-chat';
import { canForward, forwardedTo, forwardToGroup, takeForward, voiceCopy, type Forwardable } from '../lib/forward';
import { isSharedPhoto, readShared, takeShared } from '../lib/share-in';
import { messageLine } from '../lib/message-line';
import { cameAt, canPick, laterLabel, sendsAt, showsAt } from '../lib/later';
import { inTurn, SAFETY_HOURS, safetyDue, stopSafety } from '../lib/safety';
import { devicesTold, whereNow, whereSaysWay, type Protection } from '../lib/protection';
import { ask, choose, confirm, ownPhotoOfCode } from '../lib/alert';
import { airSentIn, takeAir } from '../lib/air';
import { fasouliPaidLink, payAmount, takePay, type Pay } from '../lib/pay';
import { contactLink, contactLinkName, offerFor, onContactOffered, parseContact, type ContactCode, type NostrCode, type Offer } from '../lib/contact-code';
import { onInviteOffered, parseInvite, type Invite } from '../lib/relay-invite';
import { forgetOffer, keepOffer, keptOffer, offerOf, takesOffer } from '../lib/relay-offer';
import { onWelcomeOffered, parseWelcome, START_RELAY, type Welcome } from '../lib/welcome';
import { connectReach } from '../lib/connect-reach';
import { oldToken, ownToken, signInRelay } from '../lib/relay-signin';
import { ownServerAddress } from '../lib/own-server';
import { hostOf } from '../lib/relay-host';
import { circuitOf } from '../lib/tor-chats';
import { canGroup, canMatrix, canNostrChat, canRelaySeal, canSealOpen, canTor, canXmpp, hasCore } from '../lib/core';
import { accountLink, changedHere, linkedRole, onLinked, placeLinksNow } from '../lib/devices';
import { callHelpers, directNow } from '../lib/direct';
import type { ChatChange } from '../lib/link-wire';
import { BlockedContactError, E2E, ONLINE, toBase64Url, type ContactInfo, type Where, type Erase, type Extra } from '../lib/e2e';
import { sendCopies } from '../lib/fanout';
import { mediaText, SOURCE_LABELS } from '../lib/imports';
import { packMeta, sharable, shareSize, takeAskToShare } from '../lib/chat-share';
import { failed as buzzFailed } from '../lib/haptics';
import { beginShare, driveShares, dropReady, onShares, packCame, readyShare, roundsCame, shareLines, sharingNow, stopShare, takePack, takingCame, type ReadyShare, type ShareWay } from '../lib/share-rounds';
import { chatMediaSoon, dayKey, daysOf, IMPORTED_TAG, importedTag, soundEnding, type MediaItem, type MediaKind } from '../lib/chat-media';
import { ChatMedia, DayCalendar } from '../components/chat-media';
import { ChatActions, useArrangedChats } from '../components/chat-actions';
import { ChatRow, MyselfRow } from '../components/chat-row';
import { MyselfChat } from '../components/myself-chat';
import { GroupChat } from '../components/group-chat';
import { GroupsWhereProvider, type GroupsWhere } from '../components/groups-at';
import { NewGroupForm } from '../components/new-group';
import { armPlaceReminders, armReminders, myNotes, onNotesChanged, type Note, type NotesAt } from '../lib/myself';
import { dropChat, mutedNotify, type ChatListPlace } from '../lib/chat-list';
import { buildInbox, groupRows, matrixInboxRows, mergeRows, nostrInboxRows, xmppInboxRows, type InboxGroup, type InboxRow } from '../lib/inbox';
import { matrixNow, onMatrixChange } from '../lib/matrix-store';
import { nostrDmNow, onNostrDmChange } from '../lib/nostr-dm-store';
import { onXmppChange, xmppNow } from '../lib/xmpp-store';
import { FoundExport, useImportFlow } from '../components/import-flow';
import { Archive, type LinkedMessage } from '../lock/archive';
import { MIN_PIN, NEW_PIN_LEAST, openHidden, searchOpens, setHiddenPassword, type HiddenPlace } from '../lock/hidden';
import { loadWatched, rewatchLost, unwatchPocket, wasWatchedQueue, watchPocket } from '../lock/hidden-watch';
import { keepPlace, keepsPlace } from '../lock/hidden-keep';
import { isRingedQueue, loadRinged, moveRingPocket, ringPocket, unringPocket } from '../lock/hidden-ring';
import { CAN_COLLECT, importFromChat } from '../lib/collection-import';
import { moduleOn, useModules } from '../lib/modules';
import { hiddenPlaceOpen } from '../lock/collection-data';
import { hiddenHolder, POCKETS } from '../lock/sealed-file';
import { openOwnSticker, type OwnSticker, type StickerPlace } from '../lock/sticker-data';
import { makeChatPin, opensChat, RELOCK_MS } from '../lock/chat-pin';
import { MAX_SMS_WAY } from '../lock/sms-data';
import { mutedNow, type ChatNotify } from '../lock/chat-notify';
import { canReadAloud, readAloud, spokenOf, stopReading } from '../lib/read-aloud';
import { AddVoice, readTrouble, wantsVoice } from '../components/read-aloud';
import { CAN_TELL_SHOTS, shotContent, watchShots } from '../lib/shot-told';
import { mayNudge, nudgeCame, nudgeContent, nudgeFresh } from '../lib/nudge';
import { checkMove, moveChat } from '../lock/move-chat';
import { ownSpaceKey, SamePasswordError } from '../lock/config';
import { useLock } from '../lock/context';
import { LockedOutError, lockedOutMessage } from '../lock/tries';
import { cleanName, MAX_BLOCKED, MAX_NAME, type Avatar, type Blocked, type Spare } from '../lock/e2e-data';
import { loadDevicesData } from '../lock/devices-data';
import { placeQueues, type QueueKind } from '../lock/queues-data';
import { onContactsCame } from '../lib/contact-queues';
import { notLong, TELL_FOR } from '../lib/turns';
import { QueueMove, linkOf, placeMoved, spaceMover, tookOf, type MoveWhy, type Took } from '../lib/queue-move';
import { FAKE_RINGS_WITHIN, fakeRings, linkSpare } from '../lib/moves';
import { watchAnswered } from '../lib/hidden-answered';
import { HIDDEN_OFFER_MS, hiddenAnswerAt, lapseHiddenAnswer } from '../lib/hidden-ring';
import { savePhoto } from '../lock/avatar-photos';
import { pickAvatar } from '../lib/pick-avatar';
import { takeHidden } from '../lib/hidden-handoff';
import { HiddenCallWaiting } from '../components/hidden-ring-screen';
import { setOpenHiddenPlace, useOpenHiddenPlace } from '../lib/hidden-contacts';
import { giveLinkedName } from '../lib/linked-name';
import { linkCard, onSealedChange, type Place as SealedPlace } from '../lib/sealed-contacts';
import { linkedCardNumber, type Among, type Card as ContactCard } from '../lib/contact-book';
import { appointedIn, History, isTag, newTag, WAITING, withMark, type LoraLater, type Mark, type Message as Kept, type Parts, type Route } from '../lock/history';
import { currentSpace } from '../lock/keys';
import { changedRelaySettings, loadCurrentSpaceData, loadHiddenData, loadSpaceData, NO_LENDING, relaySettingsOf, updateCurrentSpaceData, updateHiddenData, updateSpaceData, watchHiddenData, watchSpaceData, type Queue, type RelaySettings, type SpaceData } from '../lock/space-data';
import { appointedInGroup, isGroupPacket, memberName, noteText, type GroupInfo } from '../lib/groups';
import { groupCallSignal, onGroupCallChange } from '../lib/group-calls';
import { takeWallItem } from '../lib/space-channels';
import { spaceGroups, takeGroupPacket, takeGroupSignal } from '../lib/space-groups';
import {
  askRelayKey,
  borrowPlace,
  callRelay,
  carryTo,
  createQueue,
  fromHex,
  isLentToken,
  isCut, isQueueNotFound,
  lendTicket,
  listInvites,
  makeInvite,
  receiveMessage,
  redeemInvite,
  relayKey,
  RelayUnreachableError,
  sameRelay,
  sendMessage,
  takeBackInvite,
  takeOwnLine,
  throughTor,
  ticketExpires,
  toHex,
  warmCallRelay,
  type CallRelay,
  type HeldAt,
  type Mark as RelayMark,
  type Relay,
} from '../lib/relay';
import { announceReceived, answersAsk, appShown, onAppShown, onPlaceAppShown, placeAppShown, awayPace, awayQueues, holdReceiver, isNews, lookNow, openNearby, shownPace, takeNearby, takeNostr, tellOpenLater, turnsOf, waitWhileAway, type Waited } from '../lib/receiver';
import { nostrOwnTor, nostrReady, readNostr } from '../lib/nostr';
import { netThroughTor } from '../lib/net-http';
import { callIpWarning, ipGate, IpQuiet, quietLineShows } from '../components/ip-warning';
import type { IpKeep } from '../lib/ip-warning';
import { goesInPieces, NOSTR_FILE_LIMIT, NostrFileTooLargeError, offerOnNostr } from '../lib/nostr-send-files';
import { onPiece } from '../lib/nostr-pieces';
import { useNfcShare } from '../lib/nfc-share';
import { canTouch, touchText } from '../lib/nfc-touch';
import { answerInvites, answerTextInvite, contactCard, expireTextInvites, linkInviter, refreshSmsLink, spaceSmsLink, takeInviteAnswer } from '../lib/sms-relay';
import { inviteId, onTextInviteOffered, parseTextInvite, type TextInvite } from '../lib/text-invite';
import { carriedFor, markOf, relayFor, ringOffer, sealedTarget, sendSealed, sentMark, setLastSeen, setTellOpen, spaceChats, spaceChatsNow, type SpaceChats } from '../lib/space-chats';
import { placeChats, setPlaceLastSeen, setPlaceTellOpen } from '../lib/place-chats';
import { myNameAt, setMyNameAt } from '../lib/my-name';
import { answerPlaceGroupCalls, placeGroupsAt } from '../lib/place-groups';
import { holdPlace, takePlaceCalls } from '../lib/place-receiver';
import { nostrOnlyWay, nostrReaderOf, onNostrWent, orNostr, sendNostrAgain, sendNostrBackups, type ForNostr } from '../lib/nostr-chats';
import { forgetSpare, hiddenSpare, homeRelays, lookAtSpare, readySpare, setSpareRelay, spaceSpare, spareBackup, spareCode, withBackup } from '../lib/spare';
import { radius, space } from '../theme/colors';
import { CLEAR_TARGET } from '../theme/clear';
import { bubbleStyles } from '../theme/bubbles';
import { useColors, useStyles, useTheme } from '../theme/context';
import { PANEL_WIDTH, listWidth } from '../lib/bottom-bar';
import { DETAILS_HIDDEN_WIDTH, DETAILS_MOST, DETAILS_WIDTH, detailsRoomOf, paneWidth, RAIL_WIDTHS, setDetailsHidden, setPaneWidth, useDetailsHidden, usePaneWidth, useRailShape } from '../lib/pane-widths';
import { PaneEdge } from '../components/pane-edge';
import { TypingDots } from '../components/typing-dots';
import { typingShown } from '../lib/typing-shown';
import { Arrive, useThreadRise } from '../components/rise';
import { ChatTheme, type ChatLook } from '../theme/chat-theme';
import { callAudio } from '../modules/erevos-call';
import { sendSms, smsPacketsReady, type SmsMessage } from '../modules/erevos-sms';
import { ScreenBackdrop } from '../components/backdrop';
import { WhyLink } from '../components/why-link';
import { AppearanceEditor } from './appearance';
import { t, plural, locale, mark } from '../lib/i18n';
import { messageTo } from '../lib/greet-name';
import { SCAM_LOOKED, SCAM_SAYS, scamSigns } from '../lib/scam-shield';
import { lastSeenText, onShownEnded } from '../lib/last-seen';
import {
  type Message,
  type Receipts,
  isCallLine,
  LOOK_EVERY,
  LOOK_IN_CALL,
  NOSTR_LOOK,
  NOSTR_LOOK_AWAY,
  NOTE_SHOWN,
  NOTE_WITH_BUTTON,
  ASK_EVERY,
  TYPING_EVERY,
  TYPING_SHOWS,
  RECEIVE_BATCH,
  TICKET_KEPT,
  LORA_SHOWN,
  CONTACT_PREFIX,
  contactName,
  label,
  errorText,
  NO_CORE,
  TIMERS,
  scheduled,
  timerLabel,
  NEAR_PHOTOS,
  useTyped,
} from '../lib/chat-screen';
import { shownAnew } from '../lib/shown-anew';
import { SETTLE_MOST_MS, SETTLE_QUIET_MS } from '../lib/first-paint';
import type { StoreKey } from '../lib/store-key';
import { forgetSealedPhotos } from '../components/sealed-photo';
import { QuickAction, DetailRow, SearchStep, dayOf, dayText, clock, dayLabel, type RowActs, steadyActs, MessageLine, SmsLine, ImportedLine, makeStyles } from '../components/chat-thread-lines';
import { ScreenModal } from '../components/behind-lock';

// Chat with contacts, end-to-end encrypted (lib/e2e.ts), through the relay and, while their phone
// is near, over the radio link too (lib/nearby.ts), where phones nearby may also carry a message
// to the contact's relay when ours cannot be reached. A contact is added from their contact link, which
// carries their public keys: adding it starts the conversation, and they see the contact appear
// when they next look at the relay. The contacts and their conversations are kept sealed
// (lock/e2e-data.ts), with the names given to them, and so are the messages with them
// (lock/history.ts). One message, or all of a chat's, can be deleted here only or on both phones
// (Erase in lib/e2e.ts). Our messages to a contact are marked ✓ once the relay took them, ✓✓ once
// their phone says they came, and ✓✓✓ once it says they were read; theirs are read here while
// their chat shows on the screen. A chat's new messages, or a single one, can disappear on both
// phones a time after they are read (the timer in lib/e2e.ts). Voice messages are recorded while
// the message bar's microphone is held (lib/audio.ts, components/composer.tsx), travel in parts
// (lib/voice.ts), and each one's sound is kept in a sealed file of its own (lock/voice-clips.ts). Photos and files go through the relay's file store
// (lib/attachments.ts): ours are kept here as they went, theirs are taken from the relay at once
// up to AUTO_TAKE, larger ones when tapped. A photo shows from memory only, never written out
// unsealed; Save puts a copy outside Erevos. Voice and video calls to a contact (lib/call.ts) are
// set up with messages through the relay and then go between the phones, through the call relay
// beside our relay when it has one; each call leaves a line in the chat.
//
// Every space also has hidden chats (lock/hidden.ts), opened with their own PIN typed in the home
// screen's search, which every space takes whether it has hidden chats or not, and a chat can move
// into them from its details (lock/move-chat.ts). They are a
// second chat with their own relay queue, account and contacts, over the relay, and to a contact's
// phone nearby once they heard it there themselves (lib/place-nearby.ts: the radio link is the
// phone's, what comes on it opens in the space's chats first, and the space never learns where a
// hidden contact is). The other chats stay open underneath and
// keep receiving. Hidden chats close when the app goes to the background or this screen closes,
// and their messages go with them.
//
// A chat brought in from another messenger (lock/archive.ts) can go on with one of the space's
// contacts: its messages show ahead of theirs, only to read, and a contact without a name takes
// the imported chat's. They are never sent, and stay when this chat's messages are deleted.
//
// While Erevos may read the phone's SMS, the SMS and MMS with a contact's number (linked to them,
// or on a contact card of theirs) show among their messages by time, each marked as a plain SMS
// (lib/sms-chat.ts, components/sms-message.tsx). They stay in the phone's SMS, never in the chat's
// history, and never show in hidden chats. The details open the plain SMS conversation, to write
// one there, and Attach sends what is typed as an SMS.


/** How long a relay address stays the same before its queue is made by itself (#11). */
const AUTO_QUEUE_MS = 3000;

// The details' tabs of what a chat holds (#145 Θ5), each the kinds of media it opens on.
const DETAIL_TABS: { label: string; kinds: MediaKind[] }[] = [
  { label: mark('Photos'), kinds: ['photo', 'video'] },
  { label: mark('Files'), kinds: ['file', 'music'] },
  { label: mark('Voice messages'), kinds: ['voice'] },
  { label: mark('Links'), kinds: ['link'] },
];

// How often the ways are read while a chat shows, for the strip over the bar (as on home), ms.
const WAYS_EVERY = 10_000;
/** What opens a chat: the route's own search params, or what the wide home's pane gives (#139). */
export type ChatParams = { contact?: string; hidden?: string; setup?: string; phone?: string; at?: string };

/**
 * Where a chat is shown in the wide home's middle pane (#139 Δ3), how it closes there instead of
 * going back a screen; null as a screen of its own.
 */
const ChatPane = createContext<(() => void) | null>(null);

/** Back from a chat: the pane closes it; a screen goes back, or home if there is nothing behind. */
function useLeaveChat(): () => void {
  const router = useRouter();
  const close = useContext(ChatPane);
  return close ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
}

// In a list drawn from its end up, what does not fill it sits at its top with this.
const FROM_TOP = { flexGrow: 1, justifyContent: 'flex-end' } as const;

// A row of the thread's list by its key (lib/thread-rows.ts): one function, so the list keeps its rows.
const keyOfRow = (row: { key: string }) => row.key;

// One of ours just sent comes up from the message bar. Outside the screen, the same each time: the
// message list does not draw its rows again for it.
const freshRow = (row: ThreadRow<Message, LinkedMessage>) => row.kind === 'line' && row.line.kind === 'chat' && row.line.message.mine && Date.now() - row.line.message.at < 2500;

// One on its way as the chat's list has its messages: the same object while it does not change, so its
// line is not drawn again. With no tag, as what is being sent has none: nothing acts on it.
const goesMessages = new WeakMap<Goes, Message>();
function goesMessage(one: Goes): Message {
  const made = goesMessages.get(one) ?? { id: one.id, peer: one.chat, text: one.text ?? '', mine: true, tag: '', until: 0, lasts: 0, mark: 0 as const, at: one.at, sending: true, goes: one.tag, ...(one.file ? { file: one.file } : {}), ...(one.re ? { re: one.re } : {}) };
  goesMessages.set(one, made);
  return made;
}

export default function ChatScreen() {
  const params = useLocalSearchParams<ChatParams>();
  return <ChatView params={params} />;
}

/**
 * A chat as a screen of its own, or (`onClose`) in the wide home's pane, beside the list: there it
 * closes the pane where a screen would go back.
 */
export function ChatView({ params, onClose }: { params: ChatParams; onClose?: () => void }) {
  return (
    <ChatPane.Provider value={onClose ?? null}>
      <ChatScreenBody params={params} />
    </ChatPane.Provider>
  );
}

function ChatScreenBody({ params }: { params: ChatParams }) {
  useDrawCounted();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // A contact to open with (from the home screen, or an imported chat that goes on with them),
  // hidden chats opened from the home screen's search (their key handed over in memory), or New
  // chat (`setup=1`, which shows the same as with no contact), with For advanced users, the relay's
  // own settings, open (`setup=relay`), its phones nearby open (`setup=nearby`, from Ways and the
  // home screen's Nearby phones while they are off), with Invite someone's QR code (`setup=invite`, the home
  // screen's Invite), or on I have their code (`setup=code`, First steps' I have an invite). `at`:
  // the tag of a message to go to, starred or found. A call to start with the contact comes only
  // from a tap in Erevos (lib/call-handoff.ts), never from the address, which any app or web page
  // can open.
  const { contact, hidden, setup, at } = params;
  // Hidden chats opened from the password screen with their pattern (lock/hidden-way.ts): their
  // space is still locked, so nothing of it is here, and they close to the password screen.
  const lock = useLock();
  const alone = lock.only === 'hidden';
  const lockRef = useRef({ alone, lockNow: lock.lockNow });
  lockRef.current = { alone, lockNow: lock.lockNow };
  const fromSearch = hidden === 'open';
  // A hidden contact's call answered with no PIN (components/hidden-ring-screen.tsx): the place's
  // chats run for the call alone, never shown, and close as it ends.
  const callOnly = hidden === 'call';
  // Drawn again as a call comes and goes, for the waiting screen of a call answered with no PIN.
  const [, setCallsChanged] = useState(0);
  useEffect(() => (callOnly ? onCallChange(() => setCallsChanged((n) => n + 1)) : undefined), [callOnly]);
  const [hiddenPlace, setHiddenPlace] = useState<HiddenPlace | null>(() => (fromSearch || callOnly ? takeHidden() : null));
  const hiddenKey = hiddenPlace?.key ?? null;
  // The language spoken chosen in hidden chats is kept with them (components/speech-language.tsx).
  const speechPlace = useMemo(() => (hiddenPlace ? { space: currentSpace().space, pocket: hiddenPlace.pocket, key: hiddenPlace.key } : null), [hiddenPlace]);
  // Hidden chats keep out of screenshots and the recent apps preview while open, as long as
  // Screenshots in Privacy and security is on (the default); turned off, they allow them as the
  // other chats do.
  useEffect(() => {
    if (!hiddenKey) return;
    let live = true;
    let kept = false;
    void loadScreenPrivacy()
      .catch(() => true)
      .then((on) => {
        if (!live || !on) return;
        kept = true;
        keepPrivate('hidden', true);
      });
    return () => {
      live = false;
      if (kept) keepPrivate('hidden', false);
      // However they close, the photos opened while they were open go (components/sealed-photo.ts).
      forgetSealedPhotos();
    };
  }, [hiddenKey]);
  // Hidden chats opened from the search close back to the home screen, with their contacts
  // screens over them (app/contacts.tsx).
  const closeHidden = () => {
    if (lockRef.current.alone) lockRef.current.lockNow();
    setHiddenPlace(null);
    if (lockRef.current.alone) return;
    if (fromSearch || callOnly) router.dismissTo('/');
  };
  useEffect(() => {
    if (alone && !hiddenPlace) lockRef.current.lockNow();
  }, [alone, hiddenPlace]);
  const [asking, setAsking] = useState(false);
  // What opens these hidden chats at the lock (components/hidden-way-sheet.tsx).
  const [giving, setGiving] = useState(false);
  const initial = typeof contact === 'string' && /^[0-9a-f]{64}$/.test(contact) ? `${CONTACT_PREFIX}${contact}` : null;
  // A number linked by hand from its SMS conversation (app/sms.tsx), handed over in memory: never a
  // detail of the address, which a link from outside could write (lib/call-handoff.ts).
  const [linkNumber] = useState(() => (initial ? takeNumber(contact!) : ''));
  const [initialCall] = useState(() => (initial ? takeCall(contact!) : null));
  // The look of the chat in view (its own, or the space's), as the chat showing says.
  const [chatLook, setChatLook] = useState<ChatLook | null>(null);

  // Hidden chats close once Erevos was away more than RELOCK_MS, as a chat's own PIN locks again,
  // while it is away too, but not in a call (then once it ends), nor while a photo or a file is
  // picked for them (lib/hidden-away.ts).
  useEffect(
    () =>
      watchHiddenAway(
        () => {
          closeHidden();
          setAsking(false);
          setGiving(false);
        },
        {
          onAppState: (listener) => {
            const subscription = AppState.addEventListener('change', listener);
            return () => subscription.remove();
          },
          onCallChange: (listener) => {
            const stopCall = onCallChange(listener);
            const stopGroupCall = onGroupCallChange(listener);
            const stopMatrixCall = onMatrixCallChange(listener);
            return () => {
              stopCall();
              stopGroupCall();
              stopMatrixCall();
            };
          },
          inCall: () => !!(currentCall() || currentGroupCall()) || inMatrixCall() || tapeKeeping(),
          picking: isPicking,
        },
      ),
    [],
  );

  if (Platform.OS === 'ios') {
    return (
      <ScreenBackdrop>
        <Page>
          <BackButton />
          <Text tone="muted">{t('Chat runs on Android and on a computer for now.')}</Text>
        </Page>
      </ScreenBackdrop>
    );
  }

  // The message field rises with the keyboard, and clears the phone's navigation bar without it.
  // The chat has no header of its own: its top row has the back arrow, and it draws its backdrop
  // in its own look from the status bar down.
  return (
    <ChatTheme look={chatLook?.look ?? null} onChange={(look) => chatLook?.save(look)}>
      <ScreenBackdrop>
        <ChatStatusBar />
        <KeyboardPaddedView bottom={insets.bottom} style={layout.screen}>
          {alone ? null : (
            <View style={[layout.screen, hiddenKey && layout.gone]}>
              <Chat
                hiddenKey={null}
                initial={initial}
                at={initial && typeof at === 'string' && isTag(at) ? at : null}
                initialCall={initialCall}
                linkNumber={linkNumber}
                relaySettings={setup === 'relay'}
                nearbyOpen={setup === 'nearby'}
                inviteNow={setup === 'invite'}
                codeNow={setup === 'code'}
                nearNow={setup === 'near'}
                detailsNow={!!initial && setup === 'details'}
                shown={!hiddenKey}
                onLook={setChatLook}
              />
            </View>
          )}
          {hiddenKey && callOnly ? (
            <View style={layout.gone}>
              <SpeechPlaceProvider value={speechPlace}>
                <Chat hiddenKey={hiddenKey} pocket={hiddenPlace?.pocket ?? 0} shown={false} callOnly onHidden={closeHidden} onLook={() => undefined} />
              </SpeechPlaceProvider>
            </View>
          ) : null}
          {/* Until the call answered with no PIN comes, the nameless call screen says it connects, with End. */}
          {hiddenKey && callOnly && !currentCall() ? <HiddenCallWaiting onEnd={closeHidden} /> : null}
          {hiddenKey && callOnly ? null : hiddenKey ? (
            <SpeechPlaceProvider value={speechPlace}>
              <Chat hiddenKey={hiddenKey} pocket={hiddenPlace?.pocket ?? 0} shown onHidden={closeHidden} onChangePassword={() => (alone ? passwordFirst() : setAsking(true))} onGiveWay={lock.passwordLock ? () => (alone ? passwordFirst() : setGiving(true)) : undefined} onLook={setChatLook} />
            </SpeechPlaceProvider>
          ) : null}
          <PasswordSheet
            visible={asking}
            title={t('Change hidden chats PIN')}
            repeat
            warnWeak
            submitLabel={t('Save')}
            onClose={() => setAsking(false)}
            onSubmit={async (password) => {
              await setHiddenPassword(currentSpace().space, hiddenPlace?.pocket ?? 0, password, hiddenKey);
              setAsking(false);
            }}
          />
          {hiddenPlace && giving ? <HiddenWaySheet place={hiddenPlace} onClose={() => setGiving(false)} /> : null}
        </KeyboardPaddedView>
      </ScreenBackdrop>
    </ChatTheme>
  );
}

/** Said where hidden chats opened from the password screen, with no password given, may not do something. */
function passwordFirst() {
  ask(
    t('Open Erevos with its password first'),
    t('These hidden chats are open from the lock screen, and the rest of Erevos is still locked. For this, close them, open Erevos with its password, and then open them with their PIN.'),
    [{ text: t('OK') }],
  );
}

/** Back to the screen before, or home when the chat was opened first; or `onPress`. */
function BackButton({ onPress }: { onPress?: () => void }) {
  const leave = useLeaveChat();
  const { colors, look } = useTheme();
  // Clear view (Κ4): «‹ Back» in words, framed, 56 dp high.
  if (look.clear) {
    return (
      <Pressable
        onPress={onPress ?? leave}
        accessibilityRole="button"
        accessibilityLabel={t('Back')}
        hitSlop={8}
        style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: CLEAR_TARGET, paddingHorizontal: 10, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border }, pressed && { backgroundColor: colors.surfaceAlt }]}
      >
        <BackIcon color={colors.text} size={24} />
        <Text variant="bodyStrong">{t('Back')}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={onPress ?? leave}
      accessibilityRole="button"
      accessibilityLabel={t('Back')}
      hitSlop={8}
      style={({ pressed }) => [layout.back, pressed && { opacity: 0.6 }]}
    >
      <BackIcon color={colors.text} size={24} />
    </Pressable>
  );
}

// One chat: the space's own (`hiddenKey` null), or hidden chats, sealed with that key, in the
// space's `pocket` of them.
function Chat({ hiddenKey, pocket = 0, initial = null, at = null, initialCall = null, linkNumber = '', relaySettings = false, nearbyOpen = false, inviteNow = false, codeNow = false, nearNow = false, detailsNow = false, shown, callOnly = false, onHidden, onChangePassword, onGiveWay, onLook }: {
  hiddenKey: StoreKey | null;
  pocket?: number;
  initial?: string | null;
  /** The tag of a message of the `initial` chat to go to once it shows. */
  at?: string | null;
  /** A call to start with the `initial` contact once the chat is loaded. */
  initialCall?: 'voice' | 'video' | null;
  /** A phone number to link to the `initial` contact. */
  linkNumber?: string;
  /** Opens with For advanced users open, the relay's own settings (Settings → Relay). */
  relaySettings?: boolean;
  /** New chat with its phones nearby open, where they are turned on. */
  nearbyOpen?: boolean;
  /** Opens with Invite someone's QR code showing (the home screen's Invite), when this phone can invite. */
  inviteNow?: boolean;
  /** Opens on I have their code: an invite or a link to scan, paste or type (First steps' I have an invite). */
  codeNow?: boolean;
  /** Opens on Near me: someone beside you scans your QR code, or you scan theirs (the first home's They are beside me). */
  nearNow?: boolean;
  /** Opens with the `initial` chat's details showing (a contact's card, the unified contact card). */
  detailsNow?: boolean;
  shown: boolean;
  /** Hidden chats run only for a call answered with no PIN (ChatScreen): its screen shows no name, and they close as it ends. */
  callOnly?: boolean;
  /** Closes the hidden chats. */
  onHidden?: () => void;
  onChangePassword?: () => void;
  /** Opens what the lock screen takes for these hidden chats, where Erevos has a password lock. */
  onGiveWay?: () => void;
  /** Told the look of the chat in view while this one shows: its contact's own, or none. */
  onLook: (look: ChatLook | null) => void;
}) {
  // Bumped when a phone nearby links or goes, or a contact is heard nearby (lib/nearby.ts).
  const [, setNearbyChanged] = useState(0);
  // Whether this phone carries messages from phones nearby to their relays (lib/nearby.ts), and
  // whether it looks for Erevos on the same Wi-Fi (lib/radio.ts).
  const [carrying, setCarrying] = useState(true);
  // Whether this phone looks for phones nearby at all: off unless turned on (lib/nearby-links.ts).
  const [nearbyOn, setNearbyOn] = useState(false);
  const [lanOn, setLanOn] = useState(true);
  // Whether this phone makes the preview of a link it sends, in the space's chats (SpaceData.previews),
  // and whether only through Tor (SpaceData.previewsTor).
  const [previews, setPreviews] = useState(false);
  const [previewsTor, setPreviewsTor] = useState(false);
  // Whether the space's contacts see when it was last open, and it sees theirs (SpaceData.lastSeen).
  const [lastSeenOn, setLastSeenOn] = useState(true);
  // Whether the space's chats and groups say «typing…» (SpaceData.sayTyping, #123).
  const [sayTypingOn, setSayTypingOn] = useState(true);
  // With it on, whether they are told, unasked, that Erevos opened (SpaceData.tellOpen).
  const [tellOpenOn, setTellOpenOn] = useState(true);
  // Whether these hidden chats say a message came while they are closed (lock/hidden-watch.ts).
  const [watched, setWatched] = useState(false);
  // Whether these hidden chats receive while closed, as the space's chats do (lock/hidden-keep.ts).
  const [receiving, setReceiving] = useState(false);
  // The name these hidden chats go by (lib/my-name.ts): null until read.
  const [placeName, setPlaceName] = useState<string | null>(null);
  // Whether a dot on the search of the space's chats says these hidden chats have a message unread (SpaceData.sign, lib/unread-signs.ts).
  const [placeSign, setPlaceSign] = useState(false);
  // Whether the lock screen says it too: by the light behind the mark, and by a dot beside Pattern (SpaceData.lockLight, lockDot).
  const [lockSigns, setLockSigns] = useState({ lockLight: false, lockDot: false });
  // Whether the Collection is on, for its way in at the top of hidden chats (lib/modules.ts).
  const modules = useModules();
  // Direct connections (lib/direct.ts), read again as the switch or a Tor setting changes: never of hidden chats.
  // Direct connections (lib/direct.ts): hidden chats call and say «typing…» straight too.
  const directConnections = useDirectNow();
  const watchedNow = useRef(false);
  watchedNow.current = watched || receiving;
  // The links of these chats' own devices (lib/devices.ts): the space's, or these hidden chats' own,
  // which the space's never hear of. What the phone keeps for both, a linked device leaves to it.
  const placeLinked = () => (hiddenKey ? placeLinksNow(currentSpace().space, pocket) : null);
  const linkHere = () => (hiddenKey ? (placeLinked()?.accountLink() ?? null) : accountLink());
  // Whether these chats are still open: false once they close and this screen goes.
  const hiddenOpen = useRef(true);
  useEffect(
    () => () => {
      hiddenOpen.current = false;
    },
    [],
  );
  // These hidden chats' own Chat with myself (components/myself-chat.tsx): whose notes, the phone
  // telling their reminders only while the place receives closed; the notes, for its row at the
  // top of their chats; and whether it shows in place of them.
  const notesAt = useMemo<NotesAt | null>(
    () => (hiddenKey ? { place: { holder: hiddenHolder(pocket), space: currentSpace().space, key: hiddenKey }, arm: receiving } : null),
    [hiddenKey, pocket, receiving],
  );
  const [placeNotes, setPlaceNotes] = useState<Note[] | null>(null);
  const [myselfShown, setMyselfShown] = useState(false);
  // In hidden chats, one of their groups shown over them (components/group-chat.tsx), or a new one being made.
  const [shownGroup, setShownGroup] = useState<string | null>(null);
  const [makingGroup, setMakingGroup] = useState(false);
  const [placeGroupList, setPlaceGroupList] = useState<InboxGroup[]>([]);
  // What changed of the events of other calendars sent from these hidden chats, asked of the owner
  // over them as they open, and by their Agenda (components/calendar-asks.tsx): nothing goes before Yes.
  const [asks, setAsks] = useState<Asks>(NO_ASKS);
  const asksAt = useRef(0);
  const hiddenEvents = useRef<Pick<NonNullable<AgendaChats['hidden']>, 'send' | 'cancel'> & Pick<AgendaChats, 'waiting'>>({ waiting: async () => [], send: () => Promise.reject(new Error(notOpen())), cancel: () => Promise.reject(new Error(notOpen())) });
  // These hidden chats' own, for an appointment proposed from their Agenda: it opens there, never outside.
  const agendaFrom = useRef({ contacts: [] as ContactInfo[], groups: [] as InboxGroup[] });
  const agendaChats = useMemo<AgendaChats>(
    () => ({
      list: async () => [
        ...agendaFrom.current.contacts.filter((c) => !c.request).map((c) => ({ to: `${CONTACT_PREFIX}${c.identity}`, name: label(`${CONTACT_PREFIX}${c.identity}`, agendaFrom.current.contacts) })).sort((a, b) => a.name.localeCompare(b.name)),
        ...agendaFrom.current.groups.filter((g) => g.status === 'in').map((g) => ({ to: `group:${g.id}`, name: g.name })),
      ],
      propose(to, draft) {
        handAppointment(to, draft);
        this.open(to);
      },
      open(to) {
        setMyselfShown(false);
        if (to.startsWith('group:')) setShownGroup(to.slice('group:'.length));
        else setSelected(to);
      },
      waiting: () => hiddenEvents.current.waiting(),
      hidden: { send: (...what) => hiddenEvents.current.send(...what), cancel: (chat, i) => hiddenEvents.current.cancel(chat, i), asked: setAsks },
    }),
    [],
  );
  useEffect(() => {
    if (!notesAt) return;
    let live = true;
    const load = () =>
      myNotes(notesAt).then((list) => {
        if (!live) return;
        setPlaceNotes(list);
        // An appointment agreed meanwhile rings too, where the place's reminders do.
        if (notesAt.arm) armReminders(list);
      }, () => undefined);
    void load();
    const off = onNotesChanged(() => void load());
    return () => {
      live = false;
      off();
    };
  }, [notesAt]);
  const [watchNote, setWatchNote] = useState('');
  // Whether these hidden chats ring their contacts' calls while closed (lock/hidden-ring.ts), and
  // their ring queue, kept with the place (its own relay). Only set for hidden chats.
  const [ringing, setRinging] = useState(false);
  const [ringQueue, setRingQueue] = useState<Queue | null>(null);
  const [ringNote, setRingNote] = useState('');
  // What Settings → Notifications → In the background lets these hidden chats do while closed, as
  // last read: their switches below save either way, and say so when it lets them do nothing yet.
  const [background, setBackground] = useState<{ on: boolean; notices: boolean } | null>(null);
  // Set while a preview is being made, so the words do not go twice.
  const previewing = useRef(false);
  const editGoing = useRef(false);
  const [directOn, setDirectOn] = useState(!SAMSUNG);
  const [awareOn, setAwareOn] = useState(!SAMSUNG);
  const [contacts, setContacts] = useState<ContactInfo[]>([]);
  agendaFrom.current = { contacts, groups: placeGroupList };
  // Android asks whether Erevos may show notices once there is someone to hear from, so a first
  // message that comes in the background shows (FABLE! ο2; lib/background.ts wantNotices).
  const anyContact = contacts.length > 0;
  useEffect(() => {
    if (anyContact) wantNotices();
  }, [anyContact]);
  const [selected, setSelected] = useState<string | null>(initial);
  // Counts the times a hidden place's chat was opened from outside, so what was handed to it goes even if it was open already.
  const [arrival, setArrival] = useState(0);
  // Opening a chat slowly is noted (lib/slow-open.ts), saying only whether it is a group.
  useSlowOpen('chat', 'open', selected ?? '', selected?.startsWith(CONTACT_PREFIX) ? 'contact' : 'other');
  // A chat locked with a PIN of its own (lock/chat-pin.ts) shows only once its PIN is typed, until
  // another chat shows, this one closes, or Erevos was away more than RELOCK_MS. Meanwhile nothing
  // is read or told from it. None asks in hidden chats.
  const [unlocked, setUnlocked] = useState('');
  useEffect(() => setUnlocked((was) => (was === selected ? was : '')), [selected]);
  useEffect(() => {
    let away = 0;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') away = Date.now();
      else if (state === 'active' && away) {
        if (Date.now() - away > RELOCK_MS) setUnlocked('');
        away = 0;
      }
    });
    return () => subscription.remove();
  }, []);
  const gated = !hiddenKey && !!selected && selected !== unlocked && contacts.some((c) => c.locked && `${CONTACT_PREFIX}${c.identity}` === selected);
  // What asks for a PIN in a chat's details: a new one to lock it with, or its own to take it off.
  const [pinAsk, setPinAsk] = useState<'on' | 'off' | null>(null);
  // Whether the chat's own notifications show (Chat details → Notifications).
  const [notifying, setNotifying] = useState(false);
  // What the line «Their phone does not seem to have taken them yet» opens (#227, components/phone-takes.tsx).
  const [takesOpen, setTakesOpen] = useState(false);
  // The wait each contact's line was put away for (✕, components/phone-takes.tsx TakesLine), until
  // the contact keeps it (E2E.putTakes), which is what holds after this screen.
  const takesPut = useRef(new Map<string, number>());
  const [, takesPutAgain] = useState(0);
  const lock = useLock();
  const [messages, setMessages] = useState<Message[]>([]);
  // A message passed on from an SMS conversation (lib/forward.ts) starts in the field.
  const { draft, empty: nothingTyped } = useDraft(() => (initial ? (forwardedTo(initial)?.text ?? '') : ''));
  // What was typed in each chat and not sent, while this screen is up: a chat left keeps its words
  // for when it opens again, and another chat never starts with them (a PIN-locked one's least of all).
  const drafts = useRef(new Map<string, string>());
  const draftOf = useRef(selected);
  const [note, setNote] = useState('');
  // The text that did not go and is back in the field, with why: a strip over the message bar
  // offers to try again, only in the chat it was for (components/composer.tsx).
  const [problem, setProblem] = useState<{ to: string; reason: string } | null>(null);
  // While the server cannot be reached a while, a strip over the bar says writing goes on as
  // usual, and what waits here, encrypted (components/goes-banner.tsx). Not in hidden chats, as the
  // ways read are the space's own. Hidden by ✕ until it says something else.
  const waysRead = useWays(WAYS_EVERY);
  const goesRead = !hiddenKey && waysRead ? whatGoes(waysRead.input) : null;
  const goesShown = useGoesShown(goesRead?.goes ?? null);
  // The VPN of the app is down, and nothing goes without it (#218): the strip above the message bar says so.
  const vpnShown = useVpnNow();
  const vpnWaits = vpnShown.state === 'down' && vpnShown.never;
  const [vpnHidden, setVpnHidden] = useState(false);
  useEffect(() => {
    if (!vpnWaits) setVpnHidden(false);
  }, [vpnWaits]);
  const [goesHidden, setGoesHidden] = useState(0);
  // With no chat open, New chat's pages (components/new-chat-doors.tsx): its first one asks where
  // the other person is, and each answer, and each of the three small buttons under them, is a
  // page of its own. Opened from elsewhere on one of them (the relay's settings, the phones nearby,
  // the home screen's Invite, First steps' I have an invite), Back leaves New chat as it came, not
  // for its first page.
  const [door, setDoor] = useState<Door>(relaySettings || nearbyOpen ? 'advanced' : inviteNow ? 'far' : codeNow ? 'code' : nearNow ? 'near' : 'root');
  const doorFromOutside = useRef(relaySettings || nearbyOpen || inviteNow || codeNow || nearNow);
  const doorNow = useRef(door);
  doorNow.current = door;
  // You are connected, where the doors end: who was just added.
  const [joined, setJoined] = useState<string | null>(null);
  // The contact just added by touch got theirs, but theirs never said it took this one's (#216).
  const [joinedOneWay, setJoinedOneWay] = useState(false);
  // Near me's own QR code: the contact link's, once an invite could not be made (with no internet, say).
  const [nearPlain, setNearPlain] = useState(false);
  // Under For advanced users: which way in shows what it needs, for a phone with no relay yet, and
  // what opens under Nearby, with no internet.
  const [way, setWay] = useState<'invite' | 'own' | 'server' | null>(null);
  const [nearbyShown, setNearbyShown] = useState(nearbyOpen);
  // Where a phone with no relay yet signs in: LPHL's relay, or another typed in its place (Another
  // relay…), whose own provider then names the card (components/relay-signin.tsx).
  const [signInAt, setSignInAt] = useState(START_RELAY);
  const [otherRelay, setOtherRelay] = useState<string | null>(null);
  // The chat's details, over the chat: its picture, name, timer, look, safety number, moving it.
  const [details, setDetails] = useState(false);
  // The chat's media, links and files, each kind apart (components/chat-media.tsx), and the
  // calendar that goes to a day of the chat.
  const [mediaOpen, setMediaOpen] = useState(false);
  // The kind it opens on, from a tab of the details (#145 Θ5).
  const [mediaStart, setMediaStart] = useState<MediaKind | null>(null);
  const [dayPicking, setDayPicking] = useState(false);
  // The chat's own look being chosen, over the chat.
  const [styling, setStyling] = useState(false);
  const insets = useSafeAreaInsets();
  // A narrow phone (360 wide): the top bar's picture is smaller, and "Encrypted" goes without its
  // shield, so the word fits beside the three buttons.
  const windowWidth = useWindowDimensions().width;
  const narrow = windowWidth < 400;
  // In the wide home's pane (#139 Δ3), and wide enough for the contact's details beside the chat.
  const inPane = useContext(ChatPane) !== null;
  const windowWide = windowWidth >= PANEL_WIDTH;
  // The details' width beside a chat in the pane, moved by its edge and kept on this computer (lib/pane-widths.ts).
  const keptDetails = usePaneWidth('details');
  const keptList = usePaneWidth('list');
  const railRoom = RAIL_WIDTHS[useRailShape()];
  const detailsHidden = useDetailsHidden();
  const listRoomNow = paneWidth(keptList ?? listWidth(windowWidth), windowWidth, detailsRoomOf(detailsHidden, keptDetails), railRoom);
  const shownDetailsWidth = paneWidth(keptDetails ?? DETAILS_WIDTH, windowWidth, listRoomNow, railRoom, DETAILS_MOST);
  const [relayUrl, setRelayUrl] = useState('');
  const [relayToken, setRelayToken] = useState('');
  // Our relay's key for sealed sends, put in our link so contacts on other relays can reach us.
  const [ownRelayKey, setOwnRelayKey] = useState('');
  // A ticket for a place on our relay, put in our link for whoever adds us with no relay of their own,
  // only once chosen for the link shown now: each time the chat opens, the link goes without one.
  const [sharePlace, setSharePlace] = useState(false);
  const [ownTicket, setOwnTicket] = useState('');
  const [placeNote, setPlaceNote] = useState('');
  // The second relay for two-hop sending (lib/relay.ts), empty when not used.
  const [viaUrl, setViaUrl] = useState('');
  const [viaToken, setViaToken] = useState('');
  // A lent token works on the relay that lent it only: with another relay typed in, it goes.
  const typedRelay = useTyped(relayUrl, (url) => {
    if (isLentToken(relayToken) && !sameRelay(url, relayUrl)) setRelayToken('');
    setRelayUrl(url);
  });
  const typedToken = useTyped(relayToken, setRelayToken);
  const typedVia = useTyped(viaUrl, setViaUrl);
  const typedViaToken = useTyped(viaToken, setViaToken);
  const [ownQueue, setOwnQueue] = useState<Queue | null>(null);
  // The queue the contact link names, while it is not the own queue (lib/queue-move.ts), and who is
  // blocked here. The moves of this chat's own queue: the space's, or these hidden chats' own.
  const [linkQueue, setLinkQueue] = useState<Queue | null>(null);
  const [blocked, setBlocked] = useState<Blocked[]>([]);
  const mover = useRef<QueueMove | null>(null);
  const [contactDraft, setContactDraft] = useState('');
  // Whose contacts these chats' are (lib/sealed-contacts.ts): the space's, or these hidden chats' only.
  const contactsPlace = useMemo<SealedPlace>(() => {
    const { space, key } = currentSpace();
    return { holder: hiddenKey ? hiddenHolder(pocket) : 'space', space, key: hiddenKey ?? key };
  }, [hiddenKey, pocket]);
  // A contact just added here, under Add a contact, that has no name: offered to connect
  // to one of my contacts (components/connect-picker.tsx), whose name it then takes. Its chat shows
  // the offer until another chat shows, it gets a name, or Not now.
  const [connecting, setConnecting] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [pickNote, setPickNote] = useState('');
  // The hidden chats lent to the contacts screens, which are these when hidden (null until they are).
  const hiddenLent = useOpenHiddenPlace();
  const among: Among = hiddenKey ? hiddenLent : 'space';
  const canConnect = useCanConnect(among);
  const [showQr, setShowQr] = useState(false);
  // Whether the relay proved its key (components/relay-key-note.tsx): New chat says how this phone
  // connects only while something needs saying (#11).
  const relayKeyCheck = useRelayCheck(relayUrl.trim());
  // Your contact link in short, as a contact card (lib/sms-relay.ts contactCard): the QR code shown
  // and the link shared, small enough for any camera; null while there is none. `bigQr`: the long
  // link's QR code instead, which works with no internet, near.
  const [card, setCard] = useState<string | null>(null);
  const [bigQr, setBigQr] = useState(false);
  // Link for a website (components/website-link.tsx), from the space's contact link.
  const [webLinking, setWebLinking] = useState(false);
  // An invite's link pasted on a phone with no relay yet.
  // With when their account's linked devices last changed (`devices`, ms), or 0 while it has none this chat knows of.
  // Introductions (lib/intros.ts): changes as one is made, answered or comes. `introducing`: the
  // contact chosen to introduce the open chat's contact to, while choosing.
  const [introTick, setIntroTick] = useState(0);
  const [introducing, setIntroducing] = useState<string | null>(null);
  const [introNote, setIntroNote] = useState('');
  const [safety, setSafety] = useState<{ peer: string; number: string; devices: number; code: string; verified: number; note: string } | null>(null);
  // Checking by touching phones, while the safety number shows (#216).
  const [touchCheck, setTouchCheck] = useState(false);
  // The contact being named, and the name typed so far.
  const [renaming, setRenaming] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  // The part of the details opened under its row: the picture, the timer, or moving the chat.
  const [opened, setOpened] = useState<'picture' | 'timer' | 'move' | 'space' | 'back' | 'starred' | null>(null);
  // Moving the chat into the hidden chats: the PIN typed, whether new hidden chats are being
  // started with it (asked a second time), what went wrong, and while it moves.
  const [pinDraft, setPinDraft] = useState('');
  const [startingNew, setStartingNew] = useState(false);
  // A short PIN for new hidden chats is taken only once asked for again (components/PasswordSheet.tsx).
  const [weakPinSeen, setWeakPinSeen] = useState<string | null>(null);
  const weakNewPin = startingNew && isWeakSecret(pinDraft);
  // The place, of the space's POCKETS, new hidden chats are started in: the owner remembers which
  // they used, as nothing on the phone can tell.
  const [newPocket, setNewPocket] = useState<number | null>(null);
  const [moveNote, setMoveNote] = useState('');
  // The password of the space a chat moves into (moveToOtherSpace).
  const [passwordDraft, setPasswordDraft] = useState('');
  // That space has no relay yet: whether it is offered this space's (a second tap moves with it).
  const [relayOffer, setRelayOffer] = useState(false);
  const [moving, setMoving] = useState(false);
  const router = useRouter();
  const leaveChat = useLeaveChat();
  const [e2e, setE2E] = useState<E2E | null>(null);
  // The space's chats as soon as they are open, before a look at the relay under way ends (held):
  // only for this phone's contact link and QR codes, which need no look to end, so New chat shows
  // them at once. Everything else waits for e2e.
  const [earlyE2E, setEarlyE2E] = useState<E2E | null>(null);
  const linkE2E = e2e ?? earlyE2E;
  // The hidden chats' live shares (lib/live-place.ts hiddenLive) go through their own chats while
  // they are open, never over LoRa, and stop, told to each, as they close.
  const liveSend = useRef<(identity: string, extra: Extra) => Promise<unknown>>(async () => undefined);
  useEffect(() => {
    if (!hiddenKey || !e2e) return;
    hiddenLive.setWays({
      tell: (identity, extra) => liveSend.current(identity, extra).then(() => undefined),
      small: async () => false,
      loraUp: () => false,
      slowFor: () => false,
      wantSmall: async () => undefined,
    });
    return () => {
      void hiddenLive.stopAll().finally(() => hiddenLive.clear());
    };
  }, [hiddenKey, e2e]);
  // Chats imported into this space, or into these hidden chats: theirs, kept only in their chats.
  const [archive, setArchive] = useState<Archive | null>(null);
  // Counts the changes to what was imported made here (lock/archive.ts changes in place).
  const [archiveTick, setArchiveTick] = useState(0);
  // What bringing in a chat from the details has to say.
  const [importSaid, setImportSaid] = useState('');
  // The next message disappears, this long (seconds) after it is read: the stopwatch in the bar.
  const [vanishing, setVanishing] = useState(false);
  const [vanishFor, setVanishFor] = useState(3600);
  // The message whose menu is open (held down), the one the next is an answer to, and the one just
  // gone to, lit a moment.
  const [menuFor, setMenuFor] = useState<Message | null>(null);
  // Each opening of a message's menu, so each is a menu of its own (components/message-menu.tsx).
  const [menuTurn, setMenuTurn] = useState(0);
  // A voice message being written out (components/speech-sheet.tsx): how its sound is read.
  const [hearing, setHearing] = useState<(() => Promise<Uint8Array | null>) | null>(null);
  // The text of the message being translated (components/translate-sheet.tsx), or null.
  const [translating, setTranslating] = useState<string | null>(null);
  // A message to be reminded of, and a calendar file's events to add as reminders (#115).
  const [reminding, setReminding] = useState<RemindOf | null>(null);
  const [icsEvents, setIcsEvents] = useState<IcsEvent[] | null>(null);
  const [remindingThem, setRemindingThem] = useState(false);
  const [replying, setReplying] = useState<Message | null>(null);
  // A thread of the chat shown alone, by the tag of its first message (null: the whole chat), as in a group.
  const [threadRoot, setThreadRoot] = useState<string | null>(null);
  // The thread shows only once it has found its end (#222): as a chat opens it is drawn first from
  // its start, then at its end with part of its messages, then again as the rest is read; each of
  // those, drawn, was a flash. It stays not shown until what it shows is read (its messages, the SMS
  // with their number: settleCan, set below) and its size has not changed for SETTLE_QUIET_MS, at most
  // SETTLE_MOST_MS from the opening, and its messages rise then as a staircase, on one clock (#222,
  // APK 146). Anew as another chat opens, as a chat locked with its own PIN opens with it (ν1), and as
  // a thread of answers shows alone, or the chat again after it.
  const openKey = selected ? `${selected}|${gated ? 'pin' : ''}|${threadRoot ?? ''}` : '';
  const [settled, setSettled] = useState(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settleCan = useRef(false);
  const openedAt = useRef(0);
  const settleSoon = () => {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => (settleCan.current || Date.now() - openedAt.current >= SETTLE_MOST_MS ? setSettled(true) : settleSoon()), SETTLE_QUIET_MS);
  };
  useLayoutEffect(() => {
    openedAt.current = Date.now();
    setSettled(false);
    settleSoon();
    const most = setTimeout(() => setSettled(true), SETTLE_MOST_MS);
    return () => {
      clearTimeout(most);
      if (settleTimer.current) clearTimeout(settleTimer.current);
    };
    // As each opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey]);
  // Its messages rise in as it opens, with the motion effects on (#139 Ε6, #222).
  const rise = useThreadRise(openKey, !settled);
  const threadOpening = rise.opening;
  // The message of ours the bar gives new words, while it does (sendEdit).
  const [editing, setEditing] = useState<Message | null>(null);
  // One of the SMS among the messages held down, and the one being passed on (lib/sms-chat.ts).
  const [smsMenuFor, setSmsMenuFor] = useState<SmsMessage | null>(null);
  const [smsForwarding, setSmsForwarding] = useState<SmsMessage | null>(null);
  const [lit, setLit] = useState<number | string | null>(null);
  // Which of the pinned messages shows over the thread, counted from the latest.
  const [pinShown, setPinShown] = useState(0);
  // What is looked for in the chat (null: no search), and which of what it found is gone to, from the latest.
  const [searching, setSearching] = useState<string | null>(null);
  const [searchAt, setSearchAt] = useState(0);
  // Which rows of the thread are in sight (components/message-list.tsx): the photos near them are read.
  const seenRows = useRef({ from: 0, to: -1 });
  const [nearShown, setNearShown] = useState<FileRef[]>([]);
  const nearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [importedMenuFor, setImportedMenuFor] = useState<LinkedMessage | null>(null);
  // The imported sound playing (its file's id), as far as `played`.
  const [playingFile, setPlayingFile] = useState<string | null>(null);
  const rowDo = useRef<RowActs | null>(null);
  const rowActs = useMemo(() => steadyActs(rowDo), []);
  // The chat's messages chosen to copy, forward or delete together (components/select-bar.tsx), by id.
  const selection = useSelection<number>();
  // Another chat shown ends the choosing and the thread, and so does Back, the choosing first.
  useEffect(() => {
    selection.clear();
    setThreadRoot(null);
  }, [selected]);
  useEffect(() => {
    if (!selection.on && !threadRoot) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selection.on) selection.clear();
      else setThreadRoot(null);
      return true;
    });
    return () => subscription.remove();
  }, [selection.on, threadRoot]);
  // A page of New chat goes back to its first one, with the phone's Back too; a page New chat was
  // opened on from elsewhere leaves it, as it came.
  const doorBack = !selected && door !== 'root' && !doorFromOutside.current;
  function leaveDoor() {
    setDoor('root');
    setJoined(null);
  }
  // To a page from the first one: New chat is its own from then on, wherever it was opened from.
  function openDoor(to: Door) {
    doorFromOutside.current = false;
    setNote('');
    setDoor(to);
  }
  useEffect(() => {
    if (!doorBack || !shown) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      leaveDoor();
      return true;
    });
    return () => subscription.remove();
  }, [doorBack, shown]);
  useEffect(() => {
    if (door !== 'near') setNearPlain(false);
  }, [door]);
  // A chat opened leaves New chat on its first page, for when the chat is left.
  useEffect(() => {
    if (!selected) return;
    doorFromOutside.current = false;
    setDoor('root');
    setJoined(null);
  }, [selected]);
  // How far above the chat's bottom its thread ends, where Undo shows (components/undo-bar.tsx).
  const edges = useRef({ height: 0, end: 0 });
  const [undoAt, setUndoAt] = useState(0);
  const goal = useRef(at);
  const receipts = useRef<Receipts>({});
  // Contacts who asked whether this phone is open, to answer with the next look at the relay.
  const answers = useRef(new Set<string>());
  // Has the next look at the relay start as the one under way ends (toldLeft).
  const lookAgain = useRef<() => void>(() => undefined);
  // Now, a few seconds behind at most: until when a contact shows open is checked against it.
  const [now, setNow] = useState(Date.now());
  const voiceParts = useRef(new VoiceAssembler());
  // In hidden chats: what a contact's phone could not take yet, though it went to their linked
  // devices, tried again for it while they stay open (lib/waiting.ts Owed).
  const owed = useRef(new Owed());
  const photosSheet = usePhotosSheet();
  const paperScan = usePaperScan();
  const recorder = useVoiceRecorder();
  // Walkie-talkie (Talkie): smaller recordings that play as they come where the chat is open.
  const talkRecorder = useVoiceRecorder(true);
  const [talkies, setTalkies] = useState<Set<string>>(new Set());
  // The next voice message goes to be heard once (lib/see-once.ts), as the "+" panel said.
  const [hearOnce, setHearOnce] = useState(false);
  // Whether what is recording now is walkie-talkie.
  const recordingTalk = useRef(false);
  // The chat open and seen now, whose walkie-talkie messages play as they come.
  const listening = useRef<string | null>(null);
  // While the microphone is held, and the recording it started.
  const [talking, setTalking] = useState(false);
  const holding = useRef(false);
  const recording = useRef<Promise<boolean> | null>(null);
  const longest = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The chat the recording is for, taken at its start: it goes only there (#145 Θ4, FABLE! θ1).
  const talkingTo = useRef<string | null>(null);
  // Let go of on purpose (slid away), so nothing is said of it.
  const letGo = useRef(false);
  // A voice message stopped to listen to first (#145 Θ4), for the chat it was recorded in: in
  // memory only, waiting there if the chat is left (lib/voice-kept.ts), and replaced by the next recording.
  const [heard, setHeard] = useState<{ audio: Uint8Array; ms: number; peer: string } | null>(null);
  const [heardPlaying, setHeardPlaying] = useState(false);
  // The voice message playing, in this chat or another (lib/voice-now.ts).
  const sounding = useVoiceNow();
  const voiceChat = (peer: string) => (hiddenKey ? `hidden:${pocket}:${peer}` : peer);
  const voiceOf = (message: Message) => (sounding && sounding.tag === message.tag && sounding.chat === voiceChat(message.peer) ? sounding : null);
  // How far the other sound playing (one imported, one to hear once) has played, milliseconds, and
  // how to stop it, or the recording listened to.
  const [played, setPlayed] = useState(0);
  const stopPlaying = useRef<(() => void) | null>(null);
  // Voice messages written out here (components/speech-sheet.tsx), by id, shown under each while the
  // chat is open: in memory only, never kept.
  const [wordsOf, setWordsOf] = useState<ReadonlyMap<number, string>>(new Map());
  const [hearingId, setHearingId] = useState<number | null>(null);
  // Where this chat's calls belong (lib/calls.ts): the space's, or these hidden chats', which
  // seal with this chat's own keys and keep their lines here. Its functions use this render's state.
  const latest = useRef({ send: async (_identity: string, _extra: Extra) => undefined as unknown, line: (_message: Kept) => undefined as void, keep: (_history: History | null, _peer: string, _mine: boolean, _piece: Taped): Promise<void> => Promise.reject(new Error('Not open.')), name: (peer: string) => peer, relay: () => Promise.resolve(null as CallRelay | null), me: (): string => '', ipKeep: (): IpKeep | undefined => undefined, chats: (): E2E | null => null });
  const hiddenCalls = useRef<CallPlace>({
    send: async (identity, signal) => {
      await latest.current.send(identity, { call: signal });
    },
    callRelay: () => latest.current.relay(),
    line: (peer, mine, text) => latest.current.line(callLineMessage(peer, mine, text, 0)),
    keep: (peer, mine) => {
      const kept = history.current;
      return (piece) => latest.current.keep(kept, peer, mine, piece);
    },
    check: (peer) => {
      const chats = latest.current.chats();
      const kept = history.current;
      return checkHand(async () => {
        if (!chats || !kept || latest.current.chats() !== chats || history.current !== kept) throw new Error('Its chats closed.');
        return chats;
      }, peer.slice(CONTACT_PREFIX.length));
    },
    name: (peer) => latest.current.name(peer),
    me: async () => latest.current.me(),
    ipKeep: () => latest.current.ipKeep(),
    // In SPEED, straight between the two phones as the space's calls are (lib/space-calls.ts direct),
    // but for a chat set to go only through Tor.
    direct: async (identity) => {
      const chats = latest.current.chats();
      if (!chats || !directNow() || chats.torChat(identity)) return null;
      return callHelpers(await loadCurrentSpaceData());
    },
    torChat: async (identity) => latest.current.chats()?.torChat(identity) ?? false,
    frames: true,
  });
  hiddenCalls.current.nameless = callOnly;
  hiddenCalls.current.pocket = () => (hiddenKey ? pocket : null);
  // The chat over a video call (#145 Ξ, lib/call-chat.ts): this screen's messages and its Send, read when the call asks.
  // Only this screen's own contacts (its space, or its hidden place), and never a chat with a PIN
  // that is not open with it now (FABLE! ξ1, ξ3); call lines and other kinds stay out (ξ2).
  const forCall = useRef({ messages: [] as Message[], contacts: [] as ContactInfo[], unlocked: '', hidden: false, send: (_peer: string, _text: string) => Promise.resolve() });
  forCall.current = { messages, contacts, unlocked, hidden: !!hiddenKey, send: (peer, text) => send(0, false, { text }, peer) };
  useEffect(() => {
    const contactOf = (peer: string) => forCall.current.contacts.find((c) => `${CONTACT_PREFIX}${c.identity}` === peer);
    const closed = (peer: string) => !forCall.current.hidden && !!contactOf(peer)?.locked && forCall.current.unlocked !== peer;
    return setCallChat({
      has: (peer) => !!contactOf(peer),
      closed,
      lines: (peer) => (closed(peer) ? [] : lastLines(forCall.current.messages.filter((m) => !isCallLine(m.text)), peer)),
      send: (peer, text) => (closed(peer) ? Promise.reject(new Error(t('This chat has a PIN. Open it with its PIN to write here.'))) : forCall.current.send(peer, text)),
    });
  }, []);
  useEffect(() => callChatChanged(), [messages]);
  // A contact checked in a call (lib/call-check.ts) shows as such here at once.
  useEffect(
    () =>
      onCallCheck(() => {
        const chats = latest.current.chats();
        if (!chats) return;
        setContacts(chats.contacts());
        setSafety((now) => now && { ...now, verified: chats.verifiedAt(now.peer.slice(CONTACT_PREFIX.length)), note: '' });
      }),
    [],
  );
  const callPlace = hiddenKey ? hiddenCalls.current : spaceCalls;
  // Answered with no PIN: once the call it answered has come and ended, or none came in time, the
  // hidden chats close again, having shown nothing.
  useEffect(() => {
    if (!callOnly) return;
    return watchAnswered(() => onHidden?.(), { onCallChange, inCall: () => !!currentCall() || tapeKeeping() });
  }, [callOnly]);
  // Erevos shows, and not behind the password screen, where the screens stay while the space goes
  // on (app/_layout.tsx, #220): there nothing is read, typed or told from a chat.
  // Hidden chats show also with their space still locked, opened with their pattern (lock/hidden-way.ts).
  const showsNow = hiddenKey ? placeAppShown : appShown;
  const [appActive, setAppActive] = useState(() => showsNow());
  const [loaded, setLoaded] = useState(false);
  // The relay settings as kept on the phone, as far as this chat knows: read when it opened, saved
  // by it since, or written by another screen meanwhile (followRelay). Null until read.
  const storedRelay = useRef<RelaySettings | null>(null);
  // Contacts from before messages were encrypted (routes) still kept: the next save clears them.
  const routesLeft = useRef(false);
  // What another screen wrote to the relay settings, as the token a sign-in on another screen of
  // this chat gave: taken here too, so this one goes on with it, and never saves the one from before.
  function followRelay(data: SpaceData) {
    setHomeUrl(data.spare.url);
    setHomeToken(data.spare.token);
    const was = storedRelay.current;
    if (!was) return;
    const now = relaySettingsOf(data);
    const changed = changedRelaySettings(was, now);
    storedRelay.current = now;
    if ('url' in changed) setRelayUrl(now.url);
    if ('token' in changed) setRelayToken(now.token);
    if ('via' in changed) setViaUrl(now.via);
    if ('viaToken' in changed) setViaToken(now.viaToken);
    if ('ownQueue' in changed) setOwnQueue(now.ownQueue);
  }
  const nextId = useRef(1);
  const history = useRef<History | null>(null);
  // Whether the look at the relay the receiver beside the other screens had under way ended (held):
  // until then this chat shows, and is used, but takes nothing from the relay itself, so no message
  // is taken by both.
  const [relayFree, setRelayFree] = useState(false);
  // The ids of the messages shown as the history held them, last it was read whole (shownAnew).
  const fromHistory = useRef<Set<number>>(new Set());
  const showWhole = (whole: Message[]) => {
    const was = fromHistory.current;
    setMessages((list) => {
      const shown = shownAnew(whole, list, was);
      fromHistory.current = new Set(shown.slice(0, whole.length).map((m) => m.id));
      return shown;
    });
  };
  // A message held while the chat opens only to read: its menu opens once the chats are in hand.
  const menuWaiting = useRef<Pick<Message, 'peer' | 'tag' | 'at' | 'mine'> | null>(null);
  useEffect(() => {
    const waiting = menuWaiting.current;
    if (!waiting || !e2e || !history.current) return;
    menuWaiting.current = null;
    const message = messages.find((m) => m.peer === waiting.peer && m.tag === waiting.tag && m.at === waiting.at && m.mine === waiting.mine);
    if (!message) return;
    setNote((was) => (was === t('Erevos is still reading what came. The menu opens in a moment.') ? '' : was));
    setMenuTurn((n) => n + 1);
    setMenuFor(message);
  }, [e2e, messages]);
  // The chats whose messages show at once while the chat opens, only to read (held): what is read
  // then is marked read in their history at once, the one the home screen counts from.
  const openingChats = useRef<SpaceChats | null>(null);
  // The chats once open, whose imported chats shared go and come in rounds (lib/share-rounds.ts)
  // while the screen shows: `sharesClosed` once it no longer does.
  const sharedChats = useRef<SpaceChats | null>(null);
  const sharesClosed = useRef(false);
  // The panel under the message bar ("+"): what to send and how it goes, and choosing when it goes.
  const [attaching, setAttaching] = useState(false);
  const [choosingLater, setChoosingLater] = useState(false);
  // The panel's page for a safety message (lib/safety.ts): how many hours.
  const [choosingSafety, setChoosingSafety] = useState(false);
  const [stickering, setStickering] = useState(false);
  // A message to forward, while its chat is picked, and the space's groups it can go to.
  const [forwarding, setForwarding] = useState<Message[] | null>(null);
  const [forwardGroups, setForwardGroups] = useState<GroupInfo[]>([]);
  // Where the phone was found, to send once it is looked at.
  const [placing, setPlacing] = useState(false);
  const [polling, setPolling] = useState(false);
  // An appointment being proposed in the chat shown: a new one, or one handed over from the Agenda or its own card.
  const [proposing, setProposing] = useState<{ draft: Draft | null } | null>(null);
  const [sketching, setSketching] = useState(false);
  // A contact's card being chosen to send (components/card-share.tsx).
  const [sharingCard, setSharingCard] = useState(false);
  // Who shows typing (lib/typing-shown.ts), kept aside: each word that they are still typing draws
  // nothing again, not the chat nor its rows; only its start and its end do. And when this phone
  // last said it is typing to each.
  const [, setTypingFlip] = useState(0);
  const [typing] = useState(() => typingShown(() => setTypingFlip((n) => n + 1), TYPING_SHOWS));
  useEffect(() => () => typing.stop(), []);
  const typingSaid = useRef(new Map<string, number>());
  // The time picked under "+" for the next message, when nothing was typed yet, or as the field took the picker's place.
  const [laterFor, setLaterFor] = useState<number | null>(null);
  // The time the picker shows while it is open (components/later-picker.tsx).
  const laterShown = useRef(0);
  const [quality, setQuality] = useState<PhotoQuality>('original');
  // How far each file being taken from the relay is, by `${peer}|${tag}`; 'failed' or 'gone' if it did not come.
  const [taking, setTaking] = useState<Record<string, string>>({});
  // Files already tried, so one that failed is taken again only when tapped.
  const tried = useRef(new Set<string>());
  // The photo or file shown on its own, to look at or save; one of an imported message's apart.
  const [viewing, setViewing] = useState<Message | null>(null);
  const [viewingImported, setViewingImported] = useState<FileRef | null>(null);
  // The thread (components/message-list.tsx): only what is near the screen is drawn, from its end up.
  const thread = useRef<MessageListHandle>(null);
  // Where a contact's chat was left: the first of their messages that was new when it opened, taken
  // before they are read.
  const left = useRef<{ peer: string | null; tag: string | null }>({ peer: null, tag: null });
  if (left.current.peer !== selected && messages.length > 0) {
    const first = selected?.startsWith(CONTACT_PREFIX) ? messages.find((m) => m.peer === selected && !m.mine && m.mark < 2) : undefined;
    left.current = { peer: selected, tag: first && first !== messages.find((m) => m.peer === selected) ? first.tag : null };
  }
  const styles = useStyles(makeStyles);
  const { colors, look } = useTheme();
  const barBlur = useGlassBlur();
  // The phone's own blur under the bar (#165), and its lighter glass over it.
  const barGround = useGlassGround();
  // How messages are drawn: the look's bubbles (theme/bubbles.ts).
  const b = useMemo(() => bubbleStyles(look.bubbles, colors, look.textSize, look.chatView), [look.bubbles, colors, look.textSize, look.chatView]);
  // Where this chat's home relay is kept (lib/spare.ts): the space's, or this hidden place's own.
  const spareStore = useMemo(() => (hiddenKey ? hiddenSpare(currentSpace().space, pocket, hiddenKey) : spaceSpare()), [hiddenKey, pocket]);
  // This hidden place's groups (lib/place-groups.ts), the same its receiver has; the space's otherwise (lib/space-groups.ts).
  const placeGroups = useMemo(() => (hiddenKey ? placeGroupsAt(currentSpace().space, pocket, hiddenKey) : null), [hiddenKey, pocket]);
  const takeGroup = (packet: Uint8Array) => (placeGroups ? placeGroups.take(packet) : takeGroupPacket(packet));
  // Its groups listed with its chats, as they change; none shows once it closes or another opens.
  useEffect(() => {
    setShownGroup(null);
    setPlaceGroupList([]);
    if (!placeGroups || !canGroup()) return;
    let active = true;
    let stop = () => undefined as void;
    placeGroups.groups().then(
      (groups) => {
        if (!active) return;
        const read = () => setPlaceGroupList(groups.list());
        read();
        // Their group maps (lib/group-live.ts).
        const stops = [groups.onChange(read), followGroupMap(hiddenLive, groups, (group, who) => joinedWhileSharing(hiddenLive, groups, group, who))];
        stop = () => stops.forEach((s) => s());
      },
      () => undefined,
    );
    return () => {
      active = false;
      stop();
    };
  }, [placeGroups]);
  // Their calls ring while these hidden chats are open (lib/place-groups.ts). Not while they are only
  // for a call answered with no PIN: a group call shows its group's name, so it is kept as missed, as closed.
  useEffect(
    () =>
      placeGroups && !callOnly
        ? answerPlaceGroupCalls(currentSpace().space, pocket, (group, from, signal) => void groupCallSignal(placeGroups.calls, group, from, signal, rtc).catch(() => undefined))
        : undefined,
    [placeGroups, pocket, callOnly],
  );
  const [homeUrl, setHomeUrl] = useState('');
  const [homeToken, setHomeToken] = useState('');
  const [homeNote, setHomeNote] = useState('');
  // A hidden place's home relay is let go of when it closes.
  useEffect(() => () => (hiddenKey ? forgetSpare(spareStore) : undefined), [spareStore]);

  // Where contacts reach this chat: our relay and its key, told to them in our link and messages.
  function here(url = relayUrl): Where {
    return { relay: url.trim(), relayKey: url.trim() === relayUrl.trim() ? ownRelayKey : '' };
  }

  // The space's chat sends through its backup relay (lib/spare.ts) when its own cannot be reached.
  function relayTarget(url = relayUrl): Relay | null {
    return relayFor(url, relayToken, viaUrl, viaToken, spareBackup(spareStore));
  }

  // Tells contacts' phones which of their messages came and were read here, and, while the app
  // shows, that this phone is open, as those who asked wait to hear. What the relay cannot take
  // now is told with the next look at it.
  // `all`: every one now, not some at a time, as no look may follow (closing, or with no relay).
  async function sendReceipts(target: Relay | null, all = !target) {
    // Those due to hear that the app opened, each after a wait of its own (Say when I open Erevos).
    if (e2e) tellOpenLater(e2e, answers.current);
    // What was read is kept with the contact until a message to them says it (E2E.hold): theirs too.
    const due = (e2e?.readDue() ?? []).map((identity) => `${CONTACT_PREFIX}${identity}`);
    // Some at a time (lib/turns.ts): the rest with the next look, at once.
    const tellOne = async (peer: string) => {
      const { got, read } = receipts.current[peer] ?? { got: [], read: [] };
      delete receipts.current[peer];
      answers.current.delete(peer);
      const identity = peer.slice(CONTACT_PREFIX.length);
      const held = e2e?.heldRead(identity) ?? [];
      try {
        await sendToContact(target, identity, '', { got, read, on: showsNow() && !!e2e?.showsNow() ? ONLINE : 0 }, true);
        return true;
      } catch {
        // Sealed, it is no longer kept: kept again, for the next look.
        if (held.length > 0) await e2e?.hold(identity, 'read', held).catch(() => undefined);
        if (got.length + read.length === 0) return false;
        const now = receipts.current[peer] ?? { got: [], read: [] };
        receipts.current[peer] = { got: [...got, ...now.got], read: [...read, ...now.read] };
        return false;
      }
    };
    if (e2e && (await turnsOf(e2e, 'receipts').each([...Object.keys(receipts.current), ...answers.current, ...due], tellOne, all ? Infinity : TELL_FOR))) toldLeft();
  }

  // Gives this chat's newest prekeys to the contacts who have not had them (lib/e2e.ts keysDue),
  // each in a message of its own. What cannot go now goes with the next look at the relay.
  async function sendKeys(target: Relay | null) {
    if (!e2e) return;
    const left = await turnsOf(e2e, 'keys').each(e2e.keysDue(), async (identity) => {
      try {
        await sendToContact(target, identity, '', { keys: true }, true);
        await e2e.keysGiven(identity);
        return true;
      } catch {
        // Tried again with the next look.
        return false;
      }
    }, target ? TELL_FOR : Infinity);
    if (left) toldLeft();
  }

  // Contacts are left to tell: the next look starts as this one ends, and does not wait at the relay.
  function toldLeft() {
    lookNow();
    lookAgain.current();
  }

  function receipt(peer: string, kind: 'got' | 'read', tags: string[]) {
    if (tags.length === 0) return;
    // While the chat opens, the same contacts, of the chats that show at once.
    const chats = e2e ?? openingChats.current?.e2e ?? null;
    const contact = chats?.contacts().find((c) => `${CONTACT_PREFIX}${c.identity}` === peer);
    // A message request hears nothing back, not even that its message came, until accepted.
    if (contact?.request) return;
    // A chat that appears offline holds it until it next writes to them.
    if (contact?.hide) {
      chats!.hold(contact.identity, kind, tags).catch(() => {
        // Not kept: their phone is never told.
      });
      return;
    }
    const now = receipts.current[peer] ?? { got: [], read: [] };
    // A message read needs no word that it came.
    const got = kind === 'got' ? [...now.got, ...tags] : now.got.filter((tag) => !tags.includes(tag));
    const say = (read: string[]) => {
      const kept = receipts.current[peer] ?? { got: [], read: [] };
      receipts.current[peer] = { got: kept.got, read: [...kept.read, ...read] };
      // Said with the next look, which does not wait at the relay first.
      lookNow();
    };
    receipts.current[peer] = { got, read: now.read };
    // What was read is kept with the contact, not in memory alone, until a message to them says it:
    // a phone put away right after reading, before the next look, still says it later (E2E.readDue).
    if (kind === 'read' && contact && chats) chats.hold(contact.identity, 'read', tags).then(lookNow, () => say(tags));
    else say(kind === 'read' ? tags : []);
  }

  // Hands the relay the first packets of conversations started here that it has not taken yet:
  // until it does, the contact cannot read anything else from this chat. Then this chat's newest
  // prekeys for the contacts a packet of whose opened in none of their conversations, so they can
  // start one that opens here (lib/e2e.ts keysOffers). Those of a chat that goes only through Tor
  // go on its own circuits, both kinds.
  async function sendPending(chats: E2E, target: Relay) {
    for (const { identity, sender, relay, relayKey, first, torChat } of chats.pending()) {
      try {
        await sendMessage(sealedTarget(target, { relay, relayKey, torChat }), fromHex(sender), first, 'quiet');
        await chats.firstSent(identity);
      } catch {
        // Tried again with the next message, or the next look at the relay.
      }
    }
    for (const { identity, sender, relay, relayKey, packet, torChat } of await chats.keysOffers()) {
      try {
        await sendMessage(sealedTarget(target, { relay, relayKey, torChat }), fromHex(sender), packet, 'quiet');
        await chats.keysOffered(identity);
      } catch {
        // Tried again with the next message, or the next look at the relay.
      }
    }
  }

  // Carries messages from phones nearby to their relays, or no longer (lib/nearby-links.ts).
  function changeCarrying(on: boolean) {
    setCarrying(on);
    setCarryingKept(on).catch(() => setNote(t('Changed until Erevos closes: the phone could not keep it.')));
  }

  // Makes link previews, or no longer, in the space's chats, or in these hidden chats only (lib/make-preview.ts).
  function changePreviews(on: boolean) {
    setPreviews(on);
    (hiddenKey ? updateHiddenData(currentSpace().space, pocket, hiddenKey, { previews: on }) : updateCurrentSpaceData({ previews: on })).catch((error) => setNote(errorText(error)));
  }

  // Fetches the previews' pages only through Tor, or as before, here as changePreviews does.
  function changePreviewsTor(on: boolean) {
    setPreviewsTor(on);
    (hiddenKey ? updateHiddenData(currentSpace().space, pocket, hiddenKey, { previewsTor: on }) : updateCurrentSpaceData({ previewsTor: on })).catch((error) => setNote(errorText(error)));
  }

  // Tells the space's contacts when it was last open, and shows theirs, or neither (lib/last-seen.ts).
  function changeLastSeen(on: boolean) {
    setLastSeenOn(on);
    (hiddenKey ? setPlaceLastSeen(currentSpace().space, pocket, hiddenKey, on) : setLastSeen(on))
      .then(() => setNow(Date.now()))
      .catch((error) => setNote(errorText(error)));
  }

  // Says «typing…» in the space's chats and groups, or not (lib/space-typing.ts).
  function changeSayTyping(on: boolean) {
    setSayTypingOn(on);
    setSayTyping(on).catch((error) => setNote(errorText(error)));
  }

  // Tells the contacts, unasked, that Erevos opened, or only with what goes to them anyway (lib/receiver.ts tellOpenLater).
  function changeTellOpen(on: boolean) {
    setTellOpenOn(on);
    (hiddenKey ? setPlaceTellOpen(currentSpace().space, pocket, hiddenKey, on) : setTellOpen(on)).catch((error) => setNote(errorText(error)));
  }

  // Looks for phones nearby at all, or no longer (lib/nearby-links.ts).
  function changeNearby(on: boolean) {
    setNearbyOn(on);
    setNearbyKept(on).catch(() => setNote(t('Changed until Erevos closes: the phone could not keep it.')));
  }

  // Looks for Erevos on the same Wi-Fi or hotspot too, or no longer (lib/nearby-links.ts).
  function changeLan(on: boolean) {
    setLanOn(on);
    setLanKept(on).catch(() => setNote(t('Changed until Erevos closes: the phone could not keep it.')));
  }

  // Looks for Erevos phones nearby with Wi-Fi Aware too, or no longer.
  function changeAware(on: boolean) {
    setAwareOn(on);
    setAwareKept(on).catch(() => setNote(t('Changed until Erevos closes: the phone could not keep it.')));
  }

  // Makes a Wi-Fi with Erevos phones nearby that share none (Wi-Fi Direct), or no longer.
  function changeDirect(on: boolean) {
    setDirectOn(on);
    setDirectKept(on).catch(() => setNote(t('Changed until Erevos closes: the phone could not keep it.')));
  }

  // You are connected (components/new-chat-doors.tsx) for a contact that has just joined, while New
  // chat shows with no chat open: at once for one added here (`here`), and for one whose phone
  // answered meanwhile (an invite taken, far away) only on the pages that wait for someone. Says
  // whether it shows.
  const selectedNow = useRef(selected);
  selectedNow.current = selected;
  const shownNow = useRef(shown);
  shownNow.current = shown;
  function showJoined(identity: string, here = false): boolean {
    if (selectedNow.current !== null || !shownNow.current) return false;
    const page = doorNow.current;
    if (!here && page !== 'root' && page !== 'touch' && page !== 'near' && page !== 'far' && page !== 'code') return false;
    setJoined(identity);
    setJoinedOneWay(false);
    setDoor('done');
    return true;
  }

  // Adds a contact from a code: typed or pasted here, or read from a photo of it (`asked`: offering
  // then to connect it to one of my contacts), or handed over (lib/contact-code.ts) with a contact
  // to link it to and the name it takes, which only these chats' own may give (offerFor).
  // Adds the contact of a link. `mine`: the relay, token and queue this phone has just taken for
  // itself, not in this render's state yet (takeWelcome). `hi`: the secret of their invite, said
  // back so they take this phone as a contact at once (lib/welcome.ts). Returns who was added, or null.
  // `seen`: added beside this phone by the same pictures (#134), or 'touch' by touching phones (#216),
  // so the note asks for no comparing, and says which.
  async function acceptContact(code: ContactCode, offered?: Offer, asked = false, mine?: { url: string; token: string; queue: Queue }, hi = '', seen: boolean | 'touch' = false): Promise<string | null> {
    if (!e2e) {
      setNote(notOpen());
      return null;
    }
    if (code.senderHex === ownQueue?.senderHex || (!!linkQueue && code.senderHex === linkQueue.senderHex)) {
      setNote(t("Not added. That is this chat's own code."));
      return null;
    }
    // Someone blocked here, before a queue or a place on their relay is made for them.
    try {
      await e2e.refuseBlocked(code);
    } catch (error) {
      if (error instanceof BlockedContactError) askToUnblock(error, code, offered, asked);
      else setNote(t('Not added. {error}', { error: errorText(error) }));
      return null;
    }
    const ours = (mine?.url ?? relayUrl).trim();
    if (code.relayUrl && ours && !sameRelay(code.relayUrl, ours) && !code.relayKey) {
      setNote(
        t('Not added. That contact uses the server at {url}, and its link has no key for that server. Ask them for a new link from an updated Erevos.', { url: code.relayUrl }),
      );
      return null;
    }
    let url = ours;
    let token = mine?.token ?? relayToken;
    let queue = mine?.queue ?? ownQueue;
    let lent = false;
    let noPlace: unknown = null;
    if (!ours && code.relayUrl) {
      // With no relay of our own, theirs: a place lent there when their link brings a ticket for
      // one (lib/relay.ts), or else the relay as it is, which works when it needs no token (or
      // the one typed here).
      try {
        if (code.lend && !queue) {
          const place = await borrowPlace(code.relayUrl, code.lend);
          token = place.token;
          queue = { recipientHex: toHex(place.queue.recipientId), senderHex: toHex(place.queue.senderId) };
          lent = true;
        } else if (!queue) {
          const ids = await createQueue({ url: code.relayUrl, token: relayToken.trim() || undefined });
          queue = { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
        }
        url = code.relayUrl;
        setRelayUrl(url);
        setRelayToken(token);
        setOwnQueue(queue);
      } catch (error) {
        // Neither: they reach this phone nearby only, as one with no relay.
        noPlace = error;
        queue = ownQueue;
      }
    }
    const target = relayFor(url, token, viaUrl, viaToken, spareBackup(spareStore));
    if (!target && !code.key) {
      setNote(t('Not added. Type the server address in Server first.'));
      return null;
    }
    try {
      // The contact answers through our own queue, so there has to be one when there is a relay.
      // Without one, they reach this phone nearby only, until it has a queue and tells them.
      if (!queue && target) {
        const ids = await createQueue(target);
        queue = { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
        setOwnQueue(queue);
      }
      const { identity, added } = await e2e.addContact(code, queue?.senderHex ?? '', target ? here(url) : here(''), hi);
      const offer = offerFor(offered, contactsPlace);
      // The name of the contact it is linked to, while it has none of its own (lib/linked-name.ts).
      if (offer?.name) await giveLinkedName(e2e, identity, { name: offer.name }).catch(() => '');
      setContacts(e2e.contacts());
      // A contact of the phone's, or one kept only in Erevos, whose Erevos ID this was is linked to it.
      offer?.added?.(identity);
      // Added from New chat, it ends on You are connected, where they get their name; added from a chat, theirs opens.
      if (!showJoined(identity, true)) setSelected(`${CONTACT_PREFIX}${identity}`);
      if (asked && added && canConnect && !e2e.contacts().find((c) => c.identity === identity)?.name) setConnecting(identity);
      if (target) await sendPending(e2e, target);
      // With no relay between the two, the first message goes through Nostr when they read there, in
      // a quiet message with nothing in it: their phone has this contact then too (lib/nostr-chats.ts).
      const onNostr = (!target || !code.senderHex) && e2e.readsOnNostr(identity);
      if (onNostr) await sendToContact(target, identity, '', {}, true).catch(() => undefined);
      const nearbyOnly = !onNostr && (!target || !code.senderHex);
      // Connected as it was added, from the screen a scanned link opens: said after the note.
      const linked = offer?.name && offer.added ? ` ${t('Connected to {name}.', { name: cleanName(offer.name) })}` : '';
      // Nearby only, with phones nearby off here: said, and where to turn them on opened for when it is looked for.
      const nearbyOff = added && nearbyOnly && HAS_LINKS && !nearbyOnNow();
      if (nearbyOff) setNearbyShown(true);
      const turnOn = nearbyOff ? ` ${t('Phones nearby are off on this phone: turn on Look for phones nearby, on Add a contact, under For advanced users.')}` : '';
      setNote(
        (added && seen === 'touch'
          ? t('Contact added and verified by touching the phones. Messages to it are end-to-end encrypted.')
          : added && seen
          ? t('Contact added and verified: you both saw the same pictures. Messages to it are end-to-end encrypted.')
          : added
          ? nearbyOnly
            ? noPlace
              ? t('Contact added. Messages to it are end-to-end encrypted. Compare the safety number with theirs. Their server gave no place: {error}. Until you have a server, you reach each other nearby only.', {
                  error: errorText(noPlace),
                })
              : t('Contact added. Messages to it are end-to-end encrypted. Compare the safety number with theirs. Until you both have a server, you reach each other nearby only.')
            : onNostr
              ? directNow() && !hiddenKey
                ? t('Contact added. Messages to it are end-to-end encrypted. Compare the safety number with theirs. With no server between you, texts, stickers, reactions, photos, files and voice messages go through Nostr, and calls go straight from phone to phone.')
                : t('Contact added. Messages to it are end-to-end encrypted. Compare the safety number with theirs. With no server between you, texts, stickers, reactions, photos, files and voice messages go through Nostr; calls need a server or their phone nearby.')
              : lent
                ? t("Contact added. Messages to it are end-to-end encrypted. Compare the safety number with theirs. With no server of your own, you now have a place on theirs, lent through their link.")
                : t('Contact added. Messages to it are end-to-end encrypted. Compare the safety number with theirs.')
          : t('Already a contact. Where to reach them is updated.')) + turnOn + linked,
      );
      return identity;
    } catch (error) {
      if (error instanceof BlockedContactError) {
        askToUnblock(error, code, offered, asked);
        return null;
      }
      setNote(t('Not added. {error}', { error: errorText(error) }));
      return null;
    }
  }

  // Someone blocked here is added only once unblocked, as the owner says: then added as asked.
  function askToUnblock(blocked: BlockedContactError, code: ContactCode, offered?: Offer, asked = false) {
    ask(t('Blocked contacts'), blocked.message, [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Unblock'),
        onPress: () =>
          void e2e
            ?.unblock(blocked.identity)
            .then(() => {
              setBlocked(e2e.blocked());
              return acceptContact(code, offered, asked);
            })
            .catch((again) => setNote(errorText(again))),
      },
    ]);
  }

  // Takes an invite to a relay (lib/relay-invite.ts) for a token of this phone's own there. A relay
  // already set, or a token of its own, is replaced only once the owner says so.
  async function joinRelay(invite: Invite) {
    const ours = relayUrl.trim();
    const same = !!ours && sameRelay(ours, invite.relayUrl);
    if (ours && (!same || (relayToken.trim() && !isLentToken(relayToken)))) {
      const go = await choose(
        t('Use the server in the invite?'),
        same
          ? t('This phone has a token for this server already. The invite gives it one of its own instead.')
          : t('This phone uses the server at {url}. With the invite it uses the one at {other} instead, and contacts learn your new queue from your next message.', {
              url: ours,
              other: invite.relayUrl,
            }),
        t('Cancel'),
        t('Use it'),
      );
      if (!go) return;
    }
    let token: string;
    let name: string;
    try {
      ({ token, name } = await redeemInvite(invite.relayUrl, invite.code, await adminLabel()));
    } catch (error) {
      setNote(t('The invite was not taken. {error}', { error: errorText(error) }));
      return;
    }
    // The relay names it as the invite did, with random letters and digits for one made since 6.0.0: not said, as it means nothing to them.
    await tookToken(invite.relayUrl, token, name, false, true);
  }

  // With no relay of its own yet, or only a place lent on one, this phone takes access of its own to
  // the relay an invite for someone new names, and a queue there, typing nothing; a phone with a
  // relay of its own keeps it. Returns the relay, token and queue taken, undefined when it keeps its
  // own, or null when nothing was taken and it has no relay at all (the note says why).
  async function joinInviting(invite: Invite | null): Promise<{ url: string; token: string; queue: Queue } | undefined | null> {
    const ours = relayUrl.trim();
    const lent = isLentToken(relayToken);
    if (!invite || !(!ours || lent || (sameRelay(ours, invite.relayUrl) && !relayToken.trim()))) return undefined;
    const url = invite.relayUrl;
    try {
      const { token } = await redeemInvite(url, invite.code, await adminLabel());
      // A queue on another relay, or a lent one, is no use with this access: contacts learn the new one from the next message.
      const keep = !!ours && !lent && sameRelay(ours, url) && ownQueue;
      const ids = keep ? null : await createQueue({ url, token });
      const queue = ids ? { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) } : ownQueue!;
      setRelayUrl(url);
      setRelayToken(token);
      setOwnQueue(queue);
      // Kept at once with the relay and the queue, not only once the chat saves its settings.
      updateCurrentSpaceData({ url, token, ownQueue: queue, ownToken: ownToken(url, token) }).catch(() => {
        // Not kept: signing in there later gives this phone one more line instead of its own again.
      });
      return { url, token, queue };
    } catch (error) {
      // With no relay at all, nothing reaches them: they make a new invite.
      if (ours) return undefined;
      setNote(t('The invite was not taken. {error}', { error: errorText(error) }));
      return null;
    }
  }

  // Takes an invite for someone new, opened from a scanned link (app/welcome.tsx, lib/welcome.ts):
  // joins the inviting phone's relay as above, then the inviting phone is a contact, which takes
  // this one as a contact at once.
  async function takeWelcome(welcome: Welcome) {
    if (!e2e) {
      setNote(notOpen());
      return;
    }
    const mine = await joinInviting(welcome.invite);
    if (mine === null) return;
    const identity = await acceptContact(welcome.contact, { place: contactsPlace, ...(welcome.name ? { name: welcome.name } : {}) }, false, mine, welcome.hi);
    if (identity && mine) {
      const name = e2e.contacts().find((c) => c.identity === identity)?.name;
      setNote(
        name
          ? t('Welcome to Erevos. {name} is your contact now: what you write to each other is end-to-end encrypted.', { name })
          : t('Welcome to Erevos. Whoever invited you is your contact now: what you write to each other is end-to-end encrypted.'),
      );
    }
  }

  // Takes an invite by plain SMS (app/text-invite.tsx, lib/text-invite.ts), `name` what this phone
  // calls whoever sent it: joins their relay as above, then answers with this chat's contact link,
  // with the next look, sealed for them. Their phone adds this one, and its first message is taken
  // as a contact's, no request, named `name` (lib/sms-relay.ts).
  async function takeTextInvite(invite: TextInvite, name: string) {
    if (!e2e) {
      setNote(notOpen());
      return;
    }
    if (!invite.card && invite.expires < Date.now()) {
      setNote(t('An invite lasts only a few days. Ask whoever sent it for a new one.'));
      return;
    }
    if (!canSealOpen()) {
      setNote(t('This Erevos cannot answer an invite by SMS yet: update it, then open the link again.'));
      return;
    }
    // A contact card brings no relay: the answer goes from this phone's own, and theirs comes back there.
    if (invite.card) {
      if (!relayUrl.trim() || !ownQueue) {
        setNote(t('To add them with their contact QR code, your phone needs a server first: ask them for an invite instead, with Invite on their home screen.'));
        return;
      }
      answerTextInvite(invite, name);
      setNote(
        name
          ? t('{name} is in your chats as soon as their phone answers, in a moment if it is on.', { name })
          : t('They are in your chats as soon as their phone answers, in a moment if it is on.'),
      );
      return;
    }
    const mine = await joinInviting({ relayUrl: invite.relay, code: invite.code });
    if (mine === null) return;
    answerTextInvite(invite, name);
    setNote(
      name
        ? t('Joined. {name} is your contact as soon as their phone hears from yours, in a moment if it is on.', { name })
        : t('Joined. Whoever invited you is your contact as soon as their phone hears from yours, in a moment if it is on.'),
    );
  }

  // An invite to a contact's relay that came in their message (lib/relay-offer.ts), taken by itself
  // while this phone has no relay of its own, or only a place lent on one, once the IP warning for
  // that relay was gone on from (or the space goes all through Tor): access of its own there
  // and a queue, and then its contacts are told quietly where it reads now (tellJoined). Tried once:
  // a contact sends one only once.
  const tellJoined = useRef(false);
  async function takeOffer(invite: Invite, from: string) {
    await forgetOffer().catch(() => undefined);
    if (!e2e || hiddenKey || !takesOffer({ url: relayUrl, token: relayToken }, invite.relayUrl)) return;
    const url = invite.relayUrl;
    const name = cleanName(e2e.contacts().find((c) => c.identity === from)?.name ?? '');
    // Their relay is an address the contact chose: it sees this phone's, so that is said first.
    if (!throughTor() && !(await ipGate({ network: 'Erevos', act: 'relay', of: `relay ${url}` }))) return;
    try {
      const { token } = await redeemInvite(url, invite.code, await adminLabel());
      const ids = await createQueue({ url, token });
      const queue = { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
      setRelayUrl(url);
      setRelayToken(token);
      setOwnQueue(queue);
      // Kept at once with the relay and the queue, not only once the chat saves its settings.
      updateCurrentSpaceData({ url, token, ownQueue: queue, ownToken: ownToken(url, token) }).catch(() => {
        // Not kept: signing in there later gives this phone one more line instead of its own again.
      });
      tellJoined.current = true;
      setNote(
        name
          ? t('{name} gave you a place on their server, by itself. Photos, voice messages and calls now go there too, with everyone.', { name })
          : t('A contact gave you a place on their server, by itself. Photos, voice messages and calls now go there too, with everyone.'),
      );
    } catch (error) {
      setNote(t('An invite to a contact’s server came, but it was not taken. {error}', { error: errorText(error) }));
    }
  }

  // A token of this phone's own on the relay at `url`, from an invite or a sign-in, named `name`
  // there: it goes where the relay's token goes and is kept sealed with the space's relay settings,
  // with a queue there when this phone has none on that relay. Which token it is, and from which
  // relay, is kept too, so signing in there again names only this one as the phone's before.
  // `first`: signed in from the start, with no relay yet: the note says so in plain words, and the
  // relay's settings stay closed. `invited`: from an invite, so the note leaves the name out.
  async function tookToken(url: string, token: string, name: string, first = false, invited = false) {
    const same = !!relayUrl.trim() && sameRelay(relayUrl.trim(), url);
    setRelayUrl(url);
    setRelayToken(token);
    // The token is kept at once, with which one it is: the relay took the old one's line away, and
    // the chat saving its settings later is no surety, as when it opens again meanwhile.
    const own = { url, token, ownToken: ownToken(url, token) };
    (hiddenKey ? updateHiddenData(currentSpace().space, pocket, hiddenKey, own) : updateCurrentSpaceData(own)).catch(() => {
      // Not kept: signing in again there gives this phone one more line instead of its own again.
    });
    const joined = first
      ? t('You are in, as {name}. Now add your contacts: by their invite, or by the contact link or QR code they give you.', { name })
      : invited
        ? t('This phone now uses the server at {url}, with a token of its own.', { url })
        : t('This phone now uses the server at {url}, with a token of its own, named {name} there.', { url, name });
    if (same && ownQueue) {
      setNote(joined);
      return;
    }
    // A queue on another relay is no use on this one: contacts learn the new one from the next message.
    try {
      const ids = await createQueue({ url, token });
      setOwnQueue({ recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) });
      setNote(joined);
    } catch (error) {
      setOwnQueue(null);
      setNote(`${joined} ${t('Its queue could not be made yet: {error}. Tap Create my server queue.', { error: errorText(error) })}`);
    }
  }

  // A phone with no relay yet, given a server of its own in plain words (components/own-server.tsx):
  // its address and code are the relay's address and token, tried before anything is kept, so a
  // mistyped one leaves the phone as it was. What went wrong, or null once the phone is on it.
  async function joinOwnServer(typed: string, code: string): Promise<string | null> {
    const url = ownServerAddress(typed);
    if (!url) return t('That is not a server address. Type it as you were given it, such as relay.example.org.');
    const token = code.trim();
    try {
      const ids = await createQueue({ url, token: token || undefined });
      setRelayUrl(url);
      setRelayToken(token);
      setOwnQueue({ recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) });
      setNote(t('You are in, with the server at {server}. Now add your contacts: by their invite, or by the contact link or QR code they give you.', { server: hostOf(url) || url }));
      return null;
    } catch (error) {
      return t('Erevos could not connect to {server}: {error}. Check the address and the code, and that the server is running.', { server: hostOf(url) || url, error: errorText(error) });
    }
  }

  // The relay's one token, typed in, traded for a token of this phone's own there (lib/relay.ts,
  // takeOwnLine), named there as this phone names itself in invites: then the relay's operator can
  // take this phone out alone, and change the relay's token without cutting it off, and this phone
  // can invite. Null, with nothing changed, when the token is this phone's own already, the relay
  // does not do so, or its settings changed meanwhile. Throws when the relay cannot be reached, or
  // gives no more today. Hidden chats keep theirs: a second line made at the same moment from the
  // same phone would tell the relay whose they are.
  const relayNow = useRef({ url: '', token: '' });
  relayNow.current = { url: relayUrl.trim(), token: relayToken.trim() };
  async function ownLine(url: string, token: string): Promise<Relay | null> {
    if (hiddenKey || !e2e || !token || isLentToken(token)) return null;
    if (oldToken(url, token, (await loadCurrentSpaceData()).ownToken)) return null;
    const own = await takeOwnLine({ url, token }, e2e.invitedAs());
    if (!own || relayNow.current.url !== url || relayNow.current.token !== token) return null;
    setRelayToken(own.token);
    await updateCurrentSpaceData({ token: own.token, ownToken: ownToken(url, own.token) }).catch(() => {
      // Not kept: signing in there later gives this phone one more line instead of its own again.
    });
    setNote(t('This phone now has a token of its own on the server, named {name} there, in place of the server’s token: it can invite others now.', { name: own.name }));
    return { url, token: own.token };
  }

  // An invite that came while the chat was closed (lib/receiver.ts), taken once the chat has its
  // settings, unless it came from a request not accepted yet: then once that is.
  useEffect(() => {
    if (!loaded || !e2e || hiddenKey) return;
    loadCurrentSpaceData()
      .then(({ offered }) => {
        const offer = keptOffer(offered);
        if (!offer) return offered.until ? forgetOffer() : undefined;
        if (e2e.contacts().find((c) => c.identity === offer.from)?.request) return;
        return takeOffer(offer, offer.from);
      })
      .catch(() => undefined);
  }, [loaded, e2e]);

  // Asked once a run for each token, and again when Erevos comes back to the front if the relay
  // could not be reached.
  const ownAsked = useRef(new Set<string>());
  useEffect(() => {
    const url = relayUrl.trim();
    const token = relayToken.trim();
    const asked = `${url} ${token}`;
    if (!loaded || !appActive || hiddenKey || !e2e || !url || !token || ownAsked.current.has(asked)) return;
    ownAsked.current.add(asked);
    ownLine(url, token).catch(() => ownAsked.current.delete(asked));
  }, [loaded, appActive, relayUrl, relayToken, e2e]);

  // The links nearby are up while the space is open, whatever screen shows (lib/nearby-links.ts).
  // What comes on them, this screen opens itself while it is open, as it shows it at once; the
  // receiver beside the screens does meanwhile (lib/receiver.ts). Hidden chats are offered what
  // opened in none of the space's chats (below).
  useEffect(() => {
    if (!HAS_LINKS || hiddenKey) return;
    let active = true;
    nearbySettings().then((settings) => {
      if (!active) return;
      setNearbyOn(settings.on);
      setCarrying(settings.carrying);
      setLanOn(settings.lan);
      setDirectOn(settings.direct);
      setAwareOn(settings.aware);
    });
    // A contact heard nearby, or a LoRa radio linked: what waits for them may go now, at once.
    const stopWatching = nearby.onChange(() => {
      setNearbyChanged((n) => n + 1);
      newWay();
      void sendWaitingNow.current(false);
    });
    // And what failed, once its wait is over, with nothing else happening (#113).
    const stopTries = onTriesDue(() => void sendWaitingNow.current(false));
    // And, each minute, what went with no word that it came and is due over LoRa (lib/lora-later.ts),
    // with no internet to look at the server.
    const loraLaterTimer = setInterval(() => void loraLaterNow.current(), 60_000);
    const stopWatchingLora = lora.onChange(() => setNearbyChanged((n) => n + 1));
    const release = takeNearby((link, packet) => nearbyCame.current(link, packet));
    return () => {
      active = false;
      stopWatching();
      stopTries();
      clearInterval(loraLaterTimer);
      stopWatchingLora();
      release();
    };
  }, []);

  // Opens a packet that came from a phone nearby (`link`), or was kept for this space (no link).
  // One for none of this space's chats is kept for the others.
  const nearbyCame = useRef(async (_link: string | null, _packet: Uint8Array, _nostr?: boolean) => undefined as void);
  nearbyCame.current = async (link, packet, nostr = false) => {
    if (!e2e) {
      if (link) nearby.hold(packet);
      return;
    }
    // A group's message (lib/groups.ts), as on the same Wi-Fi with no internet: the space's, as a
    // hidden place's groups go through the relay only.
    if (isGroupPacket(packet)) {
      const ours = await takeGroupPacket(packet).catch(() => false);
      if (!ours && link) nearby.hold(packet);
      else if (!link) nearby.dropHeld(packet);
      return;
    }
    let received: Awaited<ReturnType<E2E['receive']>>;
    try {
      received = await e2e.receive(packet);
    } catch {
      if (!link) nearby.dropHeld(packet);
      return;
    }
    if (received.kind === 'refused' && received.reason === 'unknown') {
      // Perhaps open hidden chats', or a place's that receives (lib/place-nearby.ts); else kept.
      if (link) await unopenedNearby(link, packet);
      return;
    }
    if (!link) nearby.dropHeld(packet);
    if (received.kind === 'message' && link && link !== SMS_LINK) nearby.heardOn(received.identity, link);
    handle(received, nostr, Nearby.routeOf(link));
    await sendReceipts(relayTarget());
  };

  // Opens a packet that came straight from a contact's phone, in SPEED (lib/space-typing.ts): true
  // once what it brought is written, as only then their phone takes it as gone. What says so to
  // them goes after, not before: they wait for this.
  const straightCame = useRef(async (_peer: string, _packet: Uint8Array) => false as boolean);
  straightCame.current = async (_peer, packet) => {
    if (!e2e || isGroupPacket(packet)) return false;
    const kept = history.current;
    let received: Awaited<ReturnType<E2E['receive']>>;
    try {
      received = await e2e.receive(packet);
    } catch {
      return false;
    }
    if (received.kind === 'refused' || !kept) return false;
    if (!(await handle(received, false, 'straight'))) return false;
    await kept.written();
    void sendReceipts(relayTarget()).catch(() => undefined);
    return true;
  };
  useEffect(() => (Platform.OS === 'android' ? takeStraight((peer, packet) => straightCame.current(peer, packet), !!hiddenKey) : undefined), []);

  // Hidden chats and the phones nearby (lib/place-nearby.ts): while they are open, what came on the
  // links and opened in none of the space's chats is tried here, and, as they open, what was kept
  // so. Where their contacts were heard is theirs alone (nearHeard), in memory, forgotten as they
  // close: the space never learns that one of them is near. Their groups go through the relay only.
  const nearHeard = useRef<NearHeard | null>(null);
  const placeNearbyCame = useRef(async (_link: string | null, _packet: Uint8Array) => false as boolean);
  placeNearbyCame.current = async (link, packet) => {
    if (!e2e || !hiddenKey || isGroupPacket(packet)) return false;
    let received: Awaited<ReturnType<E2E['receive']>>;
    try {
      received = await e2e.receive(packet);
    } catch {
      return false;
    }
    if (received.kind === 'refused' && received.reason === 'unknown') return false;
    if (received.kind === 'message' && link) nearHeard.current?.heardOn(received.identity, link);
    handle(received, false, link ? 'nearby' : undefined);
    await sendReceipts(relayTarget());
    return true;
  };
  useEffect(() => {
    if (!HAS_LINKS || !hiddenKey || !e2e) return;
    const { space } = currentSpace();
    const near = placeNear(space, pocket);
    nearHeard.current = near.heard;
    // A contact heard nearby: what waits for them may go now, on that link.
    const stopHeard = near.heard.onChange(() => {
      setNearbyChanged((n) => n + 1);
      void sendWaitingNow.current(false);
    });
    const stopLinks = nearby.onChange(() => setNearbyChanged((n) => n + 1));
    const open: PlaceOpener = (link, packet) => placeNearbyCame.current(link, packet);
    const stopOpening = openPlaceNearby(space, pocket, open);
    void openHeldIn(open);
    return () => {
      stopOpening();
      stopHeard();
      stopLinks();
      if (nearHeard.current === near.heard) nearHeard.current = null;
      near.release();
    };
  }, [e2e]);

  // What comes on Nostr (lib/nostr.ts): the space's from the receiver, which reads for them while
  // the space is open; a hidden place's read here, while its chats are open.
  useEffect(() => {
    if (!e2e) return;
    const take = (packet: Uint8Array) => nearbyCame.current(null, packet, true);
    if (!hiddenKey) return takeNostr(take);
    // Pieces of photos it reads are kept in its own encrypted storage (lib/nostr-pieces.ts).
    return readNostr(nostrReaderOf(() => e2e, take, () => contactsPlace));
  }, [e2e]);

  // A text a Nostr relay took says so in its menu.
  useEffect(
    () =>
      onNostrWent((identity, tag) => {
        const peer = `${CONTACT_PREFIX}${identity}`;
        setMessages((list) => list.map((m) => (m.peer === peer && m.tag === tag ? { ...m, nostr: true } : m)));
        void history.current?.throughNostr(peer, tag).catch(() => undefined);
      }),
    [],
  );

  // What came nearby for this space while another was open, once its chats are.
  useEffect(() => {
    if (!e2e || hiddenKey) return;
    void (async () => {
      for (const packet of nearby.heldPackets()) await openNearby(null, packet);
    })();
  }, [e2e]);

  // Restores the relay settings and our queue this space keeps on the phone, sealed with its key
  // (lock/space-data.ts), and its account and contacts (lock/e2e-data.ts). Another space finds
  // only its own. The space's own chat takes its messages itself while it is open, so the
  // receiver beside the other screens (lib/receiver.ts) waits meanwhile, and shares its chats;
  // hidden chats that receive while closed do the same with theirs (lib/place-receiver.ts).
  // The space's chats, when the home screen has them open already (spaceChatsNow): their contacts and
  // this chat's messages show with the chat's first picture, before its settings are read, as the
  // held opening below would show them a moment later (#211, rc.13: a moment of «contact e3676a68»
  // over an empty chat, then the name and the messages, a flicker on every opening). Hidden chats
  // read their place first, as before.
  const seeded = useRef<{ open: SpaceChats; kept: Kept[]; ids: Set<number> } | null>(null);
  useLayoutEffect(() => {
    if (hiddenKey) return;
    const open = spaceChatsNow();
    if (!open) return;
    const kept = open.history.messages();
    const firsts = kept.filter((m) => !m.until || m.until > Date.now()).map((m): Message => ({ ...m, until: m.until ?? 0, lasts: m.lasts ?? 0, mark: m.mark ?? 0, id: nextId.current++ }));
    seeded.current = { open, kept, ids: new Set(firsts.map((m) => m.id)) };
    fromHistory.current = seeded.current.ids;
    openingChats.current = open;
    setEarlyE2E(open.e2e);
    // The contacts first, so a chat locked with its PIN is never marked read before it asks.
    setContacts(open.e2e.contacts());
    setMessages((list) => [...firsts, ...list]);
    // Once, as the chat opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    let active = true;
    const { space, key } = currentSpace();
    const held = hiddenKey ? null : holdReceiver();
    const placeHeld = hiddenKey ? holdPlace(space, pocket) : null;
    // What is written meanwhile, by this chat or by another screen of it beneath or above, as a
    // token a sign-in gave: taken in place of what was read before (followRelay).
    let heard: SpaceData | null = null;
    const follow = (data: SpaceData) => {
      if (!active) return;
      heard = data;
      followRelay(data);
    };
    const unwatch = hiddenKey ? watchHiddenData(space, pocket, hiddenKey, follow) : watchSpaceData(space, key, follow);
    (hiddenKey ? loadHiddenData(space, pocket, hiddenKey) : loadCurrentSpaceData())
      .then((read) => {
        if (!active) return;
        const data = heard ?? read;
        storedRelay.current = relaySettingsOf(data);
        routesLeft.current = Object.keys(data.routes).length > 0;
        setRelayUrl(data.url);
        setRelayToken(data.token);
        setViaUrl(data.via);
        setViaToken(data.viaToken);
        setPreviews(data.previews);
        setPreviewsTor(data.previewsTor === true);
        setLastSeenOn(data.lastSeen);
        if (!hiddenKey) setSayTypingOn(data.sayTyping);
        setTellOpenOn(data.tellOpen);
        if (hiddenKey) setPlaceSign(data.sign);
        if (hiddenKey) setLockSigns({ lockLight: data.lockLight, lockDot: data.lockDot });
        setHomeUrl(data.spare.url);
        setHomeToken(data.spare.token);
        setOwnQueue(data.ownQueue);
        if (hiddenKey) {
          setRingQueue(data.ringQueue);
          // A queue the relay lost leaves the switch on: the place's own queue is waited on again.
          void loadWatched(space, key)
            .then(async (list) => {
              const own = data.ownQueue?.recipientHex;
              const was = wasWatchedQueue(list, pocket, own);
              if (active) setWatched(was);
              if (was && own && list[pocket]?.recipientHex !== own && data.url.trim()) {
                await rewatchLost(space, key, pocket, { url: data.url.trim(), token: data.token.trim(), recipientHex: own });
              }
            })
            .catch(() => undefined);
          void keepsPlace(space, key, pocket, hiddenKey)
            .then((on) => active && setReceiving(on))
            .catch(() => undefined);
          void loadRinged(space, key)
            .then((list) => active && setRinging(isRingedQueue(list, pocket, data.ringQueue?.recipientHex)))
            .catch(() => undefined);
          // A ring that woke the phone waits on the ring queue: drop it, so it does not ring again.
          const ringQ = data.ringQueue;
          if (ringQ && data.url.trim()) {
            void (async () => {
              const relay: Relay = { url: data.url.trim(), token: data.token.trim() || undefined };
              const recipient = fromHex(ringQ.recipientHex);
              for (let i = 0; i < 10 && active; i++) if (!(await receiveMessage(relay, recipient).catch(() => null))) break;
            })();
          }
        }
      })
      .catch(() => {
        // Nothing usable saved. Start empty.
      })
      .then(async () => {
        // Closed while it read: its chats, and a place's links to its devices, are not opened again.
        if (!active) return;
        if (!hasCore()) {
          setNote(t(NO_CORE));
          return;
        }
        const toShown = (m: Kept): Message => ({ ...m, until: m.until ?? 0, lasts: m.lasts ?? 0, mark: m.mark ?? 0, id: nextId.current++ });
        // The space's messages and contacts show at once, only to read, while a look at the relay
        // under way ends (held); what it brought is in them after. So do hidden chats', while a look
        // of the place's receiver ends (placeHeld): it may be sending through Tor, which can take long.
        let early: { kept: Kept[]; ids: Set<number> } | null = null;
        if (seeded.current) {
          // Shown already as the chat opened (#211).
          early = { kept: seeded.current.kept, ids: seeded.current.ids };
        } else if (held || placeHeld) {
          const open = await (hiddenKey ? placeChats(space, pocket, hiddenKey) : spaceChats()).catch(() => null);
          if (!active) return;
          if (open) {
            const kept = open.history.messages();
            const firsts = kept.filter((m) => !m.until || m.until > Date.now()).map(toShown);
            early = { kept, ids: new Set(firsts.map((m) => m.id)) };
            fromHistory.current = early.ids;
            openingChats.current = open;
            if (!hiddenKey) setEarlyE2E(open.e2e);
            // The contacts first, so a chat locked with its PIN is never marked read before it asks.
            setContacts(open.e2e.contacts());
            setMessages((list) => [...firsts, ...list]);
          }
        }
        // Not waited for: the look under way stops at its next step, and only this chat's own looks
        // at the relay wait for it (relayFree), not the chat. What that look took meanwhile went
        // into the history, not to this chat, which does not hear the receiver: it is shown then
        // (shownAnew), as are the marks and reactions it brought.
        void Promise.all([held, placeHeld]).then(() => {
          if (!active) return;
          setRelayFree(true);
          if (history.current) showWhole(history.current.messages().map(toShown));
        });
        const shared = hiddenKey ? await placeChats(space, pocket, hiddenKey) : await spaceChats();
        const kept = shared.history;
        if (!active) return;
        voiceParts.current = shared.voiceParts;
        history.current = kept;
        sharedChats.current = shared;
        // What disappeared while the chat was closed goes first.
        await kept.expire(Date.now());
        if (!active) return;
        // Ahead of anything the radio brought while it loaded; in place of what showed at once, if
        // the history changed meanwhile.
        if (early?.kept !== kept.messages()) showWhole(kept.messages().map(toShown));
        // With them, which chats are locked with a PIN, so none shows a moment before its PIN asks.
        setContacts(shared.e2e.contacts());
        const chats = shared.e2e;
        // Where its contact link and its old queues are (lib/queue-move.ts), and when its own queue was made, before anything is sealed.
        if (hiddenKey) {
          const queues = placeQueues(space, pocket, hiddenKey);
          const kept = await queues.load();
          if (kept.moved > 0) chats.setQueueAge(kept.moved, kept.now?.queue.senderHex);
          if (kept.now) chats.setLinkOwn(!kept.link);
          mover.current = new QueueMove({
            e2e: chats,
            queues,
            data: spareStore,
            groups: placeGroups?.moves,
            moved: (queue, old, why) => hiddenMoved.current(queue, old, why),
            ring: () => moveRing.current(),
          });
        } else mover.current = spaceMover({ e2e: chats });
        const queues = await mover.current.queues().catch(() => null);
        if (!active) return;
        setLinkQueue(queues?.link?.queue ?? null);
        setBlocked(chats.blocked());
        // What the receiver beside the other screens had to say of a move meanwhile.
        const said = mover.current.said();
        if (said.length > 0) setNote(said.join(' '));
        if (linkNumber && initial?.startsWith(CONTACT_PREFIX)) {
          await chats.linkPhone(initial.slice(CONTACT_PREFIX.length), linkNumber);
          setNote(t('Messages to {number} now go through Erevos, end-to-end encrypted.', { number: linkNumber }));
        }
        setE2E(chats);
        setContacts(chats.contacts());
        (hiddenKey ? Archive.open(hiddenHolder(pocket), space, hiddenKey) : Archive.open('space', space, key))
          .then((imported) => active && setArchive(imported))
          .catch(() => {
            // The chats show without what was imported.
          });
      })
      .catch((error) => {
        if (active) setNote(t('Chats through the server could not open. {error}', { error: errorText(error) }));
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
      unwatch();
      void held?.then((release) => release());
      void placeHeld?.then((release) => release());
    };
  }, []);

  // Hidden chats lend themselves to their contacts screens while open (lib/hidden-contacts.ts):
  // their contacts and messages, a way to open a chat, or call, from a contact card, and to give a
  // contact the name of the one linked to it.
  const pendingCall = useRef<{ peer: string; video: boolean } | null>(initial && initialCall ? { peer: initial, video: initialCall === 'video' } : null);
  useEffect(() => {
    if (!hiddenKey || !loaded || !e2e) return;
    let lending = true;
    setOpenHiddenPlace({
      space: currentSpace().space,
      pocket,
      key: hiddenKey,
      erevos: () => erevosPeopleOf(e2e),
      messages: (identity) => (history.current?.messages() ?? []).filter((m) => m.peer === `${CONTACT_PREFIX}${identity}`),
      open: (identity, call) => {
        const peer = `${CONTACT_PREFIX}${identity}`;
        pendingCall.current = call ? { peer, video: call === 'video' } : null;
        setDetails(false);
        setShownGroup(null);
        setSelected(peer);
        setArrival((n) => n + 1);
      },
      groups: async () => {
        if (!placeGroups || !canGroup()) return [];
        const groups = await placeGroups.groups();
        return groups.list().filter((g) => g.status === 'in').map((g) => ({ id: g.id, name: g.name }));
      },
      // Shown anew, so a group that is open already takes what was handed to it as it opens.
      openGroup: (id) => {
        setDetails(false);
        setShownGroup(null);
        setTimeout(() => setShownGroup(id), 0);
      },
      // Once they have closed, nothing: their chats would save from a copy no screen uses any more.
      takeName: async (identity, name) => {
        if (!lending) return '';
        const given = await giveLinkedName(e2e, identity, { name });
        if (given) setContacts(e2e.contacts());
        return given;
      },
      nameless: callOnly,
      tells: () => watchedNow.current,
    });
    // The hidden places open now are asked for what a backup leaves out (lock/collection-data.ts).
    const collection = { holder: hiddenHolder(pocket), space: currentSpace().space, key: hiddenKey };
    hiddenPlaceOpen(collection, true);
    return () => {
      lending = false;
      setOpenHiddenPlace(null);
      hiddenPlaceOpen(collection, false);
    };
  }, [hiddenKey, loaded, e2e, placeGroups]);
  // Opened so from a contact's card, closing them goes back to the card, not to the chat (FABLE n2).
  const detailsFromCard = useRef(false);
  // Closed any other way (a call from them, a search), the chat stays: the next close is the chat's own.
  useEffect(() => {
    if (!details) detailsFromCard.current = false;
  }, [details]);
  // The details asked for from a contact's card show once its chat is open, once.
  const pendingDetails = useRef(initial && detailsNow ? initial : null);
  useEffect(() => {
    if (!pendingDetails.current || !loaded || !e2e || selected !== pendingDetails.current) return;
    pendingDetails.current = null;
    detailsFromCard.current = true;
    setDetails(true);
  }, [loaded, e2e, selected]);
  const closeDetails = () => {
    setDetails(false);
    if (!detailsFromCard.current) return;
    detailsFromCard.current = false;
    leaveChat();
  };
  // The call asked for starts once its chat is open: also when it was open already, as when a
  // hidden contact's card calls from over its own chat (`open` above counts another arrival).
  useEffect(() => {
    const wanted = pendingCall.current;
    if (!wanted || !loaded || !e2e || selected !== wanted.peer) return;
    pendingCall.current = null;
    void startCall(wanted.video);
  }, [loaded, e2e, selected, arrival]);

  // Another chat starts with its latest imported messages and pinned message, and answers nothing yet.
  // The offer to connect a contact just added stays with its own chat only.
  useEffect(() => {
    if (draftOf.current !== selected) {
      // A message being edited is not a draft: its words stay with it.
      if (draftOf.current) drafts.current.set(draftOf.current, editing ? '' : draft.text());
      draftOf.current = selected;
      draft.set((selected && drafts.current.get(selected)) || '');
    }
    setConnecting((c) => (c && selected === `${CONTACT_PREFIX}${c}` ? c : null));
    // It opens at its end (the list is drawn from there), with no photos read near what showed before.
    seenRows.current = { from: 0, to: -1 };
    setNearShown([]);
    setReplying(null);
    if (editing) setEditing(null);
    setPinShown(0);
    setSearching(null);
    setAttaching(false);
    setChoosingLater(false);
    setLaterFor(null);
    setVanishing(false);
  }, [selected]);

  // A message gone to is lit a moment.
  useEffect(() => {
    if (lit === null) return;
    const timer = setTimeout(() => setLit(null), 1600);
    return () => clearTimeout(timer);
  }, [lit]);

  // Disappearing messages go from the screen and the phone once their time has come.
  // The screen is not drawn again every few seconds for it: the clock goes when the next thing is
  // due, a message that disappears, one of theirs that shows at its time, or a contact no longer
  // known to be here; and once a minute at least, for what is shown by the day.
  useEffect(() => {
    const from = Date.now();
    let next = from + 60_000;
    for (const m of messages) {
      if (m.until && m.until < next) next = m.until;
      if (!m.mine && m.at > from && m.at < next) next = m.at;
    }
    if (e2e) {
      for (const c of contacts) {
        const until = e2e.onlineUntil(c.identity, from);
        if (until > 0 && until < next) next = until;
      }
    }
    const timer = setTimeout(
      () => {
        const now = Date.now();
        setNow(now);
        setMessages((list) => (list.some((m) => m.until && m.until <= now) ? list.filter((m) => !(m.until && m.until <= now)) : list));
        history.current?.expire(now).catch(() => {
          // Tried again on the next round.
        });
      },
      Math.max(250, next - from + 50),
    );
    return () => clearTimeout(timer);
  }, [messages, contacts, e2e, now]);

  // A note goes after a while. One that is still true, like a relay that cannot be reached, comes
  // back with the next try.
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote((current) => (current === note ? '' : current)), wantsVoice(note) ? NOTE_WITH_BUTTON : NOTE_SHOWN);
    return () => clearTimeout(timer);
  }, [note]);

  // Saves the relay settings and our queue whenever they change: only what this chat changed, so
  // one opened before a sign-in on another screen of it never writes the token from before back,
  // which the relay no longer lets in. The look kept beside them stays as it is. Contacts from
  // before messages were encrypted (routes) cannot be written to any more, so they go.
  useEffect(() => {
    if (!loaded) return;
    const now: RelaySettings = { url: relayUrl, token: relayToken, via: viaUrl, viaToken, ownQueue };
    const data: Partial<SpaceData> = storedRelay.current ? changedRelaySettings(storedRelay.current, now) : { ...now };
    if (routesLeft.current) data.routes = {};
    if (Object.keys(data).length === 0) return;
    storedRelay.current = now;
    routesLeft.current = false;
    (hiddenKey ? updateHiddenData(currentSpace().space, pocket, hiddenKey, data) : updateCurrentSpaceData(data)).catch(() => {
      // A failed save only means the next launch starts empty.
    });
  }, [loaded, relayUrl, relayToken, viaUrl, viaToken, ownQueue]);

  // Takes a contact opened from a scanned code, once the saved contacts are loaded so they
  // cannot overwrite it. One offered among hidden chats' screens is theirs only: should they close
  // before their chats take it, no other chats add it.
  useEffect(() => {
    if (!loaded || !shown) return;
    return onContactOffered((code, offer) => {
      if (offer && offer.place.holder !== 'space' && !offerFor(offer, contactsPlace)) return;
      void acceptContact(code, offer);
    });
  }, [loaded, shown, relayUrl, relayToken, ownQueue, e2e]);

  // Takes an invite to a relay opened from a scanned link (app/relay-invite.tsx), once the saved
  // relay settings are loaded so they cannot overwrite it. Hidden chats take none.
  useEffect(() => {
    if (!loaded || !shown || hiddenKey) return;
    return onInviteOffered(currentSpace().space, (invite) => void joinRelay(invite));
  }, [loaded, shown, relayUrl, relayToken, ownQueue]);

  // Takes an invite for someone new opened from a scanned link (app/welcome.tsx), as the above.
  useEffect(() => {
    if (!loaded || !shown || hiddenKey || !e2e) return;
    return onWelcomeOffered(currentSpace().space, (welcome) => void takeWelcome(welcome));
  }, [loaded, shown, relayUrl, relayToken, ownQueue, e2e]);

  // Takes an invite by plain SMS opened from its link (app/text-invite.tsx), as the above.
  useEffect(() => {
    if (!loaded || !shown || hiddenKey || !e2e) return;
    return onTextInviteOffered(currentSpace().space, (invite) => void takeTextInvite(invite, invite.name));
  }, [loaded, shown, relayUrl, relayToken, ownQueue, e2e]);

  useEffect(() => {
    setAppActive(showsNow());
    return (hiddenKey ? onPlaceAppShown : onAppShown)(setAppActive);
  }, []);

  // A call in hidden chats ends when they close, as they do when Erevos goes to the background.
  // The space's calls go on over the other screens.
  useEffect(() => () => endCallsOf(hiddenCalls.current), []);

  // The lines of the space's calls, kept by lib/space-calls.ts, show here as they come.
  useEffect(() => {
    if (hiddenKey) return;
    return onSpaceCallLine((message) => showCallLine(message));
  }, [hiddenKey]);

  // A contact's messages are read once their chat shows on the screen: their phone is told with
  // the next look at the relay, and the disappearing ones start their time. So too while the chat
  // opens (e2e not there yet), when the messages show only to read as a look at the relay under
  // way ends, which through Tor can take tens of seconds: they are marked in the history they
  // came from (openingChats), which the home screen counts from, even if the chat is left before
  // it opens. Their phone is told with the chat's first look, once open; left before, it is not.
  // One of theirs that came before the time it was sent for (lib/later.ts) shows only then, and is
  // read only then: the clock (`now`) goes at its time. Counted as unread before it, it was marked
  // again and again without end, and the chat was drawn again each time.
  useEffect(() => {
    if (!shown || gated || !appActive || !(e2e || openingChats.current) || !selected?.startsWith(CONTACT_PREFIX)) return;
    const shownBy = Date.now();
    const unread = messages.filter((m) => m.peer === selected && !m.mine && m.mark < 2 && m.at <= shownBy);
    if (unread.length === 0) return;
    const peer = selected;
    // While it opens, only those that show: the look under way may keep more in the history meanwhile.
    markMessages(peer, false, 2, e2e ? null : unread.map((m) => m.tag))
      .then((tags) => receipt(peer, 'read', tags))
      .catch(() => {
        // Read here, but their phone is not told.
      });
  }, [shown, gated, appActive, e2e, selected, messages, now]);

  // While a contact's chat shows, it asks now and then whether their phone is open, saying this
  // one is. A chat that appears offline asks nothing, so it does not learn it either. It asks
  // again when a phone links nearby: the answer says whether it is theirs (lib/nearby.ts).
  const selectedHidden = contacts.some((c) => `${CONTACT_PREFIX}${c.identity}` === selected && c.hide);
  // Plays the radio stations and TV channels sent in the chat, at a tap (components/air-card.tsx).
  const air = useAir(!!hiddenKey, setNote);
  const selectedTor = contacts.some((c) => `${CONTACT_PREFIX}${c.identity}` === selected && c.tor === true);
  const selectedVoice = contacts.find((c) => `${CONTACT_PREFIX}${c.identity}` === selected)?.voice;
  const selectedLora = contacts.some((c) => `${CONTACT_PREFIX}${c.identity}` === selected && c.lora === true);
  // While the chat gets its encrypted conversation going again by itself, where that stands
  // (lib/chat-heal.ts): for a chat that stays at one tick, what this phone did and when.
  const selectedHeal = (details || (inPane && windowWide)) && e2e && selected?.startsWith(CONTACT_PREFIX) ? healLine(e2e.healing(selected.slice(CONTACT_PREFIX.length))) : '';
  const selectedAccepted = contacts.some((c) => `${CONTACT_PREFIX}${c.identity}` === selected && !c.request);
  const linked = hiddenKey ? 0 : nearby.count();
  useEffect(() => {
    if (!shown || gated || !appActive || !e2e || !selected?.startsWith(CONTACT_PREFIX) || selectedHidden || !selectedAccepted) return;
    const identity = selected.slice(CONTACT_PREFIX.length);
    const ask = () => {
      const target = relayTarget();
      // Said a moment ago already: they know, and answer that.
      if ((!target && linked === 0) || Date.now() - e2e.toldAt(identity) < (ONLINE * 1000) / 3) return;
      sendToContact(target, identity, '', { ask: true, on: ONLINE }).catch(() => {
        // Asked again in a while.
      });
    };
    ask();
    const timer = setInterval(ask, ASK_EVERY);
    return () => clearInterval(timer);
  }, [shown, gated, appActive, e2e, selected, selectedHidden, selectedAccepted, relayUrl, relayToken, viaUrl, viaToken, ownQueue, linked]);

  // Asks our relay for its key once its address is known, and again while it cannot be reached:
  // until then what goes from here names it with no key. A relay without one, or an app whose core
  // cannot seal, leaves the key out of our link: then only contacts on our relay can reach us.
  useEffect(() => {
    const url = relayUrl.trim();
    setOwnRelayKey('');
    if (!url || !canRelaySeal()) return;
    return askRelayKey({ url, token: relayToken.trim() || undefined }, (key) => key && setOwnRelayKey(toBase64Url(key)));
  }, [relayUrl, relayToken]);

  // Once a place is chosen for the link, asks our relay for a ticket for one, so whoever adds us
  // with no relay of their own takes one (lib/relay.ts, lendTicket). A link is passed on, so the
  // ticket is a key to the relay for whoever sees it: never put in by itself. It is kept with the
  // space's data while it has more than a week left, so the link stays the same; then a new one is
  // asked for. A place lent to us lends none on, and hidden chats lend none.
  const canSharePlace = loaded && !hiddenKey && !!relayUrl.trim() && !isLentToken(relayToken);
  useEffect(() => {
    const url = relayUrl.trim();
    setOwnTicket('');
    setPlaceNote('');
    if (!sharePlace || !canSharePlace) return;
    let active = true;
    void (async () => {
      const kept = (await loadCurrentSpaceData()).lend;
      const left = kept.ticket && sameRelay(kept.relay, url) ? ticketExpires(kept.ticket) - Date.now() : 0;
      if (left > TICKET_KEPT) {
        if (active) setOwnTicket(kept.ticket);
        return;
      }
      try {
        const ticket = await lendTicket({ url, token: relayToken.trim() || undefined });
        if (!active) return;
        setOwnTicket(ticket ?? '');
        if (!ticket) setPlaceNote(t('Your server lends no places: its operator has not turned lending on.'));
        await updateCurrentSpaceData({ lend: ticket ? { relay: url, ticket } : NO_LENDING });
      } catch {
        // The relay cannot be reached: the one kept, while it lasts, and asked again next time.
        if (!active) return;
        if (left > 0) setOwnTicket(kept.ticket);
        else setPlaceNote(t('Your server cannot be reached, so the link has no place in it.'));
      }
    })().catch(() => undefined);
    return () => {
      active = false;
    };
  }, [sharePlace, canSharePlace, relayUrl, relayToken]);

  // Looks at our own relay queue every few seconds and opens what came. Without the core nothing
  // could open it, so the queue is left alone, and its messages wait on the relay. Started again
  // once our relay's key is known, so what its looks seal, the marks too, says it (here).
  useEffect(() => {
    const url = relayUrl.trim();
    if (!url || !ownQueue || !e2e || !relayFree) return;
    // Taking messages goes straight to our relay; sending goes through the second relay if set.
    const own: Relay = { url, token: relayToken.trim() || undefined };
    let sends = relayFor(url, relayToken, viaUrl, viaToken) ?? own;
    // A call from here starts without asking for the call relay first (lib/relay.ts callRelay).
    warmCallRelay(own);
    const recipient = fromHex(ownQueue.recipientHex);
    const ownSender = ownQueue.senderHex;
    let active = true;
    let busy = false;
    // The note shown while the relay could not be reached, taken back once it answers again.
    let failed: string | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    // In the background: whether the last look waited at the relay, and how many failed in a row (lib/receiver.ts).
    let waited: Waited = false;
    let failures = 0;
    // Reads at once what came to a contact's own queue, during a look.
    let readMine: () => Promise<void> = () => Promise.resolve();
    async function look() {
      if (busy || !e2e) return;
      busy = true;
      waited = false;
      // Once the backup relay is ready, sends go through it when ours cannot be reached.
      sends = withBackup(sends, spareBackup(spareStore));
      // One message from our queue (`own`), from one of the others (`old`, lib/queue-move.ts), or
      // from the backup queue: what it was to the junk meter.
      const take = async (bytes: Uint8Array, kind?: QueueKind | 'old', mine = ''): Promise<Took> => {
        if (!e2e) return { junk: false };
        // A group's message (lib/groups.ts): the space's, or this hidden place's.
        if (isGroupPacket(bytes)) return { junk: !(await takeGroup(bytes).catch(() => true)) };
        // An answer to an SMS invite sent from here: their contact link.
        const invited = hiddenKey ? null : await takeInviteAnswer(e2e, bytes, ownSender, here()).catch(() => null);
        if (invited) {
          if (active) setContacts(e2e.contacts());
          if (active) {
            // An invite shown as a QR code or shared as a link has no number: whoever took it joined.
            const added = e2e.contacts().find((c) => c.identity === invited.identity);
            const name = invited.number ? '' : (added?.name ?? '');
            // New chat waiting for them, on Near me or Far away, says so on its last page.
            if (added && !added.request && !invited.number) showJoined(invited.identity);
            setNote(
              invited.card
                ? added?.request
                  ? t('Someone added you with your contact QR code: their chat waits as a message request.')
                  : t('Someone added you with your contact QR code, and is your contact now.')
                : invited.number
                ? t('{number} has Erevos. Messages to that number now go through Erevos, end-to-end encrypted.', { number: invited.number })
                : name
                  ? t('{name} took your invite and is your contact now: what you write to each other is end-to-end encrypted.', { name })
                  : t('Someone took your invite and is your contact now: what you write to each other is end-to-end encrypted.'),
            );
          }
          return { junk: false };
        }
        // Taken from the relay, so kept even if the chat closed meanwhile.
        let received = await e2e.receive(bytes, kind === 'own' ? { onOwn: ownSender } : mine ? { onMine: mine } : { old: kind !== undefined });
        // Someone whose SMS invite was answered here: a contact at once, not a message request.
        const inviter = !hiddenKey && received.kind === 'message' && received.added ? await linkInviter(e2e, received.identity).catch(() => null) : null;
        if (inviter && received.kind === 'message') received = { ...received, request: false };
        handle(received, false, 'relay');
        if (inviter && active) {
          setNote(
            inviter.number
              ? t('{number} has Erevos and is now a contact. Messages to that number go through Erevos.', { number: inviter.number })
              : inviter.name
                ? t('Welcome to Erevos. {name} is your contact now: what you write to each other is end-to-end encrypted.', { name: inviter.name })
                : t('Welcome to Erevos. Whoever invited you is your contact now: what you write to each other is end-to-end encrypted.'),
          );
          // Their invite was answered from New chat (I have their code): it ends on its last page.
          if (!inviter.number && received.kind === 'message') showJoined(received.identity);
        }
        return tookOf(received);
      };
      // Tells a kept contact where this chat reads now, in a quiet message with nothing in it: from
      // the queue and the ring queue kept now, which a move just changed (lib/queue-move.ts).
      const tellNow = async (identity: string) => {
        const { space, key } = currentSpace();
        const data = await (hiddenKey ? loadHiddenData(space, pocket, hiddenKey) : loadCurrentSpaceData());
        const rf = hiddenKey ? (ringing && data.ringQueue ? data.ringQueue.senderHex : '') : undefined;
        const sealed = await e2e.seal(identity, '', data.ownQueue?.senderHex ?? ownSender, { at: here(), rf });
        await handOver(e2e, sends, identity, sealed, [sealed.packet], 'quiet');
      };
      // What came to the backup queue, whether or not our relay answers.
      const spare = (down = false) => lookAtSpare(e2e, (bytes) => take(bytes).then(() => undefined), () => !active, spareStore, down).catch(() => undefined);
      const found = { taken: 0, junk: 0 };
      // What came to a contact's own queue, as a call's offer, is read before the sends and between
      // them, which through Tor can take tens of seconds (QueueMove.readCame).
      const early = () => (active && mover.current ? mover.current.readCame({ own, takeMine: (bytes, r) => take(bytes, 'old', r), stop: () => !active }).catch(() => undefined) : Promise.resolve());
      readMine = early;
      try {
        await early();
        await sendPending(e2e, sends);
        await early();
        await notLong(sendCopies(e2e, sends));
        await early();
        // What this phone carries for its relays, from phones nearby or its own (lib/nearby.ts).
        if (!hiddenKey) void nearby.uploadCarried((url, sealed, mark) => carryTo(sends, url, sealed, mark)).catch(() => undefined);
        // An SMS invite sent from the SMS screen since: its answer may be on its way.
        if (!hiddenKey) await refreshSmsLink().catch(() => undefined);
        await early();
        // Out of a call: waits at the relay until something comes, to the other queues there too, or something is to be said (lookNow).
        const others = awayQueues((await mover.current?.queues().catch(() => null)) ?? null, url);
        const answers = () => {
          if (failed === null || !active) return;
          const shown = failed;
          setNote((current) => (current === shown ? t('The server answers again.') : current));
          failed = null;
        };
        if (!hiddenKey && !currentCall() && !currentGroupCall()) waited = await waitWhileAway(own, recipient, others.map(fromHex));
        // Nothing came to the queue while the wait lasted: it is not asked again.
        if (waited === 'empty') answers();
        for (let i = 0; i < RECEIVE_BATCH && waited !== 'empty' && active; i++) {
          const bytes = await receiveMessage(own, recipient);
          answers();
          if (!bytes) break;
          found.taken++;
          if ((await take(bytes, 'own')).junk) found.junk++;
        }
        await spare();
        // A move due, kept contacts told, the other queues read (lib/queue-move.ts). Moved, the look
        // starts again on the new queue.
        const moved = active && mover.current ? await mover.current.look({ own, found, take, takeMine: (bytes, r) => take(bytes, 'old', r), tell: tellNow, shows: showsNow(), inCall: !!(currentCall() || currentGroupCall()), waited: waited !== false, stop: () => !active, empty: waited === 'empty' ? others : [] }).catch(() => null) : null;
        if (moved && active) {
          if (moved.notes.length > 0) setNote(moved.notes.join(' '));
          const after = await mover.current!.queues().catch(() => null);
          if (active && after) setLinkQueue(after.link?.queue ?? null);
          if (moved.queue) {
            setOwnQueue(moved.queue);
            return;
          }
        }
        // With the queue the link names as the look left it, never the own queue a move just made.
        const after = await mover.current?.queues().catch(() => null);
        if (!hiddenKey) await answerInvites(e2e, after ? linkOf(after, after.now?.queue ?? ownQueue!).senderHex : ownSender, here(), sends).catch(() => undefined);
        // Invites by plain SMS that are over: their invites to the relay, taken back when unused.
        if (!hiddenKey) await expireTextInvites(own).catch(() => undefined);
        // What waited to go, now that the relay answers.
        void sendWaitingNow.current(true);
        await sendReceipts(sends);
        await sendKeys(sends);
        await relayOffers.current(own, sends);
        await invitesCame.current(own).catch(() => undefined);
        // Imported chats shared, going and coming in rounds (lib/share-rounds.ts).
        shareDrive.current(own);
        // Texts that went through Nostr, not said to have come in time, through the relay as well.
        await sendNostrBackups(e2e, sends);
        // To contacts Nostr is the only way to, what is due there again (lib/nostr-chats.ts).
        await sendNostrAgain(e2e);
        await notLong(sendCopies(e2e, sends));
        // A hidden place's groups: what the relay did not take, and keys due (the space's: lib/receiver.ts).
        await placeGroups?.flush().catch(() => undefined);
        failures = 0;
      } catch (error) {
        failures++;
        await spare(!isQueueNotFound(error));
        if (!active) return;
        if (!isQueueNotFound(error)) {
          failed = errorText(error);
          setNote(failed);
          return;
        }
        // The relay no longer has our queue (deleted, or a relay that keeps queues in memory
        // was restarted). Make a new one so messages can reach us again: contacts are told.
        try {
          const queue = await mover.current?.lost(own);
          if (!active || !queue) return;
          setOwnQueue(queue);
          setNote(t('The server had lost your queue, so you have a new one. Your contacts are told quietly.'));
        } catch (retry) {
          if (active) setNote(errorText(retry));
        }
      } finally {
        busy = false;
      }
    }
    // Asked to look at once while a look was under way: the next one starts as soon as it ends.
    let again = false;
    lookAgain.current = () => {
      again = true;
    };
    function next() {
      const inCall = currentCall() || currentGroupCall();
      timer = setTimeout(
        async () => {
          timer = null;
          await look();
          if (active) next();
        },
        again ? 0 : inCall ? LOOK_IN_CALL : showsNow() ? shownPace(waited, LOOK_EVERY) : awayPace(waited, failures),
      );
      again = false;
    }
    next();
    // The copies for contacts' endpoints of what was just sealed go at once (lib/fanout.ts).
    const stopCopies = e2e.onCopies(() => void sendCopies(e2e, sends).catch(() => 0));
    // Shown again: looks at once, not after a wait meant for the background.
    const shown = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !timer) return;
      clearTimeout(timer);
      timer = null;
      void look().finally(() => active && !timer && next());
    });
    // Something came to a contact's own queue (lib/contact-queues.ts): a look at once, or right
    // after the one under way, which meanwhile reads it whatever it is waiting on: a call's offer
    // does not wait for the look's sends.
    const stopCame = onContactsCame(() => {
      if (!timer) {
        again = true;
        void readMine();
        return;
      }
      clearTimeout(timer);
      timer = null;
      void look().finally(() => active && !timer && next());
    });

    return () => {
      active = false;
      shown.remove();
      stopCame();
      stopCopies();
      if (timer) clearTimeout(timer);
    };
  }, [relayUrl, relayToken, viaUrl, viaToken, ownQueue, e2e, ownRelayKey, relayFree]);

  // To each contact with no queue of their own, added here or accepted, once: an invite to this
  // phone's relay, sent by itself in a message with nothing to show, whatever way the two first met
  // (lib/relay-offer.ts). Only while something reaches them now, so no invite is made for nothing:
  // it is one of this phone's invites there (lib/relay.ts makeInvite). Where this phone may invite
  // no one, none goes; nor from hidden chats. And once this phone took one itself, its contacts are
  // told quietly where it reads now.
  const offeredNow = useRef(new Set<string>());
  const relayOffers = useRef((_own: Relay, _sends: Relay) => Promise.resolve());
  relayOffers.current = async (own, sends) => {
    if (!e2e || hiddenKey || !ownQueue) return;
    if (tellJoined.current) {
      tellJoined.current = false;
      for (const contact of e2e.contacts()) if (!contact.request) await sendToContact(sends, contact.identity, '', {}, true).catch(() => undefined);
    }
    if (!own.token || isLentToken(own.token)) return;
    for (const identity of e2e.relayInvitesDue()) {
      if (offeredNow.current.has(identity) || (!nearby.isNear(identity) && !(nostrReady() && e2e.readsOnNostr(identity)))) continue;
      offeredNow.current.add(identity);
      try {
        // The relay sees a name of random letters and digits; the contact's stays here (lib/e2e.ts lineFor).
        const name = e2e.contacts().find((c) => c.identity === identity)?.name || identity.slice(0, 8);
        const made = await makeInvite(own, await e2e.lineFor(name));
        if (!made) return;
        await sendToContact(sends, identity, '', { more: { ri: { r: own.url, c: made.code } } }, true);
        await e2e.relayInviteSent(identity, Date.now(), inviteId(made.code));
      } catch {
        // Tried again the next time Erevos opens.
      }
    }
  };

  // Of the contacts sent such an invite, each whose phone came onto this phone's relay with it:
  // said once in their chat, on this phone only, with Take back under that line while they are
  // there (his word, 11-25). The relay is asked only while one of them reads on it and was not said
  // yet (lib/invite-place.ts invitesToSettle); one it does not list as used is forgotten.
  const invitesCame = useRef((_own: Relay) => Promise.resolve());
  invitesCame.current = async (own) => {
    if (!e2e || hiddenKey) return;
    const due = e2e.invitesToSettle(own.url);
    if (due.length === 0) return;
    // Not answered now: asked again on the next look. Null: this phone cannot invite there (now).
    const listed = await listInvites(own).catch(() => undefined);
    if (listed === undefined) return;
    for (const { identity, id } of due) {
      const came = !!listed?.some((invite) => invite.id === id && invite.used > 0);
      await e2e.relayInviteSettled(identity, came);
      const peer = `${CONTACT_PREFIX}${identity}`;
      if (came) latest.current.line(keptLineMessage(peer, false, inviteLine('came', label(peer, e2e.contacts())), 0));
    }
  };

  // Takes back the place on this phone's relay that the contact of the chat open came onto with
  // its invite (lib/invite-place.ts holdsPlace), as Your invites does: their phone can no longer use
  // the relay, and the phones it invited keep theirs.
  async function takeBackPlace() {
    const identity = selected?.startsWith(CONTACT_PREFIX) ? selected.slice(CONTACT_PREFIX.length) : '';
    const own = ownRelay();
    const id = own && e2e ? e2e.heldPlace(identity, own.url) : null;
    if (!e2e || !own || !id) return;
    const peer = `${CONTACT_PREFIX}${identity}`;
    const name = label(peer, e2e.contacts());
    const sure = await confirm(
      t("Take back {name}'s access?", { name }),
      t('Their phone can no longer use this server from now on. The phones it invited keep theirs.'),
      t('Take back'),
    );
    if (!sure) return;
    try {
      const done = await takeBackInvite(own, id);
      await e2e.relayPlaceTakenBack(identity);
      if (done) latest.current.line(keptLineMessage(peer, true, inviteLine('back', name), 0));
      else setNote(t('That invite was gone already.'));
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // With no relay queue, what goes through Nostr to the contacts it is the only way to (lib/nostr-chats.ts
  // nostrOnlyWay), while Tor is ready: what waited, the marks that messages came and were read, new
  // prekeys, and what is due there again. What comes there is read as with a relay (takeNostr). In
  // hidden chats too, which have no relay then either.
  // As the space or these hidden chats stop showing, those told meanwhile that they were open hear
  // when they closed, at once, while the chats are still open (E2E.closeDue, lib/last-seen.ts).
  // The log notes nothing of it: hidden chats opening over the space close it too (lib/receiver.ts tellOpenLater).
  const tellClosed = useRef<(key: string, since: number, at: number) => void>(() => undefined);
  tellClosed.current = (key, since, at) => {
    const due = e2e?.closeDue(since, at, key) ?? [];
    if (due.length === 0) return;
    for (const identity of due) answers.current.add(`${CONTACT_PREFIX}${identity}`);
    void sendReceipts(relayTarget(), true).catch(() => undefined);
  };
  useEffect(() => onShownEnded((key, since, at) => tellClosed.current(key, since, at)), []);
  const nostrLook = useRef(() => Promise.resolve());
  nostrLook.current = async () => {
    if (!e2e || !nostrReady()) return;
    await sendKeys(null);
    await sendNostrAgain(e2e);
    await sendWaitingNow.current(false);
    await sendReceipts(null);
  };
  useEffect(() => {
    if (!e2e || !relayFree || (relayUrl.trim() && ownQueue)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    function next() {
      timer = setTimeout(
        async () => {
          timer = null;
          await nostrLook.current().catch(() => undefined);
          if (active) next();
        },
        showsNow() ? NOSTR_LOOK : NOSTR_LOOK_AWAY,
      );
    }
    next();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [relayUrl, ownQueue, e2e, relayFree]);

  // Calls that came while these hidden chats were closed, and still ring (lib/place-receiver.ts):
  // they ring here, now that the PIN opened them.
  useEffect(() => {
    if (!hiddenKey || !e2e || !loaded) return;
    for (const received of takePlaceCalls(currentSpace().space, pocket)) {
      if (!received.call) continue;
      void callSignal(callPlace, `${CONTACT_PREFIX}${received.identity}`, received.call, received.request, rtc, received.from).then((said) => {
        if (said) setNote(said);
      });
    }
  }, [e2e, loaded]);

  // What one message from the relay, or from a phone nearby, brings. Gives whether what it brought
  // is in the history, once a voice message's sound is kept too.
  function handle(received: Awaited<ReturnType<E2E['receive']>>, nostr = false, route?: Route): Promise<boolean> {
    let keeping = Promise.resolve(true);
    if (!e2e) return Promise.resolve(false);
    if (received.kind === 'refused') {
      if (received.reason === 'plain') setNote(t('A message that was not end-to-end encrypted came, and was not shown.'));
      return Promise.resolve(false);
    }
    const peer = `${CONTACT_PREFIX}${received.identity}`;
    if (received.kind === 'message' && (route === 'relay' || route === 'straight' || (nostr && route === undefined))) nearby.heardElsewhere(received.identity);
    // Erevos in the background: the notice says one more came (lib/background.ts), at its time
    // for one sent for later that a relay sent too soon (lib/later.ts), and so it shows.
    const shows = showsAt(received.due);
    // In the chat, one that waited on a relay is put at when it was sent (lib/later.ts cameAt).
    const placed = cameAt(received.due, received.sent);
    // One that came already, from their account and again from one of their endpoints, or through
    // the phone and again directly, is shown once (docs/multi-device.md); so is a part of a voice
    // message that came already, as it goes again whole after only some of it went.
    const twice =
      received.twice || (!!received.tag && !!history.current?.has(peer, received.tag)) || (!!received.voice && voiceParts.current.has(peer, received.voice));
    if (!twice && isNews(received)) {
      // A nudge (#192): the phone vibrates while Erevos shows, unless the chat is muted. Only for one
      // that is kept as a message, with its words, and sent just now: not one that waited on the
      // server and comes as Erevos catches up (lib/nudge-rules.ts nudgeFresh).
      if (received.more.ping && received.text && !received.request && showsNow() && nudgeFresh(received.sent, Date.now())) nudgeCame(peer, received.quiet || mutedNow(e2e.notifyOf(received.identity)));
      if (!hiddenKey) messageCameAt(shows, received.quiet, screenOfChat(received.identity), undefined, received.tag);
      // Open hidden chats sound as the others do while Erevos shows; in the background they say it
      // only if their place says so while closed (Say when a message comes).
      // One that waits for its time tells then only while these chats are still open, or their place says so.
      else if (showsNow() || watchedNow.current) messageCameAt(shows, received.quiet, screenOfHidden(pocket), screenOfChat(received.identity), received.tag, () => watchedNow.current || (showsNow() && hiddenOpen.current));
    }
    setContacts(e2e.contacts());
    setSelected((current) => current ?? peer);
    if (received.call) {
      void callSignal(callPlace, peer, received.call, received.request, rtc, received.from).then((said) => {
        if (said) setNote(said);
      });
    }
    if (received.group) void (placeGroups ? placeGroups.signal(received.identity, received.group, received.request) : takeGroupSignal(received.identity, received.group, received.request)).catch(() => undefined);
    // Its posts show on the space's wall, never a hidden place's (lib/space-channels.ts).
    if (received.wall && !placeGroups) void takeWallItem(received.identity, received.wall).catch(() => undefined);
    if (received.online || received.seen) setNow(Date.now());
    const hidden = e2e.contacts().some((c) => c.identity === received.identity && c.hide);
    if (received.ask && !received.request && !hidden && answersAsk(e2e.toldAt(received.identity), Date.now(), showsNow())) {
      answers.current.add(peer);
      lookNow();
    }
    // What else it is: an answer to one of the chat's messages, a sticker.
    // One sent without sound that waits for its time keeps it, for its notice then (lib/background.ts).
    const parts: { quiet?: boolean } & Parts = { ...(received.quiet && shows > Date.now() ? { quiet: true } : {}), ...(received.re ? { re: received.re } : {}), ...contentOf(received.more), ...(nostr ? { nostr: true } : route ? { route } : {}) };
    // Put together while the history does not hold it, from what came before too, and kept once
    // whole, as the receiver does (lib/receiver.ts).
    if (received.voice && !(received.tag && history.current?.has(peer, received.tag))) {
      const whole = voiceParts.current.add(peer, received.voice);
      const { tag, timer } = received;
      if (whole && !twice) {
        if (whole.talk && listening.current === peer) {
          stopPlaying.current?.();
          stopPlaying.current = playVoice(whole.audio, () => undefined);
        }
        keeping = saveClip(whole.audio, whole.ms)
          .then(async (voice) => {
            // Its other copy, whole meanwhile.
            if (tag && history.current?.has(peer, tag)) await deleteClip(voice.id);
            else {
              addMessage(peer, '', false, tag, timer, voice, undefined, 0, placed, parts);
              if (tag) receipt(peer, 'got', [tag]);
            }
            return true;
          })
          .catch((error) => {
            setNote(t('A voice message came but could not be kept. {error}', { error: errorText(error) }));
            return false;
          });
      }
    }
    if (received.file && !twice) {
      // Taken from the relay by the effect that watches for files waiting, unless it came straight
      // from their phone (lib/space-straight.ts); said to have and not here, it comes again.
      const file = cameRef(received.identity, received.file, received.tag, !!hiddenKey);
      const tag = file ? addMessage(peer, '', false, received.tag, received.timer, undefined, file, 0, placed, parts) : '';
      if (file) receipt(peer, 'got', [tag]);
      // Imported chats shared: kept with the next round of shares (lib/share-rounds.ts).
      if (file && received.file.history && sharedChats.current) void packCame(sharedChats.current, received.identity, tag).then(() => shareDrive.current(ownRelay()), () => undefined);
    }
    // How far a share is, said by the other phone: taken in with the next round.
    if (received.more.rounds && !received.twice && sharedChats.current) void roundsCame(sharedChats.current, received.identity, received.more.rounds).then(() => shareDrive.current(ownRelay()), () => undefined);
    // Chats shared from here, tapped there: being taken, or did not come; the line says so.
    if (received.more.taking && !received.twice && sharedChats.current) void takingCame(sharedChats.current, received.identity, received.more.taking).catch(() => undefined);
    if (received.text && !twice) {
      addMessage(peer, received.text, false, received.tag, received.timer, undefined, undefined, 0, placed, parts);
      if (received.tag) receipt(peer, 'got', [received.tag]);
    }
    // A copy of words or a file that came already is said to have come again: their phone may have
    // started to wait on it anew, as it went again, and without this word it waits for ever.
    if (twice && received.tag && (received.text || received.file) && history.current?.has(peer, received.tag)) receipt(peer, 'got', [received.tag]);
    // Marked on the screen at once. A mark the history could not keep is the old one when the chat next opens.
    if (received.got.length > 0) {
      // How long each took from written to their phone's word, for the log for testing (lib/debug-log.ts measuredSince).
      const written = received.got.map((got) => history.current?.writtenAt(peer, got) ?? null);
      const gotAt = Date.now();
      markMessages(peer, true, 1, received.got)
        .then((came) => received.got.forEach((got, i) => (came.includes(got) ? measuredSince('msg', 'got-back', written[i], gotAt) : undefined)))
        .catch(() => undefined);
    }
    // And theirs from their phone to this one, by their clock.
    if (!twice && (received.text || received.file)) measuredSince('msg', 'way', received.sent);
    if (received.read.length > 0) markMessages(peer, true, 2, received.read).catch(() => undefined);
    // Their reaction to one of the chat's messages, or none any more.
    if (received.react) {
      const { tag, emoji } = received.react;
      setMessages((list) => list.map((m) => (m.peer === peer && m.tag === tag ? { ...m, theirReaction: emoji || undefined } : m)));
      history.current?.react(peer, tag, false, emoji).catch(() => undefined);
    }
    // An invite to their relay (lib/relay-offer.ts): taken now, or, from a request, once accepted.
    const offer = hiddenKey || twice ? null : offerOf(received);
    if (offer && !offer.request) void takeOffer(offer, offer.from);
    else if (offer) void keepOffer(offer).catch(() => undefined);
    // A step of an introduction (lib/intros.ts): kept, answered by what follows, the contact it gives added.
    if (received.more.intro && !twice) {
      const chats = e2e;
      const send = (m: IntroSend) => sendToContact(relayTarget(), m.to, '', { more: m.more }, true).then(() => undefined);
      void takeIntro(chats, received.identity, received.more.intro, received.request, send, ownQueue?.senderHex ?? '', here())
        .then((came) => {
          setIntroTick((n) => n + 1);
          if (came?.kind === 'add') {
            setContacts(chats.contacts());
            setNote(t('{name} is now a contact, introduced by {by}. Compare the safety number with theirs.', { name: came.name, by: label(peer, chats.contacts()) }));
          }
        })
        .catch((error) => setNote(errorText(error)));
    }
    // A piece of their backup password, to keep for them, or one of ours given back (lib/pieces-kept.ts).
    if (received.more.piece && !twice) void keepPieceFrom(e2e, received.identity, received.more.piece, received.request).catch(() => null);
    // They type to us now, or wrote: then they no longer do.
    if (received.more.typing) typing.set(peer, true);
    else if (received.text || received.voice || received.file) typing.set(peer, false);
    // A step of a link for «typing» straight between the two phones (lib/typing-links.ts): these chats' own links.
    if (received.more.tl && !twice && !received.request) linkSignal(rtc, received.identity, received.more.tl, !!hiddenKey);
    // A step of a file that goes straight (lib/straight-files.ts).
    if (received.more.df && !twice && !received.request) straightSignal(received.identity, received.more.df, !!hiddenKey);
    // Where they are, as they share it live (lib/live-place.ts); in hidden chats, their own. Anything
    // from them says they read their queue, so places go to them each minute again.
    (hiddenKey ? hiddenLive : live).answered(received.identity);
    if (!hiddenKey) outings.answered(received.identity);
    if (received.more.outing && !hiddenKey && !twice) outings.came(received.identity, received.more.outing, route === 'nearby');
    if (received.more.live) (hiddenKey ? hiddenLive : live).heard(received.identity, received.more.live, route === 'nearby' ? 'nearby' : route === 'lora' ? 'lora' : 'server');
    // One of the chat's messages pinned to its top on their phone, or taken down; their vote on a poll.
    const { pin, vote } = received.more;
    if (pin) pinHere(peer, pin.tag, pin.on);
    if (vote) {
      setMessages((list) =>
        list.map((m) => {
          if (m.peer !== peer || m.tag !== vote.tag || !m.poll || m.closed) return m;
          const chose = checkedChoices(vote.chose, m.poll.o.length, !!m.poll.m);
          return chose ? { ...m, theirVote: chose } : m;
        }),
      );
      history.current?.vote(peer, vote.tag, false, vote.chose).catch(() => undefined);
    }
    // They ended one of their polls: it shows how the votes stood, and takes no more.
    const { close } = received.more;
    if (close) {
      const at = Date.now();
      history.current
        ?.close(peer, close.tag, false, at)
        .then((changed) => {
          if (changed) setMessages((list) => list.map((m) => (m.peer === peer && m.tag === close.tag && !m.mine && m.poll ? { ...m, closed: at } : m)));
        })
        .catch(() => undefined);
    }
    // They paid one of our payment requests, as they marked it (lib/pay.ts): once.
    const { settled } = received.more;
    if (settled) {
      const at = Date.now();
      history.current
        ?.paid(peer, settled.tag, false, at)
        .then((changed) => {
          if (!changed) return;
          setMessages((list) => list.map((m) => (m.peer === peer && m.tag === settled.tag && m.mine && m.pay ? { ...m, paid: at } : m)));
          setNote(t('{name} marked your payment request paid.', { name: label(peer, e2e.contacts()) }));
        })
        .catch(() => undefined);
    }
    // New words for one of theirs, as only they change their own: shown as edited.
    const { edit } = received.more;
    if (edit) {
      const at = Date.now();
      history.current
        ?.edit(peer, edit.tag, false, edit.text, at)
        .then((changed) => {
          if (!changed) return;
          setMessages((list) => list.map((m) => (m.peer === peer && m.tag === edit.tag ? { ...m, text: edit.text, edited: at, preview: previewAfterEdit(m.preview, edit.text) } : m)));
          setNote(t('{name} edited a message.', { name: label(peer, e2e.contacts()) }));
        })
        .catch(() => undefined);
    }
    const name = label(peer, e2e.contacts());
    if (received.timerChanged) {
      setNote(
        received.timer
          ? t('{name} set new messages in this chat to disappear {time} after they are read.', { name, time: timerLabel(received.timer) })
          : t('{name} turned disappearing messages off in this chat.', { name }),
      );
    }
    if (received.shotsChanged) {
      setNote(received.noShots ? t('{name} blocked screenshots of this chat, on both phones.', { name }) : t('{name} allowed screenshots of this chat again.', { name }));
    }
    if (received.tellShotsChanged) setNote(received.tellShots ? t('{name} turned on telling of screenshots in this chat, on both phones.', { name }) : t('{name} turned off telling of screenshots in this chat.', { name }));
    // Once gone, the notice no longer counts it (lib/background.ts).
    const gone = (tag: string | null) => () => void messageGone(screenOfChat(received.identity), tag, !hiddenKey).catch(() => undefined);
    if (received.erase && 'all' in received.erase) {
      void forgetChat(peer).then(gone(null));
      setNote(t('{name} deleted the messages of this chat on both phones.', { name }));
    } else if (received.erase) {
      void forgetMessage({ id: -1, peer, text: '', mine: false, tag: received.erase.tag, until: 0, lasts: 0, mark: 0, at: 0 }).then(gone(received.erase.tag));
      setNote(t('{name} deleted a message on both phones.', { name }));
    }
    if (received.added && received.request) {
      const by = e2e.cameBy(received.identity);
      setNote(by ? t('Message request from {name}, by your link {link}. Accept it to answer, or refuse it.', { name, link: by }) : t('Message request from {name}: they have your contact link. Accept it to answer, or refuse it.', { name }));
    } else if (received.added) {
      setNote(t('New chat with {name}: they added your contact link. Compare the safety number with theirs.', { name }));
    }
    return keeping;
  }

  // Shows a message, and keeps it on the phone when it is with a contact, for `timer` seconds once
  // read if it disappears. A contact's message from an Erevos before tags gets one known to this
  // phone only. Returns its tag.
  // A message of ours that waits to go is marked so (`mark`, lib/waiting.ts); one sent for later
  // has the time it should go (`at`), and shows after the others until then, as does theirs sent
  // for later that came before its time, which shows only then. `more`: of ours, the relay that
  // holds it for later, or that it waits to go without sound; of either, its Parts. `before`: ours,
  // kept as waiting before it went (keepBefore), which says now how it went, or waits on. `goes`: a
  // photo or file shown since it was sent (lib/file-goes.ts), which it takes the place of.
  function addMessage(
    peer: string,
    text: string,
    mine: boolean,
    tag = '',
    timer = 0,
    voice?: VoiceRef,
    file?: FileRef,
    mark: Mark = 0,
    at = Date.now(),
    more: { held?: HeldAt; heldFor?: string; quiet?: boolean } & Parts = {},
    before = false,
    goes?: GoesHandle,
  ): string {
    const contact = peer.startsWith(CONTACT_PREFIX);
    const kept = contact ? tag || newTag() : '';
    const lasts = contact ? timer : 0;
    // Ours their phone said came, or read, before it went from here (through Nostr): shown so, as kept (History.add).
    const early = mine && contact ? (history.current?.markedEarly(peer, kept) ?? null) : null;
    // Or since it was kept, before it was said to have gone.
    const was = before ? history.current?.messages().find((m) => m.mine && m.peer === peer && m.tag === kept) : undefined;
    const marked =
      was && (was.mark ?? 0) > 0 ? { until: was.until ?? 0, lasts: was.lasts ?? 0, mark: was.mark! } : early ? withMark({ until: 0, lasts, mark }, early.mark, early.at) : { until: 0, lasts, mark };
    const message: Message = { id: goes?.goes.id ?? nextId.current++, peer, text, mine, tag: kept, ...marked, at, voice, file, ...more };
    setMessages((list) => {
      const later = list.findIndex((m) => m.at > at);
      return later < 0 ? [...list, message] : [...list.slice(0, later), message, ...list.slice(later)];
    });
    goes?.end(message);
    if (contact && before) {
      if (mark !== WAITING) history.current?.wentNow(peer, kept, { text, lasts, ...more }).catch(() => undefined);
    } else if (contact) {
      history.current?.add({ peer, text, mine, at, tag: kept, lasts, mark, voice, file, ...more }).catch(() => {
        // Shown, but gone when the chat next opens.
      });
    }
    return kept;
  }

  // Keeps ours as waiting before it goes straight to their phone (lib/space-typing.ts sayStraight),
  // so it is not lost should Erevos stop on the way: then it goes by itself, once, by its tag. When
  // it was kept, and what is called once it went or failed; null when it does not go straight, or
  // could not be kept, and it is kept once it went, as before.
  async function keepBefore(message: { peer: string; text: string; tag: string; lasts: number; voice?: VoiceRef; quiet?: boolean } & Parts): Promise<{ at: number; done: () => void } | null> {
    const kept = history.current;
    if (!kept || !carriesStraight(message.peer.slice(CONTACT_PREFIX.length), !!hiddenKey)) return null;
    const at = Date.now();
    const done = goingNow(message.tag);
    try {
      await kept.add({ ...message, mine: true, at, mark: WAITING });
      return { at, done };
    } catch {
      await kept.remove(message.peer, message.tag).catch(() => undefined);
      done();
      return null;
    }
  }

  // Raises the mark of a chat's messages, ours or theirs: all of them, or those with `tags`. A
  // disappearing one marked read starts its time. Returns, through the history, the tags raised.
  // When none is raised, the list stays the same one, so nothing that follows it runs again.
  function markMessages(peer: string, mine: boolean, mark: Mark, tags: string[] | null = null): Promise<string[]> {
    const now = Date.now();
    const asked = tags ? new Set(tags) : null;
    setMessages((list) => {
      let raised = false;
      const marked = list.map((m) => {
        if (m.peer !== peer || m.mine !== mine || m.mark >= mark || (asked && !asked.has(m.tag)) || (!mine && m.at > now)) return m;
        raised = true;
        return { ...m, mark, ...(mark === 2 && !m.until && m.lasts ? { until: now + m.lasts * 1000, lasts: 0 } : {}) };
      });
      return raised ? marked : list;
    });
    return (history.current ?? openingChats.current?.history)?.mark(peer, mine, mark, now, tags) ?? Promise.resolve([]);
  }

  // Deleted here, what hidden chats still owe the contact's phone of it never goes.
  // Each says when the chat's history has it.
  function forgetChat(peer: string): Promise<void> {
    setMessages((list) => list.filter((message) => message.peer !== peer));
    owed.current.forget(peer.slice(CONTACT_PREFIX.length));
    return history.current?.clear(peer).catch((error) => setNote(errorText(error))) ?? Promise.resolve();
  }

  function forgetMessage(message: Message): Promise<void> {
    setMessages((list) => list.filter((m) => m.id !== message.id && !(message.tag && m.peer === message.peer && m.tag === message.tag)));
    if (!message.tag) return Promise.resolve();
    owed.current.forget(message.peer.slice(CONTACT_PREFIX.length), message.tag);
    forgetWhy(message.tag);
    return history.current?.remove(message.peer, message.tag).catch((error) => setNote(errorText(error))) ?? Promise.resolve();
  }

  // What is done on this phone only, which the contact is not told of, the account's linked devices
  // do too (lib/devices.ts): in hidden chats, only their own devices, never the space's.
  function toDevices(peer: string, change: Omit<ChatChange, 'c'>) {
    if (!peer.startsWith(CONTACT_PREFIX)) return;
    changedHere({ c: peer.slice(CONTACT_PREFIX.length), ...change }, hiddenKey ? { space: currentSpace().space, pocket } : null);
  }

  function forgetChatHere(peer: string) {
    forgetChat(peer);
    toDevices(peer, { gone: true });
  }

  function forgetHere(message: Message) {
    forgetMessage(message);
    if (message.tag) toDevices(message.peer, { tag: message.tag, gone: true });
  }

  // Asks the contact's phone to delete messages too, and deletes them here once the relay has
  // taken that. If it cannot, nothing is deleted.
  async function eraseOnBoth(peer: string, erase: Erase, here: () => void) {
    const target = relayTarget();
    if (!target) {
      setNote(t('Not deleted. Type the server address in Server first.'));
      return;
    }
    try {
      const { way } = await sendToContact(target, peer.slice(CONTACT_PREFIX.length), '', { erase });
      here();
      if (way === 'straight') setNote(t("Deleted here and on {name}'s phone.", { name: label(peer, shownContacts) }));
      else setNote(t("Deleted here. {name}'s phone deletes them too when it next looks at the server.", { name: label(peer, shownContacts) }));
    } catch (error) {
      setNote(t('Not deleted. {reason}', { reason: notSentReason(error) }));
    }
  }

  function deleteMessages(peer: string) {
    const name = label(peer, shownContacts);
    const kept = !!archive && archive.linked(peer.slice(CONTACT_PREFIX.length)).length > 0;
    const question = kept
      ? t('Delete the messages with {name}? They cannot be brought back. Imported messages stay: delete them in Imported chats.', { name })
      : t('Delete the messages with {name}? They cannot be brought back.', { name });
    ask(t('Delete messages'), question, [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('This phone'), onPress: () => forgetChatHere(peer) },
      { text: t('Both phones'), style: 'destructive', onPress: () => void eraseOnBoth(peer, { all: true }, () => forgetChat(peer)) },
    ]);
  }

  function deleteMessage(message: Message) {
    // One a relay holds for later is taken back from it, if it did not go yet (takeBackHeld).
    if (message.held && message.at > Date.now()) {
      ask(t('Delete message'), t('Delete this message before it goes? The server that keeps it drops it.'), [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Delete'), style: 'destructive', onPress: () => takeBackHeld(message) },
      ]);
      return;
    }
    // One that waits never reached their phone.
    const both = message.peer.startsWith(CONTACT_PREFIX) && message.tag && message.mark !== WAITING;
    ask(t('Delete message'), t('Delete this message? It cannot be brought back.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('This phone'), onPress: () => forgetHere(message) },
      ...(both
        ? [{ text: t('Both phones'), style: 'destructive' as const, onPress: () => void eraseOnBoth(message.peer, { tag: message.tag }, () => forgetMessage(message)) }]
        : []),
    ]);
  }

  // Takes one a relay holds for later back from it, if it did not go yet, and deletes it then: where
  // it is held as kept, should it have been held anew since the chat showed it, in turn with a
  // safety message being held anew (lib/safety.ts), which then never is again.
  function takeBackHeld(message: Message) {
    const heldNow = () => history.current?.messages().find((m) => m.peer === message.peer && m.tag === message.tag)?.held ?? message.held!;
    void inTurn(message.tag, async () => {
      const dropped = await takeBack(relayTarget(), heldNow());
      if (dropped) stopSafety(message.tag);
      // And its copies for the endpoints of their account, now or with a later look (lib/fanout.ts).
      if (dropped && e2e && message.peer.startsWith(CONTACT_PREFIX)) {
        await e2e.letGoCopies(message.peer.slice(CONTACT_PREFIX.length), message.tag).catch(() => undefined);
        void dropHeld(e2e, relayTarget()).catch(() => undefined);
      }
      return dropped;
    })
      .then((dropped) => {
        if (dropped) {
          forgetHere(message);
          setNote(t('Deleted. It will not go.'));
        } else {
          setNote(t('It went already. Delete it again to delete it on both phones.'));
          setMessages((list) => list.map((m) => (m.id === message.id ? { ...m, at: Math.min(m.at, Date.now()) } : m)));
        }
      })
      .catch((error) => setNote(t('Not deleted: the server could not be asked. {reason}', { reason: errorText(error) })));
  }

  // Deletes the messages chosen, after one question, each as Delete does it alone: one a relay holds
  // for later is taken back from it, whichever is chosen; on both phones, those that reached theirs.
  function deleteChosen(list: Message[]) {
    if (list.length === 0) return;
    const held = list.filter((m) => m.held && m.at > Date.now());
    const rest = list.filter((m) => !held.includes(m));
    const both = rest.filter((m) => m.peer.startsWith(CONTACT_PREFIX) && m.tag && m.mark !== WAITING);
    const takeBackAll = () => {
      selection.clear();
      for (const m of held) takeBackHeld(m);
    };
    ask(t('Delete messages'), plural(list.length, 'Delete this message? It cannot be brought back.', 'Delete these {n} messages? They cannot be brought back.'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('This phone'),
        onPress: () => {
          takeBackAll();
          for (const m of rest) forgetHere(m);
        },
      },
      ...(both.length > 0
        ? [
            {
              text: t('Both phones'),
              style: 'destructive' as const,
              onPress: () => {
                takeBackAll();
                for (const m of rest) if (!both.includes(m)) forgetHere(m);
                // One by one, as one alone goes: an Erevos from before deletes each.
                void both.reduce((before, m) => before.then(() => eraseOnBoth(m.peer, { tag: m.tag }, () => void forgetMessage(m))), Promise.resolve());
              },
            },
          ]
        : []),
    ]);
  }

  // Whether their phone has the message, so it can be answered there or reacted to: theirs, or ours
  // that went. A call's line is this phone's own.
  const theyHave = (m: Message) => m.peer.startsWith(CONTACT_PREFIX) && !!m.tag && !isCallLine(m.text) && (!m.mine || (m.mark !== WAITING && !scheduled(m)));

  // Whether a message of ours can take new words: words of our own (lib/chat-parts.ts), that went
  // within the last day (EDIT_FOR), or still wait to go. Not one sent for later, which went sealed
  // as it was, to wait at a relay or here.
  const canEdit = (m: Message) =>
    m.mine && m.peer.startsWith(CONTACT_PREFIX) && !!m.tag && !isCallLine(m.text) && editableWords(m) && !m.held && !scheduled(m) && (m.mark === WAITING || stillEditable(m.at, Date.now()));

  // Puts a message of ours in the bar, to give it new words (sendEdit).
  function startEditing(message: Message) {
    setReplying(null);
    setVanishing(false);
    setEditing(message);
    draft.set(message.text);
  }

  function stopEditing() {
    setEditing(null);
    draft.set('');
  }

  // Gives a message of ours the words typed, on both phones: once it went, as an edit their Erevos
  // shows as edited, which goes as a reaction does, once their phone or the relay was handed it, or
  // not at all; while it still waits to go (lib/waiting.ts), as it is, as it goes with them.
  async function sendEdit(message: Message) {
    const text = wordsToSend(draft.text().trim());
    if (!text) {
      setNote(t('Type the new words, or delete the message instead.'));
      return;
    }
    if (text === message.text) {
      stopEditing();
      return;
    }
    const waits = history.current?.messages().find((m) => m.peer === message.peer && m.tag === message.tag)?.mark === WAITING;
    if (!waits) {
      // Send pressed again while the edit is on its way does nothing.
      if (editGoing.current) return;
      editGoing.current = true;
      try {
        await sendToContact(relayTarget(), message.peer.slice(CONTACT_PREFIX.length), '', { more: { edit: { tag: message.tag, text } } });
      } catch (error) {
        setNote(t('Not edited. {reason}', { reason: notSentReason(error) }));
        return;
      } finally {
        editGoing.current = false;
      }
    }
    const at = Date.now();
    setMessages((list) =>
      list.map((m) => (m.peer === message.peer && m.tag === message.tag ? { ...m, text, preview: previewAfterEdit(m.preview, text), ...(waits ? {} : { edited: at }) } : m)),
    );
    history.current?.edit(message.peer, message.tag, true, text, at).catch(() => {
      // Shown, but as it was when the chat next opens.
    });
    stopEditing();
    setNote(waits ? t('Edited. It goes with the new words.') : t('Edited on both phones.'));
  }

  // Reacts to a message with an emoji, or takes the reaction back (the same one again), on both
  // phones. It shows once their phone, or the relay, was handed it; if neither can be, nothing changes.
  async function react(message: Message, emoji: string) {
    const next = message.myReaction === emoji ? '' : emoji;
    try {
      await sendToContact(relayTarget(), message.peer.slice(CONTACT_PREFIX.length), '', { react: { tag: message.tag, emoji: next } });
    } catch (error) {
      setNote(notSent(error));
      return;
    }
    setMessages((list) => list.map((m) => (m.peer === message.peer && m.tag === message.tag ? { ...m, myReaction: next || undefined } : m)));
    history.current?.react(message.peer, message.tag, true, next).catch(() => {
      // Shown, but gone when the chat next opens.
    });
  }

  // Pins a message to the top of the chat on both phones, or takes it down, as a reaction goes.
  async function pin(message: Message) {
    const on = !message.pinned;
    try {
      await sendToContact(relayTarget(), message.peer.slice(CONTACT_PREFIX.length), '', { more: { pin: { tag: message.tag, on } } });
    } catch (error) {
      setNote(notSent(error));
      return;
    }
    pinHere(message.peer, message.tag, on);
    if (on) setPinShown(0);
  }

  function pinHere(peer: string, tag: string, on: boolean) {
    const at = on ? Date.now() : 0;
    setMessages((list) => list.map((m) => (m.peer === peer && m.tag === tag ? { ...m, pinned: at || undefined } : m)));
    history.current?.pin(peer, tag, at).catch(() => {
      // Shown, but gone when the chat next opens.
    });
  }

  // Theirs to see or hear once, seen or heard: this phone lets go of its photo or sound, and the
  // message says it was.
  function seenOnce(message: Message) {
    const now = Date.now();
    setMessages((list) =>
      list.map((m) => {
        if (m.peer !== message.peer || m.tag !== message.tag) return m;
        const { file: seen, ...rest } = m;
        return { ...rest, seenOnce: now, ...(isHearOnce(seen) ? { onceVoice: true as const } : {}) };
      }),
    );
    history.current?.seeOnce(message.peer, message.tag, now).catch((error) => setNote(errorText(error)));
  }

  // Stars a message, or takes the star off, on this phone only.
  function star(message: Message) {
    const on = !message.starred;
    setMessages((list) => list.map((m) => (m.peer === message.peer && m.tag === message.tag ? { ...m, starred: on || undefined } : m)));
    history.current?.star(message.peer, message.tag, on).catch(() => {
      // Shown, but gone when the chat next opens.
    });
    toDevices(message.peer, { tag: message.tag, starred: on });
  }

  // Goes to one of the chat's messages, by its tag, to one of the SMS among them, by its id, or to
  // one of what was imported (components/message-list.tsx draws it there if it is not), and lights it
  // a moment.
  // One of photos sent together is in the row of the first.
  const albumHomeNow = useRef(new Map<string, string>());
  function goTo(peer: string, tag: string) {
    const id = tag.startsWith(IMPORTED_TAG) || isSmsLine(tag) ? undefined : visible.find((m) => m.peer === peer && m.tag === tag)?.id;
    const key = albumHomeNow.current.get(tag) ?? rowKeyOf(tag, id);
    if (key === null || !thread.current?.toKey(key)) {
      setNote(t('That message is not on this phone.'));
      return;
    }
    setLit(id ?? tag);
  }

  async function copy(text: string) {
    setNote((await copyText(text)) ? t('Copied. Any app that reads the clipboard can read it now.') : t('Not copied.'));
  }

  // A message read aloud (lib/read-aloud.ts); pressed again, it stops.
  const readable = (message: Message) => canReadAloud() && !!message.text && !message.sticker && !message.place && !message.poll && !message.air && !message.shot && !isCallLine(message.text);
  function hear(message: Message) {
    readAloud(`${message.peer}|${message.tag || message.id}`, spokenOf(shownLine(message.text), t('link')), (why) => setNote(readTrouble(why)));
  }

  // What can be done with a message, in its menu (held down).
  function menuActions(message: Message): MenuAction[] {
    const actions: MenuAction[] = [];
    if (theyHave(message) || (message.mine && message.mark === WAITING)) actions.push({ title: t('Reply'), onPress: () => setReplying(message) });
    if (!threadRoot && message.peer.startsWith(CONTACT_PREFIX) && message.tag && !message.sending && !isCallLine(message.text)) actions.push({ title: t('Reply in thread'), onPress: () => openThread(threadRoots_.get(message.tag) ?? message.tag) });
    if (forwardable(message)) actions.push({ title: t('Forward'), onPress: () => startForward([message]) });
    if (message.peer.startsWith(CONTACT_PREFIX) && message.tag) actions.push({ title: message.starred ? t('Unstar') : t('Star'), onPress: () => star(message) });
    if (theyHave(message)) actions.push({ title: message.pinned ? t('Unpin') : t('Pin'), onPress: () => void pin(message) });
    if (CAN_COPY && message.text && !message.sticker && !message.place && !message.poll && !isCallLine(message.text)) actions.push({ title: t('Copy'), onPress: () => void copy(shownLine(message.text)) });
    if (canTranslate() && message.text && !message.sticker && !message.place && !message.poll && !isCallLine(message.text) && languageOf(shownLine(message.text))) {
      const said = shownLine(message.text);
      actions.push({ title: t('Translate'), onPress: () => setTranslating(said) });
    }
    if (readable(message)) actions.push({ title: t('Read aloud'), onPress: () => hear(message) });
    // A call's recording is longer than what is written out at a time.
    if (message.voice && canWriteOut() && !isTaped(message)) {
      const voice = message.voice;
      actions.push({
        title: t('In words'),
        onPress: () => {
          setHearingId(message.id);
          setHearing(() => () => loadClip(voice));
        },
      });
    }
    if (canEdit(message)) actions.push({ title: t('Edit'), onPress: () => startEditing(message) });
    // Any message to be reminded of, in Chat with myself (#115); a calendar file's events as reminders, on a tap.
    if (remindPlace(hiddenKey ? 'place' : 'space') && !message.sending && (message.text || message.file)) {
      const text = message.text && !message.sticker && !message.place && !message.poll && !isCallLine(message.text) ? shownLine(message.text) : messageLine(message);
      actions.push({ title: t('Remind me'), onPress: () => setReminding({ from: message.mine ? t('You') : label(message.peer, shownContacts), text }) });
    }
    if (message.file && isIcs(message.file) && !message.file.from && message.file.size <= ICS_BYTES) {
      const file = message.file;
      actions.push({
        title: t('Add to reminders'),
        onPress: () =>
          void readFile(file)
            .then((bytes) => setIcsEvents(bytes ? readIcs(bytes) : []))
            .catch(() => setIcsEvents([])),
      });
    }
    if (message.mine && pollOpen(message) && theyHave(message)) actions.push({ title: message.poll?.w ? t('Cancel the appointment') : t('End poll'), onPress: () => void endPoll(message) });
    if (message.file?.sticker && !message.file.from) actions.push({ title: t('Add to my stickers'), onPress: () => void addToStickers(message.file!) });
    // A photo or file that is here goes into this chat's own Collection too: the space's, or these hidden chats'.
    if (message.file && !message.file.sticker && !message.file.history && !message.file.once && !message.file.from && CAN_COLLECT && modules.has('collection')) actions.push({ title: t('Save to the Collection'), onPress: () => void saveToCollection(message.file!) });
    if (!message.sending) actions.push(selectAction(() => selection.start(message.id)));
    actions.push({ title: t('Delete'), danger: true, onPress: () => deleteMessage(message) });
    return actions;
  }

  // Copies the words of the messages chosen, one after the other: of several, each with when and whose.
  function copyChosen(list: Message[]) {
    const lines = list.map((m) => ({
      at: m.at,
      who: m.mine ? t('You') : label(m.peer, shownContacts),
      text: m.text && !m.sticker && !m.place && !m.poll && !isCallLine(m.text) ? shownLine(m.text) : messageLine(m),
    }));
    selection.clear();
    void copy(joinedText(lines));
  }

  // Copies a photo or file of the chat, as the same bytes, into the Collection of this chat's place.
  async function saveToCollection(file: FileRef) {
    try {
      await importFromChat(stickerPlace, file);
      setNote(t('Saved to the Collection.'));
    } catch (error) {
      setNote(t('Not added. {error}', { error: errorText(error) }));
    }
  }

  // What can be done with an imported message, held down: it is only to read, so it is copied, or
  // its files opened, to look at or save.
  function importedActions(message: LinkedMessage): MenuAction[] {
    const actions: MenuAction[] = [];
    if (CAN_COPY && message.text) actions.push({ title: t('Copy'), onPress: () => void copy(message.text) });
    for (const file of message.files) actions.push({ title: message.files.length > 1 ? `${t('Open')} · ${file.name}` : t('Open'), onPress: () => setViewingImported(file) });
    return actions;
  }

  // What can be done with one of the SMS among the messages, held down, as on the SMS screen: it is
  // the phone's, so it goes on only as a copy, and is deleted from the phone with Undo.
  function smsActions(m: SmsMessage): MenuAction[] {
    const actions: MenuAction[] = [];
    if (CAN_COPY && m.text) actions.push({ title: t('Copy'), onPress: () => void copy(m.text) });
    actions.push({ title: t('Forward'), onPress: () => setSmsForwarding(m) });
    if (smsFailed(m)) actions.push({ title: t('Send again'), onPress: () => sendSmsLineAgain(m) });
    actions.push({
      title: t('Delete'),
      danger: true,
      onPress: () => {
        const why = deleteSms(m, chatSms.number, chatSms.dropped);
        if (why) setNote(why);
      },
    });
    return actions;
  }

  // One of ours that did not go, or did not reach their phone, goes again, on the SIM it was for.
  function sendSmsLineAgain(m: SmsMessage) {
    sendSmsAgain(m, chatSms.number, -1, { sent: chatSms.reload, note: setNote });
  }

  // Sends what is typed as a plain SMS to their number, once the owner says so: not encrypted, so
  // the phone company can read it. It shows among the messages as an SMS, as the phone keeps it.
  // With two SIMs it says which it goes on. An SMS cannot disappear, nor answer a message: with the
  // stopwatch on, or a message being answered, it says so first, and once it went both are off, as
  // after any message sent.
  async function sendAsSms() {
    const text = wordsToSend(draft.text().trim());
    const to = chatSms.number;
    if (!text || !to) return;
    const said = [
      chatSms.simName
        ? t('It goes to {number} on {sim} as a plain SMS, not encrypted: the phone company can read it.', { number: to, sim: chatSms.simName })
        : t('It goes to {number} as a plain SMS, not encrypted: the phone company can read it.', { number: to }),
    ];
    if (vanishing) said.push(t('An SMS cannot disappear: it stays on both phones.'));
    if (replying && replying.peer === selected) said.push(t('It goes without the message it answers.'));
    if (!(await choose(t('Send as SMS?'), said.join(' '), t('Cancel'), t('Send')))) return;
    try {
      await maySendSms();
      await sendSms(to, text, chatSms.sim);
      draft.set((typed) => (typed.trim() === text ? '' : typed));
      setVanishing(false);
      setReplying(null);
      chatSms.reload();
    } catch (error) {
      setNote(t('Not sent. {error}', { error: errorText(error) }));
    }
  }

  // A message send() shows as Sending…, with what it needs to go: `at`, when Send was pressed.
  type Going = { to: string; text: string; lasts: number; quiet: boolean; content?: Content & { text: string; under?: string }; answer: Parts; answered: Message | null; shown: () => void; at: number };
  // A voice message recorded while the chats were still opening, as sendVoice was given it.
  type Recorded = { audio: Uint8Array; ms: number; talk: boolean; to: string; forwarded: boolean; lasts: number; answer: Parts; at: number };

  // What was sent while the chats were still opening (e2e not there yet): it goes, in turn, once
  // they are, through the functions of the render that has them (sending). Should the screen close
  // first, it waits in the chats' history instead, and goes by itself (lib/waiting.ts keepUnsent).
  const opening = useRef<({ going: Going } | { recorded: Recorded })[]>([]);
  const sending = useRef({ sendShown, sendVoice });
  sending.current = { sendShown, sendVoice };
  useEffect(() => {
    if (!e2e || opening.current.length === 0) return;
    const waiting = opening.current.splice(0);
    void (async () => {
      for (const queued of waiting) {
        const now = sending.current;
        if ('going' in queued) await now.sendShown(queued.going).catch(() => undefined);
        else {
          const { audio, ms, talk, to, forwarded, lasts } = queued.recorded;
          await now.sendVoice(audio, ms, talk, to, forwarded, lasts).catch(() => undefined);
        }
      }
    })();
  }, [e2e]);
  // Closed before the chats opened, it keeps what it had not sent yet (a walkie-talkie message is
  // for now only), in the history its chats read from, whose look at the relay goes on after it.
  useEffect(
    () => () => {
      const left = opening.current.splice(0);
      const kept = history.current ?? openingChats.current?.history;
      if (left.length === 0 || !kept) return;
      const timer = (peer: string) => openingChats.current?.e2e.contacts().find((c) => `${CONTACT_PREFIX}${c.identity}` === peer)?.timer ?? 0;
      const unsent = left.flatMap((queued): Unsent[] => {
        if ('going' in queued) {
          const { to, text, lasts, quiet, content, answer, at } = queued.going;
          return [{ peer: to, at, lasts: lasts || timer(to), parts: { ...answer, ...(content ? contentOf(content) : {}) }, text, quiet }];
        }
        const { audio, ms, talk, to, lasts, answer, at } = queued.recorded;
        return talk ? [] : [{ peer: to, at, lasts: lasts || timer(to), parts: answer, audio, ms }];
      });
      // The home screen shows it waiting.
      void keepUnsent(kept, unsent).then((count) => {
        if (count > 0 && !hiddenKey) announceReceived();
      });
    },
    [],
  );

  // What says that something cannot be done while the chats have not opened: they are still opening,
  // unless this build cannot encrypt at all.
  function notOpen(): string {
    return hasCore() ? t('Your chats are still opening. Try again in a moment.') : t(NO_CORE);
  }

  // Shows ours the moment Send is pressed, marked Sending…, on screen only and with no tag, so
  // nothing acts on it. Returns what takes it away, once what went or waits shows instead.
  function showSending(peer: string, text: string, parts: Parts): () => void {
    const id = nextId.current++;
    const at = Date.now();
    const message: Message = { id, peer, text, mine: true, tag: '', until: 0, lasts: 0, mark: 0, at, sending: true, ...parts };
    setMessages((list) => {
      const later = list.findIndex((m) => m.at > at);
      return later < 0 ? [...list, message] : [...list.slice(0, later), message, ...list.slice(later)];
    });
    return () => setMessages((list) => list.filter((m) => m.id !== id));
  }

  // Keeps what is typed, and tells a contact who shows online that this phone is typing to them,
  // every few seconds at most. Never from a chat that appears offline, nor to a message request.
  function typed(text: string) {
    if (!text.trim() || !selected?.startsWith(CONTACT_PREFIX) || !selectedOnline || !selectedAccepted || !appActive || (!hiddenKey && !sayTypingNow())) return;
    const said = typingSaid.current.get(selected) ?? 0;
    if (Date.now() - said < TYPING_EVERY) return;
    typingSaid.current.set(selected, Date.now());
    // Straight to their phone over an open link, in SPEED; else through the server, as before.
    if ((hiddenKey ? hiddenLinks() : spaceLinks(rtc))?.say(selected.slice(CONTACT_PREFIX.length), { t: 1 })) return;
    sendToContact(relayTarget(), selected.slice(CONTACT_PREFIX.length), '', { more: { typing: true } }).catch(() => {
      // Said again with what is typed next.
    });
  }

  // A message that can go to another chat as a copy: one that stays (one that disappears is not
  // copied on), and is here whole. A call's line is the chat's own.
  const forwardable = (message: Message) =>
    message.peer.startsWith(CONTACT_PREFIX) && !!message.tag && !message.lasts && !message.until && !isCallLine(message.text) && canForward(message);

  // Asks where messages go (one, or those chosen): to a contact of this place, or to one of its groups.
  function startForward(list: Message[]) {
    setForwarding(list);
    setForwardGroups([]);
    (placeGroups ? placeGroups.groups() : spaceGroups()).then(
      (groups) => setForwardGroups(groups.list().filter((group) => group.status === 'in')),
      () => setForwardGroups([]),
    );
  }

  // Forwards a message to a contact's chat, and shows that chat: its words, sticker, place or a new
  // poll go anew, and a voice message's sound or a photo's or file's bytes are sent again. One from
  // a group comes as `Forwardable`, its voice message a file that lasts `ms`.
  async function forwardTo(message: Forwardable, peer: string) {
    setForwarding(null);
    setSelected(peer);
    if (message.voice || (message.file && message.ms)) {
      const copy = await voiceCopy(message);
      if (!copy) setNote(t('This voice message\'s sound is gone.'));
      else await sendVoice(copy.audio, copy.ms, false, peer, true);
      return;
    }
    const file = message.file;
    if (file) {
      await sendAttachment(file.kind, async () => ({ name: file.name, mime: file.mime, source: refSource(file), w: file.w, h: file.h, sticker: file.sticker }), peer, true);
      return;
    }
    // A payment request goes on as its words only: it is asked of the one it was sent to.
    const { pay: _request, ...content } = contentOf(message);
    await send(0, false, { ...content, forwarded: true, text: message.text }, peer);
  }

  // Forwards messages to a contact's chat, one after the other, in the order they were sent.
  async function forwardAllTo(list: Message[], peer: string) {
    selection.clear();
    for (const message of [...list].sort((a, b) => a.at - b.at)) await forwardTo(message, peer);
  }

  // A group's messages handed over to forward here (lib/forward.ts), or a photo or file shared from
  // another app (lib/share-in.ts), once the chat can send.
  useEffect(() => {
    if (!e2e || !initial) return;
    // Each one after the other, in the order handed over.
    let handedOn = Promise.resolve();
    for (let message = takeForward(initial); message; message = takeForward(initial)) {
      const one = message;
      handedOn = handedOn.then(() => forwardTo(one, initial));
    }
    const pay = takePay(initial);
    if (pay) void sendPay(pay, initial);
    // A radio station or TV channel picked in the Collection for this chat (lib/air.ts).
    const air = takeAir(initial);
    let sending = Promise.resolve();
    if (air) sending = sending.then(() => send(undefined, false, air, initial));
    for (let shared = takeShared(initial); shared; shared = takeShared(initial)) {
      const one = shared;
      sending = sending.then(() => sendAttachment(isSharedPhoto(one) ? 'photo' : 'file', () => readShared(one), initial, false, one.al ? { al: one.al } : undefined));
    }
  }, [e2e]);

  // Files of these hidden chats' Collection handed over for a contact's chat (lib/hidden-send.ts), sent one after the other once the chat shows;
  // and a radio station or TV channel (app/collection-send.tsx), sent to play there at a tap.
  useEffect(() => {
    if (!hiddenKey || !e2e || !selected?.startsWith(CONTACT_PREFIX)) return;
    const peer = selected;
    let sending = Promise.resolve();
    const said = forwardedTo(peer)?.text;
    if (said) sending = sending.then(() => send(undefined, false, { text: said }, peer));
    const air = takeAir(peer);
    if (air) sending = sending.then(() => send(undefined, false, air, peer));
    for (let shared = takeShared(peer); shared; shared = takeShared(peer)) {
      const one = shared;
      sending = sending.then(() => sendAttachment(isSharedPhoto(one) ? 'photo' : 'file', () => readShared(one), peer, false, one.al ? { al: one.al } : undefined));
    }
  }, [e2e, selected, arrival]);

  // Forwards messages to a group, one after the other, then shows the group once they went.
  async function forwardToGroupChat(list: Message[], id: string) {
    setForwarding(null);
    selection.clear();
    setNote(t('Forwarding…'));
    try {
      for (const message of [...list].sort((a, b) => a.at - b.at)) await forwardToGroup(id, message, placeGroups ?? undefined);
    } catch (error) {
      setNote(notSent(error));
      return;
    }
    setNote('');
    setAttaching(false);
    if (placeGroups) setShownGroup(id);
    else router.push(`/group?id=${id}`);
  }

  // Sends a poll, with its question and options as its words for an Erevos from before.
  function sendPoll(poll: Poll) {
    setPolling(false);
    void send(undefined, false, { text: pollWords(poll), poll });
  }

  // Proposes an appointment, which travels as a poll (lib/appointment.ts); one of another calendar's
  // events is followed for its changes from then on: from hidden chats, to ask before one goes.
  function sendAppointment({ poll, follow }: Proposed) {
    const from = proposing?.draft;
    const to = selected;
    setProposing(null);
    if (!to) return;
    void (async () => {
      await send(undefined, false, { text: pollWords(poll), poll }, to);
      if (!follow || !from) return;
      // Only one that went, or waits to: the owner may have said no to a question before it.
      const kept = () => !!history.current?.messages().some((m) => m.peer === to && m.mine && m.poll?.w?.i === follow.i);
      for (let n = 0; n < 20 && !kept(); n++) await new Promise((done) => setTimeout(done, 250));
      if (kept()) await followSent(notesAt?.place ?? { holder: 'space', ...currentSpace() }, from, to, follow);
    })().catch((error) => setNote(notSent(error)));
  }

  // A hidden chat's own way for a change of an event, and for ending one, once the owner said yes. Each
  // throws when the chat did not keep it, so it is asked again.
  hiddenEvents.current = {
    async waiting() {
      const groups = placeGroups ? await placeGroups.groups() : null;
      const inside = (groups?.list() ?? []).filter((g) => g.status === 'in');
      return waitingIn(history.current?.messages() ?? [], inside.map(({ id }) => ({ id, messages: groups!.messages(id) })));
    },
    async send(chat, words, { poll }) {
      if (chat.startsWith('group:')) {
        if (!placeGroups) throw new Error(notOpen());
        await (await placeGroups.groups()).send(chat.slice('group:'.length), words, placeGroups.transport, { poll });
        return;
      }
      if (!e2e || !history.current) throw new Error(notOpen());
      const since = Date.now();
      await send(0, false, { text: words, poll }, chat);
      const kept = () => !!history.current?.messages().some((m) => m.peer === chat && m.mine && m.at >= since && m.poll?.w?.i === poll.w?.i && m.poll?.w?.at === poll.w?.at);
      for (let n = 0; n < 20 && !kept(); n++) await new Promise((done) => setTimeout(done, 250));
      if (!kept()) throw new Error(t('It stays here until you try again.'));
    },
    async cancel(chat, i) {
      if (chat.startsWith('group:')) {
        if (!placeGroups) throw new Error(notOpen());
        const id = chat.slice('group:'.length);
        const groups = await placeGroups.groups();
        const first = appointedInGroup(await groups.messages(id)).filter((m) => m.w.i === i).sort((a, b) => a.at - b.at)[0];
        if (!first || first.from !== '' || first.closed) return false;
        await groups.mark(id, { t: 'close', tag: first.tag }, placeGroups.transport);
        return true;
      }
      if (!e2e || !history.current) throw new Error(notOpen());
      const first = history.current.messages().filter((m) => m.peer === chat && m.poll?.w?.i === i).sort((a, b) => a.at - b.at)[0];
      if (!first?.mine || first.closed) return false;
      await closePoll(first);
      return true;
    },
  };
  useEffect(() => {
    if (!notesAt || callOnly || !shown || !loaded || !e2e || !appActive || myselfShown || Date.now() - asksAt.current < 10 * 60_000) return;
    asksAt.current = Date.now();
    let live = true;
    let looking = true;
    changesToAsk(notesAt.place)
      .then((found) => {
        if (live) setAsks(found);
      }, () => undefined)
      .finally(() => {
        looking = false;
      });
    return () => {
      live = false;
      // Cut short: looked for again at once, or as they show next.
      if (looking) asksAt.current = 0;
    };
  }, [notesAt, callOnly, shown, loaded, e2e, appActive, myselfShown]);

  // How the shown chat's appointments stand, for their cards (components/appointment-card.tsx).
  const appointments = useMemo(
    () => ({ standing: standing(appointedIn(messages.filter((m) => m.peer === selected && m.poll?.w) as Kept[])), propose: (draft: Draft) => setProposing({ draft }) }),
    [messages, selected],
  );

  // One handed over from the Agenda shows here before it goes.
  useEffect(() => {
    if (!e2e || !selected?.startsWith(CONTACT_PREFIX)) return;
    const peer = selected;
    const take = () => {
      const draft = takeAppointment(peer);
      if (draft) setProposing({ draft });
    };
    take();
    return onHanded(take);
  }, [e2e, selected]);

  // Chooses an option of a poll, or takes the choice back, on both phones, as a reaction goes.
  async function vote(message: Message, option: number) {
    if (!pollOpen(message)) return;
    const chose = chooseOption(message.myVote ?? [], option, !!message.poll!.m);
    try {
      await sendToContact(relayTarget(), message.peer.slice(CONTACT_PREFIX.length), '', { more: { vote: { tag: message.tag, chose } } });
    } catch (error) {
      setNote(notSent(error));
      return;
    }
    setMessages((list) => list.map((m) => (m.peer === message.peer && m.tag === message.tag ? { ...m, myVote: chose } : m)));
    history.current?.vote(message.peer, message.tag, true, chose).catch(() => {
      // Shown, but gone when the chat next opens.
    });
  }

  // Ends a poll of ours, on both phones: it takes no more votes. An Erevos from before shows it still open.
  async function endPoll(message: Message) {
    if (!message.mine || !pollOpen(message)) return;
    await closePoll(message).catch((error) => setNote(notSent(error)));
  }

  async function closePoll(message: Pick<Message, 'peer' | 'tag'>) {
    await sendToContact(relayTarget(), message.peer.slice(CONTACT_PREFIX.length), '', { more: { close: { tag: message.tag } } });
    const at = Date.now();
    setMessages((list) => list.map((m) => (m.peer === message.peer && m.tag === message.tag ? { ...m, closed: at } : m)));
    history.current?.close(message.peer, message.tag, true, at).catch(() => {
      // Shown, but open again when the chat next opens.
    });
  }

  // Sends a contact's card, with its name, numbers and emails as its words for an Erevos from before.
  function sendCard(card: string) {
    setSharingCard(false);
    void send(undefined, false, { text: cardWords(card), card });
  }

  // Marks their payment request paid, on both phones, once it is said: it cannot be taken back.
  async function markPaid(message: Message) {
    if (!message.pay || message.mine || message.paid) return;
    const pay = message.pay;
    const sure = await choose(t('Mark it paid?'), t('{name} is told that you paid {amount}. It cannot be taken back.', { name: label(message.peer, e2e?.contacts() ?? []), amount: payAmount(pay, locale()) }), t('Cancel'), t('Paid'));
    if (!sure) return;
    try {
      await sendToContact(relayTarget(), message.peer.slice(CONTACT_PREFIX.length), '', { more: { settled: { tag: message.tag } } });
    } catch (error) {
      setNote(notSent(error));
      return;
    }
    const at = Date.now();
    setMessages((list) => list.map((m) => (m.peer === message.peer && m.tag === message.tag ? { ...m, paid: at } : m)));
    history.current?.paid(message.peer, message.tag, true, at).catch(() => {
      // Shown, but gone when the chat next opens; their phone knows.
    });
  }

  // Our request paid: Fasouli marks its transaction collected, after it asks there.
  function toFasouli(message: Message) {
    const link = message.pay ? fasouliPaidLink(message.pay) : null;
    if (link) Linking.openURL(link).catch(() => setNote(t('Fasouli is not installed on this phone.')));
  }

  // Sends a payment request another app asked for (lib/pay.ts), once the owner says yes here.
  async function sendPay(pay: Pay, peer: string) {
    const amount = payAmount(pay, locale());
    const sure = await choose(t('Send this payment request?'), t('{name} is asked to pay {amount}{what}. Erevos moves no money: the request only says it.', { name: label(peer, e2e?.contacts() ?? []), amount, what: pay.w ? ` · ${pay.w}` : '' }), t('Cancel'), t('Send'));
    if (!sure) return;
    await send(0, false, { text: t('Payment request: {amount}{what}', { amount, what: pay.w ? ` · ${pay.w}` : '' }), pay }, peer);
  }

  // Shares where the phone is live with the contact of the chat open, from the place found (lib/live-place.ts).
  function startLive(place: Place, minutes: number) {
    setPlacing(false);
    const identity = selected?.startsWith(CONTACT_PREFIX) ? selected.slice(CONTACT_PREFIX.length) : '';
    if (!identity) return;
    const shares = hiddenKey ? hiddenLive : live;
    void shares.start(identity, minutes).then(() => shares.moved({ ...place, at: Date.now() }));
  }

  // Sends the place found, with where it is as its words for an Erevos from before.
  function sendPlace(place: Place) {
    setPlacing(false);
    void send(undefined, false, { text: placeWords(place), place });
  }

  // Sends a sticker: its name, with its emoji as its words for an Erevos from before.
  function sendSticker(name: string) {
    setStickering(false);
    const sticker = stickerOf(name);
    if (sticker) void send(undefined, false, { text: sticker.emoji, sticker: name });
  }

  // Sends a nudge (#192, lib/nudge.ts): the bell, sent so; one at most every few seconds.
  function sendNudge() {
    if (!selected || !mayNudge(selected)) {
      setNote(t('Nudged already. Wait a few seconds.'));
      return;
    }
    void send(0, false, nudgeContent());
  }

  // Whose stickers made from photos these are: the space's, or these hidden chats' only.
  const stickerPlace = useMemo<StickerPlace>(() => {
    const { space, key } = currentSpace();
    return { holder: hiddenKey ? hiddenHolder(pocket) : 'space', space, key: hiddenKey ?? key };
  }, [hiddenKey, pocket]);

  // A contact's chat opened from one of these hidden chats' groups, with a message forwarded to it.
  const openFromGroup = useRef((_identity: string) => undefined as void);
  openFromGroup.current = (identity) => {
    const peer = `${CONTACT_PREFIX}${identity}`;
    setShownGroup(null);
    setSelected(peer);
    // Each one after the other, in the order handed over.
    let sending = Promise.resolve();
    for (let message = takeForward(peer); message; message = takeForward(peer)) {
      const one = message;
      sending = sending.then(() => forwardTo(one, peer));
    }
  };
  // Where the group screens find these hidden chats' groups (components/groups-at.tsx): shown here.
  const placeWhere = useMemo<GroupsWhere | null>(
    () =>
      placeGroups && hiddenKey
        ? {
            at: placeGroups,
            stickers: () => stickerPlace,
            notes: () => ({ holder: hiddenHolder(pocket), space: currentSpace().space, key: hiddenKey }),
            previews: async () => (await loadHiddenData(currentSpace().space, pocket, hiddenKey)).previews,
            previewsTor: async () => (await loadHiddenData(currentSpace().space, pocket, hiddenKey)).previewsTor === true,
            openGroup: setShownGroup,
            openContact: (identity) => openFromGroup.current(identity),
            linked: () => placeLinksNow(currentSpace().space, pocket)?.role() === 'linked',
          }
        : null,
    [placeGroups, hiddenKey, pocket, stickerPlace],
  );

  // A sketch drawn with a finger (#189): a picture, sent as a photo goes.
  function sendSketch(png: Uint8Array) {
    setSketching(false);
    void sendAttachment('photo', async () => ({ name: sketchName(new Date()), mime: 'image/png', source: bytesSource(png), w: SKETCH_PICTURE, h: SKETCH_PICTURE }));
  }

  // Sends a sticker made from a photo: as a photo goes, marked as a sticker (lib/own-stickers.ts).
  function sendOwnSticker(sticker: OwnSticker) {
    setStickering(false);
    void sendAttachment('photo', async () => {
      const picture = await openOwnSticker(sticker);
      if (!picture) throw new Error(t('This sticker\'s picture is gone.'));
      const { name, mime, w, h } = stickerMeta(picture);
      return { name, mime, source: bytesSource(picture), w, h, sticker: true };
    });
  }

  // Keeps a sticker that came as one of this place's own.
  async function addToStickers(file: FileRef) {
    try {
      await keepAsSticker(stickerPlace, file);
      setNote(t('Added to your stickers.'));
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // The preview of the first link in words typed, when this phone makes them, here (the space's
  // chats, or a hidden place, each with its own switch): only through Tor with their own Tor
  // switch on, else straight and never while the space sends everything through Tor
  // (lib/link-preview.ts previewWay). None if it takes too long.
  async function previewOf(text: string): Promise<Carried> {
    const way = CAN_PREVIEW ? previewWay(previews, previewsTor, throughTor()) : 'none';
    const link = way !== 'none' ? firstLink(text) : null;
    if (!link) return {};
    previewing.current = true;
    setNote(t('Making the link’s preview…'));
    try {
      const made = await makePreview(link, way === 'tor');
      const preview = made && fitPreview(text, made);
      return preview ? { preview } : {};
    } finally {
      previewing.current = false;
      setNote('');
    }
  }

  // What the next message in `peer`'s chat answers, if it answers one: in a thread shown alone,
  // the one answered, or else the thread's first message.
  function answering(peer: string): Parts {
    if (replying && replying.peer === peer && replying.tag) return { re: replying.tag };
    return threadRoot && peer === selected ? { re: threadRoot } : {};
  }

  // Shows a thread of the chat alone, from its first message.
  function openThread(root: string) {
    selection.clear();
    setReplying(null);
    setThreadRoot(root);
  }

  // Seals a message for a contact and hands it to their phone (handOver). Returns the message's
  // tag, how long it lasts, and how it went. `waits`: should it fail, it is tried again as it is.
  liveSend.current = async (identity, extra) => {
    // A share with one of these hidden chats' groups goes inside the group's messages.
    const of = liveGroupOf(identity);
    if (!of) return sendToContact(relayTarget(), identity, '', extra);
    const said = extra.more?.live;
    if (said && placeGroups && canGroup()) await tellGroup(hiddenLive, await placeGroups.groups(), of.group, said, placeGroups.transport);
  };
  async function sendToContact(target: Relay | null, identity: string, text: string, extra: Extra = {}, waits = false): Promise<{ tag: string; timer: number; way: Delivery; loraLater?: LoraLater }> {
    if (!e2e) throw new Error(notOpen());
    // A hidden place that rings says its ring queue (lock/hidden-ring.ts); '' tells contacts it no
    // longer rings. The space's own chats never ring, so they say nothing of one.
    const rf = hiddenKey ? (ringing && ringQueue ? ringQueue.senderHex : '') : undefined;
    const sealed = await e2e.seal(identity, text, ownQueue?.senderHex ?? '', { ...extra, at: here(), rf });
    // What is only a mark, or asks whether their phone is open, is not worth carrying for days.
    // A mark that theirs came goes over LoRa too, when theirs came over it lately, so they learn it came
    // (lib/nearby.ts alsoSlow): in small packets when the chat has their key, else with this message.
    const overLora = !!extra.got?.length && !hiddenKey && nearby.alsoSlow(identity);
    const slow = !!text || !!extra.erase || (overLora && !(await nearby.cameSmall?.(identity, extra.got ?? []).catch(() => false)));
    const way = await handOver(e2e, target, identity, sealed, [sealed.packet], markOf(text, extra.call), !!text || !!extra.erase, waits, slow, !extra.call && !extra.more?.tl);
    if (way === 'lora' || way === 'relay-lora') loraSent(sealed.tag, sealed.first ? [sealed.first, sealed.packet] : [sealed.packet]);
    // How it went, in the log for testing when the space keeps one (lib/debug-log.ts): the way only.
    noteLog('send', 'went', { way: String(way), words: !!text, call: !!extra.call });
    // A call to a hidden contact that rings: wake it too, so it rings while its hidden chats are closed.
    if (target && extra.call) void ringOffer(e2e, target, identity, extra.call, sealed.packet.length).catch(() => undefined);
    // Writing, reacting or pinning in a message request accepts it.
    if (text || extra.react || acts(extra.more ?? {})) setContacts(e2e.contacts());
    // Words that went through the server or Nostr go over LoRa too, later, while no word comes that
    // they reached their phone (lib/lora-later.ts): their packets are kept with them for that.
    // To a contact set Over LoRa too, with no radio linked as it went: as soon as one is (#147).
    // Hidden chats' wait their ten minutes, as before.
    const later = text && !extra.call && (way === 'relay' || way === 'nostr') ? loraLaterOf(sealed.first ? [sealed.first, sealed.packet] : [sealed.packet], MAX_SLOW, !hiddenKey && nearby.alsoSlow(identity)) : undefined;
    return { tag: sealed.tag, timer: sealed.timer, way, ...(later ? { loraLater: later } : {}) };
  }

  // Hands a contact's packets to their phone, after the first packet of the conversation if the
  // relay has not taken that yet: nearby when they are, and through the relay (lib/nearby.ts),
  // the last packet saying what they carry (`mark`, lib/relay.ts), or, sealed on a linked device for
  // the account's phone, where all goes, quiet (sentMark). When neither, and they went to the phones
  // nearby, those phones may carry them to the contact's relay too (`carried`). Hidden chats go
  // through the relay, or Nostr with no relay between the two, and to the phones nearby with what
  // they heard themselves (nearHeard), never carried (lib/waiting.ts handOverHidden).
  // With `straight`, a contact whose phone is linked to this one in SPEED gets them over that link
  // alone (lib/space-typing.ts sayStraight), and the server nothing but the copies; with no word that
  // they were kept there, the same packets go as above.
  // Once they went, the copies for the
  // endpoints of the contact's account go too (lib/e2e.ts copiesAfter), and, with `waits`, also once
  // the relay could take them only later, as what is tried again as it is goes to those endpoints
  // once: in hidden chats it then throws OwedError, owed to the contact's phone.
  async function handOver(
    chats: E2E,
    target: Relay | null,
    identity: string,
    sealed: { sender: string; relay: string; relayKey: string; spare?: Spare | null; first: Uint8Array | null; copies: number; through: boolean } & ForNostr,
    packets: Uint8Array[],
    mark: RelayMark,
    carried = false,
    waits = false,
    slow = carried,
    straight = false,
  ): Promise<Delivery> {
    // Not a conversation's first packet, nor what a linked device gives its phone; and what someone
    // reads not before what waits for them still.
    const may = straight && !sealed.first && !sealed.through && carriesStraight(identity, !!hiddenKey);
    if (may && !(mark === 'message' && history.current && waitsBefore(history.current, `${CONTACT_PREFIX}${identity}`)) && (await sayStraight(identity, packets, !!hiddenKey))) {
      return chats.copiesAfter(sealed.copies, Promise.resolve('straight' as const), hiddenKey ? waits && 'full' : waits);
    }
    if (hiddenKey) return handOverHidden(chats, target, identity, { sealed: { ...sealed, spare: sealed.spare ?? null }, packets }, mark, waits, nearHeard.current);
    // Words go through Nostr when they read there (lib/nostr-chats.ts), the relay their backup; with
    // no relay between the two, all goes there, when they read there.
    const relay =
      target && sealed.sender
        ? orNostr(chats, target, identity, sealed, packets, () => sendSealed(target, sealed, packets, sentMark(sealed, mark), () => chats.firstSent(identity), () => chats.serverTook(identity)))
        : nostrOnlyWay(chats, identity, sealed, packets);
    const all = sealed.first ? [sealed.first, ...packets] : packets;
    const carry = carried ? () => carriedFor(sealed, all, { url: relayUrl, key: ownRelayKey }, sentMark(sealed, mark)) : null;
    // What is worth carrying is worth LoRa's air time too, when it is small (lib/lora.ts), and,
    // when nothing else took it, an SMS, where the owner turned that on (lib/sms-way.ts).
    return chats.copiesAfter(sealed.copies, nearby.deliver(identity, all, relay, carry, slow), waits);
  }

  // A call's line in the chat, kept with its messages. It needs no read mark, and it disappears
  // with the chat's timer from now.
  // A call's line, kept already, shown in the thread.
  function showCallLine({ peer, text, mine, at, tag, until = 0, voice }: Kept) {
    setMessages((list) => [...list, { id: nextId.current++, peer, text, mine, tag, until, lasts: 0, mark: 2, at, ...(voice ? { voice } : {}) }]);
  }

  latest.current = {
    chats: () => e2e,
    me: () => e2e?.endpoint()?.id ?? '',
    ipKeep: () => ipKeep().keep,
    send: async (identity, extra) => {
      const target = relayTarget();
      if (!target) throw new Error(t('No server.'));
      await sendToContact(target, identity, '', extra);
    },
    line: (message) => {
      const timer = e2e?.contacts().find((c) => `${CONTACT_PREFIX}${c.identity}` === message.peer)?.timer ?? 0;
      const kept = { ...message, until: timer ? message.at + timer * 1000 : 0 };
      showCallLine(kept);
      history.current?.add(kept).catch(() => {
        // Shown, but gone when the chat next opens.
      });
    },
    // A call's recording: shown once it is kept, as it is nowhere else.
    keep: async (at, peer, mine, piece) => {
      if (!at || at !== history.current) throw new Error('Its chats closed.');
      const timer = e2e?.contacts().find((c) => `${CONTACT_PREFIX}${c.identity}` === peer)?.timer ?? 0;
      await keepTaped(peer, mine, piece, timer, async (line) => {
        await at.add(line);
        showCallLine(line);
      });
    },
    name: (peer) => label(peer, e2e?.contacts() ?? []),
    relay: () => ownCallRelay(),
  };

  // The call relay beside our relay, null if it has none.
  function ownCallRelay(): Promise<CallRelay | null> {
    return callRelay({ url: relayUrl.trim(), token: relayToken.trim() || undefined });
  }

  // Without a call relay, asks before a call that shows each phone's address to the other.
  function callDirectly(): Promise<boolean> {
    return new Promise((resolve) =>
      ask(
        t('Call without a call server?'),
        t("Your server has no call server beside it, so the call would go straight between the phones. That only works on the same Wi-Fi, and each phone sees the other's address on it. With a call server, neither does."),
        [
          { text: t('Cancel'), style: 'cancel', onPress: () => resolve(false) },
          { text: t('Call'), onPress: () => resolve(true) },
        ],
      ),
    );
  }

  function askToCall(name: string, video: boolean): Promise<boolean> {
    return new Promise((resolve) =>
      ask(
        video ? t('Video call to {name}?', { name }) : t('Call {name}?', { name }),
        '',
        [
          { text: t('Cancel'), style: 'cancel', onPress: () => resolve(false) },
          { text: t('Call'), onPress: () => resolve(true) },
        ],
      ),
    );
  }

  async function startCall(video: boolean) {
    // INVISIBLE (lib/modes.ts): no calls, and it is said before anything is asked.
    if (callsOffHere(true)) {
      setNote(callsOffNote());
      return;
    }
    if (!selectedContact) {
      setNote(video ? t('Video calls go to contacts through the server. Pick one first.') : t('Calls go to contacts through the server. Pick one first.'));
      return;
    }
    const peer = selectedContact;
    const identity = peer.slice(CONTACT_PREFIX.length);
    if (contacts.find((c) => c.identity === identity)?.request) {
      setNote(t('Accept the message request first. Then you can call.'));
      return;
    }
    if (currentCall() || currentGroupCall()) {
      setNote(t('There is a call already.'));
      return;
    }
    // Clear view (Κ4): a call starts only after «Call Anna?» is answered, so a wrong touch rings no one.
    if (look.clear && look.clearAskCall && !(await askToCall(label(peer, shownContacts), video))) return;
    // Their devices changed and this phone has not taken it in (#187): asked before the call too.
    if (!(await devicesBeforeSend(peer))) return;
    // On the same Wi-Fi or a hotspot, with no internet, a call is set up over the link nearby and
    // goes straight between the two: to the contact's link when heard on one, else to every link.
    const near = nearby.isNear(identity) || nearby.count() > 0;
    const relayed = !!ownQueue && !!relayUrl.trim();
    // With Direct connections on (lib/direct.ts), in the space's chats and in hidden chats: the
    // helper servers of a call straight between the two phones; in the space's, with no relay
    // between the two, the call is set up through Nostr, as their texts go (lib/space-calls.ts).
    // Null with it off, and for a chat set to go only through Tor: then all is as before it.
    const helpers = !e2e ? null : ((await callPlace.direct?.(identity).catch(() => null)) ?? null);
    const throughNostr = !hiddenKey && !!helpers && !!e2e && !(relayed && !!e2e.queueOf(identity)?.sender) && e2e.readsOnNostr(identity) && nostrReady();
    if (!e2e || (!relayed && !near && !throughNostr)) {
      setNote(
        !e2e
          ? notOpen()
          : helpers && !hiddenKey
            ? t('With no server between you two, a call is set up through Nostr, and Nostr is off here or on their phone. Turn it on under Settings, Server and networks, Nostr, or get on the same Wi-Fi.')
            : t('Calls are set up through the server, or with a contact on the same Wi-Fi. Type the server address in Server first.'),
      );
      return;
    }
    // Calls never go through Tor: that the call relay sees this phone's internet address is said
    // once for the chat, before (lib/ip-warning.ts), unless Direct connections says nothing of it.
    // Nearby, the call stays on the same network.
    if (!near && !(await ipGate(callIpWarning(identity, ipKeep().keep, isTorChat(peer))))) return;
    if (!(await callPermissions(video))) {
      setNote(video ? t('A video call needs the camera and the microphone.') : t('A call needs the microphone.'));
      return;
    }
    let relay: CallRelay | null = null;
    if (ownQueue && relayUrl.trim()) {
      try {
        relay = near ? await soon(ownCallRelay(), 4000, null) : await ownCallRelay();
      } catch (error) {
        if (!near) {
          setNote(t('Could not call. {error}', { error: errorText(error) }));
          return;
        }
      }
    }
    // With Direct connections on (SPEED): straight between the two phones over the internet, with
    // nothing asked, and through the call relay too where it cannot go straight. With neither, only
    // on the same Wi-Fi, asked first.
    const open = helpers;
    if (!relay && !open && !(await callDirectly())) return;
    try {
      beginCall(callPlace, peer, video, relay, rtc, open);
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // What a message keeps of the way it went (lock/history.ts Parts).
  function wayParts(way: Delivery): Pick<Parts, 'nostr' | 'route'> {
    return way === 'nostr' ? { nostr: true } : { route: way };
  }

  // Where a message's menu says it went or came, when this phone knows: first where one of ours is
  // now, in the words every chat uses (#136), then the way, then what the radio said.
  function wayLine(m: Message): string | undefined {
    const parts = [m.mine ? whereNow(m) : undefined, m.mine && whereSaysWay(m) ? undefined : wayOf(m), m.mine ? loraLine(m.tag) : undefined].filter((p): p is string => !!p);
    return parts.length > 0 ? parts.join(' ') : undefined;
  }

  // What the radio said of a message of ours that went over LoRa lately (lib/lora-sent.ts).
  function loraLine(tag: string): string | undefined {
    const says = loraSays(tag);
    const why = says ? loraWhy(tag, lora.state()) : '';
    return why ? `${says} ${why}` : says;
  }

  function loraSays(tag: string): string | undefined {
    const state = loraSentState(tag);
    if (state === 'waiting') return t('It waits on your radio, which sends only so much each hour.');
    if (state === 'sent') return t('Your radio sent it; no other radio has said yet that it heard it.');
    if (state === 'passed') return t('Another radio heard it and passed it on. Two ticks: it came to their phone.');
    if (state === 'unheard') return t('Your radio sent it three times and no other radio passed it on: it may not have come. Without two ticks, send it again later.');
    if (state === 'dropped') return t('Your radio could not send it in time, or was unlinked first: it did not go over LoRa. Send it again once the radio is linked.');
    return undefined;
  }

  function wayOf(m: Message): string | undefined {
    if (m.nostr && m.mine && m.route === 'relay-lora') return t('Went through Nostr and over LoRa.');
    if (m.nostr) return m.mine ? t('Went through Nostr.') : t('Came through Nostr.');
    if (m.route === 'straight') return m.mine ? t('Went straight to their phone, not through the server.') : t('Came straight from their phone, not through the server.');
    if (m.route === 'relay') return m.mine ? t('Went through the server.') : t('Came through the server.');
    if (m.route === 'nearby') return m.mine ? t('Went to their phone nearby.') : t('Came from a phone nearby.');
    if (m.route === 'lora') return m.mine ? t('Went over LoRa.') : t('Came over LoRa.');
    if (m.route === 'relay-lora') return t('Went through the server and over LoRa.');
    if (m.route === 'sms') return m.mine ? t('Went by SMS, end-to-end encrypted.') : t('Came by SMS, end-to-end encrypted.');
    if (m.route === 'stick') return t('Came in a file, not through the server.');
    if (m.route === 'carried') return t('Went to the phones nearby, which carry it to their server.');
    if (m.route === 'spread') return t('Went to the phones nearby, in case theirs is one of them.');
    return undefined;
  }

  // What the note under the messages says once something went (`what`: Sent, Voice message sent…).
  function sentNote(way: Delivery, what: string, name: string): string {
    if (way === 'straight') return t('{what} straight to their phone, end-to-end encrypted.', { what });
    if (way === 'nearby') return t('{what} nearby, end-to-end encrypted.', { what });
    if (way === 'relay') return t('{what} through the server, end-to-end encrypted.', { what });
    if (way === 'relay-lora') return t('{what} through the server and over LoRa, end-to-end encrypted.', { what });
    if (way === 'nostr') return t('{what} through Nostr, end-to-end encrypted.', { what });
    if (way === 'sms') {
      return t("{what} by SMS, end-to-end encrypted, as nothing else could take it. The phone company sees that you wrote to {name}'s number, and when, as with any SMS.", { what, name });
    }
    if (way === 'lora') {
      return t("{what} over LoRa, end-to-end encrypted, as the server could not be reached. It comes if {name}'s Erevos has a radio on the same mesh, within reach.", { what, name });
    }
    if (way === 'carried') {
      return t(
        "{what} to the Erevos phones nearby, end-to-end encrypted, as the server could not be reached. If {name}'s is not one of them, they hand it to {name}'s server once they reach the internet, and so does this phone.",
        { what, name },
      );
    }
    return t("{what} to the Erevos phones nearby, end-to-end encrypted, as the server could not be reached. It comes only if {name}'s is one of them.", { what, name });
  }

  // Why something could not go, without the words that say so.
  function notSentReason(error: unknown): string {
    return isQueueNotFound(error)
      ? t("The server does not have this contact's queue any more. Ask them to write to you, or for their new contact link.")
      : errorText(error);
  }

  function notSent(error: unknown): string {
    return t('Not sent. {reason}', { reason: notSentReason(error) });
  }

  // In hidden chats: what went to the contact's linked devices, if they have any, but not yet to
  // their phone, which is owed it while hidden chats stay open.
  function owedNote(peer: string, error: OwedError): string {
    return t("Sent to {name}'s linked devices, if they have any, end-to-end encrypted, not yet to their phone ({reason}). While hidden chats stay open, it is tried again for their phone.", {
      name: label(peer, contacts),
      reason: notSentReason(error.reason),
    });
  }

  // Sends the message typed. With `lasts` (seconds), only this one disappears, that long after it
  // is read: unless given, as the stopwatch in the bar says. `quiet`, it comes without sound, also
  // when it has to wait. Given `content`, it sends
  // that instead, a sticker, a place or a poll with its words (its emoji, where it is, or what it
  // asks), or words forwarded, and what is typed stays; with `to`, to that chat, not the one shown.
  // When only LoRa or SMS can take it, and it is too much for them with its link's preview, the
  // words go without the preview rather than wait.
  async function send(lasts = vanishing ? vanishFor : 0, quiet = false, content?: Content & { text: string; under?: string }, to = selected) {
    if (!content && editing && editing.peer === to) {
      await sendEdit(editing);
      return;
    }
    // The safety message being chosen: sent now, it would say at once what is for when something happens (#294).
    if (!content && choosingSafety && draft.text().trim()) {
      setNote(t('Choose how long first, or close Safety message to send it now.'));
      return;
    }
    // Typed words go without the tracking in their links (lib/link-clean.ts) while that is on.
    const text = content ? content.text : wordsToSend(draft.text().trim());
    if (!text || !to?.startsWith(CONTACT_PREFIX) || previewing.current) return;
    if (!(await devicesBeforeSend(to))) return;
    if (!(await ipBeforeSend(to))) return;
    setProblem(null);
    // A time is chosen for it: it goes then, never at once (#294), and stays in the field once that time went by.
    const later = goesLater(content) && to === selected ? laterNow() : null;
    if (later !== null) {
      if (canPick(later)) await scheduleWords(later, text, lasts, quiet, content);
      else setNote(t('That time has gone by. Choose one ahead.'));
      return;
    }
    setVanishing(false);
    if (!e2e && !hasCore()) {
      setNote(t(NO_CORE));
      return;
    }
    // A copy answers nothing.
    const answer = content?.forwarded ? {} : content?.under ? { re: content.under } : answering(to);
    // Shown at once, with the field emptied, so a second press has nothing to send again. Not sent,
    // the words go back in the field.
    const shown = showSending(to, text, answer);
    const answered = replying;
    if (!content) {
      draft.set('');
      setReplying(null);
    }
    const going: Going = { to, text, lasts, quiet, content, answer, answered, shown, at: Date.now() };
    // The chats still opening (a look at the relay under way ends first), it goes once they are.
    if (!e2e) opening.current.push({ going });
    else await sendShown(going);
  }

  // Sends what send() shows as Sending…, once the chats are open.
  async function sendShown({ to, text, lasts, quiet, content, answer, answered, shown }: Going) {
    // A preview that cannot be made is left out.
    const carried = content ? contentOf(content) : await previewOf(text).catch((): Carried => ({}));
    const parts = { ...answer, ...carried };
    const identity = to.slice(CONTACT_PREFIX.length);
    // Kept with the message should it wait, or be owed to their phone, so what of it went meanwhile is the same message.
    const sealedAs = newTag();
    const extra = { lasts, quiet, ...answer, more: carried, tag: sealedAs };
    const before = await keepBefore({ peer: to, text, tag: sealedAs, lasts: lasts || timerOf(to), quiet, ...parts });
    const at = before?.at ?? 0;
    // Sending slowly is noted (lib/debug-log.ts slowStep), with how it went.
    const sending = slowStep('send', 'message');
    let went = 'failed';
    try {
      let bare = false;
      const { tag, timer, way, loraLater } = await sendToContact(relayTarget(), identity, text, extra, true).catch((error: unknown) => {
        if (!(error instanceof TooLargeForSlowWayError) || !carried.preview) throw error;
        // Sealed anew without it, for LoRa or SMS only: the relay just failed.
        bare = true;
        return sendToContact(null, identity, text, { ...extra, more: withoutPreview(carried) }, true);
      });
      shown();
      addMessage(to, text, true, tag, timer, undefined, undefined, 0, at || Date.now(), { ...(bare ? { ...answer, ...withoutPreview(carried), ...(before ? { preview: undefined } : {}) } : parts), ...wayParts(way), ...(loraLater ? { loraLater } : {}) }, !!before);
      waitingGoes(to, way);
      const sent = sentNote(way, quiet ? t('Sent without sound') : t('Sent'), label(to, contacts));
      const said = timer ? t('{sent} It disappears from both phones {time} after it is read.', { sent, time: timerLabel(timer) }) : sent;
      const without = way === 'sms' ? t('It went without the link’s preview, which is too much for SMS.') : t('It went without the link’s preview, which is too much for LoRa.');
      setNote(bare ? `${said} ${without}` : said);
      went = way;
    } catch (error) {
      shown();
      if (error instanceof OwedError && e2e) {
        const chats = e2e;
        addMessage(to, text, true, sealedAs, lasts || timerOf(to), undefined, undefined, 0, at || Date.now(), parts, !!before);
        owed.current.add(identity, sealedAs, async () => {
          const sealed = await chats.seal(identity, text, ownQueue?.senderHex ?? '', { ...extra, at: here() });
          return { sealed, packets: [sealed.packet] };
        });
        setNote(owedNote(to, error));
        went = 'owed';
        return;
      }
      if (!canWait(error)) {
        if (before) await history.current?.remove(to, sealedAs).catch(() => undefined);
        // The words photos went with, too, are typed ones.
        if ((!content || content.under) && !draft.text().trim()) {
          draft.set(text);
          if (answered) setReplying(answered);
          // Said over the bar, with Try again, in place of a note that goes by itself.
          setProblem({ to, reason: notSentReason(error) });
          return;
        }
        setNote(notSent(error));
        return;
      }
      // Nothing could take it now: it waits, and goes by itself (lib/waiting.ts).
      tryFailed(sealedAs, error);
      addMessage(to, text, true, sealedAs, lasts || timerOf(to), undefined, undefined, WAITING, at || Date.now(), { quiet, ...parts }, !!before);
      const reason = waitingReason(error, to, t('It is too long for LoRa.'));
      setNote(
        hiddenKey
          ? withClosedNote(t('Waiting. {reason} It goes by itself once the server can take it.', { reason }))
          : t('Waiting. {reason} It goes by itself once the server or their phone nearby can take it.', { reason }),
      );
      went = 'waits';
    } finally {
      before?.done();
      sending({ way: went });
    }
  }

  // The time chosen for what is sent next here, or null for at once: the picker's while it is open,
  // or the one kept (laterFor).
  function laterNow(): number | null {
    return sendsAt({ choosing: choosingLater, picked: laterShown.current, kept: laterFor });
  }

  // Whether what send() sends goes at that time: words typed, a sticker, a place, a poll, a card, or a station or channel.
  // Not words forwarded, a nudge, or a payment request, just said yes to.
  function goesLater(content?: Content): boolean {
    return !content || (!content.forwarded && !!(content.sticker || content.place || content.poll || content.card || content.air));
  }

  // Schedules words for the chat shown, with what they carry (`content`), and takes the time chosen.
  // What was typed leaves the field as it shows in the chat, before the server is asked: left there
  // meanwhile, a second press sent it at once (#294).
  async function scheduleWords(at: number, text: string, lasts: number, quiet: boolean, content?: Content) {
    if (!selected) return;
    if (!e2e) {
      // The time stays chosen, with the words.
      setLaterFor(at);
      setNote(notOpen());
      return;
    }
    setLaterFor(null);
    setChoosingLater(false);
    setAttaching(false);
    setVanishing(false);
    if (!content) draft.set('');
    await schedule(selected, at, { text, lasts, quiet, content });
  }

  // Keeps the message typed to go at `at`, or, with nothing typed, the next message (laterFor).
  async function sendLater(at: number) {
    const text = wordsToSend(draft.text().trim());
    setChoosingLater(false);
    setAttaching(false);
    if (!selected?.startsWith(CONTACT_PREFIX) || !canPick(at)) return;
    if (!text) {
      setLaterFor(at);
      setNote(t('Now write it, pick a photo or file under +, or hold the microphone: it goes on {when}.', { when: laterLabel(at) }));
      return;
    }
    await scheduleWords(at, text, takeVanish(), false);
  }

  // Keeps a message to go at `at`: sealed and handed to the relay at once, to hold till then
  // (lib/waiting.ts, holdLater), so it goes though this phone is off by then. While no relay can
  // take it, it waits here, and goes to the relay with the first look that reaches one (in hidden
  // chats, theirs). Says whether it is kept.
  async function schedule(peer: string, at: number, what: { text?: string; voice?: VoiceRef; file?: FileRef; lasts?: number; quiet?: boolean; content?: Content; answers?: Parts; under?: string }, safety = 0): Promise<string | false> {
    if (!e2e) {
      setNote(notOpen());
      return false;
    }
    // How long it lasts once read: the stopwatch's time for it (`lasts`), or else the chat's.
    const { text = '', voice, file, lasts: once = 0, quiet = false, content } = what;
    const tag = newTag();
    const lasts = once || timerOf(peer);
    const when = laterLabel(at);
    const parts = { ...(what.under ? { re: what.under } : (what.answers ?? answering(peer))), ...(content ? contentOf(content) : {}), ...(quiet ? { quiet } : {}) };
    const heldNote = safety
      ? t('Safety message kept. It goes on {when}, unless you open Erevos before then: each time you do, it moves on to {time} from then. Delete it here to stop it.', { when, time: timerLabel(safety * 3600) })
      : t('Scheduled for {when}. The server sends it then, even if this phone is off. Until then you can delete it here.', { when });
    addMessage(peer, text, true, tag, lasts, voice, file, WAITING, at, safety ? { ...parts, safety } : parts);
    setReplying(null);
    const went = await sendWaitingNow.current(true);
    setNote(
      went.some((w) => w.peer === peer && w.tag === tag && w.held)
        ? heldNote
        : safety
          ? t('Safety message kept here. It is not safe yet: it goes to the server once one can be reached. Until then it cannot go without this phone.')
          : t('Scheduled for {when}. It goes to the server once one can be reached, and from there at that time, even if this phone is off then. Until then you can delete it here.', { when }),
    );
    return tag;
  }

  // Keeps the words typed as a safety message (lib/safety.ts): they go `hours` from now, unless
  // Erevos is opened before, which puts them off as many hours again.
  async function sendSafety(hours: number) {
    const text = wordsToSend(draft.text().trim());
    setChoosingSafety(false);
    setAttaching(false);
    if (!selected?.startsWith(CONTACT_PREFIX)) return;
    if (!text) {
      setNote(t('Type the safety message first, then choose when it goes.'));
      return;
    }
    if (!e2e) {
      setNote(notOpen());
      return;
    }
    // It leaves the field first, as what goes later does (scheduleWords): a second press sent it at once.
    draft.set('');
    await schedule(selected, safetyDue(hours), { text }, hours);
  }

  // The time chosen for a photo, file or voice message (laterNow), taken once: null when none was, or
  // when it has gone by meanwhile (then said).
  function takeLaterFor(): number | null {
    const at = laterNow();
    if (at === null) return null;
    setLaterFor(null);
    if (choosingLater) {
      setChoosingLater(false);
      setAttaching(false);
    }
    if (canPick(at)) return at;
    setNote(t('That time has gone by. Choose one ahead.'));
    return null;
  }

  // The chat's timer, seconds.
  function timerOf(peer: string): number {
    return e2e?.contacts().find((c) => `${CONTACT_PREFIX}${c.identity}` === peer)?.timer ?? 0;
  }

  // Why a message could not go now: `lora`, what LoRa says of it, when LoRa was the only way.
  function waitingReason(error: unknown, peer: string, lora: string): string {
    // Hidden chats go through the relay, or Nostr, which says why it could not take it, and to
    // their phone when it is near.
    if (hiddenKey && HAS_LINKS && (relayTarget() || !(error instanceof RelayUnreachableError))) {
      const name = label(peer, contacts);
      return relayTarget() ? t("The server cannot be reached, and {name}'s phone is not near.", { name }) : t("There is no server, and {name}'s phone is not near.", { name });
    }
    if (hiddenKey) return relayTarget() ? t('The server cannot be reached.') : error instanceof RelayUnreachableError ? error.message : t('There is no server.');
    if (error instanceof TooLargeForSmsError) return `${t('It is too long for SMS.')} ${relayTarget() ? t('The server cannot be reached.') : t('There is no server.')}`;
    if (error instanceof TooLargeForSlowWayError) return `${lora} ${relayTarget() ? t('The server cannot be reached.') : t('There is no server.')}`;
    const name = label(peer, contacts);
    return relayTarget()
      ? t("The server cannot be reached, and {name}'s phone is not near.", { name })
      : t("There is no server, and {name}'s phone is not near.", { name });
  }

  // What hidden chats that do not receive while closed add to a note that something waits: only
  // while they are open does it go.
  function withClosedNote(note: string): string {
    return receiving ? note : `${note} ${t('Closed, these hidden chats send nothing: it goes while they are open, unless you turn on Receive while closed at the top.')}`;
  }

  // Asks whether a voice message, photo or file that nothing could take now waits to go by itself.
  function askToWait(what: 'voice' | 'photo' | 'file', reason: string): Promise<boolean> {
    return choose(
      t('Not sent yet'),
      what === 'voice'
        ? t('{reason} The voice message can wait here, marked Waiting, and go by itself once the server or their phone nearby can take it.', { reason })
        : what === 'photo'
          ? t('{reason} The photo can wait here, marked Waiting, and go by itself once the server or their phone nearby can take it.', { reason })
          : t('{reason} The file can wait here, marked Waiting, and go by itself once the server or their phone nearby can take it.', { reason }),
      t('Delete it'),
      t('Keep it waiting'),
    );
  }

  // Where what waits goes from (lib/waiting.ts). `relayUp`: the relay just answered.
  function waitingPlace(relayUp: boolean): SendPlace {
    return { sends: relayTarget(), own: ownRelay(), senderHex: ownQueue?.senderHex ?? '', here: here(), ownKey: ownRelayKey, relayUp, ...(hiddenKey ? { hidden: true, near: nearHeard.current } : {}) };
  }

  // Sends what waits that can go now (lib/waiting.ts), and shows it as gone, or as held by the
  // relay till its time. Says what went. In hidden chats, through the relay, or to their phone near, and what they owe
  // a contact's phone is tried again first (Owed), shown as sent already. In both, what a relay
  // holds for later for a contact whose queue moved is held anew, and what it holds for one deleted
  // or blocked is dropped.
  const sendWaitingNow = useRef((_relayUp: boolean, _after?: string) => Promise.resolve([] as Went[]));
  // What went through the server with no word yet that it came goes over LoRa too, when due
  // (lib/lora-later.ts), shown as gone over LoRa too.
  const loraLaterNow = useRef(() => Promise.resolve());
  loraLaterNow.current = async () => {
    const kept = history.current;
    if (!kept) return;
    const overLora = await sendLoraLater(kept, loraLaterSend).catch(() => []);
    if (overLora.length > 0) setMessages((list) => list.map((m) => (overLora.some((o) => o.peer === m.peer && o.tag === m.tag) ? { ...m, route: 'relay-lora' as const } : m)));
  };
  // One to `peer` went, `way`: what waited for them goes right after it (lib/waiting.ts goAfter, #263).
  function waitingGoes(peer: string, way: Delivery) {
    if (way === 'relay' || way === 'relay-lora' || way === 'nostr') void sendWaitingNow.current(way !== 'nostr', peer);
  }
  sendWaitingNow.current = async (relayUp, after) => {
    const kept = history.current;
    if (!e2e || !kept) return [];
    // With the relay down, hidden chats' wait, but for what goes through Nostr.
    // One their phone said came or was read goes again only for their other endpoints: it does not
    // wait to be heard of again, as their phone says nothing of a copy it has (Owed.retry `heard`).
    const heard = (identity: string, tag: string) => kept.messages().some((m) => m.mine && m.tag === tag && m.peer === `${CONTACT_PREFIX}${identity}` && (m.mark ?? 0) >= 1);
    if (hiddenKey && relayUp) await owed.current.retry(e2e, relayTarget(), Date.now(), heard).catch(() => undefined);
    const chats = { e2e, history: kept };
    const went = await (after ? goAfter(chats, waitingPlace(relayUp), after) : sendWaiting(chats, waitingPlace(relayUp))).catch(() => [] as Went[]);
    await loraLaterNow.current();
    if (went.length > 0) {
      setMessages((list) =>
        list.map((m) => {
          const sent = went.find((w) => w.peer === m.peer && w.tag === m.tag);
          if (!sent) return m;
          const gone: Message = { ...m, mark: 0, lasts: sent.lasts, held: sent.held, heldFor: sent.heldFor, quiet: false, ...(sent.at ? { at: sent.at } : {}) };
          if (sent.bare) delete gone.preview;
          return gone;
        }),
      );
    }
    return went;
  };

  // Your contact link, shared: in short, as the contact card, where there is one, a link any app
  // shows as one to tap (lib/sms-relay.ts contactCard); else the whole of it.
  async function shareMine(link: string) {
    const short = cardsHere ? await contactCard(linkE2E?.invitedAs() ?? '').catch(() => null) : null;
    await shareLink(short ?? link);
  }

  async function shareLink(link: string) {
    try {
      // A computer has no share sheet: the link is copied, to paste where it should go.
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(link);
        setNote(t('Contact link copied.'));
        return;
      }
      await Share.share({ message: link });
    } catch (error) {
      setNote(errorText(error));
    }
  }

  async function toggleSafety(peer: string) {
    setTouchCheck(false);
    if (safety?.peer === peer || !e2e) {
      setSafety(null);
      return;
    }
    try {
      const identity = peer.slice(CONTACT_PREFIX.length);
      setSafety({
        peer,
        number: await e2e.safetyNumber(identity),
        devices: e2e.devicesChanged(identity),
        code: await e2e.verifyCode(identity),
        verified: e2e.verifiedAt(identity),
        note: '',
      });
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // Their phone's check code, photographed or chosen from the photos (lib/verify-code.ts): marks
  // them checked here when it matches. Their phone marks this one by the code this one shows.
  async function verifyFromQr(peer: string, from: 'camera' | 'photos') {
    if (!e2e) return;
    const identity = peer.slice(CONTACT_PREFIX.length);
    const say = (note: string, verified = e2e.verifiedAt(identity)) =>
      setSafety((now) => (now?.peer === peer ? { ...now, note, verified } : now));
    try {
      if (from === 'photos' && !(await ownPhotoOfCode())) return;
      const text = await readQrPhoto(from);
      if (text === null) return;
      if (!text) {
        say(t('No QR code was found in the photo. Take it again closer, with all of the code in it.'));
        return;
      }
      const result = await e2e.checkVerify(identity, text);
      say(
        result === 'match'
          ? t('It matches: no one is in between. Now let them take a photo of the code on this phone, so their phone checks you too.')
          : result === 'own'
            ? t('That is the code this phone shows. Take a photo of the code on their phone.')
            : result === 'other'
              ? t('It does not match. Someone may be in between, or it is the code of another chat. Compare the safety numbers, and ask them.')
              : result === 'newer'
                ? t('That code is from a newer Erevos. Update Erevos, then take the photo again.')
                : t('That QR code is not a code to check a contact by.'),
      );
    } catch (error) {
      say(error instanceof NoCameraError ? error.message : errorText(error));
    }
  }

  // Their phone's check code, given by touching (#216, lib/nfc-touch.ts): as a photo of it would be.
  async function verifyFromTouch(peer: string, text: string) {
    setTouchCheck(false);
    if (!e2e) return;
    const identity = peer.slice(CONTACT_PREFIX.length);
    const say = (note: string, verified = e2e.verifiedAt(identity)) =>
      setSafety((now) => (now?.peer === peer ? { ...now, note, verified } : now));
    try {
      const result = await e2e.checkVerify(identity, text);
      say(
        result === 'match'
          ? t('It matches: no one is in between. Both phones are marked checked.')
          : result === 'own'
            ? t('That is the code this phone shows. Touch their phone.')
            : result === 'other'
              ? t('It does not match. Someone may be in between, or the other phone shows another chat. Compare the safety numbers, and ask them.')
              : result === 'newer'
                ? t('That code is from a newer Erevos. Update Erevos, then touch again.')
                : t('What came is not a code to check a contact by.'),
      );
    } catch (error) {
      say(errorText(error));
    }
  }

  // Introduces the open chat's contact to another one (lib/intros.ts): asks each of the two, in
  // their own chat, with words they see; nothing more happens unless both say yes.
  async function startIntro(peer: string, other: string) {
    if (!e2e) return;
    setIntroNote('');
    const target = relayTarget();
    try {
      const sends = await introduce(e2e, peer.slice(CONTACT_PREFIX.length), other);
      for (const m of sends) {
        const { tag, timer, way } = await sendToContact(target, m.to, m.text, { more: m.more });
        addMessage(`${CONTACT_PREFIX}${m.to}`, m.text, true, tag, timer, undefined, undefined, 0, Date.now(), wayParts(way));
      }
      setIntroducing(null);
      setIntroTick((n) => n + 1);
      setIntroNote(t('Asked both. If both say yes, they become contacts.'));
    } catch (error) {
      setIntroNote(notSent(error));
    }
  }

  // Answers an introduction this chat's contact asked of this phone.
  async function answer(peer: string, i: string, yes: boolean) {
    if (!e2e) return;
    try {
      const m = await answerIntro(e2e, peer.slice(CONTACT_PREFIX.length), i, yes, ownLink ?? '');
      await sendToContact(relayTarget(), m.to, '', { more: m.more }, true);
      setIntroTick((n) => n + 1);
      setNote(yes ? t('Said yes. If the other says yes too, you become contacts.') : t('Said no. The other one is not told.'));
    } catch (error) {
      setNote(errorText(error));
    }
  }

  async function unverify(peer: string) {
    if (!e2e) return;
    const identity = peer.slice(CONTACT_PREFIX.length);
    try {
      await e2e.unverify(identity);
      setSafety((now) => (now?.peer === peer ? { ...now, verified: 0, note: '' } : now));
    } catch (error) {
      setNote(errorText(error));
    }
  }

  function startRenaming(peer: string) {
    if (renaming === peer) {
      setRenaming(null);
      return;
    }
    // The name this phone gives them; the one they go by shows as the field's hint.
    const identity = peer.slice(CONTACT_PREFIX.length);
    setNameDraft(contacts.find((c) => c.identity === identity)?.ownName ?? '');
    setRenaming(peer);
  }

  // The number a contact gave, linked to them with one tap, or not offered again (lib/e2e.ts answerPhone).
  async function answerPhone(identity: string, link: boolean) {
    if (!e2e) return;
    try {
      await e2e.answerPhone(identity, link);
      setContacts(e2e.contacts());
    } catch (error) {
      setNote(errorText(error));
    }
  }

  async function acceptRequest(peer: string) {
    if (!e2e) return;
    try {
      const identity = peer.slice(CONTACT_PREFIX.length);
      await e2e.acceptRequest(identity);
      setContacts(e2e.contacts());
      // An invite to their relay that came with the request: taken now (lib/relay-offer.ts).
      if (!hiddenKey) {
        const offer = keptOffer((await loadCurrentSpaceData()).offered);
        if (offer?.from === identity) await takeOffer(offer, identity);
      }
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // Deleting a contact forgets them and their chat here, and gives this chat a new relay queue, which
  // the other contacts are told quietly (lib/queue-move.ts), so they can no longer write to it.
  // Blocking also drops what they send later, a request too. Their phone is not told. Said with it:
  // the groups they share with this phone, where they can still write.
  function deleteContact(peer: string, block: boolean) {
    const name = label(peer, shownContacts);
    ask(
      block ? t('Block contact') : t('Delete contact'),
      block
        ? t('Block {name}? As with deleting, and what they send later is dropped, a request too. You can unblock them under Blocked contacts.', { name })
        : t('Delete {name}? Your chat with them goes from this phone. Erevos gives you a new server queue and tells your other contacts quietly, so {name} can no longer write to you. With your contact link they can still ask to talk again.', { name }),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: block ? t('Block') : t('Delete'), style: 'destructive', onPress: () => void deleted(peer, name, block) },
      ],
    );
  }

  async function deleted(peer: string, name: string, block: boolean) {
    if (!e2e) return;
    const identity = peer.slice(CONTACT_PREFIX.length);
    const shared = await sharedGroups(identity).catch(() => 0);
    const request = e2e.contacts().some((c) => c.identity === identity && c.request);
    // What a relay holds for later to them goes no more: kept with their removal, and dropped now
    // or with a later look.
    const kept = history.current;
    const held = kept ? heldFor(kept, identity) : [];
    // The list of those blocked is full: the oldest leaves it, and its owner is told (12-21 review).
    const before = e2e.blocked();
    const leaves = block && before.length >= MAX_BLOCKED && !before.some((b) => b.identity === identity) ? before[0] : null;
    try {
      await e2e.deleteContact(identity, { block, held });
    } catch (error) {
      setNote(errorText(error));
      return;
    }
    // And what a look under way held anew for them meanwhile, before their chat is cleared.
    const more = kept ? await heldAfter({ e2e, history: kept }, identity, held).catch(() => []) : [];
    if (held.length + more.length > 0) void dropHeld(e2e, relayTarget());
    forgetChat(peer);
    setContacts(e2e.contacts());
    setBlocked(e2e.blocked());
    setDetails(false);
    setSelected(null);
    // A message request knows only the queue the contact link names: nothing moves for it, but for
    // one blocked while that is the own queue, before the first move (lib/e2e.ts deleteContact). On
    // a linked computer the phone moves.
    const moves = e2e.moveDue() > 0 || (!request && !!linkHere());
    let said = !moves
      ? block
        ? t('Blocked.')
        : ''
      : block
        ? t('{name} is blocked. Your other contacts learn your new queue as soon as the server answers.', { name })
        : t('{name} is deleted. Your other contacts learn your new queue as soon as the server answers.', { name });
    const url = relayUrl.trim();
    // Their own queue goes at once (lib/queue-move.ts dropGone).
    if (url && mover.current) void mover.current.dropGone({ url, token: relayToken.trim() || undefined }).catch(() => undefined);
    if (moves && url && ownQueue && mover.current) {
      try {
        // The link and its QR code name the queue the link names from now on, never the new own one.
        const moved = await mover.current.moveNow({ url, token: relayToken.trim() || undefined });
        if (moved) {
          setLinkQueue(moved.link);
          setOwnQueue(moved.queue);
        }
      } catch {
        said = t('The server could not be reached, so your queue changes as soon as it can. Until then {name} can still write to it, but nothing they send shows.', { name });
      }
    }
    if (leaves) {
      said += `${said ? ' ' : ''}${t('The list of blocked people holds {most}: the oldest in it, {old}, is no longer blocked and can ask to write to you again.', { most: MAX_BLOCKED, old: leaves.name || t('someone without a name') })}`;
    }
    if (shared > 0) {
      said += `${said ? ' ' : ''}${plural(
        shared,
        '{name} is still in one of your groups, and can write to you there. Leave it, or ask its admin to take them out.',
        '{name} is still in {n} of your groups, and can write to you there. Leave them, or ask their admins to take {name} out.',
        { name, n: shared },
      )}`;
    }
    if (said) setNote(said);
  }

  // The groups of the space, or of these hidden chats, the contact `identity` is in with this phone, by who each member is.
  async function sharedGroups(identity: string): Promise<number> {
    if (!canGroup()) return 0;
    const groups = await (placeGroups ? placeGroups.groups() : spaceGroups());
    let shared = 0;
    for (const group of groups.list()) {
      if (group.status !== 'in') continue;
      if ((await groups.members(group.id).catch(() => [])).some((m) => !m.me && m.about?.id === identity)) shared++;
    }
    return shared;
  }

  async function unblock(identity: string) {
    if (!e2e) return;
    await e2e.unblock(identity).catch((error) => setNote(errorText(error)));
    setBlocked(e2e.blocked());
  }

  // A new contact link: the links and QR codes given before work for the relay's 14 days, then no more.
  function newContactLink() {
    const url = relayUrl.trim();
    if (!url || !ownQueue || !mover.current) {
      setNote(t('Create your server queue first, on Add a contact.'));
      return;
    }
    const date = new Date(Date.now() + 14 * 24 * 3600_000).toLocaleDateString(locale());
    ask(t('New contact link'), t('Make a new contact link? The links and QR codes you gave before work until {date}, then no more. Your contacts are not affected.', { date }), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('New contact link'),
        onPress: async () => {
          try {
            const made = await mover.current!.newLink({ url, token: relayToken.trim() || undefined });
            if (made.queue) setOwnQueue(made.queue);
            setLinkQueue((await mover.current!.queues()).link?.queue ?? null);
            setNote(t('You have a new contact link. The links and QR codes you gave before work until {date}.', { date: new Date(made.until).toLocaleDateString(locale()) }));
          } catch (error) {
            setNote(errorText(error));
          }
        },
      },
    ]);
  }

  // Refusing forgets them and their messages here. Their phone is not told.
  function refuseRequest(peer: string) {
    ask(t('Refuse request'), t('Refuse {name}? Their messages go, and anything they send later is not shown.', { name: label(peer, contacts) }), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Refuse'),
        style: 'destructive',
        onPress: async () => {
          if (!e2e) return;
          try {
            await e2e.removeContact(peer.slice(CONTACT_PREFIX.length));
            forgetChat(peer);
            setContacts(e2e.contacts());
            setSelected(null);
          } catch (error) {
            setNote(errorText(error));
          }
        },
      },
    ]);
  }

  async function rename(peer: string) {
    if (!e2e) return;
    try {
      await e2e.rename(peer.slice(CONTACT_PREFIX.length), nameDraft);
      setContacts(e2e.contacts());
      setRenaming(null);
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // Starts recording while the microphone is held. Letting go sends it; a minute sends it anyway.
  function startTalking() {
    if (!selectedContact) {
      setNote(t('Voice messages go to contacts through the server. Pick one first.'));
      return;
    }
    holding.current = true;
    letGo.current = false;
    talkingTo.current = selectedContact;
    if (heard) dropHeard();
    const talk = talkies.has(selectedContact);
    recordingTalk.current = talk;
    const started = (talk ? talkRecorder : recorder).start().then((ok) => {
      if (!ok) {
        setNote(t('Erevos may not use the microphone. Allow it in the phone settings to send voice messages.'));
        return false;
      }
      if (!holding.current) {
        // Let go while the microphone was getting ready: too short to be meant.
        void (talk ? talkRecorder : recorder).stop().catch(() => undefined);
        if (!letGo.current) setNote(t('Hold to record, and let go to send.'));
        return false;
      }
      setTalking(true);
      // At the limit the walkie-talkie's goes as it always did; any other waits to be listened to or
      // sent, never sent unasked (FABLE! θ2).
      countLongest(talk, MAX_VOICE_MS);
      return true;
    });
    recording.current = started.catch((error) => {
      setNote(t('Cannot record. {error}', { error: errorText(error) }));
      return false;
    });
  }

  function countLongest(talk: boolean, ms: number) {
    longest.current = setTimeout(() => {
      if (!talk) setNote(t('A voice message is a minute at most. It waits above the bar: listen to it, or send it.'));
      void stopTalking(false, !talk);
    }, ms);
  }

  // Stops recording for a moment, or goes on: the pause does not count in the minute.
  function pauseTalking(on: boolean): boolean {
    if (!recorder.pause(on)) return false;
    if (longest.current) clearTimeout(longest.current);
    longest.current = null;
    if (!on) countLongest(false, Math.max(0, MAX_VOICE_MS - recorder.length()));
    return true;
  }

  // Stops recording and sends it, or, `cancel`led (slid away), lets it go, or, to `keep`, holds it
  // to listen to first. Under a second is taken for a slip, and is let go too.
  async function stopTalking(cancel = false, keep = false) {
    holding.current = false;
    letGo.current = cancel;
    if (longest.current) clearTimeout(longest.current);
    longest.current = null;
    const started = recording.current;
    recording.current = null;
    const peer = talkingTo.current;
    talkingTo.current = null;
    if (!started || !(await started)) return;
    setTalking(false);
    try {
      const talk = recordingTalk.current;
      // The voice changed as the chat says (lib/voice-change.ts); never the walkie-talkie's.
      const change = !talk && e2e && peer?.startsWith(CONTACT_PREFIX) ? e2e.voiceOf(peer.slice(CONTACT_PREFIX.length)) : undefined;
      const recorded = await (talk ? talkRecorder.stop() : recorder.stop(change));
      if (cancel) {
        setNote(t('Recording cancelled.'));
        return;
      }
      if (!recorded || recorded.ms < MIN_VOICE_MS) {
        setNote(t('Hold to record, and let go to send.'));
        return;
      }
      if (!peer) return;
      if (keep && !talk) {
        setHeard({ audio: recorded.audio, ms: recorded.ms, peer });
        return;
      }
      await sendVoice(recorded.audio, recorded.ms, talk, peer, false, takeVanish());
    } catch (error) {
      setNote(t('Not sent. {reason}', { reason: errorText(error) }));
    }
  }

  // The voice message kept to listen to: plays it, or stops it playing.
  function playHeard() {
    if (!heard) return;
    stopPlaying.current?.();
    if (heardPlaying) return;
    const now = playVoice(heard.audio, () => {
      if (stopPlaying.current === now) stopPlaying.current = null;
      setHeardPlaying(false);
    });
    stopPlaying.current = now;
    setHeardPlaying(true);
  }

  // A recording whose chat closed or changed: stopped, and never sent (FABLE! θ1). It waits in its
  // chat to listen to or send (lib/voice-kept.ts); a hidden chat's, or the walkie-talkie's, is let
  // go. Whether it is kept.
  function abandonTalking(): boolean {
    holding.current = false;
    letGo.current = true;
    if (longest.current) clearTimeout(longest.current);
    longest.current = null;
    const started = recording.current;
    const peer = talkingTo.current;
    recording.current = null;
    talkingTo.current = null;
    setTalking(false);
    const talk = recordingTalk.current;
    const keeps = !talk && !hiddenKey && !!peer && !!started;
    const change = keeps && e2e && peer.startsWith(CONTACT_PREFIX) ? e2e.voiceOf(peer.slice(CONTACT_PREFIX.length)) : undefined;
    const since = heardTurn();
    if (started)
      void started
        .then((ok) => (ok ? (talk ? talkRecorder.stop() : recorder.stop(change)) : null))
        .then((recorded) => {
          if (keeps && recorded && recorded.ms >= MIN_VOICE_MS) keepHeard(peer, { audio: recorded.audio, ms: recorded.ms }, since);
        })
        .catch(() => undefined);
    return keeps;
  }

  // Lets the kept voice message go, unsent.
  function dropHeard() {
    if (heardPlaying) stopPlaying.current?.();
    setHeardPlaying(false);
    setHeard(null);
  }

  // Sends the kept voice message to the chat it was recorded in.
  async function sendHeard() {
    const kept = heard;
    if (!kept) return;
    dropHeard();
    try {
      await sendVoice(kept.audio, kept.ms, false, kept.peer, false, takeVanish());
    } catch (error) {
      setNote(t('Not sent. {reason}', { reason: errorText(error) }));
    }
  }

  // How long the next message lasts once read, as the stopwatch says, taken once: it is off again.
  function takeVanish(): number {
    if (!vanishing) return 0;
    setVanishing(false);
    return vanishFor;
  }

  // Walkie-talkie for a chat, on or off: what Voice records then plays on their phone as it comes,
  // when the chat with this phone is open there.
  function toggleTalkie(peer: string) {
    const next = new Set(talkies);
    if (next.has(peer)) next.delete(peer);
    else next.add(peer);
    setTalkies(next);
    setNote(next.has(peer) ? t('Walkie-talkie: hold to talk. It plays on their phone as it comes, if this chat is open there.') : '');
  }

  // Seals a voice message for the contact picked, or for `to` when it is `forwarded` there, hands
  // its parts to their phone in turn (nearby, or through the relay), and keeps its sound sealed. If
  // nothing took all of it, it is not kept.
  async function sendVoice(audio: Uint8Array, ms: number, talk: boolean, to = selectedContact, forwarded = false, lasts = 0) {
    const peer = to;
    if (!peer) return;
    if (!(await devicesBeforeSend(peer))) return;
    if (!(await ipBeforeSend(peer))) return;
    if (!e2e) {
      // Held while the chats open, then sent as it was recorded.
      if (hasCore()) {
        opening.current.push({ recorded: { audio, ms, talk, to: peer, forwarded, lasts, answer: forwarded ? { forwarded } : answering(peer), at: Date.now() } });
        setNote(t('Your chats are still opening. It goes as soon as they are.'));
      } else setNote(t(NO_CORE));
      return;
    }
    // To hear once, as the "+" panel said: a sound file that says so, never a voice message's parts
    // (lib/see-once.ts). Only this one.
    if (!talk && !forwarded && hearOnce) {
      setHearOnce(false);
      await sendAttachment('file', async () => ({ ...hearOnceFile(soundOf(audio)), source: bytesSource(audio), once: true }), peer);
      return;
    }
    // Picked to go later (laterNow): kept, and handed to the relay for then. A walkie-talkie message too, as a voice message.
    if (!forwarded && laterNow() !== null) {
      const at = takeLaterFor();
      if (at !== null) await schedule(peer, at, { voice: await saveClip(audio, ms), lasts });
      return;
    }
    const identity = peer.slice(CONTACT_PREFIX.length);
    const parts: Parts = forwarded ? { forwarded } : answering(peer);
    const sealedAs = newTag();
    // One that goes straight is kept first, its sound too; a walkie-talkie message is for now only.
    const clip = !talk && carriesStraight(identity, !!hiddenKey) ? await saveClip(audio, ms).catch(() => null) : null;
    const before = clip ? await keepBefore({ peer, text: '', tag: sealedAs, lasts: lasts || timerOf(peer), voice: clip, ...parts }) : null;
    const at = before?.at ?? 0;
    // Not kept so after all: its sound is kept once it went, as before.
    if (clip && !before) await deleteClip(clip.id).catch(() => undefined);
    const sound = async () => (before && clip) || (await saveClip(audio, ms));
    try {
      const sealed = await e2e.sealVoice(identity, audio, ms, ownQueue?.senderHex ?? '', { lasts, at: here(), talk, re: parts.re, forwarded, tag: sealedAs });
      // In hidden chats, owed to their phone should it take it only later; a walkie-talkie message is for now only.
      const way = await handOver(e2e, relayTarget(), identity, sealed, sealed.packets, 'message', true, !!hiddenKey && !talk, true, true);
      addMessage(peer, '', true, sealed.tag, sealed.timer, await sound(), undefined, 0, at || Date.now(), { ...parts, ...wayParts(way) }, !!before);
      waitingGoes(peer, way);
      setReplying(null);
      // Writing to a message request accepts it.
      setContacts(e2e.contacts());
      setNote(sentNote(way, talk ? t('Walkie-talkie message sent') : t('Voice message sent'), label(peer, contacts)));
    } catch (error) {
      if (error instanceof OwedError) {
        const chats = e2e;
        addMessage(peer, '', true, sealedAs, lasts || timerOf(peer), await sound(), undefined, 0, at || Date.now(), parts, !!before);
        setReplying(null);
        owed.current.add(identity, sealedAs, async () => {
          const sealed = await chats.sealVoice(identity, audio, ms, ownQueue?.senderHex ?? '', { lasts, at: here(), re: parts.re, forwarded, tag: sealedAs });
          return { sealed, packets: sealed.packets };
        });
        setNote(owedNote(peer, error));
        return;
      }
      // Kept before it went, and not to stay: it leaves the chat, and its sound with it.
      const forget = async () => {
        if (before) await history.current?.remove(peer, sealedAs).catch(() => undefined);
      };
      // A walkie-talkie message is for now only.
      if (!canWait(error) || talk) {
        await forget();
        setNote(notSent(error));
        return;
      }
      if (!(await askToWait('voice', waitingReason(error, peer, t('LoRa takes only text.'))))) {
        await forget();
        setNote(t('Not sent.'));
        return;
      }
      try {
        tryFailed(sealedAs, error);
        addMessage(peer, '', true, sealedAs, lasts || timerOf(peer), await sound(), undefined, WAITING, at || Date.now(), parts, !!before);
        setReplying(null);
        setNote(
          hiddenKey
            ? withClosedNote(t('The voice message waits, and goes by itself once the server can take it.'))
            : t('The voice message waits, and goes by itself once the server or their phone nearby can take it.'),
        );
      } catch (failed) {
        setNote(t('Not sent, and it could not wait. {error}', { error: errorText(failed) }));
      }
    } finally {
      before?.done();
    }
  }

  // Plays a voice message, or stops it if it is the one playing. The ones right after it from the
  // same side follow by themselves, and go on once the chat is left (lib/voice-now.ts), but for a
  // hidden chat's.
  async function play(message: Message, from = 0) {
    stopPlaying.current?.();
    const was = voiceOf(message);
    stopVoice();
    if ((was && !from) || !message.voice) return;
    const chat = messages.filter((m) => m.peer === message.peer);
    const run = voiceRun(
      chat,
      chat.findIndex((m) => m.id === message.id),
      (m) => !!m.voice && !scheduled(m),
      (a, b) => a.mine === b.mine,
    );
    const list = (run.length > 0 ? run : [message]).map((m) => ({ tag: m.tag, ms: m.voice!.ms, load: () => loadClip(m.voice!) }));
    try {
      const here = await playRun({ chat: voiceChat(message.peer), name: selectedName, hidden: !!hiddenKey }, list, from);
      if (!here) setNote(t("This voice message's sound is gone."));
    } catch (error) {
      setNote(t('Cannot play it. {error}', { error: errorText(error) }));
    }
  }

  // Plays a sound that was imported, a voice message or a song, where it is in the thread; or stops
  // it if it is the one playing.
  async function playImported(file: FileRef) {
    stopPlaying.current?.();
    if (playingFile === file.id) return;
    try {
      const audio = await readFile(file);
      if (!audio) {
        setNote(t('This file is not on this phone.'));
        return;
      }
      setPlayingFile(file.id);
      setPlayed(0);
      stopPlaying.current = playVoice(
        audio,
        () => {
          stopPlaying.current = null;
          setPlayingFile((current) => (current === file.id ? null : current));
        },
        (ms) => setPlayed(Math.floor(ms / 1000) * 1000),
        soundEnding(file),
      );
    } catch (error) {
      setNote(t('Cannot play it. {error}', { error: errorText(error) }));
    }
  }

  // Our relay, straight: files go to it and come through it, never through the second relay.
  function ownRelay(): Relay | null {
    const url = relayUrl.trim();
    return url ? { url, token: relayToken.trim() || undefined } : null;
  }

  const fileMost = useFileMost(ownRelay());

  // What is being taken here, for the whole app (lib/file-takes.ts): it goes on once the chat is left,
  // and shows how far it is when it is opened again. Hidden chats' stops as they close: from
  // our relay at once; from a file server it ends first, and is not kept.
  const takes = useMemo(() => takesPlace({ holder: hiddenKey ? hiddenHolder(pocket) : 'space', space: currentSpace().space }), [hiddenKey, pocket]);
  // Ours on their way, sent from here or before this chat was left and opened again (lib/file-goes.ts).
  const goes = useGoing(takes);
  useEffect(
    () =>
      onGone(takes, ({ chat }, kept) => {
        // A group's shows by itself (lib/groups.ts).
        if (chat.startsWith(GROUP_TAKE)) return;
        const message = kept as Message;
        setMessages((list) => {
          if (list.some((m) => m.peer === message.peer && m.tag === message.tag)) return list;
          const later = list.findIndex((m) => m.at > message.at);
          return later < 0 ? [...list, message] : [...list.slice(0, later), message, ...list.slice(later)];
        });
      }),
    [takes],
  );
  // Hidden chats' are forgotten as they close.
  useEffect(() => () => void (hiddenKey && dropGoing(takes)), [takes]);
  const inChat = useRef(true);
  useEffect(() => {
    inChat.current = true;
    setTaking((now) => ({ ...now, ...takesNow(takes) }));
    const off = onTakes(takes, (key, state, file) => {
      if (key.startsWith(GROUP_TAKE)) return;
      if (file) setMessages((list) => list.map((m) => (`${m.peer}|${m.tag}` === key ? { ...m, file } : m)));
      setTaking(({ [key]: _was, ...rest }) => (state === null ? rest : { ...rest, [key]: state }));
    });
    return () => {
      inChat.current = false;
      off();
      if (hiddenKey) stopTakes(takes);
    };
  }, [takes]);

  // Takes a photo or file that came, from the relay it is on through ours, and keeps it here; by
  // itself (`itself`), never straight from where its sender chose (lib/attachments.ts takesItself).
  async function take(given: Relay | null, peer: string, tag: string, ref: FileRef, itself = false) {
    const own = given ? torOwn(given, peer) : given;
    const key = `${peer}|${tag}`;
    if (isTaking(takes, key) || !ref.from) return;
    // A file on a server the contact chose, fetched without Tor, shows it this phone's internet
    // address: said once for the chat, before (lib/ip-warning.ts). Taken by itself, it never goes straight.
    const exposed = !itself && !!ref.from.url && !isTorChat(peer) && !nostrOwnTor() && !netThroughTor();
    if (exposed && !(await ipGate({ network: 'Erevos', act: 'file', of: peer.startsWith(CONTACT_PREFIX) ? circuitOf(peer.slice(CONTACT_PREFIX.length)) : peer.slice(0, 64), ...ipKeep() }))) return;
    // Hidden chats that closed while that was asked start nothing: no one would stop it.
    if (hiddenKey && !inChat.current) return;
    const { from } = ref;
    const space = currentSpace().space;
    // The chats of this place, as they are once it came: this one may have been left before it had read them.
    const keptIn = async () => history.current ?? (await (hiddenKey ? placeChats(space, pocket, hiddenKey) : spaceChats())).history;
    const started = startTake(takes, key, async (say, stop) => {
      // How long it takes to come, for the log for testing (lib/debug-log.ts measured).
      const comingSince = Date.now();
      const comingPlace = notePlace();
      const coming = noteFile('erevos', 'down', ref.size, !hiddenKey);
      try {
        // What hidden chats take stays on the relay only while their own devices still take it (lib/devices.ts),
        // which the space's never hear of; with none, it goes from the relay at once.
        // A photo that came in pieces through Nostr is taken from those this place keeps (lib/nostr-pieces.ts).
        const taken = await takeFile(own, ref, (done, count) => say(`${Math.floor((done / count) * 100)}%`), hiddenKey ? (placeLinked() ?? false) : undefined, contactsPlace, itself, isTorChat(peer), true, stop);
        if (onRelay(from)) measuredLog('file', `down-${sizeKind(ref)}`, Date.now() - comingSince, comingPlace);
        // Its chats closed as it came whole: kept as taken the next time they open.
        const kept = stop.aborted ? null : await keptIn();
        if (!kept || stop.aborted) throw new TakeStoppedError();
        coming('ok', { itself });
        // Deleted while it came: its chunks go too.
        if (!(await kept.setFile(peer, tag, taken))) await deleteChunks(taken.id, taken.count);
        return { file: taken };
      } catch (error) {
        if (stop.aborted) {
          coming('stopped', { itself });
          return {};
        }
        if (error instanceof PiecesMissingError) {
          // Its pieces are still coming through Nostr: taken as the last one comes.
          coming('waits', { itself });
          tried.current.delete(key);
          return { state: `${Math.floor((error.have / error.count) * 100)}%` };
        }
        coming(error instanceof FileGoneError ? 'gone' : 'failed', { itself }, error);
        // What came stays for the next try only while its message does.
        const kept = await keptIn().catch(() => null);
        if (kept && !kept.messages().some((m) => m.file?.id === ref.id)) await deleteChunks(ref.id, ref.count).catch(() => undefined);
        if (inChat.current) {
          // Tapped for: felt as well as said.
          if (!itself) buzzFailed();
          setNote(ref.kind === 'photo' ? t('A photo did not come. {error}', { error: errorText(error) }) : t('A file did not come. {error}', { error: errorText(error) }));
        }
        return { state: error instanceof FileGoneError ? 'gone' : 'failed' };
      }
    });
    if (started) tried.current.add(key);
  }

  // Photos and files up to AUTO_TAKE still on the relay are taken as soon as they come, or when the
  // chat opens: theirs, and on a linked device the copies of what the phone sent (lib/devices.ts).
  // Pieces of photos come through Nostr in wraps of their own: whenever one came, the photos still
  // missing some are looked at again.
  const [pieceTick, setPieceTick] = useState(0);
  useEffect(() => onPiece(() => setPieceTick((n) => n + 1)), []);

  // A message request's photos and files wait until it is accepted: taken then, as any other.
  const strangers = useMemo(() => new Set(contacts.filter((c) => c.request).map((c) => `${CONTACT_PREFIX}${c.identity}`)), [contacts]);
  useEffect(() => {
    const own = ownRelay();
    if (!loaded) return;
    for (const m of messages) {
      if (!m.file?.from || m.file.history || m.file.size > AUTO_TAKE || tried.current.has(`${m.peer}|${m.tag}`)) continue;
      if (strangers.has(m.peer)) continue;
      // Only a file on a relay needs ours. One from where its sender chose, which would be fetched
      // straight, waits for a tap, as larger ones do, unless Tor takes it now.
      if (!takesItself(own, m.file.from)) continue;
      void take(own, m.peer, m.tag, m.file, true);
    }
  }, [loaded, relayUrl, relayToken, messages, pieceTick, strangers]);

  // Imported chats shared with a contact (lib/chat-share.ts) go and come in rounds (lib/share-rounds.ts):
  // their words at once, their files as the other phone takes them, each look at the relay driving
  // a round, here as beside the other screens (lib/receiver.ts). Through this chat's relay, its
  // contacts told as any quiet word is; what hidden chats take stays on the relay while their own
  // devices still take it, as a message's file does.
  function shareWay(own: Relay | null): ShareWay | null {
    const chats = sharedChats.current;
    if (!chats || !e2e) return null;
    return {
      chats,
      own,
      send: (identity, rounds) => sendToContact(relayTarget(), identity, '', { more: { rounds } }).then(() => undefined),
      stopped: () => sharesClosed.current,
      leave: hiddenKey ? (placeLinked() ?? false) : undefined,
    };
  }
  const shareDrive = useRef((_own: Relay | null) => undefined as void);
  shareDrive.current = (own) => {
    const way = shareWay(own);
    if (way) driveShares(way);
  };
  useEffect(() => {
    sharesClosed.current = false;
    return () => {
      sharesClosed.current = true;
    };
  }, []);

  // Chats a contact shared are kept at once, whatever their size, among this place's imported
  // chats, their files coming after: from a contact taken, not a message request. One kept by
  // nothing yet, as one that came to an Erevos from before, is noted for the next round.
  useEffect(() => {
    const chats = sharedChats.current;
    if (!loaded || !archive || !chats) return;
    const accepted = new Set(contacts.filter((c) => !c.request).map((c) => `${CONTACT_PREFIX}${c.identity}`));
    const noted: Promise<void>[] = [];
    for (const m of messages) {
      if (!m.file?.history || !m.file.from || m.mine || !accepted.has(m.peer) || tried.current.has(`${m.peer}|${m.tag}`)) continue;
      tried.current.add(`${m.peer}|${m.tag}`);
      noted.push(packCame(chats, m.peer.slice(CONTACT_PREFIX.length), m.tag).catch(() => undefined));
    }
    if (noted.length > 0) void Promise.all(noted).then(() => shareDrive.current(ownRelay()));
  }, [loaded, archive, relayUrl, relayToken, messages, contacts]);

  // How far the shares are, on the lines of the messages they went or came in ('Sharing, 40%',
  // 'Files: 3 of 10'), read again a moment after they change; and what changed shown: chats kept,
  // files whole, shares ended.
  const [shareShown, setShareShown] = useState<Record<string, string>>({});
  const [filesTick, setFilesTick] = useState(0);
  const shareTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const place = sharedChats.current?.pieces;
    if (!loaded || !place) return;
    let on = true;
    // A file came whole since: the photos not shown yet are read again.
    let whole = false;
    const read = () => {
      shareTimer.current = null;
      if (whole) setFilesTick((n) => n + 1);
      whole = false;
      void shareLines(place).then((lines) => {
        if (on) setShareShown((now) => (JSON.stringify(now) === JSON.stringify(lines) ? now : lines));
      });
    };
    read();
    const off = onShares((change) => {
      if (change.holder !== place.holder || change.space !== place.space) return;
      const { peer, tag, file, taking: far } = change;
      if (peer && tag && far) {
        if (far === 'failed') {
          buzzFailed();
          tellSharer(peer.slice(CONTACT_PREFIX.length), tag, true);
        }
        setTaking((now) => ({ ...now, [`${peer}|${tag}`]: far }));
        return;
      }
      if (peer && tag) {
        const key = `${peer}|${tag}`;
        if (file) {
          // Kept: its chats among the imported ones, the file itself no longer on the relay.
          setMessages((list) => list.map((m) => (m.peer === peer && m.tag === tag ? { ...m, file } : m)));
          setTaking(({ [key]: _done, ...rest }) => rest);
        } else setTaking((now) => ({ ...now, [key]: 'gone' }));
      }
      if (change.chats) void archive?.reload().then(() => on && setArchiveTick((n) => n + 1), () => undefined);
      else if (peer && !tag) whole = true;
      if (!shareTimer.current) shareTimer.current = setTimeout(read, 1000);
    });
    return () => {
      on = false;
      off();
      if (shareTimer.current) clearTimeout(shareTimer.current);
      shareTimer.current = null;
    };
  }, [loaded, archive]);

  // Our share still going with a message, by its line: stopped once the owner says so, its chunks
  // taken off the relay, and the contact's Erevos deletes what came of it.
  async function stopSharing(message: Message) {
    const place = sharedChats.current?.pieces;
    const identity = message.peer.slice(CONTACT_PREFIX.length);
    const now = place ? await sharingNow(place, identity, message.tag) : null;
    if (!now) return;
    const name = label(message.peer, contacts);
    if (!(await choose(t('Stop sharing'), t('{name} gets no more of it, and their Erevos deletes what came of it.', { name }), t('Cancel'), t('Stop sharing')))) return;
    const way = shareWay(ownRelay());
    if (way) await stopShare(way, now.s).catch((error) => setNote(errorText(error)));
  }

  // What the account's other devices changed in the history while the chat is open (lib/devices.ts):
  // messages brought over or written on another of them, marks raised there, messages deleted there.
  // Hidden chats hear only their own devices.
  useEffect(() => {
    const where = hiddenKey ? { space: currentSpace().space, pocket } : null;
    return onLinked(({ gone }) => {
      const kept = history.current;
      if (!kept) return;
      const now = kept.messages();
      const byTag = new Map(now.filter((m) => m.tag).map((m) => [`${m.peer}|${m.tag}`, m]));
      setMessages((list) => {
        const left = list.filter((m) => !gone.some((g) => g.peer === m.peer && (!g.tag || g.tag === m.tag)));
        const shown = new Set(left.map((m) => `${m.peer}|${m.tag}`));
        const marked = left.map((m) => {
          const there = m.tag ? byTag.get(`${m.peer}|${m.tag}`) : undefined;
          if (!there) return m;
          // What was done to it on another device, or through one: reactions, a pin, votes, a star, new words, paid.
          const done = {
            myReaction: there.myReaction,
            theirReaction: there.theirReaction,
            pinned: there.pinned,
            starred: there.starred,
            myVote: there.myVote,
            theirVote: there.theirVote,
            paid: there.paid,
            text: there.text,
            edited: there.edited,
            preview: there.preview,
          };
          const changed = (Object.keys(done) as (keyof typeof done)[]).some((key) => JSON.stringify(m[key]) !== JSON.stringify(done[key]));
          const next = changed ? { ...m, ...done } : m;
          if ((there.mark ?? 0) <= next.mark) return next;
          return { ...next, mark: there.mark ?? 0, until: next.until || (there.until ?? 0), lasts: next.until ? next.lasts : (there.lasts ?? 0) };
        });
        const added = now
          .filter((m) => m.peer.startsWith(CONTACT_PREFIX) && m.tag && !shown.has(`${m.peer}|${m.tag}`))
          .map((m) => ({ ...m, until: m.until ?? 0, lasts: m.lasts ?? 0, mark: m.mark ?? 0, id: nextId.current++ }));
        return added.length > 0 ? [...marked, ...added].sort((a, b) => a.at - b.at) : marked;
      });
    }, where);
  }, [hiddenKey, pocket]);

  useEffect(() => {
    loadPhotoQuality().then(setQuality, () => undefined);
  }, []);

  function chooseQuality(next: PhotoQuality) {
    setQuality(next);
    savePhotoQuality(next).catch((error) => setNote(errorText(error)));
  }

  type Picked = { name: string; mime: string; source: Source; w?: number; h?: number; sticker?: true; hidden?: true; once?: true; tb?: string; uri?: string; close?: () => void };

  // Photos sent together (lib/albums.ts), one after the other: what is asked and set once for all of
  // them (when they go, how long they last, what they answer, whether they wait), and, once one of
  // them is on its way, by which tag the first is (`tag`). `stopped`: the rest do not go.
  type Together = { al?: string; later?: number | null; lasts?: number; parts?: Parts; waits?: true; tag?: string; stopped?: true; goes?: GoesHandle; words?: GoesHandle };

  async function sendPhotos(photos: ChosenPhoto[], words: string, how: { hidden?: true; once?: true } = {}, to = selectedContact) {
    const plain = !how.hidden && !how.once;
    const together: Together = plain && (photos.length > 1 || words) ? { al: toHex(randomBytes(8)) } : {};
    let left = photos.length;
    // All of them show at once, with the words, though they go one after the other; not those for later.
    const answers = to && !how.hidden && !how.once ? answering(to) : {};
    const shown = to && laterNow() === null ? photos.map((photo, i) => goesIn(to, { name: '', mime: photo.mime, kind: 'photo', w: photo.w, h: photo.h, ...how, ...together }, photo.uri, i === 0 ? answers : {})) : [];
    if (shown.length > 0 && words) together.words = startGoing(takes, { chat: to!, tag: newTag(), text: words, re: shown[0].goes.tag });
    try {
      for (const [i, photo] of photos.entries()) {
        left--;
        if (together.stopped) break;
        together.goes = shown[i];
        await sendAttachment(
          'photo',
          async () => {
            const made = await readyChosen(photo, quality);
            return { name: made.name, mime: made.mime, source: bytesSource(made.bytes), w: made.w, h: made.h, ...how, ...(plain && made.tb ? { tb: made.tb } : {}) };
          },
          to,
          false,
          together,
        );
        shown[i]?.end();
        photo.drop();
      }
    } finally {
      for (const one of shown) one.end();
      for (const photo of photos) photo.drop();
    }
    together.words?.end();
    if (together.stopped && left > 0) setNote(plural(left + 1, 'One photo was not sent.', '{n} photos were not sent.'));
    if (!words) return;
    // The words answer the first photo, which shows them under it. With none of them on its way,
    // they are back in the field, not sent alone.
    if (!together.tag || !to) {
      if (!draft.text().trim()) draft.set(words);
      return;
    }
    const later = together.later ?? null;
    if (later !== null) await schedule(to, later, { text: words, lasts: together.lasts, under: together.tag });
    else await send(together.lasts ?? 0, false, { text: words, under: together.tag }, to);
  }

  // Shows a photo or file on its way in a chat, until what went or waits does (addMessage). Nothing of
  // it is kept yet.
  function goesIn(chat: string, meta: Omit<FileMeta, 'size'>, uri: string | undefined, parts: Parts, size = 0): GoesHandle {
    const tag = newTag();
    return startGoing(takes, { chat, tag, file: goesFile(meta, tag, size), ...(uri ? { uri } : {}), ...(parts.re ? { re: parts.re } : {}) });
  }

  // Sends a photo or file to the contact picked, or to `to` when it is `forwarded` there: its chunks
  // to our relay, then, end-to-end encrypted, where they are and their key. Kept here as it went.
  // If any of it cannot go, nothing is kept. A sticker made from a photo goes as a photo, marked.
  async function sendAttachment(kind: FileKind, get: (most: number) => Promise<Picked | null>, to = selectedContact, forwarded = false, together?: Together) {
    const peer = to;
    // Until this one is on its way, those after it do not go.
    const went = (tag: string) => {
      if (!together) return;
      together.tag ??= tag;
      together.words?.change({ re: together.tag });
      delete together.stopped;
    };
    if (together) together.stopped = true;
    const target = relayTarget();
    const own = ownRelay();
    // With no relay between the two, a photo goes in pieces through Nostr and any other file to a
    // file server, when the contact reads on Nostr (lib/nostr-send-files.ts).
    const toNostr = peer && e2e && (!target || !own || !ownQueue?.senderHex || !e2e.queueOf(peer.slice(CONTACT_PREFIX.length))?.sender) ? e2e.nostrPlace(peer.slice(CONTACT_PREFIX.length)) : null;
    if (!peer || ((!target || !own) && !toNostr)) {
      setNote(t('Photos and files go to contacts through the server. Type its address in Server, and pick a contact.'));
      return;
    }
    if (!(await devicesBeforeSend(peer))) return;
    if (!(await ipBeforeSend(peer))) return;
    if (!e2e) {
      setNote(notOpen());
      return;
    }
    // How large it may be: less from a free place on the server (lib/file-most.ts).
    const most = await fileMostFrom(own);
    let picked: Picked | null;
    try {
      picked = await get(most);
    } catch (error) {
      setNote(
        error instanceof TooLargeError
          ? tooLargeToSend(most)
          : error instanceof NoCameraError
            ? error.message
            : t('Cannot open it. {error}', { error: errorText(error) }),
      );
      return;
    }
    if (!picked) return;
    const what = kind === 'photo' ? 'photo' : 'file';
    const meta: Omit<FileMeta, 'size'> = {
      name: picked.name,
      mime: picked.mime,
      kind,
      ...(picked.w && picked.h ? { w: picked.w, h: picked.h } : {}),
      ...(picked.sticker ? { sticker: true as const } : picked.hidden ? { hidden: true as const, ...(picked.once ? { once: true as const } : {}) } : picked.once ? { once: true as const } : {}),
      // A photo's small preview, which their chat shows blurred until the photo is there.
      ...(picked.tb ? { tb: picked.tb } : {}),
      ...(together?.al ? { al: together.al } : {}),
    };
    // Picked to go later (laterNow): kept here, and handed to the relay for then.
    const again = together?.later !== undefined;
    const later = forwarded ? null : again ? together!.later! : takeLaterFor();
    if (!forwarded && !again && laterNow() !== null && later === null) {
      picked.close?.();
      return;
    }
    // The stopwatch's time goes with it, now or later, and the stopwatch is off again.
    const lasts = forwarded ? 0 : (together?.lasts ?? takeVanish());
    const answers: Parts = forwarded ? { forwarded } : (together?.parts ?? answering(peer));
    if (together) Object.assign(together, { later, lasts, parts: {} });
    if (later !== null) {
      try {
        if (picked.source.size > most) throw new TooLargeError();
        const ref = await keepFile(picked.source, meta, (done, count) => {
          if (count > 1) {
            const percent = Math.floor((done / count) * 100);
            setNote(what === 'photo' ? t('Encrypting the photo, {percent}%', { percent }) : t('Encrypting the file, {percent}%', { percent }));
          }
        });
        const kept = await schedule(peer, later, { file: ref, lasts, answers });
        if (kept) went(kept);
      } catch (error) {
        setNote(error instanceof TooLargeError ? tooLargeToSend(most) : t('Not scheduled. {reason}', { reason: errorText(error) }));
      } finally {
        picked.close?.();
      }
      return;
    }
    let kept: FileRef | null = null;
    let offer: FileOffer | null = null;
    const parts: Parts = answers;
    const identity = peer.slice(CONTACT_PREFIX.length);
    // Shown from now, if it is not since it was picked with others, and until it went or waits.
    const goes = together?.goes ?? goesIn(peer, meta, picked.uri, parts, picked.source.size);
    const sealedAs = goes.goes.tag;
    // How far it came, for the line that says why it waits (lib/waiting-why.ts).
    const step: Step = { file: { done: 0, count: 0 } };
    // Notes how the file went, in the log for testing (lib/debug-log.ts noteFile).
    let going: ReturnType<typeof noteFile> | null = null;
    try {
      if (picked.source.size > most) throw new TooLargeError();
      setNote(picked.sticker ? t('Sending the sticker…') : what === 'photo' ? t('Sending the photo…') : t('Sending the file…'));
      const progress = (done: number, count: number) => {
        step.file = { done, count };
        goes.far(done, count);
        if (count > 1) {
          const percent = Math.floor((done / count) * 100);
          // Through the server each piece is encrypted as it goes; through Nostr it was before (keepFile).
          if (toNostr) setNote(what === 'photo' ? t('Sending the photo, {percent}%', { percent }) : t('Sending the file, {percent}%', { percent }));
          else setNote(what === 'photo' ? t('Encrypting and sending the photo, {percent}%', { percent }) : t('Encrypting and sending the file, {percent}%', { percent }));
        }
      };
      let sent: { ref: FileRef; offer: FileOffer };
      let wentStraight = false;
      const goingSince = Date.now();
      const goingPlace = notePlace();
      going = noteFile('erevos', 'up', picked.source.size, !hiddenKey);
      if (toNostr) {
        const torChat = isTorChat(peer);
        if (!nostrReady(torChat)) throw new RelayUnreachableError(t('Tor is not ready.'), 'tor');
        if (!goesInPieces(meta, picked.source.size) && picked.source.size > NOSTR_FILE_LIMIT) throw new NostrFileTooLargeError();
        // Through Nostr it is encrypted whole first, then goes: each with its own count (#145 Θ3).
        const ref = await keepFile(picked.source, meta, (done, count) => {
          if (count > 1) {
            const percent = Math.floor((done / count) * 100);
            setNote(what === 'photo' ? t('Encrypting the photo, {percent}%', { percent }) : t('Encrypting the file, {percent}%', { percent }));
          }
        });
        try {
          sent = { ref, offer: await offerOnNostr(refSource(ref), meta, toNostr, progress, torChat) };
        } catch (failed) {
          await deleteChunks(ref.id, ref.count).catch(() => undefined);
          throw failed;
        }
      } else if (!meta.once && canStraight(identity, picked.source.size, !!hiddenKey)) {
        // Both in SPEED with Erevos open: straight to their phone first, else through the server,
        // which their phone then takes from where it stopped (lib/straight-files.ts).
        const ref = await keepFile(picked.source, meta, (done, count) => {
          if (count > 1) {
            const percent = Math.floor((done / count) * 100);
            setNote(what === 'photo' ? t('Encrypting the photo, {percent}%', { percent }) : t('Encrypting the file, {percent}%', { percent }));
          }
        });
        kept = ref;
        const { offer: straight, str } = await giveStraight(identity, ref, (done, count) => {
          const percent = Math.floor((done / count) * 100);
          goes.far(done, count);
          setNote(what === 'photo' ? t('Sending the photo straight to their phone, {percent}%', { percent }) : t('Sending the file straight to their phone, {percent}%', { percent }));
        }, !!hiddenKey);
        wentStraight = !!straight;
        sent = { ref, offer: straight ?? { ...(await uploadFile(torOwn(own!, to), ref, progress)), ...(str ? { str } : {}) } };
      } else sent = await sendFile(torOwn(own!, to), picked.source, meta, progress);
      kept = sent.ref;
      offer = sent.offer;
      // How long it took to be on the server, or on their phone, for the log for testing.
      if (!toNostr) measuredLog('file', `up-${wentStraight ? 'straight' : sizeKind(sent.ref)}`, Date.now() - goingSince, goingPlace);
      going('ok', { way: toNostr ? 'nostr' : wentStraight ? 'straight' : 'server' });
      delete step.file;
      const sealed = await e2e.sealFile(identity, sent.offer, ownQueue?.senderHex ?? '', { lasts, at: here(), re: parts.re, forwarded, tag: sealedAs });
      // In hidden chats, owed to their phone should it take it only later.
      // One that went straight is named straight too, where a link carries messages.
      const way = await handOver(e2e, target, identity, sealed, [sealed.packet], 'message', false, !!hiddenKey, false, wentStraight);
      addMessage(peer, '', true, sealed.tag, sealed.timer, undefined, sent.ref, 0, Date.now(), { ...parts, ...wayParts(way) }, false, goes);
      waitingGoes(peer, way);
      went(sealed.tag);
      setReplying(null);
      kept = null;
      // Writing to a message request accepts it.
      setContacts(e2e.contacts());
      setNote(
        wentStraight
          ? picked.sticker ? t('Sticker sent straight to their phone, end-to-end encrypted.') : what === 'photo' ? t('Photo sent straight to their phone, end-to-end encrypted.') : t('File sent straight to their phone, end-to-end encrypted.')
          : picked.sticker
          ? toNostr ? t('Sticker sent through Nostr, end-to-end encrypted.') : t('Sticker sent through the server, end-to-end encrypted.')
          : kind === 'photo'
            ? toNostr ? t('Photo sent through Nostr, end-to-end encrypted.') : t('Photo sent through the server, end-to-end encrypted.')
            : toNostr
              ? t('File sent through Nostr, end-to-end encrypted.')
              : sent.ref.size > OLD_MOST
                ? t('File sent through the server, end-to-end encrypted. If their Erevos is older and does not take files over 100 MB, they see a line that asks them to update.')
                : t('File sent through the server, end-to-end encrypted.'),
      );
    } catch (error) {
      going?.('failed', undefined, error);
      if (error instanceof OwedError && kept && offer) {
        const [chats, given] = [e2e, offer];
        addMessage(peer, '', true, sealedAs, lasts || timerOf(peer), undefined, kept, 0, Date.now(), parts, false, goes);
        setReplying(null);
        owed.current.add(identity, sealedAs, async () => {
          const sealed = await chats.sealFile(identity, given, ownQueue?.senderHex ?? '', { lasts, at: here(), re: parts.re, forwarded, tag: sealedAs });
          return { sealed, packets: [sealed.packet] };
        });
        setNote(owedNote(peer, error));
        went(sealedAs);
        return;
      }
      if (kept) await deleteChunks(kept.id, kept.count).catch(() => undefined);
      if (!canWait(error)) {
        setNote(error instanceof TooLargeError ? tooLargeToSend(most) : notSent(error));
        return;
      }
      // It waits, kept here only, and goes to the relay later (lib/waiting.ts).
      const failedAt = Date.now();
      const reason = isCut(error)
        ? t('The connection was lost while it was going.')
        : toNostr
        ? t('Photos and files go through Nostr, which cannot be reached.')
        : nearby.hasSlow() && !hiddenKey
          ? t('Photos and files go through the server, which cannot be reached, and LoRa takes only text.')
          : t('Photos and files go through the server, which cannot be reached.');
      if (!together?.waits && !(await askToWait(what, reason))) {
        setNote(t('Not sent.'));
        return;
      }
      if (together) together.waits = true;
      try {
        const ref = await keepFile(picked.source, meta, (done, count) => {
          if (count > 1) {
            const percent = Math.floor((done / count) * 100);
            setNote(what === 'photo' ? t('Encrypting the photo, {percent}%', { percent }) : t('Encrypting the file, {percent}%', { percent }));
          }
        });
        const waitsAs = newTag();
        tryFailed(waitsAs, error, step, failedAt);
        addMessage(peer, '', true, waitsAs, lasts || timerOf(peer), undefined, ref, WAITING, Date.now(), parts, false, goes);
        went(waitsAs);
        setReplying(null);
        const waits = toNostr
          ? what === 'photo' ? t('The photo waits, and goes by itself once Nostr can take it.') : t('The file waits, and goes by itself once Nostr can take it.')
          : what === 'photo' ? t('The photo waits, and goes by itself once the server can take it.') : t('The file waits, and goes by itself once the server can take it.');
        setNote(hiddenKey ? withClosedNote(waits) : waits);
      } catch (failed) {
        setNote(t('Not sent, and it could not wait. {error}', { error: errorText(failed) }));
      }
    } finally {
      goes.end();
      picked.close?.();
    }
  }

  // What is picked under "+" opens once the panel has closed.
  function afterSheet(then: () => void) {
    setAttaching(false);
    setChoosingLater(false);
    then();
  }

  // A photo from the gallery or the camera; `hidden`, blurred till tapped; `once`, to see once (lib/see-once.ts).
  // Looked at first, several together, with words (components/photos-sheet.tsx).
  function sendPhoto(from: 'photos' | 'camera', hidden = false, once = false) {
    const to = selectedContact;
    afterSheet(() =>
      void photosSheet
        .ask(from, selectedName, once ? { words: false, most: 1 } : hidden ? { words: false } : {})
        .then((chosen) => chosen && sendPhotosNow.current(chosen.photos, chosen.words, { ...(hidden || once ? { hidden: true as const } : {}), ...(once ? { once: true as const } : {}) }, to))
        .catch((error) => setNote(error instanceof NoCameraError ? error.message : t('Cannot open it. {error}', { error: errorText(error) }))),
    );
  }
  // As the chat is once the sheet closes, not as it was when it opened.
  const sendPhotosNow = useRef(sendPhotos);
  sendPhotosNow.current = sendPhotos;

  // Papers photographed, as one PDF (components/paper-scan.tsx).
  function sendScan() {
    const to = selectedContact;
    afterSheet(() =>
      void paperScan
        .ask(selectedName)
        .then((made) => made && sendAttachmentNow.current('file', async () => ({ name: made.name, mime: 'application/pdf', source: bytesSource(made.bytes) }), to))
        .catch((error) => setNote(error instanceof NoCameraError ? error.message : t('Cannot open it. {error}', { error: errorText(error) }))),
    );
  }
  const sendAttachmentNow = useRef(sendAttachment);
  sendAttachmentNow.current = sendAttachment;

  function sendPickedFile() {
    afterSheet(() =>
      void sendAttachment('file', async (most) => {
        const picked = await pickSource(most, true, mayCut() ? askVideo : undefined);
        if (!picked) return null;
        if (!(await sendsWithPlace(picked))) return null;
        const name = cleanFileName(picked.name);
        const said = cleanMime(picked.mime);
        return { name, mime: said === 'application/octet-stream' ? mimeOf(name) : said, source: picked.source, close: picked.close };
      }),
    );
  }

  // A reminder for the contact (#115): what and when, as a calendar file, which they add if they want.
  function sendReminderFor(title: string, at: number) {
    void sendAttachment('file', async () => ({ name: 'reminder.ics', mime: 'text/calendar', source: bytesSource(writeIcs(title, at, `${toHex(randomBytes(16))}@erevos`)) }));
  }

  // The contact who shared chats hears that they are being taken here, or did not come, for their
  // line (lib/share-rounds.ts takingCame); an Erevos from before takes no notice.
  function tellSharer(identity: string, tag: string, missed: boolean) {
    void sendToContact(relayTarget(), identity, '', { more: { taking: { tag, ...(missed ? { f: true as const } : {}) } } }).catch(() => undefined);
  }

  // Chats a contact shared, tapped: from a server the contact chose, without Tor, this phone's
  // internet address shows there, said first as for a file (lib/ip-warning.ts); then coming from
  // the tap on, so the line no longer asks for one (lib/share-rounds.ts says how far).
  async function takeSharedChats(way: ShareWay, message: Message, file: FileRef) {
    const peer = message.peer;
    const identity = peer.slice(CONTACT_PREFIX.length);
    const exposed = !!file.from?.url && !takesItself(way.own, file.from) && !isTorChat(peer) && !nostrOwnTor() && !netThroughTor();
    if (exposed && !(await ipGate({ network: 'Erevos', act: 'file', of: circuitOf(identity), ...ipKeep() }))) return;
    setTaking((now) => ({ ...now, [`${peer}|${message.tag}`]: '0%' }));
    void takePack(way, identity, message.tag);
    tellSharer(identity, message.tag, false);
  }

  // A photo or file tapped: taken from the relay if it is not here yet, otherwise shown on its own.
  function openFile(message: Message) {
    const file = message.file;
    if (!file) return;
    // Chats shared: theirs are kept, tried again with a tap; ours, while their files still go, can
    // stop. The file itself is not one to open.
    if (file.history) {
      const way = file.from && !message.mine ? shareWay(ownRelay()) : null;
      if (way) void takeSharedChats(way, message, file);
      else if (message.mine) void stopSharing(message);
      return;
    }
    // Ours to see or hear once is theirs (lib/see-once.ts).
    if (file.once && message.mine) {
      setNote(notYoursToSee(isHearOnce(file)));
      return;
    }
    if (file.from) {
      if (strangers.has(message.peer)) {
        setNote(t('Photos and files from someone you have not accepted wait until you accept the request.'));
        return;
      }
      const own = ownRelay();
      if (own || !onRelay(file.from)) void take(own, message.peer, message.tag, file);
      else setNote(t('Type the server address in Server first.'));
      return;
    }
    // Theirs to hear once: it plays, and goes from this phone as it ends or stops.
    if (isHearOnce(file)) {
      void playOnce(message, file);
      return;
    }
    setViewing(message);
  }

  // Plays their voice message to hear once, or stops it if it is the one playing; either way, once
  // it ends or stops, or the chat closes, it was heard, and this phone lets go of it (seenOnce).
  async function playOnce(message: Message, file: FileRef) {
    stopPlaying.current?.();
    if (playingFile === file.id) return;
    try {
      const audio = await readFile(file);
      if (!audio) {
        setNote(t('This file is not on this phone.'));
        return;
      }
      setPlayingFile(file.id);
      setPlayed(0);
      stopPlaying.current = playVoice(
        audio,
        (failed) => {
          stopPlaying.current = null;
          setPlayingFile((current) => (current === file.id ? null : current));
          // One the phone could not play was not heard: it stays, to try again.
          if (failed) setNote(t('This phone could not play it. It is still to hear once.'));
          else seenOnce(message);
        },
        (ms) => setPlayed(Math.floor(ms / 1000) * 1000),
        soundEnding(file),
      );
    } catch (error) {
      setNote(t('Cannot play it. {error}', { error: errorText(error) }));
    }
  }

  // Writes the chat out as text where the owner picks (lib/chat-export.ts), once they say so, with
  // what was imported into it from another messenger (lock/archive.ts). A hidden place's too: the
  // question says first that the file, outside Erevos, shows the chat is there.
  async function exportChat() {
    if (!selectedContact) return;
    setDetails(false);
    const them = selectedName;
    // As kept now, not as the thread drew them: all of them, whatever it shows.
    const brought = archive && selectedIdentity ? archive.linked(selectedIdentity) : [];
    if (!(await choose(t('Export this chat?'), exportAsked({ hidden: !!hiddenKey, imported: brought.length > 0 }), t('Cancel'), t('Export')))) return;
    const now = Date.now();
    try {
      const written = [...importedWritten(brought.map((m) => ({ ...m, via: SOURCE_LABELS[m.source] })), mediaText), ...messages.filter((m) => m.peer === selectedContact)];
      const where = await saveText(exportName(them, now), chatText(written, them, now));
      if (where) setNote(t('Saved in {where}. There it is outside Erevos, not encrypted.', { where }));
    } catch (error) {
      setNote(t('Not saved. {error}', { error: errorText(error) }));
    }
  }

  async function saveImported(file: FileRef, choose: boolean) {
    try {
      const where = await saveFile(file, choose);
      if (!where) return;
      setViewingImported(null);
      setNote(t('Saved in {where}. There it is outside Erevos, not encrypted.', { where }));
    } catch (error) {
      setViewingImported(null);
      setNote(t('Not saved. {error}', { error: errorText(error) }));
    }
  }

  async function saveAttachment(message: Message, choose: boolean) {
    if (!message.file) return;
    try {
      const where = await saveFile(message.file, choose);
      if (!where) return;
      setViewing(null);
      setNote(t('Saved in {where}. There it is outside Erevos, not encrypted.', { where }));
    } catch (error) {
      setViewing(null);
      setNote(t('Not saved. {error}', { error: errorText(error) }));
    }
  }

  // Nothing plays, or records, once the chat closes. Sound a closed Erevos left unsealed goes
  // when it opens.
  useEffect(() => {
    clearLeftovers();
    return () => {
      stopPlaying.current?.();
      holding.current = false;
      if (longest.current) clearTimeout(longest.current);
    };
  }, []);

  // Sets how long new messages with a contact last, and tells their phone at once. If the relay
  // cannot take that now, their phone learns it with the next message.
  // Makes this chat appear offline to them, or not. Shown again, what was held goes to them now.
  // Locks the chat on the screen with a new PIN, which stays open meanwhile.
  // Gives the chat on the screen notifications of its own, or the app's again (null).
  async function changeNotify(next: ChatNotify | null) {
    if (!e2e || !selected?.startsWith(CONTACT_PREFIX)) return;
    await e2e.setNotify(selected.slice(CONTACT_PREFIX.length), next);
    setContacts(e2e.contacts());
  }

  async function lockWithPin(pin: string) {
    if (!e2e || !selected?.startsWith(CONTACT_PREFIX)) return;
    const peer = selected;
    await e2e.setPin(peer.slice(CONTACT_PREFIX.length), await makeChatPin(pin));
    setUnlocked(peer);
    setContacts(e2e.contacts());
    setPinAsk(null);
    setNote(t('{name} is locked with a PIN now: it asks for it each time the chat opens.', { name: label(peer, shownContacts) }));
  }

  // Takes the PIN off the chat on the screen, once its PIN is typed.
  async function takePinOff(pin: string): Promise<boolean> {
    if (!e2e || !selected?.startsWith(CONTACT_PREFIX)) return true;
    const identity = selected.slice(CONTACT_PREFIX.length);
    const kept = e2e.pinOf(identity);
    if (kept && !(await opensChat(pin, kept))) return false;
    await e2e.setPin(identity, null);
    setContacts(e2e.contacts());
    setPinAsk(null);
    return true;
  }

  // Takes the PIN off the chat on the screen with the password that opens the space, its PIN forgotten.
  async function forgotPin(password: string): Promise<boolean> {
    if (!e2e || !selected?.startsWith(CONTACT_PREFIX)) return false;
    const peer = selected;
    if (!(await ownSpaceKey(currentSpace().space, password))) return false;
    await e2e.setPin(peer.slice(CONTACT_PREFIX.length), null);
    setUnlocked(peer);
    setContacts(e2e.contacts());
    setNote(t('The PIN of {name} is off.', { name: label(peer, shownContacts) }));
    return true;
  }

  // Opens the chat on the screen, locked with its PIN, once that is typed.
  async function openWithPin(pin: string): Promise<boolean> {
    if (!e2e || !selected?.startsWith(CONTACT_PREFIX)) return false;
    const peer = selected;
    const kept = e2e.pinOf(peer.slice(CONTACT_PREFIX.length));
    if (kept && !(await opensChat(pin, kept))) return false;
    setUnlocked(peer);
    return true;
  }

  // SMS when nothing else works, for one contact (lib/sms-way.ts): kept with the space's SMS state.
  async function changeSmsWay(peer: string, on: boolean) {
    const identity = peer.slice(CONTACT_PREFIX.length);
    try {
      const link = await spaceSmsLink();
      await link.refresh();
      if (!on && link.smsWay.all) {
        setNote(t('SMS is on for every contact with a number. Turn it off in Settings → Phone and SMS → SMS.'));
        return;
      }
      if (!(await link.setSmsWayFor(identity, on))) {
        setNote(t('SMS can be on for {n} contacts one by one at most. Turn it on for all in Settings → Phone and SMS → SMS.', { n: MAX_SMS_WAY }));
        return;
      }
      setSmsWay(link.smsWay);
      setNote(
        on
          ? t("When nothing else can take a text to {name}, it goes by SMS, end-to-end encrypted. Each SMS costs what your plan says, and the phone company sees that you wrote to their number, and when.", { name: label(peer, shownContacts) })
          : t('Messages to {name} no longer go by SMS.', { name: label(peer, shownContacts) }),
      );
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // Whether the chat goes only through Tor (lib/tor-chats.ts): its files too, whatever the space's way.
  function isTorChat(peer: string): boolean {
    const identity = peer.startsWith(CONTACT_PREFIX) ? peer.slice(CONTACT_PREFIX.length) : '';
    return !!identity && contacts.some((c) => c.identity === identity && c.tor === true);
  }

  // Our relay as a chat's files go through it: on that chat's own circuits through Tor when it goes only through Tor.
  function torOwn(own: Relay, peer: string): Relay {
    return isTorChat(peer) ? { ...own, torChat: circuitOf(peer.slice(CONTACT_PREFIX.length)) } : own;
  }

  // Their account linked or unlinked a device since this phone last took it in (#187, his card «Και
  // στο Erevos»): asked once, before what is sent or a call. Send anyway takes it in, so it is not
  // asked again until their devices change again; Verify first opens the chat's safety number.
  function devicesBeforeSend(peer: string): Promise<boolean> {
    const at = e2e && peer.startsWith(CONTACT_PREFIX) ? e2e.devicesNew(peer.slice(CONTACT_PREFIX.length)) : 0;
    if (!at || !e2e) return Promise.resolve(true);
    const identity = peer.slice(CONTACT_PREFIX.length);
    const name = label(peer, shownContacts);
    return new Promise<boolean>((resolve) => {
      ask(t('Are you sure?'), devicesTold(name, at), [
        { text: t('Cancel'), style: 'cancel', onPress: () => resolve(false) },
        {
          text: t('Verify first'),
          onPress: () => {
            resolve(false);
            if (selectedContact === peer) verifySelected();
          },
        },
        {
          text: t('Send anyway'),
          onPress: () => {
            void e2e.seeDevices(identity).then(() => setContacts(e2e.contacts()), () => undefined);
            resolve(true);
          },
        },
      ]);
    });
  }

  // Before the first of what is sent to a chat that can go without Tor, it is said once, for that
  // chat, that this phone's internet address can be seen, offering Tor for the chat (lib/ip-warning.ts).
  function ipBeforeSend(peer: string): Promise<boolean> {
    if (!peer.startsWith(CONTACT_PREFIX) || isTorChat(peer) || throughTor()) return Promise.resolve(true);
    return ipGate({ network: 'Erevos', act: 'send', of: circuitOf(peer.slice(CONTACT_PREFIX.length)), ...ipKeep() }, { label: t('Through Tor for this chat'), run: () => changeTor(peer, true) });
  }

  // Where the hidden chats keep that a warning was said: in their own data, never the space's,
  // which would name their contacts to the space's password (lib/ip-warning.ts IpKeep).
  function ipKeep(): { keep?: IpKeep } {
    return hiddenKey ? { keep: { space: currentSpace().space, pocket, key: hiddenKey } } : {};
  }

  // The chat goes only through Tor, on circuits of its own, whatever the space's way (lib/tor-chats.ts).
  async function changeTor(peer: string, on: boolean) {
    if (!e2e) return;
    try {
      await e2e.setTor(peer.slice(CONTACT_PREFIX.length), on);
      setContacts(e2e.contacts());
      setNote(on ? t('Messages and files with {name} now go only through Tor. They wait while Tor starts.', { name: label(peer, shownContacts) }) : t('Messages with {name} go as the space’s Tor setting says.', { name: label(peer, shownContacts) }));
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // What goes to the contact goes over LoRa too, with the server's copy, while a radio is linked (lib/nearby.ts alsoSlow).
  async function changeLora(peer: string, on: boolean) {
    if (!e2e) return;
    try {
      await e2e.setLora(peer.slice(CONTACT_PREFIX.length), on);
      setContacts(e2e.contacts());
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // The voice this chat's voice messages go with (lib/voice-change.ts), or the voice as it is.
  async function changeVoice(peer: string, voice: VoiceKind | null) {
    if (!e2e) return;
    try {
      await e2e.setVoice(peer.slice(CONTACT_PREFIX.length), voice);
      setContacts(e2e.contacts());
    } catch (error) {
      setNote(errorText(error));
    }
  }

  async function changeHidden(peer: string, hide: boolean) {
    if (!e2e) return;
    const identity = peer.slice(CONTACT_PREFIX.length);
    try {
      await e2e.setHidden(identity, hide);
      setContacts(e2e.contacts());
    } catch (error) {
      setNote(errorText(error));
      return;
    }
    if (hide) {
      setNote(t('You appear offline to {name}. They see that messages came and were read once you write to them.', { name: label(peer, shownContacts) }));
      return;
    }
    const target = relayTarget();
    try {
      if (!target) throw new Error(t('Type the server address in Server first.'));
      await sendToContact(target, identity, '', { on: showsNow() ? ONLINE : 0 });
      setNote(t('{name} sees again when you are online, and which messages you read.', { name: label(peer, shownContacts) }));
    } catch {
      setNote(t('{name} sees again when you are online. What you read is told with your next message.', { name: label(peer, shownContacts) }));
    }
  }

  async function changeAvatar(peer: string, avatar: Avatar | null) {
    if (!e2e) return;
    try {
      await e2e.setAvatar(peer.slice(CONTACT_PREFIX.length), avatar);
      setContacts(e2e.contacts());
    } catch (error) {
      setNote(errorText(error));
    }
  }

  /** Gives a contact a photo as their picture, from the phone's photos or its camera. */
  async function choosePhoto(peer: string, from: 'photos' | 'camera') {
    try {
      const bytes = await pickAvatar(from);
      if (!bytes) return;
      const ref = await savePhoto(bytes);
      await changeAvatar(peer, { kind: 'photo', ...ref });
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // What the Agenda here holds of a chat that moved goes along with it: nothing of it stays.
  // False when it could not, tried twice: its owner is told, as it would show in an Agenda it should not.
  async function moveAgenda(peer: string, to: NotesAt['place'], there: History): Promise<boolean> {
    const from = notesAt?.place ?? { holder: 'space' as const, ...currentSpace() };
    const go = () => moveAppointed(from, to, peer, appointedIn(there.messages().filter((m) => m.peer === peer && m.poll?.w)));
    return go().catch(go).then(() => true, () => false);
  }

  // Moves a contact's chat into the space's hidden chats, which open with `pin` (or start with it,
  // new, when `fresh`): the contact, its messages and its look go there, sealed with their key, and
  // nothing of it stays here (lock/move-chat.ts). Their phone is told at once to write to the
  // hidden chats' relay queue from now on; what it sends before it hears that may not come.
  async function moveToHidden(peer: string, pin: string, fresh: number | null) {
    if (!e2e || !history.current || moving) return;
    if (lock.only === 'hidden') return passwordFirst();
    if (!hiddenKey && linkedRole() === 'linked') {
      setMoveNote(t("This chat is the phone's: move it into hidden chats there."));
      return;
    }
    const identity = peer.slice(CONTACT_PREFIX.length);
    if (pin.length < MIN_PIN) {
      setMoveNote(t('The PIN needs {n} characters at least.', { n: MIN_PIN }));
      return;
    }
    setMoving(true);
    setMoveNote('');
    // The place's chats, held from their receiver while the chat moves into them.
    let release: (() => void) | null = null;
    try {
      const { space } = currentSpace();
      const place = fresh !== null ? { key: await setHiddenPassword(space, fresh, pin, null), pocket: fresh } : await openHidden(space, pin);
      if (!place) {
        setMoveNote(t('Wrong PIN.'));
        return;
      }
      const { key, pocket } = place;
      // Hidden chats linked to a phone have its chats only: a chat moves into them there.
      if ((await loadDevicesData(space, key, hiddenHolder(pocket)).catch(() => null))?.primary) {
        throw new Error(t("These hidden chats are linked to a phone: move the chat into them there."));
      }
      // Hidden chats reach the relay as the space does until they are given their own settings.
      const data = await loadHiddenData(space, pocket, key);
      const settings = data.url.trim()
        ? { url: data.url, token: data.token, via: data.via, viaToken: data.viaToken }
        : { url: relayUrl, token: relayToken, via: viaUrl, viaToken };
      const target = relayFor(settings.url, settings.token, settings.via, settings.viaToken);
      if (!target) throw new Error(t('Type the server address in Server first.'));
      let queue = data.ownQueue;
      if (!queue) {
        const ids = await createQueue(target);
        queue = { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
      }
      await updateHiddenData(space, pocket, key, { ...settings, ownQueue: queue });
      // The same chats the place's receiver reads while they receive closed (lib/place-chats.ts),
      // with when their queue was made, before the tell below says it.
      release = await holdPlace(space, pocket);
      const { e2e: hiddenChats, history: hiddenHistory } = await placeChats(space, pocket, key);
      checkMove(identity, e2e, hiddenChats);
      // #213: the place has this same chat already (it came back, and was added again): the two become one.
      if (hiddenChats.record(identity) && !(await choose(t('Make them one chat?'), t('There is a chat with them there already. Moved, the two become one, with the messages of both, and it may take a message each way before they reach you again.'), t('Cancel'), t('Make one')))) return;
      // A contact who knows about devices is told first, by the space's chat, as the hidden chats
      // will say it to one who knows them by the space's identity: nothing of devices. Their devices
      // then stop writing to this account's, and to this account themselves, though their phone is
      // off (docs/multi-device.md).
      const sends = relayTarget();
      if (sends && e2e.record(identity)?.dv !== undefined) {
        await sendToContact(sends, identity, '', { leaving: true })
          .then(() => sendCopies(e2e, sends))
          .catch(() => undefined);
      }
      // Its imported chats go along, into the place's own.
      const hiddenArchive = await Archive.open(hiddenHolder(pocket), space, key);
      await moveChat(identity, { e2e, history: history.current, archive }, { e2e: hiddenChats, history: hiddenHistory, archive: hiddenArchive });
      const along = await moveAgenda(peer, { holder: hiddenHolder(pocket), space, key }, hiddenHistory);
      await dropChat(chatListPlace, identity).catch(() => undefined);
      // #213: the groups they are in here suggest them as a contact no more, nor say they were one.
      await (placeGroups ? placeGroups.groups() : spaceGroups()).then((groups) => groups.quietEverywhere(identity)).catch(() => undefined);
      setMessages((list) => list.filter((m) => m.peer !== peer));
      setContacts(e2e.contacts());
      setPinDraft('');
      setStartingNew(false);
      setNewPocket(null);
      setOpened(null);
      setDetails(false);
      setSelected(null);
      // Where to write from now on, said from the hidden chats.
      try {
        const where = { relay: settings.url.trim(), relayKey: settings.url.trim() === relayUrl.trim() ? ownRelayKey : '' };
        const sealed = await hiddenChats.seal(identity, '', queue.senderHex, { at: where });
        await sendSealed(target, sealed, [sealed.packet], 'quiet', () => hiddenChats.firstSent(identity));
        setNote(t('Moved to the hidden chats. Type their PIN in the search on the home screen to open them.'));
      } catch {
        setNote(t('Moved to the hidden chats. Their phone learns where to write when you next write to them from there.'));
      }
      if (!along) setNote(t('The chat moved, but its appointments stay in the Agenda here: delete them there.'));
      if (initial) leaveChat();
    } catch (error) {
      setMoveNote(
        error instanceof SamePasswordError
          ? t('Use another PIN: this one opens Erevos, or other hidden chats.')
          : error instanceof LockedOutError
            ? lockedOutMessage(error.until)
            : t('Not moved. {error}', { error: errorText(error) }),
      );
    } finally {
      release?.();
      setMoving(false);
    }
  }

  // Moves a chat of these hidden chats back among the space's chats: the move into them, the other way.
  async function moveToSpace(peer: string) {
    if (!e2e || !history.current || !hiddenKey || moving) return;
    // The space is still locked: whether it has them already is not said, nor anything put in it.
    if (lock.only === 'hidden') return passwordFirst();
    if (placeLinked()?.role() === 'linked') {
      setMoveNote(t("This chat is the phone's: move it out of the hidden chats there."));
      return;
    }
    const identity = peer.slice(CONTACT_PREFIX.length);
    setMoving(true);
    setMoveNote('');
    try {
      const data = await loadCurrentSpaceData();
      const target = relayFor(data.url, data.token, data.via, data.viaToken);
      if (!target || !data.ownQueue) throw new Error(t("The space's chats have no server queue yet: create it under Server there first."));
      const space = await spaceChats();
      checkMove(identity, e2e, space.e2e);
      // #213: the space has this same chat already (added again while it was hidden): the two become one.
      if (space.e2e.record(identity) && !(await choose(t('Make them one chat?'), t('There is a chat with them there already. Moved, the two become one, with the messages of both, and it may take a message each way before they reach you again.'), t('Cancel'), t('Make one')))) return;
      // A contact who knows about devices is told first, as the move into hidden chats tells them:
      // nothing of devices, as the space's chat will say it to one who knows it by this identity.
      const sends = relayTarget();
      if (sends && e2e.record(identity)?.dv !== undefined) {
        await sendToContact(sends, identity, '', { leaving: true })
          .then(() => sendCopies(e2e, sends))
          .catch(() => undefined);
      }
      const here = currentSpace();
      const spaceArchive = await Archive.open('space', here.space, here.key);
      await moveChat(identity, { e2e, history: history.current, archive }, { e2e: space.e2e, history: space.history, archive: spaceArchive });
      const along = await moveAgenda(peer, { holder: 'space', ...here }, space.history);
      await dropChat(chatListPlace, identity).catch(() => undefined);
      setMessages((list) => list.filter((m) => m.peer !== peer));
      setContacts(e2e.contacts());
      setOpened(null);
      setDetails(false);
      setSelected(null);
      // Where to write from now on, said from the space's chats.
      try {
        const key = await relayKey(target).catch(() => null);
        const sealed = await space.e2e.seal(identity, '', data.ownQueue.senderHex, { at: { relay: data.url.trim(), relayKey: key ? toBase64Url(key) : '' } });
        await sendSealed(target, sealed, [sealed.packet], 'quiet', () => space.e2e.firstSent(identity));
        setNote(t('Moved back to your chats.'));
      } catch {
        setNote(t('Moved back to your chats. Their phone learns where to write when you next write to them from there.'));
      }
      if (!along) setNote(t('The chat moved, but its appointments stay in the Agenda here: delete them there.'));
    } catch (error) {
      setMoveNote(t('Not moved. {error}', { error: errorText(error) }));
    } finally {
      setMoving(false);
    }
  }

  // Moves a contact's chat into another space, the one `password` opens, as into hidden chats: the
  // contact, its messages, its look and its imported chats go there, sealed with that space's key,
  // and nothing of it stays here (lock/move-chat.ts). That space is not opened: its key serves the
  // move only and is let go of after. The password is tried as the search tries it (lock/hidden.ts
  // searchOpens): every space and PIN, in the same time whatever it is, its wrong tries counted with
  // the search's, so the row says nothing of whether another space exists. Their phone is told at
  // once, from that space's relay queue, to write there from now on.
  async function moveToOtherSpace(peer: string, password: string, shareRelay = false) {
    if (!e2e || !history.current || hiddenKey || moving) return;
    if (linkedRole() === 'linked') {
      setMoveNote(t("This chat is the phone's: move it to another space there."));
      return;
    }
    const identity = peer.slice(CONTACT_PREFIX.length);
    setMoving(true);
    setMoveNote('');
    try {
      const here = currentSpace();
      const found = await searchOpens(here.space, password, false);
      const other = found && 'space' in found ? found.space : null;
      if (!other) {
        setMoveNote(t('Wrong password'));
        return;
      }
      // A space linked to a phone has that phone's chats only: a chat moves into it there.
      if ((await loadDevicesData(other.space, other.key).catch(() => null))?.primary) {
        throw new Error(t('That space is linked to a phone: move the chat into it there.'));
      }
      const data = await loadSpaceData(other.space, other.key);
      const theirs = await E2E.open('space', other.space, other.key);
      checkMove(identity, e2e, theirs);
      // That space's own relay; with none yet, this space's, once the owner says so with a second
      // tap (relayOffer): kept as that space's from then on, as hidden chats keep the space's, though
      // the relay can then tell the two spaces are one phone's.
      let settings = { url: data.url, token: data.token, via: data.via, viaToken: data.viaToken };
      if (!settings.url.trim()) {
        if (!relayUrl.trim()) throw new Error(t('Neither space has a server yet: set one under Server in that space first.'));
        if (!shareRelay) {
          setRelayOffer(true);
          return;
        }
        settings = { url: relayUrl, token: relayToken, via: viaUrl, viaToken };
      }
      const target = relayFor(settings.url, settings.token, settings.via, settings.viaToken);
      if (!target) throw new Error(t('Type the server address in Server first.'));
      // Its queue there, made now when it has none yet, or when it takes this space's relay.
      let queue = settings.url === data.url ? data.ownQueue : null;
      if (!queue) {
        const ids = await createQueue(target);
        queue = { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
      }
      await updateSpaceData(other.space, other.key, { ...settings, ownQueue: queue });
      // A contact who knows about devices is told first, as a move into hidden chats tells them:
      // the other space's chat says nothing of devices to one who knows it by this identity.
      const sends = relayTarget();
      if (sends && e2e.record(identity)?.dv !== undefined) {
        await sendToContact(sends, identity, '', { leaving: true })
          .then(() => sendCopies(e2e, sends))
          .catch(() => undefined);
      }
      const theirHistory = await History.open('space', other.space, other.key);
      const theirArchive = await Archive.open('space', other.space, other.key);
      await moveChat(identity, { e2e, history: history.current, archive }, { e2e: theirs, history: theirHistory, archive: theirArchive });
      const along = await moveAgenda(peer, { holder: 'space', space: other.space, key: other.key }, theirHistory);
      await dropChat(chatListPlace, identity).catch(() => undefined);
      setMessages((list) => list.filter((m) => m.peer !== peer));
      setContacts(e2e.contacts());
      setPasswordDraft('');
      setRelayOffer(false);
      setOpened(null);
      setDetails(false);
      setSelected(null);
      // Where to write from now on, said from the other space's chats.
      try {
        const key = await relayKey(target).catch(() => null);
        const sealed = await theirs.seal(identity, '', queue.senderHex, { at: { relay: settings.url.trim(), relayKey: key ? toBase64Url(key) : '' } });
        await sendSealed(target, sealed, [sealed.packet], 'quiet', () => theirs.firstSent(identity));
        setNote(t('Moved to the other space. Open Erevos with its password to write there.'));
      } catch {
        setNote(t('Moved to the other space. Their phone learns where to write when you next write to them from there.'));
      }
      if (!along) setNote(t('The chat moved, but its appointments stay in the Agenda here: delete them there.'));
      if (initial) leaveChat();
    } catch (error) {
      setMoveNote(t('Not moved. {error}', { error: errorText(error) }));
    } finally {
      setMoving(false);
    }
  }

  async function changeTimer(peer: string, timer: number) {
    if (!e2e) return;
    const identity = peer.slice(CONTACT_PREFIX.length);
    try {
      await e2e.setTimer(identity, timer);
      setContacts(e2e.contacts());
      setOpened(null);
    } catch (error) {
      setNote(errorText(error));
      return;
    }
    const set = timer
      ? t('New messages in this chat now disappear from both phones {time} after they are read.', { time: timerLabel(timer) })
      : t('New messages in this chat no longer disappear.');
    const target = relayTarget();
    try {
      if (!target) throw new Error(t('Type the server address in Server first.'));
      await sendToContact(target, identity, '');
      setNote(set);
    } catch (error) {
      setNote(t("{set} {name}'s phone learns it with your next message. {reason}", { set, name: label(peer, shownContacts), reason: notSentReason(error) }));
    }
  }

  // Blocks screenshots of a chat on both phones, or allows them again: told to them as the timer is.
  // `tell`: not blocked, but told of in the chat (lib/shot-told.ts), or no longer.
  async function changeShots(peer: string, on: boolean, tell?: boolean) {
    if (!e2e) return;
    const identity = peer.slice(CONTACT_PREFIX.length);
    try {
      await (tell === undefined ? e2e.setShots(identity, on) : e2e.setShotsTell(identity, tell));
      setContacts(e2e.contacts());
    } catch (error) {
      setNote(errorText(error));
      return;
    }
    const set = tell !== undefined ? (tell ? t('A screenshot of this chat is told of in it from now on.') : t('Screenshots of this chat are no longer told of.')) : on ? t('Screenshots of this chat are now blocked on both phones.') : t('Screenshots of this chat are allowed again.');
    const target = relayTarget();
    try {
      if (!target) throw new Error(t('Type the server address in Server first.'));
      await sendToContact(target, identity, '');
      setNote(set);
    } catch (error) {
      setNote(t("{set} {name}'s phone learns it with your next message. {reason}", { set, name: label(peer, shownContacts), reason: notSentReason(error) }));
    }
  }

  // Saves this hidden place's home relay and makes its queue there, if it can be reached now.
  async function saveHome() {
    setHomeNote('');
    const address = homeUrl.trim();
    if (address && !/^wss?:\/\/[^\s/?#]+(\/[^\s]*)?$/i.test(address)) {
      setHomeNote(t('A server address starts with ws:// or wss://.'));
      return;
    }
    const space = await loadCurrentSpaceData().catch(() => null);
    if (address && (sameRelay(address, relayUrl) || (space ? homeRelays(space.spare).some((one) => one.url && sameRelay(address, one.url)) : false))) {
      setHomeNote(t('Use another server than this server, and than the space’s home server: one server seeing both would tie them together.'));
      return;
    }
    try {
      await setSpareRelay(address, homeToken, spareStore);
      if (!address) {
        setHomeNote(t('No home server for these hidden chats.'));
        return;
      }
      await readySpare(spareStore);
      setHomeNote(t('The queue on the home server is ready. Contacts learn it from your next message, or from your contact link.'));
    } catch (error) {
      setHomeNote(t('Saved, but the home server could not be reached: {error}. It is tried again with each look.', { error: errorText(error) }));
    }
  }

  // A new ring queue for these hidden chats, if they ring, made at once with the one before deleted,
  // so whoever rang it can no longer ring this phone (MoveAt.ring: the move's own steps tell kept
  // contacts the new one, and forget the rings that brought no call). Says whether it moved; throws
  // when the relay cannot be reached, so it is tried again with each look.
  const moveRing = useRef(async () => false);
  moveRing.current = async () => {
    if (!hiddenKey || !ringing) return false;
    const { space, key } = currentSpace();
    const url = relayUrl.trim();
    const token = relayToken.trim();
    const before = (await loadHiddenData(space, pocket, hiddenKey)).ringQueue;
    if (!url || !before) return false;
    const made = await moveRingPocket(space, key, pocket, { url, token: token || undefined }, before.recipientHex);
    const ring = { recipientHex: made.recipientHex, senderHex: made.senderHex };
    await updateHiddenData(space, pocket, hiddenKey, { ringQueue: ring });
    setRingQueue(ring);
    return true;
  };

  // What moves with these hidden chats' own queue (lib/queue-move.ts): their own linked devices are
  // told (lib/devices.ts), and the watch slot says the new one. The ring queue moves too, with the
  // move's own steps (MoveAt.ring).
  const hiddenMoved = useRef(async (_queue: Queue, _old: Queue | null, _why: MoveWhy) => undefined as void);
  hiddenMoved.current = async (queue, old, why) => {
    if (!hiddenKey) return;
    const { space, key } = currentSpace();
    await placeMoved(space, pocket, queue, old, why);
    const url = relayUrl.trim();
    if (!url) return;
    // Decided by the slot too: the relay may have lost the old queue before the switch was read.
    const was = watched || (!!old && wasWatchedQueue(await loadWatched(space, key).catch(() => []), pocket, old.recipientHex));
    if (!was) return;
    await watchPocket(space, key, pocket, { url, token: relayToken.trim(), recipientHex: queue.recipientHex }).then(
      () => setWatched(true),
      () => setWatched(false),
    );
  };

  // A ring of this place answered with the PIN that brought no call within HIDDEN_OFFER_MS
  // (lib/hidden-ring.ts), or before these chats closed again, counts against the ring queue: three
  // within a day and it moves (lib/moves.ts fakeRings), so whoever rings it for nothing can no
  // longer. It moves only while they are open.
  useEffect(() => {
    if (!hiddenKey || !loaded) return;
    const { space } = currentSpace();
    const queues = placeQueues(space, pocket, hiddenKey);
    let open = true;
    const moveIfFake = async (rings: number[]) => {
      if (open && fakeRings(rings)) await mover.current?.ringMove();
    };
    void queues
      .load()
      .then((d) => moveIfFake(d.rings))
      .catch(() => undefined);
    const at = hiddenAnswerAt(space, pocket);
    const count = (closing = false) => {
      if (at === null || !lapseHiddenAnswer(at, Date.now(), closing)) return;
      // The ring it answered showed Erevos over the lock screen: with no call, it shows there no more.
      if (!currentCall() && !currentGroupCall()) {
        try {
          callAudio?.showOverLock?.(false);
        } catch {
          // A build from before ringing.
        }
      }
      void queues
        .update((d) => {
          const now = Date.now();
          return { ...d, rings: [...d.rings.filter((ring) => now - ring < FAKE_RINGS_WITHIN), now] };
        })
        .then((d) => moveIfFake(d.rings))
        .catch(() => undefined);
    };
    const timer = at === null ? null : setTimeout(() => count(), Math.max(0, at + HIDDEN_OFFER_MS - Date.now()));
    return () => {
      open = false;
      if (timer) clearTimeout(timer);
      count(true);
    };
  }, [hiddenKey, loaded]);

  // With a relay and no queue on it, the queue is made by itself (#11): the words relay and queue
  // stay under For advanced users. Once for each address, a few seconds after it stops changing, so
  // a half-typed one is not tried; when it fails, the note says why and Create my relay queue
  // under For advanced users tries again.
  const queueTried = useRef(new Set<string>());
  useEffect(() => {
    const url = relayUrl.trim();
    if (!loaded || !url || ownQueue || linkHere() || queueTried.current.has(url)) return;
    const timer = setTimeout(() => {
      queueTried.current.add(url);
      void createOwnQueue();
    }, AUTO_QUEUE_MS);
    return () => clearTimeout(timer);
  }, [loaded, relayUrl, ownQueue]);

  async function createOwnQueue() {
    // What was just typed counts, even before typing paused.
    for (const field of [typedRelay, typedToken, typedVia, typedViaToken]) field.done();
    const target = relayFor(typedRelay.shown, typedToken.shown, typedVia.shown, typedViaToken.shown, spareBackup(spareStore));
    if (!target) {
      setNote(t('Type the server address first.'));
      return;
    }
    try {
      const ids = await createQueue(target);
      setOwnQueue({ recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) });
      setNote(t('Server queue created.'));
      // The new queue is the one to say a message came from.
      if (hiddenKey && watched) {
        const { space, key } = currentSpace();
        await watchPocket(space, key, pocket, { url: target.url, token: target.token ?? '', recipientHex: toHex(ids.recipientId) }).catch(() => setWatched(false));
      }
      // The ring queue lives on this relay too: a new relay needs a new ring queue.
      if (hiddenKey && ringing) {
        const { space, key } = currentSpace();
        try {
          const ring = await createQueue(target);
          const queue = { recipientHex: toHex(ring.recipientId), senderHex: toHex(ring.senderId) };
          await ringPocket(space, key, pocket, { url: target.url, token: target.token ?? '', recipientHex: queue.recipientHex, senderHex: queue.senderHex });
          await updateHiddenData(space, pocket, hiddenKey, { ringQueue: queue });
          setRingQueue(queue);
        } catch {
          setRinging(false);
        }
      }
    } catch (error) {
      setNote(errorText(error));
    }
  }

  useEffect(() => {
    if (!placeGroups) {
      setPlaceName(null);
      return;
    }
    let active = true;
    myNameAt(placeGroups).then(
      (name) => active && setPlaceName(name),
      () => active && setPlaceName(''),
    );
    return () => {
      active = false;
    };
  }, [placeGroups]);

  // Saves the name these hidden chats go by, and has their private groups say it.
  async function savePlaceName() {
    if (!placeGroups || placeName === null) return;
    try {
      await setMyNameAt(placeGroups, placeName);
      setPlaceName(await myNameAt(placeGroups));
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // Has these hidden chats receive while closed, their key kept with the space (lock/hidden-keep.ts), or no longer.
  async function changeReceiving(on: boolean) {
    if (!hiddenKey) return;
    const { space, key } = currentSpace();
    setReceiving(on);
    try {
      await keepPlace(space, key, pocket, on ? hiddenKey : null);
    } catch (error) {
      setReceiving(!on);
      setNote(errorText(error));
      return;
    }
    // Their reminders still to come, told by the phone from now on, or no longer.
    await armPlaceReminders({ holder: hiddenHolder(pocket), space, key: hiddenKey }, on).catch(() => undefined);
  }

  // Has a dot on the search of the space's chats say these hidden chats have a message unread, or no longer.
  function changePlaceSign(on: boolean) {
    if (!hiddenKey) return;
    setPlaceSign(on);
    updateHiddenData(currentSpace().space, pocket, hiddenKey, { sign: on }).catch((error) => {
      setPlaceSign(!on);
      setNote(errorText(error));
    });
  }

  // Has the lock screen say these hidden chats have a message unread, in one of its two ways, or no longer.
  function changeLockSign(which: 'lockLight' | 'lockDot', on: boolean) {
    if (!hiddenKey) return;
    setLockSigns((was) => ({ ...was, [which]: on }));
    updateHiddenData(currentSpace().space, pocket, hiddenKey, { [which]: on }).catch((error) => {
      setLockSigns((was) => ({ ...was, [which]: !on }));
      setNote(errorText(error));
    });
  }

  // Has these hidden chats say a message came while they are closed, or no longer.
  async function changeWatched(on: boolean) {
    const { space, key } = currentSpace();
    const url = typedRelay.shown.trim();
    const token = typedToken.shown.trim();
    setWatchNote('');
    try {
      if (on) {
        if (!url || !ownQueue) {
          setWatchNote(t('Create the server queue of these hidden chats first, below.'));
          return;
        }
        await watchPocket(space, key, pocket, { url, token, recipientHex: ownQueue.recipientHex });
      } else {
        await unwatchPocket(space, key, pocket, url ? { url, token: token || undefined } : null);
      }
      setWatched(on);
    } catch (error) {
      setWatchNote(errorText(error));
    }
  }

  // Has these hidden chats ring their contacts' calls while closed, or no longer. On makes a ring
  // queue on this place's relay (lock/hidden-ring.ts) and says it to contacts; off puts a queue
  // made for nothing in its place and tells contacts it no longer rings.
  async function changeRinging(on: boolean) {
    const { space, key } = currentSpace();
    const url = typedRelay.shown.trim();
    const token = typedToken.shown.trim();
    setRingNote('');
    try {
      if (on) {
        if (!url || !ownQueue) {
          setRingNote(t('Create the server queue of these hidden chats first, below.'));
          return;
        }
        let queue = ringQueue;
        if (!queue) {
          const ids = await createQueue({ url, token: token || undefined });
          queue = { recipientHex: toHex(ids.recipientId), senderHex: toHex(ids.senderId) };
        }
        await ringPocket(space, key, pocket, { url, token, recipientHex: queue.recipientHex, senderHex: queue.senderHex });
        await updateHiddenData(space, pocket, hiddenKey!, { ringQueue: queue });
        setRingQueue(queue);
      } else {
        await unringPocket(space, key, pocket, url ? { url, token: token || undefined } : null);
        await updateHiddenData(space, pocket, hiddenKey!, { ringQueue: null });
        setRingQueue(null);
      }
      setRinging(on);
    } catch (error) {
      setRingNote(errorText(error));
    }
  }

  // Whether the text was a link Erevos takes: alone, or in a message pasted whole.
  function addContact(pasted = contactDraft): boolean {
    const text = pastedLink(pasted);
    const welcome = parseWelcome(text);
    if (welcome) {
      setContactDraft('');
      if (hiddenKey) void acceptContact(welcome.contact, undefined, true);
      else void takeWelcome(welcome);
      return true;
    }
    const invite = parseInvite(text);
    if (invite) {
      setContactDraft('');
      if (hiddenKey) setNote(t('An invite to a server is taken in the chats of the space, not in hidden chats.'));
      else void joinRelay(invite);
      return true;
    }
    // The link of an invite by plain SMS, pasted, as on an iPhone, where the web app cannot open it.
    const byText = parseTextInvite(text);
    if (byText) {
      setContactDraft('');
      if (hiddenKey) setNote(t('An invite by SMS is taken in the chats of the space, not in hidden chats.'));
      else void takeTextInvite(byText, byText.name);
      return true;
    }
    return addContactLink(text);
  }

  // Their contact link, and nothing else, adds them as a contact of these chats. `said`: the name
  // the other phone gave itself beside the link (Near me), for a link that names no one.
  function addContactLink(text: string, said = ''): boolean {
    const code = parseContact(text);
    if (!code) {
      setNote(t('That is not an Erevos contact link.'));
      return false;
    }
    setContactDraft('');
    // A link from a web page names its phone: the name it takes while it has none of its own.
    const name = contactLinkName(text) || said;
    void acceptContact(code, name ? { place: contactsPlace, name } : undefined, true);
    return true;
  }

  // What a pairing hands over, by Near me's pictures or by the code of 8 digits: the other phone's
  // contact link, read as one and as nothing else. Its owner said yes to a contact, so an invite to
  // a relay or a welcome in its place, which a link pasted by hand may be (addContact), is not
  // taken: this phone would join a relay, or take a line there, that no one asked it about.
  function addPaired(link: string, said = ''): boolean {
    return addContactLink(link.trim(), said);
  }

  // By Near me's pictures (#134): the same six on both screens say no phone sat between the two as
  // the link came, so the contact is checked in person from the start (E2E.markVerified).
  // `by` 'touch': the phones touched (#216), marked so; `oneWay`: theirs came, but their phone never
  // said it took this one's, so it may not have this phone as a contact: said, with what to do.
  function addNear(link: string, said = '', by?: 'touch', oneWay = false) {
    const code = parseContact(link.trim());
    if (!code) {
      setNote(t('That is not an Erevos contact link.'));
      return;
    }
    void acceptContact(code, said ? { place: contactsPlace, name: said } : undefined, true, undefined, '', by ?? true).then(async (identity) => {
      if (!identity || !e2e) return;
      await e2e.markVerified(identity, Date.now(), by).catch(() => undefined);
      setContacts(e2e.contacts());
      // Said on You are connected, with what to do (FABLE! φ1), and in the note where that page is not shown.
      if (oneWay) {
        setJoinedOneWay(true);
        setNote(t('Added on this phone, but the other phone may not have taken yours. Touch the phones again, or let it scan your QR code.'));
      }
    });
  }

  // The name typed on You are connected, for the contact just added: theirs in these chats from then on.
  async function nameJoined(identity: string, name: string) {
    if (!e2e) return;
    try {
      await e2e.rename(identity, name);
      setContacts(e2e.contacts());
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // The contact just added here, connected to one of my contacts: linked to it, and named after it
  // while it has no name of its own. Hidden chats link only their own (lib/sealed-contacts.ts, linkCard).
  async function connectTo(card: ContactCard) {
    const identity = connecting;
    if (!e2e || !identity) return;
    setPickNote('');
    try {
      // Named only once linked: a phone contact is never linked, nor named after, in hidden chats.
      if (!(await linkCard(contactsPlace, card, identity))) return;
      await giveLinkedName(e2e, identity, card);
      setContacts(e2e.contacts());
      setPicking(false);
      setConnecting(null);
      // After the note that they were added, which may say what their relay gave, not in its place.
      const connected = t('Connected to {name}.', { name: card.name });
      setNote((current) => (current ? `${current} ${connected}` : connected));
    } catch (error) {
      setPickNote(errorText(error));
    }
  }

  // Their QR code, photographed or chosen from the photos, adds them at once (lib/read-qr.ts).
  async function addFromQr(from: 'camera' | 'photos') {
    setNote('');
    try {
      const text = await readQrPhoto(from);
      if (text === null) return;
      if (text && (parseContact(text) || parseInvite(text) || parseWelcome(text) || parseTextInvite(text))) addContact(text);
      else setNote(text ? t('That QR code holds no Erevos ID.') : t('No QR code was found in the photo. Take it again closer, with all of the code in it.'));
    } catch (error) {
      setNote(errorText(error));
    }
  }

  // Theirs that came before the time it was sent for shows then (lib/later.ts, showsAt).
  // Worked out again only when the messages, the chat or the time (every few seconds) change; and
  // when the same messages show as before (the clock went, another chat changed), it is the same
  // list, so the thread and what is sorted out of it (the details' media) are not done again.
  // None while the chat's PIN is asked for: nothing of it lies under the gate (ChatPinGate).
  const visibleWas = useRef<Message[]>([]);
  // With ours on their way, photos and files, shown from the moment they are sent (lib/file-goes.ts).
  const visible = useMemo(() => {
    const shownBy = Date.now();
    const list = gated
      ? []
      : withGoing(
          messages.filter((message) => message.peer === selected && (message.mine || message.at <= shownBy)),
          goes.flatMap((one) => (one.chat === selected ? [{ tag: one.tag, message: goesMessage(one) }] : [])),
          shownBy,
        );
    const was = visibleWas.current;
    if (list.length === was.length && list.every((message, n) => message === was[n])) return was;
    visibleWas.current = list;
    return list;
  }, [messages, goes, selected, now, gated]);
  // The message each tag names, for the one a message answers.
  const byTag = useMemo(() => {
    const named = new Map<string, Message>();
    for (const m of visible) if (m.tag && !named.has(m.tag)) named.set(m.tag, m);
    return named;
  }, [visible]);
  // Each message's thread, by tag, and how many answers each thread has (lib/chat-parts.ts).
  const threadRoots_ = useMemo(() => threadRoots(visible.filter((m) => m.tag && !m.sending && !isCallLine(m.text))), [visible]);
  const threadAnswers = useMemo(() => threadSizes(threadRoots_), [threadRoots_]);
  // Their messages that came while the thread was up from its end, for «↓ N new» (#145 Ι).
  const theirsHere = useMemo(() => visible.reduce((n, m) => (m.mine ? n : n + 1), 0), [visible]);
  // Who answered in each thread, for the faces beside its count (#145 Ι): here only the contact.
  const threadPeople = useMemo(() => {
    const people = new Map<string, { identity: string }[]>();
    const writers = threadWriters(threadRoots_, (tag) => {
      const m = byTag.get(tag);
      return m ? (m.mine ? '' : m.peer.slice(CONTACT_PREFIX.length)) : undefined;
    }, (tag) => byTag.get(tag)?.at ?? 0);
    for (const [root, who] of writers) people.set(root, who.filter((w) => w !== '').map((identity) => ({ identity })));
    return people;
  }, [threadRoots_, byTag]);
  // A thread whose first message is gone shows no more.
  useEffect(() => {
    if (threadRoot && !threadRoots_.has(threadRoot)) setThreadRoot(null);
  }, [threadRoot, threadRoots_]);
  // The messages chosen (components/select-bar.tsx), in the thread's order, those still here.
  const chosenMessages = selection.on ? visible.filter((m) => selection.chosen.has(m.id) && !m.sending) : [];
  // What the thread's lines do (MessageLine, SmsLine), with this render's state: the lines keep
  // one object, so one line draws again only when what it shows changes.
  rowDo.current = {
    play: (message) => void play(message),
    // One on its way is not here to open yet, nor to change.
    open: (message) => !message.goes && openFile(message),
    // Only to read while the chat opens (shown at once, before its history is in hand).
    menu: (message) => {
      if (message.goes) return;
      if (!history.current || !e2e) {
        // Not ignored: said, and opened as soon as the look at the relay under way ends.
        menuWaiting.current = { peer: message.peer, tag: message.tag, at: message.at, mine: message.mine };
        setNote(t('Erevos is still reading what came. The menu opens in a moment.'));
        return;
      }
      setMenuTurn((n) => n + 1);
      setMenuFor(message);
    },
    react: (message, emoji) => history.current && theyHave(message) && void react(message, emoji),
    hear: (message) => hear(message),
    goTo,
    vote: (message, option) => history.current && void vote(message, option),
    endAppointment: (message) => history.current && void endPoll(message),
    paid: (message) => history.current && void markPaid(message),
    fasouli: toFasouli,
    // The list finds its messages by itself (components/message-list.tsx): no line says where it is.
    placed: () => undefined,
    smsAgain: sendSmsLineAgain,
    smsMenu: setSmsMenuFor,
    smsEarlier: () => chatSms.earlier(),
    smsPlaced: () => undefined,
    importedPlaced: () => undefined,
    importedMenu: setImportedMenuFor,
    importedOpen: setViewingImported,
    importedPlay: (file) => void playImported(file),
    choose: (message) => !message.sending && selection.toggle(message.id),
    saveCard: (card) => saveCard(card, !!hiddenKey),
    air: (message) => {
      stopPlaying.current?.();
      void air.play(message, { sentIn: airSentIn(message.mine, !!message.forwarded, circuitOf(message.peer.slice(CONTACT_PREFIX.length))), tor: selectedTor });
    },
    airOpen: air.open,
    thread: openThread,
    takeBack: () => void takeBackPlace(),
    seek: (message, part) => {
      if (!message.voice) return;
      const at = Math.round(part * message.voice.ms);
      if (voiceOf(message)) seekVoice(at);
      else void play(message, at);
    },
    speed: () => {
      speedVoice();
    },
  };
  // The SMS with their number, among the messages by time (lib/sms-chat.ts): never in hidden chats.
  const smsWith = selected?.startsWith(CONTACT_PREFIX) ? selected.slice(CONTACT_PREFIX.length) : '';
  const chatSms = useChatSms({
    identity: smsWith,
    phone: (smsWith && e2e?.phones().find((p) => p.identity === smsWith)?.phone) || '',
    hidden: !!hiddenKey,
    seen: shown && appActive && !gated,
  });
  // Their number, for a plain call from the top (components/dial-tile.tsx): the one linked to them,
  // else that of the contact linked to them by hand (lib/contact-book.ts). Never in hidden chats.
  const linkedPhone = !hiddenKey && smsWith ? (e2e?.phones().find((p) => p.identity === smsWith)?.phone ?? '') : '';
  const [cardPhone, setCardPhone] = useState({ identity: '', number: '' });
  useEffect(() => {
    if (hiddenKey || !smsWith) return;
    let live = true;
    const look = () =>
      void linkedCardNumber(smsWith)
        .then((number) => live && setCardPhone({ identity: smsWith, number }))
        .catch(() => undefined);
    look();
    const stop = onSealedChange(look);
    return () => {
      live = false;
      stop();
    };
  }, [hiddenKey, smsWith]);
  const cardNumber = !hiddenKey && cardPhone.identity === smsWith ? cardPhone.number : '';
  const dialTo = canDial(linkedPhone) ? linkedPhone : canDial(cardNumber) ? cardNumber : '';
  // What the thread shows as it opens is read: the chats, and the SMS with their number (#222).
  settleCan.current = loaded && chatSms.ready;
  // A thread shown alone has only its own messages: no SMS, no chats imported.
  const lines = useMemo(
    () => chatLines(threadRoot ? visible.filter((m) => threadRoots_.get(m.tag) === threadRoot || (!!m.sending && !!m.re && threadRoots_.get(m.re) === threadRoot)) : visible, gated || threadRoot ? [] : chatSms.messages, chatSms.more),
    [visible, chatSms.messages, chatSms.more, gated, threadRoot, threadRoots_],
  );
  const selectedIdentity = selected?.startsWith(CONTACT_PREFIX) ? selected.slice(CONTACT_PREFIX.length) : '';
  const imported = useMemo(() => (archive && selectedIdentity && !gated && !threadRoot ? archive.linked(selectedIdentity) : []), [archive, selectedIdentity, archiveTick, gated, threadRoot]);
  const importedChats = useMemo(() => (archive && selectedIdentity ? archive.linkedChats(selectedIdentity) : []), [archive, selectedIdentity, archiveTick]);
  // A chat brought in from the details goes on here at once, kept only in this chat.
  const importFlow = useImportFlow(
    archive,
    setImportSaid,
    async (ids) => {
      for (const id of ids) await archive?.link(id, selectedIdentity, true);
      setArchiveTick((n) => n + 1);
    },
    true,
  );
  // A file picked, or what was said, in one chat's details is not another's. One coming in goes on.
  useEffect(() => {
    setImportSaid('');
    if (!importFlow.busy) importFlow.cancel();
  }, [selected]);
  // Changes what was imported that goes on in this chat: kept only here or not, no longer here, or deleted.
  async function changeImported(run: () => Promise<void> | undefined, said = '') {
    try {
      await run();
      setArchiveTick((n) => n + 1);
      setImportSaid(said);
    } catch (error) {
      setImportSaid(errorText(error));
    }
  }
  const removeImported = (id: string, title: string) =>
    ask(t('Delete imported chat'), t('Delete “{title}” from this phone? It cannot be brought back.', { title }), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Delete'), style: 'destructive', onPress: () => void changeImported(() => archive?.remove(id)) },
    ]);
  // What was imported here that can be shared with this contact: only with a contact taken.
  const sharing = useMemo(() => (archive && selectedIdentity && selectedAccepted ? sharable(archive, selectedIdentity) : []), [archive, selectedIdentity, selectedAccepted, archiveTick]);
  // Asked from Settings → Imported chats, once this chat shows.
  useEffect(() => {
    if (archive && !gated && takeAskToShare(selectedIdentity) && sharing.length > 0) void shareImported();
  }, [archive, sharing, gated, selectedIdentity]);

  // Shares the chats imported here that go on with this contact with them alone (lib/chat-share.ts),
  // once the owner says so: all of them together, every message and every file they kept, through
  // our relay, end-to-end encrypted. Their Erevos keeps the messages at once; the files follow in
  // rounds while both phones run Erevos (lib/share-rounds.ts), whatever their size. Never to a group.
  async function shareImported() {
    const peer = selected;
    const identity = selectedIdentity;
    const chats = sharing;
    if (!peer || !identity || chats.length === 0) return;
    if (!e2e) {
      setNote(notOpen());
      return;
    }
    const own = ownRelay();
    if (!own) {
      setImportSaid(t('Type the server address in Server first.'));
      setNote(t('Type the server address in Server first.'));
      return;
    }
    const name = label(peer, shownContacts);
    const { count, bytes } = shareSize(chats);
    const told = plural(
      count,
      '{n} message, {size} in all, goes to {name} alone, end-to-end encrypted. Their Erevos keeps it at once in your chat, ahead of the new messages, only to read.',
      '{n} messages, {size} in all, with their photos and files, go to {name} alone, end-to-end encrypted. Their Erevos keeps them at once in your chat, ahead of the new messages, only to read.',
      { name, size: fileSize(bytes) },
    );
    if (!(await choose(t('Share with {name}', { name }), told, t('Cancel'), t('Share')))) return;
    setDetails(false);
    const chatsHere = e2e;
    const target = relayTarget();
    const sealedAs = newTag();
    const rounds = shareWay(own);
    let ready: ReadyShare | null = null;
    let packed: { ref: FileRef; offer: FileOffer } | null = null;
    let begun = false;
    try {
      setNote(t('Sharing, {percent}%', { percent: 0 }));
      ready = await readyShare(identity, chats);
      packed = await sendFile(own, bytesSource(ready.bytes), packMeta(ready.mark));
      // Its files go from now on, as their Erevos takes them, which may say so at once: begun
      // before the words go.
      if (rounds) begun = await beginShare(rounds, ready, sealedAs).then(() => true, () => false);
      const sealed = await chatsHere.sealFile(identity, packed.offer, ownQueue?.senderHex ?? '', { at: here(), tag: sealedAs });
      const way = await handOver(chatsHere, target, identity, sealed, [sealed.packet], 'message', false, !!hiddenKey);
      addMessage(peer, '', true, sealed.tag, sealed.timer, undefined, packed.ref, 0, Date.now(), wayParts(way));
      setContacts(chatsHere.contacts());
      setNote(t('Shared with {name}, end-to-end encrypted.', { name }));
    } catch (error) {
      if (error instanceof OwedError && packed && ready) {
        // In hidden chats, owed to their phone should it take it only later.
        const given = packed.offer;
        addMessage(peer, '', true, sealedAs, timerOf(peer), undefined, packed.ref, 0, Date.now());
        owed.current.add(identity, sealedAs, async () => {
          const sealed = await chatsHere.sealFile(identity, given, ownQueue?.senderHex ?? '', { at: here(), tag: sealedAs });
          return { sealed, packets: [sealed.packet] };
        });
        setNote(owedNote(peer, error));
      } else {
        if (packed) await takeOffRelay(own, packed.offer.ids).catch(() => undefined);
        // Nothing went: neither do its files, of which the contact knows nothing.
        if (rounds && ready && begun) await stopShare(rounds, ready.s, false).catch(() => undefined);
        setNote(notSent(error));
      }
    } finally {
      // Its file is not kept here: the chats are, as they were.
      if (packed) await deleteChunks(packed.ref.id, packed.ref.count).catch(() => undefined);
      if (ready && !begun) await dropReady(ready);
    }
  }
  // Sorted out only while the details or the lists show, a little at a time (lib/chat-media.ts
  // chatMediaSoon), so they open and close at once however long the chat, with what was imported;
  // null until then, and what was found before stays while it is sorted out again.
  // On a wide screen's pane, 1280 points and more, the details of the contact stand beside the chat.
  const panel = inPane && windowWide && !!selected?.startsWith(CONTACT_PREFIX) && shown && !gated;
  // With the details beside the chat, the ones over it are not asked for: a tap on the name or on
  // Verify while they stand there must not open them later by itself, when the window narrows.
  // Hidden at its edge (his word 12-13), a tap on the name or on Details brings them back there.
  useEffect(() => {
    if (!panel || !details) return;
    setDetails(false);
    if (detailsHidden) setDetailsHidden(false);
  }, [panel, details, detailsHidden]);
  const mediaWanted = details || mediaOpen || panel;
  const [mediaFound, setMediaFound] = useState<{ of: string; items: MediaItem[] } | null>(null);
  useEffect(() => {
    if (!mediaWanted) {
      setMediaFound(null);
      return;
    }
    let live = true;
    const of = selected ?? '';
    void chatMediaSoon(visible, imported, () => live)
      .then((items) => {
        if (live && items) setMediaFound({ of, items });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [mediaWanted, visible, imported, selected]);
  const media = mediaWanted && mediaFound?.of === (selected ?? '') ? mediaFound.items : null;
  const chatDays = useMemo(() => (dayPicking ? daysOf([...imported, ...visible]) : new Set<string>()), [dayPicking, imported, visible]);
  // Goes to a day's first message: of what was imported, which shows first, or of the thread.
  const goToDay = (day: string) => {
    const index = imported.findIndex((message) => message.at > 0 && dayKey(message.at) === day);
    const message = index < 0 ? visible.find((one) => dayKey(one.at) === day) : undefined;
    if (index >= 0) goTo(selected ?? '', importedTag(index));
    else if (message) goTo(message.peer, message.tag);
  };
  // The thread's rows for its list, the oldest first: what was imported, then the chat (lib/thread-rows.ts).
  // Photos sent together are one row of it, with the words they went with (lib/albums.ts).
  const { rows, home: albumHome } = useMemo(
    () =>
      gatherAlbums(threadRows(imported, lines), (row) => {
        if (row.kind !== 'line' || row.line.kind !== 'chat') return null;
        const m = row.line.message;
        return { message: m, view: { tag: m.goes ?? m.tag, writer: m.mine ? 'me' : '', at: m.at, al: m.file?.al, re: m.re, words: !!m.text && !m.file && !m.voice && !m.sticker && !m.place && !m.poll && !m.pay && !m.card && !m.air } };
      }),
    [imported, lines],
  );
  albumHomeNow.current = albumHome;
  // The chat opened at a message (a starred one, or one found): gone to once the thread has settled.
  useEffect(() => {
    const wanted = goal.current;
    if (!settled || !wanted || !selected) return;
    const message = visible.find((m) => m.peer === selected && m.tag === wanted);
    if (!message) return;
    goal.current = null;
    const go = setTimeout(() => rowDo.current?.goTo(message.peer, message.tag), 200);
    return () => clearTimeout(go);
  }, [settled, visible, selected]);
  // The messages pinned to the top, the latest first, and the one that shows.
  const pins = visible.filter((m) => m.pinned).sort((a, b) => b.pinned! - a.pinned!);
  const pinnedNow = pins.length > 0 ? pins[pinShown % pins.length] : null;
  const starredHere = visible.filter((m) => m.starred).reverse();
  // What was imported, as the search looks through it: its words, or a file's name.
  const importedFindables = useMemo(
    () =>
      imported.map(({ at, mine, text, files }, i): Findable => ({
        peer: selected ?? '',
        tag: importedTag(i),
        at,
        mine,
        text,
        ...(!text && files[0] ? { file: { kind: files[0].kind, name: files[0].name } } : {}),
      })),
    [imported, selected],
  );
  const hits = searching ? searchMessages([...visible, ...smsFindables(selected ?? '', chatSms.messages), ...importedFindables], searching) : [];
  // Goes to what the search found, the `n`th from the latest.
  const goToHit = (n: number) => {
    const hit = hits[n];
    if (!hit) return;
    setSearchAt(n);
    goTo(hit.peer, hit.tag);
  };
  // The photos of the rows near those in sight, by their file's id, the nearest first: read too, so
  // a chat shows its photos as it is scrolled, as they were.
  const rowsNow = useRef(rows);
  rowsNow.current = rows;
  const nearFiles = (): FileRef[] => {
    const { from, to } = seenRows.current;
    const all = rowsNow.current;
    const files: FileRef[] = [];
    for (const i of nearRows(from, to, all.length, 15)) {
      const row = all[i];
      if (row.kind === 'line' && row.line.kind === 'chat') {
        for (const { file } of row.album ?? [row.line.message]) if (file?.kind === 'photo' && !file.from && !file.once && file.key) files.push(file);
      } else if (row.kind === 'imported') for (const file of row.message.files) if (file.kind === 'photo') files.push(file);
      if (files.length >= NEAR_PHOTOS) break;
    }
    return files.slice(0, NEAR_PHOTOS);
  };
  // Which of them are near what shows, a moment after the rows in sight change.
  const lookNear = () => {
    if (nearTimer.current) return;
    nearTimer.current = setTimeout(() => {
      nearTimer.current = null;
      const files = nearFiles();
      const near = files.map((file) => file.id).sort().join();
      setNearShown((now) => (now.map((file) => file.id).sort().join() === near ? now : files));
    }, 200);
  };
  useEffect(() => () => clearTimeout(nearTimer.current ?? undefined), []);
  // The photos shown: the latest photos and stickers in the thread, those near what shows, and the
  // one looked at on its own.
  const shownPhotos = shownOf(visible.flatMap((m) => (m.file && !m.goes ? [m.file] : [])));
  for (const file of nearShown) if (!shownPhotos.some((shown) => shown.id === file.id)) shownPhotos.push(file);
  if (viewing?.file?.kind === 'photo' && !viewing.file.from) shownPhotos.push(viewing.file);
  if (viewingImported?.kind === 'photo') shownPhotos.push(viewingImported);
  // Each read into memory to show it (components/attachment.tsx), and read again once a file of
  // chats shared came whole (lib/share-rounds.ts).
  const readPhotos = useShownPhotos(shownPhotos, (error) => setNote(t('Cannot show the photo. {error}', { error: errorText(error) })), filesTick);
  // Those on their way show as they were picked, and once they went until they are read from here.
  const photos = useGoingPhotos(takes, goes, readPhotos);
  // The chat on the screen, or the hidden place open: what comes there only sounds (lib/background.ts).
  const focused = useIsFocused();
  // Where the link says this chat reads on Nostr, so that who adds it with no relay between the two
  // writes there (lib/e2e.ts linkNostr): asked again each time the chat shows, as the Tor and Nostr
  // settings may have changed meanwhile.
  const [linkNostr, setLinkNostr] = useState<NostrCode | null>(null);
  useEffect(() => {
    if (!linkE2E || !focused) return;
    let active = true;
    linkE2E
      .linkNostr()
      .then((code) => active && setLinkNostr((was) => (was?.k === code?.k && was?.r.join(' ') === code?.r.join(' ') ? was : code)))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [linkE2E, focused]);
  // Read again each time these hidden chats show, as Settings may have changed meanwhile.
  useEffect(() => {
    if (!hiddenKey || !canRingInBackground || !focused) return;
    let active = true;
    Promise.all([loadRingInBackground(), loadMessageNotices()])
      .then(([on, notices]) => active && setBackground({ on, notices }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [hiddenKey, focused]);
  const onScreen = !shown || !focused || gated ? null : hiddenKey ? screenOfHidden(pocket) : selectedIdentity ? screenOfChat(selectedIdentity) : null;
  useEffect(() => (onScreen ? showOnScreen(onScreen) : undefined), [onScreen]);
  const importedFrom = [...new Set(imported.map((m) => SOURCE_LABELS[m.source]))].join(` ${t('and')} `);
  // In an imported group, each message says who wrote it.
  const importedGroup = useMemo(() => new Set(imported.filter((m) => !m.mine && m.sender).map((m) => m.sender)).size > 1, [imported]);
  // A contact without a name shows as the imported chat that goes on with them.
  const shownContacts = useMemo(
    () => contacts.map((c) => (c.name || !archive ? c : { ...c, name: cleanName(archive.linkedChats(c.identity)[0]?.title ?? '') })),
    [contacts, archive],
  );
  const chips = contacts.map((contact) => `${CONTACT_PREFIX}${contact.identity}`);
  // The place's own Matrix, XMPP and Nostr chats (lib/place-networks.ts) join the list as the space's
  // join home's (app/index.tsx), while these hidden chats are open: their accounts load with them.
  const [placeNetTick, setPlaceNetTick] = useState(0);
  useEffect(() => {
    if (!hiddenKey) return;
    const tick = () => setPlaceNetTick((n) => n + 1);
    const stops = [onMatrixChange(tick), onXmppChange(tick), onNostrDmChange(tick)];
    return () => stops.forEach((stop) => stop());
  }, [hiddenKey]);
  const placeMatrix = hiddenKey ? matrixNow('place').state : null;
  const placeXmpp = hiddenKey ? xmppNow('place').state : null;
  const placeNostr = hiddenKey ? nostrDmNow('place').state : null;
  // Hidden chats listed as home lists the space's (app/index.tsx), their groups and their networks'
  // chats among them: the newest first, with what was said last and how many are not read. None is
  // locked with a PIN of its own in them.
  const placeRows = useMemo(() => {
    if (!hiddenKey) return [];
    const name = (identity: string) => memberName(identity, shownContacts);
    let all = mergeRows(
      buildInbox(
        shownContacts.map((c) => ({ ...c, locked: false })),
        messages,
        archive?.chats() ?? [],
        Date.now(),
      ),
      // And their groups, with no PIN of their own either.
      groupRows(
        placeGroupList.map((g) => ({ ...g, locked: false })),
        name,
        (text) => noteText(text, name),
      ),
    );
    if (placeMatrix) all = mergeRows(all, matrixInboxRows(placeMatrix));
    if (placeXmpp) all = mergeRows(all, xmppInboxRows(placeXmpp));
    if (placeNostr) all = mergeRows(all, nostrInboxRows(placeNostr));
    return all;
  }, [hiddenKey, shownContacts, messages, archive, archiveTick, now, placeGroupList, placeMatrix, placeXmpp, placeNostr, placeNetTick]);
  // The order of these chats' list, or of the space's, kept where they are (lib/chat-list.ts): in
  // hidden chats, pinned ones at the top and archived ones apart, as home has the space's.
  const chatListPlace = useMemo<ChatListPlace>(() => {
    const { space, key } = currentSpace();
    return hiddenKey ? { holder: hiddenHolder(pocket), space, key: hiddenKey, pocket } : { holder: 'space', space, key };
  }, [hiddenKey, pocket]);
  const placeOrdered = useArrangedChats(hiddenKey ? placeRows : null, hiddenKey ? chatListPlace : null);
  const [placeArchive, setPlaceArchive] = useState(false);
  const [placeTarget, setPlaceTarget] = useState<InboxRow | null>(null);
  const selectedContact = selected?.startsWith(CONTACT_PREFIX) ? selected : null;
  // A voice message kept to listen to waits in the chat it was recorded in, unsent, until it opens
  // again (a hidden chat's is let go), and so does a recording still running for it, locked or not:
  // stopped, and not sent anywhere.
  useEffect(() => {
    if (heard && heard.peer !== selectedContact) {
      if (!hiddenKey) keepHeard(heard.peer, heard, heardTurn());
      dropHeard();
    }
    if (recording.current && talkingTo.current !== selectedContact) setNote(abandonTalking() ? t('Your recording waits in its chat: listen to it there, or send it.') : t('Recording cancelled.'));
    const kept = selectedContact && !hiddenKey ? takeHeard(selectedContact) : null;
    if (kept && selectedContact) setHeard({ ...kept, peer: selectedContact });
  }, [selectedContact]);
  const heardWas = useRef(heard);
  heardWas.current = heard;
  const abandonNow = useRef(abandonTalking);
  abandonNow.current = abandonTalking;
  useEffect(
    () => () => {
      abandonNow.current();
      if (heardWas.current && !hiddenKey) keepHeard(heardWas.current.peer, heardWas.current, heardTurn());
      // A hidden chat's voice messages go no further than its screen.
      if (hiddenKey) stopVoice();
    },
    [],
  );
  // A message request's first messages, looked at on this phone for what often comes with a scam
  // (lib/scam-shield.ts): only a word of care, nothing is blocked.
  const requestOf = selectedContact ? contacts.find((c) => c.request && `${CONTACT_PREFIX}${c.identity}` === selectedContact) : undefined;
  const requestSigns = requestOf
    ? scamSigns(
        messages.filter((m) => m.peer === selectedContact && !m.mine).slice(0, SCAM_LOOKED).map((m) => m.text),
        requestOf.said || requestOf.name,
        contacts.filter((c) => !c.request && c.identity !== requestOf.identity).map((c) => c.name),
      )
    : [];
  // Photos and files picked in the Collection for this chat ("+" → Collection, app/collection.tsx
  // with `to`), sent one after the other as the chat shows again.
  useEffect(() => {
    if (!focused || !e2e || !selectedContact) return;
    const peer = selectedContact;
    let sending = Promise.resolve();
    for (let shared = takeShared(peer); shared; shared = takeShared(peer)) {
      const one = shared;
      sending = sending.then(() => sendAttachment(isSharedPhoto(one) ? 'photo' : 'file', () => readShared(one), peer, false, one.al ? { al: one.al } : undefined));
    }
  }, [focused, e2e, selectedContact]);
  const talkie = selectedContact ? talkies.has(selectedContact) : false;
  listening.current = shown && appActive && !gated ? selectedContact : null;
  const selectedTimer = contacts.find((c) => c.identity === selectedIdentity)?.timer ?? 0;
  // The named link they came by, '' once it is deleted (components/named-links.tsx).
  const selectedLink = contacts.find((c) => c.identity === selectedIdentity)?.link;
  const selectedShotsTell = contacts.find((c) => c.identity === selectedIdentity)?.shotsTell ?? false;
  const selectedShots = contacts.find((c) => c.identity === selectedIdentity)?.shots ?? false;
  // Under the note that it was added, while its chat shows and it has no name: given one in its details (Rename), it goes.
  const connectShown = shown && !!connecting && selected === `${CONTACT_PREFIX}${connecting}` && canConnect && !contacts.find((c) => c.identity === connecting)?.name;
  // What is written here shows at the thread's end: read higher up, the thread goes back there.
  const newest = lines[lines.length - 1];
  const newestMine = newest?.mine ? (newest.kind === 'sms' ? smsLineId(newest.sms) : newest.message.id) : null;
  // Only as one of ours comes: not as a later one of theirs goes, nor as earlier ones come above (FABLE! σ2).
  const mineWas = useRef<{ newest: string | number | null; count: number }>({ newest: null, count: 0 });
  useEffect(() => {
    const now = { newest: newestMine, count: lines.length };
    const came = oursCame(mineWas.current, now);
    mineWas.current = now;
    if (came) thread.current?.toNewest(true);
  }, [newestMine, lines.length]);
  // Without a relay queue the link has only the keys, and where it reads on Nostr: who adds it
  // reaches this phone nearby, or there.
  const ownLink = !linkE2E
    ? null
    : linkHere()
      ? linkHere()
      : ownQueue
      ? contactLink({
          // The queue the link names, which a deletion or a block leaves as it is (lib/queue-move.ts),
          // and while that is the own queue, its backup queue: the one that moves with the own one
          // goes in no link, as the own one does not.
          senderHex: (linkQueue ?? ownQueue).senderHex,
          relayUrl: relayUrl.trim(),
          key: toBase64Url(linkE2E.bundle),
          relayKey: ownRelayKey || undefined,
          spare: linkSpare(linkQueue?.senderHex ?? '', ownQueue.senderHex, spareCode(linkE2E.spare())),
          lend: ownTicket || undefined,
          nostr: linkNostr || undefined,
        })
      : hiddenKey && !linkNostr
        ? null
        : contactLink({ senderHex: '', relayUrl: '', key: toBase64Url(linkE2E.bundle), nostr: linkNostr ?? undefined });
  // A phone with no relay yet, in the space's chats: it starts with an invite, or by signing in,
  // and sees nothing of relays unless it sets one up itself.
  const newcomer = loaded && !hiddenKey && !accountLink() && !relayUrl.trim();
  // With a relay queue, this phone invites someone new (lib/welcome.ts).
  const canWelcome = !hiddenKey && !accountLink() && !!relayUrl.trim() && !!ownQueue && !!ownLink;
  // The contact card, for the space's own chats on the phone: a one-time one, new each time My link
  // or My QR code opens; the first to answer it is a contact at once, anyone after writes a request.
  const cardsHere = canWelcome;
  // The small QR code goes by touching phones too, while it shows (lib/nfc-share.ts).
  // My link, a page of New chat, shows the QR code itself, as My QR code does.
  const qrHere = (showQr || (!selected && door === 'link' && !shownGroup)) && shown;
  const cardNfc = useNfcShare(qrHere && card && !bigQr ? card : null);
  // The one-time card of this opening of My link: made once, the same while it stays open.
  const cardOnce = useRef({ secret: '' });
  useEffect(() => {
    if (!qrHere) cardOnce.current = { secret: '' };
  }, [qrHere]);
  useEffect(() => {
    if (!qrHere || !cardsHere) return;
    let on = true;
    void contactCard(linkE2E?.invitedAs() ?? '', cardOnce.current)
      .then((made) => {
        if (on) setCard(made);
      })
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, [qrHere, cardsHere, ownQueue, relayUrl, linkE2E]);
  // How this phone reaches its contacts now, said at the top of New chat.
  const reached = connectReach({
    linked: !!linkHere(),
    relayUrl,
    queue: !!ownQueue,
    hidden: !!hiddenKey,
    nostr: !!linkNostr,
    nearby: HAS_LINKS,
    lent: isLentToken(relayToken),
    via: !!viaUrl.trim(),
    direct: directConnections && !hiddenKey,
  });
  // Adding someone by what they gave: their contact link or an invite, pasted, or read from a
  // photo of its QR code.
  // `camera` false where the big Scan above already takes the photo (MeetWays).
  const addTheirsWith = (camera: boolean) => (
    <>
      {/* In hidden chats too: they stay open while a photo is taken or picked (lib/picking.ts). */}
      <Row wrap>
        {camera && CAN_TAKE_PHOTOS ? <Button title={t('Take a photo of the QR code')} compact onPress={() => void addFromQr('camera')} /> : null}
        <Button title={t('Choose a photo of the QR code')} kind="secondary" compact onPress={() => void addFromQr('photos')} />
      </Row>
      <Row>
        <Input
          value={contactDraft}
          onChangeText={setContactDraft}
          placeholder={t('Paste their contact link or invite')}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.grow}
        />
        <Button title={t('Add')} compact onPress={() => addContact()} />
      </Row>
    </>
  );
  const addTheirs = addTheirsWith(true);
  // What is typed at the top of New chat (#12): a contact link or an invite to add, or a name to find
  // among the faces under it.
  const findTyped = contactDraft.trim();
  const draftIsLink = findTyped.includes('://') || findTyped.length > 40;
  const faceChips = findTyped && !draftIsLink ? chips.filter((peer) => (contactName(peer, shownContacts) ?? '').toLowerCase().includes(findTyped.toLowerCase())) : chips;

  const selectedName = selected ? label(selected, shownContacts) : '';
  // Whether a contact's name can be known yet: as the chat opens, before the chats are read, it is
  // not, and the top showed «contact 27cb1d55» and a face of the key for a moment (#222, APK 145).
  const namesKnown = loaded || contacts.length > 0 || !selected?.startsWith(CONTACT_PREFIX);
  // Whether the contact of the chat open came onto this phone's relay with its invite and is there
  // still: Take back shows under the line that says so (lib/invite-place.ts holdsPlace).
  const placeHeld = !hiddenKey && !!selectedIdentity && !!e2e?.heldPlace(selectedIdentity, relayUrl);
  const selectedOnline = !!selectedIdentity && !selectedHidden && !!e2e && e2e.onlineUntil(selectedIdentity, now) > 0;
  const selectedNearby = !!selectedIdentity && (hiddenKey ? !!nearHeard.current?.isNear(selectedIdentity) : nearby.isNear(selectedIdentity));
  const selectedTyping = !!selected && !selectedHidden && typing.now(selected);
  // When they were last open, as they said, while they do not show online (lib/last-seen.ts).
  const selectedSeen = !!selectedIdentity && !!e2e && !selectedOnline ? e2e.lastSeen(selectedIdentity) : 0;
  // What this phone knows of whether their phone takes this chat's messages (#227, lib/phone-takes.ts):
  // none of a chat that appears offline, or of a message request.
  const selectedTakes = selectedIdentity && e2e ? e2e.takesOf(selectedIdentity) : null;
  // The code a server's administrator checks this chat's queue at the server by (lib/check-code.ts):
  // only once they said where to write to them.
  const selectedCheck = selectedIdentity && e2e ? checkCode(e2e.queueOf(selectedIdentity)?.sender) : null;
  const subtitle = selectedContact
    ? selectedTyping
      ? t('typing…')
      : selectedOnline
        ? selectedNearby
          ? t('Online · nearby')
          : t('Online')
        : selectedNearby
          ? t('Nearby · end-to-end encrypted')
          : selectedSeen
            ? lastSeenText(selectedSeen, now)
          : selectedTimer
            ? t('End-to-end encrypted · {time} after read', { time: timerLabel(selectedTimer) })
            : t('End-to-end encrypted')
    : '';

  // The bar under the name says less: whether they are typing, online or near, or that it is encrypted
  // (with the stopwatch beside it when the chat's messages disappear). All of it is read out.
  const headerSays = selectedTyping
    ? t('typing…')
    : selectedOnline
      ? selectedNearby
        ? t('Online · nearby')
        : t('Online')
      : selectedNearby
        ? t('Nearby')
        : selectedSeen
          ? lastSeenText(selectedSeen, now)
          : '';

  // How the open chat is protected (#136, lib/protection.ts): checked in person or not; on a linked
  // device, which is not told the phone's checks, only that it is encrypted.
  const selectedProtection: Protection =
    selectedIdentity && e2e?.verifiedAt(selectedIdentity) ? 'verified' : e2e?.onLinkedDevice() ? 'e2e' : 'unverified';

  // Checked on a call and not in person (lib/call-check.ts): said as it is.
  const selectedOnCall = !!selectedIdentity && e2e?.verifiedBy(selectedIdentity) === 'call';

  // Their devices changed and this phone has not taken it in (#187): the label and a line say so.
  const selectedDevicesAt = selectedIdentity && e2e ? e2e.devicesNew(selectedIdentity) : 0;

  // Whether the open chat's messages are post-quantum now (lib/e2e.ts pqWith), its real state, asked
  // again as messages come and go: the label says «PQ», and tapped, either way, why.
  const [selectedPq, setSelectedPq] = useState<{ of: string; pq: boolean | null } | null>(null);
  useEffect(() => {
    if (!e2e || !selectedIdentity) return;
    let on = true;
    void e2e
      .pqWith(selectedIdentity)
      .then((pq) => on && setSelectedPq((was) => (was?.of === selectedIdentity && was.pq === pq ? was : { of: selectedIdentity, pq })))
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, [e2e, selectedIdentity, messages.length, contacts]);
  const pqNow = selectedPq?.of === selectedIdentity ? selectedPq.pq : null;

  // Verify contact: the chat's details, at its safety number and the code to photograph.
  function verifySelected() {
    if (!selectedContact) return;
    setDetails(true);
    if (safety?.peer !== selectedContact) void toggleSafety(selectedContact);
  }

  // What "+" opens under the message bar: what can be sent, as tiles, then how the next message
  // goes, as rows. "Send as SMS" (a chat whose contact has a phone number linked) goes last of the
  // rows and of the send arrow's menu, a plain grey tile, as it is the one way not end-to-end encrypted.
  const tiles: ComposerTile[] = [{ key: 'photo', title: t('Photo'), icon: 'photo', onPress: () => sendPhoto('photos') }];
  if (CAN_TAKE_PHOTOS) tiles.push({ key: 'camera', title: t('Camera'), icon: 'camera', onPress: () => sendPhoto('camera') });
  tiles.push(
    { key: 'hidden-photo', title: t('Hidden photo'), icon: 'photo', onPress: () => sendPhoto('photos', true) },
    { key: 'once-photo', title: t('Photo to see once'), icon: 'photo', onPress: () => sendPhoto('photos', true, true) },
    {
      key: 'once-voice',
      title: hearOnce ? t('Voice to hear once · on') : t('Voice to hear once'),
      icon: 'talkie',
      onPress: () =>
        afterSheet(() => {
          const next = !hearOnce;
          setHearOnce(next);
          setNote(next ? t('Your next voice message goes to be heard once. Hold the microphone to record it.') : t('Voice messages go as usual again.'));
        }),
    },
    ...(CAN_TAKE_PHOTOS ? [{ key: 'once-camera', title: t('Camera, to see once'), icon: 'camera' as const, onPress: () => sendPhoto('camera', true, true) }] : []),
    { key: 'file', title: t('File'), icon: 'file', onPress: sendPickedFile },
    ...(CAN_SCAN ? [{ key: 'scan', title: t('Scan a paper'), icon: 'file' as const, onPress: sendScan }] : []),
  );
  // From the Collection: the photos and files kept encrypted in this space, or in these hidden chats.
  if (CAN_COLLECT && modules.has('collection') && selectedContact) {
    const to = selectedContact;
    tiles.push({ key: 'collection', title: t('Collection'), icon: 'collection', onPress: () => afterSheet(() => router.push(`/collection?to=${encodeURIComponent(to)}${hiddenKey ? '&hidden=1' : ''}`)) });
  }
  tiles.push(
    { key: 'sticker', title: t('Sticker'), icon: 'sticker', onPress: () => afterSheet(() => setStickering(true)) },
    { key: 'sketch', title: t('Sketch'), icon: 'sketch', onPress: () => afterSheet(() => setSketching(true)) },
  );
  if (selectedContact) tiles.push({ key: 'nudge', title: t('Nudge'), icon: 'nudge', onPress: () => afterSheet(sendNudge) });
  if (CAN_PLACE) tiles.push({ key: 'place', title: t('Location'), icon: 'place', onPress: () => afterSheet(() => setPlacing(true)) });
  if (selectedContact) tiles.push({ key: 'appointment', title: t('Appointment'), icon: 'appointment', onPress: () => afterSheet(() => setProposing({ draft: null })) });
  tiles.push({ key: 'poll', title: t('Poll'), icon: 'poll', onPress: () => afterSheet(() => setPolling(true)) });
  tiles.push({ key: 'card', title: t('Contact card'), icon: 'contact', onPress: () => afterSheet(() => setSharingCard(true)) });
  if (selectedContact) tiles.push({ key: 'reminder', title: t('Reminder'), icon: 'later', onPress: () => afterSheet(() => setRemindingThem(true)) });
  // A message on paper (lib/paper.ts): to an Erevos contact of the space, never from hidden chats, nor
  // from a linked device (what it writes is sealed for the phone).
  if (selectedIdentity && !hiddenKey && !e2e?.throughPhone()) tiles.push({ key: 'paper', title: t('On paper'), icon: 'file', onPress: () => afterSheet(() => router.push(`/paper?contact=${selectedIdentity}`)) });
  // All that waits for them in a file carried by hand, on a USB stick or a card (lib/stick-chats.ts): the same.
  if (selectedIdentity && !hiddenKey && !e2e?.throughPhone()) tiles.push({ key: 'stick', title: t('On a USB stick'), icon: 'file', onPress: () => afterSheet(() => router.push(`/stick?contact=${selectedIdentity}`)) });
  // "/" and a word (#145 Π): the same screens as the panel's, by a word in the app's language.
  const commands: SlashCommand[] = selectedContact
    ? [
        ...(CAN_PLACE ? [{ key: 'place', word: t('location'), title: t('Location'), run: () => setPlacing(true) }] : []),
        { key: 'reminder', word: t('reminder'), title: t('Reminder'), run: () => setRemindingThem(true) },
        { key: 'appointment', word: t('appointment'), title: t('Appointment'), run: () => setProposing({ draft: null }) },
        { key: 'poll', word: t('poll'), title: t('Poll'), run: () => setPolling(true) },
        ...(hiddenKey ? [] : [{ key: 'outing', word: t('outing'), title: t('New outing'), run: () => router.push('/outing?new=1') }]),
        { key: 'vanish', word: t('disappear'), title: t('Disappearing message'), run: () => setVanishing(true) },
      ]
    : [];
  const ways: ComposerWay[] = selectedContact
    ? [
        {
          key: 'vanish',
          title: t('Disappearing message'),
          description: t('Deleted once it is read'),
          icon: 'timer',
          value: vanishing ? timerLabel(vanishFor) : t('Off'),
          // On, it shows over the field, with how long; the panel gives way to it.
          onPress: () => afterSheet(() => setVanishing(true)),
        },
        {
          key: 'talkie',
          title: t('Talkie'),
          description: t('Your voice plays as soon as it arrives'),
          icon: 'talkie',
          on: talkie,
          onPress: () => toggleTalkie(selectedContact),
        },
        {
          key: 'later',
          title: t('Send later'),
          description: t('Goes at the time you choose'),
          icon: 'later',
          value: laterFor !== null ? laterLabel(laterFor) : undefined,
          onPress: () => setChoosingLater(true),
        },
        {
          key: 'safety',
          title: t('Safety message'),
          description: t('Goes only if you do not open Erevos in time'),
          icon: 'later',
          onPress: () => setChoosingSafety(true),
        },
      ]
    : [];
  if (selectedContact && chatSms.number) {
    ways.push({
      key: 'sms',
      title: t('Send as SMS'),
      description: t('Not encrypted · {number}', { number: chatSms.number }),
      icon: 'sms',
      plain: true,
      onPress: () => (draft.text().trim() ? afterSheet(() => void sendAsSms()) : setNote(t('Type the message first, then send it as an SMS.'))),
    });
  }
  // Held down, the send arrow: what is typed goes without a sound, later, or disappearing.
  const sendWays: SendWay[] = [
    {
      key: 'quiet',
      title: t('Without sound'),
      icon: 'quiet',
      hint: t('Their phone shows it without a sound or vibration. Erevos as a web app cannot tell, nor can the notice of chats that are closed (hidden chats, another space), and these sound as usual.'),
      onPress: () => void send(undefined, true),
    },
    {
      key: 'later',
      title: t('Later…'),
      icon: 'later',
      hint: t('Choose when it goes'),
      onPress: () => {
        setChoosingLater(true);
        setAttaching(true);
      },
    },
    {
      key: 'vanish',
      title: t('Disappear'),
      icon: 'timer',
      hint: t('Choose how long it stays once read, then send'),
      onPress: () => setVanishing(true),
    },
  ];
  if (selectedContact && chatSms.number) {
    sendWays.push({
      key: 'sms',
      title: t('As SMS'),
      icon: 'sms',
      hint: t('A plain SMS to {number}, not encrypted', { number: chatSms.number }),
      onPress: () => void sendAsSms(),
    });
  }

  const selectedLook = contacts.find((c) => c.identity === selectedIdentity)?.look ?? null;
  const selectedLocked = contacts.some((c) => c.identity === selectedIdentity && c.locked);
  const selectedNotify = contacts.find((c) => c.identity === selectedIdentity)?.notify ?? null;
  // Whom SMS is on for when nothing else works (lib/sms-way.ts), read as the details open.
  const [smsWay, setSmsWay] = useState<{ all: boolean; some: readonly string[] } | null>(null);
  const canSmsWay = !hiddenKey && !!linkedPhone && smsPacketsReady();
  useEffect(() => {
    if (!(details || (inPane && windowWide)) || !canSmsWay) return;
    let live = true;
    void spaceSmsLink()
      .then(async (link) => {
        await link.refresh();
        if (live) setSmsWay(link.smsWay);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [details, inPane, windowWide, canSmsWay]);
  // «Typing…» straight between the two phones (#123, lib/space-typing.ts): the space's chats, and
  // the hidden chats open, each have their links, and a link is wanted while a contact's chat is
  // open and they show online, in SPEED. Those of hidden chats send their signals as their messages go.
  useEffect(() => {
    if (hiddenKey) hiddenLinksFor(rtc, e2e, async (peer, signal) => void (await latest.current.send(peer, { more: { tl: signal } })));
    else linksFor(e2e);
  }, [e2e]);
  useEffect(() => () => (hiddenKey ? hiddenLinksFor(rtc, null) : linksFor(null)), []);
  // Files straight between the two phones, in SPEED (#275, lib/space-straight.ts): the hidden chats
  // open have their own; the space's go on whatever screen shows (app/_layout.tsx).
  const fileAgain = async (peer: string, tag: string) => {
    setMessages((list) => list.map((m) => (m.mine && m.peer === `${CONTACT_PREFIX}${peer}` && m.tag === tag ? { ...m, mark: WAITING } : m)));
    await sendWaitingNow.current(true);
  };
  useEffect(() => (hiddenKey ? undefined : onFileAgain((peer, tag) => void fileAgain(peer, tag))), []);
  useEffect(() => {
    if (!hiddenKey) return;
    hiddenStraightFor(
      e2e && {
        e2e,
        send: async (peer, signal) => void (await latest.current.send(peer, { more: { df: signal } })),
        again: async (peer, tag) => {
          if (await history.current?.fileAgain(`${CONTACT_PREFIX}${peer}`, tag)) await fileAgain(peer, tag);
        },
      },
    );
  }, [e2e]);
  useEffect(() => () => void (hiddenKey && hiddenStraightFor(null)), []);
  // A file too large to be taken by itself, about to come straight: asked while their chat shows.
  const straightAsk = useRef<(peer: string, name: string, size: number) => Promise<boolean> | null>(() => null);
  straightAsk.current = (peer, name, size) =>
    selectedIdentity !== peer || !shown || !showsNow() || gated
      ? null
      : choose(t('Take this file now?'), t('{contact} is sending «{file}», {size}, straight to this phone. If you do not take it now, it comes through the server.', { contact: label(`${CONTACT_PREFIX}${peer}`, contacts), file: cleanFileName(name), size: fileSize(size) }), t('Not now'), t('Take it'));
  useEffect(() => asksStraight((peer, file) => straightAsk.current(peer, file.name, file.size), !!hiddenKey), []);
  useEffect(() => linksShownBy(showsNow), []);
  useEffect(
    () =>
      onLinkTyping((identity, said) => {
        if (!said.g) typing.set(`${CONTACT_PREFIX}${identity}`, true);
      }, !!hiddenKey),
    [],
  );
  useEffect(() => {
    if (!directConnections || !selectedIdentity || !selectedOnline || !selectedAccepted || !appActive || !shown) return;
    (hiddenKey ? hiddenLinks() : spaceLinks(rtc))?.want(selectedIdentity);
  }, [directConnections, selectedIdentity, selectedOnline, selectedAccepted, appActive, shown, now]);
  const selectedSmsWay = !!smsWay && !!selectedIdentity && (smsWay.all || smsWay.some.includes(selectedIdentity));
  // A chat opened with its PIN keeps out of screenshots and the recent apps preview, as hidden chats do.
  const pinOpen = shown && !hiddenKey && selectedLocked && !gated;
  useEffect(() => {
    if (!pinOpen) return;
    keepPrivate('chat', true);
    return () => keepPrivate('chat', false);
  }, [pinOpen]);
  // A chat either phone set to block screenshots keeps out of them, and of the recent apps preview,
  // while it shows (Contact.shots): Android only, as lib/screen-privacy.ts says.
  const shotsBlocked = shown && !!selectedContact && selectedShots;
  useEffect(() => {
    if (!shotsBlocked) return;
    keepPrivate('shots', true);
    return () => keepPrivate('shots', false);
  }, [shotsBlocked]);
  // What is read aloud stops as its chat is left, and with the hidden chats.
  useEffect(() => stopReading, [selected, hiddenKey]);
  // One that tells of screenshots says so, as the phone tells of one while it shows (lib/shot-told.ts).
  const shotTaken = useRef(() => undefined as void);
  shotTaken.current = () => void send(0, false, shotContent());
  const shotsTold = shown && !!selectedContact && selectedShotsTell && !contacts.find((c) => c.identity === selectedIdentity)?.request;
  useEffect(() => (shotsTold ? watchShots(() => shotTaken.current()) : undefined), [shotsTold, selectedContact]);
  const selectedAvatar = contacts.find((c) => c.identity === selectedIdentity)?.avatar ?? null;
  const said = contacts.find((c) => c.identity === selectedIdentity)?.said ?? '';
  // Muted for good or for now, from the details' round button as from the list (lib/chat-list.ts).
  const selectedMuted = mutedNow(selectedNotify, Date.now());
  const ownName = contacts.find((c) => c.identity === selectedIdentity)?.ownName ?? '';
  const signAvatar = selectedAvatar?.kind === 'emoji' ? selectedAvatar : null;
  // A group or Chat with myself shown here tells its own look itself, and once it closes the chat
  // tells this one's again.
  const ownChat = (myselfShown && !!notesAt) || (!!shownGroup && !!placeWhere);
  useEffect(() => {
    if (!shown || ownChat) return;
    if (!e2e || !selectedIdentity) {
      onLook(null);
      return;
    }
    onLook({
      look: selectedLook,
      save: async (look) => {
        await e2e.setLook(selectedIdentity, look);
        setContacts(e2e.contacts());
      },
    });
  }, [shown, ownChat, e2e, selectedIdentity, selectedLook, onLook]);

  // Undo shows just above the thread's end.
  const measured = (change: Partial<typeof edges.current>) => {
    edges.current = { ...edges.current, ...change };
    setUndoAt(Math.max(0, edges.current.height - edges.current.end));
  };

  // What the back arrow and a swipe to the right do: from a page of New chat to its first one, out
  // of a chat to the list of them when it was opened from there, out of hidden chats closes them,
  // else the screen before.
  const goBack = doorBack
    ? leaveDoor
    : selected && (hiddenKey || !initial)
      ? () => setSelected(null)
      : hiddenKey && onHidden
        ? onHidden
        : leaveChat;

  if (myselfShown && notesAt) {
    return (
      <SwipeBack onBack={() => setMyselfShown(false)}>
        <MyselfChat at={notesAt} onBack={() => setMyselfShown(false)} onLook={onLook} chats={agendaChats} />
      </SwipeBack>
    );
  }

  if (shownGroup && placeWhere) {
    return (
      <SwipeBack onBack={() => setShownGroup(null)}>
        <GroupsWhereProvider value={placeWhere}>
          <GroupChat id={shownGroup} onBack={() => setShownGroup(null)} onLook={onLook} />
        </GroupsWhereProvider>
      </SwipeBack>
    );
  }

  // The relay's address and token, a second relay and invites to it: under For advanced users.
  const relayFields = () => (
    <View style={styles.section}>
      <Text variant="caption" tone="muted">
        {t('A server of your own, or one whose address and token you were given. Most people need none of this.')}
      </Text>
      <Field label={t('Server address')}>
        <Input
          value={typedRelay.shown}
          onChangeText={typedRelay.type}
          onBlur={typedRelay.done}
          placeholder="ws://computer-address:7879"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </Field>
      {isLentToken(relayToken) ? (
        <Text variant="caption" tone="muted">
          {t("A place lent on this server through a contact's link: no token of your own is needed. Type another server to use that one instead.")}
        </Text>
      ) : (
        <Field label={t('Token (optional)')}>
          <Input
            value={typedToken.shown}
            onChangeText={typedToken.type}
            onBlur={typedToken.done}
            placeholder={t('Token, if the server needs one')}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
        </Field>
      )}
      {!hiddenKey && relayUrl.trim() ? (
        <RelaySignIn
          url={relayUrl.trim()}
          token={relayToken.trim()}
          onToken={(token, name) => void tookToken(relayUrl.trim(), token, name)}
          onNote={setNote}
        />
      ) : null}
      {!hiddenKey && relayUrl.trim() && relayToken.trim() && !isLentToken(relayToken) ? (
        <RelayInvites relay={{ url: relayUrl.trim(), token: relayToken.trim() }} e2e={e2e} onNote={setNote} />
      ) : null}
      <Field label={t('Second server (optional)')}>
        <Input
          value={typedVia.shown}
          onChangeText={typedVia.type}
          onBlur={typedVia.done}
          placeholder="wss://another-relay"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </Field>
      {typedVia.shown.trim() ? (
        <Field label={t('Second server token (optional)')}>
          <Input
            value={typedViaToken.shown}
            onChangeText={typedViaToken.type}
            onBlur={typedViaToken.done}
            placeholder={t('Token, if the second server needs one')}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
        </Field>
      ) : null}
      <Text variant="caption" tone="muted">
        {t("With a second server, what you send goes through it first, encrypted for your server. Your server then never sees your phone's address, and the second server never sees who a message is for. Taking messages still goes straight to your server.")}
      </Text>
      <Button title={t('Create my server queue')} compact onPress={createOwnQueue} />
      {hiddenKey ? (
        <>
          <Field label={t('Home server for these hidden chats (optional)')}>
            <Input
              value={homeUrl}
              onChangeText={setHomeUrl}
              placeholder="wss://relay.at-home.example"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </Field>
          {homeUrl.trim() ? (
            <Field label={t('Home server token (optional)')}>
              <Input
                value={homeToken}
                onChangeText={setHomeToken}
                placeholder={t('Token, if the home server needs one')}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
              />
            </Field>
          ) : null}
          <Text variant="caption" tone="muted">
            {t("A second server with a queue of their own, which contacts write to while your server cannot be reached. It is kept with these hidden chats only, so the space knows nothing of it, and it is looked at while they are open. Use another one than the space's home server.")}
          </Text>
          <Button title={t('Save home server')} kind="secondary" compact onPress={() => void saveHome()} />
          {homeNote ? <Text variant="caption" tone="muted">{homeNote}</Text> : null}
        </>
      ) : null}
    </View>
  );

  // A contact's details: in their own screen, or beside the chat on a wide screen (#139 Δ3, the panel).
  const detailsBody = (
    <KeyboardAwareScrollView
      contentContainerStyle={[styles.sheetContent, { paddingBottom: insets.bottom + space.xl }]}
      keyboardShouldPersistTaps="handled"
      bottomOffset={space.xl}
    >
      <View style={styles.hero}>
        <Pressable
          onPress={selectedContact ? () => setOpened((now) => (now === 'picture' ? null : 'picture')) : undefined}
          accessibilityRole={selectedContact ? 'button' : undefined}
          accessibilityLabel={selectedContact ? t('Change picture') : undefined}
        >
          {selectedContact ? (
            <Halo size={104}>
              <KeyFace identity={selectedIdentity} name={contactName(selectedContact, shownContacts) ?? ''} size={104} avatar={selectedAvatar} />
            </Halo>
          ) : null}
          {selectedContact ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>✎</Text>
            </View>
          ) : null}
        </Pressable>
        <Text variant="title" numberOfLines={2} style={[styles.heroName, !contactName(selected ?? '', shownContacts) && styles.monoName]}>
          {selectedName}
        </Text>
        <View style={styles.subtitle}>
          {/* Green only once checked in person (UI review 12-13), as in Contacts. */}
          {selectedContact ? <ShieldIcon color={selectedProtection === 'verified' ? colors.success : colors.textFaint} size={12} /> : null}
          {selectedOnline ? <View style={[styles.onlineDot, { backgroundColor: colors.success }]} /> : null}
          <Text variant="caption" tone="muted">
            {subtitle}
          </Text>
        </View>
      </View>
      {selectedContact ? (
        <>
          <View style={styles.actions}>
            <QuickAction title={t('Call')} sign="☏" onPress={() => {
              setDetails(false);
              void startCall(false);
            }} />
            <QuickAction title={t('Video')} sign="▶" onPress={() => {
              setDetails(false);
              void startCall(true);
            }} />
            <QuickAction
              title={selectedMuted ? t('Unmute chat') : t('Mute chat')}
              sign={selectedMuted ? '🔔' : '🔕'}
              on={selectedMuted}
              onPress={() => void changeNotify(mutedNotify(selectedNotify, !selectedMuted)).catch((error) => setNote(errorText(error)))}
            />
            <QuickAction
              title={t('Search')}
              sign="⌕"
              onPress={() => {
                setDetails(false);
                setSearching('');
                setSearchAt(0);
              }}
            />
            <QuickAction title={t('Rename')} sign="✎" on={renaming === selectedContact} onPress={() => startRenaming(selectedContact)} />
          </View>
          {/* What the chat holds, a tab for each kind, each opening the media on it (#145 Θ5). */}
          <View style={styles.mediaTabs}>
            {DETAIL_TABS.map((tab) => {
              const n = media ? media.filter((item) => tab.kinds.includes(item.kind)).length : 0;
              return (
                <Chip
                  key={tab.label}
                  label={n > 0 ? `${t(tab.label)} ${n}` : t(tab.label)}
                  onPress={() => {
                    setDetails(false);
                    setMediaStart(tab.kinds[0]);
                    setMediaOpen(true);
                  }}
                />
              );
            })}
          </View>
          {renaming === selectedContact ? (
            <View style={styles.group}>
              <Text variant="caption" tone="muted">
                {t('A name for them, only on this phone.')}
              </Text>
              <Row>
                <Input
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  onSubmitEditing={() => void rename(selectedContact)}
                  placeholder={contacts.find((c) => `${CONTACT_PREFIX}${c.identity}` === selectedContact)?.said || t('Name')}
                  maxLength={MAX_NAME}
                  autoFocus
                  style={styles.grow}
                />
                <Button title={t('Save')} compact onPress={() => void rename(selectedContact)} />
              </Row>
            </View>
          ) : null}
          {said && said !== ownName ? (
            <Text variant="caption" tone="muted">
              {t('Calls themselves: {name}', { name: said })}
            </Text>
          ) : null}
          {opened === 'picture' ? (
            <View style={styles.group}>
              <Text variant="caption" tone="muted">
                {t('A picture for them, only on this phone. Without one, their picture is drawn from their key.')}
              </Text>
              <View style={styles.signs}>
                {AVATAR_SIGNS.map((emoji) => (
                  <Pressable
                    key={emoji}
                    onPress={() => void changeAvatar(selectedContact, { kind: 'emoji', emoji, color: signAvatar?.color ?? AVATAR_COLORS[5] })}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: signAvatar?.emoji === emoji }}
                    accessibilityLabel={emoji}
                    style={[styles.sign, signAvatar?.emoji === emoji && styles.signOn]}
                  >
                    <Text style={styles.signText}>{emoji}</Text>
                  </Pressable>
                ))}
              </View>
              {signAvatar ? (
                <View style={styles.signs}>
                  {AVATAR_COLORS.map((color) => (
                    <Pressable
                      key={color}
                      onPress={() => void changeAvatar(selectedContact, { ...signAvatar, color })}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: signAvatar.color === color }}
                      accessibilityLabel={t('Colour {color}', { color })}
                      style={[styles.swatch, { backgroundColor: color }, signAvatar.color === color && styles.swatchOn]}
                    />
                  ))}
                </View>
              ) : null}
              <Row wrap>
                <Button title={t('Photo')} kind="secondary" compact onPress={() => void choosePhoto(selectedContact, 'photos')} />
                {CAN_TAKE_PHOTOS ? <Button title={t('Take photo')} kind="secondary" compact onPress={() => void choosePhoto(selectedContact, 'camera')} /> : null}
                {selectedAvatar ? <TextButton title={t('Picture from their key')} onPress={() => void changeAvatar(selectedContact, null)} /> : null}
              </Row>
            </View>
          ) : null}
          {selectedTakes || selectedCheck ? (
            <>
              <Text variant="overline" tone="muted" style={styles.groupTitle}>
                {t('Their phone')}
              </Text>
              <View style={styles.group}>
                {selectedTakes ? <TakesDetails facts={selectedTakes} rule={<View style={styles.rule} />} online={selectedOnline} /> : null}
                {selectedTakes && selectedCheck ? <View style={styles.rule} /> : null}
                {selectedCheck ? (
                  <>
                    <DetailRow
                      title={t('Delivery check code')}
                      value={selectedCheck}
                      onPress={() => {
                        if (!CAN_COPY) return;
                        void copyText(selectedCheck).then((copied) => setNote(copied ? t('Copied. Any app that reads the clipboard can read it now.') : t('Not copied.')));
                      }}
                    />
                    <Text variant="caption" tone="muted" style={{ paddingBottom: 6 }}>
                      {t('If your messages reach the server but come late, give this code to whoever runs the server: they see how this chat’s messages wait there and when their phone last asked, even if they hide when they were last seen, never what you wrote. They will know the code came from you.')}
                    </Text>
                  </>
                ) : null}
              </View>
            </>
          ) : null}
          <Text variant="overline" tone="muted" style={styles.groupTitle}>
            {t('Chat')}
          </Text>
          <View style={styles.group}>
            <DetailRow
              title={t('Search in this chat')}
              onPress={() => {
                setDetails(false);
                setSearching('');
                setSearchAt(0);
              }}
            />
            <View style={styles.rule} />
            <DetailRow
              title={t('Media, links and files')}
              value={media && media.length > 0 ? String(media.length) : ''}
              onPress={() => {
                setDetails(false);
                setMediaStart(null);
                setMediaOpen(true);
              }}
            />
            <View style={styles.rule} />
            <DetailRow
              title={t('Go to a day')}
              onPress={() => {
                setDetails(false);
                setDayPicking(true);
              }}
            />
            <View style={styles.rule} />
            <DetailRow
              title={t('Disappearing messages')}
              value={timerLabel(selectedTimer)}
              open={opened === 'timer'}
              onPress={() => setOpened((now) => (now === 'timer' ? null : 'timer'))}
            />
            {opened === 'timer' ? (
              <View style={styles.rowMore}>
                <Text variant="caption" tone="muted">
                  {t('New messages, sent or received, disappear from both phones this long after they are read. Messages already here stay.')}
                </Text>
                <Row wrap>
                  {TIMERS.map((timer) => (
                    <Chip key={timer} label={timerLabel(timer)} selected={timer === selectedTimer} onPress={() => void changeTimer(selectedContact, timer)} />
                  ))}
                </Row>
              </View>
            ) : null}
            <View style={styles.rule} />
            <DetailRow title={t('Block screenshots')} checked={selectedShots} onPress={() => void changeShots(selectedContact, !selectedShots)} />
            <Text variant="caption" tone="muted" style={styles.rowMore}>
              {t('Screenshots and screen recordings of this chat are blocked on both phones, on Android. Either of you can turn it on or off. Erevos on an iPhone, on a computer, in a browser or on Sailfish cannot block them, and nothing stops a photo of the screen taken with another camera.')}
              {selectedShots && !CAN_KEEP_PRIVATE ? ` ${t('Erevos here cannot block them.')}` : ''}
            </Text>
            {selectedShots ? null : (
              <>
                <DetailRow title={t('Tell of screenshots')} checked={selectedShotsTell} onPress={() => void changeShots(selectedContact, false, !selectedShotsTell)} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {t('A screenshot taken of this chat is said in it, to both of you. Only an Android 14 phone or later can tell, and only of one taken with the phone’s buttons: not of a recording, an older phone, a computer or another camera. So no word of one is no promise.')}
                  {selectedShotsTell && !CAN_TELL_SHOTS ? ` ${t('This phone cannot tell of yours.')}` : ''}
                </Text>
              </>
            )}
            {canNotifyChats ? (
              <>
                <View style={styles.rule} />
                <DetailRow title={t('Notifications')} value={notifyValue(selectedNotify, !!hiddenKey)} onPress={() => setNotifying(true)} />
              </>
            ) : null}
            {canSmsWay && smsWay ? (
              <>
                <View style={styles.rule} />
                <DetailRow title={t('SMS when nothing else works')} checked={selectedSmsWay} onPress={() => void changeSmsWay(selectedContact, !selectedSmsWay)} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {t('Texts go by SMS to their number, end-to-end encrypted, only when the server, Nostr, the phones nearby and LoRa all fail. Each costs SMS, and the phone company sees who wrote to whom, and when. Both phones need Erevos as the SMS app.')}
                </Text>
              </>
            ) : null}
            {/* Shown where there is no Tor too while it is on, turned on on the phone or another device, so it can be turned off. */}
            {canTor() || selectedTor ? (
              <>
                <View style={styles.rule} />
                <DetailRow title={t('Through Tor')} checked={selectedTor} onPress={() => void changeTor(selectedContact, !selectedTor)} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {!canTor()
                    ? t('This build of Erevos has no Tor, so this chat sends nothing from here while this is on. Turn it off here, or write from the phone.')
                    : selectedTor
                      ? t('This chat goes only through Tor, on its own circuits, whatever the space’s Tor setting: the server does not see your address for it. Slower, and it waits while Tor starts. Calls do not go through Tor.')
                      : t('This chat goes as the space’s Tor setting says. Turn on to send it only through Tor.')}
                </Text>
              </>
            ) : null}
            {canChangeVoice() || selectedVoice ? (
              <>
                <View style={styles.rule} />
                <Text variant="label">{t('Change my voice')}</Text>
                <Row wrap>
                  <Chip label={t('Off')} selected={!selectedVoice} onPress={() => void changeVoice(selectedContact, null)} />
                  {VOICE_KINDS.map((kind) => (
                    <Chip key={kind} label={t(VOICE_NAMES[kind])} selected={selectedVoice === kind} onPress={() => void changeVoice(selectedContact, kind)} />
                  ))}
                </Row>
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {selectedVoice
                    ? t('Your voice messages in this chat go with your voice changed: it is hard to know by ear, though someone with the recording and time could undo some of it. The walkie-talkie keeps your voice.')
                    : t('Your voice messages in this chat go with your own voice. Change it for someone who should not know your voice.')}
                </Text>
              </>
            ) : null}
            {selectedHeal ? (
              <>
                <View style={styles.rule} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {selectedHeal}
                </Text>
              </>
            ) : null}
            <View style={styles.rule} />
            <DetailRow
              title={t('Appear offline')}
              checked={selectedHidden}
              onPress={() => void changeHidden(selectedContact, !selectedHidden)}
            />
            <Text variant="caption" tone="muted" style={styles.rowMore}>
              {selectedHidden
                ? t('They do not see when you are online, nor that their messages came or were read, until you write. You do not see when they are online either.')
                : t('They see when you are online, and which of their messages you read.')}
            </Text>
            {!hiddenKey && canLora() ? (
              <>
                <View style={styles.rule} />
                <DetailRow title={t('Over LoRa too')} checked={selectedLora} onPress={() => void changeLora(selectedContact, !selectedLora)} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {selectedLora
                    ? t('While your LoRa radio is linked, your messages to them go over LoRa too, besides the server, for when they have no internet. Each takes a few seconds of the air time LoRa allows.')
                    : t('Your messages to them go over LoRa only when the server cannot be reached, or when their messages came over LoRa within the last hour.')}
                </Text>
              </>
            ) : null}
            <View style={styles.rule} />
            <DetailRow title={t('Last seen')} checked={lastSeenOn} onPress={() => changeLastSeen(!lastSeenOn)} />
            <Text variant="caption" tone="muted" style={styles.rowMore}>
              {lastSeenOn && hiddenKey
                ? t('Your contacts here see the exact time you last had these hidden chats open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. Only in these hidden chats, with a time of their own: the space’s chats have their own switch.')
                : lastSeenOn
                  ? t('Your contacts see the exact time you last had Erevos open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. In all chats of this space; hidden chats have their own switch.')
                  : hiddenKey
                    ? t('No one here sees when you last had these hidden chats open, and you see no one’s here either. Those who saw it lose it with your next message.')
                    : t('No one sees when you last had Erevos open, and you see no one’s either. Those who saw it lose it with your next message.')}
            </Text>
            {lastSeenOn ? (
              <>
                <View style={styles.rule} />
                <DetailRow title={t('Say when I open and close Erevos')} checked={tellOpenOn} onPress={() => changeTellOpen(!tellOpenOn)} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {tellOpenOn
                    ? t('As Erevos opens, the contacts you talked with in the last 30 days, who show their own time too, are told so at once, each after a random wait of up to a minute, at most every 15 minutes. As it closes, those told while it was open, and those whose wait had not ended yet, are told when it closed. The server sees that something goes to them then, so it can tell when you open and close Erevos.')
                    : t('Your time goes only with what goes to your contacts anyway: a message, a mark that theirs came or was read, or an answer while they have your chat open. The server learns nothing new.')}
                </Text>
              </>
            ) : null}
            {!hiddenKey ? (
              <>
                <View style={styles.rule} />
                <DetailRow title={t('Say when I am writing')} checked={sayTypingOn} onPress={() => changeSayTyping(!sayTypingOn)} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {sayTypingOn
                    ? t('Contacts who show online see “typing…” while you write to them, in their chat and in groups. In SPEED it goes straight from your phone to theirs once a link between them is open, so the server never sees when you write, and each phone sees the other’s internet address, as in a call. Otherwise it goes end-to-end encrypted through the server. In all chats and groups of this space.')
                    : t('No one sees when you write, in the chats and groups of this space. You still see when they write.')}
                </Text>
              </>
            ) : null}
            {!hiddenKey ? (
              <>
                <View style={styles.rule} />
                <DetailRow title={t('Lock with a PIN')} checked={selectedLocked} onPress={() => setPinAsk(selectedLocked ? 'off' : 'on')} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {selectedLocked
                    ? t('It opens only with its PIN, and locks again once you leave it. The list shows its name with a lock, nothing of its messages, and the search finds none of them.')
                    : t('A PIN of its own for this chat, asked each time it opens.')}
                </Text>
              </>
            ) : selectedLocked ? (
              <>
                <View style={styles.rule} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {t('Its PIN asks nothing while it is in hidden chats, and asks again once it goes back to the chats.')}
                </Text>
              </>
            ) : null}
            {CAN_PREVIEW ? (
              <>
                <View style={styles.rule} />
                <DetailRow title={t('Link previews')} checked={previews} onPress={() => changePreviews(!previews)} />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {previewsTor
                    ? previews && hiddenKey
                      ? t("When you send a link, this phone fetches its page through Tor and sends its title, a line and a small picture inside the message. The site does not see this phone's internet address. Only in the hidden chats of this place.")
                      : previews
                        ? t("When you send a link, this phone fetches its page through Tor and sends its title, a line and a small picture inside the message. The site does not see this phone's internet address. In all chats of this space, not in hidden chats.")
                        : t("Links go as they are. Turned on, this phone fetches a link's page through Tor as you send it, so the site does not see this phone's internet address. The phone that gets it fetches nothing.")
                    : throughTor()
                    ? t('None while this space sends everything through Tor, unless they go through Tor too: turn on Through Tor below.')
                    : previews && hiddenKey
                      ? t("When you send a link, this phone fetches its page straight from the site and sends its title, a line and a small picture inside the message. The site sees this phone's internet address. Only in the hidden chats of this place.")
                    : previews
                      ? t("When you send a link, this phone fetches its page straight from the site and sends its title, a line and a small picture inside the message. The site sees this phone's internet address. In all chats of this space, not in hidden chats.")
                      : t("Links go as they are. Turned on, this phone fetches a link's page as you send it, and the site sees this phone's internet address. The phone that gets it fetches nothing.")}
                </Text>
                <View style={styles.rowMore}>
                  <TorSwitch
                    on={previewsTor}
                    onChange={changePreviewsTor}
                    said={previewsTor ? t('Slower, and waits while Tor starts. A page that sends you on elsewhere, or that does not let Tor in, gets no preview.') : undefined}
                  />
                </View>
              </>
            ) : null}
            <View style={styles.rule} />
            <DetailRow
              title={t('Chat look')}
              value={selectedLook ? t('Its own') : t('Same as the app')}
              onPress={() => {
                setDetails(false);
                setStyling(true);
              }}
            />
            <View style={styles.rule} />
            <DetailRow
              title={t('Starred messages')}
              value={starredHere.length > 0 ? String(starredHere.length) : ''}
              open={opened === 'starred'}
              onPress={() => setOpened((now) => (now === 'starred' ? null : 'starred'))}
            />
            {opened === 'starred' ? (
              <View style={styles.rowMore}>
                {starredHere.length === 0 ? (
                  <Text variant="caption" tone="muted">
                    {t('No starred messages. Press and hold a message in a chat, then tap Star.')}
                  </Text>
                ) : null}
                {starredHere.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      setDetails(false);
                      setTimeout(() => goTo(m.peer, m.tag), 300);
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.found, pressed && { opacity: 0.6 }]}
                  >
                    <Text numberOfLines={2}>{messageLine(m)}</Text>
                    <Text variant="caption" tone="muted">
                      {`${m.mine ? t('You') : selectedName} · ${dayLabel(m.at)} ${clock(m.at)}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={styles.rule} />
            <DetailRow title={t('Export chat')} onPress={() => void exportChat()} />
            {chatSms.number ? (
              <>
                <View style={styles.rule} />
                <DetailRow
                  title={t('Plain SMS')}
                  value={chatSms.number}
                  onPress={() => {
                    setDetails(false);
                    setAttaching(false);
                    router.push(plainSmsHref(chatSms.number));
                  }}
                />
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {t('The SMS with this number show in the chat too, marked SMS. This opens their SMS conversation, to write one when there is no internet, say. An SMS is not encrypted: the phone company can read it.')}
                </Text>
              </>
            ) : null}
          </View>
          {archive && selectedIdentity ? (
            <>
              <Text variant="overline" tone="muted" style={styles.groupTitle}>
                {t('Imported chats')}
              </Text>
              <View style={styles.group}>
                {importedChats.map((chat) => {
                  const title = chat.title || SOURCE_LABELS[chat.source];
                  return (
                    <View key={chat.id} style={styles.importedChat}>
                      <Text variant="bodyStrong">{title}</Text>
                      <Text variant="caption" tone="muted">
                        {SOURCE_LABELS[chat.source]}, {plural(chat.count, '{n} message', '{n} messages')}.{' '}
                        {hiddenKey || chat.inChat ? t('Kept only in this chat.') : t('Also in Settings → Data and devices → Imported chats.')}
                      </Text>
                      <Row wrap>
                        {/* Hidden chats' imports are in no list: they show only in their chat, or are deleted. */}
                        {hiddenKey ? null : chat.inChat ? (
                          <TextButton
                            title={t('Show in Imported chats too')}
                            onPress={() => void changeImported(() => archive.link(chat.id, selectedIdentity, false))}
                          />
                        ) : (
                          <TextButton title={t('Keep only in the chat')} onPress={() => void changeImported(() => archive.link(chat.id, selectedIdentity, true))} />
                        )}
                        {hiddenKey ? null : (
                          <TextButton
                            title={t('Unlink')}
                            onPress={() =>
                              void changeImported(
                                () => archive.link(chat.id, ''),
                                t('It no longer shows in this chat. Settings → Data and devices → Imported chats keeps it.'),
                              )
                            }
                          />
                        )}
                        <TextButton title={t('Delete')} onPress={() => removeImported(chat.id, title)} />
                      </Row>
                      <View style={styles.rule} />
                    </View>
                  );
                })}
                {sharing.length > 0 && !importFlow.found ? (
                  <DetailRow title={t('Share with {name}', { name: selectedName })} onPress={() => void shareImported()} />
                ) : null}
                {importFlow.found ? (
                  <FoundExport flow={importFlow} />
                ) : (
                  <DetailRow title={t('Import a chat here')} value={importFlow.busy ? '…' : ''} onPress={() => void importFlow.pick()} />
                )}
                <Text variant="caption" tone="muted" style={styles.rowMore}>
                  {importSaid ||
                    t('A chat exported from Telegram, WhatsApp or Viber, to read here ahead of the new messages, with its photos, videos and voice messages. It stays on this phone, unless you share it with them: then it goes to them alone, end-to-end encrypted.')}
                </Text>
              </View>
            </>
          ) : null}
          <Text variant="overline" tone="muted" style={styles.groupTitle}>
            {t('Privacy')}
          </Text>
          <View style={styles.group}>
            <DetailRow
              title={t('Safety number')}
              value={
                (safety?.peer === selectedContact ? safety.verified : (e2e?.verifiedAt(selectedContact.slice(CONTACT_PREFIX.length)) ?? 0))
                  ? e2e?.verifiedBy(selectedContact.slice(CONTACT_PREFIX.length)) === 'touch'
                    ? t('Verified by touch')
                    : selectedOnCall
                      ? t('Verified on a call')
                      : t('Verified')
                  : e2e?.onLinkedDevice()
                    ? // A check made on the phone is not told to its devices (FABLE! υ1): here, no word of it either way.
                      t('End-to-end encrypted')
                    : t('Added · not verified yet')
              }
              open={safety?.peer === selectedContact}
              onPress={() => void toggleSafety(selectedContact)}
            />
            {safety?.peer === selectedContact ? (
              <View style={styles.rowMore}>
                <Text variant="caption" tone="muted">
                  {t('Compare it with theirs, in person or on a call: if both phones show the same, no one is in between.')}
                </Text>
                {safety.verified || e2e?.onLinkedDevice() ? null : (
                  <Text variant="caption" tone="muted">
                    {t('Far from each other? Call them here and tap Verify in the call: both phones show six pictures to compare.')}
                  </Text>
                )}
                <WhyLink id="safety" />
                <Text selectable variant="mono" style={styles.safety}>
                  {safety.number.split(' ').reduce((lines, group, i) => lines + (i === 0 ? '' : i % 4 === 0 ? '\n' : '  ') + group, '')}
                </Text>
                <Text variant="caption" tone={safety.verified ? undefined : 'muted'}>
                  {safety.verified
                    ? selectedOnCall
                      ? e2e?.verifiedPq(safety.peer.slice(CONTACT_PREFIX.length))
                        ? t('Checked on a call on {day}, by the same six pictures, with the post-quantum keys too. In person is surer.', { day: dayText(safety.verified) })
                        : t('Checked on a call on {day}, by the same six pictures. In person is surer.', { day: dayText(safety.verified) })
                      : e2e?.verifiedPq(safety.peer.slice(CONTACT_PREFIX.length))
                      ? t('Checked in person on {day}, by the code on their phone, with the post-quantum keys too.', { day: dayText(safety.verified) })
                      : t('Checked in person on {day}, by the code on their phone.', { day: dayText(safety.verified) })
                    : t('Not checked in person yet.')}
                </Text>
                {!safety.verified && e2e?.phoneBySms(safety.peer.slice(CONTACT_PREFIX.length)) ? (
                  <Text variant="caption">
                    {t('Their number was linked by an SMS invite. The number an SMS says it comes from can be faked: compare the code before you trust that this is them.')}
                  </Text>
                ) : null}
                <Text variant="caption" tone="muted">
                  {t('Or check it with codes, side by side: take a photo of the code on their phone, and let them take one of this. Each phone marks the other once it matches; nothing is sent.')}
                </Text>
                {touchCheck ? (
                  <TouchFlow
                    text={shown ? touchText('v', safety.code) : null}
                    want={['v']}
                    onDone={(touched) => void verifyFromTouch(selectedContact, touched.what)}
                    other={t('On the other phone: this chat → Safety number → Touch phones.')}
                    mine={() => t('Their code came')}
                    theirs={() => t('The other phone is taking yours…')}
                    onQr={() => setTouchCheck(false)}
                    qrLine={t('Compare QR codes instead.')}
                  />
                ) : (
                  <QrCode text={safety.code} size={180} />
                )}
                <Row wrap>
                  {canTouch() && !touchCheck ? <Button title={t('Touch phones')} compact onPress={() => setTouchCheck(true)} /> : null}
                  {CAN_TAKE_PHOTOS ? (
                    <Button title={t('Take a photo of their code')} kind="secondary" compact onPress={() => void verifyFromQr(selectedContact, 'camera')} />
                  ) : null}
                  <Button title={t('Choose a photo of their code')} kind="secondary" compact onPress={() => void verifyFromQr(selectedContact, 'photos')} />
                  {safety.verified ? (
                    <TextButton title={t('Take the mark off')} onPress={() => void unverify(selectedContact)} />
                  ) : null}
                </Row>
                {safety.note ? (
                  <Text variant="caption" tone="muted">
                    {safety.note}
                  </Text>
                ) : null}
                {safety.devices > 0 ? (
                  <Text variant="caption" tone="muted">
                    {t('The list of their linked devices last changed on {day}. Your messages go to each place in it too, used by a device or not. If they did not link or unlink one then, ask them.', { day: dayText(safety.devices) })}
                  </Text>
                ) : null}
              </View>
            ) : null}
            <View style={styles.rule} />
            {selectedLink !== undefined ? (
              <Text variant="caption" tone="muted" style={styles.rowMore}>
                {selectedLink
                  ? t('They came by your link {name}, and know you only by it: they are not told your name or number, and you can be in no group or introduction with them here.', { name: selectedLink })
                  : t('They came by a link you deleted, and know you only by it: they are not told your name or number, and you can be in no group or introduction with them here.')}
              </Text>
            ) : null}
            {selectedLink === undefined ? <DetailRow
              title={t('Introduce to a contact')}
              open={introducing !== null}
              onPress={() => {
                setIntroducing((now) => (now === null ? '' : null));
                setIntroNote('');
              }}
            /> : null}
            {introducing !== null ? (
              <View style={styles.rowMore}>
                <Text variant="caption" tone="muted">
                  {t('Choose whom to introduce them to. Each is asked in your chat with them, and sees the name you gave the other; they become contacts only if both say yes. Neither learns whether the other said no.')}
                </Text>
                <ContactPicker
                  contacts={contacts
                    .filter((c) => !c.request && c.link === undefined && `${CONTACT_PREFIX}${c.identity}` !== selectedContact)
                    .map((c) => ({ identity: c.identity, name: c.name }))}
                  chosen={new Set(introducing ? [introducing] : [])}
                  onToggle={(identity) => setIntroducing((now) => (now === identity ? '' : identity))}
                />
                {introducing ? <Button title={t('Ask both')} compact onPress={() => void startIntro(selectedContact, introducing)} /> : null}
              </View>
            ) : null}
            {e2e && introTick >= 0
              ? introsMade(e2e, selectedContact.slice(CONTACT_PREFIX.length)).map((made) => (
                  <Text key={made.i} variant="caption" tone="muted" style={styles.rowMore}>
                    {made.end === 'went'
                      ? t('{a} and {b}: both said yes.', { a: label(`${CONTACT_PREFIX}${made.a}`, contacts), b: label(`${CONTACT_PREFIX}${made.b}`, contacts) })
                      : made.end === 'no'
                        ? t('{a} and {b}: one said no.', { a: label(`${CONTACT_PREFIX}${made.a}`, contacts), b: label(`${CONTACT_PREFIX}${made.b}`, contacts) })
                        : t('{a} and {b}: waiting for their answers.', { a: label(`${CONTACT_PREFIX}${made.a}`, contacts), b: label(`${CONTACT_PREFIX}${made.b}`, contacts) })}
                  </Text>
                ))
              : null}
            {introNote ? (
              <Text variant="caption" tone="muted" style={styles.rowMore}>
                {introNote}
              </Text>
            ) : null}
            {!hiddenKey ? (
              <>
                <View style={styles.rule} />
                <DetailRow
                  title={t('Move to hidden chats')}
                  open={opened === 'move'}
                  onPress={() => {
                    setOpened((now) => (now === 'move' ? null : 'move'));
                    setMoveNote('');
                    setStartingNew(false);
                    setNewPocket(null);
                  }}
                />
                {opened === 'move' ? (
                  <View style={styles.rowMore}>
                    <Text variant="caption" tone="muted">
                      {t('The chat leaves this list and goes into the hidden chats, encrypted with their PIN. To open them, type the PIN in the search on the home screen and press Enter. Nothing shows that they exist.')}
                    </Text>
                    {/* #213: a moved chat is the same link, not a second one. */}
                    <Text variant="caption" tone="muted">
                      {t('It stays the one chat you have with them, with the same key. Add them again among your chats and they write only there: this hidden chat hears nothing more from them. For a hidden chat apart from your other one, add them from inside the hidden chats.')}
                    </Text>
                    <Input
                      value={pinDraft}
                      onChangeText={(text) => {
                        setPinDraft(text);
                        setMoveNote('');
                      }}
                      placeholder={t('PIN of the hidden chats, {n} or more characters', { n: MIN_PIN })}
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      onSubmitEditing={() => !startingNew && void moveToHidden(selectedContact, pinDraft, null)}
                    />
                    {startingNew && pinDraft.length > 0 && pinDraft.length < NEW_PIN_LEAST ? (
                      <Text variant="caption" tone="muted">
                        {t('A new PIN needs {n} characters at least: someone who often holds your phone open could guess a shorter one in a few weeks.', { n: NEW_PIN_LEAST })}
                      </Text>
                    ) : null}
                    {weakNewPin ? (
                      <Text variant="caption" tone={weakPinSeen === pinDraft ? undefined : 'muted'} color={weakPinSeen === pinDraft ? colors.danger : undefined}>
                        {t(WEAK_SECRET)}
                      </Text>
                    ) : null}
                    {startingNew ? (
                      <>
                        <Text variant="caption" tone="muted">
                          {t('Pick a place for them, 1 to {n}, and remember it: Erevos cannot tell which are used.', { n: POCKETS })}
                        </Text>
                        <Row wrap>
                          {Array.from({ length: POCKETS }, (_, place) => (
                            <Chip key={place} label={t('Place {n}', { n: place + 1 })} selected={newPocket === place} onPress={() => setNewPocket(place)} />
                          ))}
                        </Row>
                        {newPocket !== null ? (
                          <Text variant="caption" style={{ color: colors.danger }}>
                            {t('New hidden chats start in place {n} with this PIN. If that place held hidden chats, they can no longer be opened.', { n: newPocket + 1 })}
                          </Text>
                        ) : null}
                      </>
                    ) : null}
                    {moveNote ? (
                      <Text variant="caption" style={{ color: colors.danger }}>
                        {moveNote}
                      </Text>
                    ) : null}
                    <Row wrap>
                      <Button
                        title={weakNewPin && weakPinSeen === pinDraft ? t('Use it anyway') : startingNew ? t('Start and move') : t('Move')}
                        compact
                        loading={moving}
                        disabled={pinDraft.length < (startingNew ? NEW_PIN_LEAST : MIN_PIN) || (startingNew && newPocket === null)}
                        onPress={() => {
                          if (weakNewPin && weakPinSeen !== pinDraft) return setWeakPinSeen(pinDraft);
                          void moveToHidden(selectedContact, pinDraft, startingNew ? newPocket : null);
                        }}
                      />
                      <Button
                        title={startingNew ? t('Cancel') : t('New hidden chats')}
                        kind="secondary"
                        compact
                        disabled={moving}
                        onPress={() => {
                          setStartingNew((on) => !on);
                          setNewPocket(null);
                        }}
                      />
                    </Row>
                    <Text variant="caption" tone="muted">
                      {t('Their phone is told at once where to write from now on. A message they send in that moment may not come.')}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.rule} />
                <DetailRow
                  title={t('Move to another space')}
                  open={opened === 'space'}
                  onPress={() => {
                    setOpened((now) => (now === 'space' ? null : 'space'));
                    setMoveNote('');
                    setPasswordDraft('');
                    setRelayOffer(false);
                  }}
                />
                {opened === 'space' ? (
                  <View style={styles.rowMore}>
                    <Text variant="caption" tone="muted">
                      {t("The chat leaves this space with its messages, name, picture and look, and goes into the space whose password you type, encrypted with that space's key. That space stays closed, and nothing here shows whether there is one. The safety number stays the same.")}
                    </Text>
                    <Input
                      value={passwordDraft}
                      onChangeText={(text) => {
                        setPasswordDraft(text);
                        setMoveNote('');
                        setRelayOffer(false);
                      }}
                      placeholder={t('Password of the other space')}
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      onSubmitEditing={() => void moveToOtherSpace(selectedContact, passwordDraft)}
                    />
                    {moveNote ? (
                      <Text variant="caption" style={{ color: colors.danger }}>
                        {moveNote}
                      </Text>
                    ) : null}
                    {relayOffer ? (
                      <Text variant="caption" tone="muted">
                        {t("That space has no server yet. It can take this space's server, and keep it: the server can then tell that both spaces are on one phone.")}
                      </Text>
                    ) : null}
                    <Row wrap>
                      {relayOffer ? (
                        <Button title={t("Move with this space's server")} compact loading={moving} onPress={() => void moveToOtherSpace(selectedContact, passwordDraft, true)} />
                      ) : (
                        <Button title={t('Move')} compact loading={moving} disabled={passwordDraft.length < MIN_PIN} onPress={() => void moveToOtherSpace(selectedContact, passwordDraft)} />
                      )}
                    </Row>
                    <Text variant="caption" tone="muted">
                      {t('Their phone is told at once where to write from now on. A message they send in that moment may not come.')}
                    </Text>
                  </View>
                ) : null}
              </>
            ) : (
              <>
                <View style={styles.rule} />
                <DetailRow
                  title={t('Move back to my chats')}
                  open={opened === 'back'}
                  onPress={() => {
                    setOpened((now) => (now === 'back' ? null : 'back'));
                    setMoveNote('');
                  }}
                />
                {opened === 'back' ? (
                  <View style={styles.rowMore}>
                    <Text variant="caption" tone="muted">
                      {t('The chat leaves the hidden chats with its messages, name, picture and look, and shows again among the chats of this space, which anyone who opens Erevos with its password sees. The safety number stays the same.')}
                    </Text>
                    {moveNote ? (
                      <Text variant="caption" style={{ color: colors.danger }}>
                        {moveNote}
                      </Text>
                    ) : null}
                    <Row wrap>
                      <Button title={t('Move')} compact loading={moving} onPress={() => void moveToSpace(selectedContact)} />
                    </Row>
                    <Text variant="caption" tone="muted">
                      {t('Their phone is told at once where to write from now on. A message they send in that moment may not come.')}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </View>
          <View style={[styles.group, styles.groupGap]}>
            <DetailRow
              title={t('Delete messages')}
              danger
              onPress={() => {
                setDetails(false);
                deleteMessages(selectedContact);
              }}
            />
            <DetailRow title={t('Delete contact')} danger onPress={() => deleteContact(selectedContact, false)} />
            <DetailRow title={t('Block contact')} danger onPress={() => deleteContact(selectedContact, true)} />
          </View>
        </>
      ) : null}
    </KeyboardAwareScrollView>
  );

  // The thread's rows as its list draws them (components/message-list.tsx), each by its place among
  // the rows: what was imported, with its line above and «Continued in Erevos», then the chat.
  const drawRow = (row: ThreadRow<Message, LinkedMessage> & Gathered<Message>) => {
    if (row.kind === 'importedHead') {
      return (
        <Text variant="caption" tone="muted" style={styles.divider}>
          {t('Imported from {from}: only on this phone, only to read.', { from: importedFrom })}
        </Text>
      );
    }
    if (row.kind === 'continued') {
      return (
        <Text variant="caption" tone="muted" style={styles.divider}>
          {t('Continued in Erevos')}
        </Text>
      );
    }
    if (row.kind === 'imported') {
      const { message, index: i } = row;
      const before = i === 0 ? undefined : imported[i - 1];
      const after = imported[i + 1];
      const newDay = !!message.at && (!before?.at || dayOf(before.at) !== dayOf(message.at));
      // The last of a run from one side, or one writer of a group, gets the bubble's tail.
      const tail = !after || after.mine !== message.mine || after.sender !== message.sender || (!!after.at && !!message.at && dayOf(after.at) !== dayOf(message.at));
      const sender = importedGroup && !message.mine && message.sender && (newDay || before?.sender !== message.sender) ? message.sender : '';
      const sound = playingFile !== null && message.files.some((file) => file.id === playingFile) ? playingFile : null;
      return (
        <ImportedLine
          message={message}
          index={i}
          sender={sender}
          name={selectedName}
          newDay={newDay}
          tail={tail}
          lit={lit === importedTag(i)}
          photos={photos}
          playing={sound}
          played={sound ? played : 0}
          styles={styles}
          b={b}
          colors={colors}
          acts={rowActs}
        />
      );
    }
    const { line, index: i } = row;
    const before = i === 0 ? undefined : lines[i - 1];
    // After photos sent together comes what is after the last of them.
    const after = lines[i + (row.album?.length ?? 1) + (row.said ? 1 : 0)];
    const newDay = !before || dayOf(before.at) !== dayOf(line.at);
    // The last of a run from one side gets the bubble's tail, and room after it; an SMS and a
    // message of the chat are never one run.
    const tail = !after || after.mine !== line.mine || after.kind !== line.kind || dayOf(after.at) !== dayOf(line.at);
    if (line.kind === 'sms') {
      const id = smsLineId(line.sms);
      return <SmsLine sms={line.sms} earlier={!!line.earlier} newDay={newDay} tail={tail} lit={lit === id} name={selectedName} styles={styles} b={b} colors={colors} acts={rowActs} />;
    }
    const message = line.message;
    return (
      <MessageLine
        message={message}
        quoted={message.re ? byTag.get(message.re) : undefined}
        name={selectedName}
        newDay={newDay}
        tail={tail}
        lit={lit === message.id || !!row.album?.some((m) => m.id === lit) || (!!row.said && row.said.id === lit)}
        played={voiceOf(message)?.played ?? null}
        rate={voiceOf(message)?.rate ?? 1}
        words={message.voice ? wordsOf.get(message.id) : undefined}
        photo={message.file ? photos[message.file.id] : undefined}
        album={row.album}
        said={row.said}
        albumPhotos={row.album ? photos : undefined}
        albumTaking={row.album ? taking : undefined}
        chosenOnes={(row.album || row.said) && selection.on ? selection.chosen : undefined}
        taking={taking[`${message.peer}|${message.tag}`] ?? (message.file?.history ? shareShown[`${message.peer}|${message.tag}`] : undefined)}
        stranger={strangers.has(message.peer)}
        plays={lines.length - i <= PLAYS_LAST}
        canAnswer={theyHave(message)}
        waits={scheduled(message)}
        choosing={selection.on}
        chosen={selection.on && selection.chosen.has(message.id)}
        answers={threadRoot ? 0 : (threadAnswers.get(message.tag) ?? 0)}
        answerPeople={threadPeople.get(message.tag)}
        holds={placeHeld && isInviteCame(message.text)}
        styles={styles}
        b={b}
        colors={colors}
        acts={rowActs}
      />
    );
  };
  // Where the chat was left, as a row of the thread: the first of their messages that was new as it opened.
  const leftId = left.current.peer === selected && left.current.tag ? visible.find((m) => m.peer === selected && m.tag === left.current.tag)?.id : undefined;
  const leftKey = leftId === undefined || !left.current.tag ? null : (albumHome.get(left.current.tag) ?? rowKeyOf(left.current.tag, leftId));

  return (
    <SwipeBack onBack={goBack}>
      <View style={panel ? styles.withPanel : styles.fill}>
      <View style={styles.container} onLayout={(event) => measured({ height: event.nativeEvent.layout.height })}>
        <ScreenModal visible={styling && shown} animationType="slide" statusBarTranslucent onRequestClose={() => setStyling(false)}>
          <ScreenBackdrop>
            <View style={{ flex: 1, backgroundColor: colors.ground }}>
              <AppearanceEditor
                title={selectedName ? t('Look of {name}', { name: selectedName }) : t('Look of this chat')}
                top={
                  <View style={styles.section}>
                    {look.clear ? null : (
<Text variant="caption" tone="muted">
                      {selectedLook
                        ? t('This chat has its own look, kept only on this phone. The rest of the app keeps its own.')
                        : t("This chat follows the app's look. Change anything below to give it its own.")}
                    </Text>
)}
                    <Row wrap>
                      <Button title={t('Done')} compact onPress={() => setStyling(false)} />
                      {selectedLook && e2e ? (
                        <TextButton
                          title={t('Same as the app')}
                          onPress={() => {
                            void e2e.setLook(selectedIdentity, null).then(() => setContacts(e2e.contacts()));
                          }}
                        />
                      ) : null}
                    </Row>
                  </View>
                }
              />
            </View>
          </ScreenBackdrop>
        </ScreenModal>
        <ScreenModal
          visible={details && shown && !!selected && !panel}
          animationType="slide"
          statusBarTranslucent
          onRequestClose={() => closeDetails()}
        >
          <ScreenBackdrop>
            <SwipeBack onBack={() => closeDetails()}>
              <View style={{ flex: 1, backgroundColor: colors.ground }}>
                <View style={styles.sheetBar}>
                  <BackButton onPress={() => closeDetails()} />
                  <Text variant="heading" style={styles.grow}>
                    {t('Details')}
                  </Text>
                  <TextButton title={t('Done')} onPress={() => closeDetails()} />
                </View>
                {detailsBody}
              </View>
            </SwipeBack>
          </ScreenBackdrop>
        </ScreenModal>
        <WebsiteLink
          visible={webLinking && shown && !hiddenKey && !!ownLink}
          onClose={() => setWebLinking(false)}
          contactLink={ownLink}
          name={e2e?.invitedAs() ?? ''}
          onNote={setNote}
        />
        <Sheet visible={showQr && shown && !!ownLink} onClose={() => setShowQr(false)} title={t('My QR code')}>
          {ownLink ? <QrCode text={card && !bigQr ? card : ownLink} size={240} /> : null}
          <Text variant="caption" tone="muted">
            {t("Scan it with the other phone's camera and open the link in Erevos. If the camera only shows the text, copy it and paste it under Add a contact, on New chat, on that phone.")}
          </Text>
          {card && !bigQr && cardNfc === 'on' ? (
            <Text variant="caption" tone="muted">
              {t('Or hold the back of their phone to the back of yours: their phone opens your contact link.')}
            </Text>
          ) : card && !bigQr && cardNfc === 'off' ? (
            <Text variant="caption" tone="muted">
              {t('Turn on NFC in Android\'s settings to give it by touching phones too.')}
            </Text>
          ) : null}
          {card ? (
            <>
              <DetailRow title={t('Large QR code, for no internet')} checked={bigQr} onPress={() => setBigQr(!bigQr)} />
              <Text variant="caption" tone="muted">
                {bigQr
                  ? t('The whole contact link, with your keys: it works near, with no internet, but some cameras cannot read it.')
                  : t('Small, so any camera reads it, and good once: the first to scan it is your contact at once; anyone after writes a message request first.')}
              </Text>
            </>
          ) : null}
          <Row wrap>
            <Button title={t('Done')} compact onPress={() => setShowQr(false)} />
            {ownLink ? (
              <Button
                title={Platform.OS === 'web' ? t('Copy my contact link') : t('Share my contact link')}
                kind="secondary"
                compact
                onPress={() => void shareMine(ownLink)}
              />
            ) : null}
          </Row>
        </Sheet>
        {/* The chat's bar, on the bars' glass from the top of the screen, behind the status bar. */}
        <View style={[styles.topBar, { marginTop: -(insets.top + space.sm), paddingTop: insets.top + 2 }, barBlur, barGround]}>
          <GlassUnder />
          {hiddenKey ? (
            <Text variant="overline" tone="muted" style={styles.kicker}>
              {t('Hidden chats')}
            </Text>
          ) : null}
          {selected && selection.on ? (
            <SelectBar
              count={chosenMessages.length}
              onCancel={selection.clear}
              onAll={() => selection.set(visible.filter((m) => !m.sending).map((m) => m.id))}
              onCopy={CAN_COPY && chosenMessages.length > 0 ? () => copyChosen(chosenMessages) : undefined}
              onForward={chosenMessages.length > 0 && chosenMessages.every(forwardable) ? () => startForward(chosenMessages) : undefined}
              onDelete={chosenMessages.length > 0 ? () => deleteChosen(chosenMessages) : undefined}
            />
          ) : (
            <View style={[styles.header, look.clear && CLEAR_BAR_WRAP]}>
              <BackButton onPress={threadRoot ? () => setThreadRoot(null) : goBack} />
              {selected ? (
                <Pressable
                  style={({ pressed }) => [styles.who, pressed && styles.pressed]}
                  onPress={() => setDetails(true)}
                  accessibilityRole="button"
                  accessibilityLabel={selectedContact ? `${selectedName}, ${subtitle}` : selectedName}
                  accessibilityHint={t('Chat details')}
                >
                  {namesKnown ? (
                    <KeyFace identity={selectedIdentity} name={contactName(selected, shownContacts) ?? ''} size={narrow ? 36 : 40} avatar={selectedAvatar} />
                  ) : (
                    <View style={{ width: narrow ? 36 : 40, height: narrow ? 36 : 40 }} />
                  )}
                  <View style={styles.grow}>
                    <Text variant="heading" numberOfLines={look.clear ? 2 : 1} style={[styles.name, namesKnown && !contactName(selected, shownContacts) && styles.monoName]}>
                      {!namesKnown ? ' ' : threadRoot ? t('Thread · {name}', { name: selectedName }) : selectedName}
                    </Text>
                    {selectedContact ? (
                      <View style={styles.subtitle}>
                        {/* How the chat is protected, as every chat says it (#136); tapped, what that means. */}
                        {!selectedTyping ? (
                          <ProtectionLabel level={selectedProtection} name={selectedName} short={!!headerSays} onVerify={() => verifySelected()} devicesAt={selectedDevicesAt} pq={pqNow} onCall={selectedOnCall} />
                        ) : null}
                        {selectedOnline ? <View style={[styles.onlineDot, { backgroundColor: colors.success }]} /> : null}
                        {selectedTimer ? <TimerIcon color={colors.textMuted} size={11} /> : null}
                        {selectedTyping ? <TypingDots color={colors.accentText} /> : null}
                        {headerSays ? (
                          <Text variant="caption" numberOfLines={1} color={selectedTyping ? colors.accentText : colors.textMuted} style={styles.grow}>
                            {headerSays}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                    {/* Clear view (Κ7 3): checked in person, said in words under the name. */}
                    {selectedContact && look.clear && selectedProtection === 'verified' ? (
                      <Text variant="label" color={colors.success}>
                        {`✓ ${t('Verified contact')}`}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ) : (
                <Text variant="title" numberOfLines={1} style={styles.grow}>
                  {door === 'touch'
                    ? t('Touch phones')
                    : door === 'near'
                    ? t('They are beside me')
                    : door === 'far'
                      ? t('They are far away')
                      : door === 'code'
                        ? t('I have their code')
                        : door === 'link'
                          ? t('My link')
                          : door === 'blocked'
                            ? t('Blocked contacts')
                            : door === 'advanced'
                              ? t('For advanced users')
                              : hiddenKey
                                ? t('Hidden chats')
                                : t('Add a contact')}
                </Text>
              )}
              {/* Easy-read view (#201): the calls and ⋯ on a row of their own under the name. */}
              <ClearActions>
              {selectedContact ? (
                <>
                  {dialTo ? <DialTile number={dialTo} onFailed={setNote} /> : null}
                  {/* Clear view (Κ4): one call button, «Call»; video calls stay in the chat's details. */}
                  {!look.clear ? (
                    <ShortcutTile label={t('Video call')} spoken={t('Video call to {name}', { name: selectedName })} tint="blue" onPress={() => void startCall(true)}>
                      <VideoSign />
                    </ShortcutTile>
                  ) : null}
                  <ShortcutTile label={look.clear ? t('Call') : t('Voice call')} spoken={t('Voice call to {name}', { name: selectedName })} tint="green" onPress={() => void startCall(false)}>
                    <PhoneSign />
                  </ShortcutTile>
                </>
              ) : null}
              {selected ? (
                // Apart from the calls, so a slip calls no one; upright on Android, as its apps have it.
                <View style={look.clear ? null : styles.moreGap}>
                  <IconButton label={t('Chat details')} word={t('Details')} onPress={() => setDetails(true)}>
                    <MoreIcon color={colors.text} size={Platform.OS === 'web' ? 20 : 18} upright={Platform.OS !== 'web'} />
                  </IconButton>
                </View>
              ) : hiddenKey && onChangePassword && door === 'root' ? (
                <View style={styles.headerLinks}>
                  {modules.has('collection') ? (
                    <ShortcutTile label={t('Collection')} tint="blue" onPress={() => router.push('/collection?hidden=1')}>
                      <CollectionSign tint="blue" />
                    </ShortcutTile>
                  ) : null}
                  <TextButton title={t('Contacts')} onPress={() => router.push('/contacts?hidden=1')} />
                  <TextButton title={t('Change PIN')} onPress={onChangePassword} />
                </View>
              ) : null}
              </ClearActions>
            </View>
          )}
        </View>
        {!selected ? (
          <ScrollView key={door} style={styles.top} contentContainerStyle={styles.topContent} keyboardShouldPersistTaps="handled">
            {door === 'root' ? (
              <>
                {/* At the top (#12): a name finds a contact below, a pasted link adds them. Hidden chats list no faces, so there it is for a link only. */}
                {/* Not before the place is read: a phone with no relay would show this screen for a moment, then the newcomer's. */}
                {loaded && !newcomer ? (
                  <Row>
                    <Input
                      value={contactDraft}
                      onChangeText={setContactDraft}
                      placeholder={hiddenKey ? t('Paste their contact link or invite') : t('Name, or paste a link')}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.grow}
                    />
                    {draftIsLink || (hiddenKey && findTyped) ? <Button title={t('Add')} compact onPress={() => addContact()} /> : null}
                  </Row>
                ) : null}
                {hiddenKey ? (
                  // As home lists the space's chats (app/index.tsx), Chat with myself first.
                  <View>
                    {/* What is archived, in place of the list until tapped again. */}
                    {placeOrdered?.archived.length || placeArchive ? (
                      <Row wrap>
                        <Chip label={t('Archived · {n}', { n: placeOrdered?.archived.length ?? 0 })} selected={placeArchive} onPress={() => setPlaceArchive(!placeArchive)} />
                      </Row>
                    ) : null}
                    {notesAt && !placeArchive ? (
                      <CalendarAsks
                        asks={asks}
                        place={notesAt.place}
                        nameOf={(chat) => (chat.startsWith('group:') ? placeGroupList.find((g) => `group:${g.id}` === chat)?.name : contacts.some((c) => `${CONTACT_PREFIX}${c.identity}` === chat) ? label(chat, contacts) : undefined)}
                        send={(...what) => hiddenEvents.current.send(...what)}
                        cancel={(chat, i) => hiddenEvents.current.cancel(chat, i)}
                        onAsks={setAsks}
                        onSaid={setNote}
                      />
                    ) : null}
                    {placeNotes !== null && !placeArchive ? <MyselfRow notes={placeNotes} onOpen={() => setMyselfShown(true)} /> : null}
                    {((placeArchive ? placeOrdered?.archived : placeOrdered?.list) ?? []).map((row) => (
                      <ChatRow
                        key={row.identity}
                        row={row}
                        now={now}
                        online={!!e2e && contacts.some((c) => c.identity === row.identity && !c.hide) && e2e.onlineUntil(row.identity, now) > 0}
                        hidden
                        onLong={row.invited ? undefined : () => setPlaceTarget(row)}
                        // A network's chat opens its own screen, for the place's account (components/chat-row.tsx).
                        onOpen={
                          row.network
                            ? undefined
                            : () => (row.identity.startsWith('group:') ? setShownGroup(row.identity.slice('group:'.length)) : setSelected(`${CONTACT_PREFIX}${row.identity}`))
                        }
                      />
                    ))}
                    {placeArchive && placeOrdered?.archived.length === 0 ? <Text tone="muted">{t('Nothing archived.')}</Text> : null}
                    {placeRows.length === 0 ? <Text tone="muted">{t('No hidden chats yet. Add a contact below, or move a chat here from its details.')}</Text> : null}
                    <ChatActions
                      target={placeTarget}
                      place={chatListPlace}
                      where="place"
                      onClose={() => setPlaceTarget(null)}
                      onChanged={() => e2e && setContacts(e2e.contacts())}
                      onDeleteContact={(identity) => deleteMessages(`${CONTACT_PREFIX}${identity}`)}
                    />
                    {(placeWhere && canGroup()) || canMatrix() || canXmpp() || canNostrChat() || hasCore() ? (
                      // The place's own accounts on the networks (lib/place-networks.ts), apart from the space's,
                      // and its own linked devices (app/devices.tsx), which the space's know nothing of. On a
                      // linked device new groups stay on the phone, as the space's do.
                      <Row wrap>
                        {placeWhere && canGroup() && placeLinked()?.role() !== 'linked' ? <Button title={t('New group')} kind="secondary" compact onPress={() => setMakingGroup(true)} /> : null}
                        {canMatrix() ? <Button title="Matrix" kind="secondary" compact onPress={() => router.push({ pathname: '/matrix', params: { hidden: '1' } })} /> : null}
                        {canXmpp() ? <Button title="XMPP" kind="secondary" compact onPress={() => router.push({ pathname: '/xmpp', params: { hidden: '1' } })} /> : null}
                        {canNostrChat() ? <Button title="Nostr" kind="secondary" compact onPress={() => router.push({ pathname: '/nostr-chats', params: { hidden: '1' } })} /> : null}
                        {hasCore() ? <Button title={t('Linked devices')} kind="secondary" compact onPress={() => router.push({ pathname: '/devices', params: { hidden: '1' } })} /> : null}
                      </Row>
                    ) : null}
                  </View>
                ) : faceChips.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.faces} keyboardShouldPersistTaps="handled">
                    {faceChips.map((peer) => {
                      const named = contactName(peer, shownContacts);
                      return (
                        <Pressable
                          key={peer}
                          onPress={() => setSelected(peer)}
                          accessibilityRole="button"
                          accessibilityLabel={label(peer, shownContacts)}
                          style={styles.face}
                        >
                          <View style={styles.ring}>
                            <KeyFace
                              identity={peer.slice(CONTACT_PREFIX.length)}
                              name={named ?? ''}
                              size={48}
                              avatar={contacts.find((c) => `${CONTACT_PREFIX}${c.identity}` === peer)?.avatar}
                            />
                          </View>
                          <Text variant="caption" numberOfLines={1} style={[styles.faceName, !named && styles.monoSmall]}>
                            {named ?? peer.slice(CONTACT_PREFIX.length, CONTACT_PREFIX.length + 8)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : findTyped && !draftIsLink && chips.length > 0 ? (
                  <Text variant="caption" tone="muted">
                    {t('No contact has “{query}” in it.', { query: findTyped })}
                  </Text>
                ) : null}
                {hiddenKey ? (
                  <View style={styles.panel}>
                    {placeName !== null ? (
                      <Field label={t('My name')} hint={t("Starts empty and never takes the space's name. The same name as your space's tells whoever sees both that they are you.")}>
                        <Input
                          value={placeName}
                          onChangeText={setPlaceName}
                          onEndEditing={() => void savePlaceName()}
                          onSubmitEditing={() => void savePlaceName()}
                          placeholder={t('Name')}
                          maxLength={MAX_NAME}
                          autoCorrect={false}
                        />
                      </Field>
                    ) : null}
                    {onGiveWay ? (
                      <>
                        <DetailRow title={t('Pattern for the lock screen')} onPress={onGiveWay} />
                        <Text variant="caption" tone="muted">
                          {t('Opens these hidden chats straight from the lock screen, with the rest of Erevos still locked.')}
                        </Text>
                      </>
                    ) : null}
                    <DetailRow title={t('Receive while closed')} checked={receiving} onPress={() => void changeReceiving(!receiving)} />
                    <Text variant="caption" tone="muted">
                      {receiving
                        ? t('Closed, these hidden chats receive as your other chats do: their contacts see at once that a message came, a notice says only "New message", a call rings with no name, answered with the PIN, and a reminder of their Chat with myself says only "Reminder". For it, their key is kept encrypted with the space, so whoever opens the space and copies what the phone keeps could open them too; the PIN still keeps them out of sight.')
                        : t('Closed, nothing reads these hidden chats: their key is only behind the PIN, and their messages wait on the server until you open them.')}
                    </Text>
                    <Text variant="caption" tone="muted">
                      {receiving
                        ? t('Their own Matrix, XMPP and Nostr accounts stay connected too: what comes there says only "New message", and a call rings with no name.')
                        : t('Their own Matrix, XMPP and Nostr accounts connect only while they are open.')}
                    </Text>
                    {receiving ? (
                      <>
                        <DetailRow title={t('Dot for unread messages')} checked={placeSign} onPress={() => changePlaceSign(!placeSign)} />
                        <Text variant="caption" tone="muted">
                          {placeSign
                            ? t('While one of these hidden chats has a message unread, a small dot shows on the magnifier of Search chats in this space: never how many, nor where. Whoever sees the space\'s chats sees it too, and may guess there are hidden chats.')
                            : t('Messages unread here show only once you open these hidden chats.')}
                        </Text>
                        {onGiveWay ? (
                          <>
                            <DetailRow title={t('Light on the lock screen')} checked={lockSigns.lockLight} onPress={() => changeLockSign('lockLight', !lockSigns.lockLight)} />
                            <Text variant="caption" tone="muted">
                              {lockSigns.lockLight
                                ? t('While one of these hidden chats has a message unread, the light behind the logo on the lock screen changes colour and comes from the right. Nothing says why, but whoever knows Erevos well may guess it.')
                                : t('The light behind the logo on the lock screen stays as it is, whatever comes here.')}
                            </Text>
                            <DetailRow title={t('Dot on the lock screen')} checked={lockSigns.lockDot} onPress={() => changeLockSign('lockDot', !lockSigns.lockDot)} />
                            <Text variant="caption" tone="muted">
                              {lockSigns.lockDot
                                ? t('While one of these hidden chats has a message unread, a small dot shows beside Pattern on the lock screen: never how many, nor where. Whoever looks at the locked phone sees it too, and may guess there are hidden chats.')
                                : t('The lock screen shows no dot, whatever comes here.')}
                            </Text>
                            {lockSigns.lockLight || lockSigns.lockDot ? (
                              <Text variant="caption" tone="muted">{t('After Erevos starts again, the lock screen says nothing until you open it once with the password.')}</Text>
                            ) : null}
                          </>
                        ) : null}
                      </>
                    ) : null}
                    {canRingInBackground && !receiving ? (
                      <>
                        <DetailRow title={t('Say when a message comes')} checked={watched} onPress={() => void changeWatched(!watched)} />
                        <Text variant="caption" tone="muted">
                          {watched
                            ? t('While these hidden chats are closed, with Erevos in the background or showing, a notice says only "New message", or how many came, as for the other chats; that a message came or was read makes none. Whoever sees it and finds nothing new in your chats may guess there are more.')
                            : t('Closed, these hidden chats say nothing: their messages wait on the server until you open them.')}
                        </Text>
                        {watched && background && !(background.on && background.notices) ? (
                          <Text variant="caption" tone="muted">
                            {t('Nothing says it for now: it needs Receive and ring and Say a message came, under Settings → Notifications → In the background.')}
                          </Text>
                        ) : null}
                        {watchNote ? <Text variant="caption" tone="muted">{watchNote}</Text> : null}
                        <DetailRow title={t('Ring calls when closed')} checked={ringing} onPress={() => void changeRinging(!ringing)} />
                        <Text variant="caption" tone="muted">
                          {ringing
                            ? t('While these hidden chats are closed, with Erevos in the background or on any screen, a call from one of their contacts makes the phone ring and show "Incoming call" with no name. On the ringing screen, tap the small sign and type the PIN to answer. Whoever holds the phone sees a call that is in none of your chats, and may guess there are more.')
                            : t('Closed, these hidden chats do not ring: a call from their contacts rings only while they are open.')}
                        </Text>
                        {ringing && background && !background.on ? (
                          <Text variant="caption" tone="muted">{t('Nothing rings for now: it needs Receive and ring, under Settings → Notifications → In the background.')}</Text>
                        ) : null}
                        {ringNote ? <Text variant="caption" tone="muted">{ringNote}</Text> : null}
                      </>
                    ) : null}
                  </View>
                ) : null}
                {/* How this phone connects, only when something is still missing or for a phone with no relay
                    yet: with everything working New chat starts with its question. */}
                {loaded && (newcomer || reached.reach !== 'ready' || relayKeyCheck === 'none' || relayKeyCheck === 'refused') ? (
                  <ConnectStatus reach={reached.reach} title={reached.title} line={reached.line} detail={reached.detail}>
                    {relayUrl.trim() ? <RelayKeyNote url={relayUrl.trim()} /> : null}
                  </ConnectStatus>
                ) : null}
                {/* Where is the other person (#45): one question, and each answer a page of its own. */}
                {loaded ? (
                  <>
                    <Doors invites={canWelcome} code={!!ownLink && canPairWithCode()} touch={!!ownLink && canTouch()} onOpen={openDoor} />
                    <Rest
                      rows={[
                        // A phone with no relay yet and no invite: its other ways in, by a name that says so.
                        ...(newcomer ? [{ title: t('I have no invite'), onPress: () => openDoor('advanced') }] : []),
                        ...(ownLink ? [{ title: t('My link'), onPress: () => openDoor('link') }] : []),
                        // On a linked computer the phone keeps who is blocked.
                        ...(linkHere()
                          ? []
                          : [{ title: blocked.length > 0 ? t('Blocked contacts · {n}', { n: blocked.length }) : t('Blocked contacts'), onPress: () => openDoor('blocked') }]),
                        { title: t('For advanced users'), onPress: () => openDoor('advanced') },
                      ]}
                    />
                  </>
                ) : null}
              </>
            ) : door === 'touch' ? (
              // Touch phones (#216): each gives the other its contact link, and each adds the other,
              // checked by touch from the start (Contact.verifiedBy); one way only is said so.
              <TouchFlow
                text={shown && ownLink ? touchText('c', ownLink, linkE2E?.invitedAs() ?? '') : null}
                want={['c']}
                onDone={(touched, both) => addNear(touched.what, touched.name, 'touch', !both)}
                other={t('On the other phone: Erevos → Add a contact → Touch phones. Hold them together for 2-3 seconds.')}
                mine={(name) => (name ? t('The link of {name} came', { name }) : t('Their link came'))}
                theirs={() => t('The other phone is taking yours…')}
                onQr={() => void addFromQr(CAN_TAKE_PHOTOS ? 'camera' : 'photos')}
              />
            ) : door === 'near' ? (
              <NearMe
                shown={shown}
                search={HAS_LINKS && !hiddenKey}
                held={!nearbyOn}
                own={() => (ownLink ? { link: ownLink, name: linkE2E?.invitedAs() ?? '' } : null)}
                onJoined={(end) => addNear(end.link, end.name)}
                qr={
                  canWelcome && !nearPlain ? (
                    // An invite, which anyone's camera reads and which works with or without Erevos on their phone;
                    // with no internet to make one, this phone's whole contact link, which needs none.
                    <WelcomeInvite
                      visible={shown}
                      inline
                      onPlain={() => setNearPlain(true)}
                      e2e={linkE2E}
                      relay={relayUrl.trim() && relayToken.trim() && !isLentToken(relayToken) ? { url: relayUrl.trim(), token: relayToken.trim() } : null}
                      onOwnLine={(relay) => ownLine(relay.url, relay.token ?? '')}
                      contactLink={ownLink}
                      onNote={setNote}
                    />
                  ) : ownLink ? (
                    // A small tile beside what it is for; tapped, it shows large, with what it is under it.
                    <QrTile text={ownLink} shown={shown}>
                      <Text variant="caption" tone="muted" style={styles.centered}>
                        {t('They scan it with the camera, and you are each other’s contacts at once.')}
                      </Text>
                      {newcomer ? (
                        <Text variant="caption" tone="muted" style={styles.centered}>
                          {t('With no server, messages go through Nostr, or nearby.')}
                        </Text>
                      ) : null}
                    </QrTile>
                  ) : null
                }
                ownLink={ownLink}
                canCode={canPairWithCode()}
                onCodeLink={(link) => void addPaired(link)}
                onScan={() => void addFromQr(CAN_TAKE_PHOTOS ? 'camera' : 'photos')}
                onType={() => openDoor('code')}
                onGive={CAN_GIVE && !hiddenKey ? () => router.push('/give-app') : undefined}
              />
            ) : door === 'code' ? (
              <View style={styles.section}>
                {/* A phone with no relay yet: an invite is its way in, scanned, pasted, or from a photo of it. */}
                {newcomer ? <Text tone="muted">{t('Ask someone who has Erevos to show you their QR code. Once you scan it, you are in and you are contacts, typing nothing.')}</Text> : null}
                <TheirCode
                  shown={shown}
                  ownLink={ownLink}
                  canCode={canPairWithCode()}
                  onLink={(link) => void addPaired(link)}
                  draft={contactDraft}
                  onDraft={setContactDraft}
                  onAdd={() => addContact()}
                  onScan={() => void addFromQr(CAN_TAKE_PHOTOS ? 'camera' : 'photos')}
                  onPhoto={CAN_TAKE_PHOTOS ? () => void addFromQr('photos') : undefined}
                />
              </View>
            ) : door === 'far' ? (
              // An invite or this phone's link to send, and a code for whoever is on a call with them now (#295).
              <FarCode shown={shown} ownLink={ownLink} canCode={canPairWithCode()} onLink={(link) => void addPaired(link)}>
                {(code) =>
                  canWelcome ? (
                    <WelcomeInvite
                      visible={shown}
                      e2e={linkE2E}
                      relay={relayUrl.trim() && relayToken.trim() && !isLentToken(relayToken) ? { url: relayUrl.trim(), token: relayToken.trim() } : null}
                      onOwnLine={(relay) => ownLine(relay.url, relay.token ?? '')}
                      contactLink={ownLink}
                      onNote={setNote}
                      code={code}
                    />
                  ) : !loaded ? null : ownLink ? (
                    // No invite to make here (no relay yet, hidden chats, a linked device): this phone's contact link goes instead.
                    <View style={styles.section}>
                      <Text tone="muted">{t('Send them your contact link with any app. They open it in Erevos, or paste it under I have their code, and you are each other’s contacts.')}</Text>
                      <Button title={Platform.OS === 'web' ? t('Copy my contact link') : t('Share my contact link')} onPress={() => void shareMine(ownLink)} />
                      {code}
                      <Text variant="caption" tone="muted">
                        {t('Whoever has it can write to you, so give it to whom you mean to: they add you with it.')}
                      </Text>
                      {newcomer ? (
                        <Text variant="caption" tone="muted">
                          {linkNostr
                            ? t('If they have a server, an invite to it comes to this phone by itself, and photos, voice messages and calls work too.')
                            : t('With no server, messages go through Nostr, or nearby.')}
                        </Text>
                      ) : null}
                    </View>
                  ) : (
                    <Text tone="muted">{t('Getting it ready…')}</Text>
                  )
                }
              </FarCode>
            ) : door === 'done' ? (
              joined ? (
                <Joined
                  face={<KeyFace identity={joined} name={contacts.find((c) => c.identity === joined)?.name ?? ''} size={72} avatar={contacts.find((c) => c.identity === joined)?.avatar} />}
                  name={contacts.find((c) => c.identity === joined)?.name ?? ''}
                  onName={(name) => void nameJoined(joined, name)}
                  verified={!!e2e?.verifiedAt(joined)}
                  by={e2e?.verifiedBy(joined) || undefined}
                  oneWay={joinedOneWay}
                  onTouchAgain={() => {
                    setJoinedOneWay(false);
                    openDoor('touch');
                  }}
                  onShowQr={() => {
                    setJoinedOneWay(false);
                    openDoor('link');
                  }}
                  onWrite={() => setSelected(`${CONTACT_PREFIX}${joined}`)}
                  onAnother={leaveDoor}
                />
              ) : null
            ) : door === 'link' ? (
              <View style={styles.section}>
                {/* This phone's own QR code and link: whoever scans or opens it adds this phone. With a
                    relay that lets it, the small contact card; the whole link for no internet. */}
                <MyQrCard
                  text={ownLink ? (card && !bigQr ? card : ownLink) : null}
                  onScan={() => void addFromQr(CAN_TAKE_PHOTOS ? 'camera' : 'photos')}
                  shareTitle={Platform.OS === 'web' ? t('Copy') : t('Share')}
                  onShare={() => ownLink && void shareMine(ownLink)}
                  onPhoto={() => void addFromQr('photos')}
                >
                  {card && !bigQr ? (
                    <Text variant="caption" tone="muted" style={styles.centered}>
                      {t('This small code works only when both phones have a server. Otherwise use They are beside me, or an invite from They are far away.')}
                    </Text>
                  ) : null}
                  {card && !bigQr && cardNfc === 'on' ? (
                    <Text variant="caption" tone="muted" style={styles.centered}>
                      {t('Or hold the back of their phone to the back of yours: their phone opens your contact link.')}
                    </Text>
                  ) : null}
                  {newcomer ? (
                    <Text variant="caption" tone="muted" style={styles.centered}>
                      {t('With no server, messages go through Nostr, or nearby.')}
                    </Text>
                  ) : null}
                  {card ? <TextButton title={bigQr ? t('Small QR code') : t('Large QR code, for no internet')} onPress={() => setBigQr(!bigQr)} /> : null}
                </MyQrCard>
                {ownLink ? (
                  <View style={styles.panel}>
                    <Text variant="caption" tone="muted">
                      {t('Whoever has it can write to you, so give it to whom you mean to: they add you with it.')}
                    </Text>
                    <Row wrap>
                      {!hiddenKey ? <Button title={t('Link for a website')} kind="secondary" compact onPress={() => setWebLinking(true)} /> : null}
                      {ownQueue && !linkHere() ? <Button title={t('New contact link')} kind="secondary" compact onPress={newContactLink} /> : null}
                    </Row>
                    {ownQueue && canSharePlace ? (
                      <View>
                        <DetailRow
                          title={t('Share a place on my server with this link')}
                          checked={sharePlace}
                          onPress={() => setSharePlace(!sharePlace)}
                        />
                        <Text variant="caption" tone="muted">
                          {sharePlace
                            ? t('For a month, whoever adds you with this link and has no server of their own can take a place on your server. Anyone who sees the link can, so give it only to whom you mean to.')
                            : t('The link has no place on your server in it. Turn this on for someone with no server of their own.')}
                        </Text>
                        {placeNote ? <Text variant="caption" tone="muted">{placeNote}</Text> : null}
                      </View>
                    ) : null}
                  </View>
                ) : null}
                {/* Links with a name and an identity of their own, for an advert or a site (#305). */}
                {e2e && mover.current && canWelcome && !linkHere() && !e2e.onLinkedDevice() ? (
                  <NamedLinks
                    e2e={e2e}
                    mover={mover.current}
                    relay={{ url: relayUrl.trim(), token: relayToken.trim() || undefined }}
                    relayKey={ownRelayKey}
                    nameOf={(identity) => label(`${CONTACT_PREFIX}${identity}`, contacts)}
                    onNote={setNote}
                    onChange={() => setContacts(e2e.contacts())}
                  />
                ) : null}
              </View>
            ) : door === 'blocked' ? (
              <View style={styles.section}>
                {blocked.length === 0 ? (
                  <Text variant="caption" tone="muted">
                    {t('No one is blocked.')}
                  </Text>
                ) : (
                  blocked.map((b) => (
                    <Row key={b.identity}>
                      <Text style={[styles.grow, !b.name && styles.monoName]} numberOfLines={1}>
                        {b.name || b.identity.slice(0, 16)}
                      </Text>
                      <TextButton title={t('Unblock')} onPress={() => void unblock(b.identity)} />
                    </Row>
                  ))
                )}
              </View>
            ) : (
              <View style={styles.section}>
                {newcomer ? (
                  <>
                    {/* A phone with no relay yet: the other ways in than an invite, for whoever looks for them. */}
                    <ServerChoice none={!!ownLink} />
                    <RelaySignIn url={signInAt} token="" onToken={(token, name) => void tookToken(signInAt, token, name, true)} onNote={setNote} card />
                    {otherRelay === null ? (
                      <Row wrap>
                        <TextButton title={t('My account is at another server…')} onPress={() => setOtherRelay('')} />
                        {signInAt !== START_RELAY ? <TextButton title={t('Back to {relay}', { relay: hostOf(START_RELAY) })} onPress={() => setSignInAt(START_RELAY)} /> : null}
                      </Row>
                    ) : null}
                    {otherRelay !== null ? (
                      <Row>
                        <Input
                          value={otherRelay}
                          onChangeText={setOtherRelay}
                          placeholder="relay.example.org"
                          autoCapitalize="none"
                          autoCorrect={false}
                          keyboardType="url"
                          style={styles.grow}
                        />
                        <Button
                          title={t('Use')}
                          compact
                          onPress={() => {
                            const url = signInRelay(otherRelay);
                            if (!url) {
                              setNote(t('That is not a server address. Type it as its operator gave it, such as relay.example.org.'));
                              return;
                            }
                            setSignInAt(url);
                            setOtherRelay(null);
                          }}
                        />
                        <TextButton title={t('Cancel')} onPress={() => setOtherRelay(null)} />
                      </Row>
                    ) : null}
                    <OwnServerCard open={way === 'server'} onPress={() => setWay((was) => (was === 'server' ? null : 'server'))} onUse={joinOwnServer} />
                    {ownLink ? (
                      <WayCard
                        tint="green"
                        sign={<GlobeIcon color="#ffffff" size={20} />}
                        title={t('Start without a server')}
                        line={
                          linkNostr
                            ? directConnections && !hiddenKey
                              ? t('Give someone who uses Erevos your QR code or link. Texts go through Nostr, and calls straight from phone to phone.')
                              : t('Give someone who uses Erevos your QR code or link. Texts go through Nostr.')
                            : t('Give someone who uses Erevos your QR code or link. You reach each other when near, over Wi-Fi or Bluetooth.')
                        }
                        open={way === 'own'}
                        onPress={() => setWay((was) => (was === 'own' ? null : 'own'))}
                      >
                        <Row wrap>
                          <Button title={t('Show my QR code')} compact onPress={() => setShowQr(true)} />
                          <Button
                            title={Platform.OS === 'web' ? t('Copy my contact link') : t('Share my contact link')}
                            kind="secondary"
                            compact
                            onPress={() => void shareMine(ownLink)}
                          />
                        </Row>
                        {linkNostr ? (
                          <Text variant="caption" tone="muted">
                            {t('If they have a server, an invite to it comes to this phone by itself, and photos, voice messages and calls work too.')}
                          </Text>
                        ) : null}
                        <Text tone="muted">{t('Or add them by their link or QR code:')}</Text>
                        {addTheirs}
                      </WayCard>
                    ) : null}
                  </>
                ) : null}
                <View style={styles.panel}>
                  {HAS_LINKS && !hiddenKey ? (
                    <>
                      <DetailRow title={t('Nearby, with no internet')} open={nearbyShown} onPress={() => setNearbyShown((on) => !on)} />
                      {nearbyShown ? (
                        <View>
                          <DetailRow title={t('Look for phones nearby')} checked={nearbyOn} onPress={() => changeNearby(!nearbyOn)} />
                          <Text variant="caption" tone="muted">
                            {nearbyOn
                              ? t('Erevos phones near this one find each other and talk with no internet, over Bluetooth and the ways below.')
                              : t('Off: Erevos looks for no phone nearby, and everything goes through the server. Turn it on to chat and call with no internet, beside each other or on the same Wi-Fi.')}
                          </Text>
                          {nearbyOn ? <NearbyRest /> : null}
                          {nearbyOn && HAS_RADIO ? (
                            <>
                              <DetailRow title={t('Look with Wi-Fi Aware')} checked={awareOn} onPress={() => changeAware(!awareOn)} />
                              <Text variant="caption" tone="muted">
                                {awareOn
                                  ? t('Besides Bluetooth, Erevos phones near each other find each other and talk over Wi-Fi Aware, faster and farther, with no internet. Anyone near can tell an Erevos phone is there, not whose.')
                                  : t('Only Bluetooth looks for Erevos phones near this one, and the same Wi-Fi when that is on.')}
                              </Text>
                            </>
                          ) : null}
                          {nearbyOn ? (
                            <>
                          <DetailRow title={t('Find Erevos on the same Wi-Fi')} checked={lanOn} onPress={() => changeLan(!lanOn)} />
                          <Text variant="caption" tone="muted">
                            {lanOn
                              ? t('While a space is open, Erevos phones and computers on the same Wi-Fi or hotspot find each other and talk directly, even with no internet. Anyone on that Wi-Fi can tell an Erevos app is there, not whose.')
                              : HAS_RADIO
                                ? awareOn
                                  ? t('Only Bluetooth and Wi-Fi Aware look for phones nearby.')
                                  : t('Only Bluetooth looks for phones nearby.')
                                : t('Nothing looks for Erevos nearby.')}
                          </Text>
                          {CAN_DIRECT && lanOn ? (
                            <>
                              <DetailRow title={t('Make a Wi-Fi with phones nearby')} checked={directOn} onPress={() => changeDirect(!directOn)} />
                              <Text variant="caption" tone="muted">
                                {directOn
                                  ? t('With no Wi-Fi in common, two Erevos phones near each other make a small Wi-Fi of their own (Wi-Fi Direct): faster than Bluetooth, and calls go over it with no internet. Anyone near can tell an Erevos phone is there and could join that Wi-Fi, getting only encrypted bytes.')
                                  : t('Erevos phones meet only on a Wi-Fi they share, or over Bluetooth and Wi-Fi Aware.')}
                              </Text>
                            </>
                          ) : null}
                          {SAMSUNG ? (
                            <Text variant="caption" tone="muted">
                              {t('On a Samsung phone, Wi-Fi Aware and the Wi-Fi with phones nearby stay off until you turn them on: while Erevos uses them, Samsung asks to turn off its own sharing.')}
                            </Text>
                          ) : null}
                            </>
                          ) : null}
                          <DetailRow title={t('Carry messages for others')} checked={carrying} onPress={() => changeCarrying(!carrying)} />
                          <Text variant="caption" tone="muted">
                            {carrying
                              ? t("When the server cannot be reached, Erevos phones nearby give each other what they could not send, encrypted for the contact's server. This phone keeps those it gets, three days at most, and hands them to that server through yours. It cannot read them, nor tell who they are from or for: it sees only the server's address.")
                              : t('Off: this phone keeps nothing for others. What it cannot send, phones nearby carry for you if theirs is on.')}
                          </Text>
                          {carrying ? (
                            <Text variant="caption" tone="muted">
                              {t('It also brings what waits for a phone beside it that has no internet, when that phone asks, never while it goes through Tor: from a server other than its own only once you say yes, warned that the server sees this phone\'s internet address. It learns the queue, never what the messages say.')}
                            </Text>
                          ) : null}
                          {canLora() ? (
                            <>
                              <DetailRow title={t('LoRa radio')} value={t(LORA_SHOWN[lora.state().status])} onPress={() => router.push('/lora')} />
                              <Text variant="caption" tone="muted">
                                {t('With a Meshtastic radio, text goes kilometres with no internet, when nothing else takes it.')}
                              </Text>
                            </>
                          ) : null}
                        </View>
                      ) : null}
                    </>
                  ) : null}
                  {relayFields()}
                </View>
              </View>
            )}
          </ScrollView>
        ) : selectedContact && contacts.some((c) => c.request && `${CONTACT_PREFIX}${c.identity}` === selectedContact) ? (
          <View style={styles.panel}>
            <Text>{t('Message request')}</Text>
            {selectedLink ? <Text variant="bodyStrong">{t('By your link {name}', { name: selectedLink })}</Text> : null}
            <Text variant="caption" tone="muted">
              {t('Someone with your contact link wrote to you. Until you accept, their phone is not told that their messages came or were read. Writing to them accepts too.')}
            </Text>
            {requestSigns.length > 0 ? (
              <View accessibilityRole="alert" style={{ gap: space.xs }}>
                <Text variant="bodyStrong" style={{ color: colors.danger }}>
                  {t('Be careful')}
                </Text>
                {requestSigns.map((sign) => (
                  <Text key={sign} variant="caption">
                    {`•  ${t(SCAM_SAYS[sign])}`}
                  </Text>
                ))}
              </View>
            ) : null}
            <Row wrap>
              <TextButton title={t('Accept')} onPress={() => void acceptRequest(selectedContact)} />
              <TextButton title={t('Refuse')} onPress={() => refuseRequest(selectedContact)} />
              <TextButton title={t('Block')} onPress={() => deleteContact(selectedContact, true)} />
            </Row>
          </View>
        ) : null}
        {/* In a thread shown alone, back to it in the whole chat (#145 Ι). */}
        {threadRoot && selected ? (
          <ThreadTop
            onPress={() => {
              const root = threadRoot;
              const peer = selected;
              setThreadRoot(null);
              setTimeout(() => rowDo.current?.goTo(peer, root), 350);
            }}
          />
        ) : null}
        {/* Their devices changed (#187): said over the messages until taken in. */}
        {selectedContact && e2e && !threadRoot && selectedDevicesAt > 0 ? (
          <View style={[styles.panel, { borderLeftWidth: 4, borderLeftColor: colors.warning }]}>
            <Text style={{ fontWeight: '700' }} color={colors.warning}>{'⛨ ' + t('New device')}</Text>
            <Text variant="caption" tone="muted">
              {devicesTold(selectedName, selectedDevicesAt)}
            </Text>
            <Row wrap>
              <TextButton title={t('Verify again')} onPress={verifySelected} />
              <TextButton
                title={t('It was them')}
                onPress={() => {
                  const identity = selectedContact.slice(CONTACT_PREFIX.length);
                  void e2e.seeDevices(identity).then(() => setContacts(e2e.contacts()), () => undefined);
                }}
              />
            </Row>
          </View>
        ) : null}
        {/* Asked once of someone added by a link or an invite (#134): the name alone proves nothing. */}
        {selectedContact && e2e && !threadRoot && e2e.asksCheck(selectedContact.slice(CONTACT_PREFIX.length)) ? (
          <View style={styles.panel}>
            <Text>{t('Is this surely {name}?', { name: selectedName })}</Text>
            <Text variant="caption" tone="muted">
              {t('Your messages are encrypted, but a name alone is no proof of who they are. When you meet, take a photo of the code on their phone. Far away, tap Verify in a call with them.')}
            </Text>
            <Row wrap>
              <TextButton
                title={t('Check now')}
                onPress={verifySelected}
              />
              <TextButton
                title={t('Not now')}
                onPress={() => {
                  const identity = selectedContact.slice(CONTACT_PREFIX.length);
                  void e2e.putOffCheck(identity).then(() => setContacts(e2e.contacts()), () => undefined);
                }}
              />
            </Row>
          </View>
        ) : null}
        {selectedContact && e2e && introTick >= 0 && !contacts.some((c) => c.request && `${CONTACT_PREFIX}${c.identity}` === selectedContact)
          ? introsAsked(e2e, selectedContact.slice(CONTACT_PREFIX.length)).map((ask) => (
              <View key={ask.i} style={styles.panel}>
                <Text>{t('{by} would like you to meet {name}', { by: label(selectedContact, contacts), name: ask.name })}</Text>
                <Text variant="caption" tone="muted">
                  {t('If you both say yes, you become contacts, and {name} is named as {by} named them. If you say no, {name} is not told.', { by: label(selectedContact, contacts), name: ask.name })}
                </Text>
                <Row wrap>
                  <TextButton title={t('Say yes')} onPress={() => void answer(selectedContact, ask.i, true)} />
                  <TextButton title={t('Say no')} onPress={() => void answer(selectedContact, ask.i, false)} />
                </Row>
              </View>
            ))
          : null}
        {/* Only where a linked number does something: on a phone with SMS, never in hidden chats. */}
        {selectedContact && e2e && !hiddenKey && !e2e.onLinkedDevice() && smsPacketsReady() && moduleOn('sms')
          ? contacts
              .filter((c) => c.phoneOffer && `${CONTACT_PREFIX}${c.identity}` === selectedContact)
              .map((c) => (
                <View key={`phone-${c.identity}`} style={styles.panel}>
                  <Text>{t('{name} gave you their phone number: {number}', { name: label(selectedContact, contacts), number: c.phoneOffer! })}</Text>
                  <Text variant="caption" tone="muted">
                    {t('Linked, their SMS show in this chat, and SMS when nothing else works reaches them, at what your plan charges for SMS. Link it only if you know it is theirs.')}
                  </Text>
                  <Row wrap>
                    <TextButton title={t('Link')} onPress={() => void answerPhone(c.identity, true)} />
                    <TextButton title={t('No')} onPress={() => void answerPhone(c.identity, false)} />
                  </Row>
                </View>
              ))
          : null}
        {searching !== null ? (
          <Row style={styles.searchBar}>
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
              style={styles.grow}
            />
            <Text variant="caption" tone="muted">
              {searching.trim() ? (hits.length > 0 ? t('{n} of {count}', { n: searchAt + 1, count: hits.length }) : t('None')) : ''}
            </Text>
            <SearchStep sign="▲" label={t('Earlier')} onPress={() => goToHit(Math.min(hits.length - 1, searchAt + 1))} />
            <SearchStep sign="▼" label={t('Later')} onPress={() => goToHit(Math.max(0, searchAt - 1))} />
            <SearchStep sign="✕" label={t('Close')} onPress={() => setSearching(null)} />
          </Row>
        ) : null}
        <VoiceBar chat={selected ? voiceChat(selected) : null} />
        {pinnedNow ? (
          <Pinned
            line={messageLine(pinnedNow)}
            index={pinShown % pins.length}
            count={pins.length}
            onPress={() => {
              goTo(pinnedNow.peer, pinnedNow.tag);
              setPinShown((n) => (n + 1) % pins.length);
            }}
          />
        ) : null}
        {selectedIdentity ? <LiveCard shares={hiddenKey ? hiddenLive : live} identity={selectedIdentity} name={selectedName} letter={selectedName.slice(0, 1).toUpperCase()} /> : null}
        <View style={styles.thread} onLayout={(event) => measured({ end: event.nativeEvent.layout.y + event.nativeEvent.layout.height })}>
          {rows.length === 0 ? (
            selected && loaded && visible.length === 0 && imported.length === 0 && chatSms.messages.length === 0 ? (
              // An empty chat (#145 Θ6): a soft halo, what it keeps, and a first word one tap away. Only once
              // the chats are read, so a chat with messages never shows «No messages yet» first (#195).
              <View style={styles.hello}>
                <Halo size={64}>
                  <ShieldIcon color={colors.accentText} size={30} />
                </Halo>
                <Text variant="caption" tone="muted" style={styles.divider}>
                  {t('No messages yet. What you write here is end-to-end encrypted, and kept encrypted on this phone.')}
                </Text>
                {/* Only with nothing typed, so nothing typed is lost to it. */}
                {selectedContact && !editing && nothingTyped ? (
                  <Button
                    title={t('Say hello 👋')}
                    kind="secondary"
                    compact
                    onPress={() => {
                      draft.set('👋');
                      void send();
                    }}
                  />
                ) : null}
              </View>
            ) : null
          ) : (
            // The one message list (components/message-list.tsx): only what is near the screen drawn,
            // from the newest up; the staircase, the arrows and the jumps to a message are its own.
            <AppointmentsHere.Provider value={appointments}>
            <MessageList
              // Each opening is a list of its own: at its end, drawn to it, nothing kept from the one before.
              key={openKey}
              ref={thread}
              rows={rows}
              keyOf={keyOfRow}
              renderRow={drawRow}
              rise={rise}
              freshOf={freshRow}
              shown={settled}
              leftKey={leftKey}
              onLeft={() => left.current.peer && left.current.tag && goTo(left.current.peer, left.current.tag)}
              theirs={theirsHere}
              chat={`${selected ?? ''}|${threadRoot ?? ''}`}
              onSeen={(from, to) => {
                seenRows.current = { from, to };
                lookNear();
              }}
              // Not shown yet: it shows once it stays this size a moment (#222).
              onSizeChange={() => {
                if (!settled) settleSoon();
              }}
              style={styles.thread}
              // Few messages stay at the top, as they were (the list is drawn from its end up).
              contentStyle={[styles.threadContent, FROM_TOP]}
            />
            </AppointmentsHere.Provider>
          )}
        </View>
        {note ? <Text variant="caption" style={styles.note}>{note}</Text> : null}
        <AddVoice note={note} onNote={setNote} inset={2} />
        {connectShown ? (
          <Row wrap>
            <TextButton
              title={t('Connect to one of my contacts')}
              onPress={() => {
                setPickNote('');
                setPicking(true);
              }}
            />
            <TextButton title={t('Not now')} onPress={() => setConnecting(null)} />
          </Row>
        ) : null}
        {selectedContact && !isTorChat(selectedContact) && !throughTor() && !(directConnections && !quietLineShows(!!hiddenKey)) ? (
          <IpQuiet fix={canTor() ? { label: t('Through Tor for this chat'), run: () => changeTor(selectedContact, true) } : undefined} />
        ) : null}
        {selectedContact && look.clear ? <ClearOffline /> : null}
        {selectedContact ? (
          <TakesLine
            facts={selectedTakes}
            put={takesPut.current.get(selectedIdentity) ?? 0}
            onPress={() => setTakesOpen(true)}
            onClose={() => {
              if (!selectedTakes) return;
              takesPut.current.set(selectedIdentity, selectedTakes.unheard);
              takesPutAgain((n) => n + 1);
              void e2e?.putTakes(selectedIdentity).catch(() => {});
            }}
          />
        ) : null}
        {selectedContact ? (
          <View style={styles.dock}>
            <DraftComposer
              draft={draft}
              onChangeText={typed}
              placeholder={threadRoot ? t('Answer in the thread…') : namesKnown ? messageTo(selectedName) : ''}
              to={selectedName}
              maxLength={4000}
              enterSends
              onEditLast={() => {
                const last = editing ? undefined : messages.findLast((m) => m.peer === selectedContact && m.mine);
                if (!last || !canEdit(last)) return false;
                startEditing(last);
                return true;
              }}
              onSend={() => void send()}
              problem={
                problem && problem.to === selectedContact
                  ? {
                      line: problem.reason,
                      onAgain: () => {
                        setProblem(null);
                        void send();
                      },
                      onClose: () => setProblem(null),
                    }
                  : null
              }
              waiting={
                vpnWaits && !vpnHidden
                  ? {
                      line: t('Waiting for the VPN. You can write as usual: what you send waits here, encrypted, and goes by itself once the VPN is back.'),
                      onClose: () => setVpnHidden(true),
                    }
                  : (goesShown.shown === 'texts' || goesShown.shown === 'none') && goesShown.shownAt !== goesHidden
                  ? {
                      line:
                        goesShown.shown === 'texts'
                          ? t('You can write as usual. Texts go by {ways}; photos, files and voice messages wait here, encrypted, and go by themselves once the server answers.', { ways: goesRead?.by ?? '' })
                          : t('You can write as usual. What you send waits here, encrypted, and goes by itself once a way opens.'),
                      onClose: () => setGoesHidden(goesShown.shownAt),
                    }
                  : null
              }
              sendWays={editing ? [] : sendWays}
              commands={editing ? [] : commands}
              voice={{ recording: talking, start: startTalking, stop: (cancel) => void stopTalking(cancel), keep: talkie ? undefined : () => void stopTalking(false, true), pause: !talkie && recorder.canPause() ? pauseTalking : undefined }}
              heard={
                heard && heard.peer === selectedContact && !editing
                  ? { ms: heard.ms, playing: heardPlaying, onPlay: playHeard, onSend: () => void sendHeard(), onDelete: dropHeard }
                  : null
              }
              talkie={editing ? null : { on: talkie, onOff: () => toggleTalkie(selectedContact) }}
              vanish={
                editing
                  ? null
                  : {
                      on: vanishing,
                      seconds: vanishFor,
                      choices: TIMERS.slice(1),
                      label: timerLabel,
                      onToggle: () => setVanishing((on) => !on),
                      onChoose: setVanishFor,
                    }
              }
              editing={editing && editing.peer === selected ? { line: messageLine(editing), onClose: stopEditing } : null}
              answering={
                !editing && replying && replying.peer === selected
                  ? {
                      name: replying.mine ? t('You') : selectedName,
                      line: messageLine(replying),
                      onPress: () => goTo(replying.peer, replying.tag),
                      onClose: () => setReplying(null),
                    }
                  : null
              }
              later={
                laterFor !== null
                  ? { line: t('The next message goes on {when}.', { when: laterLabel(laterFor) }), onCancel: () => setLaterFor(null) }
                  : null
              }
              onSticker={() => afterSheet(() => setStickering(true))}
              panel={
                <ComposerPanel
                  tiles={tiles}
                  quality={{ value: quality, onChange: chooseQuality }}
                  ways={ways}
                  foot={t('A file goes as it is, up to {most} MB, with whatever it says inside. The server keeps it, encrypted, until {name} takes it, 14 days at most.', { most: fileMost / 1_000_000, name: selectedName })}
                  page={
                    choosingSafety
                      ? {
                          title: t('Safety message'),
                          onBack: () => setChoosingSafety(false),
                          children: (
                            <>
                              <Text variant="caption" tone="muted">
                                {t('What you typed goes to {name} only if you do not open Erevos for:', { name: selectedName })}
                              </Text>
                              <Row wrap>
                                {SAFETY_HOURS.map((hours) => (
                                  <Chip key={hours} label={timerLabel(hours * 3600)} onPress={() => void sendSafety(hours)} />
                                ))}
                              </Row>
                              <Text variant="caption" tone="muted">
                                {t('The server keeps it and sends it then by itself, even if this phone is lost, off or taken. Each time you open Erevos, past its password, it moves on that long again. Erevos running in the background does not move it. Delete it in the chat to stop it.')}
                              </Text>
                            </>
                          ),
                        }
                      : choosingLater
                      ? {
                          title: t('Send later'),
                          onBack: () => setChoosingLater(false),
                          children: (
                            <>
                              <LaterPicker from={laterFor !== null && canPick(laterFor) ? laterFor : null} onShows={(at) => (laterShown.current = at)} onPick={(at) => void sendLater(at)} />
                              <Text variant="caption" tone="muted">
                                {nothingTyped ? `${t('With nothing typed, the next message goes then.')} ` : ''}
                                {hiddenKey
                                  ? t('The server keeps it and sends it at that time, even if this phone is off then. In hidden chats the server has to be reachable now.')
                                  : t('The server keeps it and sends it at that time, even if this phone is off then.')}
                              </Text>
                            </>
                          ),
                        }
                      : null
                  }
                />
              }
              panelOpen={attaching && shown}
              onPanel={(open, writing) => {
                // A tap on the field, to write or change the words, keeps the time shown: it says so over the bar (#294).
                if (!open && writing && choosingLater) setLaterFor(laterShown.current || null);
                setAttaching(open);
                if (!open) {
                  setChoosingLater(false);
                  setChoosingSafety(false);
                }
              }}
            />
          </View>
        ) : null}
        <MessageMenu
          key={`menu-${menuTurn}`}
          visible={menuFor !== null && shown}
          onClose={() => setMenuFor(null)}
          line={menuFor ? messageLine(menuFor) : ''}
          way={menuFor ? wayLine(menuFor) : undefined}
          mine={!!menuFor?.mine}
          reaction={menuFor?.myReaction}
          onReact={menuFor && theyHave(menuFor) ? (emoji) => void react(menuFor, emoji) : undefined}
          actions={menuFor ? menuActions(menuFor) : []}
        />
        <MessageMenu
          visible={importedMenuFor !== null && shown}
          onClose={() => setImportedMenuFor(null)}
          line={importedMenuFor ? importedMenuFor.text.split('\n')[0].trim() || importedMenuFor.files[0]?.name || mediaText(importedMenuFor.media) : ''}
          actions={importedMenuFor ? importedActions(importedMenuFor) : []}
        />
        <MessageMenu
          visible={smsMenuFor !== null && shown}
          onClose={() => setSmsMenuFor(null)}
          line={smsMenuFor ? smsMenuFor.text.split('\n')[0].trim() || t('Picture') : ''}
          actions={smsMenuFor ? smsActions(smsMenuFor) : []}
        />
        <SmsForward
          message={shown ? smsForwarding : null}
          contacts={shownContacts.map((c) => ({ identity: c.identity, name: c.name, request: c.request, phone: e2e?.phones().find((p) => p.identity === c.identity)?.phone }))}
          onClose={() => setSmsForwarding(null)}
          onNote={setNote}
          onChat={(identity, text) => {
            setSelected(`${CONTACT_PREFIX}${identity}`);
            draft.set((typed) => (typed.trim() ? `${typed}\n${text}` : text));
          }}
        />
        <SpeechSheet
          sound={shown ? hearing : null}
          onClose={() => setHearing(null)}
          onWords={(words) => {
            const id = hearingId;
            if (id !== null) setWordsOf((was) => new Map(was).set(id, words));
          }}
        />
        <TranslateSheet text={shown ? translating : null} onClose={() => setTranslating(null)} />
        <RemindSheet of={shown ? reminding : null} where={hiddenKey ? 'place' : 'space'} onClose={() => setReminding(null)} say={setNote} />
        <ReminderForSheet visible={remindingThem && shown} onClose={() => setRemindingThem(false)} onSend={sendReminderFor} />
        <IcsSheet events={shown ? icsEvents : null} at={remindPlace(hiddenKey ? 'place' : 'space')} onClose={() => setIcsEvents(null)} say={setNote} />
        <PollSheet visible={polling && shown} onClose={() => setPolling(false)} onSend={sendPoll} />
        <AppointmentSheet visible={proposing !== null && shown} draft={proposing?.draft ?? null} asks={!!hiddenKey} onSend={sendAppointment} onClose={() => setProposing(null)} />
        {photosSheet.sheet}
        {paperScan.sheet}
        <SketchSheet visible={sketching && shown} onClose={() => setSketching(false)} onSend={sendSketch} />
        {air.screens}
        <CardSheet visible={sharingCard && shown} onClose={() => setSharingCard(false)} onSend={sendCard} among={among} />
        <PlaceSheet
          visible={placing && shown}
          onClose={() => setPlacing(false)}
          onSend={sendPlace}
          onLive={selected?.startsWith(CONTACT_PREFIX) ? startLive : undefined}
          said={t('{name} gets this place once, end-to-end encrypted. Erevos does not follow where you go after.', { name: selectedName })}
        />
        <ConnectPicker visible={picking && shown && !!connecting} among={among} identity={connecting ?? ''} onPick={(card) => void connectTo(card)} onClose={() => setPicking(false)} note={pickNote} />
        <Sheet visible={stickering && shown} onClose={() => setStickering(false)} title={t('Send a sticker')}>
          <StickerPicker onPick={sendSticker} mine={{ place: stickerPlace, onPick: sendOwnSticker }} />
        </Sheet>
        {placeWhere ? (
          <Sheet visible={makingGroup && shown} onClose={() => setMakingGroup(false)} title={t('New group')}>
            <GroupsWhereProvider value={placeWhere}>
              <NewGroupForm
                onMade={(id) => {
                  setMakingGroup(false);
                  setShownGroup(id);
                }}
              />
            </GroupsWhereProvider>
          </Sheet>
        ) : null}
        <Sheet visible={!!forwarding && shown} onClose={() => setForwarding(null)} title={t('Forward to')}>
          {forwarding ? (
            <>
              <Text variant="caption" tone="muted" numberOfLines={2}>
                {forwarding.map((m) => messageLine(m)).join(' · ')}
              </Text>
              {shownContacts
                .filter((c) => !c.request)
                .map((c) => (
                  <TextButton key={c.identity} title={label(`${CONTACT_PREFIX}${c.identity}`, shownContacts)} onPress={() => void forwardAllTo(forwarding, `${CONTACT_PREFIX}${c.identity}`)} />
                ))}
              {forwardGroups.map((group) => (
                <TextButton key={group.id} title={t('{name} (group)', { name: group.name })} onPress={() => void forwardToGroupChat(forwarding, group.id)} />
              ))}
              <Text variant="caption" tone="muted">
                {t('It goes as a copy, sent anew and end-to-end encrypted, marked as forwarded but not from where.')}
              </Text>
            </>
          ) : null}
        </Sheet>
        {shown ? <UndoBar bottom={undoAt + space.sm} /> : null}
        <FileViewer
          file={viewing?.file ?? viewingImported}
          uri={viewing?.file ? photos[viewing.file.id] : viewingImported ? photos[viewingImported.id] : undefined}
          onSave={(choose) => (viewing ? void saveAttachment(viewing, choose) : viewingImported && void saveImported(viewingImported, choose))}
          onOpen={viewing?.file ? () => openRefWith(viewing.file!) : undefined}
          once={!!viewing?.file?.once}
          onClose={() => {
            if (viewing?.file?.once && !viewing.mine) seenOnce(viewing);
            setViewing(null);
            setViewingImported(null);
          }}
        />
        <ChatMedia
          visible={mediaOpen && shown && !!selected}
          items={media}
          name={selectedName}
          start={mediaStart}
          onClose={() => setMediaOpen(false)}
          onShow={(item) => goTo(selected ?? '', item.tag)}
        />
        <DayCalendar
          visible={dayPicking && shown && !!selected}
          days={chatDays}
          start={visible[visible.length - 1]?.at ?? imported[imported.length - 1]?.at ?? Date.now()}
          onPick={(day) => {
            setDayPicking(false);
            setTimeout(() => goToDay(day), Platform.OS === 'web' ? 0 : 300);
          }}
          onClose={() => setDayPicking(false)}
        />
        <TakesSheet visible={takesOpen && shown && !!selectedContact} onClose={() => setTakesOpen(false)} facts={selectedTakes} />
        <ChatNotifySheet
          visible={notifying && shown && !!selectedContact}
          onClose={() => setNotifying(false)}
          title={t('Notifications for {name}', { name: selectedName })}
          notify={selectedNotify}
          hidden={!!hiddenKey}
          answers={!!selectedContact && !contacts.find((c) => c.identity === selectedIdentity)?.locked}
          onChange={changeNotify}
        />
        <PasswordSheet
          visible={pinAsk === 'on' && shown}
          title={t('Lock this chat with a PIN')}
          repeat
          hint={t('Asked each time the chat opens. Only this phone knows it.')}
          submitLabel={t('Lock')}
          onClose={() => setPinAsk(null)}
          onSubmit={lockWithPin}
        />
        <PasswordSheet
          visible={pinAsk === 'off' && shown}
          title={t('Type its PIN to take it off')}
          repeat={false}
          submitLabel={t('Take it off')}
          onClose={() => setPinAsk(null)}
          onSubmit={takePinOff}
        />
        {gated && shown ? (
          <ChatPinGate name={selectedName} active={focused && appActive} open={openWithPin} forgot={lock.passwordLock ? forgotPin : undefined} onBack={goBack} />
        ) : null}
      </View>
      {panel && detailsHidden ? (
        // Hidden but for a thin edge, with the button that brings them back (his word 12-13).
        <View style={[styles.sidePanel, { width: DETAILS_HIDDEN_WIDTH, paddingVertical: 14, alignItems: 'center', borderLeftColor: colors.border, backgroundColor: colors.ground }]}>
          <Pressable onPress={() => setDetailsHidden(false)} accessibilityRole="button" accessibilityLabel={t('Show the details')} hitSlop={6} style={({ pressed }) => ({ alignSelf: 'stretch', alignItems: 'center', paddingVertical: 6, opacity: pressed ? 0.6 : 1 })}>
            <Text variant="caption" color={colors.textMuted} style={{ fontSize: 16, lineHeight: 18, fontWeight: '700' }}>
              ‹
            </Text>
          </Pressable>
        </View>
      ) : panel ? (
        <View style={[styles.sidePanel, { width: shownDetailsWidth, borderLeftColor: colors.border, backgroundColor: colors.ground }]}>
          <PaneEdge side="right" width={shownDetailsWidth} onWidth={(width) => setPaneWidth('details', paneWidth(width, windowWidth, listRoomNow, railRoom, DETAILS_MOST))} onReset={() => setPaneWidth('details', null)} />
          <View style={styles.sheetBar}>
            <Text variant="heading" style={styles.grow}>
              {t('Details')}
            </Text>
            <Pressable onPress={() => setDetailsHidden(true)} accessibilityRole="button" accessibilityLabel={t('Hide the details')} hitSlop={8} style={({ pressed }) => ({ paddingVertical: 4, paddingHorizontal: 10, borderRadius: radius.chip, opacity: pressed ? 0.6 : 1 })}>
              <Text variant="caption" color={colors.textMuted} style={{ fontSize: 16, lineHeight: 18, fontWeight: '700' }}>
                ›
              </Text>
            </Pressable>
          </View>
          {detailsBody}
        </View>
      ) : null}
      </View>
    </SwipeBack>
  );
}

const layout = StyleSheet.create({
  screen: {
    flex: 1,
  },
  gone: {
    display: 'none',
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
