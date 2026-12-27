// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { OpenScreen, ScreenEnd, Screens, Track } from './call';
import { t } from './i18n';

// This device's screen shown in a call (lib/call.ts shareScreen), what each kind of device does
// around the picture itself: an Android phone (phoneScreens, given to lib/webrtc.ts), and a computer's
// browser or Erevos's own window there (pageScreens, lib/webrtc.web.ts). An iPhone's browser, a
// phone's browser and Sailfish OS can only see one.
//
// On the phone Erevos itself is never in the picture: its windows are kept out of it (keepPrivate,
// FLAG_SECURE) from before Android asks until a moment after it stops, so where Erevos is, there is
// black, and the other side is told so. It stops by itself as the phone's screen goes off. On a
// computer nothing keeps a window out on every system, so the call's screen covers all of Erevos
// meanwhile, with no names on it (components/call-share.tsx).

/** What the phone gives for it: react-native-webrtc's capture, and ScreenShare.kt. */
export type Phone = {
  /** Asks the owner, by Android's own question, and starts the capture: rejects when they say no. */
  capture(scale: number): Promise<{ track: Track & { release?(): void } }>;
  /** The screen's size in its own dots. */
  size(): { width: number; height: number };
  keepOut(on: boolean): void;
  prepare(channel: string): boolean;
  notice(title: string, text: string, stop: string, back: string): void;
  stop(): void;
  locked(): boolean;
  onStop(told: (why: 'outside' | 'locked') => void): () => void;
  /** Whether Erevos is in front; told as it changes. */
  inFront(): boolean;
  onFront(told: () => void): () => void;
  arrowAllowed(): boolean;
  arrowAt(x: number, y: number, name: string): void;
};

/** The shorter side of the picture sent, in dots: what is written stays readable, and the phone, which makes VP8 itself, keeps up. */
export const SCREEN_SHORT_SIDE = 720;
/** How long Erevos stays kept out of the picture after it stopped: the last of it may still be on its way, milliseconds. */
export const KEPT_OUT_AFTER_MS = 1_000;
/** How long the owner has for Android's own question, milliseconds: gone without an answer, it would never be over. */
export const ASKED_FOR_MS = 120_000;

export function screenScale({ width, height }: { width: number; height: number }): number {
  const short = Math.min(width, height);
  return short > 0 ? Math.min(1, SCREEN_SHORT_SIDE / short) : 1;
}

let pointerName = '';
/** The name beside the arrow on this phone while its screen is shown; '' for none, as for a hidden contact. */
export function namePointer(name: string): void {
  pointerName = name;
}

export function phoneScreens(phone: Phone | null): Screens {
  return {
    can: () => phone !== null,
    covered: () => phone?.inFront() === true,
    arrow: () => phone?.arrowAllowed() === true,
    point: (x, y) => phone?.arrowAt(x, y, pointerName),
    async open({ ended, changed }): Promise<OpenScreen | null> {
      if (!phone) return null;
      let over = false;
      let track: (Track & { release?(): void }) | null = null;
      const stops: (() => void)[] = [];
      const close = () => {
        if (over) return;
        over = true;
        for (const stop of stops) stop();
        try {
          track?.stop();
          // Its capture and service go only as it is let go of.
          track?.release?.();
        } catch {
          // Gone already.
        }
        phone.stop();
        setTimeout(() => phone.keepOut(false), KEPT_OUT_AFTER_MS);
      };
      const end = (why: ScreenEnd) => {
        if (!over) ended(why);
      };
      // Before Android asks, so nothing of Erevos is in the first picture.
      phone.keepOut(true);
      try {
        stops.push(phone.onStop(end));
        if (!phone.prepare(t('Your screen in a call'))) throw new Error('No screen to show.');
        const asked = phone.capture(screenScale(phone.size()));
        // A yes that comes once it was given up is not used, and nothing is captured for it.
        void asked.then((late) => {
          if (!over) return;
          late.track.stop();
          late.track.release?.();
        }).catch(() => undefined);
        let limit: ReturnType<typeof setTimeout> | undefined;
        const unanswered = new Promise<never>((_, reject) => {
          limit = setTimeout(() => reject(new Error('No answer about the screen.')), ASKED_FOR_MS);
        });
        const got = await Promise.race([asked, unanswered])
          .catch((error: unknown) => {
            if (refused(error)) return null;
            throw error;
          })
          .finally(() => clearTimeout(limit));
        if (!got) {
          close();
          return null;
        }
        track = got.track;
        // Android ends it: from its own mark at the top of the screen, or as the phone locks.
        track.addEventListener?.('ended', () => end(phone.locked() ? 'locked' : 'outside'));
        stops.push(phone.onFront(changed));
        phone.notice(t('Erevos: you are showing your screen'), t('The other side sees what is on it.'), t('Stop'), t('To the call'));
        return { track, close };
      } catch (error) {
        close();
        throw error;
      }
    },
  };
}

// The owner said no to the system's question.
const refused = (error: unknown): boolean => {
  const said = error as { name?: unknown; message?: unknown; code?: unknown } | null;
  return [said?.name, said?.message, said?.code].some((word) => typeof word === 'string' && word.includes('NotAllowed'));
};

/** The part of a browser it takes. */
export type PageMedia = { getDisplayMedia?(options: unknown): Promise<{ getVideoTracks(): Track[]; getTracks(): Track[] }> };

/**
 * A computer's screen, a window of it or a page of its browser, as its owner chooses in the browser's
 * own question, or in Erevos's window (lib/screen-sources.ts). `can`: not on a phone, whose browser says it could and does not.
 * `shown`: told as it starts and stops, for what keeps Erevos's own window out (desktop/screen.js), and gives
 * back how to hear of the computer being locked.
 */
export function pageScreens(media: () => PageMedia | undefined, can: () => boolean, shown: { on(): void; off(): void; onLock(told: () => void): () => void }): Screens {
  return {
    can: () => can() && typeof media()?.getDisplayMedia === 'function',
    covered: () => false,
    arrow: () => false,
    point: () => undefined,
    async open({ ended }): Promise<OpenScreen | null> {
      let stream;
      try {
        // As large as a full screen reads well; a page of its own is not offered, as it would show itself.
        stream = await media()!.getDisplayMedia!({ audio: false, video: { width: { max: 1920 }, height: { max: 1200 }, frameRate: { ideal: 15, max: 30 } }, selfBrowserSurface: 'exclude', surfaceSwitching: 'include' });
      } catch (error) {
        if (refused(error)) return null;
        throw error;
      }
      const [track] = stream.getVideoTracks();
      if (!track) throw new Error('No screen to show.');
      // Words on it matter more than its movement.
      (track as { contentHint?: string }).contentHint = 'detail';
      let over = false;
      shown.on();
      const unlock = shown.onLock(() => !over && ended('locked'));
      track.addEventListener?.('ended', () => !over && ended('outside'));
      return {
        track,
        close: () => {
          if (over) return;
          over = true;
          unlock();
          stream.getTracks().forEach((each) => each.stop());
          shown.off();
        },
      };
    },
  };
}

/** Whether a browser is a phone's or a tablet's, by what it says it is. */
export function handheld(agent: string, touches: number): boolean {
  // An iPad says it is a Mac, one with fingers.
  return /Android|iPhone|iPad|iPod|Mobile|Sailfish/i.test(agent) || (/Macintosh/.test(agent) && touches > 1);
}
