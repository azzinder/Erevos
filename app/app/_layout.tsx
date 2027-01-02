// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, Stack, useGlobalSearchParams, useRootNavigationState, usePathname, type Href } from 'expo-router';
import { InAppNoticeHost } from '../components/in-app-notice';
import { BehindLock } from '../components/behind-lock';
import { StatusBar } from 'expo-status-bar';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { startAppointed } from '../lib/appointed';
import { useDrawCounted } from '../lib/busy-draw';
import { startReplies } from '../lib/notice-reply';
import { clearChosen } from '../lib/photo-edit';
import { followNow } from '../lib/calendar-now';
import { AppState, Linking, Platform, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { forgetSosAlarms, prepareSosAlarm } from '../lib/sos-alarm';
import { sosBeforeClose, sosClosed, setSosWays } from '../lib/sos-count';
import { deadWipeDue } from '../lib/dead-switch';
import { wipeNow } from '../lib/panic';
import { CAN_PLACE, findPlace, stopPlace } from '../lib/place';

import { AlertHost } from '../components/alert-host';
import { ScanHost } from '../components/qr-scan';
import { CallHost, watchCalls } from '../components/call-host';
import { ReadersWatch } from '../components/readers';
import { VideoSheetHost } from '../components/video-sheet';
import { ErevosCamera } from '../components/erevos-camera';
import { FocusRing } from '../components/focus-ring';
import { HiddenRingHost } from '../components/hidden-ring-screen';
import { VoiceHost } from '../components/voice-bar';
import { ScreenBackdrop, useBackdropSpec } from '../components/backdrop';
import { KeyboardProvider } from '../components/keyboard';
import { SwipeBack } from '../components/swipe-back';
import { Button, Text } from '../components/ui';
import { startBackground, syncBootStart } from '../lib/background';
import { CHECK_MS as BACKUP_CHECK_MS, checkAutoBackup, runAutoBackup } from '../lib/backup-folder';
import { forgetBackupMaking } from '../lib/backup-making';
import { startDebugLog } from '../lib/debug-log-run';
import { note } from '../lib/debug-log';
import { currentCall } from '../lib/call';
import { endCall, onCallChange, tapeKeeping } from '../lib/calls';
import { forgetOffered } from '../lib/contact-code';
import { closeVaults } from '../lib/core';
import { armCurtain, awayClock, awayLong, CURTAIN_END, curtainBack, curtainDown, hasCurtain, liftCurtain, lowerCurtain, type CurtainBack } from '../lib/curtain';
import { isPicking } from '../lib/picking';
import { cryptoReady, setupCrypto } from '../lib/crypto-setup';
import { forgetLinks } from '../lib/devices';
import { forgetPc } from '../lib/pc-session';
import { directOf, setDirect } from '../lib/direct';
import { modeChange } from '../lib/modes';
import { endGroupCall } from '../lib/group-calls';
import { hiddenAnswerEndsAt, hiddenRingHoldsLock, onHiddenRingingChange } from '../lib/hidden-ring';
import { followReviewOn, tellShareTexts } from '../lib/share-texts';
import { loadLang, t, useLang, type Lang } from '../lib/i18n';
import { iconNumberOn, onIconNumberChange } from '../lib/icon-number';
import { startIntegrityAlarm } from '../lib/integrity';
import { startNearbyLinks } from '../lib/nearby-links';
import { startSmsWay } from '../lib/sms-way';
import { startLiveRun } from '../lib/live-run';
import { dropLink, hrefLink, keepLink, linkHref, linkMove, linkOnce, linkParts, lockingKeepsLink, onLinkHeld, onlyPartOf, onlyShows, outsideHref, peekLink, RELOCK_MS, screenLink, screenParams, setupKeepsLink, takeLink, type OnlyPart } from '../lib/open-link';
import { phoneOpensLocked } from '../lib/phone-open';
import { forgetHistory } from '../lib/phone-log';
import { noticeLanguage, noticeSeen } from '../lib/push-notice';
import { refreshKnownNames, watchKnownNames } from '../lib/known-names';
import { lockShown } from '../lib/lock-shown';
import { forgetSpaceMover } from '../lib/queue-move';
import { appShown, setAppShown, setPlaceShown, startReceiver } from '../lib/receiver';
import { placeAlone, placeShown, spaceShown } from '../lib/last-seen';
import { onHiddenPlaceChange, openHiddenPlace, useOpenHiddenPlace } from '../lib/hidden-contacts';
import { handOverHidden } from '../lib/hidden-handoff';
import { ownerTouched } from '../lib/safety';
import { awakeWhile } from '../lib/sleep-look';
import { stopReleases, watchReleases } from '../lib/release-look';
import { startSmsLater } from '../lib/sms-later';
import { startChatLater } from '../lib/chat-later';
import { startSmsNotices } from '../lib/sms-notices';
import { clearCameraCache } from '../lib/camera-cache';
import { clearUnsaved } from '../lib/save-file';
import { takeDrops } from '../lib/camera-drops';
import { spaceCollection } from '../lib/collection-place';
import { StickerImageHost } from '../lib/sticker-image';
import { forgetSmsLink } from '../lib/sms-relay';
import { forgetSpaceChats, shareLastSeen } from '../lib/space-chats';
import { forgetPlaceChats } from '../lib/place-chats';
import { startPlaceReceiver } from '../lib/place-receiver';
import { startShellWatch } from '../lib/shell-watch';
import { hiddenAlone, keepSpaceRunning, lastGateTold, onHiddenAloneChange, onSpaceGatedChange, restartSpaceRunning, setHiddenAlone, setSpaceGated, spaceGated, startLater, stopSpaceRunning } from '../lib/space-running';
import { dropGoing } from '../lib/file-goes';
import { stopTakes } from '../lib/file-takes';
import { watchStoppedPlaces } from '../lib/forget-me';
import { relayStopped, setRelayStopped } from '../lib/relay';
import { forgetRelayLine } from '../lib/relay-line';
import { forgetSpare } from '../lib/spare';
import { callAudio } from '../modules/erevos-call';
import { cameraView } from '../modules/erevos-collection';
import { clearKnownNames, forgetKnownNamesAfter, phoneReady } from '../modules/erevos-phone';
import { refreshWidget, setIconNumbers } from '../modules/erevos-widget';
import { forgetSpaceGroups } from '../lib/space-groups';
import { startPublicDoors } from '../lib/space-public-groups';
import { forgetSpaceChannels } from '../lib/space-channels';
import { startChannels } from '../lib/space-channels-run';
import { applyTor, leaveTor, setTorMemory } from '../lib/tor';
import { startVpn } from '../lib/vpn';
import { nostrOf, setNostr } from '../lib/nostr';
import { runMatrix, stopMatrix } from '../lib/matrix-store';
import { forgetSigns } from '../lib/unread-signs';
import { runXmpp, stopXmpp } from '../lib/xmpp-store';
import { runNostrDm, stopNostrDm } from '../lib/nostr-dm-store';
import { startLinkedAccounts } from '../lib/linked-accounts';
import { plainError } from '../lib/error-text';
// Gives the phone's SMS to the space's linked devices, once turned on (lib/sms-share.ts sets its hand in lib/devices.ts).
import '../lib/sms-share';
// What hooks into the rest as it loads, run as Erevos starts: each other module runs when first used (metro.config.js).
import '../lib/startup-hooks';
import { chunkChannel, startChunkChannel } from '../lib/chunk-channel';
import { startStraight } from '../lib/space-straight';
import { rtc } from '../lib/webrtc';
import { followModuleIcons } from '../lib/module-icons';
import { loadModules, moduleOn, modulesChosen, modulesHere, onModulesChange, screenModule, setModules, useModules } from '../lib/modules';
import { bringsServer } from '../lib/invite-server';
import { firstServerDone, retryFirstServer, wantFirstServer } from '../lib/open-place';
import { keepSetupAfter } from '../lib/setup-after';
import { dropDraft, forgetPassword, loadDraft, typedPassword } from '../lib/setup-draft';
import { PhoneSims } from '../lib/phone-sims';
import { watchPlaceNetworks } from '../lib/place-networks';
import { forgetTextInvite } from '../lib/text-invite';
import { forgetWays } from '../lib/ways-read';
import { forgetOpenedCollections } from '../lock/collection-data';
import { forgetWelcome } from '../lib/welcome';
import { dropKey, forgetDropKey, publishDropKey } from '../lock/camera-drop';
import { hardenLock, loadLockConfig, lockWithPassword, type LockConfig, type Unlocked } from '../lock/config';
import { LockContext, useLock, type LockState } from '../lock/context';
import { PasswordGate } from '../lock/gate';
import { prepareHidden, type HiddenPlace } from '../lock/hidden';
import { forgetOpenedQueues } from '../lock/queues-data';
import { currentSpace, loadOpenKey, setCurrentSpace } from '../lock/keys';
import { publishTapeKey, takeTapes } from '../lock/phone-tapes';
import { startBinSweep } from '../lib/note-bin-sweep';
import { startNoteWidget } from '../lib/note-widget';
import { firstSpaceKey, firstStart, loadSpaceData, prepareSpaces, updateCurrentSpaceData, updateSpaceData } from '../lock/space-data';
import { ModuleOff } from '../components/module-off';
import { Setup, type SetupChoice } from '../components/setup';
import { KeysLost, MovedOut, MoveFound } from '../components/moved-out';
import { keysLost, markStart } from '../lock/start-mark';
import { movedOut, onMovedOut, tellMoveTaken, waitingMove, type FoundMove } from '../lib/edition-move';
import type { UpdateEdition } from '../lib/update-channel';
import { space as gap } from '../theme/colors';
import { ThemeProvider, useMotion, useTheme } from '../theme/context';
import { screenAnimation } from '../lib/motion';
import { GAP_EVERY_MS, unlockCount, unlockCounted, unlockCounts, unlockDrew, unlockGaps, unlockReads, unlockRootDrawn, unlockShown } from '../lib/unlock-drawn';
import { ensureChosenFonts, ensureStyleFonts } from '../theme/fonts';
import { shownFont } from '../theme/readies';
import { loadSettingsShared, lookFrom, lookToShare, onSettingCame, onSettingNow, settingChanged, shareLanguage } from '../lib/sync/settings';
import { DEFAULT_LOOK, loadLockScreenLook, saveLockScreenLook, type Look } from '../theme/look';
import { keepPrivate, lockKeeps, sayScreenPrivacy } from '../lib/screen-privacy';
import { copiedDue, copiedGone } from '../lib/clipboard';
import { collectionLockAfter, collectionLocked } from '../lib/collection-play';
import { forgetSealedPhotos } from '../components/sealed-photo';
import { immichOpened, stopImmich } from '../lib/collection-immich';
import { galleryOpened } from '../lib/camera-copies';
import { collectionServerOpened, stopCollectionServers } from '../lib/collection-webdav';
import { sweepPendingChunks } from '../lib/pending-chunks';
import { loadCleansLinks } from '../lib/link-clean';
import { loadQuickReaction } from '../lib/quick-reaction';
import { shutReaders } from '../lib/screen-readers';
import { searchByThumb } from '../lib/search-place';
import { smallCalls } from '../lib/small-call';
import { aroundBlur } from '../lib/around-blur';
import { headsetCalls } from '../lib/system-call';
import { loadRelockAfter, RELOCK_DEFAULT, relockAfter } from '../lib/relock-after';
import { PhoneView } from './phone';
import { copyKey, sameKey, type StoreKey } from '../lib/store-key';

// The SOS's count (lib/sos-count.ts): where the phone is, only looked at, never asked for, as
// Android's question pauses Erevos; and Erevos going away from the front, which sends it at once.
setSosWays({
  canPlace: CAN_PLACE,
  findPlace: () => findPlace(false).then((found) => found?.place ?? null),
  stopPlace,
  onAway: (away) => AppState.addEventListener('change', (state) => state === 'background' && away()),
});

setupCrypto();
// Erevos keeps no cookies, so its relay connections do not load the phone's WebView, which Android
// would close Erevos with at each update of it, in the background too (modules/erevos-call, NoCookies).
callAudio?.noCookies?.();

// Lock again after the app has been in the background this long: as chosen in Settings → Privacy and security
// (lib/relock-after.ts), 30 seconds until then. Read as it is each time.
void loadRelockAfter();
void loadCleansLinks();
void loadQuickReaction();
void headsetCalls.load();
void smallCalls.load();
// What is agreed in a chat goes into its place's Agenda (lib/appointed.ts).
startAppointed();
// Answers from a chat's own notice (lib/notice-reply.ts).
startReplies();
// An edited photo or a cut video that an Erevos closed in the middle left in the cache.
clearChosen();
void aroundBlur.load();
void searchByThumb.load();
void shutReaders.load();
// The time as it counts now: «At once» waits as 30 seconds did while Erevos itself opened the
// phone's photos, camera or files (lib/picking.ts), or left for them, so attaching never asks the password.
// Whether Erevos went to the background while it picked: a pick may end (its promise settled, as
// with one cancelled) before Erevos is in front again, so the return goes by how it left too.
let leftPicking = false;
AppState.addEventListener('change', (state) => {
  if (state === 'background') leftPicking = isPicking();
  // What was copied more than a minute ago goes, now that the clipboard can be reached (lib/clipboard.ts).
  if (state === 'active') copiedDue();
  // An event of another calendar sent to a chat with its changes to follow (lib/calendar-now.ts).
  if (state === 'active') followNow();
});
const lockAfterNow = () => (relockAfter() === 0 && (isPicking() || leftPicking) ? RELOCK_DEFAULT : relockAfter());
// «At once» on Android counts only once Erevos is out of sight, as the phone's cover says
// (lib/curtain.ts): a dialog over it, as a permission's, leaves it in sight and locks nothing.
const onlyOutOfSight = () => lockAfterNow() === 0 && Platform.OS === 'android' && hasCurtain();
// While a dialog may be over Erevos, how often the lock looks again whether it went out of sight.
const OUT_OF_SIGHT_EVERY_MS = 1_000;
// A password screen asked for (gate) that has not come after this long: Erevos starts again from
// the password, with the space closed, sooner than stay under the phone's cover (lib/curtain.ts).
const GATE_STUCK_MS = 8_000;
// For how long after a fast unlock what Erevos draws, reads and does is counted for the log for testing (#220).
const UNLOCK_COUNTED_MS = 3_000;
// After a fast unlock the password screen goes first, and what the space does as it shows again
// starts two frames later, once its screens are drawn; or after this long, should no frame come.
const UNLOCK_REST_MS = 250;
// The phone's cover still over an open space this long after Erevos came back: it locks.
const COVER_LEFT_MS = 5_000;
// An automatic backup, when one is due, waits this long after a space opens, so the chats show first.
// Then, while it is open, Erevos looks every BACKUP_CHECK_MS whether one is due, and as it goes to
// the background, before it locks (lib/backup-folder.ts); never with no space open.
const BACKUP_AFTER_MS = 10_000;

// Whether this start made sure every space has its hidden chats slot and entry (lock/hidden.ts).
let hiddenPrepared = false;
let pendingSwept = false;

type Phase =
  | { kind: 'loading' }
  // Erevos's very first start: the whole setup, before the first space opens (components/setup.tsx); what needs it open, once it is (app/first-steps.tsx).
  | { kind: 'setup' }
  // `behind`: the space that goes on behind the password screen, until its password opens it again.
  | { kind: 'locked'; config: LockConfig; behind?: number }
  // `only`: the password was given for the SMS or the Contacts, which alone show; any other screen asks for it again.
  // Or a pattern opened hidden chats ('hidden'): they alone show, and the space is as locked as before.
  | { kind: 'open'; space: number; passwordLock: boolean; only?: OnlyPart }
  // This app moved to another edition (lib/edition-move.ts): no space opens, until the move is called off.
  | { kind: 'moved'; to: UpdateEdition; taken: boolean }
  // Set up already, and another edition made a move for it: asked before anything opens.
  | { kind: 'move-found'; move: FoundMove }
  // No lock and no space on a phone that had them: the keystore lost the keys (lock/start-mark.ts).
  | { kind: 'keys-lost' };

// The space that was open when Android took the screens away (Erevos swiped away from the recent
// apps), its look, and since when Erevos was away. The space goes on without them
// (lib/space-running.ts), and the screens that start again find it as after the background.
// `gated`: the password screen showed in front of it, and shows again.
// `only`: only the SMS or the Contacts showed (Phase), and only they show again.
let left: { space: number; passwordLock: boolean; look: Look; at: number; gated: boolean; only?: OnlyPart } | null = null;

// Shows the password screen when the lock is on, and the app once a space is open. The space
// decides what the chat finds on the phone (lock/space-data.ts) and how the app looks
// (theme/look.ts), and the screens start afresh in each space, so nothing of one shows in another.
// The password screen shows the look last used. With the password lock, locking puts the password
// screen in front of the open space, which goes on behind it, taking messages and ringing calls
// (lib/space-running.ts): its screens go, and with them the hidden chats. Its password shows it
// again; another space's closes it first. On Android the phone itself covers such a space's
// screens as they go out of sight, and keeps them covered when Erevos comes back after the lock's
// time, until the password screen is drawn: nothing of the space shows before it (lib/curtain.ts).
// Where the app goes on running out of sight, it locks there at its time, and the password screen
// is ready as Erevos comes back. A password given for the SMS (their icon, the widget's
// SMS button, an SMS notice) or the Contacts (their icon, the widget's button) shows only them; any
// other screen asks for it again, and then shows. What the Collection has open in Android (links
// other apps read its files by, PDFs, lib/collection-play.ts) goes when the space locks or closes,
// even while Erevos is in the background; its music plays on unless the owner chose otherwise.
export default function RootLayout() {
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [look, setLook] = useState<Look>(DEFAULT_LOOK);
  // Whether the kept look has come (show): until then the look is the default, which the launcher
  // icons that follow the theme must not take (FABLE! φ1), or they would change twice at each start.
  // They follow only the first space's look (lib/launcher-follow.ts), never the password screen's,
  // which is the last space's.
  const [lookKnown, setLookKnown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const phaseRef = useRef(phase);
  const lookRef = useRef(look);
  // The screens kept behind the password screen (#220) go, their effects stopped, before the space
  // they belong to closes or another opens: nothing of them then reads the other space's chats. Shell
  // shows nothing in their place and, drawn there, ScreensGone says so once React has stopped them
  // (it runs the effects of what went before those of what came). At most a second is waited.
  const goneWaits = useRef<(() => void)[]>([]);
  const screensGone = useCallback((): Promise<void> => {
    const current = phaseRef.current;
    if (current.kind !== 'locked' || current.behind === undefined) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        goneWaits.current = goneWaits.current.filter((wait) => wait !== done);
        resolve();
      };
      const timer = setTimeout(done, 1000);
      goneWaits.current.push(done);
      phaseRef.current = { kind: 'loading' };
      setPhase({ kind: 'loading' });
    });
  }, []);
  const screensWent = useCallback(() => {
    for (const done of [...goneWaits.current]) done();
  }, []);
  const backgroundAt = useRef<number | null>(null);
  // The password screen came from only the SMS or the Contacts, for something else: the password opens all.
  const wantsAll = useRef(false);
  const relockAfterCall = useRef(false);
  // The password screen was asked for and is not there yet (gate): the phone's cover stays, and
  // nothing asks for it again. `gateRun` tells one asking from the next.
  const gating = useRef(false);
  const gateRun = useRef(0);
  // Which fast unlock, lock or start is the latest: what a fast unlock leaves for after the
  // password screen has gone is done only while nothing came after it.
  const unlockRun = useRef(0);
  // What the phone counted as the screens came back (lib/curtain.ts), taken once and kept until
  // Erevos is told it is in front.
  const backTaken = useRef<CurtainBack | null>(null);
  // Another space to open, its password just given in the open one (LockState.openSpace): it opens
  // once the screens of the one that closed are gone.
  const switching = useRef<Unlocked | null>(null);
  // Not now to a move another edition made: Erevos opens as before, this once.
  const skipMoveAsk = useRef(false);
  // The owner read that the keys are lost and went on: not said a second time in this run.
  const keysLostSeen = useRef(false);
  const lang = useLang();
  // The words of Send to's encrypting screen follow the language (lib/share-texts.ts).
  useEffect(() => {
    if (Platform.OS === 'android') tellShareTexts();
  }, [lang]);
  // Other cameras show what they took with Erevos while the Collection is on (#230).
  useEffect(() => (Platform.OS === 'android' ? followReviewOn() : undefined), []);
  // The SOS alarms' channel, there ahead so it can be let through Do Not Disturb (lib/sos-alarm.ts).
  useEffect(() => {
    if (Platform.OS === 'android') prepareSosAlarm();
  }, []);
  // What the Collection's camera left unencrypted in the cache, if Erevos stopped before it was kept,
  // and what a save out of Erevos left there, a chat written out as text too, if it stopped midway.
  useEffect(() => {
    if (Platform.OS === 'android') clearCameraCache();
    clearUnsaved();
  }, []);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    lookRef.current = look;
  }, [look]);
  // A space with a password lock keeps its screens out of screenshots and the recent apps
  // preview, unless Screenshots is off; set to Always, every screen does, before a space opens
  // too (lib/screen-privacy.ts). Read again as a space opens or closes.
  const shotsOpen = phase.kind === 'open';
  const privateLock = shotsOpen && phase.passwordLock;
  useEffect(() => {
    let live = true;
    void sayScreenPrivacy()
      .then((mode) => live && keepPrivate('lock', lockKeeps(mode, shotsOpen, privateLock)))
      .catch(() => live && keepPrivate('lock', privateLock));
    return () => {
      live = false;
    };
  }, [shotsOpen, privateLock]);

  const fail = useCallback((e: unknown) => {
    stopSpaceRunning();
    setError(plainError(e));
  }, []);

  // A look is shown once its style's fonts are ready, so no screen shows without them.
  const show = useCallback(async (next: Look) => {
    // And the narrow or rounded letters, where the look is set in them (FABLE! ν3): no flash of the phone's own at a start.
    await Promise.all([ensureStyleFonts(next.style), ensureChosenFonts(shownFont(next))]);
    setLook(next);
    setLookKnown(true);
  }, []);

  const openSpace = useCallback(
    async (space: number, passwordLock: boolean, key: StoreKey, only?: OnlyPart) => {
      const began = Date.now();
      setCurrentSpace(space, key);
      const data = await loadSpaceData(space, key);
      const loaded = Date.now();
      // A stopped space reaches no relay, nor Nostr, until it starts again (lib/forget-me.ts).
      setRelayStopped(data.stopped > 0);
      // Tor starts in the background, unless the space's way is Nothing (the default), through
      // the space's bridges if it has any; until it is ready, the way 'messages' sends straight,
      // and the way 'all' waits for it.
      // Automatic bridges learn, in this space's own settings, the way that works on each kind of network.
      const spaceKey = copyKey(key);
      setTorMemory(
        () => callAudio?.networkKind?.() ?? 'other',
        (bridges) => updateSpaceData(space, spaceKey, { bridges }).then(() => undefined),
      );
      // Direct connections (lib/direct.ts), on unless turned off: off, and kept off, in a space where
      // anything goes through Tor, so that turning Tor off later connects nothing directly unasked.
      const direct = directOf(data);
      setDirect(direct);
      if (direct !== data.direct) updateSpaceData(space, spaceKey, { direct }).catch(() => undefined);
      applyTor(data.tor, data.bridges).catch(() => undefined);
      // Its texts go through Nostr unless it says not, the way its Tor way says (lib/nostr.ts).
      setNostr(nostrOf(data.nostr), data.nostr.tor === true);
      const kept = data.look ?? (await loadLockScreenLook());
      await show(kept);
      setPhase({ kind: 'open', space, passwordLock, only });
      // Where opening after the password or the fingerprint waited (#220): reading the space, its look.
      note('lock', 'space-open', { read: loaded - began, look: Date.now() - loaded });
      // The password screen takes only the first space's look, as the launcher icons do: with the
      // look of the space opened last, it would tell that another one was opened since (12-21
      // AI-assisted security review).
      if (space === 0) saveLockScreenLook(kept).catch(() => undefined);
      setTimeout(() => void runAutoBackup().catch(() => undefined), BACKUP_AFTER_MS);
      // The Collection copied to its server, when it has one (lib/collection-webdav.ts), and what
      // the camera took sent to its Immich server, when it has one (lib/collection-immich.ts), and
      // copied into the gallery, should some copies still wait (lib/camera-copies.ts).
      collectionJobsAfterOpen();
      // A place on LPHL's open server the first start still wants is taken now (lib/open-place.ts).
      void retryFirstServer().catch(() => undefined);
      // What the camera took for this space while Erevos was locked comes in, and it takes for
      // this space from now on (lock/camera-drop.ts).
      cameraFollows(passwordLock);
      tapesFollow();
      // Speed dial with Erevos locked, should a restore have taken its copy away (lib/phone-sims.ts).
      if (passwordLock && moduleOn('phone')) void PhoneSims.open(space, spaceKey).then((sims) => sims.keepLockedCopy()).catch(() => undefined);
      // A new Erevos is told at the top of the chats (lib/release-look.ts).
      watchReleases();
    },
    [show],
  );

  const start = useCallback(async () => {
    // What a fast unlock left for later is not done for a space that closes.
    unlockRun.current += 1;
    // Nothing of the space that was open stays in memory, nor its screens: they start afresh
    // once a space opens (after a backup is restored too). Those behind the password screen go first.
    await screensGone();
    // An SOS counting goes first, while the space's ways are still there (lib/sos-count.ts).
    await sosBeforeClose();
    closeSpace();
    wantsAll.current = false;
    // A link Erevos came back with opens after the password (lib/open-link.ts).
    lockingKeepsLink();
    setPhase({ kind: 'loading' });
    // The person-in-danger switch's wipe, when Erevos was not opened for the hours set (lib/dead-switch.ts):
    // before any password, so whoever has the phone then finds nothing.
    // Where it could not wipe, Erevos starts as ever, sooner than stay on this screen (FABLE! 2 σ2).
    if (await deadWipeDue().catch(() => false)) {
      if (await wipeNow().then(() => true, () => false)) return;
    }
    // The keystore holds the same entries whatever is in use: made once per start, beside the
    // rest, since the password screen need not wait for them.
    if (!hiddenPrepared) {
      hiddenPrepared = true;
      void cryptoReady().then(() => prepareHidden()).catch(() => undefined);
    }
    // What an import was still writing when Erevos stopped last time (lib/pending-chunks.ts): once
    // per start, before any import can begin.
    if (!pendingSwept) {
      pendingSwept = true;
      void sweepPendingChunks().catch(() => undefined);
    }
    // On a computer the core loads beside the app, and nothing that needs it opens before it.
    await cryptoReady();
    // The VPN of the app, when one is set, before anything reaches a server (lib/vpn.ts): once per start.
    await startVpn();
    // Password slots from before Argon2id get it now, while the password screen shows (after a
    // backup is restored too); whatever changes the lock waits for it.
    void hardenLock().catch(() => undefined);
    void syncBootStart().catch(() => undefined);
    await loadLang();
    // Moved to another edition (lib/edition-move.ts): nothing opens here, so that nothing comes in
    // that it does not get; a move not taken within a day goes, and Erevos opens as before.
    const moved = movedOut();
    if (moved) {
      // Nor does it go on receiving in the background, nor tell of messages there.
      try {
        callAudio?.stopReceiving?.();
      } catch {
        // A build from before it.
      }
      await show(await loadLockScreenLook());
      setPhase({ kind: 'moved', ...moved });
      return;
    }
    // Which parts of Erevos run (lib/modules.ts): every one, until the owner chooses.
    await loadModules();
    followModuleIcons();
    const config = await loadLockConfig();
    // A move taken here whose edition could not be told so then (lib/edition-move.ts).
    void tellMoveTaken();
    // The keystore lost Erevos's keys: said, and nothing is written until its owner goes on
    // (12-21 AI-assisted security review). Not a first start, which this would else be taken for.
    if (!keysLostSeen.current && (await keysLost(config.direct !== null || config.slots.length > 0, await firstStart()))) {
      await show(await loadLockScreenLook());
      setPhase({ kind: 'keys-lost' });
      return;
    }
    const setUp = config.direct !== null || config.slots.length > 0 || modulesChosen() || !(await firstStart());
    // A move another edition made for this one, set up already: asked first (the first start's setup asks itself).
    const found = setUp && !skipMoveAsk.current ? await waitingMove() : null;
    skipMoveAsk.current = false;
    if (found) {
      await show(await loadLockScreenLook());
      setPhase({ kind: 'move-found', move: found });
      return;
    }
    if (config.direct !== null) {
      // The lock was turned off in a later space: that one opens directly, with its key from the keystore.
      await openSpace(config.direct, false, await loadOpenKey(config.direct));
    } else if (config.slots.length > 0) {
      await show(await loadLockScreenLook());
      setPhase({ kind: 'locked', config });
    } else if (!modulesChosen() && (await firstStart())) {
      // The very first start: the whole setup first, as far as it went before (lib/setup-draft.ts),
      // then the first space opens with it.
      await loadDraft(modulesHere());
      await show(await loadLockScreenLook());
      setPhase({ kind: 'setup' });
    } else {
      await openSpace(0, false, await firstSpaceKey());
    }
  }, [openSpace, show, screensGone]);

  // The first start's setup is done: what it chose is kept for once the first space is open
  // (lib/setup-after.ts), then the space is made with it and opens, and what needs it open goes on
  // there (app/first-steps.tsx). The whole setup: the space opens already in the mode chosen, and
  // locked with the password typed, as Settings locks it (app/security.tsx), so nothing goes out
  // before in another mode, and the password is not asked for again. Moving from another phone, or
  // linking to it: the space opens as a new one, and the rest follows the backup, or the phone.
  // An invite that opened Erevos for the first time opens once that is done, however long it took.
  const setupDone = useCallback(
    async ({ modules, name, restore, linkPhone, chosen }: SetupChoice) => {
      const invite = peekLink() ?? undefined;
      // Erevos's own chats, for a new start: the first space takes a place on LPHL's open server
      // once it is open (lib/open-place.ts), unless another server was chosen, or the invite it
      // opened with brings one.
      const lphl = modules.includes('erevos') && !restore && !linkPhone && !bringsServer(invite) && chosen?.server !== 'other';
      const kept = await keepSetupAfter({
        name,
        modules,
        ...(restore ? { restore: 'wanted' as const } : {}),
        ...(linkPhone ? { linkPhone } : {}),
        ...(invite ? { invite } : {}),
        ...(chosen ? { chosen } : {}),
      }).then(
        () => true,
        () => false,
      );
      await (lphl ? wantFirstServer(0) : firstServerDone()).catch(() => undefined);
      await setModules(modules);
      if (kept) {
        dropLink();
        keepLink('erevos://first-steps');
      } else setupKeepsLink();
      if (!chosen) {
        await dropDraft();
        forgetPassword();
        await start();
        return;
      }
      const key = await firstSpaceKey();
      await updateSpaceData(0, key, modeChange(await loadSpaceData(0, key), chosen.mode));
      const password = chosen.lock ? typedPassword().password : '';
      if (password) {
        // No other space has a password at the first start: none can be opened with it instead.
        await lockWithPassword(0, password, key);
        // The spaces second passwords open exist from now on, used or not.
        await prepareSpaces(1);
        // Kept only for the fingerprint or face, which the space turns on once open
        // (app/first-steps.tsx), and only when what the setup chose was kept for it.
        if (!chosen.fingerprint || !kept) forgetPassword();
      }
      await dropDraft();
      await openSpace(0, !!password, key);
    },
    [start, openSpace],
  );

  // The password screen in front of the open space, which goes on behind it. Its contacts' names
  // leave the call screen, and a link Erevos came back with opens after the password; or `link`,
  // when given ('' for none): the screen that asked for the password again, with only the SMS or the Contacts open.
  const gate = useCallback(
    async (space: number, link?: string) => {
      // Covered first, at once: the password screen takes a moment to make (lib/curtain.ts).
      lowerCurtain();
      gating.current = true;
      // What a fast unlock left for later is not done once the space locks again.
      unlockRun.current += 1;
      const run = ++gateRun.current;
      setTimeout(() => {
        if (gating.current && gateRun.current === run) start().catch(fail);
      }, GATE_STUCK_MS);
      setSpaceGated(true);
      setHiddenAlone(false);
      // The password screen shows again, Erevos having stayed in the phone's memory: the person-in-danger
      // switch's wipe is looked at here too, not only as Erevos starts (lib/dead-switch.ts).
      void deadWipeDue()
        .then((due) => (due ? wipeNow() : undefined))
        .catch(() => undefined);
      // Its screens stay behind the password screen, unseen, so that it opens again at once (#220):
      // only the home screen, as the password then opens it, with no chat, camera or recording left
      // going on under it. Back to the first screen, then to the home screen from it: kept when that
      // is the home screen (POP_TO finds it), put in its place when Erevos opened on another one.
      try {
        if (router.canDismiss()) router.dismissAll();
        router.dismissTo('/' as Href);
      } catch {
        // No screens yet to go back from.
      }
      clearKnownNames();
      forgetSealedPhotos();
      collectionLocked();
      copiedGone();
      stopCollectionServers();
      stopImmich();
      lockingKeepsLink();
      // Asked for again with only the SMS or the Contacts open: the password then opens all.
      wantsAll.current = link !== undefined;
      if (link !== undefined) {
        dropLink();
        if (link) keepLink(link);
      }
      const config = await loadLockConfig();
      if (config.direct !== null || config.slots.length === 0) return start();
      setPhase({ kind: 'locked', config, behind: space });
    },
    [start, fail],
  );

  // The phone's cover goes once a screen that is not the space's is drawn under it: the password
  // screen, or whatever else shows in its place (Shell marks each with CurtainEnd).
  useEffect(() => {
    if (error === null && phase.kind === 'open') return;
    gating.current = false;
    liftCurtain(true);
  }, [phase, error]);

  // Locks the space that shows: behind the password screen with the password lock, otherwise as Erevos starts.
  const relock = useCallback(() => {
    const current = phaseRef.current;
    return current.kind === 'open' && current.passwordLock ? gate(current.space) : start();
  }, [gate, start]);

  // A password typed or a fingerprint given: the space behind the password screen shows again, or,
  // for another, it closes and that one opens. Given for the SMS or the Contacts, it shows only them.
  const unlocked = useCallback(
    async ({ space, key }: { space: number; key: StoreKey }) => {
      const current = phaseRef.current;
      const behind = current.kind === 'locked' ? current.behind : undefined;
      // A password asked for again, from only the SMS or the Contacts, opens all of the space.
      const only = wantsAll.current ? undefined : (onlyPartOf(peekLink()) ?? undefined);
      wantsAll.current = false;
      if (behind !== undefined && behind === space && spaceGated() && isOpenKey(key)) {
        // Each step timed and counted for the log for testing (#220): what takes the time after a
        // fast unlock, and when Erevos could run nothing else (lib/unlock-drawn.ts).
        const began = Date.now();
        const round = unlockCounts(began);
        const run = ++unlockRun.current;
        const gaps = unlockGaps(began, UNLOCK_COUNTED_MS + 500);
        const watch = setInterval(() => gaps.seen(Date.now()), GAP_EVERY_MS);
        // The password screen goes first: the screens under it are as they were, so they show at
        // once. What the space does as it shows again (it counts as shown, its names come back,
        // what the camera took comes in, the Collection's jobs) starts once they are drawn, two
        // frames on, so that none of it keeps the password screen up. Until then the space still
        // counts as behind the password screen, as it did a moment before.
        setPhase({ kind: 'open', space, passwordLock: true, only });
        let owed = true;
        const rest = () => {
          if (!owed) return;
          owed = false;
          // Locked again meanwhile, or closed: that lock, or the next opening, does its own.
          if (unlockRun.current !== run || !spaceGated() || !isOpenKey(key)) return;
          const waited = Date.now() - began;
          const at = Date.now();
          setSpaceGated(false);
          const gateMs = Date.now() - at;
          forgetKnownNamesAfter(-1);
          void refreshKnownNames();
          collectionJobsAfterOpen();
          // What the camera took in front of the password screen comes in.
          cameraFollows(true);
          tapesFollow();
          const told = lastGateTold();
          note('lock', 'unlock-steps', { wait: waited, gate: gateMs, most: told.most, heard: told.n, rest: Date.now() - at - gateMs });
          // Two frames after all of it was started: with what was drawn, read and done by then
          // (the home screen and for how long, its rows, the space's screens, the kept values read).
          requestAnimationFrame(() => requestAnimationFrame(() => note('lock', 'unlock-drawn', { ms: Date.now() - began, ...unlockCount() })));
        };
        requestAnimationFrame(() => requestAnimationFrame(rest));
        setTimeout(rest, UNLOCK_REST_MS);
        setTimeout(() => {
          clearInterval(watch);
          const count = unlockCount();
          const reads = unlockReads();
          // Locked and opened again meanwhile: that opening counts its own, and says so itself.
          if (!unlockCounted(round)) return;
          note('lock', 'unlock-after', { ms: Date.now() - began, ...count });
          // The kept values whose reading kept Erevos busy, and when it could run nothing else.
          for (const read of reads) note('lock', 'unlock-read', { name: read.name, ms: read.ms });
          for (const gap of gaps.found()) note('lock', 'unlock-busy', { from: gap.from, ms: gap.ms });
        }, UNLOCK_COUNTED_MS);
        return;
      }
      // Another space, or this one opened anew: its screens behind the password screen go first.
      // The password screen goes with them, so what then fails is said here, with Try again, and
      // not by a password screen no longer there.
      if (behind !== undefined) {
        await screensGone();
        await sosBeforeClose();
        closeSpace();
        await openSpace(space, true, key, only).catch(fail);
        return;
      }
      await openSpace(space, true, key, only);
    },
    [openSpace, screensGone, fail],
  );

  // A pattern drawn on the password screen opened hidden chats (lock/hidden-way.ts): they show, and
  // nothing else does. Their space stays as locked as it was (spaceGated): its notices name no one,
  // its chats count as not on the screen, and the home screen under them shows nothing. They close
  // to the password screen (app/chat.tsx, app/index.tsx). A link that waited for the password goes,
  // or it would ask for it at once.
  const hiddenOpened = useCallback((place: HiddenPlace) => {
    const current = phaseRef.current;
    if (current.kind !== 'locked' || current.behind === undefined || !spaceGated() || gating.current) return;
    // Erevos left the screen while the pattern was checked: it is drawn again.
    if (AppState.currentState === 'background') return;
    unlockRun.current += 1;
    wantsAll.current = false;
    dropLink();
    handOverHidden(place);
    setHiddenAlone(true);
    setPhase({ kind: 'open', space: current.behind, passwordLock: true, only: 'hidden' });
    router.push('/chat?hidden=open' as Href);
  }, []);

  // Those hidden chats closed, whichever way they did: the password screen shows at once.
  const onlyHidden = phase.kind === 'open' && phase.only === 'hidden';
  useEffect(() => {
    if (!onlyHidden) return;
    let opened = openHiddenPlace() !== null;
    return onHiddenPlaceChange(() => {
      const current = phaseRef.current;
      if (openHiddenPlace()) opened = true;
      else if (opened && !gating.current && current.kind === 'open' && current.only === 'hidden') relock().catch(fail);
    });
  }, [onlyHidden, relock, fail]);

  // Back to the space that went on without its screens, as from the background: while the lock
  // would not have closed it yet, or a call rings or goes on, which locks once it ends. Otherwise
  // the password screen comes in front of it.
  const goOn = useCallback(
    async (was: NonNullable<typeof left>) => {
      await show(was.look);
      if (was.passwordLock && awayClock() - was.at > lockAfterNow()) relockAfterCall.current = true;
      else if (was.passwordLock) {
        forgetKnownNamesAfter(-1);
        collectionLockAfter(-1);
      }
      setPhase({ kind: 'open', space: was.space, passwordLock: was.passwordLock, only: was.only });
    },
    [show],
  );

  useEffect(() => {
    const was = left;
    left = null;
    let open: number | null = null;
    try {
      open = currentSpace().space;
    } catch {
      // No space is open.
    }
    if (was === null || was.space !== open) start().catch(fail);
    else if (!was.gated && (!was.passwordLock || awayClock() - was.at <= lockAfterNow() || currentCall() !== null || hiddenRingHoldsLock()))
      // Only the SMS or the Contacts showed, and another icon or a notice brings Erevos back: the
      // password first, as when it is locked, which then opens what that one names. The part
      // showed a moment before otherwise.
      void (was.only ? linkStartedWith() : Promise.resolve(undefined))
        .then((href) => (href === undefined || onlyPartOf(href) === was.only ? goOn(was) : show(was.look).then(() => gate(was.space))))
        .catch(fail);
    else
      show(was.look)
        .then(() => gate(was.space))
        .catch(fail);
  }, [start, goOn, gate, show, fail]);

  // Android took the screens away, Erevos swiped away from the recent apps: the open space goes
  // on, ready for messages and calls, and a call ends, as it would have no screen.
  useEffect(
    () => () => {
      const current = phaseRef.current;
      const at = backgroundAt.current ?? awayClock();
      // Hidden chats that showed with their space locked closed with the screens: the password screen shows.
      if (current.kind === 'open' && current.only === 'hidden') left = { space: current.space, passwordLock: true, look: lookRef.current, at, gated: true };
      else if (current.kind === 'open') left = { space: current.space, passwordLock: current.passwordLock, look: lookRef.current, at, gated: false, only: current.only };
      else if (current.kind === 'locked' && current.behind !== undefined && spaceGated()) left = { space: current.behind, passwordLock: true, look: lookRef.current, at, gated: true };
      else left = null;
      setHiddenAlone(false);
      endCall();
      endGroupCall();
    },
    [],
  );

  // Android's notices, shown while the app is closed, say it in the app's language too.
  useEffect(() => {
    callAudio?.setLanguage?.(lang);
    // The widget's words follow the app's language (modules/erevos-widget).
    refreshWidget();
    // So does the web app's notice while it is closed (pwa/sw.js).
    noticeLanguage(lang);
  }, [lang]);

  // The launchers that show a number on each icon apart (Huawei's and Honor's, modules/erevos-widget)
  // follow Number on the icon, also while Erevos is closed: told it as Erevos starts and as it changes.
  useEffect(() => {
    const tell = () => void iconNumberOn().then(setIconNumbers);
    tell();
    return onIconNumberChange(tell);
  }, []);

  // The web app's notice tells of what came since Erevos was last on the screen: from nothing again
  // when it shows, and when it leaves (not when it opens in a tab out of sight).
  useEffect(() => {
    if (AppState.currentState === 'active') noticeSeen();
    const subscription = AppState.addEventListener('change', () => noticeSeen());
    return () => subscription.remove();
  }, []);

  // The web app's service worker refused code from the server: said at once, locked or open.
  useEffect(() => startIntegrityAlarm(), []);

  // While a space is open, Erevos looks now and then whether an automatic backup is due.
  const spaceOpen = phase.kind === 'open';
  useEffect(() => {
    // In the battery mode Sleep the phone is not let sleep early while one is made (lib/sleep-look.ts).
    if (!spaceOpen) return;
    const timer = setInterval(() => void awakeWhile(checkAutoBackup()).catch(() => undefined), BACKUP_CHECK_MS);
    return () => clearInterval(timer);
  }, [spaceOpen]);

  useEffect(() => {
    let lockTimer: ReturnType<typeof setTimeout> | null = null;
    let coverTimer: ReturnType<typeof setTimeout> | null = null;
    // The lock's time has passed with Erevos still out of sight, where the app goes on running
    // there (it takes messages in the background): it locks now, behind the phone's cover, so the
    // password screen is ready as Erevos comes back. Back already: decided as it is told so, below.
    const lockAway = () => {
      lockTimer = null;
      const current = phaseRef.current;
      if (backgroundAt.current === null || gating.current || current.kind !== 'open' || !current.passwordLock) return;
      backTaken.current ??= curtainBack();
      if (backTaken.current) return;
      // «At once» with a dialog over Erevos: nothing yet, until it goes out of sight; then the names
      // and the Collection's open files go at once too.
      if (onlyOutOfSight()) {
        if (!curtainDown()) {
          lockTimer = setTimeout(lockAway, OUT_OF_SIGHT_EVERY_MS);
          return;
        }
        forgetKnownNamesAfter(0);
        collectionLockAfter(0);
      }
      if (currentCall() || hiddenRingHoldsLock()) relockAfterCall.current = true;
      else gate(current.space).catch(fail);
    };
    const subscription = AppState.addEventListener('change', (state) => {
      const current = phaseRef.current;
      if (state === 'background') {
        backgroundAt.current = awayClock();
        backTaken.current = null;
        // What was read here is no longer new on the widget.
        refreshWidget();
        // An automatic backup that is due is made now, while the space is still open.
        if (current.kind === 'open') void checkAutoBackup().catch(() => undefined);
        // The names of the space's contacts go when it would lock, even if the app does not run
        // then; so does what the Collection has open, in Android.
        if (current.kind === 'open' && current.passwordLock) {
          // With «At once», where a dialog may be over Erevos, they go once it is out of sight (lockAway),
          // and in 30 seconds at the latest, as before there was a choice.
          const after = onlyOutOfSight() ? RELOCK_DEFAULT : lockAfterNow();
          forgetKnownNamesAfter(after);
          collectionLockAfter(after);
          if (lockTimer) clearTimeout(lockTimer);
          lockTimer = setTimeout(lockAway, lockAfterNow());
        }
      }
      if (state !== 'active') return;
      if (lockTimer) clearTimeout(lockTimer);
      lockTimer = null;
      // How long Erevos was away: by the phone's count where it keeps one, on the clock nobody can
      // set, which is what it kept its cover by (lib/curtain.ts); else by the app's own.
      const back = backTaken.current ?? curtainBack();
      backTaken.current = null;
      const since = backgroundAt.current;
      backgroundAt.current = null;
      if (back === null && since === null) return;
      // Locked already, or locking: the cover goes with the password screen.
      if (gating.current || current.kind !== 'open' || !current.passwordLock) return;
      // The cover is never left over an open space: one still there in a while locks it.
      if (coverTimer) clearTimeout(coverTimer);
      coverTimer = setTimeout(() => {
        coverTimer = null;
        const now = phaseRef.current;
        if (AppState.currentState !== 'active' || !curtainDown() || gating.current || now.kind !== 'open') return;
        if (now.passwordLock) gate(now.space).catch(fail);
        else liftCurtain(false);
      }, COVER_LEFT_MS);
      if (!awayLong(back, since === null ? null : awayClock() - since, lockAfterNow()) || (onlyOutOfSight() && back === null)) {
        forgetKnownNamesAfter(-1);
        collectionLockAfter(-1);
        liftCurtain(false);
        return;
      }
      // A call that rang in the background, or goes on, would lose its screen behind the password:
      // it locks once the call ends. So does a hidden call that rings, or that its PIN answered
      // and that has not come yet (lib/hidden-ring.ts).
      if (currentCall() || hiddenRingHoldsLock()) {
        relockAfterCall.current = true;
        liftCurtain(false);
      } else gate(current.space).catch(fail);
    });
    let answerTimer: ReturnType<typeof setTimeout> | null = null;
    const relockWhenDone = () => {
      if (answerTimer) clearTimeout(answerTimer);
      answerTimer = null;
      // Nor before the call's recording is kept (lib/call-record.ts): that says so as it is.
      if (!relockAfterCall.current || currentCall() || tapeKeeping()) return;
      if (hiddenRingHoldsLock()) {
        // The PIN answered a hidden call that has not come: once it no longer waits, it locks.
        const ends = hiddenAnswerEndsAt();
        if (ends !== null) answerTimer = setTimeout(relockWhenDone, Math.max(0, ends - Date.now()) + 50);
        return;
      }
      relockAfterCall.current = false;
      if (phaseRef.current.kind === 'open') relock().catch(fail);
    };
    const stopCalls = onCallChange(relockWhenDone);
    const stopRings = onHiddenRingingChange(relockWhenDone);
    return () => {
      subscription.remove();
      stopCalls();
      stopRings();
      if (answerTimer) clearTimeout(answerTimer);
      if (lockTimer) clearTimeout(lockTimer);
      if (coverTimer) clearTimeout(coverTimer);
    };
  }, [gate, relock, fail]);

  // Erevos could not open: it starts again, from the password, with nothing of before in memory.
  const retry = useCallback(() => {
    setError(null);
    start().catch(fail);
  }, [start, fail]);

  // This app has just moved to another edition (app/updates.tsx): the space closes, and only that shows.
  useEffect(() => onMovedOut(() => void start().catch(fail)), [start, fail]);

  // Not now to a move another edition made (components/moved-out.tsx): Erevos opens as before.
  // The owner read that the keys are lost and goes on: as new from here, and the start goes its usual way.
  const keysLostGoOn = useCallback(() => {
    keysLostSeen.current = true;
    void markStart({ set: false, lock: false }).then(retry);
  }, [retry]);
  const moveLater = useCallback(() => {
    skipMoveAsk.current = true;
    start().catch(fail);
  }, [start, fail]);

  // The look for the password screen: the first space's only (see where a space opens).
  const lockLookFrom = useCallback(async (next: Look) => {
    const phase = phaseRef.current;
    if (phase.kind === 'open' && phase.space === 0) await saveLockScreenLook(next);
  }, []);

  // A look changed on the Appearance screen: kept in the open space, and copied for the password screen.
  const keepLook = useCallback(async (next: Look) => {
    setLook(next);
    // Chosen in the first start's Theme (#197, components/start-theme.tsx): kept for the password
    // screen, where the first space finds it as it opens with no look of its own.
    if (phaseRef.current.kind === 'setup') {
      await saveLockScreenLook(next);
      return;
    }
    if (phaseRef.current.kind !== 'open') return;
    // To the account's other devices too, as they share the settings (lib/sync/settings.ts).
    settingChanged('look', lookToShare(next));
    await Promise.all([updateCurrentSpaceData({ look: next }), lockLookFrom(next)]);
  }, []);

  // The settings the account's devices share: the language, and the open space's look, which a
  // look chosen on another device replaces here (lib/sync/settings.ts).
  useEffect(() => {
    void loadSettingsShared().catch(() => undefined);
    const stopLanguage = shareLanguage();
    const stopLastSeen = shareLastSeen();
    const stopNow = onSettingNow('look', () => (phaseRef.current.kind === 'open' ? lookToShare(lookRef.current) : undefined));
    const stopCame = onSettingCame('look', async (value) => {
      if (phaseRef.current.kind !== 'open') return;
      const next = lookFrom(value, lookRef.current);
      if (!next || JSON.stringify(next) === JSON.stringify(lookRef.current)) return;
      await show(next);
      await Promise.all([updateCurrentSpaceData({ look: next }), lockLookFrom(next)]);
    });
    return () => {
      stopLanguage();
      stopLastSeen();
      stopNow();
      stopCame();
    };
  }, [show]);

  // What the space's screens are told of the lock: the same while they wait behind the password
  // screen and as the same space shows again (lib/lock-shown.ts, #220), so the lock itself has none
  // of them drawn again as the password opens it. Made anew only when one of the three changes.
  const onlyWas = useRef<OnlyPart | null>(null);
  if (phase.kind === 'open') onlyWas.current = phase.only ?? null;
  const shown = lockShown(phase, onlyWas.current);
  // The first drawing with the space open again after a fast unlock, for the log for testing (#220).
  if (phase.kind === 'open') unlockRootDrawn();
  const lockState = useMemo<LockState>(
    () => ({
      space: shown.space,
      passwordLock: shown.passwordLock,
      setPasswordLock: (on) => {
        setPhase((p) => (p.kind === 'open' ? { ...p, passwordLock: on } : p));
        // The lock was turned on or off in the open space: the locked camera takes for it from
        // now on, or for none, without waiting for the space to open again.
        cameraFollows(on);
      },
      lockNow: () => {
        // Locked, or locking: once is enough.
        if (gating.current || phaseRef.current.kind === 'locked') return;
        relock().catch(fail);
      },
      closeNow: () => {
        start().catch(fail);
      },
      openSpace: (other) => {
        // An SOS counting goes first, while the space's ways are still there (lib/sos-count.ts).
        void sosBeforeClose().then(() => {
          // Nothing of the open space stays, nor its screens, before the other opens.
          closeSpace();
          wantsAll.current = false;
          switching.current = other;
          setPhase({ kind: 'loading' });
        });
      },
      only: shown.only,
      unlockAll: (link) => {
        const current = phaseRef.current;
        if (current.kind === 'open' && current.passwordLock) gate(current.space, link ?? '').catch(fail);
      },
    }),
    [shown.space, shown.passwordLock, shown.only, start, relock, gate, fail],
  );

  // The other space a password given in the open one opens, now that nothing of the one before shows.
  useEffect(() => {
    const other = switching.current;
    if (phase.kind !== 'loading' || !other) return;
    switching.current = null;
    openSpace(other.space, true, other.key).catch(fail);
  }, [phase, openSpace, fail]);

  // Keyboard tracking for every screen and sheet, the password screen too (components/keyboard.tsx).
  return (
    <WebSafeArea>
      <KeyboardProvider>
        <ThemeProvider look={look} onChange={keepLook} phone iconsFollow={lookKnown && phase.kind === 'open' && phase.space === 0}>
          {/* A touch anywhere says the owner is there, for safety messages (lib/safety.ts). */}
          <View style={{ flex: 1 }} onTouchStart={() => ownerTouched()}>
            <Shell lang={lang} phase={phase} error={error} lockState={lockState} onUnlock={unlocked} onHidden={hiddenOpened} onGone={screensWent} onRetry={retry} onMoveLater={moveLater} onKeysLost={keysLostGoOn} onSetup={(choice) => setupDone(choice).catch(fail)} />
          </View>
          {Platform.OS === 'web' ? <WebStatusStrip /> : null}
          {/* What the keyboard is on, ringed (#138). */}
          <FocusRing />
        </ThemeProvider>
      </KeyboardProvider>
    </WebSafeArea>
  );
}

