// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { plural, t } from './i18n';
import type { OutingMapsState } from './outing-maps';

// Ready to go? (#142, app/outing.tsx): one list of what an outing needs on this phone, read from
// what the phone already knows, before it starts and on the way. What must be there (the outing's
// maps, all of them; where you are, found lately; the radio, when one is set up, linked and with
// its region) makes it ready or not: never ready while a map is missing, coming or only in part.
// The rest says how it stands (who is in, when someone was last heard, I'm fine on a timer) or
// what Erevos cannot know (how full the phone's and the radio's batteries are).

/** Where you are counts as found when found within this, ms. */
export const HERE_FRESH = 15 * 60_000;

export type ReadyState = 'ok' | 'missing' | 'note';
export type ReadyItem = { key: 'maps' | 'here' | 'radio' | 'members' | 'heard' | 'timer' | 'battery'; state: ReadyState; line: string };

const minutes = (ms: number) => Math.max(0, Math.floor(ms / 60_000));

export function outingReadiness({
  maps,
  here,
  radio,
  members,
  lastHeard,
  timer,
  now,
}: {
  /** The outing's maps on this phone; null when it has none chosen. */
  maps: OutingMapsState | null;
  here: { at: number } | null;
  /** The radio set up here: `address` '' when there is none. */
  radio: { address: string; status: string; region: number | null };
  /** Who is in besides this phone, of those invited. */
  members: { in: number; invited: number };
  lastHeard: number | null;
  timer: boolean;
  now: number;
}): { items: ReadyItem[]; ready: boolean } {
  const items: ReadyItem[] = [];
  if (maps) {
    items.push(
      maps.kind === 'ready'
        ? { key: 'maps', state: 'ok', line: t('Maps: all on the phone') }
        : maps.kind === 'fetching'
          ? { key: 'maps', state: 'missing', line: t('Maps: still coming') }
          : maps.have !== undefined && maps.need !== undefined
            ? { key: 'maps', state: 'missing', line: t('Maps: {have} of {need} on the phone', { have: maps.have, need: maps.need }) }
            : { key: 'maps', state: 'missing', line: t('Maps: not on the phone') },
    );
  }
  items.push(
    here && now - here.at <= HERE_FRESH
      ? { key: 'here', state: 'ok', line: t('Where you are: found {n}', { n: plural(minutes(now - here.at), '{n} minute ago', '{n} minutes ago') }) }
      : { key: 'here', state: 'missing', line: here ? t('Where you are: last found {n}. Step outside, with location on.', { n: plural(minutes(now - here.at), '{n} minute ago', '{n} minutes ago') }) : t('Where you are: not found yet. Turn location on, outside if you can.') },
  );
  if (radio.address) {
    items.push(
      radio.status !== 'up'
        ? { key: 'radio', state: 'missing', line: t('Radio: not linked') }
        : !radio.region
          ? { key: 'radio', state: 'missing', line: t('Radio: its region is not set') }
          : { key: 'radio', state: 'ok', line: t('Radio: linked, region set') },
    );
  } else {
    items.push({ key: 'radio', state: 'note', line: t('Radio: none set up, so only the internet carries what you send.') });
  }
  items.push({
    key: 'members',
    state: members.in > 0 ? 'ok' : 'note',
    line: members.invited > 0 ? t('In: {in} of {invited} invited', { in: members.in, invited: members.invited }) : plural(members.in, '{n} other is in', '{n} others are in'),
  });
  if (members.in > 0) {
    items.push(
      lastHeard
        ? { key: 'heard', state: 'note', line: t('Last heard from someone: {n}', { n: plural(minutes(now - lastHeard), '{n} minute ago', '{n} minutes ago') }) }
        : { key: 'heard', state: 'note', line: t('Not heard from anyone yet.') },
    );
  }
  items.push(timer ? { key: 'timer', state: 'ok', line: t("I'm fine on a timer: on") } : { key: 'timer', state: 'note', line: t("I'm fine on a timer: off. Turn it on below, if you go alone.") });
  items.push({ key: 'battery', state: 'note', line: t('Battery: Erevos cannot read how full the phone and the radio are. Charge them before you go.') });
  return { items, ready: items.every((item) => item.state !== 'missing') };
}
