// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { ask } from './alert';
import type { Groups } from './groups';
import { t } from './i18n';
import { groupLiveKey, type LiveShares } from './live-place';

/**
 * Says that `who` joined a group where this phone shares where it is, so now sees it too, with
 * Stop sharing there. `contact`: their name as a contact here, if they are one.
 */
export function joinedWhileSharing(shares: LiveShares, groups: Groups, group: string, who: string, contact = ''): void {
  const name = contact || groups.saidName(who) || who.slice(0, 8);
  const groupName = groups.list().find((g) => g.id === group)?.name || t('a group');
  ask(t('Group map'), t('{name} joined {group} and now sees where you are.', { name, group: groupName }), [
    { text: t('Stop sharing'), style: 'destructive', onPress: () => void shares.stop(groupLiveKey(group)) },
    { text: t('OK') },
  ]);
}
