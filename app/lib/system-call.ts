// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { callAudio } from '../modules/erevos-call';
import { phoneFlag } from './phone-flag';

// An Erevos call told to Android's own phone system (modules/erevos-call, SystemCall.kt), so the
// button of a headset, a watch or a car answers it, ends it and mutes it. Android and what is
// connected to it are told only that there is an Erevos call: no name and no number. Of a hidden
// chat's call nothing is told at all, as it rings with no name of its own either. Off until the
// owner turns it on (Settings, Calls): Android then moves the call's sound.

export const headsetCalls = phoneFlag('erevos.calls-headset', false);

export const canHeadsetCalls = (): boolean => {
  try {
    return callAudio?.systemCallCan?.() === true;
  } catch {
    return false;
  }
};

/** Turned on or off; off, Android forgets that Erevos makes calls. */
export async function setHeadsetCalls(on: boolean): Promise<void> {
  await headsetCalls.save(on);
  if (!on) callAudio?.systemCallForget?.();
}

/** What the phone does with a call told to it. */
export type SystemCalls = { begin(outgoing: boolean, video: boolean): boolean; active(): void; end(): void };

export type Told = { state: string; outgoing?: boolean; video: boolean };

const RUNS = new Set(['connecting', 'connected', 'in']);

/**
 * Tells the phone of one call at a time, from when it rings or is made until it ends: each step
 * once, whatever the call screen says how often. A call it does not take goes on without it.
 */
export function systemCallKeeper(phone: SystemCalls, on: () => boolean) {
  let told: Told | null = null;
  let refused: Told | null = null;
  let active = false;
  const end = () => {
    if (!told) return;
    told = null;
    active = false;
    phone.end();
  };
  return {
    /** The call that shows now, or none; `hidden`: of a hidden chat, never told. */
    follow(call: Told | null, hidden: boolean): void {
      if (told && (call !== told || call.state === 'ended')) end();
      if (!call || call.state === 'ended' || hidden || call === refused) return;
      if (!told) {
        // Turned on during a call, it is told of the next.
        if (!on() || !phone.begin(call.state !== 'incoming', call.video)) {
          refused = call;
          return;
        }
        told = call;
      }
      if (!active && RUNS.has(call.state)) {
        active = true;
        phone.active();
      }
    },
    /** The call the phone knows of. */
    told: (): Told | null => told,
    end,
  };
}

// The call answered from a headset, a watch or a car, until the call screen takes it: it asks for
// the microphone, which Android gives only to Erevos on the screen (components/call-host.tsx).
const ANSWER_MS = 20_000;
let answering: { call: object; until: number } | null = null;
const waiting = new Set<() => void>();

export function askAnswer(call: object, now = Date.now()): void {
  answering = { call, until: now + ANSWER_MS };
  for (const told of [...waiting]) told();
}

/** Whether `call` was answered so, once. */
export function takeAnswer(call: object | null, now = Date.now()): boolean {
  if (!answering || !call || answering.call !== call) return false;
  const good = answering.until > now;
  answering = null;
  return good;
}

export function onAskAnswer(told: () => void): () => void {
  waiting.add(told);
  return () => void waiting.delete(told);
}
