// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A style's own faces name their weight (Inter_600SemiBold); its «bold» is not always the
// heavier one: Nocturne sets medium (500) where others set bold (theme/fonts.ts).

/** The weight a face's name carries: 600 for «Inter_600SemiBold»; 400 when it names none. */
export function faceWeight(face: string): number {
  const found = /_(\d{3})/.exec(face);
  return found ? Number(found[1]) : 400;
}

/**
 * The weight that draws the heavier of a style's semibold and bold faces: '700' (its bold) unless
 * that face is lighter than its semibold, then '600'. Without faces of its own, '700'.
 */
export function heaviestWeight(fonts: { semibold: string; bold: string } | null | undefined): '600' | '700' {
  return fonts && faceWeight(fonts.bold) < faceWeight(fonts.semibold) ? '600' : '700';
}
