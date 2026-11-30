// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The contacts module of a build without it, as on a computer or in a browser, for the checks
// (checks/node-hooks.mjs): it draws no barcode of a pass (Barcodes.kt), so the screen shows its text.
export function passBarcodeRows(_format: 'aztec' | 'pdf417' | 'code128', _text: string, _charset: 'latin1' | 'utf8'): Promise<string[]> | null {
  return null;
}
