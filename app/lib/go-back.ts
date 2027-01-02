// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';

/** Back to where one came from, or to `home` when the screen was opened straight from a link. */
export function goBack(home: Href = '/?show=wall'): void {
  if (router.canGoBack()) router.back();
  else router.replace(home);
}
