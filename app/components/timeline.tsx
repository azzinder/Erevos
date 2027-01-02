// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, useWindowDimensions, View } from 'react-native';

import { locale, plural, t } from '../lib/i18n';
import type { Note } from '../lib/myself';
import { monthName } from '../lib/month-name';
import { noteTitle } from '../lib/note-title';
import { apartOf, opensAt, rowHeights, rowOfMonth, rowStarts, timelineOf, yearsOf, type TimelineRow } from '../lib/timeline';
import { CLEAR_TEXT_SCALES } from '../theme/clear';
import { radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { IconButton } from './composer';
import { BackIcon, ChevronIcon, FileIcon, FolderIcon, LockIcon, MicIcon, PencilIcon, PhotoIcon } from './icons';
import { MyselfFace } from './myself-face';
import { Text } from './ui';

// The Timeline of Chat with myself: a year of notes on one page, in the order
// they were written, along a line with a dot for each month; of all the notes, or of the folder
// chosen above. Over it the year's twelve months as bars, so the full ones and the empty ones are
// seen at once; a month tapped is gone to. The few notes set apart stay at the year's top. Each note is its first words, and opens among the notes.

/** Where it was left: the year, and the note gone to from it. */
export type TimelinePlace = { year: number; note?: string };

const BARS = 30;

function dayName(at: number): string {
  try {
    return new Date(at).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric' });
  } catch {
    return String(new Date(at).getDate());
  }
}

function shortDate(at: number): string {
  try {
    return new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
  } catch {
    return dayName(at);
  }
}

/** What marks a note set apart; a screen reader has it in words from what it is in. */
function Star() {
  const { colors } = useTheme();
  return (
    <Text variant="caption" style={{ color: colors.primary }}>
      ★
    </Text>
  );
}

/** What a note holds besides words, as a small sign. */
function Sign({ note, color }: { note: Note; color: string }) {
  if (note.pin) return <LockIcon color={color} size={15} />;
  if (note.voice) return <MicIcon color={color} size={15} />;
  if (note.d) return <PencilIcon color={color} size={15} />;
  if (note.file) return note.file.kind === 'photo' ? <PhotoIcon color={color} size={15} /> : <FileIcon color={color} size={15} />;
  return null;
}

export function Timeline({ notes, folder, place, onPlace, onNote, onHold }: {
  notes: readonly Note[];
  /** The folder chosen, or null for all the notes. */
  folder: string | null;
  place: TimelinePlace | null;
  onPlace: (place: TimelinePlace) => void;
  onNote: (id: string) => void;
  /** A note held: its menu, as in Notes. */
  onHold: (note: Note) => void;
}) {
  const { colors, look } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const scale = Math.max(1, fontScale) * (look.clear ? CLEAR_TEXT_SCALES[look.clearSize] : 1);
  const [now] = useState(Date.now);
  const thisYear = new Date(now).getFullYear();
  const [year, setYear] = useState(place?.year ?? thisYear);
  const years = useMemo(() => yearsOf(notes, now), [notes, now]);
  const { rows, counts, total } = useMemo(() => timelineOf(notes, year, folder, now), [notes, year, folder, now]);
  const apart = useMemo(() => apartOf(notes, year, folder), [notes, year, folder]);
  // Side by side as cards; one alone, or with large letters on a narrow screen, as lines.
  const cards = apart.length > 1 && width / scale >= 300;
  const open = (note: Note) => {
    onPlace({ year, note: note.id });
    onNote(note.id);
  };
  const heights = useMemo(() => rowHeights(scale), [scale]);
  const starts = useMemo(() => rowStarts(rows, heights), [rows, heights]);
  const most = Math.max(1, ...counts);
  const list = useRef<FlatList<TimelineRow<Note>>>(null);
  const before = years.findLast((one) => one < year);
  const after = years.find((one) => one > year);
  const turn = (to: number | undefined) => {
    if (to === undefined) return;
    setYear(to);
    onPlace({ year: to });
  };
  const goTo = (month: number) => {
    const index = rowOfMonth(rows, month);
    if (index >= 0) list.current?.scrollToIndex({ index, animated: true });
  };
  const line = withAlpha(colors.primary, 0.35);
  const days = Math.round(58 * scale);

  const draw = (row: TimelineRow<Note>, first: boolean, last: boolean) => {
    const dot = row.kind === 'month' ? 14 : 7;
    const rail = (
      <View style={{ width: 20, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', top: first ? '50%' : 0, bottom: last ? '50%' : 0, width: 2, backgroundColor: line }} />
        <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: row.kind === 'empty' ? colors.background : colors.primary, ...(row.kind === 'empty' ? { borderWidth: 1.5, borderColor: line } : {}) }} />
      </View>
    );
    const frame = { height: heights[row.kind], flexDirection: 'row' as const, alignItems: 'center' as const, gap: space.sm };
    if (row.kind === 'month') {
      return (
        <View style={frame} accessible accessibilityRole="header" accessibilityLabel={`${monthName(row.month, 'long')}, ${plural(row.count, '{n} note', '{n} notes')}`}>
          <View style={{ width: days }} />
          {rail}
          <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
            {monthName(row.month, 'long')}
          </Text>
          <Text variant="caption" tone="muted">
            {row.count}
          </Text>
        </View>
      );
    }
    if (row.kind === 'empty') {
      const name = row.month === row.last ? monthName(row.month, 'long') : `${monthName(row.month, 'long')} – ${monthName(row.last, 'long')}`;
      return (
        <View style={frame} accessible accessibilityLabel={`${name}, ${t('No notes')}`}>
          <View style={{ width: days }} />
          {rail}
          <Text variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
            {name}
          </Text>
        </View>
      );
    }
    const { note } = row;
    const title = noteTitle(note);
    const day = dayName(note.at);
    return (
      <Pressable
        onPress={() => open(note)}
        onLongPress={() => onHold(note)}
        accessibilityRole="button"
        accessibilityHint={t('Hold for more')}
        accessibilityLabel={[note.hl ? t('Set apart') : '', day, title, folder === null ? note.folder : ''].filter(Boolean).join(', ')}
        style={({ pressed }) => [frame, { borderRadius: radius.md, backgroundColor: pressed ? colors.surfacePressed : undefined }]}
      >
        <Text variant="caption" tone="muted" numberOfLines={1} style={{ width: days, textAlign: 'right' }}>
          {row.day ? day : ''}
        </Text>
        {rail}
        {note.hl ? <Star /> : null}
        <Sign note={note} color={colors.textMuted} />
        <Text numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
          {title}
        </Text>
        {/* With large letters on a narrow screen the words come first: the folder is in the strip above, and said to a screen reader. */}
        {folder === null && note.folder && width / scale >= 300 ? (
          <Text variant="caption" tone="muted" numberOfLines={1} style={{ maxWidth: '30%' }}>
            {note.folder}
          </Text>
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm }}>
        <IconButton label={t('The year before')} disabled={before === undefined} onPress={() => turn(before)}>
          <BackIcon color={before === undefined ? colors.textFaint : colors.text} size={20} />
        </IconButton>
        <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${year}, ${plural(total, '{n} note', '{n} notes')}`}>
          <Text variant="heading">{String(year)}</Text>
          <Text variant="caption" tone="muted">
            {plural(total, '{n} note', '{n} notes')}
          </Text>
        </View>
        <IconButton label={t('The year after')} disabled={after === undefined} onPress={() => turn(after)}>
          <ChevronIcon color={after === undefined ? colors.textFaint : colors.text} size={20} />
        </IconButton>
      </View>
      <View style={{ flexDirection: 'row', paddingHorizontal: space.md, paddingBottom: space.xs, borderBottomWidth: 1, borderColor: withAlpha(colors.border, 0.6) }}>
        {counts.map((count, month) => (
          <Pressable
            key={month}
            disabled={count === 0}
            onPress={() => goTo(month)}
            accessibilityRole="button"
            accessibilityLabel={`${monthName(month, 'long')}, ${count === 0 ? t('No notes') : plural(count, '{n} note', '{n} notes')}`}
            style={({ pressed }) => ({ flex: 1, minWidth: 0, alignItems: 'center', gap: 3, paddingTop: 4, paddingBottom: 4, borderRadius: radius.sm, backgroundColor: pressed ? colors.surfacePressed : undefined })}
          >
            <View style={{ height: BARS, justifyContent: 'flex-end' }}>
              <View style={{ width: 12, borderRadius: 4, height: count === 0 ? 3 : Math.max(7, Math.round((count / most) * BARS)), backgroundColor: count === 0 ? withAlpha(colors.textMuted, 0.3) : colors.primary }} />
            </View>
            <Text variant="caption" tone={count === 0 ? 'faint' : 'muted'} numberOfLines={1}>
              {monthName(month, 'narrow')}
            </Text>
          </Pressable>
        ))}
      </View>
      {apart.length > 0 ? (
        <View style={{ flexDirection: cards ? 'row' : 'column', flexWrap: cards ? 'wrap' : 'nowrap', gap: cards ? space.sm : 0, paddingHorizontal: space.md, paddingVertical: space.sm, borderBottomWidth: 1, borderColor: withAlpha(colors.border, 0.6) }}>
          {apart.map((note) => {
            const title = noteTitle(note);
            const day = shortDate(note.at);
            return (
              <Pressable
                key={note.id}
                onPress={() => open(note)}
                onLongPress={() => onHold(note)}
                accessibilityRole="button"
                accessibilityHint={t('Hold for more')}
                accessibilityLabel={[t('Set apart'), day, title].join(', ')}
                style={({ pressed }) => ({
                  minWidth: 0,
                  minHeight: 44,
                  borderRadius: radius.md,
                  backgroundColor: pressed ? colors.surfacePressed : cards ? withAlpha(colors.primary, 0.08) : undefined,
                  ...(cards
                    ? { flexGrow: 1, flexShrink: 1, flexBasis: '28%', gap: 2, padding: space.sm, borderWidth: 1, borderColor: line }
                    : { flexDirection: 'row' as const, alignItems: 'center' as const, gap: space.sm, paddingHorizontal: space.xs }),
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Star />
                  <Sign note={note} color={colors.textMuted} />
                  <Text variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {day}
                  </Text>
                </View>
                <Text variant={cards ? 'caption' : 'body'} numberOfLines={cards ? 3 : 1} style={cards ? undefined : { flex: 1, minWidth: 0 }}>
                  {title}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {total === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl }}>
          {folder === null ? <MyselfFace size={64} /> : <FolderIcon color={colors.textMuted} size={48} />}
          <Text tone="muted" style={{ textAlign: 'center', maxWidth: 360 }}>
            {folder === null ? t('No notes in {year} yet. What you write in Notes shows here, each on the day it was written.', { year }) : t('Nothing in “{folder}” in {year}.', { folder, year })}
          </Text>
        </View>
      ) : (
        <FlatList
          // Each year, and each folder, is a list of its own, opened at its own place.
          key={`${year}|${folder ?? ''}`}
          ref={list}
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={({ item, index }) => draw(item, index === 0, index === rows.length - 1)}
          getItemLayout={(_, index) => ({ index, offset: starts[index], length: starts[index + 1] - starts[index] })}
          initialScrollIndex={opensAt(rows, year === thisYear && folder === null, place?.year === year ? place.note : undefined)}
          contentContainerStyle={{ paddingRight: space.lg, paddingBottom: 48 }}
          // As in every list here: Android's clipping of rows off the screen closed Erevos on Fabric.
          removeClippedSubviews={false}
          initialNumToRender={20}
          windowSize={11}
        />
      )}
    </View>
  );
}
