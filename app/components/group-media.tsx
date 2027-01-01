// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, View, type StyleProp, type TextStyle } from 'react-native';

import { clearLeftovers, playVoice, useVoiceRecorder } from '../lib/audio';
import { bytesSource, FileGoneError, OLD_MOST, readFile, type Source } from '../lib/attachments';
import { fileMostFrom, tooLargeToSend, useFileMost } from '../lib/file-most';
import { goesFile, startGoing, type GoesHandle } from '../lib/file-goes';
import { groupTake, isTaking, onTakes, startTake, takesNow, takesPlace } from '../lib/file-takes';
import { filesToTake, sendGroupFile, takeGroupFile, voiceMime } from '../lib/group-media';
import { randomBytes, toHex } from '../lib/crypto';
import { plural, t } from '../lib/i18n';
import { newTag } from '../lock/history';
import { loadPhotoQuality, savePhotoQuality } from '../lib/photo-quality';
import { isSharedPhoto, readShared, type SharedFile } from '../lib/share-in';
import { sendsWithPlace } from '../lib/photo-place';
import { askVideo, mayCut } from '../lib/video-cut';
import { pickSource, TooLargeError } from '../lib/pick-file';
import { CAN_TAKE_PHOTOS, NoCameraError, readyChosen, type ChosenPhoto, type PhotoQuality } from '../lib/pick-photo';
import type { Relay } from '../lib/relay';
import { saveFile } from '../lib/save-file';
import { isHearOnce, notYoursToSee, onceLine } from '../lib/see-once';
import { MAX_VOICE_MS, MIN_VOICE_MS, voiceDuration } from '../lib/voice';
import { cleanFileName, cleanMime, mimeOf, type FileMeta, type FileRef } from '../lock/attachment-files';
import type { GroupMessage } from '../lock/group-data';
import { Attachment, comingText, FileViewer, openRefWith, shownOf, useShownPhotos } from './attachment';
import { ComposerPanel, type ComposerTile, type VoiceControl } from './composer';
import { useGoing, useGoingPhotos } from './going';
import { useGroupsWhere } from './groups-at';
import { groupIpGate } from './ip-warning';
import { SketchSheet } from './sketch-sheet';
import { AlbumGrid } from './album-grid';
import { usePhotosSheet } from './photos-sheet';
import { usePaperScan } from './paper-scan';
import { CAN_SCAN } from '../lib/paper-scan';
import { PhotoSticker } from './stickers';
import { Text } from './ui';
import { playRun, stopVoice, useVoiceNow, voiceRun } from '../lib/voice-now';
import { SKETCH_PICTURE, sketchName } from '../lib/sketch';
import { plainError } from '../lib/error-text';

// Photos, files and voice messages in a group's thread (components/group-chat.tsx, lib/group-media.ts): the
// panel "+" opens under its message bar (components/composer.tsx), the bar's microphone, each
// one's place in its bubble, and the photo or file looked at on its own. Others' up to AUTO_TAKE
// are taken from the relay while the group is open, as they come; bigger ones when tapped. A voice
// message is recorded while the microphone is held, and plays when tapped. Nothing here is a group's message itself: where a file is, once taken, shows here
// at once, and is kept in the group (Groups.setFile) for the next time it opens.

// How long what this says stays under the messages, milliseconds.
const SAID_SHOWN = 8000;

// A voice message: with its length, or, to hear once, a sound file marked once, which says none.
const isVoice = (m: { ms?: number }, file: FileRef) => m.ms !== undefined || isHearOnce(file);

const errorText = (error: unknown) => plainError(error);

type Picked = { name: string; mime: string; source: Source; w?: number; h?: number; hidden?: true; once?: true; close?: () => void };

