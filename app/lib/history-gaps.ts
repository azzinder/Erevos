// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// What of the history did not come to a linked device (lib/devices.ts takePacks). The phone says of
// each pack the times it covers and those of all it brings this time, so a pack that was gone or
// damaged as it was taken, or one never said, leaves its times missing here (Came.lost) until a pack
// that covers them is taken: brought again from the phone, as what is here already is not kept twice.

import type { Came } from '../lock/devices-data';
import { withoutSpan, withSpan, type Span } from '../lock/spans';

const EVER: Span = [0, Number.MAX_SAFE_INTEGER];

const orNone = (came: Came): Came => {
  const { lost, spans, ...rest } = came;
  return { ...rest, ...(lost && lost.length > 0 ? { lost } : {}), ...(spans && Object.keys(spans).length > 0 ? { spans } : {}) };
};

/** `came` once the phone said a pack: the times between it and the one before are missing. */
export function packSaid(came: Came, said: { offer: { ids: string }; span?: Span; whole?: Span }): Came {
  const { offer, span, whole } = said;
  // From an Erevos before this one: what it covers is not known.
  if (!span || !whole) return came;
  let lost = came.lost ?? [];
  const same = !!came.whole && came.whole[0] === whole[0] && came.whole[1] === whole[1];
  // The phone began anew before all of the last time was said: the rest of it did not come.
  if (!same && !came.last && came.whole && came.to !== undefined && came.to < came.whole[1]) lost = withSpan(lost, [came.to + 1, came.whole[1]]);
  const next = same && came.to !== undefined ? came.to + 1 : whole[0];
  if (span[0] > next) lost = withSpan(lost, [next, span[0] - 1]);
  return orNone({ ...came, lost, whole, to: same && came.to !== undefined ? Math.max(came.to, span[1]) : span[1], spans: { ...came.spans, [offer.ids]: span } });
}

/** `came` once the pack `ids` was taken (`whole`), or let go of as it was gone or could not be read. */
export function packTaken(came: Came, ids: string, whole: boolean): Came {
  const { [ids]: span, ...spans } = came.spans ?? {};
  const lost = came.lost ?? [];
  if (whole) return orNone({ ...came, lost: span ? withoutSpan(lost, span) : lost, spans });
  // A pack of a phone from before says no times: all may be missing, until all is brought again.
  return orNone({ ...came, lost: withSpan(lost, span ?? EVER), spans });
}
