// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { callAudio } from '../modules/erevos-call';
import { freeRoom } from './files';
import { openHiddenPlace } from './hidden-contacts';
import { canKeepMaps, fetchMap, keptMaps, mapNeededUntil, mapOffers, mapsThroughTor, openMaps } from './maps';
import type { Outing } from './outing';
import { autoPlan, autoWait, stillMissing, type OutingMapsState } from './outing-maps';

// An outing's maps on this phone (lib/outing-maps.ts): fetched by themselves once the member is in,
// as autoPlan allows, or with the card's Get now; what each outing's stand at, for its card.

const states = new Map<string, OutingMapsState>();
const waiting = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function set(id: string, state: OutingMapsState) {
  states.set(id, state);
  listeners.forEach((listener) => listener());
}

/** Calls `listener` as an outing's maps change. Returns how to stop. */
export function onOutingMapsChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Where an outing's maps are on this phone, as last known; null when it needs none. */
export function outingMapsOf(outing: Outing): OutingMapsState | null {
  if (outing.maps.length === 0 || !canKeepMaps()) return null;
  const kept = new Set(keptMaps().map((m) => m.id));
  if (outing.maps.every((id) => kept.has(id))) return { kind: 'ready' };
  return states.get(outing.id) ?? null;
}

const onWifi = () => {
  try {
    const kind = callAudio?.networkKind?.();
    return (kind === 'wifi' || kind === 'ethernet') && callAudio?.networkMetered?.() !== true;
  } catch {
    return false;
  }
};

/**
 * The member is in (or the space opened during the outing): the maps kept are kept for it too, and
 * those missing go by themselves, after a wait by chance, as autoPlan allows.
 */
export function prepareOutingMaps(outing: Outing): void {
  if (outing.maps.length === 0 || !canKeepMaps() || openHiddenPlace() || waiting.has(outing.id)) return;
  void openMaps().then(() => {
    const kept = new Set(keptMaps().map((m) => m.id));
    for (const id of outing.maps) if (kept.has(id)) mapNeededUntil(id, outing.until);
    if (outing.maps.every((id) => kept.has(id))) return;
    waiting.set(
      outing.id,
      setTimeout(() => {
        waiting.delete(outing.id);
        void fetchOutingMaps(outing, false);
      }, autoWait(Math.random())),
    );
  });
}

/** Fetches an outing's missing maps: by themselves (`asked` false) as autoPlan allows, or now, asked on the card, on mobile data and above the limit too. */
export async function fetchOutingMaps(outing: Outing, asked: boolean): Promise<void> {
  if (!canKeepMaps()) return;
  await openMaps();
  const tor = mapsThroughTor();
  let offers;
  try {
    offers = await mapOffers(tor);
  } catch {
    set(outing.id, { kind: 'missing', size: 0, offers: [], why: 'none' });
    return;
  }
  const kept = new Set(keptMaps().map((m) => m.id));
  const plan = autoPlan(outing.maps, kept, offers, { wifi: asked || onWifi(), free: await freeRoom().catch(() => null), hidden: openHiddenPlace() !== null });
  if ('ready' in plan) return set(outing.id, { kind: 'ready' });
  let go: typeof offers;
  if ('go' in plan) go = plan.go;
  else if (asked && (plan.why === 'data' || plan.why === 'large')) go = plan.missing;
  else {
    const need = new Set(outing.maps).size;
    const have = need - stillMissing(outing.maps, kept).length;
    return set(outing.id, { kind: 'missing', size: plan.size, offers: plan.missing, why: plan.why, ...(have > 0 ? { have, need } : {}) });
  }
  const of = go.reduce((sum, o) => sum + o.size, 0);
  let done = 0;
  for (const offer of go) {
    try {
      await fetchMap(offer, tor, (got) => set(outing.id, { kind: 'fetching', got: done + got, of }), undefined, undefined, { picked: false, outing: outing.until });
      done += offer.size;
    } catch {
      return set(outing.id, { kind: 'missing', size: of - done, offers: go, why: 'none' });
    }
  }
  // Ready only with every map the outing needs: one the server did not offer is still missing.
  const need = new Set(outing.maps).size;
  const missing = stillMissing(outing.maps, new Set(keptMaps().map((m) => m.id)));
  if (missing.length === 0) return set(outing.id, { kind: 'ready' });
  set(outing.id, { kind: 'missing', size: 0, offers: [], why: 'none', have: need - missing.length, need });
}
