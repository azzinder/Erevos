// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * A pause between tries of a connection that can be cut short: the person tapped «Try again»
 * (components/network-trouble.tsx), so the next try comes now instead of after the wait.
 */
export class WakeEarly {
  private readonly sleepers = new Set<() => void>();

  /** Waits `ms`, or less if woken meanwhile: true when it was woken. */
  sleep(ms: number): Promise<boolean> {
    return new Promise((resolve) => {
      const done = (early: boolean) => {
        clearTimeout(timer);
        this.sleepers.delete(wake);
        resolve(early);
      };
      const wake = () => done(true);
      const timer = setTimeout(() => done(false), ms);
      this.sleepers.add(wake);
    });
  }

  /** Ends every pause going on now. */
  wake(): void {
    for (const wake of [...this.sleepers]) wake();
  }

  /** How many are pausing now (for checks). */
  get waiting(): number {
    return this.sleepers.size;
  }
}
