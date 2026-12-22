// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { Button, Page, Text } from '../components/ui';
import { t } from '../lib/i18n';
import { CAN_IMMICH_LOCKED, finishImmichSignIn, immichReturned } from '../lib/immich-session';
import { plainError } from '../lib/error-text';

// Where the browser comes back after signing in to Immich for the photos it keeps locked
// (lib/immich-session.ts): <package>:/immich-callback, with the mark of the sign-in Erevos started
// (state) and the sign-in page's one-use code, or why there is none, held until the space is open
// (lib/open-link.ts). The sign-in waiting for it is taken at once, whatever came, and the code goes
// only to the Immich server it was started for, which makes the session; then the Collection's
// Immich tab asks for the PIN. Where that cannot be, the link opens nothing.

// What came after ?, as it came: the server checks all of it (the code, the state, and the
// sign-in page's own name, iss, where it sends one).
function queryOf(params: Record<string, string | string[] | undefined>): string {
  const parts: string[] = [];
  for (const [name, value] of Object.entries(params)) {
    for (const one of Array.isArray(value) ? value : value === undefined ? [] : [value]) parts.push(`${encodeURIComponent(name)}=${encodeURIComponent(one)}`);
  }
  return parts.join('&');
}

const toCollection = () => router.dismissTo('/collection' as Href);

export default function ImmichCallbackScreen() {
  const params = useLocalSearchParams<Record<string, string | string[]>>();
  const [problem, setProblem] = useState('');
  // The code is used once, even when the screen is drawn again.
  const used = useRef(false);

  useEffect(() => {
    if (used.current) return;
    used.current = true;
    if (!CAN_IMMICH_LOCKED) {
      if (router.canGoBack()) router.back();
      else router.replace('/');
      return;
    }
    finishImmichSignIn(`immich-callback?${queryOf(params)}`).then(
      ({ url }) => {
        immichReturned(url);
        toCollection();
      },
      (error: unknown) => setProblem(plainError(error)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!CAN_IMMICH_LOCKED) return null;
  return (
    <Page>
      <Text variant="title">Immich</Text>
      <Text tone="muted">{problem || t('Signing in…')}</Text>
      {problem ? <Button title={t('Back')} kind="secondary" onPress={toCollection} /> : null}
    </Page>
  );
}
