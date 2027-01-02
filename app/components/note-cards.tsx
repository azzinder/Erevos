// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View, type LayoutChangeEvent, type ScrollViewInstance, type TextInputInstance, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { confirm } from '../lib/alert';
import { DRAW_H, DRAW_W, unpackDrawing } from '../lib/drawing';
import { plainError } from '../lib/error-text';
import { tap } from '../lib/haptics';
import { plural, t } from '../lib/i18n';
import { laterLabel } from '../lib/later';
import { dropBin, fromBin, isDue, isWaiting, notesBin, onNotesChanged, type Binned, type Note, type NoteColor, type NotesAt } from '../lib/myself';
import { BODY_LINES, cardOrder, cardWords, columnsIn, guessHeight, NOTE_COLORS, NOTE_PAINT, notePaint, placeCards, titled, TITLE_LINES } from '../lib/note-card';
import { checksOf } from '../lib/note-text';
import { voiceDuration } from '../lib/voice';
import { waveOf } from '../lib/voice-wave';
import type { FileRef } from '../lock/attachment-files';
import { BIN_FOR_MS, MAX_NOTE_TEXT } from '../lock/myself-data';
import { CLEAR_TEXT_SCALES } from '../theme/clear';
import { radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { useShownPhotos } from './attachment';
import { ScreenModal } from './behind-lock';
import { IconButton } from './composer';
import { DrawnPage } from './drawing-sheet';
import { gradientStyle } from './glass';
import { BackIcon, BellIcon, CheckIcon, CloseIcon, CopyIcon, DownloadIcon, EyeIcon, FileIcon, FolderIcon, LaterIcon, LockIcon, MoreIcon, PencilIcon, PinIcon, PlusIcon, TrashIcon } from './icons';
import { KeyboardPaddedView } from './keyboard';
import { LinkedText } from './linked-text';
import { NoteText } from './note-text';
import { Button, Sheet, Text } from './ui';

// The notes of Chat with myself as cards (#314), the first of the two ways they show
// (components/myself-chat.tsx holds the other, as a chat): two columns, or as many as fit, the
// pinned first and then the latest written; each card in its note's colour (lib/note-card.ts) with
// its title, its boxes to tick, its words, drawing, photo or voice message. A tap opens the note on
// a page of its own, in its colour; held, its menu comes, with the colours on top. And the Trash,
// where a note deleted waits 30 days. Only the cards near the screen are drawn.

const GAP = 10;
const SIDE = 14;
const PAD = 14;
const CORNER = 18;

/** The grounds and inks of a card of `color`; in Clear view its colour is only its edge, its words at full contrast. */
function useCardPaint(): (color?: NoteColor) => { top: string; foot: string; edge: string; ink: string; soft: string; page: string; plain: boolean } {
  const { colors, scheme, look } = useTheme();
  return useCallback(
    (color) => {
      const none = { top: colors.surface, foot: colors.surface, edge: colors.border, ink: colors.text, soft: colors.textMuted, page: colors.background, plain: true };
      if (!color) return none;
      if (look.clear) return { ...none, edge: NOTE_PAINT[color] };
      const paint = notePaint(color, scheme);
      return { ...paint, page: paint.foot, plain: false };
    },
    [colors, scheme, look.clear],
  );
}

/** How much larger than usual letters are: the phone's own setting, and Clear view's. */
function useLetters(): number {
  const { look } = useTheme();
  const { fontScale } = useWindowDimensions();
  return Math.max(1, fontScale) * (look.clear ? CLEAR_TEXT_SCALES[look.clearSize] : 1);
}

/** A box of a list: a tick in it once done. */
function Box({ done, ink, size }: { done: boolean; ink: string; size: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, borderWidth: 1.6, borderColor: ink, alignItems: 'center', justifyContent: 'center' }}>
      {done ? <CheckIcon color={ink} size={size * 0.72} /> : null}
    </View>
  );
}

const DONE: TextStyle = { textDecorationLine: 'line-through', opacity: 0.75 };

/** Two cards over two of other heights: the notes as cards. */
export function CardsIcon({ color, size = 22 }: { color: string; size?: number }) {
  return <Line color={color} size={size} d="M4.500 3.500h5a1.500 1.500 0 0 1 1.500 1.500v6a1.500 1.500 0 0 1-1.500 1.500h-5A1.500 1.500 0 0 1 3 11V5a1.500 1.500 0 0 1 1.500-1.500zM14.500 3.500h5A1.500 1.500 0 0 1 21 5v2a1.500 1.500 0 0 1-1.500 1.500h-5A1.500 1.500 0 0 1 13 7V5a1.500 1.500 0 0 1 1.500-1.500zM4.500 15.500h5A1.500 1.500 0 0 1 11 17v2a1.500 1.500 0 0 1-1.500 1.500h-5A1.500 1.500 0 0 1 3 19v-2a1.500 1.500 0 0 1 1.500-1.500zM14.500 11.500h5A1.500 1.500 0 0 1 21 13v6a1.500 1.500 0 0 1-1.500 1.500h-5A1.500 1.500 0 0 1 13 19v-6a1.500 1.500 0 0 1 1.500-1.500z" />;
}

