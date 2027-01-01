// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { albumTiles } from '../lib/albums';
import { PHOTO_WIDE } from '../lib/photo-box';
import { t } from '../lib/i18n';
import type { FileRef } from '../lock/attachment-files';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

import { comingText, THUMB_BLUR } from './attachment';
import { GoesFar, SteadyImage } from './going';
import { Text } from './ui';

export type AlbumPhoto = { key: string; file?: FileRef; uri?: string; taking?: string; chosen?: boolean; goes?: string };

/**
 * Photos sent together, as a grid (lib/albums.ts): each opens with a tap and has its own menu when
 * held; one still coming shows its preview, blurred, and how far it is; one on its way (`goes`), how far it went. While messages are chosen
 * (`onChoose`), a tap adds one or takes it out.
 */
export const AlbumGrid = memo(function AlbumGrid({ photos, onOpen, onHold }: { photos: AlbumPhoto[]; onOpen: (index: number) => void; onHold: (index: number) => void }) {
  const colors = useColors();
  const { tiles, height } = albumTiles(
    photos.map(({ file }) => ({ w: file?.w, h: file?.h })),
    PHOTO_WIDE,
  );
  return (
    <View style={{ width: PHOTO_WIDE, height, borderRadius: radius.md, overflow: 'hidden' }}>
      {photos.map(({ key, file, uri, taking, chosen, goes }, i) => {
        const { left, top, width, height: tall } = tiles[i];
        const status = file ? comingText(file, taking) : t('Gone');
        const picture = uri ?? (file?.tb ? `data:image/jpeg;base64,${file.tb}` : undefined);
        return (
          <Pressable
            key={key}
            onPress={() => onOpen(i)}
            onLongPress={() => onHold(i)}
            accessibilityRole={chosen === undefined ? 'button' : 'checkbox'}
            accessibilityState={chosen === undefined ? undefined : { checked: chosen }}
            accessibilityLabel={t('Photo {n} of {count}', { n: i + 1, count: photos.length })}
            accessibilityHint={t('Tap to open, hold for more')}
            style={{ position: 'absolute', left, top, width, height: tall, backgroundColor: withAlpha(colors.text, 0.08), alignItems: 'center', justifyContent: 'center' }}
          >
            {picture ? <SteadyImage uri={picture} style={{ position: 'absolute', left: 0, top: 0, width, height: tall }} resizeMode="cover" blurRadius={uri ? 0 : THUMB_BLUR} accessible={false} /> : null}
            {!uri && status ? (
              <Text numberOfLines={2} style={{ color: '#FFFFFF', fontSize: 12, textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: radius.md, overflow: 'hidden', paddingHorizontal: space.xs, paddingVertical: 2, maxWidth: width - 8 }}>
                {status}
              </Text>
            ) : null}
            {goes ? <GoesFar tag={goes} /> : null}
            {chosen ? <View style={{ position: 'absolute', left: 0, top: 0, width, height: tall, backgroundColor: withAlpha(colors.primary, 0.45), borderWidth: 3, borderColor: colors.primary }} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
});
