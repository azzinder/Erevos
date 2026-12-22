// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { isOwnText, t } from './i18n';

// What went wrong, in words for the person in front of the screen. What Erevos itself says when
// something fails is already such words, in their language, and is shown as it is. What the
// system, the network or a library says ("TypeError: Network request failed", a Java exception, a
// JSON parser's complaint) is not: it is in English, names things no one asked about, and reads as
// if Erevos broke. Those are said plainly here, by their kind (requested by the maintainer, 12-22).

// No way through to the other side.
const NETWORK =
  /network request failed|failed to fetch|networkerror|load failed|econnre|enotfound|ehostunreach|enetunreach|unable to resolve host|failed to connect|connection (was )?(refused|reset|closed|aborted)|socket (closed|hang up)|software caused connection abort|no address associated/i;
// It did not answer in time.
const SLOW = /\btimed? ?out\b|\btimeout\b|etimedout/i;
// Words of the code, not of Erevos.
const CODE =
  /^[A-Za-z.]*(Error|Exception)\b|\b(undefined|null|NaN)\b|is not a function|is not defined|cannot read propert|unexpected (token|end)|\bJSON\b|\n\s+at |[{}]|\b(java|kotlin|expo|okhttp3?|android)\.[\w.]+|\berrno\b|\[object /i;

/** What an error says, for showing: Erevos's own words as they are, anything else by its kind. */
export function plainError(error: unknown): string {
  const said = (error instanceof Error ? error.message : String(error ?? '')).trim();
  if (!said) return t('Something went wrong. Try again.');
  if (isOwnText(said)) return said;
  if (NETWORK.test(said)) return t('No connection, or the other side did not answer. Check the internet and try again.');
  if (SLOW.test(said)) return t('It took too long and stopped. Try again.');
  if (CODE.test(said)) return t('Something went wrong. Try again.');
  // Its first line only: the rest, when there is any, is for those who write Erevos.
  return said.split('\n')[0];
}
