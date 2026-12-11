// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/** Where a finger at `x` on a bar `width` wide puts its value, 0 to 100 in `step`s (components/slider.tsx). */
export function sliderValue(x: number, width: number, thumb: number, step: number): number {
  const room = Math.max(1, width - thumb);
  const at = Math.min(1, Math.max(0, (x - thumb / 2) / room));
  return Math.min(100, Math.max(0, Math.round((at * 100) / step) * step));
}
