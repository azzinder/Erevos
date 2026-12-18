// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How the owner of this phone asks a server's operator to see it (lib/admin-label.ts): the text as
// it goes, and the phone's model as the button that fills it in says it. Self-contained on purpose,
// so it can run under plain Node for checks.

/** The most characters kept, as the relay keeps them (crates/erevos-relay/src/server.rs LABEL_CHARS). */
export const LABEL_CHARS = 40;
/** The most bytes a relay takes (server.rs MAX_LABEL): characters past it are left out, never the request. */
export const MAX_LABEL = 120;

/** Letters, digits, spaces and `,.-` only, one space between words, at most LABEL_CHARS: as the relay keeps it. */
export function cleanLabel(text: string): string {
  const kept = [...text.replace(/\s/g, ' ')].filter((c) => /[\p{L}\p{N} ,.\-]/u.test(c)).join('');
  return [...kept.split(' ').filter(Boolean).join(' ')].slice(0, LABEL_CHARS).join('').trim();
}

/** What goes at the end of a request for a place (REDEEM, CLAIM, OPEN): a 1-byte length and the
 *  text, or nothing when there is none. */
export function labelBytes(text: string): Uint8Array {
  const chars = [...cleanLabel(text)];
  const encode = () => new TextEncoder().encode(chars.join('').trim());
  let bytes = encode();
  while (bytes.length > MAX_LABEL) {
    chars.pop();
    bytes = encode();
  }
  if (bytes.length === 0) return new Uint8Array(0);
  return Uint8Array.of(bytes.length, ...bytes);
}

/** The phone's model, as the button fills it in: the maker and model on Android ('Google Pixel 9
 *  Pro' says 'Pixel 9 Pro'), else the browser and system ('Firefox, Linux'). '' when none is known. */
export function modelOf(how: { os: string; brand?: string; model?: string; userAgent?: string }): string {
  if (how.os === 'android' && how.model) {
    const brand = (how.brand ?? '').trim();
    const model = how.model.trim();
    return cleanLabel(brand && !model.toLowerCase().startsWith(brand.toLowerCase()) && !/^google$/i.test(brand) ? `${brand} ${model}` : model);
  }
  const agent = how.userAgent ?? '';
  if (!agent) return '';
  const browser = /Firefox\//.test(agent) ? 'Firefox' : /Edg\//.test(agent) ? 'Edge' : /Chrome\/|Chromium\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : '';
  const system = /iPhone/.test(agent) ? 'iPhone' : /iPad/.test(agent) ? 'iPad' : /Android/.test(agent) ? 'Android' : /Windows/.test(agent) ? 'Windows' : /Macintosh|Mac OS X/.test(agent) ? 'Mac' : /Linux/.test(agent) ? 'Linux' : '';
  return cleanLabel([browser, system].filter(Boolean).join(', '));
}
