// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { device } from '../modules/erevos-device';
import { phoneFlag } from './phone-flag';

// What is around the owner blurred in their picture of a video call. Kept as chosen for the calls
// after it. It fails to a blur, never to the room: with no face found the whole picture is blurred,
// and a camera that cannot blur is not told to be blurring.
// On Android it is Erevos's own (modules/erevos-device AroundBlur.kt), an oval around the face; in a
// browser, around-blur.web.ts.

export const aroundBlur = phoneFlag('erevos.calls-blur', false);

type Track = { kind?: string; _setVideoEffects?: (names: string[]) => void };

/** Whether this phone can blur at all. */
export const canBlur = (): boolean => typeof device?.aroundReady === 'function';

let taken = new WeakSet<Track>();

/** A camera's track, before any call has it: it goes through the blur from its first picture on. */
export function blurCamera(track: Track | undefined): void {
  if (!track || !canBlur() || taken.has(track)) return;
  // Without the blur chosen the camera's pictures take their usual way, untouched.
  if (!aroundBlur.on()) return void (camera = track);
  put(track);
}

let camera: Track | null = null;

function put(track: Track) {
  camera = track;
  device!.aroundBlur!(aroundBlur.on());
  track._setVideoEffects?.([device!.aroundReady!()]);
  taken.add(track);
}

/** On or off, in the call going on too. Throws when it could not be kept, and then nothing changed. */
export async function setBlur(on: boolean): Promise<void> {
  await aroundBlur.save(on);
  if (!canBlur()) return;
  device!.aroundBlur!(on);
  if (on && camera && !taken.has(camera)) put(camera);
}
