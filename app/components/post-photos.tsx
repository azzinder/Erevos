// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { albumTiles } from '../lib/albums';
import { t } from '../lib/i18n';
import { usePostFiles } from '../lib/use-post-files';
import type { FileRef } from '../lock/attachment-files';
import type { Post } from '../lock/wall-data';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { plainError } from '../lib/error-text';
import { saveFile } from '../lib/save-file';
import { Attachment, comingText, FileViewer, openRefWith, THUMB_BLUR, useShownPhotos } from './attachment';
import { SteadyImage } from './going';
import { Text } from './ui';

// A post's photos, as wide as its card, several as a grid (lib/albums.ts), and its files under
// them. One still to come shows its small preview, blurred, and how far it is.

const ASPECT_TALL = 1.2;

export function PostPhotos({ post, onSaid }: { post: Post; onSaid: (text: string) => void }) {
  const colors = useColors();
  const [wide, setWide] = useState(0);
  const [viewing, setViewing] = useState<string | null>(null);
  const { states, take } = usePostFiles(post);
  const photos = post.files.filter((f) => f.kind === 'photo');
  const files = post.files.filter((f) => f.kind !== 'photo');
  const uris = useShownPhotos(photos, (error) => onSaid(plainError(error)));
  const viewed = post.files.find((f) => f.id === viewing) ?? null;
  if (post.files.length === 0) return null;

  // One alone keeps its shape, up to a little taller than wide.
  const one = photos.length === 1 && photos[0].w && photos[0].h ? Math.min(photos[0].h / photos[0].w, ASPECT_TALL) : 0;
  const { tiles, height } = one ? { tiles: [{ left: 0, top: 0, width: wide, height: Math.round(wide * one) }], height: Math.round(wide * one) } : albumTiles(photos, wide);
  const open = (file: FileRef) => (file.from ? take(file) : setViewing(file.id));

  const save = async (choose: boolean) => {
    if (!viewed) return;
    try {
      const where = await saveFile(viewed, choose);
      if (where !== null) onSaid(t('Saved.'));
    } catch (error) {
      onSaid(plainError(error));
    }
    setViewing(null);
  };

  return (
    <View onLayout={(event) => setWide(Math.round(event.nativeEvent.layout.width))}>
      {photos.length > 0 && wide > 0 ? (
        <View style={{ height, overflow: 'hidden', backgroundColor: withAlpha(colors.text, 0.06) }}>
          {photos.map((file, i) => {
            const at = tiles[i];
            const uri = uris[file.id];
            const small = uri ?? (file.tb ? `data:image/jpeg;base64,${file.tb}` : undefined);
            const status = uri ? null : comingText(file, states[file.id]);
            return (
              <Pressable
                key={file.id}
                onPress={() => open(file)}
                accessibilityRole="button"
                accessibilityLabel={[photos.length > 1 ? t('Photo {n} of {count}', { n: i + 1, count: photos.length }) : t('Photo'), status].filter(Boolean).join(', ')}
                style={{ position: 'absolute', ...at, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
              >
                {small ? <SteadyImage uri={small} style={{ position: 'absolute', left: 0, top: 0, width: at.width, height: at.height }} resizeMode="cover" blurRadius={uri ? 0 : THUMB_BLUR} accessible={false} /> : null}
                {status ? (
                  <Text numberOfLines={2} style={{ color: '#FFFFFF', fontSize: 13, textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: radius.md, overflow: 'hidden', paddingHorizontal: space.sm, paddingVertical: 4, maxWidth: at.width - 12 }}>
                    {status}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {files.map((file) => (
        <Pressable key={file.id} onPress={() => open(file)} accessibilityRole="button" style={({ pressed }) => ({ paddingHorizontal: space.lg, paddingTop: space.md, opacity: pressed ? 0.7 : 1 })}>
          <Attachment file={file} state={states[file.id]} ink={{ color: colors.text }} />
        </Pressable>
      ))}
      <FileViewer file={viewed} uri={viewed ? uris[viewed.id] : undefined} onSave={(choose) => void save(choose)} onOpen={viewed ? () => openRefWith(viewed) : undefined} onClose={() => setViewing(null)} />
    </View>
  );
}
