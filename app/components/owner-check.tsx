// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { t } from '../lib/i18n';
import { lockNow, ownSpaceKey } from '../lock/config';
import { currentSpace } from '../lock/keys';
import { useTheme } from '../theme/context';
import { Field, Input, Text } from './ui';

// Before what hands the space's chats to another device (Linked devices → Link, On a computer for a while): the password of
// the open space, typed again, where Erevos has a password lock. A link from outside, or a code
// someone shows, opens that screen with the code read, and one tap on Link was then enough: now
// whoever taps must also know the password (12-21 AI-assisted security review). A wrong one counts
// as a wrong try at the lock does. Without a password lock nothing is asked: the phone is open to
// whoever holds it anyway. Whether there is one is read as Link is tapped too: when it cannot be
// read, nothing is linked, and that is said.

/** The field to show, with its words (those of linking, when none are given), null when nothing is asked, and whether what is typed in it is the open space's password. */
export function useOwnerCheck(words: { label: string; wrong: string } = { label: t('Your password, to link'), wrong: t('That is not the password of this space. Nothing was linked.') }): { field: React.ReactNode; passes: () => Promise<boolean> } {
  const { colors } = useTheme();
  const [locked, setLocked] = useState(false);
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState(false);
  const [unread, setUnread] = useState(false);
  useEffect(() => {
    let live = true;
    void lockNow().then((lock) => {
      if (live) setLocked(lock === 'password');
    });
    return () => {
      live = false;
    };
  }, []);
  const passes = async () => {
    const lock = await lockNow();
    setUnread(lock === 'unread');
    // The field shows from here on, should it not have before.
    if (lock !== 'unread') setLocked(lock === 'password');
    if (lock !== 'password') return lock === 'none';
    const ok = password.length > 0 && (await ownSpaceKey(currentSpace().space, password).catch(() => null)) !== null;
    setWrong(!ok);
    if (ok) setPassword('');
    return ok;
  };
  const field = locked ? (
    <Field label={words.label}>
      <Input
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setWrong(false);
        }}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
      {wrong ? (
        <Text variant="caption" color={colors.danger}>
          {words.wrong}
        </Text>
      ) : null}
    </Field>
  ) : null;
  const note = unread ? (
    <Text variant="caption" color={colors.danger}>
      {t('Erevos could not read whether it has a password lock, so nothing was linked. Close Erevos, open it and try again.')}
    </Text>
  ) : null;
  return { field: field || note ? <>{field}{note}</> : null, passes };
}