// In a browser, expo-router gives every screen a safe area of nothing (its provider there measures
// nothing), so on an iPhone the web app lay under the status bar and the notch: the top bar's
// buttons could not be seen or pressed (#85). There a provider of the library itself reads the
// browser's own edges (env(safe-area-inset-*), as index.html covers the whole screen), and every
// screen keeps clear of them as on a phone.
function WebSafeArea({ children }: { children: ReactNode }) {
  return Platform.OS === 'web' ? <SafeAreaProvider>{children}</SafeAreaProvider> : <>{children}</>;
}

// An iPhone writes the web app's clock and battery in white, whatever the look (index.html asks for
// a see-through status bar, black-translucent). In a light look their strip, above the screen's
// edge, is dark, so they can be read (#85).
function WebStatusStrip() {
  const { scheme, colors } = useTheme();
  const insets = useSafeAreaInsets();
  if (scheme !== 'light' || insets.top === 0) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: colors.text }} />;
}

function Shell({ lang, phase, error, lockState, onUnlock, onHidden, onGone, onRetry, onMoveLater, onKeysLost, onSetup }: {
  lang: Lang;
  phase: Phase;
  error: string | null;
  lockState: LockState;
  onUnlock: (space: { space: number; key: StoreKey }) => Promise<void>;
  /** Hidden chats a pattern drawn on the password screen opened. */
  onHidden: (place: HiddenPlace) => void;
  /** Called once the screens kept behind the password screen have gone (ScreensGone). */
  onGone: () => void;
  /** Starts again after Erevos could not open: from the password, as when it starts. */
  onRetry: () => void;
  /** Not now to a move another edition made for this app. */
  onMoveLater: () => void;
  onKeysLost: () => void;
  /** What the first start's setup chose. */
  onSetup: (choice: SetupChoice) => Promise<void>;
}) {
  useDrawCounted();
  const { colors, scheme } = useTheme();
  const bar = <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
  // While a space with a password lock shows, the phone covers its screens as they go out of sight
  // (lib/curtain.ts), in the look's ground colour. Not while a call rings or goes on, nor a hidden
  // one: its screen shows at once as Erevos comes back, and the space locks when it ends.
  const covered = phase.kind === 'open' && phase.passwordLock && !error;
  const ground = colors.ground;
  useEffect(() => {
    if (!covered) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const arm = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      const holds = !!currentCall() || hiddenRingHoldsLock();
      armCurtain(holds ? null : relockAfter(), ground);
      // A hidden call its PIN answered stops holding the lock by itself, with nothing said (lib/hidden-ring.ts).
      const ends = hiddenAnswerEndsAt();
      if (holds && ends !== null) timer = setTimeout(arm, Math.max(0, ends - Date.now()) + 50);
    };
    arm();
    const stopCalls = onCallChange(arm);
    const stopRings = onHiddenRingingChange(arm);
    return () => {
      stopCalls();
      stopRings();
      if (timer) clearTimeout(timer);
      armCurtain(null, ground);
    };
  }, [covered, ground]);
  // The password screen is gone from in front of the space and its screens show: said once after
  // a fast unlock, for the log for testing (#220), with how long the drawing that took it away
  // lasted from the root down (lib/unlock-drawn.ts).
  const showing = phase.kind === 'open' && !error;
  useLayoutEffect(() => {
    if (!showing) return;
    const shown = unlockShown();
    if (shown) note('lock', 'unlock-shown', shown);
  }, [showing]);

  if (error) {
    return (
      <ScreenBackdrop>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: gap.xl, gap: gap.sm, backgroundColor: colors.ground }}>
          <Text variant="heading" style={{ textAlign: 'center' }}>
            {t('Erevos could not open')}
          </Text>
          <Text tone="muted" style={{ textAlign: 'center' }}>
            {error}
          </Text>
          <Button title={t('Try again')} kind="secondary" compact onPress={onRetry} />
        </View>
        <CurtainEnd />
        {bar}
      </ScreenBackdrop>
    );
  }
  if (phase.kind === 'loading') {
    return (
      <ScreenBackdrop>
        <View style={{ flex: 1, backgroundColor: colors.ground }} />
        <ScreensGone onGone={onGone} />
        <CurtainEnd />
        {bar}
      </ScreenBackdrop>
    );
  }
  if (phase.kind === 'moved') {
    return (
      <ScreenBackdrop>
        <MovedOut key={lang} to={phase.to} taken={phase.taken} onChanged={onRetry} />
        <CurtainEnd />
        <AlertHost />
        <ScanHost />
        {bar}
      </ScreenBackdrop>
    );
  }
  if (phase.kind === 'keys-lost') {
    return (
      <ScreenBackdrop>
        <KeysLost key={lang} onGoOn={onKeysLost} />
        <CurtainEnd />
        <AlertHost />
        {bar}
      </ScreenBackdrop>
    );
  }
  if (phase.kind === 'move-found') {
    return (
      <ScreenBackdrop>
        <MoveFound key={lang} move={phase.move} onDone={onRetry} onLater={onMoveLater} />
        <CurtainEnd />
        <AlertHost />
        <ScanHost />
        {bar}
      </ScreenBackdrop>
    );
  }
  if (phase.kind === 'setup') {
    return (
      <ScreenBackdrop>
        <Setup key={lang} onDone={onSetup} />
        <CurtainEnd />
        <AlertHost />
        <ScanHost />
        {bar}
      </ScreenBackdrop>
    );
  }
  // Behind the password screen, the open space's screens stay, unseen (#220).
  const behind = phase.kind === 'locked' ? phase.behind : undefined;
  if (phase.kind === 'locked' && behind === undefined) {
    return (
      <ScreenBackdrop>
        <Locked lang={lang} config={phase.config} onUnlock={onUnlock} onHidden={onHidden} />
        <CurtainEnd />
        <AlertHost />
        <ScanHost />
        {bar}
      </ScreenBackdrop>
    );
  }
  // Locked with the space going on behind (#220): its screens stay as they were, out of reach of
  // touch and the screen reader, and the password screen covers them whole, in the look's ground
  // colour; what opens links, takes messages to tell and shows notices is there only while it is
  // open, as before. On a phone they stay drawn under it, so that nothing of them is made again as
  // it opens (Android takes the views of what is not shown away, and makes them again to show it);
  // in a browser they are not drawn (display none), so the keyboard cannot reach them either.
  const locked = phase.kind === 'locked' ? phase : null;
  const space = locked ? (behind as number) : (phase as Extract<Phase, { kind: 'open' }>).space;
  return (
    <LockContext.Provider value={lockState}>
      <StickerImageHost />
      <View
        style={{ flex: 1, display: locked && Platform.OS === 'web' ? 'none' : 'flex' }}
        pointerEvents={locked ? 'none' : 'auto'}
        importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={!!locked}
      >
      {/* Their own windows (a sheet, a menu) do not show over the password screen either. */}
      <BehindLock.Provider value={!!locked}>
      {/* Not drawn again as the password screen comes in front of them or goes (SpaceScreens). */}
      <SpaceScreens space={space} lang={lang} only={lockState.only} />
      {/* Erevos's own QR scanner (#233), over the screen that asked; behind the password screen with them. */}
      <ScanHost />
      </BehindLock.Provider>
      </View>
      {locked ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.ground }}>
          <ScreenBackdrop>
            <Locked lang={lang} config={locked.config} space={behind} onUnlock={onUnlock} onHidden={onHidden} />
            <CurtainEnd />
          </ScreenBackdrop>
        </View>
      ) : (
        <>
          <OpenLink key={`link-${space}-${lang}`} />
          <Receiver space={space} />
          <VoiceHost key={`voice-${space}`} />
          {/* It names chats of the space, which is locked while only its hidden chats show. */}
          {lockState.only === 'hidden' ? null : <InAppNoticeHost />}
        </>
      )}
      {/* A call to the space shows over all, over the password screen too, a hidden one too. */}
      <CallHost key={`call-${space}`} />
      <ReadersWatch />
      <VideoSheetHost />
      <HiddenRingHost key={`ring-${space}`} locked={!!locked || lockState.only === 'hidden'} />
      <AlertHost />
      {bar}
    </LockContext.Provider>
  );
}

