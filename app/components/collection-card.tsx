// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from 'react-native';

import { cardBarcode, readCard, type Card } from '../lib/collection-card';
import { CAN_OPEN_WITH } from '../lib/collection-out';
import { t } from '../lib/i18n';
import { photoUri, releaseUri } from '../lib/photo-uri';
import { openItem, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { FetchNote, useFetching, type Fetching } from './collection-fetch';
import { BarcodeView } from './collection-pass';
import { Button, Text } from './ui';
import { plainError } from '../lib/error-text';

// A card the owner made in the Collection (.erevoscard, lib/collection-card.ts) shown in the
// viewer (components/collection-viewer.tsx): its name, its barcode large on white to be scanned,
// with the screen as bright as it goes (BarcodeView), its number under it, its note, then its
// front and its back. A card with a number but no barcode shows the number large, to read out.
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
  /** The owner asked to change this card: the screen opens the maker for it. */
  onChange: (item: CollectionItem, card: Card) => void;
  onOpenWith: () => void;
  /** The fetch before it opens with another app. */
  fetching: Fetching;
};

const errorText = (error: unknown) => plainError(error);
const isPng = (b: Uint8Array) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50;

export function CollectionCard({ item, width, top, bottom, ink, muted, onChange, onOpenWith, fetching }: Props) {
  const colors = useColors();
  const opening = useFetching();
  const [round, setRound] = useState(0);
  const [card, setCard] = useState<Card | null>(null);
  const [failed, setFailed] = useState('');

  useEffect(() => {
    let active = true;
    setCard(null);
    setFailed('');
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
  if (failed || !card) {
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

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, pad]}>
      {card.name ? (
        <Text variant="title" color={ink} style={styles.centered}>
          {card.name}
        </Text>
      ) : null}
      {barcode ? <BarcodeView barcode={barcode} width={cardWidth - space.lg * 2} /> : null}
      {!barcode && card.number ? (
        <Text variant="display" color={ink} style={styles.centered} selectable>
          {card.number}
        </Text>
      ) : null}
      {card.note ? (
        <Text color={ink} style={styles.centered} selectable>
          {card.note}
        </Text>
      ) : null}
      {card.front ? <Side caption={t('Front side')} bytes={card.front} width={cardWidth} muted={muted} /> : null}
      {card.back ? <Side caption={t('Back side')} bytes={card.back} width={cardWidth} muted={muted} /> : null}
      <Button title={t('Change the card')} kind="secondary" compact onPress={() => onChange(item, card)} />
      {openWith}
    </ScrollView>
  );
}

// A side of the card: its photo as wide as the card, in its own proportions, held in memory.
function Side({ caption, bytes, width, muted }: { caption: string; bytes: Uint8Array; width: number; muted: string }) {
  const [ratio, setRatio] = useState(1.586);
  const uri = useMemo(() => photoUri(bytes, isPng(bytes) ? 'image/png' : 'image/jpeg'), [bytes]);
  useEffect(() => () => releaseUri(uri), [uri]);
  return (
    <View style={[styles.side, { width }]}>
      <Text variant="label" color={muted}>
        {caption}
      </Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { alignItems: 'center', gap: space.md, paddingHorizontal: space.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
  centered: { textAlign: 'center' },
  side: { gap: space.xs },
});
