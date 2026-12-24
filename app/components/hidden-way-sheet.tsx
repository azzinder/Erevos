// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { confirm } from '../lib/alert';
import { t } from '../lib/i18n';
import { easyPattern, isPattern, PATTERN_LEAST } from '../lib/pattern';
import { SamePasswordError } from '../lock/config';
import type { HiddenPlace } from '../lock/hidden';
import { removeWay, setPattern, setWay, SPACE_WAY, WAY_PIN_LEAST, wayOf, type WayKind } from '../lock/hidden-way';
import { currentSpace } from '../lock/keys';
import { LockedOutError, lockedOutMessage } from '../lock/tries';
import { useColors } from '../theme/context';
import { PasswordSheet } from './PasswordSheet';
import { PatternPad } from './pattern-pad';
import { useScreenReader } from './people-map';
import { Button, Row, Sheet, Text } from './ui';

// What the lock screen takes for the open hidden chats (lock/hidden-way.ts), set from inside them:
// a pattern drawn twice, the line showing the first time and not the second, as on the lock
// screen; or, with a screen reader on, a PIN typed twice (in a browser, which does not say whether
// one is on, by a button). Their own PIN stays as it is. For the space itself (`pocket` SPACE_WAY)
// the lock settings open it, once its password was given (app/security.tsx).
export function HiddenWaySheet({ place, onClose }: { place: HiddenPlace; onClose: () => void }) {
  const colors = useColors();
  const own = place.pocket === SPACE_WAY;
  const heard = useScreenReader();
  const [typed, setTyped] = useState(false);
  const reader = Platform.OS === 'web' ? typed : heard;
  const [set, setSet] = useState<WayKind | null>(null);
  const [first, setFirst] = useState<readonly number[] | null>(null);
  const [dots, setDots] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState('');
  const [typing, setTyping] = useState(false);
  const live = useRef(true);

  useEffect(() => {
    live.current = true;
    void wayOf(currentSpace().space, place).then(
      (kind) => live.current && setSet(kind),
      () => undefined,
    );
    return () => {
      live.current = false;
    };
  }, [place]);

  async function drawn(path: readonly number[]) {
    if (busy) return;
    if (first && first.join() !== path.join()) {
      setFirst(null);
      setDots(0);
      return setError(t('It is not the same as the first one. Start again.'));
    }
    if (!isPattern(path)) return setError(t('Too short. Draw at least {n} dots.', { n: PATTERN_LEAST }));
    if (easyPattern(path)) return setError(t('Easy to guess. Add diagonals and more turns.'));
    if (!first) {
      setDots(0);
      return setFirst(path);
    }
    setBusy(true);
    try {
      const { space, key } = currentSpace();
      await setPattern(space, key, place, path);
      if (!live.current) return;
      setSet('pattern');
      setSaved(own ? t('The pattern is saved. It works from the lock screen. Your password stays and works as before.') : t('The pattern is saved. It works from the lock screen. Your PIN stays and works as before.'));
    } catch (e) {
      if (!live.current) return;
      setFirst(null);
      setDots(0);
      setError(
        e instanceof SamePasswordError
          ? t('This pattern cannot be used here. Draw another one.')
          : e instanceof LockedOutError
            ? lockedOutMessage(e.until)
            : t('Not saved. Try again.'),
      );
    } finally {
      if (live.current) setBusy(false);
    }
  }

  async function remove() {
    if (!(await confirm(t('Remove from the lock screen'), own ? t('Erevos will open from the lock screen with neither a pattern nor a PIN. Your password stays and works as before.') : t('Nothing will open these hidden chats from the lock screen. Their PIN stays and works as before.'), t('Remove')))) return;
    try {
      await removeWay(currentSpace().space, place.pocket);
      if (!live.current) return;
      setSet(null);
      setError('');
      setSaved(t('Removed from the lock screen.'));
    } catch {
      if (live.current) setError(t('Not saved. Try again.'));
    }
  }

  if (typing) {
    return (
      <PasswordSheet
        visible
        title={t('PIN for the lock screen')}
        repeat
        least={WAY_PIN_LEAST}
        warnWeak
        submitLabel={t('Save')}
        onClose={() => setTyping(false)}
        onSubmit={async (pin) => {
          const { space, key } = currentSpace();
          await setWay(space, key, place, 'pin', pin);
          setSet('pin');
          setSaved(t('The PIN for the lock screen is saved. It works from the lock screen, under Pattern.'));
          setTyping(false);
        }}
      />
    );
  }

  const removing = set ? <Button title={set === 'pin' ? t('Remove PIN for the lock screen') : t('Remove pattern')} kind="secondary" compact onPress={() => void remove()} disabled={busy} /> : null;
  if (saved || reader) {
    return (
      <Sheet visible onClose={onClose} title={t('Pattern for the lock screen')}>
        {saved ? <Text>{saved}</Text> : null}
        {error ? <Text variant="label" color={colors.danger}>{error}</Text> : null}
        {!saved ? (
          <>
            <Text>{own ? t('With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here.') : t('With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here, and may be the same as the PIN of these hidden chats.')}</Text>
            <Text tone="muted">{own ? t('Whoever knows it opens Erevos without your password.') : t('Whoever knows it opens these hidden chats without your password. The rest of Erevos stays locked.')}</Text>
          </>
        ) : null}
        <Row wrap>
          {saved ? null : <Button title={t('Set PIN for the lock screen')} compact onPress={() => setTyping(true)} />}
          {saved ? null : removing}
          <Button title={t('Close')} kind="secondary" compact onPress={onClose} />
        </Row>
      </Sheet>
    );
  }

  return (
    <Sheet visible onClose={onClose} title={first ? t('Draw it again') : t('Draw a new pattern')}>
      <Text tone="muted">{first ? t('The line does not show now, as on the lock screen.') : t('At least {n} dots, with diagonals and turns.', { n: PATTERN_LEAST })}</Text>
      <View style={{ alignSelf: 'center', marginVertical: 6 }}>
        <PatternPad key={first ? 'again' : 'first'} line={!first} off={busy} onStart={() => setError('')} onDots={setDots} onDone={(path) => void drawn(path)} />
      </View>
      <Text variant="label" color={error ? colors.danger : undefined} tone={error ? undefined : 'muted'} style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
        {busy ? t('One moment…') : error || (first ? ' ' : t('Dots: {n}', { n: dots }))}
      </Text>
      <Text variant="caption" tone="muted">
        {own
          ? t('Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open Erevos without your password.')
          : t('Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open these hidden chats without your password. The rest of Erevos stays locked.')}
      </Text>
      <Row wrap>
        {removing}
        {Platform.OS === 'web' ? <Button title={t('PIN for the lock screen')} kind="secondary" compact onPress={() => setTyped(true)} disabled={busy} /> : null}
        <Button title={t('Cancel')} kind="secondary" compact onPress={onClose} disabled={busy} />
      </Row>
    </Sheet>
  );
}
