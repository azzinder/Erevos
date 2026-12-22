// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { mark, t } from './i18n';
import type { Place } from './link-wire';

// A lost device, said plainly (#137): what each device in Linked devices is now, and what unlinking a
// lost one does at once and what it cannot do. The account's keys are never changed here: a device
// that had them keeps what it had, behind its own lock, and the words say so.

export type DeviceStatus = 'holds' | 'trusted' | 'waiting' | 'unlinked';

/** The colour of each status (components/device-status.tsx). */
export const STATUS_TONE: Record<DeviceStatus, 'success' | 'warning' | 'danger'> = {
  holds: 'success',
  trusted: 'success',
  waiting: 'warning',
  unlinked: 'danger',
};

const LABEL: Record<DeviceStatus, string> = {
  holds: mark('Holds the account'),
  trusted: mark('Trusted'),
  waiting: mark('Waiting'),
  unlinked: mark('Unlinked'),
};

export function statusLabel(status: DeviceStatus): string {
  return t(LABEL[status]);
}

/** A device in the phone's list: linked (they match was said on it), or still waiting for that. */
export function deviceStatus(device: { linked: boolean }): DeviceStatus {
  return device.linked ? 'trusted' : 'waiting';
}

/** A device unlinked from this phone, kept a while only to show it was (lock/devices-data.ts `gone`). */
export type GoneDevice = { id: string; name: string; at: number; bye?: GoneBye };

/** What tells an unlinked device it was unlinked, when the server did not take it then: the sealed
 *  packets, base64, and where the device reads. Sent again each time the space opens and now and
 *  then while it is open, for BYE_LASTS, until the server takes it (12-21 AI-assisted security review). */
export type GoneBye = { packets: string[]; at: Place };
export const BYE_LASTS = 14 * 24 * 3600 * 1000;
export const MAX_GONE = 5;

/** `gone` with `device` last, once, and no more than MAX_GONE. */
export function withGone(gone: readonly GoneDevice[] | undefined, device: GoneDevice): GoneDevice[] {
  return [...(gone ?? []).filter((d) => d.id !== device.id), device].slice(-MAX_GONE);
}

/** What unlinking a lost computer or tablet does at once, and what it cannot do. */
export function lostDeviceTold(): { now: string[]; not: string[] } {
  return {
    now: [
      t('Nothing new goes to it, and what it sends is not taken.'),
      t('Your contacts get the list of your devices without it.'),
      t('When it goes online, it is told, and erases the account’s chats by itself.'),
    ],
    not: [
      t('Until then, what it had stays on it, behind its own PIN. Kept offline, it stays.'),
      t('If its PIN was easy to guess, change the passwords of the accounts it was signed in to.'),
    ],
  };
}

/** On a linked computer: what still works with the phone lost, what does not, and what to do. */
export function lostPhoneTold(): { yes: string[]; no: string[]; steps: string[] } {
  return {
    yes: [t('Contacts on this version of Erevos still write to you here, and you to them.')],
    no: [
      t('From here you cannot unlink other devices. Only the phone can, or a new phone with your backup.'),
      t('Contacts on older versions, public groups and linking a new device wait for the phone.'),
      t('The lost phone keeps the account’s keys behind its own PIN: Erevos cannot take them back from it.'),
    ],
    steps: [
      t('On a new phone, install Erevos and put back your backup.'),
      t('In Linked devices there, ask to link again only the devices you have in your hands. Let go of the others.'),
      t('Once this computer is linked to the new phone, it takes nothing more from the lost one.'),
    ],
  };
}