// The space's screens. Made for a space and a language, and drawn again only when what they are
// drawn from changes (the look, the modules on, the part the password opened): not as the password
// screen comes in front of them or goes (#220), when Shell is drawn again with nothing of theirs
// changed. Drawn again then, the Stack took a new layout and new options for every screen, and each
// screen's frame with them.
// Each screen shows its own title, so the header only carries the back arrow. The home screen
// has no header. The screens start afresh in a new language too (lib/i18n.ts), on the home
// screen, where its menu changes it. Under a backdrop (Nocturne's glow, the glass's wallpaper) every screen lies on
// it, and the header is drawn over it: the glass's dense pane, or see-through.
const SpaceScreens = memo(function SpaceScreens({ space, lang, only }: { space: number; lang: Lang; only: OnlyPart | null }) {
  // Counted right after a fast unlock, for the log for testing (#220): none is the aim.
  unlockDrew('screens');
  const { colors } = useTheme();
  const spec = useBackdropSpec();
  const motion = useMotion();
  // A screen of a module that is off shows that it is off instead (lib/modules.ts).
  const modules = useModules();
  const headerColor = !spec ? colors.sheet : spec.kind === 'wall' ? colors.sheet : 'transparent';
  return (
    <Stack
      key={`${space}-${lang}`}
      // A chat draws its own backdrop, in its own look (theme/chat-theme.tsx), and goes back by a
      // swipe in its own way, as its back arrow does; so do a group, Chat with myself, a chat
      // on Matrix, XMPP or Nostr and an SMS conversation (components/chat-look.tsx). Every other screen goes back by a
      // swipe to the right (components/swipe-back.tsx).
      // With only the SMS or the Contacts open, any other screen asks for the password first, and shows nothing of itself.
      // A screen of a module that is off shows only that it is off (lib/modules.ts).
      screenLayout={({ children, route }) => {
        const part = screenModule(route.name);
        const shows = only ? onlyShows(only, route.name, route.params as Record<string, unknown> | undefined) : 'shown';
        return shows === 'locked' ? (
          <AskAgain link={screenLink(route.name, route.params as Record<string, unknown> | undefined)} />
        ) : part && !modules.has(part) ? (
          <ScreenBackdrop>
            <SwipeBack>
              <ModuleOff module={part} bare={HEADERLESS.has(route.name)} />
            </SwipeBack>
          </ScreenBackdrop>
        ) : shows === 'place' ? (
          <WhileHiddenOpen>
            {OWN_LOOK.has(route.name) ? (
              children
            ) : (
              <ScreenBackdrop>
                <SwipeBack>{children}</SwipeBack>
              </ScreenBackdrop>
            )}
          </WhileHiddenOpen>
        ) : OWN_LOOK.has(route.name) ? (
          children
        ) : (
          <ScreenBackdrop>
            <SwipeBack>{children}</SwipeBack>
          </ScreenBackdrop>
        );
      }}
      // With the motion effects on, a screen comes in from the right, the bar's own by fading (#139 Ε5).
      screenOptions={({ route }) => ({
        title: '',
        headerStyle: { backgroundColor: headerColor },
        headerTransparent: spec !== null,
        headerTintColor: colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.ground },
        animation: screenAnimation(motion, route.name),
      })}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="chat" options={{ headerShown: false }} />
      {/* A group draws its own bar at the top, with its back arrow, as a chat does. */}
      <Stack.Screen name="group" options={{ headerShown: false }} />
      {/* Chat with myself draws its own bar too. */}
      <Stack.Screen name="myself" options={{ headerShown: false }} />
      {/* The Collection draws its own bar too, with its back arrow and search. */}
      <Stack.Screen name="collection" options={{ headerShown: false }} />
      {/* The first start's steps in the space draw their own, with no way back past them but their own. */}
      <Stack.Screen name="first-steps" options={{ headerShown: false, gestureEnabled: false }} />
    </Stack>
  );
});

