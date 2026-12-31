// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { wantNotices } from '../lib/background';
import { AppState, Modal } from 'react-native';

import { callAudio } from '../modules/erevos-call';
import { ask } from '../lib/alert';
import { askAroundVpn } from '../lib/call-around-vpn';
import { callsOther, currentCall, type Call } from '../lib/call';
import { callPermissions } from '../lib/call-permissions';
import { ringKeeper } from '../lib/call-ringing';
import { callTone, chatOfCall, inPlace } from '../lib/call-tone';
import { callSignal, closeCall, CONTACT_PREFIX, endCall, onCallChange, shownCall } from '../lib/calls';
import { directSaysNothing } from '../lib/direct';
import { openHiddenPlace } from '../lib/hidden-contacts';
import { hiddenRinging, setHiddenRinging, takeHiddenAnswer } from '../lib/hidden-ring';
import { onMessage, setReceiverPace } from '../lib/receiver';
import { currentGroupCall, type GroupCall } from '../lib/group-call';
import { closeGroupCall, endGroupCall, groupCallSignal, onGroupCallChange, shownGroupCall } from '../lib/group-calls';
import { memberName } from '../lib/groups';
import { sha256Bytes, toHex, utf8Encode } from '../lib/crypto';
import { learnSpaceNames, spaceCalls } from '../lib/space-calls';
import { onSpaceGroupCall, spaceGroupCalls } from '../lib/space-groups';
import { askAnswer, headsetCalls, onAskAnswer, systemCallKeeper, takeAnswer } from '../lib/system-call';
import { forgetCounts } from '../lib/net-count';
import { rtc } from '../lib/webrtc';
import { matrixVoip, watchMatrixVoip } from '../lib/matrix-voip';
import { takeHeldXmppCall, watchXmppCalls, xmppCalls, xmppPlaceCalls, XMPP_PREFIX } from '../lib/xmpp-calls';
import { xmppGroupCalls, xmppPlaceGroupCalls } from '../lib/xmpp-muji';
import { elementCall } from '../lib/element-call-window';
import { answerMatrixCall, declineMatrixCall, inMatrixCall, onMatrixCallChange, shownMatrixCall, watchMatrixCalls, type MatrixCall } from '../lib/matrix-calls';
import { shownRoomName } from '../lib/matrix';
import { matrixCallAccount, matrixNow } from '../lib/matrix-store';
import { t } from '../lib/i18n';
import { ipGoneOn, ipSaid, ipWarningText, type IpWarning } from '../lib/ip-warning';
import { forgetPublicMedia } from '../lib/public-fetch';
import { CallScreen } from './call-screen';
import { callIpWarning } from './ip-warning';
import { GroupCallScreen } from './group-call-screen';
import { MatrixRingScreen } from './matrix-ring';
import { plainError } from '../lib/error-text';

// How often the relay is looked at: often during a call, whose signals should not wait.
const LOOK_EVERY = 3000;
const LOOK_IN_CALL = 700;

