// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { GUIDE_WHY, guideLang, useGuide } from '../guide';
import { whyOf } from '../lib/guide';
import { t } from '../lib/i18n';
import { useColors } from '../theme/context';

import { GuideText } from './guide';
import { Button, Sheet, Text } from './ui';

// A small "Why?" where a choice is made (Tor, the safety number, Backups, Permissions): it opens
// the guide's own answer for that part, its paragraph "**Why:** …" (lib/guide.ts whyOf), in the
// app's language, with a button to the whole part of the guide. The words are the guide's, so they
// are written once. Nothing shows where the guide has no such paragraph.

/** The parts of the guide a Why? opens: a section's id, or a heading's inside one. */
export type WhyId = 'tor' | 'safety' | 'backup' | 'permissions';

export function WhyLink({ id, style }: { id: WhyId; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const lang = guideLang();
  // Null for the moment the guide's file is read (guide/sources.native.ts).
  const sections = useGuide(lang);
  const why = sections ? whyOf(sections, id, GUIDE_WHY[lang]) : null;
  if (!why) return null;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${t('Why?')} ${why.title}`}
        hitSlop={8}
        style={({ pressed }) => [{ alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 }, style]}
      >
        <Text variant="caption" color={colors.accentText} style={{ textDecorationLine: 'underline' }}>
          {t('Why?')}
        </Text>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={why.title}>
        <GuideText text={why.text} />
        <Button
          title={t('Read more in the guide')}
          kind="secondary"
          onPress={() => {
            setOpen(false);
            router.push({ pathname: '/guide/[id]', params: { id } });
          }}
        />
      </Sheet>
    </>
  );
}
