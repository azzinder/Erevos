// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Touch phones (#216, modules/erevos-device NfcTouch.kt, and on Sailfish OS sailfish/src/nfclink.h):
// two phones held back to back give
// each other what each holds, in one touch, both ways. What goes is one of these, said as
//   EREVOST1:<kind>:<what>
// - contact (c): this phone's contact link and the name it goes by: each adds the other, checked in
//   person from the start, as by Near me's pictures (app/chat.tsx addNear);
// - check (v): the code that checks a contact already added (lib/verify-code.ts): each checks the
//   other's against the keys it holds, as by a photo of their QR code;
// - device (d): a device's link code (lib/link-code.ts), which the phone takes as if it had
//   scanned it; the phone itself gives nothing that counts (p).
// A phone takes only the kind its screen asks for, and only what reads as such: the rest of the
// checking is done where a scanned code is. A phone not on that screen answers nothing and reads
// nothing.

export type TouchKind = 'c' | 'v' | 'd' | 'p';
export type Touched = { kind: TouchKind; what: string; name: string };

const PREFIX = 'EREVOST1:';
/** At most this many bytes as UTF-8, as NfcTouch.kt takes. */
export const MAX_TOUCH = 4096;
const MAX_NAME = 64;

/** How many bytes `text` takes as UTF-8, as NfcTouch.kt counts it. */
export function utf8Length(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c < 0xdc00 && i + 1 < text.length && (text.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
      n += 4;
      i++;
    } else n += 3;
  }
  return n;
}

/** Whether `text` goes in one touch: at most MAX_TOUCH bytes as UTF-8. */
export function fitsTouch(text: string): boolean {
  return utf8Length(text) <= MAX_TOUCH;
}

/** What this phone holds for the other: `what` a link or code, `name` (contacts only) the name it goes by. */
export function touchText(kind: TouchKind, what: string, name = ''): string {
  const body = kind === 'c' ? JSON.stringify({ l: what, n: name.slice(0, MAX_NAME) }) : what;
  return `${PREFIX}${kind}:${body}`;
}

/** What came from the other phone, read; null for anything else, or too long. */
export function readTouched(text: string): Touched | null {
  if (!fitsTouch(text) || !text.startsWith(PREFIX) || text.charAt(PREFIX.length + 1) !== ':') return null;
  const kind = text.charAt(PREFIX.length);
  const body = text.slice(PREFIX.length + 2);
  if (kind === 'c') {
    try {
      const said: unknown = JSON.parse(body);
      if (typeof said !== 'object' || said === null) return null;
      const { l, n } = said as { l?: unknown; n?: unknown };
      if (typeof l !== 'string' || !l) return null;
      return { kind, what: l, name: typeof n === 'string' ? n.slice(0, MAX_NAME) : '' };
    } catch {
      return null;
    }
  }
  if (kind === 'v' || kind === 'd') return body ? { kind, what: body, name: '' } : null;
  if (kind === 'p') return { kind, what: '', name: '' };
  return null;
}
