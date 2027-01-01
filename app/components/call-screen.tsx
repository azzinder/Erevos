// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Call, PictureQuality } from '../lib/call';
import { GAP_FILLED, readQuality, secondsBetween, wayOf, type Quality, type SoundTotals } from '../lib/call-quality';
import { callPermissions } from '../lib/call-permissions';
import { callClock, CONTACT_PREFIX } from '../lib/calls';
import { headsetIn, soundInHeadset, soundName, soundShort, useCallSound } from '../lib/call-sound';
import { press } from '../lib/haptics';
import type { CallEnd } from '../lib/call-signal';
import { t, mark } from '../lib/i18n';
import { CORNER } from '../lib/own-picture';
import { namePointer } from '../lib/screen-share';
import { CallVideo } from './call-video';
import { CallChatPanel } from './call-chat';
import { HelpAsked, HelpWrite, useHelpingSays } from './call-help';
import { checkShows, CheckSheet } from './call-check';
import { TapeEnded, tapeSays, TapeSheet } from './call-record';
import { COVERS_ITSELF, ShareEnded, SharedScreen, ShareSheet, SharingNow } from './call-share';
import { callChatNow } from '../lib/call-chat';
import { router } from 'expo-router';
import { BackIcon, CameraIcon, ChatsIcon, CloseIcon, CloserIcon, HouseIcon, MicIcon, OptionsIcon, PencilIcon, PersonIcon, PhoneIcon, PointIcon, RecordIcon, ScreenIcon, ShieldIcon, SpeakerIcon, TapIcon, VideoIcon } from './icons';
import { Halo } from './halo';
import { Silk } from './silk';
import { useScreenReader } from './people-map';
import { useMotion, useTheme } from '../theme/context';
import { useSmallCall } from '../lib/small-call';
import { BlurButton } from './around-blur';
import { withAlpha } from '../theme/colors';
import { KeyFace } from './key-face';
import { OwnPicture } from './own-picture';
import { Button, Sheet, Text } from './ui';

// A call over the whole chat, in every style: dark, as the picture shows best on it. Shows the other
// phone's picture or their face drawn from their key, our own camera small, in a corner until a
// finger takes it elsewhere (own-picture.tsx), how the call
// stands, and its buttons. It closes itself a moment after the call ends. A call that rings is
// answered with the camera, or with voice only: a video call so answered shows their picture and
// sends none, until the camera is turned on where the call's way can. Where it can (an Erevos call
// with a phone that takes it, an XMPP or a Matrix one), video is added to a voice call from here,
// and their asking to add it is asked here: a yes turns the camera on, and the sound to the
// speaker, unless a headset has it. Flip shows with more than one camera, or while it is not known
// how many there are. With a headset connected, Speaker becomes where the sound goes (CallSound).
// A screen can be shown in it too (call-share.tsx): theirs lies whole between the name and the
// buttons, beside them on a wide window; ours frames the call's screen in red, and on a computer
// covers all of it with no name and no face.
// Its look (#152, as the phone's call screen, modules/erevos-phone CallActivity.kt): the Silk in
// the edition's accent behind a voice call, the face large, the encryption in a small pill at the
// top, and the buttons on a pane of glass at the bottom, three to a line, End wide under them.

// The ground under the Silk: dark, whatever the look, as the call screen always was.
const GROUND = '#131118';

// Long buzz, pause, again, while a call rings here.
export const RING = [0, 900, 1100];
// How long the screen stays after a call ends, milliseconds.
export const ENDED_SHOWN = 2500;

const ENDS: Record<CallEnd, { ours: string; theirs: string }> = {
  hangup: { ours: mark('Call ended'), theirs: mark('They hung up') },
  decline: { ours: mark('Turned down'), theirs: mark('They turned it down') },
  busy: { ours: mark('Call ended'), theirs: mark('They are in another call') },
  missed: { ours: mark('Call ended'), theirs: mark('Not answered') },
  failed: { ours: mark('The call could not connect'), theirs: mark('The call could not connect on their phone') },
  taken: { ours: mark('Call ended'), theirs: mark('Answered on another device') },
};

/** How a call stands, in a few words. */
export function callStatus(call: Call, now: number): string {
  switch (call.state) {
    case 'calling':
      return t('Calling…');
    case 'ringing':
      return t('Ringing…');
    case 'incoming':
      return call.video ? t('Incoming video call') : t('Incoming voice call');
    case 'connecting':
      return t('Connecting…');
    case 'connected':
      return callClock(now - call.connectedAt);
    case 'ended': {
      const ended = call.ended ?? { reason: 'hangup', byUs: true };
      // Answered, or turned down, on another device of the account (lib/devices.ts).
      if (ended.elsewhere) return ended.reason === 'decline' ? t('Turned down') : t('Answered on another device');
      // Theirs, not answered here.
      if (ended.reason === 'missed' && !call.outgoing) return t('Missed call');
      // Straight between the two phones, with no call relay, and never connected (lib/direct.ts).
      if (call.failedDirect) return t('The call could not connect directly');
      return t(ended.byUs ? ENDS[ended.reason].ours : ENDS[ended.reason].theirs);
    }
  }
}

/**
 * What the call's encryption is: post-quantum too once its frames are encrypted once more with the key
 * agreed in the chat (lib/call-frames.ts); not, once answered by an Erevos from before; as it was
 * while not known yet.
 */
