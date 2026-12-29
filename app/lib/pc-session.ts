// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Platform } from 'react-native';

import { WAITING } from '../lock/history';
import { currentSpace } from '../lock/keys';
import { loadCurrentSpaceData } from '../lock/space-data';
import { callAudio } from '../modules/erevos-call';
import { readFile } from './attachments';
import { canGroup } from './core';
import { randomBytes, toHex } from './crypto';
import { note } from './debug-log';
import { announceSpaceChats } from './devices';
import { EDITION } from './edition';
import { QuickChannel } from './link-nostr';
import { callsOffHere } from './modes';
import { connectPc, type PcCode } from './pc-link';
import { setPcOn } from './pc-on';
import { runPc, type PcNow, type PcRun } from './pc-run';
import { pcSource } from './pc-source';
import type { PcChat } from './pc-chats';
import { waitingSender } from './receiver';
import { callRelay } from './relay';
import { spaceChats } from './space-chats';
import { groupMemberSaid, publicMemberName, spaceGroups, spaceGroupsAt } from './space-groups';
import { callRelayThroughVpn } from './vpn';
import { rtc } from './webrtc';

// «On a computer for a while» (Linked devices → On a computer for a while, app/on-computer.tsx):
// chats the owner picks show in a browser, sent there by this phone, which stays the only one that
// holds them and sends what is written. Nothing is linked and nothing stays on the computer. How a
// time goes is lib/pc-run.ts, what may show lib/pc-source.ts, the page pwa/pc/. Here it is given the
// open space's chats, its server, and the notice that says chats show there, with «Close it», on the
// lock screen too. One at a time; it belongs to the space it began in, and goes with it.

/** Whether this phone can show its chats on a computer: Android, and an edition with a web app. */
export const canShowOnPc = Platform.OS === 'android' && EDITION !== 'lite';

let current: { of: object; run: PcRun; chats: () => PcChat[]; unhear: () => void } | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

const openSpace = (): object | null => {
  try {
    return currentSpace();
  } catch {
    return null;
  }
};

/** How the one going on is, or how the last one went; null before any in the open space. */
export const pcNow = (): PcNow | null => (current && current.of === openSpace() ? current.run.now() : null);

/** The chats that may show on a computer now, to pick from; none before the two met. */
export const pcChats = (): PcChat[] => (current && current.of === openSpace() ? current.chats() : []);

export function onPcChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const pcTyped = (number: string): void => current?.run.typed(number);
export const pcShow = (picked: readonly string[], readOnly: boolean): void => current?.run.show(picked, readOnly);
export const pcReadOnly = (on: boolean): void => current?.run.readOnly(on);
export const stopPc = (): void => current?.run.stop('stopped');

/** The space closes: what shows on a computer goes, and with it how it went (app/_layout.tsx closeSpace, lib/space-running.ts). */
export function forgetPc(): void {
  const was = current;
  if (!was) return;
  was.run.stop('space');
  was.unhear();
  current = null;
  tell();
}

// The call server beside the open space's server, asked as a call asks it; none in INVISIBLE, where
// nothing may show it this phone's address, and none for a lent place.
async function callServer() {
  if (callsOffHere(true)) return null;
  const data = await loadCurrentSpaceData();
  const url = data.url.trim();
  const page = url ? await callRelay({ url, token: data.token.trim() || undefined }) : null;
  const phone = await callRelayThroughVpn(page);
  return page && phone ? { page, phone } : null;
}

// The notice, and Erevos kept awake (lib/pc-on.ts), for as long as chats show there.
function showing(ms: number | null): void {
  setPcOn(ms !== null);
  try {
    callAudio?.pcNotice?.(ms ?? 0);
  } catch {
    // A build from before the notice.
  }
}

/** Starts one with the page whose code was read; one going on ends first. */
export async function startPc(code: PcCode): Promise<void> {
  const of = currentSpace();
  const [chats, groups] = await Promise.all([spaceChats(), canGroup() ? spaceGroups() : null]);
  // The space closed, or another opened, while its chats did.
  if (openSpace() !== of) return;
  forgetPc();
  const source = pcSource({
    e2e: chats.e2e,
    history: chats.history,
    groups: groups && {
      list: () => groups.list(),
      messages: (id) => groups.messages(id),
      members: (id) => groups.members(id),
      send: (id, text, parts) => groups.send(id, text, spaceGroupsAt.transport, parts),
      markRead: (id) => groups.markRead(id, spaceGroupsAt.transport),
    },
    publicName: publicMemberName,
    saidName: groupMemberSaid,
    sendWaiting: async () => {
      // One already under way may have passed the message by: once more then.
      for (let n = 0; n < 2 && openSpace() === of; n++) {
        await waitingSender(chats, true)();
        if (!chats.history.messages().some((m) => m.mine && m.mark === WAITING && m.at <= Date.now())) return;
      }
    },
    changed: announceSpaceChats,
    readFile,
  });
  const run = runPc(code, {
    connect: (read, events) => connectPc(read, { rtc, open: (secret, take) => QuickChannel.open(secret, take), server: callServer }, events),
    source,
    open: () => openSpace() === of,
    showing,
    id: () => toHex(randomBytes(8)),
    number: () => String(10 + (randomBytes(1)[0] % 90)),
  });
  const heard = callAudio?.addListener?.('onPcClose', () => run.stop('stopped'));
  const unwatch = run.onChange(() => {
    const now = run.now();
    // For the log for testing, when that is on: how it went, no name and no address.
    if (now.stage === 'ended') note('pc', now.end ?? 'ended', { way: now.way, ms: now.since ? now.until - now.since : null, chats: now.opened.length, sent: now.sent });
    tell();
  });
  current = {
    of,
    run,
    chats: source.chats,
    unhear: () => {
      unwatch();
      heard?.remove();
    },
  };
  tell();
}
