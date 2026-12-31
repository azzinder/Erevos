// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { LoraAir, LoraChange } from './meshtastic';

// The settings of a radio's that others' radios must have alike to hear it, as a short code to show
// as a QR or send in a chat (app/lora.tsx): the region, how the bytes go on the air, the frequency
// slot, how many times a message is passed on, and a check of the first channel's name. No name, no
// key, no place, nothing of whose radio it is: it is as public as «we are on EU_868, LongFast».
// Taken, it changes only the radio of who takes it, asked first, and the region most of all: that of
// another country is against the law here, which the question says.

export type RadioCode = { air: LoraAir; hops: number; channel: string };

const HEAD = 'EREVOS-LORA:1:';
// The highest each number may be: regions and presets come as Meshtastic makes them.
const MOST: Record<keyof LoraAir, number> = { region: 100, preset: 1, modem: 30, bandwidth: 2000, spread: 12, coding: 8, slot: 1000 };
const ORDER = ['region', 'preset', 'modem', 'bandwidth', 'spread', 'coding', 'slot'] as const;

/** A check of a channel's name: '0' for the default one, else four letters that say it is the same without saying it. */
function checkOf(name: string): string {
  if (!name) return '0';
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193) >>> 0;
  return (h & 0xffff).toString(16).padStart(4, '0');
}

export function radioCode({ air, hops, channel }: RadioCode): string {
  return `${HEAD}${ORDER.map((k) => air[k]).join('.')}:${hops}:${checkOf(channel)}`;
}

/** A code read, from anything it stands in (a message, a QR); null when there is none, or one that makes no sense. */
export function readRadioCode(text: string): { air: LoraAir; hops: number; check: string } | null {
  const found = /EREVOS-LORA:1:(\d{1,4}(?:\.\d{1,4}){6}):(\d):([0-9a-f]{4}|0)(?![0-9a-f])/.exec(text);
  if (!found) return null;
  const numbers = found[1].split('.').map(Number);
  const air = Object.fromEntries(ORDER.map((k, i) => [k, numbers[i]])) as LoraAir;
  if (ORDER.some((k) => air[k] > MOST[k]) || air.region === 0) return null;
  // With no preset, how the bytes go must be said, or the radio would be left on nothing.
  if (!air.preset && (!air.bandwidth || air.spread < 5 || air.coding < 5)) return null;
  const hops = Number(found[2]);
  return hops >= 1 && hops <= 7 ? { air, hops, check: found[3] } : null;
}

/** What stands between our radio and theirs: `air`, they cannot hear each other as set; `channel`, the first channel's name differs, which moves the frequency too; `hops` only how far it goes. */
export function radioDiffers(ours: RadioCode, theirs: NonNullable<ReturnType<typeof readRadioCode>>): { air: boolean; region: boolean; channel: boolean; hops: boolean } {
  // A preset sets the three itself: what is left in them says nothing.
  const same = (k: keyof LoraAir) => ours.air[k] === theirs.air[k] || (ours.air.preset === 1 && theirs.air.preset === 1 && (k === 'bandwidth' || k === 'spread' || k === 'coding')) || (ours.air.preset === 0 && theirs.air.preset === 0 && k === 'modem');
  return { air: !ORDER.every(same), region: !same('region'), channel: checkOf(ours.channel) !== theirs.check, hops: ours.hops !== theirs.hops };
}

/** The change that makes our radio as theirs: the region only if it differs, as setting it also sets the power. */
export function changeTo(ours: RadioCode, theirs: NonNullable<ReturnType<typeof readRadioCode>>): LoraChange {
  return { ...(ours.air.region !== theirs.air.region ? { region: theirs.air.region } : {}), air: theirs.air, hopLimit: theirs.hops };
}