// The open space's calls, whatever shows, and while no screen shows (lib/space-running.ts): their
// signals taken, a contact's call that the receiver opens rung, and the relay looked at more
// often during one. On Android a contact's call rings with the phone's ringtone, and while Erevos
// is in the background (lib/background.ts) also with a notice that says only "Incoming call",
// over the lock screen; tapping it brings Erevos up to answer. A group's call (lib/group-calls.ts)
// rings the same way, and so does a call on XMPP or Matrix. A chat or group of the space, or its XMPP
// chat or Matrix room, given a ringtone of its own, or none (lock/chat-notify.ts), rings with it,
// its video calls with their own where they have one (lib/call-tone.ts); a hidden chat rings with one
// only where the owner chose it there after its warning, else with the phone's, which tells no one's. Each is answered with the camera or
// with voice only, and the sound goes to the loudspeaker or the earpiece as answered.
// Returns how to stop, which ends the call, as the space closes.
export function watchCalls(): () => void {
  // A ringtone or notice that fails does not stop the call screen, nor the others that hear of the call.
  const audio = (play: () => void) => {
    try {
      play();
    } catch {
      // As said.
    }
  };
  // The ringtone of `chat`, as it has one of its own, or the phone's; with the notice too in the background.
  const ring = (video: boolean, chat: string, pocket?: number) => {
    wantNotices();
    const tone = callTone(video, chat, pocket);
    if (tone === undefined) audio(() => callAudio?.ring?.(video, AppState.currentState !== 'active'));
    else audio(() => callAudio?.ring?.(video, AppState.currentState !== 'active', tone));
  };
  const keeper = ringKeeper(
    {
      ring,
      start: (video) => audio(() => callAudio?.start(video)),
      stopRinging: () => audio(() => callAudio?.stopRinging?.()),
      stop: () => audio(() => callAudio?.stop()),
      showOverLock: (on) => audio(() => callAudio?.showOverLock?.(on)),
    },
    { ringing: () => !!hiddenRinging(), end: () => setHiddenRinging(null) },
  );
  // The call told to Android too, where the owner has it on (lib/system-call.ts): one of a contact or
  // of a group, never a hidden chat's.
  const system = systemCallKeeper(
    {
      begin: (outgoing, video) => {
        try {
          return callAudio?.systemCallBegin?.(outgoing, video) === true;
        } catch {
          return false;
        }
      },
      active: () => audio(() => callAudio?.systemCallActive?.()),
      end: () => audio(() => callAudio?.systemCallEnd?.()),
    },
    headsetCalls.on,
  );
  const tellSystem = () => {
    const one = shownCall() ?? shownGroupCall();
    system.follow(one?.call ?? null, !!one && (!!one.place.pocket || !!(one.place as { nameless?: boolean }).nameless));
  };
  const heardSystem = callAudio?.addListener?.('onSystemCall', ({ what }) => {
    const call = (shownCall() ?? shownGroupCall())?.call;
    if (!call || call !== system.told() || call.state === 'ended') return;
    if (what === 'answer') {
      if (call.state === 'incoming') askAnswer(call);
    } else if (what === 'decline') call.decline();
    else if (what === 'end') {
      if (call.state === 'incoming') call.decline();
      else call.hangUp();
    } else if (what === 'mute' || what === 'unmute') call.setMuted(what === 'mute');
  });
  setReceiverPace(() => (currentCall() || currentGroupCall() ? LOOK_IN_CALL : LOOK_EVERY));
  const stopGroupChange = onGroupCallChange(() => {
    const shown = shownGroupCall();
    const call = shown?.call ?? null;
    // An XMPP group's call rings as its chat says too (`xmpp:` and the group's address).
    const xmpp = shown?.place === xmppGroupCalls || shown?.place === xmppPlaceGroupCalls;
    const from = shown ? inPlace(shown.place, `${xmpp ? 'xmpp' : 'group'}:${shown.call.group}`) : { chat: '' };
    keeper.group(call, from.chat, !!currentCall(), from.pocket);
    tellSystem();
  });
  const stopGroupSignals = onSpaceGroupCall((group, from, signal) => void groupCallSignal(spaceGroupCalls, group, from, signal, rtc).catch(() => undefined));
  const stopChange = onCallChange(() => {
    const shown = shownCall();
    const call = shown?.call ?? null;
    // An XMPP or a Matrix call rings as its chat says too.
    const from = shown ? chatOfCall(shown.place, shown.call.peer) : { chat: '' };
    keeper.contact(call, from.chat, from.pocket);
    tellSystem();
  });
  const stopMessages = onMessage((received) => {
    if (!received.call) return;
    void callSignal(spaceCalls, `${CONTACT_PREFIX}${received.identity}`, received.call, received.request, rtc, received.from);
  });
  // Calls of the space's XMPP account (lib/xmpp-calls.ts), on the same screen.
  const stopXmpp = watchXmppCalls(rtc);
  // The older one-to-one Matrix calls, as FluffyChat makes them (lib/matrix-voip.ts), on the same screen too.
  const stopVoip = watchMatrixVoip(rtc, matrixCallAccount);
  // Calls of its Matrix account (lib/matrix-calls.ts), in Element Call's own window: they ring here
  // as the others do, and Erevos's own do not ring meanwhile.
  const element = elementCall();
  const stopMatrix = element ? watchMatrixCalls(element.window, element.space) : () => undefined;
  callsOther(inMatrixCall);
  let rangMatrix: MatrixCall | null = null;
  let openMatrix: MatrixCall | null = null;
  const stopMatrixChange = onMatrixCallChange(() => {
    const call = shownMatrixCall();
    if (call?.state === 'incoming' && rangMatrix !== call) {
      rangMatrix = call;
      // With its room's ringtone, as the room has one of its own (Notifications in the Matrix chat).
      const from = inPlace(call.place ? { pocket: () => openHiddenPlace()?.pocket ?? null } : {}, `matrix:${call.roomId}`);
      ring(call.video, from.chat, from.pocket);
    }
    if (rangMatrix && (call !== rangMatrix || call.state !== 'incoming')) {
      rangMatrix = null;
      audio(() => callAudio?.stopRinging?.());
    }
    if (call?.state === 'open' && openMatrix !== call) {
      openMatrix = call;
      audio(() => callAudio?.start(call.camera ?? call.video));
    }
    if (openMatrix && (call !== openMatrix || call.state !== 'open')) {
      openMatrix = null;
      audio(() => callAudio?.stop());
    }
  });
  return () => {
    stopMatrixChange();
    stopMatrix();
    element?.stop();
    callsOther(() => false);
    stopChange();
    stopMessages();
    stopGroupChange();
    stopGroupSignals();
    setReceiverPace(() => LOOK_EVERY);
    endCall();
    endGroupCall();
    // After the call's end, which still goes to the other person.
    stopXmpp();
    forgetPublicMedia();
    stopVoip();
    heardSystem?.remove();
    forgetCounts();
    system.end();
    audio(() => callAudio?.stopRinging?.());
    audio(() => callAudio?.stop());
    audio(() => callAudio?.showOverLock?.(false));
  };
}

