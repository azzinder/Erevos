// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { t } from '../lib/i18n';
import { isPasswordLocked, loadLockConfig, ownSpaceKey } from '../lock/config';
import { currentSpace } from '../lock/keys';
import { useTheme } from '../theme/context';
import { Field, Input, Text } from './ui';

// Before what hands the space's chats to another device (Linked devices → Link): the password of
// the open space, typed again, where Erevos has a password lock. A link from outside, or a code
// someone shows, opens that screen with the code read, and one tap on Link was then enough: now
// whoever taps must also know the password (12-21 AI-assisted security review). A wrong one counts
// as a wrong try at the lock does. Without a password lock nothing is asked: the phone is open to
// whoever holds it anyway.

/** The field to show, null when nothing is asked, and whether what is typed in it is the open space's password. */
export function useOwnerCheck(): { field: React.ReactNode; passes: () => Promise<boolean> } {
  const { colors } = useTheme();
  const [locked, setLocked] = useState(false);
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState(false);
  useEffect(() => {
    let live = true;
    void loadLockConfig()
      .then((config) => {
        if (live) setLocked(isPasswordLocked(config));
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  const passes = async () => {
    if (!locked) return true;
    const ok = password.length > 0 && (await ownSpaceKey(currentSpace().space, password).catch(() => null)) !== null;
    setWrong(!ok);
    if (ok) setPassword('');
    return ok;
  };
  const field = locked ? (
    <Field label={t('Your password, to link')}>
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
          {t('That is not the password of this space. Nothing was linked.')}
        </Text>
      ) : null}
    </Field>
  ) : null;
  return { field, passes };
}
