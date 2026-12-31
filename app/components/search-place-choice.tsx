// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { ask } from '../lib/alert';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { usePhoneFlag } from '../lib/phone-flag';
import { searchByThumb } from '../lib/search-place';

import { SwitchLine } from './chat-rules';
import { Card } from './ui';

/** Settings → Appearance → Bottom bar: the search of the chats at the top, or by the thumb. */
export function SearchPlaceChoice() {
  const low = usePhoneFlag(searchByThumb);
  return (
    <Card>
      <SwitchLine
        title={t('Search at the bottom')}
        on={low}
        note={t('The button beside Add a contact, and the field right over the keyboard. For every space on this phone.')}
        onPress={() => void searchByThumb.save(!low).catch((error) => ask(t('Search at the bottom'), t('Not saved. {error}', { error: plainError(error) }), [{ text: t('OK') }]))}
      />
    </Card>
  );
}
