// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { OnlyPart } from './open-link';

// What the space's screens are told of the lock (lock/context.tsx), from what Erevos shows now
// (app/_layout.tsx). A space with the password lock stays behind the password screen as it locks,
// its home screen kept as it was (#220): what its screens are told stays the same then, and as the
// same space shows again, so none of them is drawn again for it. Told that no space was open while
// they waited there, and then that theirs is again, every screen that reads it (the home screen,
// whole, with all its chats) was drawn twice more for nothing, the second time right after the
// fingerprint, where it is waited for.

/** What Erevos shows, as far as the lock goes. */
export type LockPhase =
  | { kind: 'open'; space: number; passwordLock: boolean; only?: OnlyPart }
  | { kind: 'locked'; behind?: number }
  | { kind: 'loading' | 'setup' | 'moved' | 'move-found' | 'keys-lost' };

export type LockShown = { space: number; passwordLock: boolean; only: OnlyPart | null };

/**
 * What the space's screens are told: the open space, whether its password lock is on, and whether
 * the password opened only a part of it, or a pattern only its hidden chats. Behind the password screen (`behind`) it is what it was
 * while the space showed: the same space, its lock on (only a space with the lock on waits there),
 * and the part as it was (`onlyWas`). With no space, as before any opened.
 */
export function lockShown(phase: LockPhase, onlyWas: OnlyPart | null): LockShown {
  if (phase.kind === 'open') return { space: phase.space, passwordLock: phase.passwordLock, only: phase.only ?? null };
  if (phase.kind === 'locked' && phase.behind !== undefined) return { space: phase.behind, passwordLock: true, only: onlyWas };
  return { space: 0, passwordLock: false, only: null };
}
