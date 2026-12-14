// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { rowTime } from '../lib/inbox';
import { mark, t } from '../lib/i18n';
import { FIND_KINDS, FIND_WHENS, markOf, type FindFilter, type FindKind, type FindWhen, type Found } from '../lib/message-search';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

import { SHOWN_PHOTOS, useShownPhotos } from './attachment';
import { ChevronIcon } from './icons';
import { Chip, Sheet, Text } from './ui';

// The home screen's search, narrowed (#145 Κ): chips under the search field for what kind of message
// (photos, links, voice messages, files), how far back, in which chat and from whom. What is found
// shows the words around the search, the words themselves lit, and the photos found as a grid of
// their own. All of it is looked through on this device: nothing goes to a server (lib/message-search.ts).

const KIND_WORDS: Record<FindKind, string> = { photo: mark('Photos'), link: mark('Links'), voice: mark('Voice messages'), file: mark('Files') };
const WHEN_WORDS: Record<FindWhen, string> = { day: mark('Today'), week: mark('Last 7 days'), month: mark('Last 30 days'), year: mark('Last year') };

/** Whether anything narrows the search. */
export function filtered(filter: FindFilter): boolean {
  return !!filter.kind || !!filter.when || filter.peer !== undefined || filter.by !== undefined;
}

