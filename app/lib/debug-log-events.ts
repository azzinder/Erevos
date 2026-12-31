// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { loadCurrentSpaceData, type SpaceData } from '../lock/space-data';
import { type CallPlace, onCallChange as onCallCalls, shownCall } from './calls';
import { measured, note, noteError, setSpeedExtra } from './debug-log';
import { onLinked } from './devices';
import { matrixNow, onMatrixChange } from './matrix-store';
import { matrixVoip } from './matrix-voip';
import { onNetworkChange } from './network-change';
import { nostrDmNow, onNostrDmChange } from './nostr-dm-store';
import { lineCounts, onRelayHeard, onRelayTime, onTorReady, onTorWay, relayHome, relaysHeard, throughTor } from './relay';
import { spaceCalls } from './space-calls';
import { onSpaceGatedChange, spaceGated } from './space-running';
import { autoState, onAutoState } from './tor';
import { xmppCalls } from './xmpp-calls';
import { onXmppChange, xmppNow } from './xmpp-store';

// Every event of the app the log for testing (lib/debug-log.ts) notes, besides what each part
// notes itself (the Collection's jobs, backups, the radio, Erevos coming to the front): the lock
// and unlock, the network changing, Tor's way and readiness, each server reached again or no
// longer, calls set up and ended, the XMPP, Matrix and Nostr accounts going on and off line or
// meeting a problem, linked devices changing, and the promises that failed with nobody to catch
// them. Each as a kind of thing and an outcome, a count or a number only: never who, what, or
// where (a server is its number in the order it was first heard this run, never its address).

const OWN_SERVERS_MS = 60_000;

/** The home addresses of the servers the space itself uses: never a hidden place's. */
export function spaceRelayHomes(data: Pick<SpaceData, 'url' | 'via' | 'spare'>): Set<string> {
  const urls = [data.url, data.via, data.spare.url, ...(data.spare.more ?? []).map((spare) => spare.url)];
  return new Set(urls.filter(Boolean).map(relayHome));
}

const addedCallPlaces = new Set<CallPlace>();

/** A network's calls that are the space's own (Erevos+'s), noted as Erevos's are. */
export function spaceCallsNoted(place: CallPlace): void {
  addedCallPlaces.add(place);
}

function ownCallPlaces(): Set<CallPlace> {
  return new Set([spaceCalls, xmppCalls, matrixVoip, ...addedCallPlaces]);
}

