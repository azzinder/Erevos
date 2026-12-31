// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useContext, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { DESK_KEYS, deskKey } from '../lib/desk-keys';
import { t } from '../lib/i18n';
import { space } from '../theme/colors';

import { BehindLock } from './behind-lock';
import { Card, SectionTitle, Sheet, Text } from './ui';

/**
 * The computer's keys (lib/desk-keys.ts), heard while the space is open and never from behind the
 * password screen: `onSearch` once the home screen shows, `onStep` to the chat after or before the
 * one in the pane. With none to step through, the browser keeps its key.
 */
export function DeskKeys({ onSearch, onStep }: { onSearch: () => void; onStep: ((by: 1 | -1) => void) | null }) {
  const behind = useContext(BehindLock);
  const [listed, setListed] = useState(false);
  const now = useRef({ onSearch, onStep, behind });
  now.current = { onSearch, onStep, behind };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const pressed = (event: KeyboardEvent) => {
      if (now.current.behind) return;
      const what = deskKey(event);
      if (!what) return;
      if (what === 'search') {
        // From another screen, home first, where the chats are.
        if (router.canDismiss()) router.dismissAll();
        now.current.onSearch();
      } else if (what === 'keys') setListed((on) => !on);
      else if (now.current.onStep) now.current.onStep(what === 'next' ? 1 : -1);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', pressed);
    return () => window.removeEventListener('keydown', pressed);
  }, []);
  return (
    <Sheet visible={listed} onClose={() => setListed(false)} title={t('Keys')}>
      <KeysList />
    </Sheet>
  );
}

function KeysList() {
  return (
    <View style={{ gap: space.sm }}>
      {DESK_KEYS.map(({ keys, does }) => (
        <View key={keys} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md }}>
          <Text style={{ flex: 1 }}>{t(does)}</Text>
          <Text variant="label" tone="muted">
            {keys}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** The keys in the settings, on a computer only. */
export function KeysCard({ titled = true }: { titled?: boolean }) {
  if (Platform.OS !== 'web') return null;
  return (
    <>
      {titled ? <SectionTitle title={t('Keys')} /> : null}
      <Card>
        <KeysList />
        <Text variant="caption" tone="faint">
          {t('On a Mac, ⌘ works as Ctrl does. A browser keeps Ctrl+Tab for its own tabs.')}
        </Text>
      </Card>
    </>
  );
}
