// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

// The phone's reduce motion setting, watched (lib/motion.ts says what moves with it).

let reduceMotion: boolean | null = null;
const watchers = new Set<() => void>();
let watching = false;

function setReduceMotion(on: boolean) {
  reduceMotion = on;
  for (const watcher of watchers) watcher();
}

function watchReduceMotion(watcher: () => void): () => void {
  watchers.add(watcher);
  if (!watching) {
    watching = true;
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion, () => setReduceMotion(true));
    AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
  }
  return () => watchers.delete(watcher);
}

/** Whether the phone's reduce motion setting is on; null until it is known. */
export function useReduceMotion(): boolean | null {
  return useSyncExternalStore(watchReduceMotion, () => reduceMotion, () => null);
}

