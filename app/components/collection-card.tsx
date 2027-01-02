// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { cardFace } from '../lib/card-face';
import { cardBarcode, readCard, type Card } from '../lib/collection-card';
import { CAN_OPEN_WITH } from '../lib/collection-out';
import { t } from '../lib/i18n';
import { photoUri, releaseUri } from '../lib/photo-uri';
import { openItem, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { collectionPassLight } from '../modules/erevos-collection';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { CARD_RATIO, CardGround, CardHead, useCardScale } from './card-look';
import { FetchNote, useFetching, type Fetching } from './collection-fetch';
import { BarcodeView } from './collection-pass';
import { EyeIcon, PencilIcon, SendIcon } from './icons';
import { Button, Text } from './ui';
import { plainError } from '../lib/error-text';

// A card the owner made in the Collection (.erevoscard, lib/collection-card.ts) shown in the
// viewer (components/collection-viewer.tsx) as a card in its own colour: its barcode large on white
// to be scanned, with the screen as bright as it goes (BarcodeView), its number under it, its note,
// then its front and its back. A card with a number but no barcode shows the number, to read out.
// Of an identity card the number, its barcode and the photos show only once tapped, each time it
// opens, so a glance at the screen says nothing.
// Change the card opens the maker for it (components/card-maker.tsx). Everything is read into
// memory only, never written out but by Open with another app (Android), as any file of the
// Collection.

type Props = {
  item: CollectionItem;
  place: CollectionPlace | null;
  width: number;
  top: number;
  bottom: number;
  ink: string;
  muted: string;
  starred: boolean;
  onStar?: (on: boolean) => void;
  onSend?: () => void;
  /** The owner asked to change this card: the screen opens the maker for it. */
  onChange: (item: CollectionItem, card: Card) => void;
  onOpenWith: () => void;
  /** The fetch before it opens with another app. */
  fetching: Fetching;
};

// Whether the screen goes to its brightest while a barcode shows (BarcodeView).
const bright = () => collectionPassLight() !== null;
const errorText = (error: unknown) => plainError(error);
const isPng = (b: Uint8Array) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50;

export function CollectionCard({ item, width, top, bottom, ink, muted, starred, onStar, onSend, onChange, onOpenWith, fetching }: Props) {
  const colors = useColors();
  const opening = useFetching();
  const [round, setRound] = useState(0);
  const [card, setCard] = useState<Card | null>(null);
  const [failed, setFailed] = useState('');
  // An identity card's number shown, as its owner tapped.
  const [bare, setBare] = useState(false);
  const scale = useCardScale();

  useEffect(() => {
    let active = true;
    setCard(null);
    setFailed('');
    setBare(false);
    opening
      .run((options) => openItem(item, options), () => setRound((r) => r + 1))
      .then((opened) => {
        if (!active || opened === 'stopped') return;
        const bytes = opened.value;
        if (!bytes) {
          setFailed(t('This file is not on this device. It comes from your other devices while one of them has it; a backup restored without it leaves only its name.'));
          return;
        }
        setCard(readCard(bytes));
      })
      .catch((error) => active && setFailed(errorText(error)));
    return () => {
      active = false;
      opening.reset();
    };
  }, [item.id, round]);

  const pad = { paddingTop: top, paddingBottom: bottom };
  const cardWidth = Math.min(width - space.lg * 2, 480);
  const openWith = CAN_OPEN_WITH ? (
    <>
      <FetchNote fetching={fetching} ink={ink} muted={muted} />
      <Button title={t('Open with another app')} kind="secondary" compact onPress={onOpenWith} />
    </>
  ) : null;
  const barcode = useMemo(() => (card ? cardBarcode(card) : null), [card]);
  const face = useMemo(() => (card ? cardFace(card) : null), [card]);
  if (failed || !card || !face) {
    return (
      <View style={[styles.center, pad]}>
        <FetchNote fetching={opening} ink={ink} muted={muted} />
        {failed ? (
          <>
            <Text color={colors.danger} style={styles.centered}>
              {failed}
            </Text>
            {openWith}
          </>
        ) : opening.progress === null && !opening.stopped ? (
          <ActivityIndicator color={muted} />
        ) : null}
      </View>
    );
  }

  const id = face.kind === 'id';
  const hides = id && !bare;
  const code = hides ? null : barcode;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, pad]}>
      <CardGround ground={face.ground} ink={face.ink} name={face.name} style={{ width: cardWidth, minHeight: code ? undefined : cardWidth / CARD_RATIO }}>
        <CardHead face={face} starred={starred} height={Math.round(64 * scale)} />
        {code ? (
          <View style={styles.code}>
            <BarcodeView barcode={code} width={cardWidth - space.lg * 2} tall />
          </View>
        ) : card.number ? (
          <Text color={face.ink} selectable={!hides} style={styles.number} accessibilityLabel={hides ? t('The number is hidden') : undefined}>
            {hides ? `•••• ${face.end}` : card.number}
          </Text>
        ) : null}
      </CardGround>
      {code && bright() ? (
        <Text variant="caption" color={muted} style={styles.centered}>
          {t('The screen is at its brightest.')}
        </Text>
      ) : null}
      {id && card.number ? (
        <Pressable onPress={() => setBare(!bare)} accessibilityRole="button" style={({ pressed }) => [styles.reveal, { width: cardWidth, borderColor: colors.border, backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}>
          <EyeIcon color={ink} size={22} crossed={bare} />
          <Text variant="bodyStrong" color={ink}>
            {bare ? t('Hide the number') : t('Show this number')}
          </Text>
        </Pressable>
      ) : null}
      <View style={[styles.tiles, { width: cardWidth }]}>
        <Tile label={t('Change')} onPress={() => onChange(item, card)}>
          <PencilIcon color={ink} size={22} />
        </Tile>
        {onSend ? (
          <Tile label={t('Send')} onPress={onSend}>
            <SendIcon color={ink} cut={colors.surface} size={22} />
          </Tile>
        ) : null}
        {onStar ? (
          <Tile label={t('Favourite')} on={starred} onPress={() => onStar(!starred)}>
            <Text variant="heading" color={ink}>
              {starred ? '★' : '☆'}
            </Text>
          </Tile>
        ) : null}
      </View>
      {card.note ? (
        <View style={[styles.section, { width: cardWidth }]}>
          <Text variant="label" color={muted}>
            {t('Note')}
          </Text>
          <Text color={ink} selectable>
            {card.note}
          </Text>
        </View>
      ) : null}
      {card.front ? <Side key={`front-${item.id}`} caption={t('Front side')} bytes={card.front} width={cardWidth} ink={ink} muted={muted} hidden={id} /> : null}
      {card.back ? <Side key={`back-${item.id}`} caption={t('Back side')} bytes={card.back} width={cardWidth} ink={ink} muted={muted} hidden={id} /> : null}
      {openWith}
    </ScrollView>
  );
}

