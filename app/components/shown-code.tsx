// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ipGate } from './ip-warning';
import { Button, Text } from './ui';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { nostrChatsThroughTor } from '../lib/nostr-dm-net';
import { newPairCode, PAIR_LASTS, showCode, showPairCode } from '../lib/pair-code';
import { NO_CODE, ShownCode, type ShownState } from '../lib/shown-code';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

// The code of 8 digits this phone shows (lib/pair-code.ts), on both pages of Add a contact: beside
// me (components/near-me.tsx), and far away, where it is said on a call (#295). The other phone
// types it on I have their code (components/their-code.tsx).

/** A code while its page shows: none until asked for, as the phones meet on public Nostr relays for it. */
export function useShownCode(shown: boolean, ownLink: string | null, onLink: (link: string) => void) {
  const [state, setState] = useState<ShownState>(NO_CODE);
  const now = useRef({ ownLink, onLink });
  now.current = { ownLink, onLink };
  const code = useRef<ShownCode | null>(null);
  useEffect(() => {
    if (!shown) return;
    const made = new ShownCode({
      // Straight, unless the space's Tor carries Nostr, those relays see this phone's internet address: said first.
      ask: async () => !!now.current.ownLink && (nostrChatsThroughTor() || (await ipGate({ network: 'Nostr', act: 'pair', of: 'pair code' }))),
      make: newPairCode,
      lasts: PAIR_LASTS,
      start: (digits) => showCode(digits, now.current.ownLink ?? ''),
      onChange: setState,
      onLink: (link) => now.current.onLink(link),
      errorText: plainError,
    });
    code.current = made;
    return () => {
      code.current = null;
      made.stop();
    };
  }, [shown]);
  return { ...state, show: () => void code.current?.show() };
}

// The time a code shown still lasts, as minutes and seconds.
function Lasts({ until }: { until: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.round((until - now) / 1000));
  return (
    <Text variant="caption" tone="muted" style={styles.center}>
      {t('On their phone: Add a contact, then Paste it, beside Were you given a code or a link? It lasts {time} more.', { time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` })}
    </Text>
  );
}

/** The button that shows a code, then its digits with the time they last, then why it closed. */
export function CodeShown({ code }: { code: ReturnType<typeof useShownCode> }) {
  return code.code ? (
    <>
      <Text variant="display" selectable accessibilityLabel={code.code.split('').join(' ')} style={styles.center}>
        {showPairCode(code.code)}
      </Text>
      {code.busy ? <Lasts until={code.until} /> : <Text variant="caption" tone="muted" style={styles.center}>{code.note || t('This code is closed.')}</Text>}
      {!code.busy ? <Button title={t('New code')} kind="secondary" compact onPress={code.show} /> : null}
    </>
  ) : (
    <Button title={t('Show a code of 8 digits')} kind="secondary" compact style={styles.wide} onPress={code.show} />
  );
}

/**
 * Far away's code, for whoever is on a call with them now: its card is given to the page, which
 * puts it under what it sends. The code is held here, over the page, so it goes on while the
 * invite beside it is made, taken back or made again.
 */
export function FarCode({ shown, ownLink, canCode, onLink, children }: {
  shown: boolean;
  ownLink: string | null;
  /** Whether this build pairs with a code of 8 digits. */
  canCode: boolean;
  /** The phone that typed the code shown here: its contact link. */
  onLink: (link: string) => void;
  children: (card: ReactNode) => ReactNode;
}) {
  const colors = useColors();
  const code = useShownCode(shown, ownLink, onLink);
  return children(
    canCode && ownLink ? (
      <View style={[styles.card, { borderRadius: radius.lg, backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text variant="label" style={styles.start}>
          {t('On a call with them now?')}
        </Text>
        <Text variant="caption" tone="muted" style={styles.start}>
          {t('Show a code and tell them its 8 digits: you are each other’s contacts at once. You both need Erevos open and internet. Stay on this page until they have typed it.')}
        </Text>
        <CodeShown code={code} />
      </View>
    ) : null,
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderWidth: 1,
  },
  start: {
    alignSelf: 'stretch',
  },
  center: {
    textAlign: 'center',
  },
  wide: {
    alignSelf: 'stretch',
  },
});
