// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { plainFace, type CardFace } from '../lib/card-face';
import { dropFaces, faceOf, readFaces } from '../lib/card-faces';
import type { CardKind } from '../lib/collection-card';
import { onCollectionMemoryDropped } from '../lib/collection-memory';
import { fileLook } from '../lib/collection-view';
import { tap } from '../lib/haptics';
import { t } from '../lib/i18n';
import type { CollectionItem } from '../lock/collection-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { CARD_RATIO, CardGround, CardHead, sideText, useCardScale } from './card-look';
import { BarcodeView } from './collection-pass';
import { CheckIcon, PlusIcon } from './icons';
import { Text } from './ui';

// Cards of the Collection (app/collection.tsx) as cards (components/card-look.tsx), in two lists,
// as the Collection's settings say: a stack, the first one open and only the top of each other one
// showing, no barcode until a card is tapped; or each card large with its barcode. Above them which
// ones show (all, membership cards, tickets, identity cards), and + for a new one. Each face is read
// from its own file as the list shows (lib/card-faces.ts), by its file's name until then.

/** Which cards show. */
export type CardFilter = 'all' | CardKind;

const SIDE = 14;
const GAP = 12;
/** The top of a card, all that shows of those in the stack. */
const TOP = 64;
/** The barcode on a large card. */
const CODE = 134;

/** The faces of the cards listed, read as they show; `fresh` counts each time what was held in memory went. */
export function useCardFaces(items: CollectionItem[], shown: boolean, fresh: number): (item: CollectionItem) => CardFace {
  const [, setRead] = useState(0);
  useEffect(() => {
    if (!shown) return;
    return readFaces(items, () => setRead((n) => n + 1));
  }, [items, shown, fresh]);
  useEffect(() => {
    const stop = onCollectionMemoryDropped(dropFaces);
    return () => {
      stop();
      dropFaces();
    };
  }, []);
  return (item) => faceOf(item) ?? plainFace(item.file.name, fileLook(item) === 'pass');
}

/** The cards a filter shows: one not read shows under All, and a pass under Tickets too. */
export const filtered = (items: CollectionItem[], filter: CardFilter): CollectionItem[] =>
  filter === 'all' ? items : items.filter((item) => (faceOf(item)?.kind ?? (fileLook(item) === 'pass' ? 'ticket' : null)) === filter);