// Drawn where the screens kept behind the password screen were: its effect runs after theirs
// stopped (React stops what went before it starts what came), and says they have gone (#220).
function ScreensGone({ onGone }: { onGone: () => void }) {
  useEffect(() => {
    onGone();
  }, [onGone]);
  return null;
}

// The mark on every screen that is not a space's: once it is drawn, the phone's cover over the
// space's screens goes (lib/curtain.ts, Curtain.kt finds it by its name). It takes no room and no touch.
function CurtainEnd() {
  return <View nativeID={CURTAIN_END} pointerEvents="none" collapsable={false} style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1 }} />;
}

// The screens that draw their own bar, so have no header (below).
const HEADERLESS = new Set(['index', 'chat', 'group', 'myself', 'collection', 'first-steps']);

// The chats' screens, which each draw their backdrop in the chat's own look (above).
const OWN_LOOK = new Set(['chat', 'group', 'myself', 'matrix-chat', 'xmpp-chat', 'nostr-chat', 'sms', 'person-chat']);

// How long before Erevos goes to the background a call made on the locked Phone may be, for it to
// be what took Erevos there.
const CALL_LEAVES_MS = 10_000;

// With Erevos locked: the password screen, or the Phone, when a link asks for it and it opens
// without the password (lib/phone-open.ts): its icon, a tel: link, the notice of a missed call.
// Or the camera, when its icon or shortcut asks for it and it opens without the password
// (lock/camera-drop.ts): it takes for the space opened last, with no key of it in hand, and shows
// nothing of what was taken, nor of the Collection, nor any other screen; closed, or back, the
// password screen shows, and the password then opens the Collection, where what was taken is.
// Any other link waits for the password. Back from the background after Erevos would have locked,
// the password screen shows again, unless a call made on the Phone took it there, or the Phone's
// link brought it back; the camera closes as Erevos leaves the screen.
function Locked({ lang, config, space, onUnlock, onHidden }: { lang: Lang; config: LockConfig; space?: number; onUnlock: (space: { space: number; key: StoreKey }) => Promise<void>; onHidden: (place: HiddenPlace) => void }) {
  const [phone, setPhone] = useState<Record<string, string> | null>(null);
  // The camera open: the public key it seals what it takes for.
  const [camera, setCamera] = useState<Uint8Array | null>(null);
  const opens = useRef(false);
  const sealTo = useRef<Uint8Array | null>(null);
  const took = useRef(false);
  const linkAt = useRef(0);
  const calledAt = useRef(0);
  const awayAt = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const look = () => {
      const href = peekLink();
      if (!href) return;
      const { path, params } = linkParts(href);
      if (path === '/phone' && opens.current) {
        takeLink();
        linkAt.current = Date.now();
        setCamera(null);
        setPhone(screenParams(href, linkAt.current));
        return;
      }
      if (path === '/collection' && params.camera === '1' && sealTo.current) {
        takeLink();
        took.current = false;
        setPhone(null);
        setCamera(sealTo.current);
        return;
      }
      setPhone(null);
      setCamera(null);
    };
    void phoneOpensLocked().then((on) => {
      if (!active) return;
      // Not while the Phone is off (lib/modules.ts).
      opens.current = on && moduleOn('phone');
      look();
    });
    void lockedCameraKey().then((key) => {
      if (!active) return;
      sealTo.current = key;
      look();
    });
    const stop = onLinkHeld(look);
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'background') awayAt.current = Date.now();
      if (state !== 'active' || awayAt.current === null) return;
      const left = awayAt.current;
      awayAt.current = null;
      const now = Date.now();
      if (now - left > lockAfterNow() && left - calledAt.current > CALL_LEAVES_MS && now - linkAt.current > RELOCK_MS) setPhone(null);
    });
    return () => {
      active = false;
      stop();
      app.remove();
    };
  }, []);

  if (phone) {
    return <PhoneView params={phone} locked={{ onOpen: () => setPhone(null), onCalled: () => (calledAt.current = Date.now()) }} />;
  }
  if (camera) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        <ErevosCamera
          visible
          place={null}
          folder=""
          sealTo={camera}
          onTaken={() => {
            took.current = true;
          }}
          onClose={() => {
            // What was taken is in the Collection once the password is given: it opens there.
            if (took.current) keepLink('erevos://collection');
            took.current = false;
            setCamera(null);
          }}
        />
      </View>
    );
  }
  return <PasswordGate key={lang} config={config} space={space} onUnlock={onUnlock} onHidden={onHidden} />;
}

