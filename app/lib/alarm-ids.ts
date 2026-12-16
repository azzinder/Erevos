// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// One alarm notice (LivePlace.kt) for each kind and who it is about, made new when said again: 0 to
// 255, each new one the next free, so two never share one until 256 were said. An outing's
// (lib/live-run.ts) and a chat's SOS (lib/sos-alarm.ts).
const alarmIds = new Map<string, number>();

export function alarmIdOf(what: string): number {
  const was = alarmIds.get(what);
  if (was !== undefined) return was;
  const id = alarmIds.size % 256;
  if (alarmIds.size >= 256) alarmIds.clear();
  alarmIds.set(what, id);
  return id;
}

/** Forgets who the notices were about, as the space closes: its notices go with it (LivePlace.kt alarmsGone). */
export function forgetAlarmIds(): void {
  alarmIds.clear();
}
