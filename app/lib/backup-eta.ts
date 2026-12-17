// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { plural, t } from './i18n';

// About how long a backup's step still takes, from how fast its percent went up since the step
// began: shown beside the percent, on Backups and in the phone's notice. Said only once the step went
// on for SURE_AFTER and moved SURE_PERCENT, so a first guess does not jump about; never for a step
// without a percent.
const SURE_AFTER = 10_000;
const SURE_PERCENT = 2;

export interface EtaTrack {
  step: string;
  at: number;
  percent: number;
}

/** Seconds left for `step` at `percent`, null while not known; `track` keeps where the step began. */
export function secondsLeft(track: { current: EtaTrack | null }, step: string, percent: number | null, now: number): number | null {
  if (percent === null) {
    track.current = null;
    return null;
  }
  const was = track.current;
  if (!was || was.step !== step || percent < was.percent) {
    track.current = { step, at: now, percent };
    return null;
  }
  const went = percent - was.percent;
  const took = now - was.at;
  if (took < SURE_AFTER || went < SURE_PERCENT) return null;
  return Math.max(0, Math.round(((took / went) * (100 - percent)) / 1000));
}

/** The minutes said for `seconds` left: 0 for less than a minute. The notice changes when they do. */
export function leftMinutes(seconds: number): number {
  return seconds < 60 ? 0 : Math.round(seconds / 60);
}

/** «About 4 minutes left», or «Less than a minute left». */
export function leftText(seconds: number): string {
  const minutes = leftMinutes(seconds);
  if (minutes === 0) return t('Less than a minute left');
  return plural(minutes, 'About {n} minute left', 'About {n} minutes left');
}

/** A step with its percent and, once known, about how long it still takes. */
export function stepText(step: string, percent: number | null, seconds: number | null): string {
  if (percent === null) return step;
  return seconds === null ? `${step} ${percent}%` : `${step} ${percent}% · ${leftText(seconds)}`;
}