// Whether Erevos's camera is in this build (Android, with the Collection's module).
const CAMERA_HERE = Platform.OS === 'android' && cameraView() !== null;

// The public key the camera seals for while Erevos is locked, or null when it waits for the
// password as every other link does: no camera here, the Collection off (lib/modules.ts), turned
// off in the Collection's settings, or no space opened yet (lock/camera-drop.ts).
async function lockedCameraKey(): Promise<Uint8Array | null> {
  return CAMERA_HERE && moduleOn('collection') ? dropKey() : null;
}

// A space opened, or shows again from behind the password screen: what the camera took for it
// while Erevos was locked comes into its Collection (lib/camera-drops.ts), and, behind a password,
// the locked camera takes for it from now on. A space that opens without a password has no
// password screen for the camera to open in front of, so no key is kept for it.
function cameraFollows(passwordLock: boolean): void {
  if (!CAMERA_HERE || !moduleOn('collection')) return;
  let place: ReturnType<typeof spaceCollection>;
  try {
    place = spaceCollection();
  } catch {
    return;
  }
  void (passwordLock ? publishDropKey(place.key) : forgetDropKey()).catch(() => undefined);
  void takeDrops(place).catch(() => undefined);
}

// The same for the phone's calls recorded on the call screen, which works with Erevos locked
// (lock/phone-tapes.ts): they come into the space open now, and the next ones are for it. With no
// password too, as the call screen never waits for a space.
function tapesFollow(): void {
  if (!phoneReady() || !moduleOn('phone')) return;
  const { space, key } = currentSpace();
  void publishTapeKey(key).catch(() => undefined);
  void takeTapes(space, key).catch(() => undefined);
}