/** Lines one under another: the notes as a chat. */
export function RowsIcon({ color, size = 22 }: { color: string; size?: number }) {
  return <Line color={color} size={size} d="M4 6h16M4 12h16M4 18h10" />;
}

/** An arrow that turns back: brought back. */
function BackAgainIcon({ color, size = 20 }: { color: string; size?: number }) {
  return <Line color={color} size={size} d="M8.500 5L4.500 9l4 4M5 9h9a5 5 0 0 1 0 10h-3" />;
}

function Line({ color, size, d }: { color: string; size: number; d: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** The colours a note can have, each a dot, and none: the one it has is ringed and ticked. */
export function ColorDots({ value, onPick }: { value?: NoteColor; onPick: (color: NoteColor | null) => void }) {
  const { colors, look } = useTheme();
  const names: Record<NoteColor, string> = { plum: t('Violet'), moss: t('Green'), sea: t('Blue'), clay: t('Orange'), honey: t('Yellow'), rose: t('Pink'), ink: t('Indigo') };
  const dot = (color: NoteColor | null) => {
    const on = (value ?? null) === color;
    return (
      <Pressable
        key={color ?? 'none'}
        onPress={() => {
          tap();
          onPick(color);
        }}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }} aria-checked={on}
        accessibilityLabel={color ? names[color] : t('No colour')}
        style={({ pressed }) => [styles.dotRing, look.clear && styles.dotClear, { borderColor: on ? colors.text : 'transparent' }, pressed && styles.pressed]}
      >
        <View style={[styles.dot, color ? { backgroundColor: NOTE_PAINT[color] } : { borderWidth: 1.5, borderColor: colors.textMuted }]}>
          {color === null ? <CloseIcon color={colors.text} size={14} /> : on ? <CheckIcon color="#FFFFFF" size={18} /> : null}
        </View>
      </Pressable>
    );
  };
  return (
    <View style={[styles.dots, look.clear && styles.dotsClear]} accessibilityRole="radiogroup" accessibilityLabel={t('Colour')}>
      {dot(null)}
      {NOTE_COLORS.map(dot)}
    </View>
  );
}

/** What a tap on a card, or on what is in it, does. */
export type CardActs = { onOpen: (note: Note) => void; onHold: (note: Note) => void; onTick: (note: Note, line: number) => void; onPlay: (note: Note) => void };

/** How tall a photo or drawing is on a card `width` across. */
function pictureHeight(note: Note, width: number): number {
  if (note.d) return ((width - 2 * PAD) * DRAW_H) / DRAW_W;
  const { w, h } = note.file ?? {};
  if (note.file?.kind !== 'photo') return note.file ? 40 : 0;
  return w && h ? width * Math.min(1.35, Math.max(0.5, h / w)) : width * 0.75;
}

/** What a screen reader says of a card. */
function cardLabel(note: Note, words: ReturnType<typeof cardWords>): string {
  return [
    note.top ? t('Pinned') : '',
    note.pin ? t('Locked note') : '',
    words.title,
    words.checks.map((one) => one.text).join(', '),
    words.body,
    note.voice ? t('Voice message') : note.d ? t('Drawing') : note.file?.kind === 'photo' ? t('Photo') : (note.file?.name ?? ''),
    note.due !== undefined ? laterLabel(note.due) : '',
  ]
    .filter(Boolean)
    .join('. ');
}

