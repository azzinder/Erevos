// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { confirm } from '../lib/alert';
import { bytesSource, keepFile, MAX_FILE, type Source } from '../lib/attachments';
import { playVoice, useVoiceRecorder } from '../lib/audio';
import { CAN_COPY, copyText } from '../lib/clipboard';
import { sameDay } from '../lib/day-mark';
import { plural, t } from '../lib/i18n';
import { laterLabel } from '../lib/later';
import { addBox, armReminders, changeDrawing, changeWords, deleteNote, fromBin, lockNote, versionsOf, isDue, isWaiting, makeFolder, moveNote, setApart, myNotes, noteFolders, notesForm, notesLook, onNotesChanged, remindAt, renameFolder, seenReminders, setCard, setNotesForm, setNotesLook, tickBox, toBin, writeNote, type Note, type NoteColor, type NotesAt, type NoteVersion } from '../lib/myself';
import { everyWords } from '../lib/repeat-words';
import { appShown, onAppShown, onPlaceAppShown, placeAppShown } from '../lib/receiver';
import { CAN_TAKE_PHOTOS, NoCameraError, pickPhoto, type PhotoQuality } from '../lib/pick-photo';
import { pickSource, TooLargeError } from '../lib/pick-file';
import { loadPhotoQuality, savePhotoQuality } from '../lib/photo-quality';
import { saveBytes, saveFile } from '../lib/save-file';
import { bringNotesFile, notesFile } from '../lib/notes-files';
import { MAX_NOTES_FILE, NotesStopped } from '../lib/joplin';
import { DRAW_H, drawingName, drawingSvg, unpackDrawing } from '../lib/drawing';
import type { Stroke } from '../lib/sketch';
import { svgImage } from '../lib/sticker-image';
import { lockWords, openWords, sealAgain, type NotePin } from '../lib/note-pin';
import { canShowHome, homeTaken, noteOnHome, putOnHome, takeOffHome } from '../lib/note-widget';
import { baseOf } from '../lib/note-merge';
import { cardWords } from '../lib/note-card';
import { noteHas, toggleCheck } from '../lib/note-text';
import { MAX_VOICE_MS, MIN_VOICE_MS, voiceDuration } from '../lib/voice';
import { cleanFileName, cleanMime, mimeOf, type FileKind, type FileMeta, type FileRef } from '../lock/attachment-files';
import { folderName, MAX_FOLDER_NAME, MAX_NOTE_TEXT, MAX_NOTES, NoteChangedError, TooManyApartError } from '../lock/myself-data';
import { loadClip, saveClip } from '../lock/voice-clips';
import { radius, space, withAlpha, type Colors } from '../theme/colors';
import { bubbleStyles, THREAD_FLAT } from '../theme/bubbles';
import { useStyles, useTheme } from '../theme/context';
import type { ChatLook } from '../theme/chat-theme';
import type { Look } from '../theme/look';

import { spaceAgendaChats, spaceWaiting, type AgendaChats } from '../lib/agenda-chats';
import { handAppointment } from '../lib/appointment';
import { CONTACT_PREFIX } from '../lib/calls';
import { Agenda } from './agenda';
import { ChatLookSheet } from './chat-look';
import { Segments } from './segments';
import { DayMark, InThread } from './chat-thread-lines';
import { MessageList, type MessageListHandle } from './message-list';
import { oursCame } from '../lib/message-list';
import { justSent, networkKey, networkRows, type NetworkRow } from '../lib/network-rows';
import { wordsToSend } from '../lib/link-clean';
import { useListRise } from './rise';
import { useThreadView } from './thread-row';
import { Attachment, FileViewer, openRefWith, shownOf, useShownPhotos } from './attachment';
import { ComposerPanel, DraftComposer, IconButton, useDraft, type ComposerTile, type SendWay, type VoiceControl } from './composer';
import { useGlassBlur } from './glass';
import { GlassUnder, useGlassGround } from './glass-blur';
import { BackIcon, BellIcon, CloseIcon, ContrastIcon, DownloadIcon, FolderIcon, MoreIcon, PinIcon, SearchIcon, TrashIcon } from './icons';
import { KeyboardPaddedView } from './keyboard';
import { LaterPicker } from './later-picker';
import { MyselfFace } from './myself-face';
import { DrawingSheet, DrawnPage } from './drawing-sheet';
import { CardsIcon, hasPage, HomeAsk, NoteBin, NoteCards, NoteMenu, NotePage, RowsIcon, type CardActs, type NoteAction, type NoteCardsHandle } from './note-cards';
import { NoteEditor, NoteText, type NoteEdit } from './note-text';
import { PasswordSheet } from './PasswordSheet';
import { Timeline, type TimelinePlace } from './timeline';
import { Button, Chip, Input, Row, Sheet, Text } from './ui';
import { offerUndo, UndoBar } from './undo-bar';
import { plainError } from '../lib/error-text';

// Chat with myself: notes, photos, files and voice messages that go to no one, kept encrypted in
// the space, or in a hidden place, on this phone only (lib/myself.ts, lock/myself-data.ts), and
// reminders. A note can remind at a time: chosen under "+", or by holding the send arrow, before it
// is written, or from its menu after. Its row is always at the top of the chats (app/index.tsx, and
// a hidden place's in app/chat.tsx), and Remind me beside New chat writes a reminder without opening it.
// Notes can go in folders, one each at most: above the notes, All and a tab for each folder; what is
// written while a folder is chosen goes into it, and a note's menu moves it. Held, a folder's tab
// renames or deletes it, its notes staying, in no folder.
// A note's words can be changed after (#231), and then say so beside their time; a note can be laid
// out with boxes to tick, items and headings (components/note-text.tsx), written in a sheet of its
// own (+ → List, or Edit in its menu). The magnifier finds notes by their words, in every folder;
// the home screen's search finds them too, and opens the chat at the one tapped (`show`).
// The notes show as cards (#314, components/note-cards.tsx) or, as they did before, as a chat: the
// button beside the magnifier turns one into the other, kept on this device (lib/myself.ts notesForm).
// A note deleted waits 30 days in the Trash, under ⋯; an event, in the Agenda, is deleted at once.

// A note's id, its row's key, and one just written, for the one message list (components/message-list.tsx).
// The open space's chats, for an appointment proposed from the Agenda: its chat opens with it.
const OPEN_CHATS: AgendaChats = {
  list: spaceAgendaChats,
  waiting: spaceWaiting,
  open: (to) => router.push(to.startsWith('group:') ? `/group?id=${to.slice('group:'.length)}` : `/chat?contact=${to.slice(CONTACT_PREFIX.length)}`),
  propose(to, draft) {
    handAppointment(to, draft);
    OPEN_CHATS.open(to);
  },
};
const NONE_MISSED: ReadonlySet<string> = new Set();
const NO_NOTES: Note[] = [];
const noteId = (note: Note) => note.id;
const keyOfRow = (row: { key: string }) => row.key;
const freshRow = (row: NetworkRow<Note>) => justSent(true, row.message.at, Date.now());
// Few notes stay at the top of the list, which is drawn from its end up.
const FROM_TOP = { flexGrow: 1, justifyContent: 'flex-end' } as const;
const errorText = (error: unknown) => plainError(error);
const pad = (n: number) => String(n).padStart(2, '0');
const clock = (at: number) => {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** A note in one line, for its menu. */
function noteLine(note: Note): string {
  if (note.pin) return t('Locked note');
  if (note.text) {
    const words = cardWords(note.text);
    return words.title || words.body.split('\n')[0] || words.checks[0]?.text || note.text.split('\n')[0];
  }
  if (note.voice) return t('Voice message');
  if (note.d) return t('Drawing');
  return note.file?.name ?? '';
}

/** How wide a drawing shows in its note. */
const DRAWING_SHOWN = 220;

/** A drawing kept in a note (#231 phase Δ), as it shows there: read once for each drawing. */
function NoteDrawing({ d }: { d: string }) {
  const strokes = useMemo(() => unpackDrawing(d), [d]);
  if (!strokes) return <Text tone="muted">{t('This drawing cannot be shown.')}</Text>;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={t('Drawing')} style={{ borderRadius: radius.md, overflow: 'hidden', marginBottom: space.xs }}>
      <DrawnPage strokes={strokes} shown={DRAWING_SHOWN} />
    </View>
  );
}

/** Back to the screen before, or home when the chat was opened first (from a reminder's notice). */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

type Picked = { name: string; mime: string; source: Source; w?: number; h?: number; close?: () => void };

/** The press of the quick note widget taken last (`write`): drawn again, the chat does not take it again. */
let written = '';

/**
 * Chat with myself, the open space's (app/myself.tsx), or a hidden place's, `at`, within its chats
 * (app/chat.tsx), which goes back with `onBack` and is already clear of the keyboard. Its own look,
 * and how to keep a new one, goes to `onLook`, for the screen that draws the chat in it. With
 * `write`, a press of the quick note widget, a new note is being written as it opens, once for each.
 */