// With only the SMS or the Contacts open, a screen of the rest of the space: the password again, to open all of it,
// then that screen.
function AskAgain({ link }: { link: string }) {
  const { unlockAll } = useLock();
  const { colors } = useTheme();
  useEffect(() => {
    unlockAll(link);
  }, [unlockAll, link]);
  return <View style={{ flex: 1, backgroundColor: colors.ground }} />;
}

// With only hidden chats open, a screen of theirs over them: it shows while they are open, and
// nothing once they are not, when the password screen is on its way.
function WhileHiddenOpen({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const open = useOpenHiddenPlace();
  return open ? <>{children}</> : <View style={{ flex: 1, backgroundColor: colors.ground }} />;
}

// The link Erevos's screens start with on Android, as a screen (lib/open-link.ts linkHref): the
// same one the router holds (app/+native-intent.ts). Undefined for none, or the home screen alone.
async function linkStartedWith(): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;
  const url = await Promise.race([Linking.getInitialURL().catch(() => null), new Promise<null>((done) => setTimeout(() => done(null), 500))]);
  return (url && outsideHref(url)) || undefined;
}

// Opens the screen a link names, held while the password screen showed (lib/open-link.ts), once
// the screens are there, and each link that comes while the space is open. The home screen is
// under every other: back to it, not a second one. It, the Phone and Contacts, as the launcher's
// icons and the widget open them, show the link's tab again each time, also the same link after
// the owner chose another tab; another screen that shows already only takes the link's details.
// Erevos's own icon leaves one of its chats open. With only the SMS or the Contacts open, a link to anything else
// asks for the password again, as when Erevos is locked, then opens what it names (alone, for the SMS or the Contacts).
function OpenLink() {
  const ready = useRootNavigationState()?.key;
  const lock = useLock();
  const lockNow = useRef(lock);
  lockNow.current = lock;
  const pathname = usePathname();
  const { hidden } = useGlobalSearchParams<{ hidden?: string }>();
  const here = useRef({ path: pathname, hidden: false });
  here.current = { path: pathname, hidden: hidden === '1' };
  useEffect(() => {
    if (!ready) return;
    const open = () => {
      const held = takeLink();
      if (!held) return;
      const href = linkOnce(held);
      const only = lockNow.current.only;
      if (only && onlyPartOf(href) !== only) {
        // An icon, the widget or a notice, for something else: the password again, as when Erevos
        // is locked (the Phone may open without it), which then opens what the link names, alone
        // when it is the SMS or the Contacts. Kept quietly, so this does not take it again.
        keepLink(hrefLink(href));
        lockNow.current.lockNow();
        return;
      }
      const { path, params } = linkParts(href);
      // With only the Contacts open, the home screen is the Contacts: their icon again goes back to it.
      if (only === 'contacts' && path === '/contacts' && !params.add) {
        if (here.current.path !== '/') router.dismissTo('/' as Href);
        return;
      }
      const move = linkMove(href, here.current);
      if (move === 'back') router.dismissTo({ pathname: path, params: screenParams(href) } as Href);
      else if (move === 'params') router.setParams(params);
      else if (move === 'push') router.push(href as Href);
    };
    open();
    return onLinkHeld(open);
  }, [ready]);
  return null;
}

