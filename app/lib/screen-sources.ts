// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { SHELL, shellFetch } from './shell';

// What of a computer can be shown in a call from Erevos's own window (desktop/screen.js): the shell
// lists its screens and windows, Erevos shows them, and the one chosen is the only one the page then
// gets, once, within a moment. Where the system has a question of its own for it (Linux with Wayland),
// that asks instead. In a browser the browser asks.

export type ScreenSource = { id: string; name: string; screen: boolean; picture: string };
export type ScreenSources = { sources: ScreenSource[] } | 'system' | 'refused';

/** The screens and windows to choose from; `system` where the system, or the browser, asks itself; `refused` where the system lets Erevos see none (a Mac's setting). */
export async function screenSources(): Promise<ScreenSources> {
  if (SHELL !== 'electron') return 'system';
  const answer = await shellFetch('/__screen');
  if (!answer.ok) throw new Error('The screens could not be listed.');
  const said = (await answer.json()) as { system?: unknown; refused?: unknown; sources?: unknown };
  if (said.system === true) {
    // The question that comes is let through as one chosen here would be.
    await chooseSource('');
    return 'system';
  }
  if (said.refused === true) return 'refused';
  const text = (v: unknown): v is string => typeof v === 'string';
  const list = Array.isArray(said.sources) ? (said.sources as Record<string, unknown>[]) : [];
  return { sources: list.flatMap((s) => (text(s.id) && text(s.name) ? [{ id: s.id, name: s.name, screen: s.screen === true, picture: text(s.picture) && s.picture.startsWith('data:image/') ? s.picture : '' }] : [])) };
}

/** The one chosen: the page's next question for a screen gets it. */
export async function chooseSource(id: string): Promise<void> {
  if (SHELL !== 'electron') return;
  const answer = await shellFetch(`/__screen?pick=${encodeURIComponent(id)}`, { method: 'PUT' });
  if (!answer.ok) throw new Error('It is not there any more.');
}

/** Tells the shell that the screen is shown, or no longer, so its window is kept out where the system can. */
export function screenShown(on: boolean): void {
  if (SHELL === 'electron') void shellFetch(`/__screen?on=${on ? 1 : 0}`, { method: 'PUT' }).catch(() => undefined);
}

/** Erevos's window kept out of screenshots, or no longer (lib/screen-privacy.ts), apart from a screen shown in a call. */
export function windowPrivate(on: boolean): void {
  if (SHELL === 'electron') void shellFetch(`/__screen?private=${on ? 1 : 0}`, { method: 'PUT' }).catch(() => undefined);
}

/** Tells of the computer being locked, where the shell hears of it (Windows and Mac). */
export function onComputerLock(told: () => void): () => void {
  if (typeof window === 'undefined' || SHELL !== 'electron') return () => undefined;
  window.addEventListener('erevos-locked', told);
  return () => window.removeEventListener('erevos-locked', told);
}
