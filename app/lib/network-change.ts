// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The phone's network changed (Wi-Fi to mobile data, say): a wait at the relay on the network that
// went may hang until its reply timer, a minute and a half (three through Tor), with no error, so
// whoever waits ends it and asks again at once (lib/receiver.ts, lib/place-receiver.ts, and the
// hidden chats' and closed spaces' notices). Nothing is said to the relay but a new ask. Android
// only: lib/background.ts passes on the call module's onNetwork (ErevosCallModule.kt); a network
// that comes and goes in a burst tells once.

const SETTLE_MS = 1000;
const listeners = new Set<(own: boolean) => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
// Whether every word of this burst was the app's own (the VPN of the app starting: lib/vpn.ts).
let ownOnly = true;

/**
 * The phone's network changed: those who listen hear it a moment after, once for a burst. `own`:
 * not the phone's network but the app's own way out (the VPN of the app started or stopped); a burst
 * of nothing else is heard with `own` true.
 */
export function networkChanged(own = false): void {
  if (!own) ownOnly = false;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    const was = ownOnly;
    ownOnly = true;
    listeners.forEach((listener) => listener(was));
  }, SETTLE_MS);
}

/** Calls `listener` each time the phone's network changed, a moment after, until the function it gives is called; `own` as networkChanged says. */
export function onNetworkChange(listener: (own: boolean) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
