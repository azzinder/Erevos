// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { t } from '../lib/i18n';
import { goesBannerChanges, nextGoesBanner, NO_GOES_BANNER, whatGoes, type Goes, type GoesBanner, type WaysInput } from '../lib/ways';
import { radius, space, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/context';
import { fontStyle, Text } from './ui';

/**
 * What the banner shows now of what goes (lib/ways.ts nextGoesBanner), kept as it changes by
 * itself: the warning once the server stayed out of reach long enough, or the end of "everything
 * goes again". Also the strip above a chat's message bar (app/chat.tsx).
 */
export function useGoesShown(goes: Goes | null): GoesBanner {
  const [banner, setBanner] = useState(NO_GOES_BANNER);
  useEffect(() => {
    setBanner((was) => nextGoesBanner(was, goes, Date.now()));
  }, [goes]);
  useEffect(() => {
    const at = goesBannerChanges(banner);
    if (at === null) return;
    const timer = setTimeout(() => setBanner((was) => nextGoesBanner(was, goes, Date.now())), Math.max(0, at - Date.now()) + 100);
    return () => clearTimeout(timer);
  }, [banner, goes]);
  return banner;
}

// The banner on home that says what goes out of the space (lib/ways.ts whatGoes): once the server
// has been out of reach a while, that only texts go now, and by which ways, as photos, files and
// voice messages wait for it; or that nothing goes. Once it answers again, for a few seconds, that
// everything goes again. A tap opens Ways; ✕ hides it until it says something else. Only the
// space's own, as the Ways line above it: never its hidden chats.
export function GoesBanner({ input }: { input: WaysInput | null }) {
  const { colors } = useTheme();
  const read = input ? whatGoes(input) : null;
  const banner = useGoesShown(read?.goes ?? null);
  // The banner the owner hid, by when it began to show.
  const [hidden, setHidden] = useState(0);
  if (!banner.shown || banner.shownAt === hidden) return null;
  const tint = banner.shown === 'back' ? colors.success : colors.warning;
  const title = banner.shown === 'texts' ? t('Only texts go now') : banner.shown === 'none' ? t('Nothing goes now') : t('Everything goes again');
  const line =
    banner.shown === 'texts'
      ? t('The server cannot be reached. Texts go by {ways}. Photos, files and voice messages wait, and go by themselves once it answers again.', { ways: read?.by ?? '' })
      : banner.shown === 'none'
        ? t('Nothing takes messages now. They wait, and go by themselves once a way opens.')
        : t('The server answers again: photos, files and voice messages go too, and what waited goes by itself.');
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: withAlpha(tint, 0.5), backgroundColor: withAlpha(tint, 0.12) }}
    >
      <Pressable
        onPress={() => router.push('/ways')}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${line}`}
        style={({ pressed }) => [{ flex: 1, gap: 2 }, pressed && { opacity: 0.7 }]}
      >
        <Text variant="caption" color={tint} style={fontStyle('600')}>
          {title}
        </Text>
        <Text variant="caption" tone="muted">
          {line}
        </Text>
      </Pressable>
      <Pressable onPress={() => setHidden(banner.shownAt)} accessibilityRole="button" accessibilityLabel={t('Hide')} hitSlop={10}>
        <Text variant="caption" tone="muted">
          ✕
        </Text>
      </Pressable>
    </View>
  );
}
