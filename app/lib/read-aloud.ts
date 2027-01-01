// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { device } from '../modules/erevos-device';
import { lang } from './i18n';
import { speaksIn } from './read-words';
import { languageOf } from './translate-ways';

export { spokenOf } from './read-words';

// A message read aloud, for one who does not see well or has their hands full: from its menu, and
// in Clear view from a button under it. Only with a voice that is on the phone or computer already:
// one that asks a server would hand it the words, so with no such voice nothing is read, and the
// screen says what to install. On Android the words go to the app the owner chose to read (Text-to-
// speech output in its settings), as every app's do. One at a time; it stops as Erevos leaves the
// screen, as the chat is left (a hidden one most of all), and never starts by itself.

export type Reading = { id: string; state: 'starting' | 'reading' } | null;

let now: Reading = null;
let trouble: ((why: 'voice' | 'failed') => void) | null = null;
const listeners = new Set<() => void>();
const set = (next: Reading) => {
  now = next;
  for (const listener of [...listeners]) listener();
};

const web = () => (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

/** Whether this phone or computer can read aloud at all. */
export const canReadAloud = (): boolean => typeof device?.readAloud === 'function' || !!web();

function ended(why?: 'voice' | 'failed') {
  const tell = trouble;
  trouble = null;
  set(null);
  if (why) tell?.(why);
}

let heard = false;
function listen() {
  if (heard) return;
  heard = true;
  device?.addListener('onRead', ({ what }) => {
    if (!now) return;
    if (what === 'reading') set({ ...now, state: 'reading' });
    else ended(what === 'done' ? undefined : what);
  });
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') stopReading();
  });
}

/** Reads `text` of the message `id`, in place of one being read; `failed` is told why it could not. The same one again stops it. */
export function readAloud(id: string, text: string, failed: (why: 'voice' | 'failed') => void): void {
  const same = now?.id === id;
  stopReading();
  if (same || !text) return;
  listen();
  const language = languageOf(text) ?? lang();
  trouble = failed;
  set({ id, state: 'starting' });
  const speech = web();
  if (!speech) {
    if (!device?.readAloud?.(text, language)) ended('failed');
    return;
  }
  // A browser's own list may name voices of its maker's servers: only those it says are here.
  const voice = speech.getVoices().find((v) => v.localService && speaksIn(v.lang, language));
  if (!voice) return ended('voice');
  const said = new SpeechSynthesisUtterance(text);
  said.voice = voice;
  said.lang = voice.lang;
  const mine = now;
  said.onstart = () => now === mine && mine && set({ ...mine, state: 'reading' });
  said.onend = () => now?.id === id && ended();
  said.onerror = () => now?.id === id && ended('failed');
  speech.speak(said);
}

/** Stops what is read; nothing when nothing is. */
export function stopReading(): void {
  if (!now) return;
  trouble = null;
  set(null);
  const speech = web();
  if (speech) speech.cancel();
  else device?.readStop?.();
}

/** The message being read, or null. */
export const useReading = (): Reading =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => now,
    () => null,
  );
