// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ALBUM_MOST } from '../lib/albums';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { CAN_EDIT_PHOTO } from '../lib/photo-edit';
import { choosePhotos, type ChosenPhoto } from '../lib/pick-photo';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

import { ScreenModal } from './behind-lock';
import { CloseIcon, PlusIcon } from './icons';
import { KeyboardAvoidingView } from './keyboard';
import { PhotoEdit } from './photo-edit';
import { Button, Input, Row, Text } from './ui';

/**
 * The photos picked, before they go to `to`: each looked at, taken out, or changed
 * (components/photo-edit.tsx), more added, and words for them, with `words`. Nothing goes until
 * Send. `onSend` takes the photos as its own; what is taken out, and all of them when it is closed,
 * is let go of here.
 */
export function PhotosSheet({ first, to, words = true, most = ALBUM_MOST, longest, onClose, onSend }: { first: ChosenPhoto[]; to: string; words?: boolean; most?: number; longest?: number; onClose: () => void; onSend: (photos: ChosenPhoto[], words: string) => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [photos, setPhotos] = useState(first);
  const [at, setAt] = useState(0);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  const [said, setSaid] = useState('');
  const [room, setRoom] = useState({ width: 0, height: 0 });
  // Let go of as this closes without sending, the space locking too.
  const held = useRef<ChosenPhoto[]>(first);
  held.current = photos;
  const gone = useRef(false);
  useEffect(
    () => () => {
      if (!gone.current) for (const one of held.current) one.drop();
    },
    [],
  );
  const shown = photos[Math.min(at, photos.length - 1)];

  function takeOut(i: number) {
    photos[i].drop();
    if (photos.length === 1) {
      gone.current = true;
      return onClose();
    }
    setPhotos(photos.filter((_, n) => n !== i));
    setAt((was) => (was > i || was === photos.length - 1 ? Math.max(0, was - 1) : was));
  }

  async function addMore() {
    try {
      const more = await choosePhotos('photos', most - photos.length);
      if (gone.current) for (const one of more) one.drop();
      else setPhotos((was) => [...was, ...more].slice(0, most));
    } catch (error) {
      setSaid(t('Cannot open it. {error}', { error: plainError(error) }));
    }
  }

  function send() {
    if (gone.current) return;
    gone.current = true;
    onSend(photos, text.trim());
  }

  if (!shown) return null;
  const moves = shown.mime === 'image/gif';
  return (
    <ScreenModal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ flex: 1, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.sm, paddingHorizontal: space.md, gap: space.sm }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Button title={t('Cancel')} kind="ghost" compact onPress={onClose} />
            <Text variant="label" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
              {t('To {name}', { name: to })}
            </Text>
            {CAN_EDIT_PHOTO && !moves ? <Button title={t('Change')} kind="secondary" compact onPress={() => setEditing(true)} /> : <View style={{ width: 60 }} />}
          </Row>
          <View style={{ flex: 1, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: withAlpha(colors.text, 0.05) }} onLayout={(e) => setRoom(e.nativeEvent.layout)}>
            {room.width > 0 ? <Image key={shown.uri} source={{ uri: shown.uri }} style={{ width: room.width, height: room.height }} resizeMode="contain" accessibilityLabel={t('Photo {n} of {count}', { n: Math.min(at, photos.length - 1) + 1, count: photos.length })} /> : null}
          </View>
          {most > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.sm, paddingVertical: 4 }}>
              {photos.map((one, i) => (
                <View key={one.uri}>
                  <Pressable onPress={() => setAt(i)} accessibilityRole="button" accessibilityLabel={t('Photo {n} of {count}', { n: i + 1, count: photos.length })} accessibilityState={{ selected: one === shown }}>
                    <Image source={{ uri: one.uri }} style={{ width: 64, height: 64, borderRadius: radius.md, borderWidth: one === shown ? 3 : 0, borderColor: colors.primary }} resizeMethod="resize" />
                  </Pressable>
                  <Pressable
                    onPress={() => takeOut(i)}
                    accessibilityRole="button"
                    accessibilityLabel={t('Take out photo {n}', { n: i + 1 })}
                    hitSlop={8}
                    style={{ position: 'absolute', right: 2, top: 2, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.65)' }}
                  >
                    <CloseIcon color="#FFFFFF" size={12} />
                  </Pressable>
                </View>
              ))}
              {photos.length < most ? (
                <Pressable
                  onPress={() => void addMore()}
                  accessibilityRole="button"
                  accessibilityLabel={t('Add photos')}
                  style={{ width: 64, height: 64, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textFaint }}
                >
                  <PlusIcon color={colors.textMuted} size={22} />
                </Pressable>
              ) : null}
            </ScrollView>
          ) : null}
          {said ? (
            <Text variant="caption" tone="muted">
              {said}
            </Text>
          ) : null}
          <Row style={{ alignItems: 'flex-end', gap: space.sm }}>
            {words ? <Input value={text} onChangeText={setText} placeholder={t('Write something with it…')} accessibilityLabel={t('Words with the photos')} multiline maxLength={longest} style={{ flex: 1, maxHeight: 120 }} /> : <View style={{ flex: 1 }} />}
            <Button title={photos.length > 1 ? t('Send {n}', { n: photos.length }) : t('Send')} onPress={send} />
          </Row>
        </View>
      </KeyboardAvoidingView>
      {editing ? (
        <PhotoEdit
          photo={shown}
          onClose={() => setEditing(false)}
          onDone={(made) => {
            setEditing(false);
            // The photo as it was goes: only the new one is left.
            shown.drop();
            setPhotos(photos.map((one) => (one === shown ? made : one)));
          }}
        />
      ) : null}
    </ScreenModal>
  );
}

type Asked = { first: ChosenPhoto[]; to: string; words?: boolean; most?: number; done: (chosen: { photos: ChosenPhoto[]; words: string } | null) => void };

/**
 * The sheet for a screen: `ask` picks photos (or takes one), shows them, and says which go, with
 * their words, or null when the owner went back; `sheet` goes in the screen. Closed with the
 * screen, it says null.
 */
export function usePhotosSheet(): { ask: (from: 'photos' | 'camera', to: string, how?: { words?: boolean; most?: number }) => Promise<{ photos: ChosenPhoto[]; words: string } | null>; sheet: ReactNode } {
  const [asked, setAsked] = useState<Asked | null>(null);
  const open = useRef<Asked | null>(null);
  open.current = asked;
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
      open.current?.done(null);
    },
    [],
  );
  const ask = useCallback(async (from: 'photos' | 'camera', to: string, how: { words?: boolean; most?: number } = {}) => {
    const first = await choosePhotos(from, how.most ?? ALBUM_MOST);
    if (first.length === 0) return null;
    // The screen closed, or the space locked, while the photos were picked.
    if (!alive.current) {
      for (const one of first) one.drop();
      return null;
    }
    return new Promise<{ photos: ChosenPhoto[]; words: string } | null>((done) => setAsked({ first, to, ...how, done }));
  }, []);
  const end = (chosen: { photos: ChosenPhoto[]; words: string } | null) => {
    open.current = null;
    setAsked(null);
    asked?.done(chosen);
  };
  const sheet = asked ? <PhotosSheet first={asked.first} to={asked.to} words={asked.words} most={asked.most} longest={4000} onClose={() => end(null)} onSend={(photos, words) => end({ photos, words })} /> : null;
  return { ask, sheet };
}
