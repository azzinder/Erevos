// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../lib/i18n';
import { noticeLine, onInAppNotice, rowOf } from '../lib/in-app-notice';
import type { InboxRow } from '../lib/inbox';
import { radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { rowHref, RowFace } from './chat-row';
import { CloseIcon } from './icons';
import { fontStyle, Text } from './ui';

// The strip over the screen when a message comes in another chat than the one open (#145 Ο,
// lib/in-app-notice.ts): its face, who, a line of it, and Reply, which opens that chat. It goes by
// itself after a while, or with ✕; a newer one takes its place.

/** How long the strip shows, ms. */
const SHOWS_MS = 6000;
/** How long after the message the list's row is read, so that it holds the message, ms. */
const READ_AFTER_MS = 400;

export function InAppNoticeHost() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState<{ row: InboxRow; line: string } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const clear = () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
    const stop = onInAppNotice((where) => {
      clear();
      timers.current.push(
        setTimeout(() => {
          const row = rowOf(where);
          // A chat the list does not show (not read yet, or none): nothing to say who. Muting is
          // settled before (lib/background.ts); the row may be older than the message, so only its
          // name and face are used (FABLE! ο1).
          if (!row) return;
          setShown({ row, line: noticeLine(row) });
          timers.current.push(setTimeout(() => setShown(null), SHOWS_MS));
        }, READ_AFTER_MS),
      );
    });
    return () => {
      stop();
      clear();
    };
  }, []);

  if (!shown) return null;
  const { row, line } = shown;
  const name = row.name || t('New message');
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + space.sm, alignItems: 'center', paddingHorizontal: space.md }}>
      <View
        accessibilityLiveRegion="polite"
        style={{
          width: '100%',
          maxWidth: 520,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          paddingVertical: space.sm,
          paddingLeft: space.md,
          paddingRight: space.xs,
          borderRadius: radius.xl,
          backgroundColor: colors.sheet,
          borderWidth: 1,
          borderColor: withAlpha(colors.border, 0.7),
          boxShadow: `0px 6px 24px ${withAlpha('#000000', scheme === 'dark' ? 0.45 : 0.18)}`,
        }}
      >
        <RowFace row={row} size={36} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="label" numberOfLines={1} style={fontStyle('700')}>
            {name}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {line || t('New message')}
          </Text>
        </View>
        <Pressable
          onPress={() => {
            setShown(null);
            router.push(rowHref(row) as never);
          }}
          accessibilityRole="button"
          accessibilityHint={t('Opens the chat it came in')}
          style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm, opacity: pressed ? 0.6 : 1 })}
        >
          <Text variant="label" color={colors.accentText}>
            {t('Reply')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setShown(null)}
          accessibilityRole="button"
          accessibilityLabel={t('Close')}
          style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
        >
          <CloseIcon color={colors.textMuted} size={18} />
        </Pressable>
      </View>
    </View>
  );
}
