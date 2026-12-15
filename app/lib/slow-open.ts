// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { slowStep } from './debug-log';

/**
 * Notes a screen opening slowly (lib/debug-log.ts slowStep): from its first draw for `key` (a chat,
 * a list) until two frames after it shows, as `<step>-slow` in `area` with `kind` beside it. Each
 * new `key` is timed anew; '' times nothing; one the app went away during, not at all. Says
 * nothing of which chat: `key` stays here.
 */
export function useSlowOpen(area: string, step: string, key: string, kind?: string): void {
  const timing = useRef<{ key: string; end: ReturnType<typeof slowStep> } | null>(null);
  if (key && timing.current?.key !== key) timing.current = { key, end: slowStep(area, step) };
  useEffect(() => {
    const it = timing.current;
    if (!key || !it || it.key !== key) return;
    // Frames stop while the app is away: an opening it went away during is not timed.
    let away = AppState.currentState !== 'active';
    const watch = AppState.addEventListener('change', (state) => {
      if (state !== 'active') away = true;
    });
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        watch.remove();
        if (!away) it.end(kind ? { kind } : undefined);
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      watch.remove();
    };
  }, [key, kind]);
}