// Takes the space's messages while it is open, whatever screen shows (lib/receiver.ts), from the
// relay, from phones nearby (lib/nearby-links.ts) and by SMS when that is on (lib/sms-way.ts), and those of its hidden chats that receive
// while closed (lib/place-receiver.ts), and tells it whether the app shows: only then
// do contacts hear the phone is open. SMS sent for later go from here too (lib/sms-later.ts), and
// the phone learns which SMS conversations have notifications of their own (lib/sms-notices.ts); the
// doors of the public groups the space owns are looked at (lib/space-public-groups.ts), and its
// calls ring (components/call-host.tsx). While the space is open, a call from a number linked to
// one of its contacts, or kept only in Erevos, shows their name (lib/known-names.ts). On Android,
// it goes on while Erevos is in the background, so a call rings (lib/background.ts); on Sailfish
// OS a helper waits at the relay for it then (lib/shell-watch.ts). All of it stops when the space
// closes, not with the screens (lib/space-running.ts).
function Receiver({ space }: { space: number }) {
  useEffect(() => {
    keepSpaceRunning(space, () => {
      // Only what the modules on use runs (lib/modules.ts): Erevos's own chats and calls, its
      // phone's names, the SMS sent for later, and the Matrix, XMPP and Nostr chats.
      const erevos = moduleOn('erevos');
      const chats = erevos || moduleOn('nostr') || moduleOn('matrix') || moduleOn('xmpp');
      // A stopped space (lib/forget-me.ts) waits at no relay: its queues there are gone.
      const relays = !erevos ? [] : relayStopped() ? [watchStoppedPlaces()] : [startReceiver(), startPlaceReceiver(), startPublicDoors(), startChannels(), startShellWatch()];
      // At once what the home screen and calls need: the space's servers, the calls, Erevos shown
      // or not, the log; the rest one after another, LATER_STEP_MS apart (startLater), so that
      // unlocking is not every network starting in the same moment.
      return [
        ...relays,
        // Receiving and ringing in the background, for what brings messages and calls; the phone's
        // calls and the SMS come through Android itself.
        ...(chats ? [startBackground()] : []),
        followAppShown(),
        // Chats that show on a computer stop with the space (lib/pc-session.ts).
        () => forgetPc(),
        // The log for testing, when the space keeps one (lib/debug-log.ts).
        startDebugLog(),
        ...(erevos || moduleOn('matrix') || moduleOn('xmpp') ? [watchCalls()] : []),
        ...(moduleOn('phone') ? [watchKnownNames()] : []),
        ...(erevos ? [startLater(1, startLinkedAccounts), startLater(1, startChunkChannel), ...(Platform.OS === 'android' ? [startStraight({ rtc, channel: chunkChannel, shown: appShown })] : []), startLater(2, startNearbyLinks), startLater(2, startSmsWay), startLater(3, startLiveRun), startLater(3, watchPlaceNetworks)] : []),
        // The notes deleted more than 30 days ago go for good, the Trash looked at or not.
        startLater(2, startBinSweep),
        // The note on the phone's home screen, if one is put there: as it is now, with what was ticked there.
        ...(Platform.OS === 'android' ? [startLater(1, startNoteWidget)] : []),
        ...(moduleOn('sms') ? [startLater(2, startSmsLater), startLater(2, startSmsNotices)] : []),
        ...(moduleOn('matrix') ? [startLater(4, startMatrix)] : []),
        ...(moduleOn('xmpp') ? [startLater(5, startXmpp)] : []),
        ...(moduleOn('nostr') ? [startLater(6, startNostrChats)] : []),
        // What the Matrix, XMPP and Nostr chats hold to send later goes at its time (lib/chat-later.ts).
        ...(moduleOn('matrix') || moduleOn('xmpp') || moduleOn('nostr') ? [startLater(7, startChatLater)] : []),
      ];
    });
    // A module turned on or off: what runs follows it.
    return onModulesChange(() => restartSpaceRunning());
  }, [space]);
  return null;
}