// One thing to do with the card.
function Tile({ label, on, onPress, children }: { label: string; on?: boolean; onPress: () => void; children: ReactNode }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={on === undefined ? undefined : { selected: on }} style={({ pressed }) => [styles.tile, { borderColor: colors.border, backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}>
      {children}
      <Text variant="label" numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </Pressable>
  );
}

// A side of the card: its photo as wide as the card, in its own proportions, held in memory; an
// identity card's (`hidden`) only once tapped, not even made until then.
function Side({ caption, bytes, width, ink, muted, hidden }: { caption: string; bytes: Uint8Array; width: number; ink: string; muted: string; hidden: boolean }) {
  const colors = useColors();
  const [open, setOpen] = useState(!hidden);
  const [ratio, setRatio] = useState(CARD_RATIO);
  const uri = useMemo(() => (open ? photoUri(bytes, isPng(bytes) ? 'image/png' : 'image/jpeg') : null), [bytes, open]);
  useEffect(() => () => (uri ? releaseUri(uri) : undefined), [uri]);
  return (
    <View style={[styles.section, { width }]}>
      <Text variant="label" color={muted}>
        {caption}
      </Text>
      {uri ? (
        <Pressable onPress={() => setOpen(false)} disabled={!hidden} accessibilityRole={hidden ? 'button' : undefined} accessibilityHint={hidden ? t('Hides the photo') : undefined}>
          <Image
            source={{ uri }}
            style={{ width, aspectRatio: ratio, borderRadius: 12 }}
            resizeMode="contain"
            fadeDuration={0}
            accessibilityIgnoresInvertColors
            accessibilityLabel={caption}
            onLoad={(event) => {
              const { width: w, height: h } = event.nativeEvent.source;
              if (w > 0 && h > 0) setRatio(w / h);
            }}
          />
        </Pressable>
      ) : (
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${caption}, ${t('Show')}`} style={({ pressed }) => [styles.covered, { borderColor: colors.border, backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}>
          <EyeIcon color={ink} size={24} />
          <Text variant="label">{t('Show')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { alignItems: 'center', gap: space.md, paddingHorizontal: space.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
  centered: { textAlign: 'center' },
  section: { gap: space.sm },
  code: { alignItems: 'center', paddingHorizontal: 14, paddingBottom: 14 },
  number: { marginTop: 'auto', paddingHorizontal: 18, paddingBottom: 18, fontSize: 22, fontWeight: '600', letterSpacing: 0.6, fontVariant: ['tabular-nums'] },
  reveal: { minHeight: 52, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  tiles: { flexDirection: 'row', gap: space.sm },
  tile: { flex: 1, minHeight: 66, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4 },
  covered: { height: 112, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm },
});
