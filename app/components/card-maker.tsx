// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CARD_FORMATS,
  cardBarcode,
  cardNumberFits,
  FORMAT_NAMES,
  guessFormat,
  MOST_CARD_NAME,
  MOST_CARD_NOTE,
  MOST_CARD_NUMBER,
  numberFor,
  type Card,
  type CardFormat,
} from '../lib/collection-card';
import type { TakenPhoto } from '../lib/collection-camera';
import { barcodeInPhoto, CAN_TAKE_CARD_PHOTO, cardSideOf, READS_ALL_BARCODES, readCardBarcode, takeCardSide, type CardSide, type ReadBarcode } from '../lib/collection-card-photo';
import { keepCard, keepCardChange } from '../lib/collection-cards';
import { thumbOf } from '../lib/collection-import';
import { t } from '../lib/i18n';
import { photoUri, releaseUri } from '../lib/photo-uri';
import { type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { space } from '../theme/colors';
import { useColors } from '../theme/context';
import { BarcodeView } from './collection-pass';
import { ErevosCamera } from './erevos-camera';
import { Button, Chip, Field, Input, SectionTitle, Text } from './ui';
import { ScreenModal } from './behind-lock';
import { plainError } from '../lib/error-text';

// Making a card, or changing one, in the Collection (lib/collection-card.ts): a full screen over
// the Collection. Its name; its barcode, photographed or picked from the photos, or its number
// typed, and the kind of barcode it is in, found by itself unless the owner says (the same bars
// are shown as the card will show them); photos of its front and its back, such as of an identity
// card; a note. Nothing is kept until Save, and then as one encrypted file of the Collection
// (lib/collection-cards.ts). Photos are taken with Erevos's own camera (components/erevos-camera.tsx),
// which hands each over in memory, and no other app sees them; they are held in memory and shown
// from there only, and what the picker leaves behind is deleted at once (lib/collection-card-photo.ts).

type Props = {
  visible: boolean;
  place: CollectionPlace | null;
  /** The folder a new card is kept in. */
  folder: string;
  /** The card being changed, and the file it is; none for a new one. */
  item: CollectionItem | null;
  card: Card | null;
  onClose: () => void;
  /** The card was kept: the file it is. */
  onSaved: (item: CollectionItem) => void;
};

// What kind the owner chose: the one found by itself, a kind, or none.
type Kind = 'auto' | 'none' | CardFormat;
// A side held while the maker is open; a side not retaken has no small picture of its own.
type Side = { photo: Uint8Array; thumb: Uint8Array | undefined };
// What Erevos's camera is open for: the barcode alone, or a side.
type Shot = 'barcode' | 'front' | 'back';

const errorText = (error: unknown) => plainError(error);

export function CardMaker({ visible, place, folder, item, card, onClose, onSaved }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [kind, setKind] = useState<Kind>('auto');
  const [note, setNote] = useState('');
  const [front, setFront] = useState<Side | null>(null);
  const [back, setBack] = useState<Side | null>(null);
  const [reading, setReading] = useState(false);
  const [barcodeNote, setBarcodeNote] = useState('');
  const [sideNote, setSideNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [shooting, setShooting] = useState<Shot | null>(null);
  // The number as it is now, for a photo that comes in while the owner types.
  const numberNow = useRef(number);
  numberNow.current = number;

  // Each time it opens: empty for a new card, as the card is for one being changed.
  useEffect(() => {
    if (!visible) return;
    setName(card?.name ?? '');
    setNumber(card?.number ?? '');
    setKind(card ? (card.format ?? (card.number ? 'none' : 'auto')) : 'auto');
    setNote(card?.note ?? '');
    setFront(card?.front ? { photo: card.front, thumb: undefined } : null);
    setBack(card?.back ? { photo: card.back, thumb: undefined } : null);
    setReading(false);
    setBarcodeNote('');
    setSideNote('');
    setError('');
    setSaving(false);
    setShooting(null);
  }, [visible, item?.id]);

  const guessed = useMemo(() => (number.trim() ? guessFormat(number) : null), [number]);
  const format: CardFormat | null = kind === 'auto' ? guessed : kind === 'none' ? null : kind;
  const typed = format ? numberFor(format, number) : number.trim();
  const fits = !!format && typed.length > 0 && cardNumberFits(format, typed);
  const barcode = useMemo(() => (fits && format ? cardBarcode({ number: typed, format }) : null), [fits, format, typed]);
  const busy = saving || reading;

  async function readNumber(read: () => Promise<ReadBarcode | 'none' | null>) {
    if (busy) return;
    setReading(true);
    setBarcodeNote('');
    setError('');
    try {
      const found = await read();
      if (found === 'none') setBarcodeNote(t('No barcode was found in the photo. Try again closer and in good light, or type the number.'));
      else if (found) {
        setNumber(found.number);
        setKind(found.format);
      }
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setReading(false);
    }
  }

  async function takeSide(which: 'front' | 'back', take: () => Promise<CardSide | null>) {
    if (busy) return;
    setReading(true);
    setSideNote('');
    setError('');
    try {
      const taken = await take();
      if (!taken) return;
      const side = { photo: taken.photo, thumb: taken.thumb };
      if (which === 'front') setFront(side);
      else setBack(side);
      if (taken.barcode && !numberNow.current.trim()) {
        setNumber(taken.barcode.number);
        setKind(taken.barcode.format);
        setSideNote(t('The barcode on it was read: {kind}.', { kind: FORMAT_NAMES[taken.barcode.format] }));
      }
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setReading(false);
    }
  }

  // A photo Erevos's camera took for the card, handed over in memory: the camera closes, and the
  // photo is read for its barcode and let go, or held as a side until Save.
  async function photographed(photo: TakenPhoto) {
    const shot = shooting;
    setShooting(null);
    if (shot === 'barcode') await readNumber(() => barcodeInPhoto(photo));
    else if (shot) await takeSide(shot, () => cardSideOf(photo));
  }

  async function save() {
    if (!place || busy) return;
    setSaving(true);
    setError('');
    try {
      const clean = format ? numberFor(format, number) : number.trim();
      const made: Card = { name, number: clean, format: clean ? format : null, note, front: front?.photo ?? null, back: back?.photo ?? null };
      // The small picture of the list: the front's, else the back's; a side not retaken has none yet.
      const lead = front ?? back;
      const thumb = lead ? (lead.thumb ?? (await thumbOf(lead.photo))) : undefined;
      const kept = item ? await keepCardChange(place, item, made, thumb) : await keepCard(place, made, { folder, thumb });
      onSaved(kept);
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setSaving(false);
    }
  }

  const room = Math.min(width - space.lg * 2, 480);
  return (
    <ScreenModal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={[styles.screen, { backgroundColor: colors.ground, paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xl }]} keyboardShouldPersistTaps="handled">
          <View style={[styles.column, { width: room }]}>
            <Text variant="title">{item ? t('Change the card') : t('New card')}</Text>

            <Field label={t('Name')}>
              <Input value={name} onChangeText={setName} placeholder={t('Such as your supermarket')} accessibilityLabel={t('Name')} maxLength={MOST_CARD_NAME} />
            </Field>

            <SectionTitle title={t('Barcode')} />
            <View style={styles.buttons}>
              {CAN_TAKE_CARD_PHOTO ? <Button title={t('Take a photo of the barcode')} kind="secondary" compact disabled={busy} onPress={() => setShooting('barcode')} /> : null}
              <Button title={t('From a photo')} kind="secondary" compact disabled={busy} onPress={() => void readNumber(readCardBarcode)} />
            </View>
            {!READS_ALL_BARCODES ? (
              <Text variant="caption" tone="muted">
                {t('Here only a QR code is read from a photo: type the number of any other barcode.')}
              </Text>
            ) : null}
            {barcodeNote ? <Text color={colors.warning}>{barcodeNote}</Text> : null}
            <Field label={t('Number')}>
              <Input value={number} onChangeText={setNumber} accessibilityLabel={t('Number')} maxLength={MOST_CARD_NUMBER} autoCorrect={false} autoCapitalize="none" />
            </Field>
            <View style={styles.chips}>
              <Chip label={t('Automatic')} selected={kind === 'auto'} onPress={() => setKind('auto')} />
              {CARD_FORMATS.map((one) => (
                <Chip key={one} label={FORMAT_NAMES[one]} selected={kind === one} onPress={() => setKind(one)} />
              ))}
              <Chip label={t('No barcode')} selected={kind === 'none'} onPress={() => setKind('none')} />
            </View>
            {kind === 'auto' && guessed ? (
              <Text variant="caption" tone="muted">
                {t('Automatic: {kind}', { kind: FORMAT_NAMES[guessed] })}
              </Text>
            ) : null}
            {barcode ? (
              <View style={styles.preview}>
                <BarcodeView barcode={barcode} width={room - space.lg * 2} light={false} />
              </View>
            ) : format && typed ? (
              <Text color={colors.warning}>{t('A {kind} barcode cannot carry this number.', { kind: FORMAT_NAMES[format] })}</Text>
            ) : null}

            <SectionTitle title={t('Photos of the card')} />
            <Text variant="caption" tone="muted">
              {t('Both sides, such as of an identity card or a driving licence. They stay encrypted in the Collection.')}
            </Text>
            <SideSlot caption={t('Front side')} side={front} busy={busy} onTake={(from) => (from === 'camera' ? setShooting('front') : void takeSide('front', takeCardSide))} onRemove={() => setFront(null)} width={room} />
            <SideSlot caption={t('Back side')} side={back} busy={busy} onTake={(from) => (from === 'camera' ? setShooting('back') : void takeSide('back', takeCardSide))} onRemove={() => setBack(null)} width={room} />
            {sideNote ? <Text color={colors.success}>{sideNote}</Text> : null}

            <Field label={t('Note')}>
              <Input value={note} onChangeText={setNote} accessibilityLabel={t('Note')} multiline maxLength={MOST_CARD_NOTE} style={styles.note} />
            </Field>

            <Button title={saving ? t('Saving…') : t('Save')} loading={saving} disabled={busy || !place} onPress={() => void save()} />
            {error ? <Text color={colors.danger}>{error}</Text> : null}
            <Button title={t('Cancel')} kind="secondary" disabled={saving} onPress={onClose} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {CAN_TAKE_CARD_PHOTO ? (
        <ErevosCamera
          visible={visible && shooting !== null}
          place={null}
          folder=""
          onClose={() => setShooting(null)}
          handOver={{
            note: shooting === 'barcode' ? t('The barcode is read on the phone. The photo is not kept.') : t('Kept only in the card, encrypted once it is saved.'),
            onPhoto: photographed,
          }}
        />
      ) : null}
    </ScreenModal>
  );
}

// One side of the card: its photo small when there is one, and how to take, pick or remove it.
function SideSlot({ caption, side, busy, onTake, onRemove, width }: { caption: string; side: Side | null; busy: boolean; onTake: (from: 'photos' | 'camera') => void; onRemove: () => void; width: number }) {
  const photo = side?.photo ?? null;
  const uri = useMemo(() => (photo ? photoUri(photo, photo[0] === 0x89 ? 'image/png' : 'image/jpeg') : null), [photo]);
  useEffect(() => () => (uri ? releaseUri(uri) : undefined), [uri]);
  return (
    <View style={styles.slot}>
      <Text variant="label" tone="muted">
        {caption}
      </Text>
      {uri ? <Image source={{ uri }} style={{ width: Math.min(width, 160), height: 100, borderRadius: 8 }} resizeMode="contain" fadeDuration={0} accessibilityIgnoresInvertColors accessibilityLabel={caption} /> : null}
      <View style={styles.buttons}>
        {CAN_TAKE_CARD_PHOTO ? <Button title={t('Camera')} kind="secondary" compact disabled={busy} onPress={() => onTake('camera')} /> : null}
        <Button title={t('From the photos')} kind="secondary" compact disabled={busy} onPress={() => onTake('photos')} />
        {uri ? <Button title={t('Remove')} kind="secondary" compact disabled={busy} onPress={onRemove} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { alignItems: 'center', paddingTop: space.lg },
  column: { gap: space.md },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  preview: { alignItems: 'center' },
  slot: { gap: space.sm },
  note: { minHeight: 90, textAlignVertical: 'top' },
});
