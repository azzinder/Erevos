// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Image, StyleSheet, View, type ImageResizeMode, type ImageStyle } from 'react-native';

import { fileSize } from '../lib/attachments';
import { farNow, goesNow, onFar, onGoing, onGone, type Goes } from '../lib/file-goes';
import { t } from '../lib/i18n';
import type { FileRef } from '../lock/attachment-files';
import { radius, space } from '../theme/colors';
import { Text } from './ui';

// Photos and files on their way out of a chat (lib/file-goes.ts), as they show in it: a contact's
// (app/chat.tsx) or a group's (components/group-chat.tsx).

/** What is on its way from a place (lib/file-takes.ts takesPlace), as it changes. */
export function useGoing(place: string): readonly Goes[] {
  return useSyncExternalStore(
    useCallback((hear: () => void) => onGoing(place, hear), [place]),
    () => goesNow(place),
  );
}

/**
 * The photos of a chat, by file id, as `read` from here, with those on their way as they were picked.
 * One that went shows so still, by the id it is kept under, until it is read: it never goes blank between.
 */
export function useGoingPhotos(place: string, goes: readonly Goes[], read: Record<string, string>): Record<string, string> {
  const [went, setWent] = useState<Record<string, string>>({});
  useEffect(
    () =>
      onGone(place, ({ uri }, kept) => {
        const file = (kept as { file?: FileRef } | undefined)?.file;
        if (uri && file) setWent((now) => ({ ...now, [file.id]: uri }));
      }),
    [place],
  );
  // Read from here, what it was picked as is not asked for again: that copy is deleted.
  useEffect(() => {
    setWent((now) => {
      const left = Object.entries(now).filter(([id]) => !read[id]);
      return left.length === Object.keys(now).length ? now : Object.fromEntries(left);
    });
  }, [read, went]);
  return useMemo(() => {
    const picked = goes.flatMap((one) => (one.file && one.uri ? [[one.file.id, one.uri] as const] : []));
    if (picked.length === 0 && Object.keys(went).length === 0) return read;
    return { ...Object.fromEntries(picked), ...went, ...read };
  }, [goes, went, read]);
}

/** How far the one with `tag` went: «40%», or that it is being sent while there is no part of it to say. */
function useFar(tag: string): string {
  return (
    useSyncExternalStore(
      useCallback((hear: () => void) => onFar(tag, hear), [tag]),
      () => farNow(tag),
      () => '',
    ) || t('Sending…')
  );
}

/** How far a photo went, over it. */
export function GoesFar({ tag }: { tag: string }) {
  const far = useFar(tag);
  return (
    <View pointerEvents="none" style={{ ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' }}>
      <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 13, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: radius.md, overflow: 'hidden', paddingHorizontal: space.sm, paddingVertical: 2 }}>
        {far}
      </Text>
    </View>
  );
}

/** How far a file of `size` went, in words of its bubble. */
export function GoesWords({ tag, size }: { tag: string; size: number }) {
  return <>{`${fileSize(size)} · ${useFar(tag)}`}</>;
}

/** A photo that keeps what it shows until what comes in its place is drawn, so it does not blink as one that went is read from here. */
export function SteadyImage({ uri, style, resizeMode, blurRadius, accessibilityLabel, accessible }: { uri: string; style: ImageStyle; resizeMode: ImageResizeMode; blurRadius?: number; accessibilityLabel?: string; accessible?: boolean }) {
  const drawn = useRef({ uri, blurRadius });
  const [, again] = useState(0);
  const under = drawn.current.uri !== uri ? drawn.current : null;
  const shown = { resizeMode, resizeMethod: 'resize' as const };
  return (
    <>
      {under ? <Image key={under.uri} source={{ uri: under.uri }} style={style} blurRadius={under.blurRadius} {...shown} accessible={false} /> : null}
      <Image
        key={uri}
        source={{ uri }}
        style={under ? [style, { position: 'absolute', left: style.left ?? 0, top: style.top ?? 0, backgroundColor: 'transparent' }] : style}
        blurRadius={blurRadius}
        {...shown}
        accessible={accessible}
        accessibilityLabel={accessibilityLabel}
        onLoad={() => {
          if (drawn.current.uri === uri) return;
          drawn.current = { uri, blurRadius };
          again((n) => n + 1);
        }}
      />
    </>
  );
}