// The call screen over whatever screen shows, while the space is open (watchCalls). The chat
// screen hands over the calls it opens itself. A call that rang while no screen showed shows as
// soon as the screens are there again.
export function CallHost() {
  const [, setShown] = useState(0);
  const [speaker, setSpeaker] = useState(false);
  const known = useRef<Call | null>(null);
  // A contact's call ringing here through a call relay, before its warning was said (lib/ip-warning.ts):
  // said under it while it rings, and kept as said once it is answered.
  const [ringWarning, setRingWarning] = useState<{ call: Call; warning: IpWarning } | null>(null);
  const knownGroup = useRef<GroupCall | null>(null);
  const [names, setNames] = useState<{ group: string; contacts: { identity: string; name: string }[]; said?: Readonly<Record<string, string>>; pq?: boolean }>({ group: '', contacts: [] });

  // A hidden place's Matrix call that rang with no name while it was closed, and rings in it now
  // that the PIN on the ring screen opened it (lib/matrix-calls.ts): answered at once, as below.
  const heldMatrix = useRef<MatrixCall | null>(null);
  useEffect(
    () =>
      onMatrixCallChange(() => {
        const matrix = shownMatrixCall();
        if (matrix?.state === 'incoming' && matrix.held && heldMatrix.current !== matrix) {
          heldMatrix.current = matrix;
          if (takeHiddenAnswer()) {
            callAudio?.stopRinging?.();
            void callPermissions(matrix.video).then(async (granted) => {
              if (!granted) return declineMatrixCall(matrix);
              // With the app's VPN on, Element Call goes around it: asked first (lib/call-around-vpn.ts).
              if (!(await askAroundVpn(true))) return declineMatrixCall(matrix);
              try {
                answerMatrixCall(matrix, matrix.video, true);
              } catch {
                declineMatrixCall(matrix);
              }
            });
          }
        }
        setShown((n) => n + 1);
      }),
    [],
  );

  useEffect(() => {
    const groupChanged = () => {
      const shown = shownGroupCall();
      const call = shown?.call ?? null;
      if (shown && call && call !== knownGroup.current) {
        knownGroup.current = call;
        setSpeaker(call.video);
        // Named as its group is: the space's, or a hidden place's while its chats are open (lib/place-groups.ts).
        void shown.place
          .names?.(call.group)
          .then((named) => setNames({ group: named.group || t('Group'), contacts: named.contacts, said: named.said, pq: named.pq === true }))
          .catch(() => undefined);
      }
      setShown((n) => n + 1);
    };
    const changed = () => {
      const shown = shownCall();
      const call = shown?.call ?? null;
      if (call && call !== known.current) {
        known.current = call;
        setSpeaker(call.video);
        // An Erevos contact's call, of the space or of hidden chats (their own place keeps it), through a call relay.
        const ours = shown?.place === spaceCalls || !!shown?.place.ipKeep;
        if (call.state === 'incoming' && call.throughRelay && ours && call.peer.startsWith(CONTACT_PREFIX)) {
          const keep = shown?.place === spaceCalls ? undefined : (shown?.place.ipKeep?.() ?? 'memory');
          const identity = call.peer.slice(CONTACT_PREFIX.length);
          // Not said while Direct connections cover it (lib/direct.ts), hidden chats too: never for a chat set to go only through Tor.
          void (shown?.place.torChat?.(identity) ?? Promise.resolve(false))
            .catch(() => false)
            .then(async (tor) => {
              const warning = callIpWarning(identity, keep, tor);
              if (directSaysNothing(warning) || (await ipSaid(warning))) return;
              if (known.current === call) setRingWarning({ call, warning });
            });
        }
        if (shown?.place === spaceCalls) void learnSpaceNames().then(() => setShown((n) => n + 1), () => undefined);
        // A hidden call just opened by its PIN on the ring screen (lib/hidden-ring.ts): the owner
        // already chose to answer it, so it is answered at once. Never a call of the space's; of a
        // hidden place's XMPP account, only one that rang while the place was closed (lib/xmpp-calls.ts).
        const hidden = shown?.place === xmppPlaceCalls ? takeHeldXmppCall(call.id) : shown?.place !== spaceCalls && shown?.place !== xmppCalls && shown?.place !== matrixVoip;
        if (call.state === 'incoming' && hidden && takeHiddenAnswer()) {
          callAudio?.stopRinging?.();
          void callPermissions(call.video).then((granted) => (granted ? (setSpeaker(call.video), callAudio?.start(call.video), call.answer()) : call.decline()));
        }
      }
      setShown((n) => n + 1);
    };
    groupChanged();
    changed();
    const stopGroupChange = onGroupCallChange(groupChanged);
    const stopChange = onCallChange(changed);
    return () => {
      stopGroupChange();
      stopChange();
    };
  }, []);

  // Answered from a headset, a watch or a car (lib/system-call.ts): with voice only, as the answer
  // buttons do it, once Erevos shows, since Android gives the microphone only then.
  const answers = useRef<{ call: object; answer: () => void } | null>(null);
  answers.current = null;
  useEffect(() => {
    const look = () => {
      const one = answers.current;
      if (one && AppState.currentState === 'active' && takeAnswer(one.call)) one.answer();
    };
    look();
    const stop = onAskAnswer(look);
    const shows = AppState.addEventListener('change', look);
    return () => {
      stop();
      shows.remove();
    };
  }, []);
  // A call that began to show since: its answer may have come before its screen.
  useEffect(() => {
    const one = answers.current;
    if (one && AppState.currentState === 'active' && takeAnswer(one.call)) one.answer();
  });

  const group = shownGroupCall();
  if (group) {
    const { call } = group;
    // With the camera, in a video call, or with voice only.
    const joinCall = (video: boolean) => {
      const camera = video && call.video;
      void callPermissions(camera).then((granted) => {
        if (!granted) {
          call.decline();
          return;
        }
        callAudio?.stopRinging?.();
        setSpeaker(camera);
        callAudio?.start(camera);
        void call.answer(camera);
      });
    };
    if (call.state === 'incoming') answers.current = { call, answer: () => joinCall(false) };
    return (
      <Modal visible animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
        <GroupCallScreen
          call={call}
          groupName={names.group || t('Group')}
          postQuantum={names.pq}
          name={(identity) => group.place.name?.(identity) ?? memberName(identity, names.contacts, (i) => names.said?.[i] ?? '')}
          speaker={speaker}
          onSpeaker={(on) => {
            setSpeaker(on);
            callAudio?.setSpeaker(on);
          }}
          onAnswer={joinCall}
          onClose={() => closeGroupCall(call)}
        />
      </Modal>
    );
  }

  // A Matrix call that rings; answered, it goes on in Element Call's window.
  const matrix = shownMatrixCall();
  if (matrix?.state === 'incoming') {
    const room = matrixNow(matrix.place ? 'place' : 'space').state?.rooms[matrix.roomId];
    // Element Call starts with the camera on, or off, as answered.
    const answerMatrix = (video: boolean) => {
      void callPermissions(video).then(async (granted) => {
        if (!granted) {
          declineMatrixCall(matrix);
          return;
        }
        // With the app's VPN on, Element Call goes around it: asked first, each time
        // (lib/call-around-vpn.ts, his 12-14). Cancel leaves it ringing.
        if (!(await askAroundVpn(true))) return;
        // It stopped ringing while asked: said, not answered in silence.
        if (shownMatrixCall() !== matrix || matrix.state !== 'incoming') {
          ask(t('Matrix'), t('The call ended.'), [{ text: t('OK') }]);
          return;
        }
        try {
          answerMatrixCall(matrix, video, true);
        } catch (error) {
          declineMatrixCall(matrix);
          ask(t('Matrix'), plainError(error), [{ text: t('OK') }]);
        }
      });
    };
    return (
      <Modal visible animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
        <MatrixRingScreen call={matrix} name={(room && shownRoomName(room)) || matrix.from || t('Matrix')} onAnswer={answerMatrix} onDecline={() => declineMatrixCall(matrix)} />
      </Modal>
    );
  }

  const shown = shownCall();
  if (!shown) return null;
  const { call, place } = shown;

  const warned = ringWarning?.call === call ? ringWarning.warning : null;

  // With the camera, or voice only: a voice call answered with it asks for video once it connects.
  function answer(video: boolean) {
    void callPermissions(video).then((granted) => {
      if (!granted) {
        call.decline();
        return;
      }
      // Answered with its warning said: not said again for that chat.
      if (warned) void ipGoneOn(warned).catch(() => undefined);
      setSpeaker(video);
      callAudio?.start(video);
      void call.answer(video);
    });
  }

  if (call.state === 'incoming') answers.current = { call, answer: () => answer(false) };

  function changeSpeaker(on: boolean) {
    setSpeaker(on);
    callAudio?.setSpeaker(on);
  }

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <CallScreen
        call={call}
        identity={call.peer.startsWith(XMPP_PREFIX) ? toHex(sha256Bytes(utf8Encode(call.peer))) : call.peer.slice(CONTACT_PREFIX.length)}
        name={place.nameless ? '' : place.name(call.peer)}
        nameless={!!place.nameless}
        hidden={!!place.pocket || !!place.nameless}
        encryption={call.peer.startsWith(XMPP_PREFIX) ? t('Encrypted, but its key passes through the XMPP servers') : undefined}
        notice={warned ? ipWarningText(warned).message : undefined}
        speaker={speaker}
        onSpeaker={changeSpeaker}
        onAnswer={answer}
        onClose={() => {
          closeCall(call);
          // A call straight between the two phones that never connected: why, and what helps, said once its screen is gone.
          if (call.failedDirect) ask(t('The call could not connect directly'), directFailedText(), [{ text: t('OK') }]);
        }}
      />
    </Modal>
  );
}

/** Why a call straight between the two phones could not connect, and what helps, in plain words (lib/direct.ts). */
export function directFailedText(): string {
  return t(
    'With no call server between you two, the call goes straight from phone to phone, and one of the two networks let nothing in from outside, as mobile networks often do. Try again from another network, such as a Wi-Fi. Through a call server, a call connects from any network: see Server, under Settings, Server and networks.',
  );
}