/**
 * The media of group `id`, whose messages are `messages`. `onError` shows what went wrong. Gives
 * the panel under the message bar (`panel`, shown while `attaching`), the microphone (`voice`),
 * what goes on now (`said`, for under the messages), the sheets (`sheets`), and a message's photo,
 * file or voice message for its bubble (`content`). `more` gives the panel's other tiles
 * (components/group-messages.tsx), each opened once the panel has closed. `thread`: the tag of the
 * message whose thread shows, which what is sent then answers. `groupName` names a voice message that
 * plays on once the group is left.
 */
export function useGroupMedia(id: string, messages: GroupMessage[], onError: (text: string) => void, more?: (afterPanel: (then: () => void) => void) => ComposerTile[], thread?: string | null, groupName = '') {
  const { at: groupsAt, stickers: placeOf } = useGroupsWhere();
  const [own, setOwn] = useState<Relay | null>(null);
  const [quality, setQuality] = useState<PhotoQuality>('original');
  const [sketching, setSketching] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [viewing, setViewing] = useState<FileRef | null>(null);
  // The tag of a member's photo to see once that shows: let go of as it closes (lib/see-once.ts).
  const viewingOnce = useRef<string | null>(null);
  const [said, setSaid] = useState('');
  const saidTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // How far each file being taken from the relay is, by its id; 'failed' or 'gone' if it did not come.
  const [taking, setTaking] = useState<Record<string, string>>({});
  // Files taken while the group is open, by id: shown at once, before its messages are read again.
  const [taken, setTaken] = useState<Record<string, FileRef>>({});
  // Which place's takes they are among, for the whole app (lib/file-takes.ts): they go on once the group
  // is left, and show how far they are when it is opened again; a hidden place's stop as it closes (app/chat.tsx).
  const takes = useMemo(() => takesPlace(placeOf()), [placeOf]);
  // Ours on their way, sent from here or before this group was left and opened again (lib/file-goes.ts).
  const goes = useGoing(takes);
  const goesHere = useMemo(
    () =>
      goes.flatMap((one): { tag: string; message: GroupMessage }[] =>
        one.chat === groupTake(id, '') ? [{ tag: one.tag, message: { at: one.at, from: '', text: one.text ?? '', tag: one.tag, ...(one.file ? { file: one.file } : {}), ...(one.re ? { re: one.re } : {}) } }] : [],
      ),
    [goes, id],
  );
  /** Whether a message is one on its way: nothing acts on it yet. */
  const isGoing = (m: GroupMessage) => goesHere.some((one) => one.message === m);
  const inGroup = useRef(true);
  useEffect(() => {
    inGroup.current = true;
    const mine = groupTake(id, '');
    setTaking(Object.fromEntries(Object.entries(takesNow(takes)).flatMap(([key, state]) => (key.startsWith(mine) ? [[key.slice(mine.length), state]] : []))));
    const off = onTakes(takes, (key, state, file) => {
      if (!key.startsWith(mine)) return;
      const one = key.slice(mine.length);
      if (file) setTaken((now) => ({ ...now, [one]: file }));
      setTaking(({ [one]: _was, ...rest }) => (state === null ? rest : { ...rest, [one]: state }));
    });
    return () => {
      inGroup.current = false;
      off();
    };
  }, [takes, id]);
  // Files already tried, so one that failed is taken again only when tapped.
  const tried = useRef(new Set<string>());
  const photosSheet = usePhotosSheet();
  const paperScan = usePaperScan();
  const recorder = useVoiceRecorder();
  // While the microphone is held, and the recording it started.
  const [talking, setTalking] = useState(false);
  const holding = useRef(false);
  const recording = useRef<Promise<boolean> | null>(null);
  const longest = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Let go of on purpose (slid away), so nothing is said of it.
  const letGo = useRef(false);
  // The voice message playing, by its file's id, how far it has played, and how to stop it.
  const [playing, setPlaying] = useState<string | null>(null);
  const [played, setPlayed] = useState(0);
  const stopPlaying = useRef<(() => void) | null>(null);
  // The voice message playing for the whole app, and whether it is one of this group's.
  const sounding = useVoiceNow();
  const voiceChat = `${groupsAt.hidden ? 'hidden:' : ''}group:${id}`;
  const voiceOf = (file: FileRef) => (sounding && sounding.chat === voiceChat && sounding.tag === file.id ? sounding : null);
  // The next voice message goes to be heard once (lib/see-once.ts), as the "+" panel said; and the
  // member's to hear once playing now, by its tag, let go of as it ends or stops, or the group closes.
  const [hearOnce, setHearOnce] = useState(false);
  const hearingOnce = useRef<string | null>(null);

  // What it says goes after a while; how far a file has gone stays until it is done.
  function say(text: string, stays = false) {
    if (saidTimer.current) clearTimeout(saidTimer.current);
    saidTimer.current = stays || !text ? null : setTimeout(() => setSaid(''), SAID_SHOWN);
    setSaid(text);
  }

  useEffect(() => {
    clearLeftovers();
    loadPhotoQuality().then(setQuality, () => undefined);
    groupsAt.relay().then(setOwn, () => setOwn(null));
    // Nothing plays, or records, once the group closes; a voice message to hear once playing is heard.
    return () => {
      stopPlaying.current?.();
      if (groupsAt.hidden) stopVoice();
      heardOnce();
      holding.current = false;
      if (longest.current) clearTimeout(longest.current);
      if (saidTimer.current) clearTimeout(saidTimer.current);
    };
  }, [groupsAt]);

  const fileMost = useFileMost(own);
  const fileOf = (m: GroupMessage) => (m.file ? (taken[m.file.id] ?? m.file) : undefined);
  const shown = messages.map((m) => (m.file ? { ...m, file: fileOf(m) } : m));

  // Takes a photo, file or voice message that came, from the relay it is on through ours, and keeps it here.
  async function take(ref: FileRef, voice: boolean, itself = false) {
    const key = groupTake(id, ref.id);
    if (isTaking(takes, key) || !ref.from) return;
    tried.current.add(ref.id);
    const relay = own ?? (await groupsAt.relay().catch(() => null));
    if (!relay) {
      onError(t('Type the server address in Server first.'));
      return;
    }
    // A hidden place's group left meanwhile: its chats may have closed, and no one would stop it.
    if (groupsAt.hidden && !inGroup.current) return;
    startTake(takes, key, async (say, stop) => {
      try {
        const kept = await takeGroupFile(await groupsAt.groups(), id, relay, ref, (done, count) => say(`${Math.floor((done / count) * 100)}%`), itself, stop);
        return kept ? { file: kept } : {};
      } catch (error) {
        if (stop.aborted) return {};
        const reason = { error: errorText(error) };
        if (inGroup.current) onError(voice ? t('A voice message did not come. {error}', reason) : ref.kind === 'photo' ? t('A photo did not come. {error}', reason) : t('A file did not come. {error}', reason));
        return { state: error instanceof FileGoneError ? 'gone' : 'failed' };
      }
    });
  }

  // Others' up to AUTO_TAKE are taken as soon as they come, or when the group opens.
  useEffect(() => {
    if (!own) return;
    for (const file of filesToTake(shown, tried.current, own)) {
      const m = messages.find((one) => one.file?.id === file.id);
      void take(file, !!m && isVoice(m, file), true);
    }
  }, [own, messages]);

  function chooseQuality(next: PhotoQuality) {
    setQuality(next);
    savePhotoQuality(next).catch((error) => onError(errorText(error)));
  }

  // Sends a photo, file or voice message (with `ms`) to the group: its chunks to our relay, then
  // where they are to every member. If any of it cannot go, nothing is kept.
  async function send(what: 'photo' | 'file' | 'voice', source: Source, meta: Omit<FileMeta, 'size'>, ms?: number, goes?: GoesHandle): Promise<boolean> {
    let most = fileMost;
    // A voice message is there in a moment: only photos and files show as they go.
    const shown = goes ?? (what === 'voice' ? null : goesIn(meta, undefined, source.size));
    try {
      const relay = own ?? (await groupsAt.relay());
      most = await fileMostFrom(relay);
      if (source.size > most) throw new TooLargeError();
      if (what !== 'voice') say(what === 'photo' ? t('Sending the photo…') : t('Sending the file…'), true);
      const kept = await sendGroupFile(
        await groupsAt.groups(),
        id,
        relay,
        source,
        meta,
        ms,
        groupsAt.transport,
        (done, count) => {
          shown?.far(done, count);
          if (count < 2 || what === 'voice') return;
          const percent = Math.floor((done / count) * 100);
          say(what === 'photo' ? t('Encrypting and sending the photo, {percent}%', { percent }) : t('Encrypting and sending the file, {percent}%', { percent }), true);
        },
        thread ? { re: thread } : {},
        shown?.goes.tag,
      );
      shown?.went({ file: kept });
      say(source.size > OLD_MOST ? t('Sent. A member whose Erevos is older and does not take files over 100 MB sees a line that asks to update it.') : '');
      return true;
    } catch (error) {
      say('');
      onError(error instanceof TooLargeError ? tooLargeToSend(most) : t('Not sent. {reason}', { reason: errorText(error) }));
      return false;
    } finally {
      shown?.end();
    }
  }

  // Shows a photo or file on its way in the group, until its message does. Nothing of it is kept yet.
  function goesIn(meta: Omit<FileMeta, 'size'>, uri?: string, size = 0): GoesHandle {
    const tag = newTag();
    return startGoing(takes, { chat: groupTake(id, ''), tag, file: goesFile(meta, tag, size), ...(uri ? { uri } : {}), ...(thread ? { re: thread } : {}) });
  }

  async function sendPicked(kind: 'photo' | 'file', get: (most: number) => Promise<Picked | null>, al?: string) {
    // Said once for the group before anything of it goes, before the photo or file is picked.
    if (!(await groupIpGate(id, groupsAt.hidden))) return;
    const most = await fileMostFrom(own ?? (await groupsAt.relay().catch(() => null)));
    let picked: Picked | null;
    try {
      picked = await get(most);
    } catch (error) {
      onError(
        error instanceof TooLargeError
          ? tooLargeToSend(most)
          : error instanceof NoCameraError
            ? error.message
            : t('Cannot open it. {error}', { error: errorText(error) }),
      );
      return;
    }
    if (!picked) return;
    try {
      const size = picked.w && picked.h ? { w: picked.w, h: picked.h } : {};
      await send(kind, picked.source, { name: picked.name, mime: picked.mime, kind, ...size, ...(al ? { al } : {}), ...(picked.hidden ? { hidden: true as const, ...(picked.once ? { once: true as const } : {}) } : {}) });
    } finally {
      picked.close?.();
    }
  }

  // What is picked under "+" opens once the panel has closed.
  function afterSheet(then: () => void) {
    setAttaching(false);
    then();
  }

  // A photo from the gallery or the camera, or several together, with words
  // (components/photos-sheet.tsx); `hidden`, blurred till tapped; `once`, to see once (lib/see-once.ts).
  function sendPhoto(from: 'photos' | 'camera', hidden = false, once = false) {
    afterSheet(() =>
      void photosSheet
        .ask(from, groupName, once ? { words: false, most: 1 } : hidden ? { words: false } : {})
        .then((chosen) => chosen && sendPhotos(chosen.photos, chosen.words, { ...(hidden || once ? { hidden: true as const } : {}), ...(once ? { once: true as const } : {}) }))
        .catch((error) => onError(error instanceof NoCameraError ? error.message : t('Cannot open it. {error}', { error: errorText(error) }))),
    );
  }

  // One after the other; the first that does not go stops those after it. The words answer the first,
  // which shows them under it (lib/albums.ts): with no photo sent, they are not either, and it is said.
  async function sendPhotos(photos: ChosenPhoto[], words: string, how: { hidden?: true; once?: true }) {
    const plain = !how.hidden && !how.once;
    const al = plain && (photos.length > 1 || words) ? { al: toHex(randomBytes(8)) } : {};
    let first = '';
    let went = 0;
    // All of them show at once, with the words, though they go one after the other.
    const shown = photos.map((photo) => goesIn({ name: '', mime: photo.mime, kind: 'photo', w: photo.w, h: photo.h, ...how, ...al }, photo.uri));
    const said = words && shown.length > 0 ? startGoing(takes, { chat: groupTake(id, ''), tag: newTag(), text: words, re: shown[0].goes.tag }) : null;
    try {
      if (!(await groupIpGate(id, groupsAt.hidden))) return;
      for (const [i, photo] of photos.entries()) {
        const made = await readyChosen(photo, quality);
        const { tag } = shown[i].goes;
        const size = made.w && made.h ? { w: made.w, h: made.h } : {};
        if (!(await send('photo', bytesSource(made.bytes), { name: made.name, mime: made.mime, kind: 'photo', ...size, ...how, ...al }, undefined, shown[i]))) break;
        first ||= tag;
        went++;
        photo.drop();
      }
      said?.end();
      if (words && first) await (await groupsAt.groups()).send(id, words, groupsAt.transport, { re: first });
    } catch (error) {
      onError(t('Not sent. {reason}', { reason: errorText(error) }));
    } finally {
      said?.end();
      for (const one of shown) one.end();
      for (const photo of photos) photo.drop();
    }
    if (went > 0 && went < photos.length) say(plural(photos.length - went, 'One photo was not sent.', '{n} photos were not sent.'));
  }

  // A sketch drawn with a finger (#189), sent as a photo goes.
  function sendSketch(png: Uint8Array) {
    setSketching(false);
    void sendPicked('photo', async () => ({ name: sketchName(new Date()), mime: 'image/png', source: bytesSource(png), w: SKETCH_PICTURE, h: SKETCH_PICTURE }));
  }

  // Papers photographed, as one PDF (components/paper-scan.tsx).
  function sendScan() {
    afterSheet(() =>
      void paperScan
        .ask(groupName)
        .then((made) => made && sendPicked('file', async () => ({ name: made.name, mime: 'application/pdf', source: bytesSource(made.bytes) })))
        .catch((error) => onError(error instanceof NoCameraError ? error.message : t('Cannot open it. {error}', { error: errorText(error) }))),
    );
  }

  function sendPickedFile() {
    afterSheet(() =>
      void sendPicked('file', async (most) => {
        const picked = await pickSource(most, true, mayCut() ? askVideo : undefined);
        if (!picked) return null;
        if (!(await sendsWithPlace(picked))) return null;
        const name = cleanFileName(picked.name);
        const mime = cleanMime(picked.mime);
        return { name, mime: mime === 'application/octet-stream' ? mimeOf(name) : mime, source: picked.source, close: picked.close };
      }),
    );
  }

  // A photo or file shared from another app (lib/share-in.ts), sent as the group opens.
  function sendShared(shared: SharedFile) {
    return sendPicked(isSharedPhoto(shared) ? 'photo' : 'file', () => readShared(shared), shared.al);
  }

  // Starts recording while the microphone is held. Letting go sends it; a minute sends it anyway.
  function startTalking() {
    holding.current = true;
    letGo.current = false;
    const started = recorder.start().then((ok) => {
      if (!ok) {
        onError(t('Erevos may not use the microphone. Allow it in the phone settings to send voice messages.'));
        return false;
      }
      if (!holding.current) {
        // Let go while the microphone was getting ready: too short to be meant.
        void recorder.stop().catch(() => undefined);
        if (!letGo.current) say(t('Hold to record, and let go to send.'));
        return false;
      }
      setTalking(true);
      countLongest(MAX_VOICE_MS);
      return true;
    });
    recording.current = started.catch((error) => {
      onError(t('Cannot record. {error}', { error: errorText(error) }));
      return false;
    });
  }

  function countLongest(ms: number) {
    longest.current = setTimeout(() => void stopTalking(), ms);
  }

  // Stops recording for a moment, or goes on: the pause does not count in the minute.
  function pauseTalking(on: boolean): boolean {
    if (!recorder.pause(on)) return false;
    if (longest.current) clearTimeout(longest.current);
    longest.current = null;
    if (!on) countLongest(Math.max(0, MAX_VOICE_MS - recorder.length()));
    return true;
  }

  // Stops recording and sends it, or, `cancel`led (slid away), lets it go. Under a second is
  // taken for a slip, and is let go too.
  async function stopTalking(cancel = false) {
    holding.current = false;
    letGo.current = cancel;
    if (longest.current) clearTimeout(longest.current);
    longest.current = null;
    const started = recording.current;
    recording.current = null;
    if (!started || !(await started)) return;
    setTalking(false);
    try {
      const recorded = await recorder.stop();
      if (cancel) {
        say(t('Recording cancelled.'));
        return;
      }
      if (!recorded || recorded.ms < MIN_VOICE_MS) {
        say(t('Hold to record, and let go to send.'));
        return;
      }
      // Kept while the guide is read, should it be: Cancel lets it go.
      if (!(await groupIpGate(id, groupsAt.hidden))) return;
      // To hear once, as asked from the panel: only this one (lib/see-once.ts).
      const once = hearOnce;
      setHearOnce(false);
      // One to hear once says no length: it goes as a sound file marked once, as in a contact's chat.
      await send('voice', bytesSource(recorded.audio), { name: 'voice', mime: voiceMime(recorded.audio), kind: 'file', ...(once ? { once: true as const } : {}) }, once ? undefined : recorded.ms);
    } catch (error) {
      onError(t('Not sent. {reason}', { reason: errorText(error) }));
    }
  }

  // A member's voice message to hear once, played: let go of here as it ends or stops.
  function heardOnce() {
    const tag = hearingOnce.current;
    hearingOnce.current = null;
    if (tag) void groupsAt.groups().then((groups) => groups.seeOnce(id, tag)).catch((error) => onError(errorText(error)));
  }

  // Plays a voice message, or stops it if it is the one playing: the ones right after it from the
  // same member follow, and go on once the group is left (lib/voice-now.ts), but for a hidden one's.
  async function playOn(file: FileRef) {
    const was = voiceOf(file);
    stopVoice();
    if (was) return;
    const run = voiceRun(
      shown,
      shown.findIndex((m) => m.file?.id === file.id),
      (m) => !!m.file && isVoice(m, m.file) && !m.file.once && !m.file.from,
      (a, b) => a.from === b.from,
    );
    const list = run.map((m) => ({ tag: m.file!.id, ms: m.ms ?? 0, load: () => readFile(m.file!) }));
    try {
      const here = await playRun({ chat: voiceChat, name: groupName, hidden: groupsAt.hidden }, list.length > 0 ? list : [{ tag: file.id, ms: 0, load: () => readFile(file) }]);
      if (!here) onError(t("This voice message's sound is gone."));
    } catch (error) {
      onError(t('Cannot play it. {error}', { error: errorText(error) }));
    }
  }

  // Plays one to hear once, or stops it, and any other as playOn does. One to hear once (`onceTag`) is
  // heard as it ends or is stopped.
  async function play(file: FileRef, onceTag?: string) {
    stopPlaying.current?.();
    if (!onceTag) return playOn(file);
    if (playing === file.id) return;
    try {
      const audio = await readFile(file);
      if (!audio) {
        onError(t("This voice message's sound is gone."));
        return;
      }
      setPlaying(file.id);
      setPlayed(0);
      if (onceTag) hearingOnce.current = onceTag;
      stopPlaying.current = playVoice(
        audio,
        (failed) => {
          stopPlaying.current = null;
          setPlaying((current) => (current === file.id ? null : current));
          // One the phone could not play was not heard: it stays, to try again.
          if (failed && onceTag && hearingOnce.current === onceTag) {
            hearingOnce.current = null;
            onError(t('This phone could not play it. It is still to hear once.'));
          }
          if (onceTag && hearingOnce.current === onceTag) heardOnce();
        },
        setPlayed,
      );
    } catch (error) {
      onError(t('Cannot play it. {error}', { error: errorText(error) }));
    }
  }

  // A photo, file or voice message tapped: taken from the relay if it is not here yet, otherwise
  // played, or shown on its own.
  function open(m: GroupMessage) {
    if (isGoing(m)) return;
    const file = fileOf(m);
    if (!file) return;
    // Ours to see or hear once is the members'.
    const voice = isVoice(m, file);
    if (file.once && m.from === '') {
      say(notYoursToSee(voice));
      return;
    }
    if (file.from) void take(file, voice);
    else if (voice) void play(file, file.once ? m.tag : undefined);
    else {
      viewingOnce.current = file.once ? m.tag : null;
      setViewing(file);
    }
  }

  // Closes the photo looked at; a member's to see once is let go of here.
  function closeViewing() {
    const tag = viewingOnce.current;
    viewingOnce.current = null;
    setViewing(null);
    if (tag) void groupsAt.groups().then((groups) => groups.seeOnce(id, tag)).catch((error) => onError(errorText(error)));
  }

  async function saveViewed(choose: boolean) {
    if (!viewing) return;
    try {
      const where = await saveFile(viewing, choose);
      if (!where) return;
      setViewing(null);
      say(t('Saved in {where}. There it is outside Erevos, not encrypted.', { where }));
    } catch (error) {
      setViewing(null);
      onError(t('Not saved. {error}', { error: errorText(error) }));
    }
  }

  // The photos shown: the latest photos and stickers in the thread, and the one looked at on its own.
  const photoFiles = shownOf(shown.flatMap((m) => (m.file ? [m.file] : [])));
  if (viewing?.kind === 'photo' && !photoFiles.some((file) => file.id === viewing.id)) photoFiles.push(viewing);
  const readPhotos = useShownPhotos(photoFiles, (error) => onError(t('Cannot show the photo. {error}', { error: errorText(error) })));
  // Those on their way show as they were picked, and once they went until they are read from here.
  const photos = useGoingPhotos(takes, goes, readPhotos);

  const voice: VoiceControl = { recording: talking, start: startTalking, stop: (cancel) => void stopTalking(cancel), pause: recorder.canPause() ? pauseTalking : undefined };

  // What "+" opens under the bar: photos and files, then what `more` adds. A group has no ways to
  // send but now, so no rows under them.
  const tiles: ComposerTile[] = [{ key: 'photo', title: t('Photo'), icon: 'photo', onPress: () => sendPhoto('photos') }];
  if (CAN_TAKE_PHOTOS) tiles.push({ key: 'camera', title: t('Camera'), icon: 'camera', onPress: () => sendPhoto('camera') });
  tiles.push(
    { key: 'hidden-photo', title: t('Hidden photo'), icon: 'photo', onPress: () => sendPhoto('photos', true) },
    { key: 'once-photo', title: t('Photo to see once'), icon: 'photo', onPress: () => sendPhoto('photos', true, true) },
    ...(CAN_TAKE_PHOTOS ? [{ key: 'once-camera', title: t('Camera, to see once'), icon: 'camera' as const, onPress: () => sendPhoto('camera', true, true) }] : []),
    {
      key: 'once-voice',
      title: hearOnce ? t('Voice to hear once · on') : t('Voice to hear once'),
      icon: 'talkie',
      onPress: () =>
        afterSheet(() => {
          const next = !hearOnce;
          setHearOnce(next);
          say(next ? t('Your next voice message goes to be heard once. Hold the microphone to record it.') : t('Voice messages go as usual again.'));
        }),
    },
    { key: 'file', title: t('File'), icon: 'file', onPress: sendPickedFile },
    ...(CAN_SCAN ? [{ key: 'scan', title: t('Scan a paper'), icon: 'file' as const, onPress: sendScan }] : []),
    { key: 'sketch', title: t('Sketch'), icon: 'sketch', onPress: () => afterSheet(() => setSketching(true)) },
    ...(more?.(afterSheet) ?? []),
  );
  const panel: ReactNode = (
    <ComposerPanel
      tiles={tiles}
      quality={{ value: quality, onChange: chooseQuality }}
      foot={t('A file goes as it is, up to {most} MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.', { most: fileMost / 1_000_000 })}
    />
  );

  const sheets: ReactNode = (
    <>
      <FileViewer file={viewing} uri={viewing ? photos[viewing.id] : undefined} onSave={(choose) => void saveViewed(choose)} onOpen={viewing ? () => openRefWith(viewing) : undefined} onClose={closeViewing} once={!!viewing?.once} />
      {photosSheet.sheet}
      {paperScan.sheet}
      <SketchSheet visible={sketching} onClose={() => setSketching(false)} onSend={sendSketch} />
    </>
  );

  /** Photos sent together, in a grid (components/album-grid.tsx): each opens, or, while messages are chosen, is chosen, with a tap. */
  function album(list: GroupMessage[], isChosen: ((m: GroupMessage) => boolean) | undefined, choose: ((m: GroupMessage) => void) | undefined, hold: (m: GroupMessage) => void): ReactNode {
    return (
      <AlbumGrid
        photos={list.map((m) => {
          const file = fileOf(m);
          return { key: m.tag, file, uri: file ? photos[file.id] : undefined, taking: file ? taking[file.id] : undefined, goes: isGoing(m) ? m.tag : undefined, ...(isChosen ? { chosen: isChosen(m) } : {}) };
        })}
        onOpen={(i) => (choose ? choose(list[i]) : open(list[i]))}
        onHold={(i) => (choose ? choose(list[i]) : hold(list[i]))}
      />
    );
  }

  /** A message's photo, file or voice message, tappable, or null when it has none. `onLongPress` is the bubble's. */
  function content(m: GroupMessage, ink: StyleProp<TextStyle>, onLongPress?: () => void): ReactNode {
    const file = fileOf(m);
    if (!file) return m.seenOnce ? <Text style={[ink, { fontStyle: 'italic' }]}>{onceLine(m.from === '', true, !!m.onceVoice || m.ms !== undefined)}</Text> : null;
    const voice = isVoice(m, file);
    // To hear once: no length, nothing of what it says, until it plays (lib/see-once.ts).
    const once = voice && isHearOnce(file);
    const coming = comingText(file, taking[file.id]);
    return (
      <Pressable onPress={() => open(m)} onLongPress={onLongPress} accessibilityRole="button" accessibilityHint={voice ? t('Tap to play') : t('Tap to open')}>
        {voice ? (
          <View style={{ gap: 2 }}>
            <Text style={ink}>
              {playing === file.id || voiceOf(file)
                ? once
                  ? `■  ${t('Playing it once…')}`
                  : `■  ${t('Playing, {time}', { time: voiceDuration(Math.max(0, (m.ms ?? 0) - (voiceOf(file)?.played ?? played))) })}`
                : once
                  ? `▶  ${onceLine(m.from === '', false, true)}`
                  : `▶  ${t('Voice message, {time}', { time: voiceDuration(m.ms!) })}`}
            </Text>
            {coming ? <Text style={[ink, { fontSize: 13, opacity: 0.8 }]}>{coming}</Text> : null}
          </View>
        ) : file.sticker ? (
          <PhotoSticker uri={photos[file.id]} status={coming} id={file.id} />
        ) : (
          <Attachment file={file} uri={photos[file.id]} state={taking[file.id]} goes={isGoing(m) ? m.tag : undefined} ink={ink} mine={m.from === ''} />
        )}
      </Pressable>
    );
  }

  return { goesHere, isGoing, panel, attaching, setAttaching, voice, said, sheets, content, album, sendShared };
}