/** The row above the cards: which ones show, and + for a new one. */
export function CardFilters({ filter, onFilter, onAdd }: { filter: CardFilter; onFilter: (filter: CardFilter) => void; onAdd?: () => void }) {
  const colors = useColors();
  const options: [CardFilter, string][] = [
    ['all', t('All cards')],
    ['member', t('Membership')],
    ['ticket', t('Tickets')],
    ['id', t('Identity')],
  ];
  return (
    <View style={styles.filters}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.grow} contentContainerStyle={styles.filterRow} keyboardShouldPersistTaps="handled">
        {options.map(([key, label]) => {
          const on = key === filter;
          return (
            <Pressable
              key={key}
              onPress={() => {
                tap();
                onFilter(key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              hitSlop={{ left: 8, right: 8 }}
              style={({ pressed }) => [styles.filter, { borderBottomColor: on ? colors.primary : 'transparent' }, pressed && { opacity: 0.6 }]}
            >
              <Text variant="label" color={on ? colors.text : colors.textMuted} style={styles.filterText}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {onAdd ? (
        <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel={t('New card')} hitSlop={6} style={({ pressed }) => [styles.add, { backgroundColor: colors.primary }, pressed && { opacity: 0.85 }]}>
          <PlusIcon color={colors.onPrimary} size={22} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** One card of the list. In the stack (`large` false) the first is whole, the others show their top, each over the one before, and the last is whole too. */
export function CardRow({
  face,
  large,
  first,
  last,
  width,
  starred,
  on,
  choosing,
  onPress,
  onLongPress,
  onMenu,
}: {
  face: CardFace;
  large: boolean;
  first: boolean;
  last: boolean;
  width: number;
  starred: boolean;
  on: boolean;
  choosing: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onMenu: () => void;
}) {
  const colors = useColors();
  const scale = useCardScale();
  const wide = Math.min(width - SIDE * 2, 480);
  const top = Math.round(TOP * scale);
  const whole = Math.round((wide / CARD_RATIO) * Math.min(scale, 1.3));
  const code = large && face.barcode !== null;
  const body = first || large;
  const height = code ? top + CODE + SIDE : whole;
  // The room it takes in the list: a card of the stack only its top, the next one lies over the rest.
  const room = body || last ? height + GAP : top;
  const side = sideText(face);
  const mark = choosing ? (
    <View style={[styles.mark, { borderColor: face.ink }, on && { backgroundColor: face.ink }]}>{on ? <CheckIcon color={face.ground} size={14} /> : null}</View>
  ) : undefined;
  const barcode = useMemo(() => (code && face.barcode ? { ...face.barcode, alt: '' } : null), [code, face.barcode]);
  return (
    <View style={{ height: room, width: wide, alignSelf: 'center' }}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="button"
        accessibilityLabel={[face.name || t('Card'), side.replace('•••• ', '')].filter(Boolean).join(', ')}
        accessibilityHint={face.scans ? t('Shows its barcode') : undefined}
        accessibilityState={{ selected: on }}
        accessibilityActions={[{ name: 'menu', label: t('More') }]}
        onAccessibilityAction={(event) => (event.nativeEvent.actionName === 'menu' ? onMenu() : undefined)}
        style={({ pressed }) => [{ height, borderRadius: 20, boxShadow: body ? undefined : '0px -5px 14px rgba(0,0,0,0.22)' }, pressed && { transform: [{ scale: 0.985 }] }]}
      >
        <CardGround ground={face.ground} ink={face.ink} name={face.name} style={[styles.whole, on && { borderWidth: 3, borderColor: colors.primary }]}>
          <CardHead face={face} starred={starred} side={body && !code ? '' : side} mark={mark} height={top} />
          {code && barcode ? (
            <View style={styles.code}>
              <BarcodeView barcode={barcode} width={wide - SIDE * 2} height={CODE - space.sm * 2} light={false} />
            </View>
          ) : body ? (
            <>
              {face.lines.length > 0 ? (
                <View style={styles.lines}>
                  {face.lines.map((line, i) => (
                    <View key={`${i}-${line.label}`} style={styles.line}>
                      {line.label ? (
                        <Text variant="caption" color={face.ink} numberOfLines={1}>
                          {line.label}
                        </Text>
                      ) : null}
                      <Text variant="bodyStrong" color={face.ink} numberOfLines={1}>
                        {line.value}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
              <View style={styles.foot}>
                <Text color={face.ink} numberOfLines={1} style={[styles.number, face.when !== null && styles.when]}>
                  {side}
                </Text>
                {face.scans && !choosing ? (
                  <View style={styles.pill}>
                    <View style={styles.bars}>
                      {[2, 1, 2, 1, 2].map((w, i) => (
                        <View key={i} style={{ width: w, height: 14, backgroundColor: '#10141B' }} />
                      ))}
                    </View>
                    <Text variant="label" color="#10141B">
                      {t('Show the barcode')}
                    </Text>
                  </View>
                ) : null}
              </View>
            </>
          ) : null}
        </CardGround>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  filters: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingRight: SIDE, paddingBottom: space.md },
  filterRow: { gap: space.lg, paddingHorizontal: SIDE + 4, alignItems: 'center' },
  filter: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 2.5 },
  filterText: { fontSize: 15 },
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  whole: { flex: 1 },
  mark: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  code: { height: CODE, marginHorizontal: SIDE, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  lines: { flexDirection: 'row', gap: space.lg, paddingHorizontal: 18 },
  line: { flexShrink: 1, gap: 2 },
  foot: { position: 'absolute', left: 18, right: SIDE, bottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  number: { flexShrink: 1, fontSize: 21, fontWeight: '600', letterSpacing: 0.6, fontVariant: ['tabular-nums'] },
  when: { fontSize: 16, letterSpacing: 0 },
  pill: { minHeight: 40, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: '#FFFFFF' },
  bars: { flexDirection: 'row', gap: 2 },
});
