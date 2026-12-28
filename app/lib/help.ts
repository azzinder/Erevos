// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { device } from '../modules/erevos-device';
import type { HelpEnd, HelpHand } from './call-help';
import type { E2E } from './e2e';

// Erevos Help on this phone, and who may ask to help on it (app/help.tsx, lib/call-help.ts). It is an
// app of its own (help/), for Android alone, spoken to through Android's Messenger (Help.kt): both
// sides take only words of an app signed with their own key. Erevos works the same without it.

/** Erevos Help here: not on this kind of device, or in a build from before (`cannot`); not installed; one
 *  not signed as this Erevos is (`strange`); installed with no permission yet; or ready. */
export type HelpState = 'cannot' | 'none' | 'strange' | 'off' | 'ready';

export function helpState(): HelpState {
  try {
    return device?.helpState?.() ?? 'cannot';
  } catch {
    return 'cannot';
  }
}

/** Opens Erevos Help, where its permission is given and what was opened is seen. */
export function openHelp(): boolean {
  return device?.helpOpen?.() === true;
}

/** The name of a contact who may ask to help here now: let by the owner, and checked in person; else null. */
export function helperName(e2e: Pick<E2E, 'mayHelp' | 'contacts'>, identity: string): string | null {
  if (!e2e.mayHelp(identity)) return null;
  return e2e.contacts().find((c) => c.identity === identity)?.name || null;
}

/** One checked in person, and whether they may ask. Hidden contacts are kept apart from these, so none is here. */
export type Helper = { identity: string; name: string; may: boolean };

export function helpersOf(e2e: Pick<E2E, 'mayHelp' | 'contacts' | 'verifiedAt' | 'onLinkedDevice'>): Helper[] {
  if (e2e.onLinkedDevice()) return [];
  return e2e
    .contacts()
    .filter((c) => !c.request && !!c.name && e2e.verifiedAt(c.identity) > 0)
    .map((c) => ({ identity: c.identity, name: c.name, may: e2e.mayHelp(c.identity) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const WHY: Record<string, HelpEnd> = { TIME: 'time', STOP: 'stopped', LOCKED: 'locked', EREVOS: 'stopped', OFF: 'failed' };

type HelpEvent = { what: string; left?: number; blocked?: boolean; waits?: boolean; why?: string };
type Listens = (told: (event: HelpEvent) => void) => () => void;

/** The part of the phone's module it takes (modules/erevos-device). */
export type HelpDevice = {
  helpState?(): HelpState;
  helpAsks?(who: string): void;
  helpAsksNoMore?(): void;
  helpBegin?(who: string, ms: number): boolean;
  helpAct?(kind: string, x: number, y: number, toX: number, toY: number, ms: number, text: string): void;
  helpEnd?(): void;
};

export function makeHand(on: HelpDevice, listen: Listens): HelpHand {
  let stopHearing: (() => void) | null = null;
  const hush = () => {
    stopHearing?.();
    stopHearing = null;
  };
  return {
    ready() {
      try {
        return on.helpState?.() === 'ready';
      } catch {
        return false;
      }
    },
    asks: (who) => on.helpAsks?.(who),
    asksNoMore: () => on.helpAsksNoMore?.(),
    begin(who, ms, told) {
      hush();
      stopHearing = listen((event) => {
        if (event.what === 'state') told.now({ left: event.left ?? 0, blocked: event.blocked === true, waits: event.waits === true });
        else if (event.what === 'ended' || event.what === 'refused' || event.what === 'gone') {
          hush();
          told.ended(event.what === 'ended' ? (WHY[event.why ?? ''] ?? 'failed') : 'failed');
        }
      });
      if (on.helpBegin?.(who, ms) === true) return;
      hush();
      told.ended('failed');
    },
    act(act) {
      const at = 'x' in act ? act : { x: 0, y: 0 };
      const to = act.do === 'swipe' ? act : { toX: 0, toY: 0, ms: 0 };
      on.helpAct?.(act.do, at.x, at.y, to.toX, to.toY, to.ms, act.do === 'type' ? act.text : '');
    },
    end() {
      hush();
      on.helpEnd?.();
    },
  };
}

/** Erevos Help for a call (lib/webrtc.ts): undefined where there is none to speak to. */
export const helpHand: HelpHand | undefined = device?.helpState
  ? makeHand(device, (told) => {
      const heard = device!.addListener('onHelp', told);
      return () => heard.remove();
    })
  : undefined;