// The open space's Matrix account syncs while the space stays open (lib/matrix-store.ts).
function startMatrix(): () => void {
  runMatrix();
  return stopMatrix;
}

// The open space's XMPP account stays connected while the space stays open (lib/xmpp-store.ts).
function startXmpp(): () => void {
  runXmpp();
  return stopXmpp;
}

// The open space's chats with other Nostr apps are read while the space stays open (lib/nostr-dm-store.ts).
// Its hidden places' own accounts run while their hidden chats are open (lib/place-networks.ts).
function startNostrChats(): () => void {
  runNostrDm();
  return stopNostrDm;
}

// The space shows while Erevos does and the password screen is not in front of it.
function followAppShown(): () => void {
  const follow = () => {
    const shown = AppState.currentState === 'active' && !spaceGated();
    setAppShown(shown);
    // When this space was last open, for its contacts' "last seen" (lib/last-seen.ts).
    let space: number | null = null;
    try {
      space = shown ? currentSpace().space : null;
    } catch {
      space = null;
    }
    spaceShown(space);
    // Hidden chats opened from the password screen show with their space still locked: only they do.
    const alone = AppState.currentState === 'active' && hiddenAlone();
    let of: number | null = null;
    try {
      of = alone ? currentSpace().space : null;
    } catch {
      of = null;
    }
    placeAlone(of);
    setPlaceShown(of !== null);
  };
  // While a hidden place's chats are open, only the place counts as open (lib/last-seen.ts).
  const hidden = onHiddenPlaceChange(() => {
    const open = openHiddenPlace();
    placeShown(open ? { space: open.space, pocket: open.pocket } : null);
  });
  follow();
  const subscription = AppState.addEventListener('change', follow);
  const gated = onSpaceGatedChange(follow);
  const alone = onHiddenAloneChange(follow);
  return () => {
    subscription.remove();
    gated();
    alone();
    hidden();
  };
}

// Nothing of the space that was open stays in memory: what goes on for it stops, and its key and
// what was read of it go.
function closeSpace(): void {
  // An SOS still counting goes now, with what it took as it was pressed, and how it went is not
  // kept to show (lib/sos-count.ts). Those that close it wait for it first (sosBeforeClose).
  sosClosed();
  forgetSosAlarms();
  // What its chats were taking stops before its key goes (lib/file-takes.ts).
  stopTakes();
  dropGoing();
  forgetSealedPhotos();
  collectionLocked();
  copiedGone();
  stopCollectionServers();
  stopImmich();
  forgetPc();
  stopSpaceRunning();
  setCurrentSpace(null);
  forgetSpaceChats();
  forgetPlaceChats();
  // What the core kept of its places' conversations (docs/vault.md) is wiped there.
  void closeVaults();
  forgetSigns();
  forgetSpaceMover();
  forgetOffered();
  forgetLinks();
  forgetSpaceGroups();
  forgetSpaceChannels();
  forgetSmsLink();
  forgetSpare();
  clearKnownNames();
  forgetHistory();
  forgetOpenedQueues();
  forgetWelcome();
  forgetTextInvite();
  forgetBackupMaking();
  leaveTor();
  setNostr(null);
  // With no space open nothing connects directly unasked (lib/direct.ts).
  setDirect(false);
  setRelayStopped(false);
  stopReleases();
  forgetRelayLine();
  forgetWays();
  forgetOpenedCollections();
  collectionJobs.forEach(clearTimeout);
  collectionJobs = [];
}

// The Collection's jobs after unlocking (#146): the gallery's waiting copies, its copy to its server,
// and what goes to Immich, one after another and a while after the space opened, so reading a large
// Collection does not hold the screen up as it comes back. Each looks at what is open when its time
// comes: with the space locked again, it does nothing.
// Should the space lock again before they ran, the next unlock runs them soon, so someone who opens
// Erevos only for a few seconds at a time still gets them done.
const COLLECTION_JOBS_AFTER_MS = [20_000, 25_000, 32_000];
const COLLECTION_JOBS_OWED_MS = [2_000, 4_000, 7_000];
let collectionJobs: ReturnType<typeof setTimeout>[] = [];
let collectionJobsLeft = 0;

function collectionJobsAfterOpen(): void {
  collectionJobs.forEach(clearTimeout);
  const after = collectionJobsLeft > 0 ? COLLECTION_JOBS_OWED_MS : COLLECTION_JOBS_AFTER_MS;
  const jobs = [galleryOpened, collectionServerOpened, immichOpened];
  collectionJobsLeft = jobs.length;
  collectionJobs = jobs.map((job, i) =>
    setTimeout(() => {
      collectionJobsLeft = Math.max(0, collectionJobsLeft - 1);
      job();
    }, after[i]),
  );
}

function isOpenKey(key: StoreKey): boolean {
  try {
    return sameKey(currentSpace().key, key);
  } catch {
    return false;
  }
}