/** Notes the app's events while a space is open (lib/debug-log-run.ts). Returns how to stop. */
export function watchAppEvents(): () => void {
  const stops: (() => void)[] = [];
  const watch = (stop: () => void) => stops.push(stop);

  watch(onSpaceGatedChange(() => note('lock', spaceGated() ? 'locked' : 'unlocked', undefined, true)));
  watch(onNetworkChange(() => note('net', 'change', undefined, true)));
  watch(onTorWay(() => note('tor', 'way', { through: throughTor() }, true)));
  watch(onTorReady(() => note('tor', 'ready', undefined, true)));
  let autoWas = '';
  watch(
    onAutoState(() => {
      const { trying, using, failed } = autoState();
      const now = `${trying ?? '-'} ${using ?? '-'} ${failed}`;
      if (now === autoWas) return;
      autoWas = now;
      note('tor', 'auto', { trying: trying ?? null, using: using ?? null, failed }, true);
    }),
  );

  // Servers: each by its number, noted only as it is reached again or no longer. Only the space's
  // own (its home relay, the one it goes through, its spares): a hidden place's server, or a
  // contact's, is never counted (FABLE! σ1). The list is read again at most once a minute.
  const numbers = new Map<string, number>();
  const reached = new Map<string, boolean>();
  let own = new Set<string>();
  let ownAt = 0;
  const readOwn = () => {
    ownAt = Date.now();
    void loadCurrentSpaceData()
      .then((data) => {
        own = spaceRelayHomes(data);
        heard();
      })
      .catch(() => undefined);
  };
  const heard = () => {
    if (Date.now() - ownAt > OWN_SERVERS_MS) readOwn();
    for (const [home, ok] of relaysHeard()) {
      if (!own.has(home)) continue;
      if (!numbers.has(home)) numbers.set(home, numbers.size + 1);
      if (reached.get(home) === ok) continue;
      const first = !reached.has(home);
      reached.set(home, ok);
      if (first && ok) continue;
      note('server', ok ? 'reached' : 'not-reached', { n: numbers.get(home) }, true);
    }
  };
  readOwn();
  watch(onRelayHeard(heard));

  // How fast the space's own servers answer (lib/debug-log.ts measured): a request on a connection
  // kept open, one round trip, and a new connection with its first request. Not how many: a hidden
  // place on the same server asks too. And of all requests, the share that found a connection open.
  watch(
    onRelayTime((what, ms, home) => {
      if (own.has(home)) measured('net', what, ms, undefined, false);
    }),
  );
  let linesWas = { ...lineCounts };
  setSpeedExtra(() => {
    const opened = lineCounts.opened - linesWas.opened;
    const reused = lineCounts.reused - linesWas.reused;
    linesWas = { ...lineCounts };
    return opened + reused > 0 ? { kept: Math.round((100 * reused) / (opened + reused)) } : null;
  });
  watch(() => setSpeedExtra(null));

  // Calls: each change of state, with whether it is video and, as it ends, how. Only the space's
  // own calls (its contacts, its XMPP and Matrix accounts, and those added by spaceCallsNoted): a
  // hidden contact's call, rung with the hidden chats open or closed, is never noted (FABLE! κ1).
  let callWas = '';
  watch(
    onCallCalls(() => {
      const shown = shownCall();
      if (!shown || !ownCallPlaces().has(shown.place)) return;
      const { call } = shown;
      const now = `${call.id} ${call.state}`;
      if (now === callWas) return;
      callWas = now;
      note('call', call.state, { video: call.video, out: call.outgoing, end: call.ended?.reason ?? null, us: call.ended ? call.ended.byUs : null });
    }),
  );

  // The networks' accounts: on or off line, or a problem (its kind only).
  const networks: [string, () => { loaded: boolean; state: unknown; problem: string; online?: boolean }, (listener: () => void) => () => void][] = [
    ['xmpp', () => xmppNow(), onXmppChange],
    ['matrix', () => matrixNow(), onMatrixChange],
    ['nostr', () => nostrDmNow(), onNostrDmChange],
  ];
  for (const [area, now, on] of networks) {
    let was = '';
    watch(
      on(() => {
        const { loaded, state, problem, online } = now();
        if (!loaded || !state) return;
        const said = `${online ?? '-'} ${problem ? 'problem' : ''}`;
        if (said === was) return;
        was = said;
        if (problem) noteError(area, new Error(problem), true);
        else note(area, online === false ? 'offline' : 'ok', undefined, true);
      }),
    );
  }

  watch(onLinked((change) => note('devices', 'changed', { gone: change.gone.length })));

  return () => stops.forEach((stop) => stop());
}

/**
 * Has promises that fail with nobody to catch them noted as errors (Hermes's own tracker), once
 * for the app's run; what was tracking them before (in development) is kept.
 */
export function noteUnhandledRejections(): void {
  type Tracker = { enablePromiseRejectionTracker?: (options: { allRejections: boolean; onUnhandled: (id: number, error: unknown) => void; onHandled: (id: number) => void }) => void };
  const hermes = (globalThis as { HermesInternal?: Tracker }).HermesInternal;
  if (!hermes?.enablePromiseRejectionTracker || (globalThis as { __DEV__?: boolean }).__DEV__) return;
  hermes.enablePromiseRejectionTracker({
    allRejections: true,
    onUnhandled: (_id, error) => noteError('unhandled', error, true),
    onHandled: () => undefined,
  });
}
