// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * Secret bytes that JavaScript held for one use, zeroed once that use is over, whatever it gave:
 * so the copy does not wait in memory until the garbage collector takes it. The bytes must be
 * this use's own (a copy made for it), never ones that something else still reads.
 */
export async function withSecret<T>(secret: Uint8Array, use: (secret: Uint8Array) => Promise<T>): Promise<T> {
  try {
    return await use(secret);
  } finally {
    secret.fill(0);
  }
}
