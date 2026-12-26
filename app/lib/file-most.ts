// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { loadCurrentSpaceData } from '../lock/space-data';
import { MAX_FILE } from './attachments';
import { t } from './i18n';
import { isOpenPlace } from './open-place';
import type { Relay } from './relay';

// How large a file may be that goes to a contact or a group: MAX_FILE, or less from a free place on
// the server (lib/open-place.ts), which moves so many megabytes a day (crates/erevos-relay/src/open.rs
// DEFAULT_FILES_MB, 300). The server sees only chunks, not which make one file, so the phone keeps to
// this itself; the day's share the server counts. A file that comes may be larger than what is sent.

/** The largest file sent from a free place: three of them fit in its day. */
export const FREE_FILE = 100 * 1000 * 1000;

/** The largest file that goes through our relay `own`. */
export async function fileMostFrom(own: Pick<Relay, 'url' | 'token'> | null): Promise<number> {
  if (!own?.token) return MAX_FILE;
  try {
    const { ownToken } = await loadCurrentSpaceData();
    return isOpenPlace({ url: own.url, token: own.token, ownToken }) ? FREE_FILE : MAX_FILE;
  } catch {
    // The space's own data cannot be read now: the server's daily share still holds.
    return MAX_FILE;
  }
}

/** fileMostFrom, for a screen that says it. */
export function useFileMost(own: Pick<Relay, 'url' | 'token'> | null): number {
  const [most, setMost] = useState(MAX_FILE);
  const url = own?.url ?? '';
  const token = own?.token ?? '';
  useEffect(() => {
    let on = true;
    void fileMostFrom(url ? { url, token } : null).then((found) => {
      if (on) setMost(found);
    });
    return () => {
      on = false;
    };
  }, [url, token]);
  return most;
}

/** What is said of a file larger than `most`, which was not sent. */
export function tooLargeToSend(most: number): string {
  return most < MAX_FILE
    ? t('Not sent. From your free place on the server, a file can be {most} MB at most.', { most: most / 1_000_000 })
    : t('Not sent. Files can be {most} MB at most.', { most: most / 1_000_000 });
}