export function MyselfChat({ at, onBack, onLook, show: asked, agenda = false, write, chats = OPEN_CHATS }: { /** Opens at the Agenda. */ agenda?: boolean; at?: NotesAt; onBack?: () => void; onLook: (chat: ChatLook | null) => void; show?: string; write?: string; chats?: AgendaChats }) {
  const styles = useStyles(makeStyles);
  const where = useRef(at);
  where.current = at;
  const { colors, look } = useTheme();
  const b = useMemo(() => bubbleStyles(look.bubbles, colors, look.textSize, look.chatView), [look.bubbles, colors, look.textSize, look.chatView]);
  // A Thread (12-12): no bubbles; the time, a line and a dot at the left (components/thread-row.tsx).
  const thread = useThreadView();
  const barBlur = useGlassBlur();
  // The phone's own blur under the bar (#165), and its lighter glass over it.
  const barGround = useGlassGround();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [notes, setNotes] = useState<Note[] | null>(null);
  // The notes, or the Agenda (components/agenda.tsx), where those that are events show; the notes of
  // which it tells as missed: what came unseen before this opened, which marks it as seen.
  const [part, setPart] = useState<'notes' | 'timeline' | 'agenda'>(agenda ? 'agenda' : 'notes');
  // Where the Timeline (components/timeline.tsx) was left, for as long as this chat is open.
  const timelineAt = useRef<TimelinePlace | null>(null);
  const [missed, setMissed] = useState<ReadonlySet<string>>(NONE_MISSED);
  const [show, setShow] = useState(asked);
  useEffect(() => setShow(asked), [asked]);
  const partChosen = useRef(agenda);
  // The chat's own look (theme/look.ts), and whether its choices show.
  const [ownLook, setOwnLook] = useState<Look | null>(null);
  const [styling, setStyling] = useState(false);
  const { draft } = useDraft(() => '');
  const [said, setSaid] = useState('');
  const [failed, setFailed] = useState(false);
  const [attaching, setAttaching] = useState(false);
  // Choosing when the next note reminds, under "+", and when it does once chosen.
  const [choosing, setChoosing] = useState(false);
  const [nextDue, setNextDue] = useState<number | null>(null);
  // A kept note whose reminder is being chosen, in a sheet.
  const [remindFor, setRemindFor] = useState<Note | null>(null);
  const [menuFor, setMenuFor] = useState<Note | null>(null);
  // Cards or a chat; null until read, so neither shows in the other's place for a moment.
  const [form, setForm] = useState<'cards' | 'chat' | null>(null);
  const cardsRef = useRef<NoteCardsHandle>(null);
  // The note open on its own page, what ⋯ holds, and the Trash.
  const [pageFor, setPageFor] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [binShown, setBinShown] = useState(false);
  // The note asked to be put on the phone's home screen, and the one that is there.
  const [homeFor, setHomeFor] = useState<Note | null>(null);
  const [onHome, setOnHome] = useState<string | null>(null);
  useEffect(() => {
    if (!menuFor || at) return;
    let live = true;
    void noteOnHome().then((id) => live && setOnHome(id), () => undefined);
    return () => {
      live = false;
    };
  }, [menuFor]);
  // The folders, and the one shown (null: all the notes); a note written goes into the one shown.
  const [folders, setFolders] = useState<string[]>([]);
  const [folder, setFolder] = useState<string | null>(null);
  const folderNow = useRef<string | null>(null);
  folderNow.current = folder;
  // Naming a folder: a new one (`from` null), for a note to go into (`note`), or one renamed.
  const [naming, setNaming] = useState<{ from: string | null; name: string; note?: Note } | null>(null);
  // A note whose folder is being chosen, and a folder whose choices show.
  const [moving, setMoving] = useState<Note | null>(null);
  const [folderMenu, setFolderMenu] = useState<string | null>(null);
  const [viewing, setViewing] = useState<FileRef | null>(null);
  // A note being written or changed in its sheet (#231).
  const [editing, setEditing] = useState<NoteEdit | null>(null);
  // Asked for a new note (the widget's, erevos://myself?write=1): an empty one opens, in no folder;
  // over one being written already, that one stays as it is.
  useEffect(() => {
    if (!write || write === written) return;
    written = write;
    setFolder(null);
    setPart('notes');
    partChosen.current = true;
    setEditing((was) => was ?? { id: null, text: '' });
  }, [write]);
  // A drawing being made (`note` null) or drawn on again (#231 phase Δ), and what it opened with.
  const [drawingFor, setDrawingFor] = useState<{ note: Note | null; from: Stroke[] | null } | null>(null);
  // The search in the chat, and what it looks for; a note shown lit for a moment (one the home screen's search found).
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [lit, setLit] = useState<string | null>(null);
  // Notes out to a Joplin or Markdown file, and in from one (lib/notes-files.ts), while it is made or read.
  const [filing, setFiling] = useState(false);
  const [filingBusy, setFilingBusy] = useState(false);
  // A file of notes coming in: how far (0 to 1), and the stop its Cancel presses; leaving the chat stops it too.
  const [bringing, setBringing] = useState<number | null>(null);
  const stopBringing = useRef<AbortController | null>(null);
  useEffect(() => () => stopBringing.current?.abort(), []);
  // A note locked with a PIN of its own (#231): one to lock, one asking its PIN (to read it, or to
  // take the PIN off), and one opened, with the key its PIN made, held only while it shows.
  const [locking, setLocking] = useState<Note | null>(null);
  const [asking, setAsking] = useState<{ note: Note; off: boolean } | null>(null);
  const [opened, setOpened] = useState<{ id: string; text: string; key: Uint8Array; pin: NotePin } | null>(null);
  // A note's earlier versions on this device, and the one looked at.
  const [versions, setVersions] = useState<{ note: Note; list: NoteVersion[] } | null>(null);
  const [version, setVersion] = useState<NoteVersion | null>(null);
  // A note whose words two devices changed differently: the two versions side by side; null for one no longer kept here.
  // `apart`: the two were too many changes to join, and the other is the note before this one (lock/myself-data.ts).
  const [comparing, setComparing] = useState<{ note: Note; ours: string | null; theirs: string | null; apart: boolean } | null>(null);
  const [quality, setQuality] = useState<PhotoQuality>(90);
  const [playing, setPlaying] = useState<string | null>(null);
  const [played, setPlayed] = useState(0);
  const stopPlaying = useRef<(() => void) | null>(null);
  const [now, setNow] = useState(Date.now());
  // The notes (components/message-list.tsx): only what is near the screen is drawn, from the newest up.
  const listRef = useRef<MessageListHandle>(null);

  const say = (text: string, error = false) => {
    setSaid(text);
    setFailed(error);
  };

  // The notes, read again whenever they change; reminders still to come are asked of the phone
  // again, as after a backup was put back.
  useEffect(() => {
    let live = true;
    const load = () =>
      myNotes(where.current).then(
        (list) => {
          if (!live) return;
          const came = list.filter((note) => isDue(note));
          if (came.length > 0) setMissed((was) => new Set([...was, ...came.map((note) => note.id)]));
          // Opened for a reminder of an event, or at one the search found: the Agenda.
          if (!partChosen.current) {
            partChosen.current = true;
            if (asked ? list.some((note) => note.id === asked && note.ev) : came.length > 0 && came.every((note) => note.ev)) setPart('agenda');
          }
          setNotes(list);
          if (where.current?.arm !== false) armReminders(list);
        },
        (error) => live && say(t('Cannot read your notes. {error}', { error: errorText(error) }), true),
      );
    const loadLook = () => notesLook(where.current).then((look) => live && setOwnLook(look), () => undefined);
    // A folder no longer there (deleted, or renamed on another device) leaves All shown.
    const loadFolders = () =>
      noteFolders(where.current).then(
        (list) => {
          if (!live) return;
          setFolders(list);
          setFolder((shown) => (shown !== null && !list.includes(shown) ? null : shown));
        },
        () => undefined,
      );
    void notesForm(where.current).then((kept) => live && setForm(kept), () => live && setForm('cards'));
    void load();
    void loadLook();
    void loadFolders();
    const off = onNotesChanged(() => {
      void load();
      void loadLook();
      void loadFolders();
    });
    return () => {
      live = false;
      off();
    };
  }, []);

  // The chat's own look, told to the screen that draws it, until the chat closes.
  const lookChat = useMemo<ChatLook>(() => ({ look: ownLook, save: (look) => setNotesLook(look, where.current) }), [ownLook]);
  useEffect(() => onLook(lookChat), [onLook, lookChat]);
  useEffect(() => () => onLook(null), [onLook]);

  useEffect(() => {
    loadPhotoQuality().then(setQuality, () => undefined);
  }, []);

  // A reminder that comes while the chat shows, with Erevos on the screen, is seen here, its notice
  // with it; the next one's time is waited for. Back on the screen, what came meanwhile is seen.
  const [shown, setShown] = useState(at ? placeAppShown : appShown);
  useEffect(() => (where.current ? onPlaceAppShown : onAppShown)(setShown), []);
  // A locked note that shows locks again as Erevos leaves the screen: its key is let go.
  useEffect(() => {
    if (shown && focused) return;
    showOpened(null);
    // Its words being changed go too, unsaved: shown again, they would be read with no PIN.
    setEditing((was) => (was?.sealed ? null : was));
  }, [shown, focused]);
  useEffect(() => {
    if (!notes) return;
    if (focused && shown) void seenReminders(notes, now, where.current).catch(() => undefined);
    const next = notes.filter((note) => isWaiting(note, now)).map((note) => note.due!);
    if (next.length === 0) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(Math.min(...next) - Date.now() + 500, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [notes, now, focused, shown]);

  useEffect(() => () => stopPlaying.current?.(), []);

  // A note the home screen's search found: All shown, the chat at it, lit for a few seconds.
  const shownOnce = useRef<string | null>(null);
  useEffect(() => {
    if (!show || !notes || form === null || shownOnce.current === show) return;
    const found = notes.find((note) => note.id === show && !note.ev);
    if (!found) return;
    shownOnce.current = show;
    // The folder shown stays when the note is in it, as one tapped in the Timeline may be.
    setFolder((shown) => (shown !== null && notes.some((note) => note.id === show && note.folder === shown) ? shown : null));
    setSearching(false);
    setLit(show);
    // Once All's list is drawn anew (it is keyed by what it shows); the times run on, whatever else changes meanwhile.
    setTimeout(() => {
      void listRef.current?.toKey(networkKey(show));
      cardsRef.current?.toNote(show);
    }, 350);
    // As cards, one with words or a drawing opens on its page.
    if (form === 'cards' && hasPage(found)) setPageFor(show);
    setTimeout(() => setLit((was) => (was === show ? null : was)), 4000);
  }, [show, notes, form]);

  // A note written goes into the folder shown; a search open closes, so it shows whatever its words.
  const inFolder = () => {
    setSearching(false);
    setQuery('');
    return folderNow.current ? { folder: folderNow.current } : {};
  };

  async function send() {
    const text = wordsToSend(draft.text().trim());
    if (!text) return;
    // Emptied at once, so a second press keeps nothing twice; not kept, the words go back.
    draft.set('');
    try {
      await writeNote({ text: text.slice(0, MAX_NOTE_TEXT), ...(nextDue !== null ? { due: nextDue } : {}), ...inFolder() }, where.current);
      setNextDue(null);
      say(nextDue !== null ? t('Reminds you on {when}.', { when: laterLabel(nextDue) }) : '');
    } catch (error) {
      if (!draft.text().trim()) draft.set(text);
      say(t('Not kept. {reason}', { reason: errorText(error) }), true);
    }
  }

  // A photo or file, kept here in chunks sealed with its own key, as a chat keeps what it sent.
  async function keepPicked(kind: FileKind, get: () => Promise<Picked | null>) {
    let picked: Picked | null;
    try {
      picked = await get();
    } catch (error) {
      say(
        error instanceof TooLargeError
          ? t('Not kept. Files can be {most} MB at most.', { most: MAX_FILE / 1_000_000 })
          : error instanceof NoCameraError
            ? error.message
            : t('Cannot open it. {error}', { error: errorText(error) }),
        true,
      );
      return;
    }
    if (!picked) return;
    const meta: Omit<FileMeta, 'size'> = { name: picked.name, mime: picked.mime, kind, ...(picked.w && picked.h ? { w: picked.w, h: picked.h } : {}) };
    try {
      if (picked.source.size > MAX_FILE) throw new TooLargeError();
      const file = await keepFile(picked.source, meta, (done, count) => {
        if (count > 1) {
          const percent = Math.floor((done / count) * 100);
          say(kind === 'photo' ? t('Encrypting the photo, {percent}%', { percent }) : t('Encrypting the file, {percent}%', { percent }));
        }
      });
      const text = draft.text().trim().slice(0, MAX_NOTE_TEXT);
      await writeNote({ text, file, ...(nextDue !== null ? { due: nextDue } : {}), ...inFolder() }, where.current);
      draft.set('');
      setNextDue(null);
      say('');
    } catch (error) {
      say(error instanceof TooLargeError ? t('Not kept. Files can be {most} MB at most.', { most: MAX_FILE / 1_000_000 }) : t('Not kept. {reason}', { reason: errorText(error) }), true);
    } finally {
      picked.close?.();
    }
  }

  // What is picked under "+" opens once the panel has closed.
  function afterPanel(then: () => void) {
    setAttaching(false);
    setChoosing(false);
    then();
  }

  function keepPhoto(from: 'photos' | 'camera') {
    afterPanel(
      () =>
        void keepPicked('photo', async () => {
          const photo = await pickPhoto(from, quality);
          return photo && { name: photo.name, mime: photo.mime, source: bytesSource(photo.bytes), w: photo.w, h: photo.h };
        }),
    );
  }

  function keepFilePicked() {
    afterPanel(
      () =>
        void keepPicked('file', async () => {
          const picked = await pickSource(MAX_FILE, true);
          if (!picked) return null;
          const name = cleanFileName(picked.name);
          const mime = cleanMime(picked.mime);
          return { name, mime: mime === 'application/octet-stream' ? mimeOf(name) : mime, source: picked.source, close: picked.close };
        }),
    );
  }

  // The microphone: held, it records; let go, the voice message is kept as a note.
  const recorder = useVoiceRecorder();
  const [talking, setTalking] = useState(false);
  const holding = useRef(false);
  const recording = useRef<Promise<boolean> | null>(null);
  const longest = useRef<ReturnType<typeof setTimeout> | null>(null);

  function startTalking() {
    holding.current = true;
    const started = recorder.start().then((ok) => {
      if (!ok) {
        say(t('Erevos may not use the microphone. Allow it in the phone settings to send voice messages.'), true);
        return false;
      }
      if (!holding.current) {
        void recorder.stop().catch(() => undefined);
        say(t('Hold to record, and let go to send.'));
        return false;
      }
      setTalking(true);
      longest.current = setTimeout(() => void stopTalking(), MAX_VOICE_MS);
      return true;
    });
    recording.current = started.catch((error) => {
      say(t('Cannot record. {error}', { error: errorText(error) }), true);
      return false;
    });
  }

  async function stopTalking(cancel = false) {
    holding.current = false;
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
      const voice = await saveClip(recorded.audio, recorded.ms);
      await writeNote({ text: '', voice, ...(nextDue !== null ? { due: nextDue } : {}), ...inFolder() }, where.current);
      setNextDue(null);
      say('');
    } catch (error) {
      say(t('Not kept. {reason}', { reason: errorText(error) }), true);
    }
  }

  const voice: VoiceControl = { recording: talking, start: startTalking, stop: (cancel) => void stopTalking(cancel) };

  // Plays a voice message, or stops it if it is the one playing.
  async function play(note: Note) {
    if (!note.voice) return;
    stopPlaying.current?.();
    if (playing === note.id) return;
    try {
      const audio = await loadClip(note.voice);
      if (!audio) {
        say(t("This voice message's sound is gone."), true);
        return;
      }
      setPlaying(note.id);
      setPlayed(0);
      stopPlaying.current = playVoice(
        audio,
        () => {
          stopPlaying.current = null;
          setPlaying((current) => (current === note.id ? null : current));
        },
        setPlayed,
      );
    } catch (error) {
      say(t('Cannot play it. {error}', { error: errorText(error) }), true);
    }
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
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  async function setReminder(note: Note, due: number | null) {
    setRemindFor(null);
    try {
      await remindAt(note.id, due, where.current);
      say(due === null ? t('No reminder.') : t('Reminds you on {when}.', { when: laterLabel(due) }));
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  /** Opens a drawing to draw on again; one that cannot be read says so. */
  function drawAgain(note: Note) {
    const from = note.d ? unpackDrawing(note.d) : null;
    if (!from) {
      say(t('This drawing cannot be shown.'), true);
      return;
    }
    setDrawingFor({ note, from });
  }

  /** Keeps a drawing: a new note, or the one drawn on again, only as it was when opened. Throws to the sheet, which says why. */
  async function keepDrawing(d: string) {
    const now = drawingFor;
    if (!now) return;
    if (now.note) {
      let kept: Note | null;
      try {
        kept = await changeDrawing(now.note.id, d, now.note.d ?? '', where.current);
      } catch (error) {
        if (!(error instanceof NoteChangedError)) throw error;
        // Changed meanwhile, on another device: this one stays as a drawing of its own, nothing lost.
        await writeNote({ text: now.note.text, d, ...(now.note.folder ? { folder: now.note.folder } : {}) }, where.current);
        say(t('The drawing changed meanwhile on another device: yours is kept as a new note beside it.'));
        setDrawingFor(null);
        return;
      }
      if (!kept) {
        // Deleted meanwhile, on another device: what was drawn is kept as a new note, nothing lost.
        await writeNote({ text: now.note.text, d, ...(now.note.folder ? { folder: now.note.folder } : {}) }, where.current);
        say(t('The note was deleted meanwhile on another device: your drawing is kept as a new note.'));
      }
    } else {
      await writeNote({ text: '', d, ...(nextDue !== null ? { due: nextDue } : {}), ...inFolder() }, where.current);
      setNextDue(null);
    }
    setDrawingFor(null);
  }

  /** Saves a drawing as a picture (PNG), where the owner picks: out there it is not encrypted. */
  async function saveDrawing(note: Note) {
    const strokes = note.d ? unpackDrawing(note.d) : null;
    if (!strokes) return;
    try {
      const png = await svgImage(drawingSvg(strokes, true), DRAW_H);
      if (!png) {
        say(t('The drawing could not be made into a picture. Try again.'), true);
        return;
      }
      const saved = await saveBytes(drawingName(note.at, 'png'), 'image/png', png, true);
      if (saved) say(t('Saved in {where}. There it is outside Erevos, not encrypted.', { where: saved }));
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  // An event is deleted for good, asked first; a note goes to the Trash, and comes back from it or with Undo.
  async function remove(note: Note) {
    if (note.ev && !(await confirm(t('Delete this note?'), t('It is deleted from this phone, with what it holds, and cannot be brought back.'), t('Delete')))) return;
    try {
      if (note.ev) {
        await deleteNote(note.id, where.current);
        return;
      }
      await toBin(note.id, where.current);
      setPageFor((was) => (was === note.id ? null : was));
      const place = where.current;
      // The bar can show on the next screen too: a hidden place's note says it here only.
      if (place) say(t('In the Trash'));
      else offerUndo({ text: t('In the Trash'), undo: () => fromBin(note.id) });
    } catch (error) {
      say(t('Not deleted. {reason}', { reason: errorText(error) }), true);
    }
  }

  async function setPinned(note: Note, pinned: boolean) {
    try {
      await setCard(note.id, { pinned }, where.current);
      if (pinned) cardsRef.current?.toTop();
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  async function setColor(note: Note, color: NoteColor | null) {
    // Shown at once, and as it is kept should it not be.
    setNotes((was) => was && was.map((n) => (n.id === note.id ? { ...n, c: color ?? undefined } : n)));
    try {
      await setCard(note.id, { color }, where.current);
    } catch (error) {
      void myNotes(where.current).then(setNotes, () => undefined);
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  async function addItem(note: Note, words: string): Promise<boolean> {
    try {
      const kept = await addBox(note.id, words, where.current);
      if (!kept) say(t('The note is full.'), true);
      return kept !== null;
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
      return false;
    }
  }

  // A note on the phone's home screen (lib/note-widget.ts), its owner told first what it means.
  async function toHome(note: Note) {
    setHomeFor(null);
    try {
      const how = await putOnHome(note);
      if (how === 'no') say(t("Your home screen does not take it from here. Add Erevos's widget “Note or list” from the phone's widgets first, then try again."), true);
      else {
        setOnHome(note.id);
        say(how === 'shown' ? t('On your home screen now.') : '');
      }
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  async function offHome() {
    try {
      await takeOffHome();
      setOnHome(null);
      say(t('Off your home screen.'));
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  function turnForm() {
    const next = form === 'chat' ? 'cards' : 'chat';
    setForm(next);
    void setNotesForm(next, where.current).catch((error) => say(t('Not saved. {error}', { error: errorText(error) }), true));
  }

  async function moveTo(note: Note, name: string | null) {
    setMoving(null);
    if ((note.folder ?? null) === name) return;
    try {
      await moveNote(note.id, name, where.current);
      say(name ? t('In “{folder}” now.', { folder: name }) : t('In no folder now.'));
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  /** Sets a note apart at the top of its year in the Timeline, or no longer; a year with its most says so. */
  async function apart(note: Note, on: boolean) {
    const year = new Date(note.at).getFullYear();
    try {
      await setApart(note.id, on, where.current);
      say(on ? t('At the top of {year} in the Timeline.', { year }) : t('No longer at the top of {year}.', { year }));
    } catch (error) {
      say(error instanceof TooManyApartError ? error.message : t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  // A new folder, shown at once, or with the note it was made for in it; or a folder renamed.
  async function saveFolder() {
    const what = naming;
    if (!what || !folderName(what.name)) return;
    setNaming(null);
    try {
      if (what.from !== null) {
        const from = what.from;
        const name = folderName(what.name);
        await renameFolder(from, name, where.current);
        setFolders((was) => [...new Set(was.map((f) => (f === from ? name : f)))]);
        setFolder((shown) => (shown === from ? name : shown));
        return;
      }
      const made = await makeFolder(what.name, where.current);
      if (!made) return;
      setFolders((was) => (was.includes(made) ? was : [...was, made]));
      if (what.note) await moveTo(what.note, made);
      else setFolder(made);
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  async function deleteFolder(name: string) {
    setFolderMenu(null);
    if (!(await confirm(t('Delete the folder “{name}”?', { name }), t('Its notes stay in Chat with myself, in no folder.'), t('Delete')))) return;
    try {
      await renameFolder(name, null, where.current);
      setFolders((was) => was.filter((f) => f !== name));
      setFolder((shown) => (shown === name ? null : shown));
    } catch (error) {
      say(t('Not deleted. {reason}', { reason: errorText(error) }), true);
    }
  }

  // A note written in its sheet, into the folder shown, or a note's words changed.
  async function saveEdit(edit: NoteEdit, text: string) {
    setEditing(null);
    try {
      if (edit.id === null) {
        await writeNote({ text: text.slice(0, MAX_NOTE_TEXT), ...(nextDue !== null ? { due: nextDue } : {}), ...inFolder() }, where.current);
        setNextDue(null);
        say('');
      } else if (edit.sealed) {
        // A locked note's words, sealed again with the key its PIN made, only on the lock it was opened from.
        await sealing.current;
        const now = openedNow.current;
        if (!now || now.id !== edit.id) throw new NoteChangedError();
        const changed = await lockNote(edit.id, sealAgain(now.pin, now.key, text), '', true, { pin: now.pin }, where.current);
        if (changed?.pin) showOpened({ ...now, text, pin: changed.pin });
        say(changed ? t('Changed.') : t('This note is gone.'), !changed);
      } else {
        const changed = await changeWords(edit.id, text, true, where.current);
        say(changed ? t('Changed.') : t('This note is gone.'), !changed);
      }
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  // A box of a list ticked, or no longer: the note's words change, not said to be changed.
  async function toggle(note: Note, line: number) {
    const text = toggleCheck(note.text, line);
    if (text === note.text) return;
    setNotes((was) => was && was.map((n) => (n.id === note.id ? { ...n, text } : n)));
    try {
      // Worked out again from the words kept, not this copy (lib/myself.ts tickBox).
      await tickBox(note.id, line, where.current);
    } catch (error) {
      // Not kept: the box shows as it is kept.
      void myNotes(where.current).then(setNotes, () => undefined);
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  // Locks a note's words with a new PIN: nothing of them stays in the clear, nor of its versions before.
  async function lockWith(pin: string) {
    const note = locking;
    if (!note) return;
    setLocking(null);
    try {
      // The words shown are those locked: changed meanwhile, nothing is (NoteChangedError).
      const { pin: sealed } = await lockWords(note.text, pin);
      const done = await lockNote(note.id, sealed, '', false, { text: note.text }, where.current);
      say(done ? t('Locked with a PIN: it asks for it each time.') : t('This note is gone.'), !done);
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  // A locked note's PIN typed: it shows, or, to take the PIN off, holds its words again. False for a wrong one.
  async function openWith(pin: string): Promise<boolean> {
    const what = asking;
    if (!what?.note.pin) return true;
    const words = await openWords(pin, what.note.pin);
    if (!words) return false;
    setAsking(null);
    const lock = what.note.pin;
    if (what.off) {
      try {
        const done = await lockNote(what.note.id, null, words.text, false, { pin: lock }, where.current);
        say(done ? t('The PIN of this note is off.') : t('This note is gone.'), !done);
      } catch (error) {
        say(t('Not saved. {error}', { error: errorText(error) }), true);
      }
    } else showOpened({ id: what.note.id, ...words, pin: lock });
    return true;
  }

  // A box ticked in a locked note that shows: sealed again.
  // The locked note shown, as last set here: boxes ticked quickly are sealed one after another, each
  // from the lock the one before left (lib/note-pin.ts), so none is refused as a change meanwhile.
  const openedNow = useRef(opened);
  const sealing = useRef<Promise<void>>(Promise.resolve());
  const showOpened = (next: typeof opened) => {
    openedNow.current = next;
    setOpened(next);
  };
  function toggleOpened(line: number) {
    const was = openedNow.current;
    if (!was) return;
    const text = toggleCheck(was.text, line);
    if (text === was.text) return;
    showOpened({ ...was, text });
    sealing.current = sealing.current.then(async () => {
      const now = openedNow.current;
      if (!now || now.id !== was.id) return;
      try {
        const done = await lockNote(now.id, sealAgain(now.pin, now.key, now.text), '', false, { pin: now.pin }, where.current);
        const after = openedNow.current;
        if (done?.pin && after && after.id === now.id) showOpened({ ...after, pin: done.pin });
      } catch (error) {
        // Not kept: as it was opened.
        const after = openedNow.current;
        if (after && after.id === now.id) showOpened({ ...after, text: was.text });
        say(t('Not saved. {error}', { error: errorText(error) }), true);
      }
    });
  }

  async function showVersions(note: Note) {
    try {
      setVersions({ note, list: await versionsOf(note.id, where.current) });
    } catch (error) {
      say(t('Cannot read your notes. {error}', { error: errorText(error) }), true);
    }
  }

  // The two versions a note was joined from (Note.kv), from its words and its versions here.
  async function showCompare(note: Note) {
    if (!note.kv) return;
    try {
      const list = await versionsOf(note.id, where.current);
      const find = (print: string) => (baseOf(note.text) === print ? note.text : ([...list].reverse().find((v) => baseOf(v.text) === print)?.text ?? null));
      setComparing({ note, ours: find(note.kv[0]), theirs: find(note.kv[1]), apart: baseOf(note.text) === note.kv[0] });
    } catch (error) {
      say(t('Cannot read your notes. {error}', { error: errorText(error) }), true);
    }
  }

  // An earlier version put back: the words now go among the versions in its place.
  async function putBack(note: Note, text: string) {
    setVersion(null);
    setVersions(null);
    setComparing(null);
    try {
      const changed = await changeWords(note.id, text, true, where.current);
      say(changed ? t('Changed.') : t('This note is gone.'), !changed);
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    }
  }

  // Notes from a Joplin export or Markdown, into this chat, each by when it was written.
  async function bringIn() {
    setFiling(false);
    let picked: Awaited<ReturnType<typeof pickSource>> = null;
    try {
      picked = await pickSource(MAX_NOTES_FILE);
      if (!picked) return;
      setFilingBusy(true);
      const stop = new AbortController();
      stopBringing.current = stop;
      setBringing(0);
      let shown = -1;
      const { kept, left, full } = await bringNotesFile(picked.name, picked.source, where.current, {
        signal: stop.signal,
        // Drawn again only when a whole hundredth more is done.
        progress: (part) => {
          const now = Math.floor(part * 100);
          if (now !== shown && stopBringing.current === stop) {
            shown = now;
            setBringing(part);
          }
        },
      });
      say([plural(kept, '{n} note brought in.', '{n} notes brought in.'), left > 0 ? plural(left, '{n} photo or file was too large and stayed out.', '{n} photos or files were too large and stayed out.') : '', full > 0 ? plural(full, '{n} note did not fit: there can be {most} notes at most.', '{n} notes did not fit: there can be {most} notes at most.', { most: MAX_NOTES }) : ''].filter(Boolean).join(' '));
    } catch (error) {
      if (error instanceof NotesStopped) say(t('Stopped. Nothing of that file was brought in.'));
      else say(error instanceof TooLargeError ? t('This file is too large: 200 MB at most.') : t('Not brought in. {error}', { error: errorText(error) }), true);
    } finally {
      picked?.close();
      stopBringing.current = null;
      setBringing(null);
      setFilingBusy(false);
    }
  }

  // The notes shown (all, or the folder chosen) saved as a Joplin export or Markdown, outside Erevos.
  async function saveAs(kind: 'jex' | 'md' | 'page') {
    setFiling(false);
    if (kind === 'page' && !(await confirm(t('Save as a web page?'), t('The page is not encrypted: anyone who has the file reads your notes and sees their photos, on any computer. Notes locked with a PIN, voice messages, files that are not photos, and events stay in Erevos.'), t('Save the page')))) return;
    setFilingBusy(true);
    try {
      const made = await notesFile(kind, folder, where.current);
      if (!made) {
        say(t('No notes to save here.'), true);
        return;
      }
      const saved = await saveBytes(made.name, made.mime, made.bytes, true);
      if (saved) {
        say(
          [
            t('Saved in {where}. There it is outside Erevos, not encrypted.', { where: saved }),
            made.left === 0 ? '' : kind === 'page' ? plural(made.left, '{n} note stayed in Erevos, or went without its file: locked with a PIN, a voice message, or a file that is not a photo or was too large.', '{n} notes stayed in Erevos, or went without their files: locked with a PIN, voice messages, or files that are not photos or were too large.') : plural(made.left, '{n} note stayed in Erevos: locked with a PIN, a voice message, or with a file too large.', '{n} notes stayed in Erevos: locked with a PIN, voice messages, or with files too large.'),
          ]
            .filter(Boolean)
            .join(' '),
        );
      }
    } catch (error) {
      say(t('Not saved. {error}', { error: errorText(error) }), true);
    } finally {
      setFilingBusy(false);
    }
  }

  function actionsOf(note: Note): NoteAction[] {
    const actions: NoteAction[] = [];
    if (note.pin) {
      actions.push({ title: t('Open'), onPress: () => setAsking({ note, off: false }), icon: 'eye' });
      actions.push({ title: t('Take the PIN off'), onPress: () => setAsking({ note, off: true }), icon: 'lock' });
    }
    if (note.file && !note.file.from) actions.push({ title: t('Open'), onPress: () => setViewing(note.file!), icon: 'eye' });
    if (!note.ev) actions.push({ title: note.top ? t('Unpin') : t('Pin'), onPress: () => void setPinned(note, !note.top), icon: 'pin' });
    if (isWaiting(note, now)) {
      actions.push({ title: t('Change the reminder'), onPress: () => setRemindFor(note), icon: 'bell' });
      actions.push({ title: t('No reminder'), onPress: () => void setReminder(note, null), icon: 'bell' });
    } else {
      actions.push({ title: t('Remind me'), onPress: () => setRemindFor(note), icon: 'bell' });
    }
    actions.push({ title: t('Move to a folder'), onPress: () => setMoving(note), icon: 'folder' });
    if (!note.pin && note.text && !note.file && !note.voice && !note.d) actions.push({ title: t('Lock with a PIN'), onPress: () => setLocking(note), icon: 'lock' });
    if (onHome === note.id) actions.push({ title: t('Take it off the home screen'), onPress: () => void offHome(), icon: 'home' });
    else if (canShowHome(note, at)) actions.push({ title: t('On the home screen'), onPress: () => setHomeFor(note), icon: 'home' });
    if (!note.pin) actions.push({ title: note.d ? t('Words with the drawing') : t('Edit'), onPress: () => setEditing({ id: note.id, text: note.text, bare: Boolean(note.file || note.voice || note.d) }), icon: 'pencil' });
    if (note.d) actions.push({ title: t('Draw on it'), onPress: () => drawAgain(note), icon: 'pencil' });
    // Out of Erevos only from the space, as the notes' files are: never a hidden place's.
    if (note.d && !at) actions.push({ title: t('Save as a picture'), onPress: () => void saveDrawing(note), icon: 'out' });
    if (CAN_COPY && note.text) {
      actions.push({
        title: t('Copy'),
        onPress: () => void copyText(note.text).then((ok) => say(ok ? t('Copied. Any app that reads the clipboard can read it now.') : t('Not copied.'), !ok)),
        icon: 'copy',
      });
    }
    if (!note.pin && note.k && note.kv) actions.push({ title: t('Compare the two versions'), onPress: () => void showCompare(note), icon: 'two' });
    if (!note.pin && note.text) actions.push({ title: t('Earlier versions'), onPress: () => void showVersions(note), icon: 'past' });
    if (!note.ev) {
      const year = new Date(note.at).getFullYear();
      actions.push({ title: note.hl ? t('Take off the top of {year}', { year }) : t('Set apart at the top of {year}', { year }), onPress: () => void apart(note, !note.hl), icon: 'top' });
    }
    actions.push({ title: note.ev ? t('Delete') : t('Put in the Trash'), danger: true, onPress: () => void remove(note) });
    return actions;
  }

  // The note open on its page, as it is now; gone once it is deleted or locked.
  const page = pageFor === null ? null : ((notes ?? []).find((note) => note.id === pageFor && hasPage(note)) ?? null);
  /** A note tapped: its page, or what it only holds. */
  const openNote = (note: Note) => {
    if (note.ev) openEvent(note.id);
    else if (note.pin) setAsking({ note, off: false });
    else if (hasPage(note)) {
      say('');
      setPageFor(note.id);
    } else if (note.voice) void play(note);
    else if (note.file && !note.file.from) setViewing(note.file);
  };
  const acts: CardActs = { onOpen: openNote, onHold: setMenuFor, onTick: (note, line) => void toggle(note, line), onPlay: (note) => void play(note) };

  // The photos shown: the latest ones, and the one looked at on its own.
  // As cards, each list of them reads its own (components/note-cards.tsx): here only the one on its page.
  const photoFiles = form === 'chat' ? shownOf((notes ?? []).flatMap((note) => (note.file ? [note.file] : []))) : [];
  if (page?.file?.kind === 'photo' && !page.file.from && !page.file.once && !photoFiles.some((file) => file.id === page.file!.id)) photoFiles.push(page.file);
  if (viewing?.kind === 'photo' && !photoFiles.some((file) => file.id === viewing.id)) photoFiles.push(viewing);
  const photos = useShownPhotos(photoFiles, (error) => say(t('Cannot show the photo. {error}', { error: errorText(error) }), true));

  const tiles: ComposerTile[] = [{ key: 'photo', title: t('Photo'), icon: 'photo', onPress: () => keepPhoto('photos') }];
  if (CAN_TAKE_PHOTOS) tiles.push({ key: 'camera', title: t('Camera'), icon: 'camera', onPress: () => keepPhoto('camera') });
  tiles.push({ key: 'file', title: t('File'), icon: 'file', onPress: keepFilePicked });
  tiles.push({ key: 'remind', title: t('Remind me'), icon: 'later', onPress: () => setChoosing(true) });
  // A list of boxes to tick, or any note laid out, written in a sheet of its own (#231).
  tiles.push({ key: 'list', title: t('List'), icon: 'poll', onPress: () => afterPanel(() => setEditing({ id: null, text: '- [ ] ' })) });
  // A drawing, or handwriting with the finest pen, kept as a note to draw on again (#231 phase Δ).
  tiles.push({ key: 'drawing', title: t('Drawing'), icon: 'sketch', onPress: () => afterPanel(() => setDrawingFor({ note: null, from: null })) });
  const panel: ReactNode = (
    <ComposerPanel
      tiles={tiles}
      quality={{
        value: quality,
        onChange: (next) => {
          setQuality(next);
          savePhotoQuality(next).catch(() => undefined);
        },
      }}
      foot={
        at
          ? t('Notes stay on this phone, encrypted in these hidden chats, and go to no one. Photos and files are not in backups.')
          : t('Notes stay encrypted in this space and go to no one but your own linked devices. Photos and files are not in backups.')
      }
      page={
        choosing
          ? {
              title: t('Remind me'),
              onBack: () => setChoosing(false),
              children: (
                <LaterPicker
                  remind
                  onPick={(at) => {
                    setNextDue(at);
                    setChoosing(false);
                    setAttaching(false);
                  }}
                />
              ),
            }
          : null
      }
    />
  );
  // Held, the send arrow offers a reminder for what is typed: the time is chosen under "+".
  const sendWays: SendWay[] = [
    {
      key: 'remind',
      title: t('Remind me'),
      icon: 'later',
      onPress: () => {
        setAttaching(true);
        setChoosing(true);
      },
    },
  ];

  // While searching, the notes with the words looked for, in every folder.
  const finding = searching && query.trim() !== '';
  const allShown = folder === null || finding;
  const list = useMemo(
    // An event is in the Agenda, and here only when it is looked for.
    () => (finding ? (notes ?? []).filter((note) => noteHas(note, query)) : (notes ?? []).filter((note) => !note.ev && (folder === null || note.folder === folder))),
    [notes, folder, finding, query],
  );
  // As the notes, or a folder of them, open, what shows rises as a staircase, as in every chat (#222).
  const opening = finding ? 'notes|found' : `notes|${folder ?? ''}`;
  const rise = useListRise(opening, notes !== null);
  // Their rows for the one message list, each keyed by its note's id (lib/network-rows.ts).
  const rows = useMemo(() => networkRows(list, noteId), [list]);
  // A note written here shows at the end: read higher up, the list goes back there; not as earlier ones
  // change (lib/message-list.ts oursCame).
  const newestNote = list.length > 0 ? list[list.length - 1].id : null;
  const noteWas = useRef<{ newest: string | null; count: number }>({ newest: null, count: 0 });
  useEffect(() => {
    const now = { newest: newestNote, count: list.length };
    const came = oursCame(noteWas.current, now);
    noteWas.current = now;
    if (came) {
      listRef.current?.toNewest(true);
      cardsRef.current?.toTop();
    }
  }, [newestNote, list.length]);
  // An event found by its words opens in the Agenda.
  const openEvent = (id: string) => {
    setSearching(false);
    setQuery('');
    setShow(id);
    setPart('agenda');
  };
  // A note's row (components/message-list.tsx), by its place among the rows, the oldest first.
  const drawRow = (row: NetworkRow<Note>, i: number) => {
    const note = row.message;
    const newDay = i === 0 || !sameDay(list[i - 1].at, note.at);
    const ink = b.mineText;
    const photo = note.file?.kind === 'photo';
    const due = note.due !== undefined && note.due <= now;
    return (
      <View>
        {newDay ? <DayMark at={note.at} /> : null}
        <InThread
          on={thread}
          at={note.at}
          mine
          who={t('You')}
          onLongPress={() => setMenuFor(note)}
        >
        <Pressable
          onLongPress={() => setMenuFor(note)}
          onPress={() => (note.ev ? openEvent(note.id) : note.pin ? setAsking({ note, off: false }) : note.voice ? void play(note) : note.d ? drawAgain(note) : note.file && !note.file.from ? setViewing(note.file) : undefined)}
          accessibilityHint={t('Hold for more')}
          style={[styles.bubble, b.mine, photo && styles.photoBubble, thread && THREAD_FLAT, (isDue(note, now) || lit === note.id) && styles.lit]}
        >
          {/* A photo or file from another of the account's devices, while it comes from the relay (lib/devices.ts). */}
          {note.file ? <Attachment file={note.file} uri={photos[note.file.id]} state={note.file.from ? '…' : undefined} ink={ink} /> : null}
          {note.voice ? (
            <Text style={ink}>
              {playing === note.id
                ? `■  ${t('Playing, {time}', { time: voiceDuration(played) })}`
                : `▶  ${t('Voice message')} · ${voiceDuration(note.voice.ms)}`}
            </Text>
          ) : null}
          {note.pin ? <Text style={ink}>{`🔒  ${t('Locked note')}`}</Text> : null}
          {note.d ? <NoteDrawing d={note.d} /> : null}
          {note.text ? <NoteText text={note.text} ink={ink} onToggle={(line) => void toggle(note, line)} /> : null}
          {note.due !== undefined ? (
            <View style={styles.reminder}>
              <BellIcon color={(ink.color as string | undefined) ?? colors.text} size={14} />
              <Text style={[ink, styles.reminderText]}>
                {due ? t('Reminded you on {when}.', { when: laterLabel(note.due) }) : t('Reminds you on {when}.', { when: laterLabel(note.due) })}
                {note.every ? ` ${everyWords(note.every, note.again)}` : ''}
              </Text>
            </View>
          ) : null}
          {note.top ? (
            <View style={{ alignSelf: 'flex-end' }} accessible accessibilityLabel={t('Pinned')}>
              <PinIcon color={(ink.color as string | undefined) ?? colors.text} size={13} />
            </View>
          ) : null}
          {thread && !(allShown && note.folder) && note.e === undefined && !note.k ? null : (
            <Text style={[ink, styles.time, b.mineTime]}>
              {[allShown && note.folder ? note.folder : '', thread ? '' : clock(note.at), note.e !== undefined ? t('Edited') : '', note.k ? t('Two versions kept') : ''].filter(Boolean).join(' · ')}
            </Text>
          )}
        </Pressable>
        </InThread>
      </View>
    );
  };
  // What shows with no note in the list.
  const empty = (
    <>
        {notes !== null && list.length === 0 && finding ? (
          <View style={styles.empty}>
            <SearchIcon color={colors.textMuted} size={48} />
            <Text tone="muted" style={styles.emptyText}>
              {t('No note has “{query}” in it.', { query: query.trim() })}
            </Text>
          </View>
        ) : null}
        {notes !== null && list.length === 0 && folder !== null && !finding ? (
          <View style={styles.empty}>
            <FolderIcon color={colors.textMuted} size={48} />
            <Text tone="muted" style={styles.emptyText}>
              {t('Nothing in “{folder}” yet. What you write while it is chosen goes into it.', { folder })}
            </Text>
          </View>
        ) : null}
        {notes !== null && list.length === 0 && folder === null && !finding ? (
          <View style={styles.empty}>
            <MyselfFace size={64} />
            <Text tone="muted" style={styles.emptyText}>
              {t('Write here what you want to keep: notes, links, photos, files, voice messages. Only you see them. Under "+", or holding the send arrow, a note can remind you at a time.')}
            </Text>
          </View>
        ) : null}
    </>
  );
  return (
    <Screen padded={!onBack} bottom={insets.bottom} style={styles.screen}>
      <View style={[styles.topBar, { marginTop: -insets.top, paddingTop: insets.top + 2 }, barBlur, barGround]}>
        <GlassUnder />
        <View style={styles.header}>
          <IconButton label={t('Back')} onPress={onBack ?? goBack}>
            <BackIcon color={colors.text} size={24} />
          </IconButton>
          <View style={styles.top}>
            {/* In Easy-read view the buttons have their words under them, and take its room. */}
            {look.clear ? null : <MyselfFace size={40} />}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="heading" numberOfLines={1} style={styles.name}>
                {t('Chat with myself')}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {t('Only you · on this phone')}
              </Text>
            </View>
          </View>
          <IconButton
            label={searching ? t('Close the search') : t('Search notes')}
            word={searching ? t('Close') : t('Search')}
            onPress={() => {
              // Looked for from the Agenda too: what is found shows among the notes.
              setSearching((was) => !was);
              setPart('notes');
              setQuery('');
            }}
          >
            {searching ? <CloseIcon color={colors.text} size={22} /> : <SearchIcon color={colors.text} size={22} />}
          </IconButton>
          {part === 'notes' && form !== null && !look.clear ? (
            <IconButton label={form === 'cards' ? t('Show as a chat') : t('Show as cards')} onPress={turnForm}>
              {form === 'cards' ? <RowsIcon color={colors.text} size={22} /> : <CardsIcon color={colors.text} size={22} />}
            </IconButton>
          ) : null}
          <IconButton label={t('More')} onPress={() => setMore(true)}>
            <MoreIcon color={colors.text} size={20} />
          </IconButton>
        </View>
        {searching ? null : (
          <View style={styles.search}>
            <Segments items={[{ key: 'notes', label: t('Notes') }, { key: 'timeline', label: t('Timeline') }, { key: 'agenda', label: t('Agenda'), ...(missed.size > 0 && part !== 'agenda' && (notes ?? []).some((note) => note.ev && missed.has(note.id)) ? { dot: t('Missed') } : {}) }]} current={part} onPick={setPart} />
          </View>
        )}
        {searching ? (
          <View style={styles.search}>
            <Input value={query} onChangeText={setQuery} placeholder={t('Search notes')} accessibilityLabel={t('Search notes')} autoFocus returnKeyType="search" style={{ minHeight: 44, paddingVertical: 8 }} />
          </View>
        ) : null}
        {folders.length > 0 && !finding && part !== 'agenda' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.strip} contentContainerStyle={styles.folders}>
            <Chip label={t('All notes')} selected={folder === null} onPress={() => setFolder(null)} />
            {folders.map((name) => (
              <Chip key={name} label={name} selected={folder === name} onPress={() => (folder === name ? setFolderMenu(name) : setFolder(name))} onLongPress={() => setFolderMenu(name)} />
            ))}
          </ScrollView>
        ) : null}
        {bringing !== null ? (
          <View style={styles.bringing} accessibilityLiveRegion="polite">
            <View style={{ flex: 1, minWidth: 0, gap: space.xs }}>
              <Text variant="caption" numberOfLines={1}>
                {t('Bringing in notes: {percent}%', { percent: Math.floor(bringing * 100) })}
              </Text>
              <View style={styles.bringingBar}>
                <View style={[styles.bringingFill, { width: `${Math.floor(bringing * 100)}%` }]} />
              </View>
            </View>
            <Button title={t('Cancel')} kind="secondary" compact onPress={() => stopBringing.current?.abort()} />
          </View>
        ) : null}
      </View>
      {part === 'agenda' ? (
        <Agenda
          at={at}
          notes={notes ?? NO_NOTES}
          missed={missed}
          chats={chats}
          onSaid={say}
          show={show}
          onNote={(id) => {
            shownOnce.current = null;
            setPart('notes');
            setShow(id);
          }}
        />
      ) : null}
      {part === 'timeline' && notes !== null ? (
        <Timeline
          notes={notes}
          folder={folder}
          place={timelineAt.current}
          onPlace={(place) => {
            timelineAt.current = place;
          }}
          onHold={setMenuFor}
          onNote={(id) => {
            // As cards, its page opens over the Timeline, and Back comes back to it.
            const note = form === 'cards' ? notes.find((one) => one.id === id) : undefined;
            if (note && hasPage(note)) {
              openNote(note);
              return;
            }
            shownOnce.current = null;
            setPart('notes');
            setShow(id);
          }}
        />
      ) : null}
      {part === 'notes' && form === null ? <View style={{ flex: 1 }} /> : null}
      {part === 'notes' && form === 'cards' && notes !== null ? (
        <NoteCards key={`cards|${opening}`} ref={cardsRef} notes={list} all={allShown} lit={lit} playing={playing} played={played} now={now} acts={acts} onPhotoError={(error) => say(t('Cannot show the photo. {error}', { error: errorText(error) }), true)} empty={empty} />
      ) : null}
      {part === 'notes' && form === 'chat' ? (
      <View style={{ flex: 1 }}>
        {/* The one message list (components/message-list.tsx), as in every chat: only what is near the
            screen drawn, from the newest up; the staircase and the arrows are its own. */}
        <MessageList
          // Each folder, and all notes, is a list of its own: at its end, nothing kept.
          key={opening}
          ref={listRef}
          rows={rows}
          keyOf={keyOfRow}
          renderRow={drawRow}
          rise={rise}
          freshOf={freshRow}
          theirs={0}
          chat={opening}
          empty={empty}
          style={{ flex: 1 }}
          // Few notes stay at the top, as they were (the list is drawn from its end up).
          contentStyle={[styles.list, FROM_TOP]}
        />
      </View>
      ) : null}
      {said ? (
        <Text variant="caption" color={failed ? colors.danger : undefined} tone={failed ? undefined : 'muted'} style={[styles.said, part !== 'notes' && { paddingVertical: space.sm }]}>
          {said}
        </Text>
      ) : null}
      {part === 'notes' ? (
      <DraftComposer
        draft={draft}
        placeholder={folder !== null ? t('A note in “{folder}”', { folder }) : t('Write a note to yourself')}
        maxLength={MAX_NOTE_TEXT}
        onSend={() => void send()}
        sendWays={sendWays}
        voice={voice}
        later={nextDue !== null ? { line: t('Reminds you on {when}.', { when: laterLabel(nextDue) }), onCancel: () => setNextDue(null) } : null}
        panel={panel}
        panelOpen={attaching}
        onPanel={(open) => {
          setAttaching(open);
          if (!open) setChoosing(false);
        }}
      />
      ) : null}
      <UndoBar bottom={insets.bottom + 84} />
      {/* The page first: what it opens, as the editor or a sheet, shows over it. */}
      <NotePage
        note={page}
        photo={page?.file ? photos[page.file.id] : undefined}
        photoState={page?.file?.from ? '…' : undefined}
        playing={page !== null && playing === page.id}
        played={played}
        said={
          said ? (
            <Text variant="caption" color={failed ? colors.danger : undefined} tone={failed ? undefined : 'muted'}>
              {said}
            </Text>
          ) : null
        }
        onClose={() => setPageFor(null)}
        onTick={acts.onTick}
        onAdd={addItem}
        onPin={(note) => void setPinned(note, !note.top)}
        onColor={(note, color) => void setColor(note, color)}
        onRemind={setRemindFor}
        onEdit={(note) => setEditing({ id: note.id, text: note.text, bare: Boolean(note.file || note.voice || note.d) })}
        onMore={setMenuFor}
        onFolder={setMoving}
        onPicture={(note) => (note.d ? drawAgain(note) : note.file && !note.file.from ? setViewing(note.file) : undefined)}
        onPlay={acts.onPlay}
      />
      <NoteMenu
        visible={menuFor !== null}
        onClose={() => setMenuFor(null)}
        line={menuFor ? noteLine(menuFor) : ''}
        color={(notes ?? []).find((note) => note.id === menuFor?.id)?.c}
        onColor={menuFor && !menuFor.ev && form === 'cards' ? (color) => void setColor(menuFor, color) : undefined}
        actions={menuFor ? actionsOf(menuFor) : []}
      />
      <HomeAsk note={homeFor} taken={homeFor !== null && homeTaken(homeFor.id)} onYes={(note) => void toHome(note)} onClose={() => setHomeFor(null)} />
      <NoteBin visible={binShown} at={at} onClose={() => setBinShown(false)} />
      <Sheet visible={more} onClose={() => setMore(false)} title={t('Chat with myself')}>
        <View>
          {[
            ...(look.clear && part === 'notes' && form !== null ? [{ label: form === 'cards' ? t('Show as a chat') : t('Show as cards'), Icon: form === 'cards' ? RowsIcon : CardsIcon, run: turnForm }] : []),
            { label: t('Notes in and out'), Icon: DownloadIcon, run: () => !filingBusy && setFiling(true) },
            { label: t('New folder'), Icon: FolderIcon, run: () => setNaming({ from: null, name: '' }) },
            { label: t('Trash'), Icon: TrashIcon, run: () => setBinShown(true) },
            { label: t('Chat look'), Icon: ContrastIcon, run: () => setStyling(true) },
          ].map(({ label, Icon, run }) => (
            <Pressable
              key={label}
              onPress={() => {
                setMore(false);
                setTimeout(run, 300);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [styles.moreRow, pressed && { backgroundColor: colors.surfacePressed }]}
            >
              <Icon color={colors.text} size={22} />
              <Text variant="bodyStrong" style={{ flex: 1 }}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Sheet>
      <ChatLookSheet visible={styling} onClose={() => setStyling(false)} name={t('Chat with myself')} chat={lookChat} />
      <Sheet visible={filing} onClose={() => setFiling(false)} title={t('Notes in and out')}>
        <Button title={t('Bring in notes')} onPress={() => void bringIn()} />
        <Text variant="caption" tone="muted">
          {t('From a Joplin export (.jex), or Markdown: a .md file, or a .zip of them in folders.')}
        </Text>
        {/* Out only from the space's notes: a file of a hidden place's would show it is there. */}
        {(where.current?.place.holder ?? 'space') === 'space' ? (
          <>
            <View style={{ height: space.xs }} />
            <Button title={t('Save as a web page (.html)')} kind="secondary" onPress={() => void saveAs('page')} />
            <Text variant="caption" tone="muted">
              {t('In the order they were written, with their photos, to read or print on any computer.')}
            </Text>
            <View style={{ height: space.xs }} />
            <Button title={t('Save as Joplin (.jex)')} kind="secondary" onPress={() => void saveAs('jex')} />
            <View style={{ height: space.xs }} />
            <Button title={t('Save as Markdown (.zip)')} kind="secondary" onPress={() => void saveAs('md')} />
            <Text variant="caption" tone="muted">
              {t('The notes shown: all of them, or the folder chosen. The file is outside Erevos, not encrypted: anyone who has it reads them.')}
            </Text>
          </>
        ) : null}
      </Sheet>
      <DrawingSheet visible={drawingFor !== null} from={drawingFor?.from ?? null} onClose={() => setDrawingFor(null)} onKeep={keepDrawing} />
      <NoteEditor edit={editing} onSave={(edit, text) => void saveEdit(edit, text)} onClose={() => setEditing(null)} />
      <FileViewer file={viewing} uri={viewing ? photos[viewing.id] : undefined} onSave={(choose) => void saveViewed(choose)} onOpen={viewing ? () => openRefWith(viewing) : undefined} onClose={() => setViewing(null)} />
      <PasswordSheet
        visible={locking !== null}
        title={t('Lock this note with a PIN')}
        repeat
        hint={t('Asked each time the note opens. Only you know it: forgotten, the note cannot be read again.')}
        submitLabel={t('Lock')}
        onClose={() => setLocking(null)}
        onSubmit={lockWith}
      />
      <PasswordSheet
        visible={asking !== null}
        title={asking?.off ? t('Type its PIN to take it off') : t('Type the PIN of this note')}
        repeat={false}
        submitLabel={asking?.off ? t('Take it off') : t('Open')}
        onClose={() => setAsking(null)}
        onSubmit={openWith}
      />
      <Sheet visible={opened !== null && editing === null} onClose={() => showOpened(null)} title={t('Locked note')}>
        {opened ? <NoteText text={opened.text} ink={{ color: colors.text }} onToggle={(line) => void toggleOpened(line)} /> : null}
        {opened ? <Button title={t('Edit')} kind="secondary" onPress={() => setEditing({ id: opened.id, text: opened.text, sealed: true })} /> : null}
        <Button title={t('Close')} onPress={() => showOpened(null)} />
      </Sheet>
      <Sheet visible={versions !== null && version === null} onClose={() => setVersions(null)} title={t('Earlier versions')}>
        <Text variant="caption" tone="muted">
          {t('Kept for 30 days, 20 at most for each note. The latest 5 go with the note to your other devices, encrypted; a device with an older Erevos keeps only its own.')}
        </Text>
        {versions && versions.list.length === 0 ? <Text tone="muted">{t('No earlier versions on this device. They are kept here for 30 days, 20 at most for each note.')}</Text> : null}
        {versions
          ? [...versions.list].reverse().map((v) => (
              <Pressable key={`${v.at}`} onPress={() => setVersion(v)} accessibilityRole="button" style={({ pressed }) => [styles.version, { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: colors.border }]}>
                <Text variant="caption" tone="muted">
                  {t('Until {when}', { when: laterLabel(v.at) })}
                </Text>
                <Text numberOfLines={2}>{v.text.split('\n').find((line) => line.trim()) ?? ''}</Text>
              </Pressable>
            ))
          : null}
      </Sheet>
      <Sheet visible={version !== null} onClose={() => setVersion(null)} title={version ? t('Until {when}', { when: laterLabel(version.at) }) : undefined}>
        {version ? <NoteText text={version.text} ink={{ color: colors.text }} /> : null}
        {version && versions ? <Button title={t('Put this version back')} onPress={() => void putBack(versions.note, version.text)} /> : null}
      </Sheet>
      <Sheet visible={comparing !== null} onClose={() => setComparing(null)} title={t('The two versions')}>
        <Text variant="caption" tone="muted">
          {t('This device and another changed the same lines differently. Marked: the lines the other version does not have.')}
        </Text>
        {comparing ? (
          <View style={styles.compare}>
            {[
              { label: t('Changed here'), text: comparing.ours, other: comparing.theirs },
              { label: t('Changed on another device'), text: comparing.theirs, other: comparing.ours },
            ].map((side) => {
              const others = new Set((side.other ?? '').split('\n'));
              return (
                <View key={side.label} style={styles.compareSide}>
                  <Text variant="bodyStrong">{side.label}</Text>
                  {side.text === null ? (
                    <Text tone="muted">{t('No longer kept on this device.')}</Text>
                  ) : (
                    <ScrollView nestedScrollEnabled style={styles.compareText}>
                      {side.text.split('\n').map((line, i) => (
                        <Text key={i} style={side.other !== null && !others.has(line) ? { backgroundColor: withAlpha(colors.primary, 0.22) } : undefined}>
                          {line || ' '}
                        </Text>
                      ))}
                    </ScrollView>
                  )}
                  {side.text !== null && !comparing.apart ? <Button title={t('Keep this one')} kind="secondary" onPress={() => void putBack(comparing.note, side.text!)} /> : null}
                </View>
              );
            })}
          </View>
        ) : null}
        {comparing?.apart ? (
          <Text variant="caption" tone="muted">
            {t('Too many changes to join: the other version is the note just before this one. Delete the one you do not need.')}
          </Text>
        ) : null}
      </Sheet>
      <RemindSheet note={remindFor} onPick={(note, at) => void setReminder(note, at)} onClose={() => setRemindFor(null)} />
      <Sheet visible={moving !== null} onClose={() => setMoving(null)} title={t('Which folder?')}>
        {moving ? (
          <Row wrap>
            <Chip label={t('No folder')} selected={!moving.folder} onPress={() => void moveTo(moving, null)} />
            {folders.map((name) => (
              <Chip key={name} label={name} selected={moving.folder === name} onPress={() => void moveTo(moving, name)} />
            ))}
            <Chip
              label={`+ ${t('New folder')}`}
              onPress={() => {
                const note = moving;
                setMoving(null);
                setNaming({ from: null, name: '', note });
              }}
            />
          </Row>
        ) : null}
      </Sheet>
      <Sheet visible={folderMenu !== null} onClose={() => setFolderMenu(null)} title={folderMenu ?? undefined}>
        <Button
          title={t('Rename the folder')}
          kind="secondary"
          onPress={() => {
            const name = folderMenu;
            setFolderMenu(null);
            if (name) setNaming({ from: name, name });
          }}
        />
        <Button title={t('Delete the folder')} kind="danger" onPress={() => folderMenu && void deleteFolder(folderMenu)} />
      </Sheet>
      <Sheet visible={naming !== null} onClose={() => setNaming(null)} title={naming?.from ? t('Rename the folder') : t('New folder')}>
        <Input
          value={naming?.name ?? ''}
          onChangeText={(name) => setNaming((was) => (was ? { ...was, name } : was))}
          placeholder={t('Folder name')}
          accessibilityLabel={t('Folder name')}
          autoFocus
          maxLength={MAX_FOLDER_NAME}
          onSubmitEditing={() => void saveFolder()}
        />
        <Button title={t('Save')} disabled={!folderName(naming?.name)} onPress={() => void saveFolder()} />
      </Sheet>
    </Screen>
  );
}

/** Clear of the keyboard on a screen of its own; within the hidden chats, they keep it so. */
function Screen({ padded, bottom, style, children }: { padded: boolean; bottom: number; style: StyleProp<ViewStyle>; children: ReactNode }) {
  return padded ? (
    <KeyboardPaddedView bottom={bottom} style={style}>
      {children}
    </KeyboardPaddedView>
  ) : (
    <View style={style}>{children}</View>
  );
}

/** Choosing when a kept note reminds. */
function RemindSheet({ note, onPick, onClose }: { note: Note | null; onPick: (note: Note, at: number) => void; onClose: () => void }) {
  return (
    <Sheet visible={note !== null} onClose={onClose} title={t('Remind me')}>
      {note ? <LaterPicker remind onPick={(at) => onPick(note, at)} /> : null}
    </Sheet>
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
    // The bar at the top, across the screen and behind the status bar, on the bars' glass.
    topBar: {
      backgroundColor: colors.sheet,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 60,
    },
    top: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 6,
      paddingRight: space.md,
    },
    name: {
      fontSize: 17,
      lineHeight: 22,
    },
    // The folders' tabs, under the header, on one line that scrolls to the side.
    strip: {
      flexGrow: 0,
    },
    folders: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingHorizontal: space.lg,
      paddingBottom: space.sm,
    },
    list: {
      gap: 3,
      paddingHorizontal: space.lg,
      paddingVertical: space.sm,
      flexGrow: 1,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.md,
      padding: space.xl,
    },
    emptyText: {
      textAlign: 'center',
      maxWidth: 360,
    },
    bubble: {
      alignSelf: 'flex-end',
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
    // A reminder that came, until the chat is opened.
    lit: {
      borderWidth: 2,
      borderColor: colors.warning,
    },
    reminder: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 2,
      paddingHorizontal: space.sm,
      paddingVertical: 3,
      borderRadius: radius.sm,
      backgroundColor: withAlpha('#000000', 0.12),
      alignSelf: 'flex-start',
    },
    reminderText: {
      fontSize: 13,
      fontWeight: '600',
    },
    time: {
      fontSize: 11,
      alignSelf: 'flex-end',
    },
    said: {
      paddingHorizontal: space.lg,
    },
    moreRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 50,
      paddingVertical: 8,
      paddingHorizontal: space.sm,
      borderRadius: radius.md,
    },
    search: {
      paddingHorizontal: space.lg,
      paddingBottom: space.sm,
    },
    // A file of notes coming in: how far, and Cancel.
    bringing: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingHorizontal: space.lg,
      paddingBottom: space.sm,
    },
    bringingBar: {
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      backgroundColor: withAlpha(colors.textMuted, 0.3),
    },
    bringingFill: {
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.primary,
    },
    compare: {
      flexDirection: 'row',
      gap: space.sm,
    },
    compareSide: {
      flex: 1,
      minWidth: 0,
      gap: space.xs,
    },
    compareText: {
      maxHeight: 360,
    },
    version: {
      gap: 2,
      padding: space.md,
      borderRadius: radius.md,
      borderWidth: 1,
    },
  });