export function SearchFilters({ filter, onChange, chats, people, onChoosing }: {
  filter: FindFilter;
  onChange: (filter: FindFilter) => void;
  /** The chats to choose from: their peer and name. */
  chats: { peer: string; name: string }[];
  /** Who wrote, to choose from: '' is you. */
  people: { by: string; name: string }[];
  /** Told true as one of the two lists opens over the search, and false as it closes, or as these go with it open. */
  onChoosing?: (open: boolean) => void;
}) {
  const colors = useColors();
  const [choosing, setChoosing] = useState<'chat' | 'by' | null>(null);
  // The list takes the keyboard from the search's field: the search is told it is its own list (#225).
  const tell = useRef(onChoosing);
  tell.current = onChoosing;
  const listOpen = choosing !== null;
  useEffect(() => {
    if (!listOpen) return;
    tell.current?.(true);
    return () => tell.current?.(false);
  }, [listOpen]);
  const chatName = filter.peer !== undefined ? chats.find((c) => c.peer === filter.peer)?.name : undefined;
  const byName = filter.by !== undefined ? (filter.by === '' ? t('You') : people.find((p) => p.by === filter.by)?.name) : undefined;
  const set = (change: Partial<FindFilter>) => {
    const next = { ...filter, ...change };
    for (const key of Object.keys(next) as (keyof FindFilter)[]) if (next[key] === undefined) delete next[key];
    onChange(next);
  };
  const pick = (label: string, chosen: boolean, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.pick,
        { borderColor: chosen ? colors.primary : colors.border, backgroundColor: chosen ? withAlpha(colors.primary, 0.14) : pressed ? colors.surfaceAlt : colors.surface },
      ]}
    >
      <Text variant="label" numberOfLines={1} color={chosen ? colors.accentText : colors.text} style={{ fontSize: 14, maxWidth: 160 }}>
        {label}
      </Text>
      <ChevronIcon color={chosen ? colors.accentText : colors.textMuted} size={14} down />
    </Pressable>
  );
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
        {FIND_KINDS.map((kind) => (
          <Chip key={kind} label={t(KIND_WORDS[kind])} selected={filter.kind === kind} onPress={() => set({ kind: filter.kind === kind ? undefined : kind })} />
        ))}
        <View style={[styles.split, { backgroundColor: colors.border }]} />
        {pick(chatName ? chatName : t('In which chat'), chatName !== undefined, () => setChoosing('chat'))}
        {pick(byName ? byName : t('From whom'), byName !== undefined, () => setChoosing('by'))}
        <View style={[styles.split, { backgroundColor: colors.border }]} />
        {FIND_WHENS.map((when) => (
          <Chip key={when} label={t(WHEN_WORDS[when])} selected={filter.when === when} onPress={() => set({ when: filter.when === when ? undefined : when })} />
        ))}
        {filtered(filter) ? <Chip label={t('Clear filters')} onPress={() => onChange({})} /> : null}
      </ScrollView>
      <Sheet visible={choosing !== null} onClose={() => setChoosing(null)} title={choosing === 'chat' ? t('In which chat') : t('From whom')}>
        <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 2 }} keyboardShouldPersistTaps="handled">
          {(choosing === 'chat'
            ? [{ key: '*', name: t('All chats'), on: filter.peer === undefined, go: () => set({ peer: undefined }) }, ...chats.map((c) => ({ key: c.peer, name: c.name, on: filter.peer === c.peer, go: () => set({ peer: c.peer }) }))]
            : [
                { key: '*', name: t('Anyone'), on: filter.by === undefined, go: () => set({ by: undefined }) },
                { key: '', name: t('You'), on: filter.by === '', go: () => set({ by: '' }) },
                ...people.filter((p) => p.by !== '').map((p) => ({ key: p.by, name: p.name, on: filter.by === p.by, go: () => set({ by: p.by }) })),
              ]
          ).map((row) => (
            <Pressable
              key={row.key}
              onPress={() => {
                row.go();
                setChoosing(null);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: row.on }}
              style={({ pressed }) => [styles.choice, { backgroundColor: row.on ? withAlpha(colors.primary, 0.14) : pressed ? colors.surfacePressed : 'transparent' }]}
            >
              <Text variant={row.on ? 'bodyStrong' : 'body'} numberOfLines={1} color={row.on ? colors.accentText : colors.text}>
                {row.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </>
  );
}

/** A line found with the search's words lit, the words before it cut short to keep them in sight. */
export function LitLine({ line, query, starred = false }: { line: string; query: string; starred?: boolean }) {
  const colors = useColors();
  const lit = markOf(line, query);
  if (!lit) return <Text numberOfLines={3}>{starred ? `★ ${line}` : line}</Text>;
  return (
    <Text numberOfLines={3}>
      {starred ? '★ ' : ''}
      {lit.before}
      <Text variant="bodyStrong" color={colors.accentText} style={{ backgroundColor: withAlpha(colors.primary, 0.2), borderRadius: 4 }}>
        {lit.hit}
      </Text>
      {lit.after}
    </Text>
  );
}

/** The photos found, as a grid of their own; a tap opens the chat at one. */
export function FoundPhotos({ hits, now, nameOf, onOpen }: { hits: Found[]; now: number; nameOf: (hit: Found) => string; onOpen: (hit: Found) => void }) {
  const colors = useColors();
  const window = useWindowDimensions();
  // A few at a time, newest first, as a chat reads only SHOWN_PHOTOS (components/attachment.tsx):
  // each is a whole photo read into memory. More shows a few more.
  const [most, setMost] = useState(SHOWN_PHOTOS);
  const shown = hits.slice(0, most);
  // A photo to see once is read only when opened (lib/see-once.ts): here a plain tile.
  const files = shown.flatMap((hit) => (hit.photo && !hit.photo.once && !hit.photo.from ? [hit.photo] : []));
  const photos = useShownPhotos(files, () => undefined);
  const width = Math.min(window.width, 760) - space.lg * 2;
  const columns = width >= 560 ? 4 : 3;
  const side = Math.floor((width - (columns - 1) * GAP) / columns);
  return (
    <View style={styles.grid}>
      {shown.map((hit) => {
        const uri = hit.photo && !hit.photo.once ? photos[hit.photo.id] : undefined;
        return (
          <Pressable
            key={`${hit.peer}|${hit.tag}`}
            onPress={() => onOpen(hit)}
            accessibilityRole="button"
            accessibilityLabel={`${t('Photo')}, ${nameOf(hit)}, ${rowTime(hit.at, now)}`}
            style={({ pressed }) => [{ width: side, height: side, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.8 : 1 }]}
          >
            {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" resizeMethod="resize" blurRadius={hit.photo?.hidden ? 40 : undefined} /> : null}
            <View style={[styles.photoFoot, { backgroundColor: withAlpha('#000000', 0.45) }]}>
              <Text variant="caption" numberOfLines={1} color="#FFFFFF" style={{ fontSize: 11 }}>
                {nameOf(hit)}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {hits.length > most ? (
        <Pressable
          onPress={() => setMost((n) => n + SHOWN_PHOTOS)}
          accessibilityRole="button"
          style={({ pressed }) => [{ width: side, height: side, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.8 : 1 }]}
        >
          <Text variant="label" color={colors.accentText}>
            {t('More')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const GAP = 6;

const styles = StyleSheet.create({
  chips: { gap: space.sm, paddingVertical: space.xs, alignItems: 'center' },
  split: { width: 1, height: 22, marginHorizontal: 2 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, minHeight: 38, borderRadius: radius.chip, borderWidth: 1 },
  choice: { paddingVertical: space.sm + 4, paddingHorizontal: space.sm, borderRadius: radius.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  photoFoot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 3 },
});
