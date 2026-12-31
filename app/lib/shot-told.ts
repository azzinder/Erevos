// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { device } from '../modules/erevos-device';
import { nudgeFree } from './nudge-rules';

// A chat that tells of screenshots: turned on by either of the two (Contact.shotsTell, agreed as
// Block screenshots is), each phone that can tell then says so in the chat, as a message of its own,
// when a screenshot is taken while the chat shows. Android 14 and later tell of those taken with the
// phone's buttons. A recording, another camera, a computer on a cable, an older Android, a browser or
// an Erevos someone changed say nothing, and the screen that turns it on says that too: no word of a
// screenshot is no promise that none was taken. With screenshots blocked there is none to tell of.

/** Whether this phone can tell. */
export const CAN_TELL_SHOTS = (() => {
  try {
    return device?.shotCan?.() === true;
  } catch {
    return false;
  }
})();

/** What it goes as: a camera, as the words an Erevos from before shows. */
export const shotContent = (): { text: string; shot: true } => ({ text: '📸', shot: true });

/** Calls `taken` at each screenshot, several in a row as one, until the function given back is called. */
export function watchShots(taken: () => void): () => void {
  if (!CAN_TELL_SHOTS || !device) return () => undefined;
  let last = 0;
  const heard = device.addListener('onShot', () => {
    const now = Date.now();
    if (!nudgeFree(last, now)) return;
    last = now;
    taken();
  });
  device.shotWatch?.();
  return () => {
    heard.remove();
    device?.shotStop?.();
  };
}