function NoteCard({ note, width, photo, played, folder, lit, now, acts }: {
  note: Note;
  width: number;
  /** Its photo, once read. */
  photo?: string;
  /** How far its voice message played, while it plays. */
  played: number | null;
  /** Whether to say which folder it is in. */
  folder: boolean;
  lit: boolean;
  now: number;
  acts: CardActs;
}) {
  const { colors } = useTheme();
  const paint = useCardPaint()(note.c);
  const words = useMemo(() => cardWords(note.text), [note.text]);
  const strokes = useMemo(() => (note.d ? unpackDrawing(note.d) : null), [note.d]);
  const isPhoto = note.file?.kind === 'photo';
  const tall = pictureHeight(note, width);
  const edge = lit ? colors.primary : isDue(note, now) ? colors.warning : paint.edge;
  const ground: ViewStyle = paint.plain ? { backgroundColor: paint.top } : { backgroundColor: paint.foot, ...gradientStyle(`linear-gradient(170deg, ${paint.top} 0%, ${paint.foot} 100%)`) };
  const inFolder = folder && note.folder;
  return (
    <Pressable
      onPress={() => acts.onOpen(note)}
      onLongPress={() => acts.onHold(note)}
      accessibilityRole="button"
      accessibilityLabel={cardLabel(note, words)}
      accessibilityHint={t('Hold for more')}
      style={({ pressed }) => [styles.card, ground, { borderColor: edge, borderWidth: lit || isDue(note, now) ? 2 : 1 }, pressed && styles.pressed]}
    >
      {isPhoto && note.file ? (
        <View style={{ height: tall, backgroundColor: withAlpha(colors.text, 0.08), marginTop: -PAD, marginHorizontal: -PAD }}>
          {photo && !note.file.once ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" resizeMethod="resize" blurRadius={note.file.hidden ? 40 : 0} /> : null}
        </View>
      ) : null}
      {words.title || note.top ? (
        <View style={styles.titleRow}>
          <Text variant="bodyStrong" color={paint.ink} numberOfLines={TITLE_LINES} style={styles.title}>
            {words.title || (words.checks.length === 0 ? words.body : '')}
          </Text>
          {note.top ? <PinIcon color={paint.ink} size={15} /> : null}
        </View>
      ) : null}
      {note.pin ? (
        <View style={styles.line}>
          <LockIcon color={paint.ink} size={18} />
          <Text variant="bodyStrong" color={paint.ink} style={styles.fill}>
            {t('Locked note')}
          </Text>
        </View>
      ) : null}
      {strokes ? (
        <View style={styles.drawing}>
          <DrawnPage strokes={strokes} shown={width - 2 * PAD - 2} />
        </View>
      ) : null}
      {note.file && !isPhoto ? (
        <View style={styles.line}>
          <FileIcon color={paint.ink} size={20} />
          <Text color={paint.ink} numberOfLines={2} style={[styles.fill, styles.small]}>
            {note.file.name}
          </Text>
        </View>
      ) : null}
      {note.voice ? <CardVoice note={note} ms={note.voice.ms} played={played} ink={paint.ink} onPlay={acts.onPlay} /> : null}
      {words.checks.length > 0 ? (
        <View style={styles.checks}>
          {words.checks.map((one) => (
            <Pressable key={one.line} onPress={() => acts.onTick(note, one.line)} onLongPress={() => acts.onHold(note)} accessibilityRole="checkbox" accessibilityState={{ checked: one.done }} aria-checked={one.done} accessibilityLabel={one.text} hitSlop={{ top: 4, bottom: 4, left: 8 }} style={styles.check}>
              <Box done={one.done} ink={paint.soft} size={18} />
              <Text color={one.done ? paint.soft : paint.ink} numberOfLines={2} style={[styles.fill, styles.item, one.done && DONE]}>
                {one.text}
              </Text>
            </Pressable>
          ))}
          {words.more > 0 ? (
            <Text color={paint.soft} style={styles.small}>
              {t('and {n} more', { n: words.more })}
            </Text>
          ) : null}
        </View>
      ) : null}
      {words.body && (words.title || !note.top || words.checks.length > 0) ? (
        <Text color={words.title ? paint.soft : paint.ink} numberOfLines={BODY_LINES} style={styles.small}>
          {words.body}
        </Text>
      ) : null}
      {note.due !== undefined ? (
        <View style={styles.foot}>
          <BellIcon color={paint.ink} size={13} />
          <Text color={paint.ink} numberOfLines={1} style={[styles.fill, styles.footText, !isWaiting(note, now) && { opacity: 0.8 }]}>
            {laterLabel(note.due)}
          </Text>
        </View>
      ) : null}
      {inFolder ? (
        <View style={styles.foot}>
          <FolderIcon color={paint.ink} size={14} />
          <Text color={paint.ink} numberOfLines={1} style={[styles.fill, styles.footText]}>
            {note.folder}
          </Text>
        </View>
      ) : null}
      {note.k ? (
        <Text color={paint.ink} style={styles.footText}>
          {t('Two versions kept')}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** A voice message on a card: played and stopped where it is. */
function CardVoice({ note, ms, played, ink, onPlay }: { note: Note; ms: number; played: number | null; ink: string; onPlay: (note: Note) => void }) {
  const bars = useMemo(() => waveOf(note.voice?.id ?? note.id, 18), [note.voice, note.id]);
  const part = played === null || ms <= 0 ? 0 : Math.min(1, played / ms);
  return (
    <Pressable onPress={() => onPlay(note)} accessibilityRole="button" accessibilityLabel={played === null ? t('Play') : t('Stop')} hitSlop={8} style={styles.voice}>
      <View style={styles.line}>
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path d={played === null ? 'M7 4.500l12.500 7.500L7 19.500z' : 'M6 6h12v12H6z'} fill={ink} />
        </Svg>
        <View style={styles.bars}>
          {bars.map((bar, i) => (
            <View key={i} style={{ width: 3, borderRadius: 2, height: 6 + bar * 20, backgroundColor: ink, opacity: played === null || i / bars.length <= part ? 1 : 0.4 }} />
          ))}
        </View>
      </View>
      <Text color={ink} style={styles.footText}>
        {voiceDuration(played ?? ms)}
      </Text>
    </Pressable>
  );
}

export type NoteCardsHandle = { toTop: () => void; toNote: (id: string) => void };

/** The cards. */
export const NoteCards = forwardRef<NoteCardsHandle, {
  notes: readonly Note[];
  /** All the notes show, not one folder's: each says its own. */
  all: boolean;
  lit: string | null;
  playing: string | null;
  played: number;
  now: number;
  acts: CardActs;
  onPhotoError: (error: unknown) => void;
  empty: ReactNode;
}>(function NoteCards({ notes, all, lit, playing, played, now, acts, onPhotoError, empty }, ref) {
  const letters = useLetters();
  const list = useRef<ScrollViewInstance>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  // How far down it is, by half a screen at a time: the cards drawn change only then.
  const [step, setStep] = useState(0);
  const half = Math.max(200, box.height / 2);
  const ordered = useMemo(() => cardOrder(notes), [notes]);
  const columns = columnsIn(box.width - 2 * SIDE, letters);
  const width = Math.floor((box.width - 2 * SIDE - GAP * (columns - 1)) / columns);
  // How tall each card drawn turned out to be, for as long as the cards are as wide.
  const heights = useRef(new Map<string, number>());
  const wide = useRef(0);
  const [, setMeasured] = useState(0);
  if (wide.current !== width) {
    wide.current = width;
    heights.current.clear();
  }
  const guesses = useMemo(() => {
    const all_ = new Map<string, number>();
    for (const note of ordered) {
      const foot = (note.due !== undefined ? 1 : 0) + (all && note.folder ? 1 : 0) > 0;
      all_.set(note.id, guessHeight(cardWords(note.text), { picture: pictureHeight(note, width), voice: !!note.voice, locked: !!note.pin, foot }, width, letters));
    }
    return all_;
  }, [ordered, width, letters, all]);
  const guess = (id: string) => guesses.get(id) ?? 80;
  const { at, tall } = placeCards(ordered.map((note) => note.id), guess, (id) => heights.current.get(id) ?? guess(id), columns, width, GAP);
  const placed = useRef(at);
  placed.current = at;
  useImperativeHandle(ref, () => ({
    toTop: () => list.current?.scrollTo({ y: 0, animated: true }),
    toNote: (id) => {
      const where = placed.current.get(id);
      if (where) list.current?.scrollTo({ y: Math.max(0, where.top - 80), animated: true });
    },
  }), []);
  const from = (step - 2) * half;
  const to = (step + 5) * half;
  const drawn = width <= 0 ? [] : ordered.filter((note) => {
    const where = at.get(note.id)!;
    return where.top < to && where.top + (heights.current.get(note.id) ?? guess(note.id)) > from;
  });
  const files = drawn.flatMap((note): FileRef[] => (note.file?.kind === 'photo' && !note.file.from && !note.file.once ? [note.file] : []));
  const photos = useShownPhotos(files, onPhotoError);
  const measure = (id: string) => (event: LayoutChangeEvent) => {
    const height = Math.ceil(event.nativeEvent.layout.height);
    if (height <= 0 || Math.abs((heights.current.get(id) ?? -1) - height) < 1) return;
    heights.current.set(id, height);
    setMeasured((n) => n + 1);
  };
  return (
    <ScrollView
      ref={list}
      style={styles.fill}
      contentContainerStyle={ordered.length === 0 ? styles.none : undefined}
      onLayout={(event) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        setBox((was) => (was.width === w && was.height === h ? was : { width: w, height: h }));
      }}
      onScroll={(event) => {
        const next = Math.max(0, Math.floor(event.nativeEvent.contentOffset.y / half));
        setStep((was) => (was === next ? was : next));
      }}
      scrollEventThrottle={32}
      keyboardShouldPersistTaps="handled"
    >
      {ordered.length === 0 ? (
        empty
      ) : (
        <View style={{ height: tall + 2 * space.sm }}>
          {drawn.map((note) => {
            const where = at.get(note.id)!;
            return (
              <View key={note.id} onLayout={measure(note.id)} style={{ position: 'absolute', left: SIDE + where.left, top: space.sm + where.top, width }}>
                <NoteCard note={note} width={width} photo={note.file ? photos[note.file.id] : undefined} played={playing === note.id ? played : null} folder={all} lit={lit === note.id} now={now} acts={acts} />
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
});

/** Whether a tap opens a note's page: not one locked, nor one that is only a file or a voice message, which opens or plays itself. */
export const hasPage = (note: Note): boolean => !note.ev && !note.pin && (note.text !== '' || note.d !== undefined);

/** A note on a page of its own, in its colour: read, ticked and added to there. */
export function NotePage({ note, photo, photoState, playing, played, said, onClose, onTick, onAdd, onPin, onColor, onRemind, onEdit, onMore, onFolder, onPicture, onPlay }: {
  note: Note | null;
  photo?: string;
  photoState?: string;
  playing: boolean;
  played: number;
  /** What was last done or went wrong, said under the note. */
  said: ReactNode;
  onClose: () => void;
  onTick: (note: Note, line: number) => void;
  /** Adds a box to its list; false when it was not kept, and the words stay. */
  onAdd: (note: Note, words: string) => Promise<boolean>;
  onPin: (note: Note) => void;
  onColor: (note: Note, color: NoteColor | null) => void;
  onRemind: (note: Note) => void;
  onEdit: (note: Note) => void;
  onMore: (note: Note) => void;
  onFolder: (note: Note) => void;
  /** Its drawing or photo tapped. */
  onPicture: (note: Note) => void;
  onPlay: (note: Note) => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors, look } = useTheme();
  const paintOf = useCardPaint();
  // As it closes, the page still shows the note it had.
  const last = useRef<Note | null>(note);
  if (note) last.current = note;
  const shown = note ?? last.current;
  const paint = paintOf(shown?.c);
  return (
    <ScreenModal visible={note !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardPaddedView bottom={0} style={{ flex: 1, backgroundColor: paint.page }}>
        {shown ? (
          <>
            <View style={[styles.pageBar, { paddingTop: insets.top + 4 }]}>
              <IconButton label={t('Back')} onPress={onClose}>
                <BackIcon color={paint.ink} size={24} />
              </IconButton>
              <View style={styles.fill} />
              {/* In Easy-read view each has its word under it: these two are in the menu, so the words fit. */}
              {look.clear ? null : (
                <>
                  <IconButton label={shown.top ? t('Unpin') : t('Pin')} onPress={() => onPin(shown)}>
                    <View style={[styles.pinned, !!shown.top && { backgroundColor: withAlpha(paint.ink, 0.18) }]}>
                      <PinIcon color={paint.ink} size={19} />
                    </View>
                  </IconButton>
                  <IconButton label={t('Remind me')} onPress={() => onRemind(shown)}>
                    <BellIcon color={paint.ink} size={22} />
                  </IconButton>
                </>
              )}
              <IconButton label={t('Edit')} onPress={() => onEdit(shown)}>
                <PencilIcon color={paint.ink} size={22} />
              </IconButton>
              <IconButton label={t('More')} onPress={() => onMore(shown)}>
                <MoreIcon color={paint.ink} size={20} />
              </IconButton>
            </View>
            <ScrollView style={styles.fill} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
              <PageWords note={shown} ink={paint.ink} soft={paint.soft} onTick={(line) => onTick(shown, line)} onAdd={(words) => onAdd(shown, words)}>
                <PagePicture note={shown} photo={photo} state={photoState} ink={paint.ink} onPress={() => onPicture(shown)} />
                {shown.voice ? <CardVoice note={shown} ms={shown.voice.ms} played={playing ? played : null} ink={paint.ink} onPlay={onPlay} /> : null}
              </PageWords>
              {shown.due !== undefined ? (
                <View style={[styles.foot, { marginTop: space.sm }]}>
                  <BellIcon color={paint.ink} size={16} />
                  <Text color={paint.ink} style={styles.fill}>
                    {isWaiting(shown) ? t('Reminds you on {when}.', { when: laterLabel(shown.due) }) : t('Reminded you on {when}.', { when: laterLabel(shown.due) })}
                  </Text>
                </View>
              ) : null}
              <Text variant="caption" color={paint.soft} style={{ marginTop: space.sm }}>
                {[laterLabel(shown.at), shown.e !== undefined ? t('Edited') : '', shown.k ? t('Two versions kept') : ''].filter(Boolean).join(' · ')}
              </Text>
            </ScrollView>
            {said ? <View style={{ paddingHorizontal: space.xl, paddingVertical: space.sm, backgroundColor: colors.popover }}>{said}</View> : null}
            <View style={[styles.pageFoot, { backgroundColor: colors.popover, borderColor: colors.border, paddingBottom: insets.bottom + space.md }]}>
              <View style={styles.pageFootIn}>
                <ColorDots value={shown.c} onPick={(color) => onColor(shown, color)} />
                <Pressable onPress={() => onFolder(shown)} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfacePressed }]}>
                  <FolderIcon color={colors.text} size={22} />
                  <View style={styles.fill}>
                    <Text variant="bodyStrong">{t('Folder')}</Text>
                    <Text variant="caption" tone="muted" numberOfLines={1}>
                      {shown.folder ?? t('No folder')}
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>
          </>
        ) : null}
      </KeyboardPaddedView>
    </ScreenModal>
  );
}

function PagePicture({ note, photo, state, ink, onPress }: { note: Note; photo?: string; state?: string; ink: string; onPress: () => void }) {
  const [width, setWidth] = useState(0);
  const strokes = useMemo(() => (note.d ? unpackDrawing(note.d) : null), [note.d]);
  if (!note.d && !note.file) return null;
  const isPhoto = note.file?.kind === 'photo';
  const ratio = note.file?.w && note.file.h ? note.file.w / note.file.h : 4 / 3;
  return (
    <Pressable onPress={onPress} onLayout={(event) => setWidth(event.nativeEvent.layout.width)} accessibilityRole="button" accessibilityLabel={note.d ? t('Draw on it') : isPhoto ? t('Photo') : note.file?.name}>
      {note.d ? (
        <View style={styles.drawing}>{strokes && width > 0 ? <DrawnPage strokes={strokes} shown={width} /> : strokes ? null : <Text color={ink}>{t('This drawing cannot be shown.')}</Text>}</View>
      ) : isPhoto ? (
        <View style={{ width: '100%', aspectRatio: Math.max(0.6, ratio), borderRadius: radius.md, overflow: 'hidden', backgroundColor: withAlpha(ink, 0.08) }}>
          {photo && !note.file?.once ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={note.file?.hidden ? 40 : 0} /> : null}
        </View>
      ) : (
        <View style={styles.line}>
          <FileIcon color={ink} size={24} />
          <Text color={ink} style={styles.fill}>
            {[note.file?.name, state].filter(Boolean).join(' ')}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/** A note's words on its page: the title large, then `children`, then its boxes, items and words, and a new item for a list. */
function PageWords({ note, ink, soft, onTick, onAdd, children }: { note: Note; ink: string; soft: string; onTick: (line: number) => void; onAdd: (words: string) => Promise<boolean>; children: ReactNode }) {
  const { title, parts } = useMemo(() => titled(note.text), [note.text]);
  const hasList = parts.some((part) => part.kind === 'check');
  return (
    <>
      {title ? (
        <Text variant="title" color={ink} accessibilityRole="header" style={styles.pageTitle}>
          <LinkedText text={title} />
        </Text>
      ) : null}
      {children}
      {parts.map((part, i) => {
        if (part.kind === 'check') {
          return (
            <Pressable key={i} onPress={() => onTick(part.line)} accessibilityRole="checkbox" accessibilityState={{ checked: part.done }} aria-checked={part.done} accessibilityLabel={part.text} style={styles.pageCheck}>
              <Box done={part.done} ink={ink} size={26} />
              <Text color={part.done ? soft : ink} style={[styles.fill, styles.pageText, part.done && DONE]}>
                <LinkedText text={part.text} />
              </Text>
            </Pressable>
          );
        }
        return (
          <Text key={i} color={ink} accessibilityRole={part.kind === 'heading' ? 'header' : undefined} style={[styles.pageText, part.kind === 'heading' && styles.pageHeading]}>
            {part.kind === 'item' ? '•  ' : ''}
            <LinkedText text={part.text} />
          </Text>
        );
      })}
      {hasList ? <NewItem key={note.id} ink={ink} soft={soft} room={MAX_NOTE_TEXT - note.text.length} onAdd={onAdd} /> : null}
    </>
  );
}

function NewItem({ ink, soft, room, onAdd }: { ink: string; soft: string; room: number; onAdd: (words: string) => Promise<boolean> }) {
  const [words, setWords] = useState('');
  const going = useRef(false);
  const field = useRef<TextInputInstance>(null);
  const letters = useTheme().look;
  const add = async () => {
    const now = words.trim();
    if (!now || going.current) return;
    going.current = true;
    // Emptied at once for the next one; not kept, the words come back.
    setWords('');
    const kept = await onAdd(now);
    going.current = false;
    if (!kept) setWords((after) => after || now);
  };
  return (
    <View style={styles.pageCheck}>
      <Pressable onPress={() => (words.trim() ? void add() : field.current?.focus())} accessibilityRole="button" accessibilityLabel={t('New item')} hitSlop={10} style={styles.plus}>
        <PlusIcon color={soft} size={20} />
      </Pressable>
      <TextInput
        ref={field}
        value={words}
        onChangeText={setWords}
        onSubmitEditing={() => void add()}
        onBlur={() => void add()}
        submitBehavior="submit"
        returnKeyType="done"
        placeholder={t('New item')}
        placeholderTextColor={soft}
        accessibilityLabel={t('New item')}
        maxLength={Math.max(0, Math.min(500, room - 8))}
        style={[styles.fill, { color: ink, fontSize: letters.clear ? 17 * CLEAR_TEXT_SCALES[letters.clearSize] : 17, paddingVertical: 8 }]}
      />
    </View>
  );
}

export type NoteAction = { title: string; onPress: () => void; icon?: 'pin' | 'bell' | 'folder' | 'lock' | 'home' | 'pencil' | 'copy' | 'past' | 'top' | 'out' | 'eye' | 'two'; danger?: boolean };

const ICONS: Record<NonNullable<NoteAction['icon']>, (props: { color: string; size: number }) => ReactNode> = {
  pin: ({ color, size }) => <PinIcon color={color} size={size - 2} />,
  bell: BellIcon,
  folder: FolderIcon,
  lock: LockIcon,
  pencil: PencilIcon,
  copy: CopyIcon,
  past: LaterIcon,
  out: DownloadIcon,
  eye: EyeIcon,
  two: ({ color, size }) => <Line color={color} size={size} d="M4 5h6v14H4zM14 5h6v14h-6z" />,
  top: ({ color, size }) => <Line color={color} size={size} d="M5 4h14M12 20V8M7 13l5-5 5 5" />,
  home: ({ color, size }) => <Line color={color} size={size} d="M6 3.500h12A2.500 2.500 0 0 1 20.500 6v12a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 18V6A2.500 2.500 0 0 1 6 3.500zM8 8.500h8M8 12h8M8 15.500h5" />,
};

/** A note's menu: its colours on top, then all that can be done with it. The sheet closes first, so a question it asks shows. */
export function NoteMenu({ visible, line, color, onColor, actions, onClose }: { visible: boolean; line: string; color?: NoteColor; onColor?: (color: NoteColor | null) => void; actions: NoteAction[]; onClose: () => void }) {
  const { colors } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="heading" numberOfLines={2}>
        {line}
      </Text>
      {onColor ? <ColorDots value={color} onPick={onColor} /> : null}
      <View>
        {actions.map((action) => {
          const ink = action.danger ? colors.danger : colors.text;
          const Icon = action.danger ? TrashIcon : action.icon ? ICONS[action.icon] : null;
          return (
            <Pressable
              key={action.title}
              onPress={() => {
                onClose();
                setTimeout(action.onPress, 300);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfacePressed }]}
            >
              <View style={styles.rowIcon}>{Icon ? <Icon color={ink} size={20} /> : null}</View>
              <Text variant="bodyStrong" color={ink} style={styles.fill}>
                {action.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

/** Asked before a note goes on the home screen: what it means, and the note it would take the place of. */
export function HomeAsk({ note, taken, onYes, onClose }: { note: Note | null; taken: boolean; onYes: (note: Note) => void; onClose: () => void }) {
  const paint = useCardPaint()(note?.c);
  const words = useMemo(() => cardWords(note?.text ?? ''), [note]);
  const { done, all } = checksOf(note?.text ?? '');
  return (
    <Sheet visible={note !== null} onClose={onClose} title={t('Show it on the home screen?')}>
      <View style={[styles.card, { backgroundColor: paint.top, borderColor: paint.edge, borderWidth: 1 }]}>
        <Text variant="bodyStrong" color={paint.ink} numberOfLines={2}>
          {words.title || words.body || words.checks[0]?.text}
        </Text>
        {all > 0 ? (
          <Text color={paint.soft} style={styles.small}>
            {t('{done} of {all} done', { done, all })}
          </Text>
        ) : null}
      </View>
      <Text>{t('Whoever sees your screen reads it, and its words stay on the phone without the password of Erevos. Your other notes do not change.')}</Text>
      <Text variant="caption" tone="muted">
        {t('Notes with a PIN and notes of hidden chats never go there.')}
      </Text>
      {taken ? <Text variant="caption">{t('It takes the place of the note that is there now.')}</Text> : null}
      <Button title={t('Put it there')} onPress={() => note && onYes(note)} />
      <Button title={t('Cancel')} kind="secondary" onPress={onClose} />
    </Sheet>
  );
}

/** What is left of a note's days in the Trash, one at least. */
export const daysLeft = (at: number, now = Date.now()): number => Math.max(1, Math.ceil((at + BIN_FOR_MS - now) / 86_400_000));

/** The Trash: the notes deleted in the last 30 days, each brought back with a tap. */
export function NoteBin({ visible, at, onClose }: { visible: boolean; at?: NotesAt; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const paintOf = useCardPaint();
  const [bin, setBin] = useState<Binned[] | null>(null);
  const [looked, setLooked] = useState<Binned | null>(null);
  const [failed, setFailed] = useState('');
  const where = useRef(at);
  where.current = at;
  useEffect(() => {
    if (!visible) return;
    let live = true;
    const load = () => void notesBin(where.current).then((list) => live && setBin(list), (error) => live && setFailed(t('Cannot read your notes. {error}', { error: plainError(error) })));
    setFailed('');
    load();
    const off = onNotesChanged(load);
    return () => {
      live = false;
      off();
      setBin(null);
      setLooked(null);
    };
  }, [visible]);
  const run = async (what: () => Promise<unknown>) => {
    setFailed('');
    setLooked(null);
    try {
      await what();
    } catch (error) {
      setFailed(t('Not saved. {error}', { error: plainError(error) }));
    }
  };
  const back = (one: Binned) =>
    void run(async () => {
      if (!(await fromBin(one.note.id, where.current))) setFailed(t('This note is gone.'));
    });
  const empty = async () => {
    if (!(await confirm(t('Empty the Trash'), t('Its notes are deleted for good, from your linked devices too, and cannot be brought back.'), t('Empty the Trash')))) return;
    await run(() => dropBin(undefined, where.current));
  };
  const dropOne = async (one: Binned) => {
    setLooked(null);
    if (!(await confirm(t('Delete this note?'), t('It is deleted for good, from your linked devices too, and cannot be brought back.'), t('Delete')))) return;
    await run(() => dropBin([one.note.id], where.current));
  };
  return (
    <ScreenModal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[styles.pageBar, { paddingTop: insets.top + 4 }]}>
          <IconButton label={t('Back')} onPress={onClose}>
            <BackIcon color={colors.text} size={24} />
          </IconButton>
          <View style={styles.fill}>
            <Text variant="heading" accessibilityRole="header">
              {t('Trash')}
            </Text>
            <Text variant="caption" tone="muted">
              {t('Each goes by itself after 30 days')}
            </Text>
          </View>
        </View>
        <ScrollView style={styles.fill} contentContainerStyle={[styles.binList, { paddingBottom: insets.bottom + space.xl }]}>
          {failed ? <Text color={colors.danger}>{failed}</Text> : null}
          {bin && bin.length === 0 ? (
            <View style={styles.binNone}>
              <TrashIcon color={colors.textMuted} size={44} />
              <Text tone="muted" style={{ textAlign: 'center' }}>
                {t('The Trash is empty.')}
              </Text>
            </View>
          ) : null}
          {(bin ?? []).map((one) => {
            const paint = paintOf(one.note.c);
            const [first, second] = binLines(one.note);
            return (
              <View key={one.note.id} style={[styles.binRow, { backgroundColor: paint.top, borderColor: paint.edge }]}>
                <Pressable onPress={() => setLooked(one)} accessibilityRole="button" style={({ pressed }) => [styles.binWords, pressed && styles.pressed]}>
                  <Text variant="bodyStrong" color={paint.ink} numberOfLines={1}>
                    {first}
                  </Text>
                  {second ? (
                    <Text color={paint.ink} numberOfLines={1} style={styles.small}>
                      {second}
                    </Text>
                  ) : null}
                  <Text color={paint.soft} style={styles.footText}>
                    {plural(daysLeft(one.at), '{n} day left', '{n} days left')}
                  </Text>
                </Pressable>
                <Pressable onPress={() => back(one)} accessibilityRole="button" accessibilityLabel={`${t('Bring back')}: ${first}`} style={({ pressed }) => [styles.binBack, pressed && styles.pressed]}>
                  <BackAgainIcon color={paint.ink} />
                  <Text color={paint.ink} style={styles.footText}>
                    {t('Bring back')}
                  </Text>
                </Pressable>
              </View>
            );
          })}
          {bin && bin.length > 0 ? <Button title={t('Empty the Trash')} kind="danger" onPress={() => void empty()} /> : null}
        </ScrollView>
      </View>
      <Sheet visible={looked !== null} onClose={() => setLooked(null)} title={looked ? binLines(looked.note)[0] : undefined}>
        {looked && !looked.note.pin && looked.note.text ? <NoteText text={looked.note.text} ink={{ color: colors.text }} /> : null}
        {looked?.note.d ? <BinDrawing d={looked.note.d} /> : null}
        {looked ? <Button title={t('Bring back')} onPress={() => back(looked)} /> : null}
        {looked ? <Button title={t('Delete now')} kind="danger" onPress={() => void dropOne(looked)} /> : null}
      </Sheet>
    </ScreenModal>
  );
}

function BinDrawing({ d }: { d: string }) {
  const strokes = useMemo(() => unpackDrawing(d), [d]);
  return strokes ? (
    <View style={[styles.drawing, { alignSelf: 'flex-start' }]}>
      <DrawnPage strokes={strokes} shown={260} />
    </View>
  ) : null;
}

/** The two lines of a note in the Trash. */
function binLines(note: Note): [string, string] {
  if (note.pin) return [t('Locked note'), t('Opens with its PIN')];
  const words = cardWords(note.text);
  const more = [words.checks.map((one) => one.text).join(', '), words.body.replace(/\n/g, ' ')].filter(Boolean);
  const what = note.voice ? `${t('Voice message')} · ${voiceDuration(note.voice.ms)}` : note.d ? t('Drawing') : (note.file?.name ?? '');
  const lines = [words.title, ...more, what].filter(Boolean);
  return [lines[0] ?? '', lines[1] ?? ''];
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  none: { flexGrow: 1 },
  pressed: { opacity: 0.7 },
  card: { borderRadius: CORNER, padding: PAD, gap: 7, overflow: 'hidden' },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 21 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  drawing: { borderRadius: radius.sm, overflow: 'hidden' },
  checks: { gap: 7 },
  check: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  item: { fontSize: 15, lineHeight: 19 },
  small: { fontSize: 14, lineHeight: 20 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footText: { fontSize: 12.5, lineHeight: 17, fontWeight: '600' },
  voice: { gap: 5 },
  bars: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 3, height: 28, overflow: 'hidden' },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', maxWidth: 420 },
  dotsClear: { maxWidth: 288, justifyContent: 'flex-start', columnGap: 20, rowGap: 4 },
  dotRing: { width: 38, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dotClear: { width: 56, height: 56, borderRadius: 28 },
  dot: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pageBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingBottom: 4, width: '100%', maxWidth: 760, alignSelf: 'center' },
  pinned: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  page: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.xl, gap: space.md },
  pageTitle: { fontSize: 29, lineHeight: 36 },
  pageText: { fontSize: 17, lineHeight: 25 },
  pageHeading: { fontSize: 20, lineHeight: 27, fontWeight: '700' },
  pageCheck: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 40 },
  plus: { width: 26, height: 40, alignItems: 'center', justifyContent: 'center' },
  pageFoot: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md, paddingHorizontal: space.lg },
  pageFootIn: { width: '100%', maxWidth: 728, alignSelf: 'center', gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48, paddingVertical: 8, paddingHorizontal: space.sm, borderRadius: radius.md },
  rowIcon: { width: 24, alignItems: 'center' },
  binList: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: space.lg, gap: 10 },
  binNone: { alignItems: 'center', gap: space.md, paddingVertical: 80 },
  binRow: { flexDirection: 'row', alignItems: 'stretch', borderRadius: CORNER, borderWidth: 1, overflow: 'hidden' },
  binWords: { flex: 1, minWidth: 0, gap: 2, padding: PAD },
  binBack: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: PAD, minWidth: 92 },
});
