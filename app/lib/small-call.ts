// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { callAudio } from '../modules/erevos-call';
import { phoneFlag } from './phone-flag';

// A video call that goes on in a small window over other apps as Erevos is left (Android 8 and
// later, modules/erevos-call, SmallCall.kt). On until turned off (Settings, Calls). Never for a
// hidden chat's call, whose picture would stay on the screen after its chats closed.

export const smallCalls = phoneFlag('erevos.calls-small', true);

export const canSmallCalls = (): boolean => {
  try {
    return callAudio?.smallCallCan?.() === true;
  } catch {
    return false;
  }
};

/** While `may`, leaving Erevos makes the call small, lying or standing as the screen is. Whether it is small now. */
export function useSmallCall(may: boolean, lying: boolean): boolean {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    if (!callAudio?.smallCallWant) return;
    const heard = callAudio.addListener?.('onSmallCall', ({ on }) => setSmall(on));
    return () => {
      heard?.remove();
      void callAudio?.smallCallWant?.(false, 0, 0).catch(() => undefined);
    };
  }, []);
  useEffect(() => {
    void callAudio?.smallCallWant?.(may && smallCalls.on(), lying ? 16 : 9, lying ? 9 : 16).catch(() => undefined);
  }, [may, lying]);
  return small;
}
