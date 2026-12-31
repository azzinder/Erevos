// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { phoneFlag } from './phone-flag';

// What is around the owner blurred in their picture of a video call. Kept as chosen for the calls
// after it. It fails to a blur, never to the room: with no face found the whole picture is blurred,
// and a camera that cannot blur is not told to be blurring.
// In a browser it is the computer's own, where it has one (Windows with its camera effects, a Mac,
// some Chromebooks): the camera says whether it can (`backgroundBlur`). Elsewhere there is no button.

export const aroundBlur = phoneFlag('erevos.calls-blur', false);

type Track = { getCapabilities?: () => object; applyConstraints?: (c: object) => Promise<void>; getSettings?: () => object };

let camera: Track | null = null;

const can = (track: Track | null): boolean => {
  const said = (track?.getCapabilities?.() as { backgroundBlur?: boolean[] } | undefined)?.backgroundBlur;
  return Array.isArray(said) && said.includes(true) && said.length > 1;
};

/** Whether the camera of the call going on can. */
export const canBlur = (): boolean => can(camera);

/** A camera's track as it is taken: blurred before the call has it, if so chosen. */
export function blurCamera(track: Track | undefined): Promise<void> | void {
  if (!track) return;
  camera = track;
  if (aroundBlur.on() && can(track)) return track.applyConstraints!({ backgroundBlur: true }).catch(() => undefined);
}

/** On or off, in the call going on too. Throws when the camera did not take it, and then nothing changed. */
export async function setBlur(on: boolean): Promise<void> {
  if (can(camera)) await camera!.applyConstraints!({ backgroundBlur: on });
  await aroundBlur.save(on);
}
