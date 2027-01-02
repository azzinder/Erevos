// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, PixelRatio, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { inkOn, PASS_GROUND } from '../lib/card-face';
import { LINE_FORMATS, type Barcode } from '../lib/collection-card';
import { CAN_OPEN_WITH } from '../lib/collection-out';
import { barcodePicture, fetchPassUpdate, keepEachPass, keepPassUpdate, passStraightAllowed, PassTorError } from '../lib/collection-pass';
import { toBase64 } from '../lib/crypto';
import { plural, t } from '../lib/i18n';
import { isPassesFile, MOST_PASS, passOver, PassError, readPass, readPasses, type Pass, type PassBarcode, type PassField } from '../lib/pkpass';
import { openItem, type CollectionItem, type CollectionPlace } from '../lock/collection-data';
import { collectionPassLight } from '../modules/erevos-collection';
import { space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { CardGround } from './card-look';
import { FetchNote, useFetching, type Fetching } from './collection-fetch';
import { Button, Text } from './ui';
import { plainError } from '../lib/error-text';

// A pass of the Collection (.pkpass, lib/pkpass.ts) shown as Apple Wallet and FossWallet show one
// (components/collection-viewer.tsx): its colours, logo and pictures, its lines, its barcode large
// on white to be scanned, and under it the lines of its back. Update asks its issuer for its newest
// version, through Tor (lib/collection-pass.ts). A .pkpasses shows the passes it holds, each to
// open, and can keep each as its own file. Everything is read into memory only, never written out
// but by Open with another app (Android), as any file of the Collection, also one Erevos cannot read.

type Props = {
  item: CollectionItem;
  place: CollectionPlace | null;
  width: number;
  top: number;
  bottom: number;
  ink: string;
  muted: string;
  /** A newer version was kept in the place of this one: the file now shown. */
  onUpdated?: (made: CollectionItem) => void;
  onOpenWith: () => void;
  /** The fetch before it opens with another app. */
  fetching: Fetching;
};

type Inner = { name: string; bytes: Uint8Array; pass: Pass };

const errorText = (error: unknown) => plainError(error);
const pictureUri = (png: Uint8Array) => `data:image/png;base64,${toBase64(png)}`;

// A PNG's size in pixels, from its header.
function pngSize(png: Uint8Array): { w: number; h: number } {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return png.length > 24 ? { w: view.getUint32(16), h: view.getUint32(20) } : { w: 1, h: 1 };
}

export function CollectionPass({ item, place, width, top, bottom, ink, muted, onUpdated, onOpenWith, fetching }: Props) {
  const colors = useColors();
  const opening = useFetching();
  const [round, setRound] = useState(0);
  const [kept, setKept] = useState<Uint8Array | null>(null);
  const [pass, setPass] = useState<Pass | null>(null);
  const [inner, setInner] = useState<Inner[] | null>(null);
  // Which of a .pkpasses's passes shows, -1 for their list.
  const [shown, setShown] = useState(-1);
  const [failed, setFailed] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  // Through Tor the update did not go: the owner may ask straight.
  const [straight, setStraight] = useState(false);
  // The file an update was just kept as, read here already: shown as it is, not read again.
  const updatedTo = useRef<string | null>(null);
  const several = isPassesFile(item.file.name, item.file.mime);

  useEffect(() => {
    if (updatedTo.current === item.id) {
      updatedTo.current = null;
      return;
    }
    let active = true;
    setKept(null);
    setPass(null);
    setInner(null);
    setShown(-1);
    setFailed('');
    setNote('');
    setStraight(false);
    if (item.file.size > MOST_PASS) {
      setFailed(t('The pass is larger than {n} MB, the most Erevos opens.', { n: MOST_PASS / (1024 * 1024) }));
      return;
    }
    opening
      .run((options) => openItem(item, options), () => setRound((r) => r + 1))
      .then(async (opened) => {
        if (!active || opened === 'stopped') return;
        const bytes = opened.value;
        if (!bytes) {
          setFailed(t('This file is not on this device. It comes from your other devices while one of them has it; a backup restored without it leaves only its name.'));
          return;
        }
        if (several) {
          const read: Inner[] = [];
          for (const one of await readPasses(bytes)) {
            try {
              read.push({ ...one, pass: await readPass(one.bytes) });
            } catch {
              // One that is not a pass is left out.
            }
          }
          if (read.length === 0) throw new PassError();
          if (!active) return;
          setInner(read);
          setShown(read.length === 1 ? 0 : -1);
          return;
        }
        const read = await readPass(bytes);
        if (!active) return;
        setKept(bytes);
        setPass(read);
      })
      .catch((error) => active && setFailed(errorText(error)));
    return () => {
      active = false;
      opening.reset();
    };
  }, [item.id, round]);

  async function update(direct: boolean) {
    if (!pass || !kept || !place || busy) return;
    setBusy(true);
    setNote('');
    try {
      const got = await fetchPassUpdate(pass, kept, direct);
      setStraight(false);
      if (got.kind === 'same') {
        setNote(t('The pass is up to date.'));
        return;
      }
      const made = await keepPassUpdate(place, item, got.bytes);
      setKept(got.bytes);
      setPass(got.pass);
      setNote(t('The pass was updated.'));
      updatedTo.current = made.id;
      onUpdated?.(made);
    } catch (error) {
      if (error instanceof PassTorError && passStraightAllowed()) {
        setStraight(true);
        setNote(t('It did not go through Tor: {error}', { error: error.message }));
      } else setNote(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function keepEach() {
    if (!inner || !place || busy) return;
    setBusy(true);
    setNote('');
    try {
      const count = await keepEachPass(place, item, inner);
      setNote(plural(count, '{n} pass kept next to this file.', '{n} passes kept next to this file.'));
    } catch (error) {
      setNote(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  const pad = { paddingTop: top, paddingBottom: bottom };
  const cardWidth = Math.min(width - space.lg * 2, 480);
  const openWith = CAN_OPEN_WITH ? (
    <>
      <FetchNote fetching={fetching} ink={ink} muted={muted} />
      <Button title={t('Open with another app')} kind="secondary" compact onPress={onOpenWith} />
    </>
  ) : null;
  if (failed || (!pass && !inner)) {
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

  const open = inner ? (shown >= 0 ? inner[shown]?.pass : undefined) : (pass ?? undefined);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, pad]}>
      {inner && shown < 0 ? (
        <View style={[styles.list, { width: cardWidth }]}>
          <Text variant="heading" color={ink}>
            {plural(inner.length, '{n} pass is in this file.', '{n} passes are in this file.')}
          </Text>
          {inner.map((one, i) => (
            <Pressable key={`${i}-${one.name}`} onPress={() => setShown(i)} accessibilityRole="button" style={({ pressed }) => [styles.listRow, { borderColor: withLine(muted) }, pressed && { opacity: 0.7 }]}>
              <Text variant="bodyStrong" color={ink}>
                {one.pass.description || one.pass.organization || one.name}
              </Text>
              {one.pass.organization && one.pass.description ? <Text color={muted}>{one.pass.organization}</Text> : null}
            </Pressable>
          ))}
          {place ? <Button title={t('Keep each as its own pass')} kind="secondary" compact loading={busy} disabled={busy} onPress={() => void keepEach()} /> : null}
        </View>
      ) : null}
      {open ? <PassCard pass={open} width={cardWidth} /> : null}
      {open && passOver(open) ? (
        <Text color={colors.danger} style={styles.centered}>
          {open.voided ? t('This pass is no longer valid.') : t('This pass has expired.')}
        </Text>
      ) : null}
      {inner && shown >= 0 && inner.length > 1 ? <Button title={t('All passes in this file')} kind="secondary" compact onPress={() => setShown(-1)} /> : null}
      {pass && pass.update && place ? (
        <View style={[styles.update, { width: cardWidth }]}>
          <Button title={busy ? t('One moment…') : t('Update the pass')} compact loading={busy} disabled={busy} onPress={() => void update(false)} />
          <Text variant="caption" color={muted} style={styles.centered}>
            {t("Asks the pass's issuer for its newest version, such as a new gate or seat, through Tor: the issuer sees that this pass asks, not your IP address.")}
          </Text>
          {straight ? (
            <>
              <Button title={t('Straight')} kind="secondary" compact disabled={busy} onPress={() => void update(true)} />
              <Text variant="caption" color={muted} style={styles.centered}>
                {t("Straight, the issuer's server sees your IP address, as any website does.")}
              </Text>
            </>
          ) : null}
        </View>
      ) : null}
      {note ? (
        <Text color={ink} style={styles.centered}>
          {note}
        </Text>
      ) : null}
      {open && open.back.length > 0 ? (
        <View style={[styles.back, { width: cardWidth }]}>
          <Text variant="heading" color={ink}>
            {t('Details')}
          </Text>
          {open.back.map((f, i) => (
            <View key={`${i}-${f.key}`} style={styles.backRow}>
              {f.label ? (
                <Text variant="caption" color={muted}>
                  {f.label}
                </Text>
              ) : null}
              <Text selectable color={ink}>
                {f.value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {openWith}
    </ScrollView>
  );
}

const withLine = (color: string) => (color.startsWith('#') && color.length === 7 ? `${color}55` : color);

// The front of a pass, in its own colours.
function PassCard({ pass, width }: { pass: Pass; width: number }) {
  const colors = useColors();
  const background = pass.colors.background ?? PASS_GROUND;
  const ink = inkOn(background, pass.colors.foreground);
  // Its labels' own colour where it reads, else the ink.
  const label = pass.colors.label ? inkOn(background, pass.colors.label) : ink;
  // A ticket is cut above its barcode, as one torn at the door.
  const cut = pass.barcode !== null && (pass.style === 'boardingPass' || pass.style === 'eventTicket');
  const logo = pass.pictures.logo;
  const strip = pass.pictures.strip;
  const thumbnail = pass.style === 'generic' || pass.style === 'eventTicket' ? pass.pictures.thumbnail : undefined;
  const logoSize = logo ? pngSize(logo) : null;
  const stripSize = strip ? pngSize(strip) : null;
  const boarding = pass.style === 'boardingPass' && pass.primary.length === 2;
  return (
    <CardGround ground={background} ink={ink} name={pass.description || pass.organization} label={pass.description || pass.organization} style={{ width }}>
      <View style={styles.cardTop}>
        {logo && logoSize ? (
          <Image source={{ uri: pictureUri(logo) }} style={{ height: 36, width: Math.min(140, (36 * logoSize.w) / Math.max(1, logoSize.h)) }} resizeMode="contain" fadeDuration={0} />
        ) : null}
        <Text variant="bodyStrong" color={ink} style={styles.grow} numberOfLines={2}>
          {pass.logoText || (logo ? '' : pass.organization)}
        </Text>
        {pass.header.map((f, i) => (
          <FieldView key={`${i}-${f.key}`} field={f} ink={ink} label={label} align="right" />
        ))}
      </View>
      {strip && stripSize ? <Image source={{ uri: pictureUri(strip) }} style={{ width, height: (width * stripSize.h) / Math.max(1, stripSize.w) }} resizeMode="cover" fadeDuration={0} /> : null}
      <View style={styles.cardBody}>
        <View style={styles.row}>
          <View style={[styles.grow, boarding ? styles.boarding : styles.primary]}>
            {pass.primary.map((f, i) => (
              <View key={`${i}-${f.key}`} style={boarding ? styles.grow : undefined}>
                <FieldView field={f} ink={ink} label={label} big align={boarding && i === 1 ? 'right' : 'left'} />
              </View>
            ))}
          </View>
          {thumbnail ? <Image source={{ uri: pictureUri(thumbnail) }} style={styles.thumbnail} resizeMode="contain" fadeDuration={0} /> : null}
        </View>
        {[pass.secondary, pass.auxiliary].map((group, g) =>
          group.length > 0 ? (
            <View key={g} style={styles.fields}>
              {group.map((f, i) => (
                <FieldView key={`${i}-${f.key}`} field={f} ink={ink} label={label} align={group.length > 1 && i === group.length - 1 ? 'right' : 'left'} />
              ))}
            </View>
          ) : null,
        )}
        {cut ? (
          <View style={styles.cut}>
            <View style={[styles.notch, { left: -space.lg - 10, backgroundColor: colors.background }]} />
            <View style={[styles.dash, { borderColor: withAlpha(ink, 0.5) }]} />
            <View style={[styles.notch, { right: -space.lg - 10, backgroundColor: colors.background }]} />
          </View>
        ) : null}
        {pass.barcode ? <BarcodeView barcode={pass.barcode} width={width - space.lg * 2} /> : null}
      </View>
    </CardGround>
  );
}

function FieldView({ field, ink, label, big = false, align }: { field: PassField; ink: string; label: string; big?: boolean; align: 'left' | 'right' }) {
  return (
    <View style={[styles.field, align === 'right' && styles.right]}>
      {field.label ? (
        <Text variant="caption" color={label} style={{ textAlign: align }} numberOfLines={1}>
          {field.label}
        </Text>
      ) : null}
      <Text variant={big ? 'title' : 'bodyStrong'} color={ink} style={{ textAlign: align }} selectable>
        {field.value}
      </Text>
    </View>
  );
}

// The barcode, large, dark on white as scanners want it, whatever the pass's colours; where this
// device cannot draw it, its text. While it shows, Android keeps the screen on and as bright as it
// goes (PassLight.kt), and back as the phone sets once the pass closes. A card the owner made
// (components/collection-card.tsx) shows its barcode the same way; the card maker's preview
// (components/card-maker.tsx) leaves the screen as it is (`light` false), as it is not scanned.
// The list's large cards (components/card-list.tsx) give it a `height` to fit in, without its panel;
// a card opened draws its bars taller (`tall`), easier to scan, and its number larger.
export function BarcodeView({ barcode, width, height, tall = false, light = true }: { barcode: PassBarcode | Barcode; width: number; height?: number; tall?: boolean; light?: boolean }) {
  const Light = light ? collectionPassLight() : null;
  const ratio = PixelRatio.get();
  const [picture, setPicture] = useState<{ uri: string; w: number; h: number } | 'none' | null>(null);
  useEffect(() => {
    let active = true;
    setPicture(null);
    // A QR code or an Aztec, square, at most two thirds of the card; the others its whole width.
    const wide = barcode.format === 'qr' || barcode.format === 'aztec' || barcode.format === 'datamatrix' ? Math.min(width, height ?? 280) : width;
    barcodePicture(barcode, Math.floor(wide * ratio))
      .then((made) => active && setPicture(made ? { uri: pictureUri(made.png), w: made.width / ratio, h: made.height / ratio } : 'none'))
      .catch(() => active && setPicture('none'));
    return () => {
      active = false;
    };
  }, [barcode.format, barcode.message, barcode.encoding, width, height, ratio]);
  // A row of bars is the same however tall it is drawn; anything else keeps its proportions.
  const bars = barcode.format !== 'qr' && LINE_FORMATS.has(barcode.format);
  const fit = picture && picture !== 'none' ? (height ? { width: picture.w, height: bars ? height : Math.min(height, picture.h) } : bars && tall ? { width: picture.w, height: Math.round(picture.w * 0.5) } : null) : null;
  return (
    <View style={[styles.barcode, height ? styles.bare : null]}>
      {Light ? <Light pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.light} /> : null}
      {picture === null ? (
        <ActivityIndicator color="#000000" />
      ) : picture === 'none' ? (
        <Text variant={height ? 'caption' : 'body'} color="#000000" style={styles.centered} selectable={!height} numberOfLines={height ? 3 : undefined}>
          {t('This barcode shows on the phone. Its text:')} {barcode.message}
        </Text>
      ) : (
        <Image source={{ uri: picture.uri }} style={fit ?? { width: picture.w, height: picture.h }} resizeMode={bars ? 'stretch' : 'contain'} fadeDuration={0} accessible accessibilityLabel={t('Barcode')} />
      )}
      {barcode.alt ? (
        <Text variant={tall ? 'bodyStrong' : 'caption'} color="#000000" style={[styles.centered, tall && styles.digits]} selectable>
          {barcode.alt}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { alignItems: 'center', gap: space.md, paddingHorizontal: space.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
  centered: { textAlign: 'center' },
  grow: { flex: 1 },
  cut: { height: 20, justifyContent: 'center' },
  notch: { position: 'absolute', width: 20, height: 20, borderRadius: 10 },
  dash: { borderTopWidth: 2, borderStyle: 'dashed', marginHorizontal: 0 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md },
  cardBody: { gap: space.md, padding: space.lg },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  primary: { gap: space.sm },
  boarding: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  thumbnail: { width: 72, height: 96 },
  fields: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.md },
  field: { gap: 2, flexShrink: 1 },
  right: { alignItems: 'flex-end' },
  barcode: { alignSelf: 'center', alignItems: 'center', gap: space.xs, padding: space.sm, borderRadius: 8, backgroundColor: '#FFFFFF' },
  digits: { fontSize: 17, letterSpacing: 1, fontVariant: ['tabular-nums'] },
  bare: { padding: 0, borderRadius: 0 },
  // Nothing to see: it only keeps the screen lit.
  light: { position: 'absolute', top: 0, left: 0, width: 1, height: 1 },
  update: { alignItems: 'center', gap: space.sm },
  back: { gap: space.sm },
  backRow: { gap: 2, paddingVertical: space.xs },
  list: { gap: space.sm },
  listRow: { gap: 2, padding: space.md, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
});
