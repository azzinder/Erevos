// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A channel's colour before its identity is known: from its keys, as its link holds them.
/** Four hex letters drawn from `bundle`, for components/channel-face.tsx. */
export function bundleHue(bundle: string): string {
  let n = 7;
  for (let i = 0; i < 64 && i < bundle.length; i++) n = (n * 31 + bundle.charCodeAt(i)) & 0xffff;
  return n.toString(16).padStart(4, '0');
}
