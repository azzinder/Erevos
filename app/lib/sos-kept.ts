// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { currentSpace } from '../lock/keys';
import { loadExtra, prepareExtras, saveExtra } from '../lock/space-extra';
import { NO_SOS, noSos, readSos, type SosSettings } from './sos';

// The SOS of the space open (lib/sos.ts), read and kept in its own entry, sealed with the space's
// key (lock/space-extra.ts 'sos').

/** The SOS of the space open, or none. */
export async function loadSos(): Promise<SosSettings> {
  const { space, key } = currentSpace();
  if (!key) return NO_SOS;
  try {
    const text = await loadExtra('sos', space, key);
    return text ? readSos(JSON.parse(text)) : NO_SOS;
  } catch {
    return NO_SOS;
  }
}

/**
 * Keeps the SOS of the space open. What a screen changed is sealed again for the panic password
 * at the next look (`ps` 0), unless `sealedAt` says when it just was. The key it is sealed to is
 * the one kept, whatever `settings` say, unless `pp` gives another (lib/panic-seal.ts, and the
 * panic screen as the panic password is set); with none and nothing chosen, the entry is emptied.
 * The keys spent on it for each contact (`pk`) and how it went through Tor (`pt`) are the ones
 * kept, unless given.
 */
export async function saveSos(settings: SosSettings, sealedAt = 0, pp?: string, pk?: SosSettings['pk'], pt?: string): Promise<void> {
  const { space, key } = currentSpace();
  if (!key) throw new Error('No space is open.');
  await prepareExtras(space, key);
  const before = pp === undefined || pk === undefined || pt === undefined ? await loadSos() : null;
  const clean = readSos({ ...settings, pp: pp ?? before?.pp ?? '', ps: sealedAt, pk: pk ?? before?.pk ?? {}, pt: pt ?? before?.pt ?? '' });
  await saveExtra('sos', space, key, noSos(clean) && !clean.pp ? null : JSON.stringify(clean));
}
