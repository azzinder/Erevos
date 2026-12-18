// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How the owner of this space asks a server's operator to see the phone (Settings → Privacy and
// security → How the server's operator sees me): empty unless they type it, or tap to fill in the
// phone's model. Only what is typed goes, and only when this space takes a place on a server (an
// invite, a sign-in, an open place; lib/relay.ts): the relay writes it beside that place's line,
// which its operator sees in the Panel. Nothing goes on its own, not the phone's name, not its
// model. Each space keeps its own (SpaceData.adminLabel), so no two spaces' places carry the same
// words unless the owner types them twice.

import { Platform } from 'react-native';
import { cleanLabel, modelOf } from './admin-label-text';
import { loadCurrentSpaceData, updateCurrentSpaceData } from '../lock/space-data';

/** The open space's, '' when none is typed or no space is open. */
export async function adminLabel(): Promise<string> {
  return (await loadCurrentSpaceData().catch(() => null))?.adminLabel ?? '';
}

/** Keeps the open space's, cleaned as the relay keeps it. Throws when it could not be kept. */
export async function saveAdminLabel(value: string): Promise<string> {
  const clean = cleanLabel(value);
  await updateCurrentSpaceData({ adminLabel: clean || undefined });
  return clean;
}

/** This phone's model, for the button that fills it in; '' when none is known. */
export function phoneModel(): string {
  const constants = (Platform.constants ?? {}) as { Brand?: string; Model?: string };
  const agent = typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string' ? navigator.userAgent : '';
  return modelOf({ os: Platform.OS, brand: constants.Brand, model: constants.Model, userAgent: agent });
}