export function encryptedSays(call: Call): string {
  const pq = call.postQuantum;
  return pq === true ? t('End-to-end encrypted, post-quantum') : pq === false ? t('End-to-end encrypted, not post-quantum') : t('End-to-end encrypted');
}

/**
 * What a call says of a screen being recorded (lib/screen-recording.ts): theirs, as their phone
 * told; ours, and whether they are told of it.
 */
export function recordingSays(call: Call): string[] {
  const said: string[] = [];
  if (call.state === 'ended') return said;
  if (call.theyRecord) said.push(t('Their screen is being recorded now.'));
  if (call.weRecord) said.push(call.toldOfRecording ? t('Your screen is being recorded: they are told.') : t('Your screen is being recorded. Their Erevos is too old to be told.'));
  return said;
}

/** Each line of what is said of a screen being recorded, in red, over the call. */
export function RecordingNotice({ said }: { said: string[] }) {
  if (said.length === 0) return null;
  return (
    <View style={styles.recording} accessibilityLiveRegion="polite">
      {said.map((line) => (
        <View key={line} style={[styles.pill, styles.recordingPill]}>
          <View style={[styles.dot, { backgroundColor: '#FF5A5F' }]} />
          <Text variant="caption" color="#FFFFFF">
            {line}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function CallScreen({ call, identity, name, nameless = false, hidden = false, encryption, notice, speaker, onSpeaker, onAnswer, onClose }: {
  call: Call;
  /** A hidden contact's call answered without the PIN: no name, and a plain face in place of theirs. */
  nameless?: boolean;
  /** A hidden chat's call: never in a small window over other apps. */
  hidden?: boolean;
  /** The contact's identity key, hex, for their face. */
  identity: string;
  name: string;
  /** What the call's encryption is, when not Erevos's own end-to-end one (an XMPP call's). */
  encryption?: string;
  /** Said under the call while it rings here: who will see this phone's internet address once it is answered (lib/ip-warning.ts). */
  notice?: string;
  speaker: boolean;
  onSpeaker: (on: boolean) => void;
  /** Answers the call that rings here, with the camera or (false) voice only, once they may be used. */
  onAnswer: (video: boolean) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors, look } = useTheme();
  const motion = useMotion();
  const [now, setNow] = useState(Date.now());
  // How high the pane of buttons is, so the chat over a video call stays above it (FABLE! χ1).
  const [trayHigh, setTrayHigh] = useState(200);
  // Where our own small picture was taken to, for as long as the call lasts.
  const ownSpot = useRef(CORNER);
  const { state } = call;
  // How the call connects (lib/call-quality.ts), shown while the screen was held down; and of the
  // readings so far, how many had a gap in their sound.
  const [details, setDetails] = useState(false);
  // The chat over the video (#145 Ξ): only with a contact, in a video call, with their name shown.
  const [chatting, setChatting] = useState(false);
  // Our screen is shown, or about to be; and here all of Erevos shows in it: nothing of whom is on it then.
  const sharing = call.sharing !== 'no';
  const covering = sharing && COVERS_ITSELF;
  const canChat = call.video && !covering && call.peer.startsWith(CONTACT_PREFIX) && !nameless && state === 'connected';
  function openChat() {
    // The chat screen gives the call its words: from the home screen it opens under the call first.
    if (!callChatNow(call.peer)) router.push({ pathname: '/chat', params: { contact: identity } });
    setChatting(true);
  }
  const [quality, setQuality] = useState<Quality | null>(null);
  const [way, setWay] = useState<ReturnType<typeof wayOf>>(null);
  const [gaps, setGaps] = useState(0);
  const totals = useRef<SoundTotals | null>(null);

  // Read every QUALITY_EVERY while connected, so the gaps are counted from the start.
  useEffect(() => {
    if (state !== 'connected') return;
    let active = true;
    const read = async () => {
      const report = await call.stats();
      if (!active || !report) return;
      const got = readQuality(report, totals.current);
      totals.current = got.totals ?? totals.current;
      if (got.filled !== null && got.filled > GAP_FILLED) setGaps((n) => n + 1);
      setQuality(got);
      setWay(wayOf(report));
    };
    const timer = setInterval(() => void read().catch(() => undefined), QUALITY_EVERY);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [state]);

  // The time shown while connected.
  useEffect(() => {
    if (state !== 'connected') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [state]);

  useEffect(() => {
    if (state !== 'incoming') return;
    Vibration.vibrate(RING, true);
    return () => Vibration.cancel();
  }, [state]);

  useEffect(() => {
    if (state !== 'ended') return;
    const timer = setTimeout(onClose, ENDED_SHOWN);
    return () => clearTimeout(timer);
  }, [state]);

  // Video added to a voice call comes in the same streams: their views are made anew once it has,
  // and ours as the camera turns to another.
  const theirVideos = call.remote?.getVideoTracks().length ?? 0;
  // Their screen, once its picture comes; how it is looked at, and whether a tap points on it.
  const watching = call.theyShare && theirVideos > 0 && state === 'connected';
  const [pointing, setPointing] = useState(true);
  const [closer, setCloser] = useState(false);
  const [asking, setAsking] = useState(false);
  const [taping, setTaping] = useState(false);
  // We help on their screen (lib/call-help.ts): the buttons are of their phone then.
  const helping = watching && !!call.help.helping;
  const helpSays = useHelpingSays(call, now);
  const watchedTop = WATCHED_TOP + (helpSays ? HELP_LINE : 0);
  const [writing, setWriting] = useState(false);
  const room = useWindowDimensions();
  const wide = room.width >= WIDE;
  // On a low screen the face is smaller, so that what is said of the call stays above the buttons.
  const face = room.height < LOW ? LOW_FACE : FACE;
  const beside = watching && wide;
  // Under it, the buttons take one line, so it has the room; More has the others.
  const tight = watching && !wide && !call.theyCovered;
  const [more, setMore] = useState(false);
  const rest = !tight || more;
  const camera = call.local?.getVideoTracks()[0];
  // Their picture, once one comes: none from a video call they answered with voice only.
  const theirs = call.video && !watching && !covering && call.remote && theirVideos > 0 && state === 'connected';
  const ours = call.video && !sharing && call.local && camera && !call.cameraOff && state !== 'ended';
  // Erevos left during a video call: it goes on in a small window, their picture alone in it, or ours
  // until theirs comes (lib/small-call.ts). Never while a screen is shown in it.
  const small = useSmallCall(!hidden && !sharing && !watching && !!(theirs || (ours && state === 'connected')), room.width > room.height);
  // A camera facing away is not mirrored.
  const mirror = camera?.getSettings?.().facingMode !== 'environment';
  const withVideo = (turnOn: () => Promise<void>) =>
    void callPermissions(true).then(async (granted) => {
      if (!granted) {
        if (call.askingVideo) call.declineVideo();
        return;
      }
      await turnOn();
      if (call.hasCamera && !soundInHeadset()) onSpeaker(true);
    });

  // It is looked at with the phone away from the ear.
  const share = () => {
    namePointer(nameless || !call.peer.startsWith(CONTACT_PREFIX) || encryption ? '' : name);
    if (!soundInHeadset()) onSpeaker(true);
    void call.shareScreen();
  };
  useEffect(() => {
    if (!watching) return setCloser(false);
    if (!soundInHeadset()) onSpeaker(true);
  }, [watching]);

  const secured = state === 'connected' || state === 'connecting';
  // A video call grows quiet: the name and the buttons leave their picture alone a while after the
  // last touch, and a tap brings them back. Never while something is asked, in Clear view, or with
  // a screen reader, whose user could not know they left.
  const reader = useScreenReader();
  // Verify, tapped while their Erevos is too old for it: said.
  const [checkOld, setCheckOld] = useState(false);
  const stays = !theirs || look.clear || reader || details || chatting || asking || taping || more || !!call.askingVideo || call.recording.theirs === 'asks' || call.recording.ours !== 'no' || call.recording.theirs === 'on' || call.theyRecord || call.weRecord || checkShows(call, checkOld);
  const [touched, setTouched] = useState(0);
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    setQuiet(false);
    if (stays) return;
    const timer = setTimeout(() => setQuiet(true), QUIET_AFTER);
    return () => clearTimeout(timer);
  }, [stays, touched]);
  const bare = small || (quiet && !stays);
  const goes = state !== 'connected' || !way ? '' : way === 'server' ? t('Through a call server, which cannot hear it') : way === 'straight6' ? t('Straight between the two phones, over IPv6') : t('Straight between the two phones');
  return (
    <Ring.Provider value={withAlpha(colors.primary, 0.4)}>
    <View style={styles.screen}>
      {/* The Silk behind a voice call; a video call's picture lies over it. */}
      {theirs || watching || covering ? null : <Silk ground={GROUND} accent={colors.primary} dark moving={motion && state !== 'ended'} />}
      {/* Their sound plays through this too in a browser, so it is there in a voice call as well. */}
      {/* Each picture is made anew as it moves between the whole screen and the corner: Android's
          view of a call's picture, resized, drew ours at no size at all once theirs came (a Pixel's
          log, 2026-11-20), so each side saw only the other. */}
      {call.remote && !(watching && !call.theyCovered) ? <CallVideo key={`theirs-${theirVideos}-${theirs ? 'whole' : 'unseen'}`} stream={call.remote} style={theirs ? StyleSheet.absoluteFill : styles.unseen} /> : null}
      {ours && !theirs && !watching ? <CallVideo key={`ours-${camera?.id ?? 1}-whole`} stream={call.local!} own mirror={mirror} style={styles.ownWhole} /> : null}
      {ours && (theirs || watching) && !small ? (
        <OwnPicture spot={ownSpot} top={insets.top + (beside ? BESIDE_OWN : watching ? watchedTop : 0)} bottom={insets.bottom + 16 + trayHigh}>
          <CallVideo key={`ours-${camera?.id ?? 1}-corner`} stream={call.local!} own mirror={mirror} style={styles.own} />
        </OwnPicture>
      ) : null}
      {/* Held down, the screen shows how the call connects; it says nothing of it otherwise. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={() => (quiet && !stays ? setTouched((n) => n + 1) : setQuiet(!stays))} onLongPress={() => setDetails(true)} delayLongPress={800} accessible={false} />
      {watching ? (
        <View style={[styles.watched, beside ? { top: insets.top + 16, bottom: insets.bottom + 16, right: SIDE + 32 } : { top: insets.top + watchedTop, bottom: insets.bottom + 16 + trayHigh + 12 }]}>
          <SharedScreen call={call} pointing={pointing && call.theyTakePoints} closer={closer} />
        </View>
      ) : null}
      {sharing ? <View pointerEvents="none" style={styles.redFrame} /> : null}
      <View style={[styles.top, { paddingTop: insets.top + 12 }, beside ? styles.topBeside : null, sharing ? [styles.topAbove, { bottom: insets.bottom + 16 + trayHigh + 8 }] : null]} pointerEvents={sharing ? 'box-none' : 'none'}>
        {bare ? null : (
        <>
        {secured && !theirs && !watching && !(sharing && call.help.given) ? (
          <View style={styles.pill}>
            <View style={[styles.dot, { backgroundColor: state === 'connected' ? '#3DD68C' : '#F5B83D' }]} />
            <Text variant="caption" color="rgba(255,255,255,0.78)" numberOfLines={1}>
              {encryption ?? encryptedSays(call)}
            </Text>
          </View>
        ) : null}
        {theirs || watching || sharing ? null : nameless ? (
          <View style={[styles.nameless, styles.face, { width: face, height: face }]}>
            <PersonIcon color="rgba(255,255,255,0.32)" size={56} />
          </View>
        ) : (
          <View style={styles.face}>
            <Halo size={face} breathing={state !== 'ended'}>
              <KeyFace identity={identity} name={name} size={face} />
            </Halo>
          </View>
        )}
        <Text variant="title" color="#FFFFFF" style={[styles.shadow, theirs || watching ? null : styles.name, styles.whole]} numberOfLines={1}>
          {covering ? t('In a call') : name}
        </Text>
        <Text variant="body" color="rgba(255,255,255,0.8)" style={[styles.shadow, styles.time, styles.whole]}>
          {watching ? t('Shows you the screen · {time}', { time: callStatus(call, now) }) : callStatus(call, now)}
        </Text>
        {goes && !sharing && !watching ? (
          <Text variant="caption" color="rgba(255,255,255,0.6)" style={[styles.shadow, styles.whole]}>
            {goes}
          </Text>
        ) : null}
        {watching && helpSays ? (
          <Text variant="bodyStrong" color="#7DD3FC" style={[styles.shadow, { textAlign: 'center' }]} numberOfLines={2} accessibilityLiveRegion="polite">
            {helpSays}
          </Text>
        ) : null}
        {/* On a low screen it scrolls, so nothing of it is under the buttons. */}
        {sharing ? (
          <ScrollView style={styles.nowPlace} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
            <SharingNow call={call} name={name} />
          </ScrollView>
        ) : null}
        {watching ? null : <ShareEnded call={call} />}
        {secured && theirs ? (
          <Text variant="caption" color="rgba(255,255,255,0.6)" style={styles.shadow}>
            {encryption ?? encryptedSays(call)}
          </Text>
        ) : null}
        <RecordingNotice said={recordingSays(call)} />
        <RecordingNotice said={tapeSays(call, now)} />
        <TapeEnded call={call} />
        {state === 'incoming' && notice ? (
          <Text variant="caption" color="rgba(255,255,255,0.8)" style={[styles.shadow, styles.notice]}>
            {notice}
          </Text>
        ) : null}
        </>
        )}
      </View>
      {details && !small ? <CallDetails call={call} quality={quality} gaps={gaps} top={insets.top + 16} onClose={() => setDetails(false)} /> : null}
      {chatting && canChat && !small ? <CallChatPanel peer={call.peer} top={insets.top} bottom={insets.bottom + 16 + trayHigh + 8} onClose={() => setChatting(false)} /> : null}
      {bare || (state === 'ended' && !call.askingVideo) ? null : (
        <View style={[styles.trayPlace, beside ? styles.trayBeside : null, { paddingBottom: insets.bottom + 16 }]} pointerEvents="box-none">
        <View onTouchStart={() => setTouched((n) => n + 1)} style={[styles.tray, theirs ? styles.trayOverVideo : null, tight ? { paddingHorizontal: 2 } : null]} onLayout={(e) => setTrayHigh(e.nativeEvent.layout.height)}>
          {call.askingVideo ? (
            <View style={styles.asking}>
              <Text variant="body" color="#FFFFFF" style={[styles.shadow, { textAlign: 'center' }]}>
                {t('{name} wants to turn on video', { name: covering ? t('The other side') : name })}
              </Text>
              <View style={styles.row}>
                <Round title={t('Not now')} onPress={() => call.declineVideo()} />
                <Round title={t('Turn on video')} color={ANSWER} onPress={() => withVideo(() => call.acceptVideo())} />
              </View>
            </View>
          ) : null}
          {call.recording.theirs === 'asks' && state === 'connected' ? (
            <View style={styles.asking}>
              <Text variant="body" color="#FFFFFF" style={[styles.shadow, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
                {t('{name} asks to record this call', { name: covering ? t('The other side') : name })}
              </Text>
              <Text variant="caption" color="rgba(255,255,255,0.8)" style={{ textAlign: 'center' }}>
                {t('What you both say would be kept on their device and in their backups. You can stop it at any time.')}
              </Text>
              <View style={styles.row}>
                <Round title={t('No')} onPress={() => call.recording.answer(false)} />
                <View style={{ opacity: call.recording.seen ? 1 : 0.35 }}>
                  <Round title={t('Yes')} color={ANSWER} onPress={() => call.recording.agree()} />
                </View>
              </View>
            </View>
          ) : null}
          {state === 'incoming' && look.clear ? (
            <ClearAnswer onAnswer={() => onAnswer(false)} onVideo={call.canAnswerWithVideo ? () => onAnswer(true) : undefined} onDecline={() => call.decline()} />
          ) : state === 'incoming' ? (
            <View style={styles.grid}>
              <Round title={t('Decline')} color={END} icon={(c) => <Hangup color={c} />} size={72} onPress={() => call.decline()} />
              <Round title={t('Answer')} color={ANSWER} icon={(c) => <PhoneIcon color={c} size={24} />} size={72} onPress={() => onAnswer(false)} />
              {call.canAnswerWithVideo ? <Round title={t('Answer with video')} color={ANSWER} icon={(c) => <VideoIcon color={c} />} size={72} onPress={() => onAnswer(true)} /> : null}
            </View>
          ) : state === 'ended' ? null : (
            <>
              <Tight.Provider value={tight}>
              <View style={[styles.grid, tight ? { rowGap: 10 } : null]}>
                {helping ? (
                  <>
                    {call.theyCovered ? null : <Round title={t('Back')} icon={(c) => <BackIcon color={c} />} onPress={() => call.help.act({ do: 'back' })} />}
                    <Round title={t('Home screen')} icon={(c) => <HouseIcon color={c} />} onPress={() => call.help.act({ do: 'home' })} />
                    {call.theyCovered ? null : <Round title={t('Write')} icon={(c) => <PencilIcon color={c} />} onPress={() => setWriting(true)} />}
                    <Round title={t('Stop tapping')} icon={(c) => <CloseIcon color={c} />} onPress={() => call.help.leave()} />
                  </>
                ) : null}
                {helping && !rest ? null : (
                  <>
                    <Round title={call.muted ? t('Unmute') : t('Mute')} on={call.muted} icon={(c) => <MicIcon color={c} />} onPress={() => call.setMuted(!call.muted)} />
                    {/* In one line, asking takes its place: More has it then. */}
                    {!rest && (call.help.canAsk || call.help.asking) ? null : <CallSound speaker={speaker} onSpeaker={onSpeaker} withIcon />}
                    {watching && !call.theyCovered ? <Round title={closer ? t('Whole picture') : t('Closer')} on={closer} icon={(c) => <CloserIcon color={c} closer={closer} />} onPress={() => setCloser(!closer)} /> : null}
                  </>
                )}
                {watching && call.theyTakePoints && !call.theyCovered && !helping ? <Round title={t('Point')} on={pointing} icon={(c) => <PointIcon color={c} />} onPress={() => setPointing(!pointing)} /> : null}
                {watching && call.help.canAsk ? <Round title={t('Ask to tap')} icon={(c) => <TapIcon color={c} />} onPress={() => call.help.ask()} /> : null}
                {watching && call.help.asking ? <Round title={t('Ask no more')} on icon={(c) => <TapIcon color={c} />} onPress={() => call.help.leave()} /> : null}
                {tight ? <Round title={t('More')} on={more} icon={(c) => <OptionsIcon color={c} size={24} />} onPress={() => setMore(!more)} /> : null}
                {sharing || !rest ? null : call.hasCamera ? (
                  <Round title={call.cameraOff ? t('Camera on') : t('Camera off')} on={call.cameraOff} icon={(c) => <VideoIcon color={c} />} onPress={() => call.setCameraOff(!call.cameraOff)} />
                ) : call.video && (call.canTurnCameraOn || call.addingVideo) ? (
                  // A video call answered with voice only: the camera goes on now.
                  <Round title={t('Camera on')} on icon={(c) => <VideoIcon color={c} />} onPress={() => withVideo(() => call.turnCameraOn())} />
                ) : null}
                {!sharing && !watching && call.hasCamera && !call.cameraOff && call.cameras !== 1 ? <Round title={t('Flip')} icon={(c) => <CameraIcon color={c} />} onPress={() => call.switchCamera()} /> : null}
                {rest && !sharing && call.hasCamera && !call.cameraOff ? <BlurButton round={(props) => <Round {...props} />} /> : null}
                {canChat && rest ? <Round title={t('Chat')} on={chatting} icon={(c) => <ChatsIcon color={c} />} onPress={() => (chatting ? setChatting(false) : openChat())} /> : null}
                {rest && (call.video || sharing || watching) && state === 'connected' && (sharing || (call.hasCamera && !call.cameraOff) || call.lowBothWays) ? <PictureChoice call={call} /> : null}
                {rest && !call.video && (call.canAddVideo || call.addingVideo) ? (
                  <Round title={call.addingVideo ? t('Asking…') : t('Add video')} on={call.addingVideo} icon={(c) => <VideoIcon color={c} />} onPress={() => withVideo(() => call.addVideo())} />
                ) : null}
                {/* Stopping it is never behind More: whoever is recorded, or records, sees it. */}
                {call.recording.theirs === 'on' ? <Round title={t('Stop their recording')} on icon={(c) => <RecordIcon color={c} on />} onPress={() => call.recording.answer(false)} /> : null}
                {call.recording.ours !== 'no' ? (
                  <Round title={call.recording.ours === 'on' ? t('Stop recording') : t('Ask no more')} on icon={(c) => <RecordIcon color={c} on={call.recording.ours === 'on'} />} onPress={() => call.recording.stop()} />
                ) : rest && !nameless && (call.recording.canAsk || call.recording.tooOld) ? (
                  <Round title={t('Record call')} icon={(c) => <RecordIcon color={c} />} onPress={() => setTaping(true)} />
                ) : null}
                {rest && !nameless && (call.check.canAsk || call.check.tooOld) ? <Round title={t('Verify')} icon={(c) => <ShieldIcon color={c} size={22} />} onPress={() => (call.check.tooOld ? setCheckOld(true) : void call.check.ask())} /> : null}
                {rest && (call.canShareScreen || (call.screenTooOld && !nameless)) ? <Round title={t('Show screen')} icon={(c) => <ScreenIcon color={c} />} onPress={() => setAsking(true)} /> : null}
              </View>
              <EndButton title={t('End')} onPress={() => call.hangUp()} />
              </Tight.Provider>
              <HelpAsked call={call} name={name} />
              <HelpWrite call={call} visible={writing} onClose={() => setWriting(false)} />
              <TapeSheet call={call} name={name} visible={taping} onClose={() => setTaping(false)} />
              <CheckSheet call={call} name={covering ? t('The other side') : name} old={checkOld} onOld={() => setCheckOld(false)} />
              <ShareSheet call={call} name={name} visible={asking} onClose={() => setAsking(false)} onShare={share} />
            </>
          )}
        </View>
        </View>
      )}
    </View>
    </Ring.Provider>
  );
}

// How long after the last touch a video call's name and buttons leave, milliseconds.
const QUIET_AFTER = 6000;

// The ring of a button that is on: the accent's, from the call screen; a violet elsewhere.
const Ring = createContext('rgba(139,124,246,0.4)');
// Five smaller buttons to a line, while their screen is over them.
const Tight = createContext(false);

// From how wide a window their screen lies beside the buttons, and how wide the buttons are there.
const WIDE = 900;
const SIDE = 320;
// The room the name takes above their screen.
const WATCHED_TOP = 86;
// And the line under it of how helping there goes, two lines of words at most.
const HELP_LINE = 48;
// Where our own small picture starts beside it: under the name.
const BESIDE_OWN = 160;
// The face's size, and the colours of Answer and End (#152, as the phone's call screen).
const FACE = 148;
/** The height under which it is smaller, and how large it is then. */
const LOW = 720;
const LOW_FACE = 76;
const ANSWER = '#22A559';
const END = '#E5484D';
// Clear view's Answer: a deeper green, so its white word reads at 7:1 (checks/clear-view.check.ts).
export const CLEAR_ANSWER = '#0B6631';
// Clear view (Κ5): Answer filled and large, Decline only framed and smaller, far apart, one tap each.
export const CLEAR_ANSWER_HIGH = 120;
export const CLEAR_DECLINE_HIGH = 84;
export const CLEAR_ANSWER_GAP = 40;

/** Clear view's incoming call (Κ5): «Answer» filled, 120 dp; 40 dp below, «Decline» framed, 84 dp; words, never signs alone. */
export function ClearAnswer({ onAnswer, onVideo, onDecline }: { onAnswer: () => void; onVideo?: () => void; onDecline: () => void }) {
  const bar = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 18, paddingHorizontal: 28, borderRadius: 30, alignSelf: 'stretch' as const };
  const tapped = (run: () => void) => () => {
    press();
    run();
  };
  return (
    <View style={{ alignSelf: 'stretch', paddingHorizontal: 8 }}>
      <Pressable onPress={tapped(onAnswer)} accessibilityRole="button" accessibilityLabel={t('Answer')} style={({ pressed }) => [bar, { minHeight: CLEAR_ANSWER_HIGH, backgroundColor: CLEAR_ANSWER, opacity: pressed ? 0.8 : 1 }]}>
        <PhoneIcon color="#FFFFFF" size={36} />
        <Text color="#FFFFFF" style={{ fontSize: 30, fontWeight: '900', flexShrink: 1 }}>
          {t('Answer')}
        </Text>
      </Pressable>
      {onVideo ? (
        <Pressable onPress={tapped(onVideo)} accessibilityRole="button" accessibilityLabel={t('Answer with video')} style={({ pressed }) => [bar, { marginTop: 12, minHeight: 64, borderWidth: 3, borderColor: '#FFFFFF', opacity: pressed ? 0.7 : 1 }]}>
          <VideoIcon color="#FFFFFF" />
          <Text color="#FFFFFF" style={{ fontSize: 22, fontWeight: '800', flexShrink: 1 }}>
            {t('Answer with video')}
          </Text>
        </Pressable>
      ) : null}
      <View style={{ height: CLEAR_ANSWER_GAP }} />
      <Pressable onPress={tapped(onDecline)} accessibilityRole="button" accessibilityLabel={t('Decline')} style={({ pressed }) => [bar, { minHeight: CLEAR_DECLINE_HIGH, borderWidth: 4, borderColor: END, opacity: pressed ? 0.7 : 1 }]}>
        <Hangup color="#FFFFFF" />
        <Text color="#FFFFFF" style={{ fontSize: 26, fontWeight: '900', flexShrink: 1 }}>
          {t('Decline')}
        </Text>
      </Pressable>
    </View>
  );
}

/** The handset hung up: the phone's picture turned. */
function Hangup({ color }: { color: string }) {
  return (
    <View style={{ transform: [{ rotate: '135deg' }] }}>
      <PhoneIcon color={color} size={24} />
    </View>
  );
}

/** End, wide and red under the buttons (#152). */
function EndButton({ title, onPress }: { title: string; onPress: () => void }) {
  const tight = useContext(Tight);
  return (
    <Pressable
      onPress={() => {
        press();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.end, tight ? styles.endTight : null, { opacity: pressed ? 0.8 : 1 }]}
    >
      <Hangup color="#FFFFFF" />
      <Text variant="label" color="#FFFFFF" style={{ fontSize: 16 }}>
        {title}
      </Text>
    </Pressable>
  );
}

/** How often how the call connects is read while it is connected, milliseconds. */
export const QUALITY_EVERY = 2000;

const shown = (n: number | null) => (n === null ? '–' : String(n));

/** How the call connects, as last read (lib/call-quality.ts): a tap closes it. */
function CallDetails({ call, quality, gaps, top, onClose }: { call: Call; quality: Quality | null; gaps: number; top: number; onClose: () => void }) {
  const rang = call.outgoing ? secondsBetween(call.madeAt, call.ringingAt) : null;
  const connected = secondsBetween(call.answeredAt, call.connectedAt);
  const lines = [
    ...(rang !== null ? [t('Rang after {n} s', { n: String(rang) })] : []),
    ...(connected !== null ? [t('Connected {n} s after the answer', { n: String(connected) })] : []),
    ...(quality
      ? [
          t('Sound lost: {n}%', { n: shown(quality.lost) }),
          t('Sound filled in: {n}%', { n: shown(quality.filled) }),
          t('Moments with gaps: {n}', { n: String(gaps) }),
          t('Jitter: {n} ms', { n: shown(quality.jitter) }),
          t('There and back: {n} ms', { n: shown(quality.rtt) }),
          t('Way: {way}', { way: quality.way || '–' }),
        ]
      : [t('Not measured yet')]),
  ];
  return (
    <Pressable style={[styles.details, { top }]} onPress={onClose} accessibilityRole="button" accessibilityHint={t('Tap to close')}>
      <Text variant="body" color="#FFFFFF">
        {t('How the call connects')}
      </Text>
      {lines.map((line) => (
        <Text key={line} variant="caption" color="rgba(255,255,255,0.85)">
          {line}
        </Text>
      ))}
      <Text variant="caption" color="rgba(255,255,255,0.6)">
        {t('Tap to close')}
      </Text>
    </Pressable>
  );
}

/**
 * Where the call's sound goes. With no headset connected, Speaker, on or off, as the phone says
 * where it is now (lib/call-sound.ts); with one, where it goes now (Phone, Speaker, Headphones or
 * Bluetooth), and a tap lists them all, a Bluetooth headset by its name, to choose.
 */
export function CallSound({ speaker, onSpeaker, withIcon = false }: { speaker: boolean; onSpeaker: (on: boolean) => void; withIcon?: boolean }) {
  const { outputs, current, choose } = useCallSound();
  const [choosing, setChoosing] = useState(false);
  const icon = withIcon ? (c: string) => <SpeakerIcon color={c} /> : undefined;
  if (!headsetIn(outputs)) {
    const on = current ? current.kind === 'speaker' : speaker;
    return <Round title={t('Speaker')} on={on} icon={icon} onPress={() => onSpeaker(!on)} />;
  }
  return (
    <>
      <Round title={current ? soundShort(current) : t('Audio output')} on={current?.kind === 'speaker'} icon={icon} onPress={() => setChoosing(true)} />
      <Sheet visible={choosing} onClose={() => setChoosing(false)} title={t('Audio output')}>
        {outputs.map((output) => (
          <Button
            key={output.id}
            title={output.id === current?.id ? `✓ ${soundName(output)}` : soundName(output)}
            kind={output.id === current?.id ? 'primary' : 'secondary'}
            onPress={() => {
              choose(output.id);
              setChoosing(false);
            }}
          />
        ))}
      </Sheet>
    </>
  );
}

/** The quality of our picture in the call, chosen while it goes on (lib/call.ts choosePicture). */
function PictureChoice({ call }: { call: Call }) {
  const [choosing, setChoosing] = useState(false);
  const chosen = call.pictureQuality;
  const ways: { quality: PictureQuality; title: string; says: string; off?: boolean }[] = [
    { quality: 'auto', title: t('Automatic'), says: t('Up to 720p, as clear as the network lets it be.') },
    {
      quality: 'low',
      title: t('Less data'),
      says: call.lowBothWays ? t('360p, theirs too: a call takes much less data.') : t('360p for your picture. Their Erevos is too old to make theirs smaller too.'),
    },
    {
      quality: 'high',
      title: '1080p',
      says: call.canHigh ? t('Your picture larger. It takes much more data, and the phone gets warm.') : t('Only while the call goes straight from phone to phone.'),
      // One chosen already stays so, until the call goes straight again.
      off: !call.canHigh && chosen !== 'high',
    },
  ];
  return (
    <>
      <Round title={t('Quality')} on={chosen !== 'auto'} icon={(c) => <OptionsIcon color={c} size={24} />} onPress={() => setChoosing(true)} />
      <Sheet visible={choosing} onClose={() => setChoosing(false)} title={t('Picture quality')}>
        {call.theyWantLess ? <Text variant="caption">{t('They chose less data, so your picture goes at 360p.')}</Text> : null}
        {ways.map(({ quality, title, says, off }) => (
          <View key={quality} style={{ gap: 4 }}>
            <Button
              title={quality === chosen ? `✓ ${title}` : title}
              kind={quality === chosen ? 'primary' : 'secondary'}
              disabled={off}
              onPress={() => {
                call.choosePicture(quality);
                setChoosing(false);
              }}
            />
            <Text variant="caption">{says}</Text>
          </View>
        ))}
      </Sheet>
    </>
  );
}

/**
 * A round button of a call. With an `icon` (#152), the picture is in the circle and the words
 * under it, on glass; without one, the words are in the circle, as the other call screens have it.
 */
export function Round({ title, onPress, on = false, color, icon, size: asked }: {
  title: string;
  onPress: () => void;
  on?: boolean;
  color?: string;
  icon?: (color: string) => ReactNode;
  size?: number;
}) {
  const ink = !color && on ? '#111111' : '#FFFFFF';
  const ring = useContext(Ring);
  const tight = useContext(Tight);
  const size = asked ?? (tight ? 50 : 62);
  const circle = ({ pressed }: { pressed: boolean }) => [
    icon ? { width: size, height: size, borderRadius: size / 2 } : styles.round,
    { alignItems: 'center' as const, justifyContent: 'center' as const, opacity: pressed ? 0.7 : 1 },
    color ? { backgroundColor: color } : on ? (icon ? [styles.roundOn, { borderColor: ring }] : { backgroundColor: '#FFFFFF' }) : icon ? styles.roundGlass : { backgroundColor: 'rgba(255,255,255,0.16)' },
  ];
  const tap = () => {
    press();
    onPress();
  };
  if (!icon) {
    return (
      <Pressable onPress={tap} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ selected: on }} style={circle}>
        <Text variant="label" color={ink} style={{ fontSize: 13, textAlign: 'center' }}>
          {title}
        </Text>
      </Pressable>
    );
  }
  return (
    <View style={[styles.cell, tight ? { width: '20%', gap: 4 } : null]}>
      <Pressable onPress={tap} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ selected: on }} style={circle}>
        {icon(ink)}
      </Pressable>
      <Text variant="caption" color="rgba(255,255,255,0.75)" numberOfLines={2} style={[styles.cellLabel, tight ? { fontSize: 11, lineHeight: 14, paddingHorizontal: 0 } : null]}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  nameless: { width: FACE, height: FACE, borderRadius: FACE / 2, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  screen: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: GROUND, zIndex: 100, elevation: 100 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  recording: { alignItems: 'center', gap: 6, marginTop: 10 },
  recordingPill: { backgroundColor: 'rgba(200,30,40,0.55)', borderColor: 'rgba(255,120,120,0.5)' },
  face: { marginTop: 36, marginBottom: 18 },
  name: { fontSize: 32, lineHeight: 40 },
  time: { fontVariant: ['tabular-nums'] },
  // The pane in the middle at the bottom, at most 520 wide on a wide computer window (FABLE! ν2).
  trayBeside: { left: 'auto', right: 16, width: SIDE },
  topBeside: { position: 'absolute', top: 40, left: 'auto', right: 16, width: SIDE },
  watched: { position: 'absolute', left: 12, right: 12 },
  // Ours is shown: a red edge all round, whatever else is on the screen.
  topAbove: { position: 'absolute', top: 0, left: 0, right: 0 },
  whole: { flexShrink: 0 },
  nowPlace: { alignSelf: 'stretch', flexShrink: 1, flexGrow: 0 },
  redFrame: { ...StyleSheet.absoluteFill, borderWidth: 5, borderColor: '#D93025', zIndex: 4 },
  trayPlace: { position: 'absolute', left: 14, right: 14, bottom: 0, alignItems: 'center' },
  tray: {
    width: '100%',
    maxWidth: 520,
    paddingTop: 14,
    paddingBottom: 18,
    paddingHorizontal: 10,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
  },
  // Over their picture the glass is darker, so the words read.
  trayOverVideo: { backgroundColor: 'rgba(12,10,16,0.55)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignSelf: 'stretch', rowGap: 14 },
  cell: { width: '33.33%', alignItems: 'center', gap: 7 },
  cellLabel: { textAlign: 'center', paddingHorizontal: 4 },
  roundGlass: { backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  roundOn: { backgroundColor: '#FFFFFF', borderWidth: 4 },
  endTight: { marginTop: 10, height: 48 },
  end: {
    marginTop: 18,
    width: 200,
    height: 62,
    borderRadius: 31,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: END,
  },
  unseen: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  own: { width: '100%', height: '100%', borderRadius: 14, overflow: 'hidden' },
  // Before their picture comes, ours fills the screen behind the name.
  ownWhole: { position: 'absolute', top: 0, right: 0, left: 0, bottom: 0, opacity: 0.55, zIndex: 0, overflow: 'hidden' },
  top: { alignItems: 'center', gap: 8, paddingHorizontal: 24 },
  shadow: { textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 },
  notice: { textAlign: 'center', maxWidth: 420, marginTop: 8 },
  asking: { width: '100%', alignItems: 'center', gap: 10, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 14 },
  details: { position: 'absolute', left: 16, maxWidth: 320, padding: 14, gap: 4, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.75)', zIndex: 3 },
  round: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
