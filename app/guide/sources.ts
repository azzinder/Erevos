// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { Lang } from '../lib/i18n';
import { guide as de } from './de';
import { guide as el } from './el';
import { guide as en } from './en';
import { guide as es } from './es';
import { guide as fr } from './fr';
import { guide as it } from './it';
import { guide as pt } from './pt';
import { guide as sh } from './sh';

// The guide's texts in the web and desktop apps (and the checks): in their code, each language's
// run only as it is asked for (metro.config.js). The Android and iOS apps read them from files
// instead (guide/sources.native.ts).

export const GUIDE_SOURCES: Record<Lang, string> = {
  get de() {
    return de;
  },
  get el() {
    return el;
  },
  get en() {
    return en;
  },
  get es() {
    return es;
  },
  get fr() {
    return fr;
  },
  get it() {
    return it;
  },
  get pt() {
    return pt;
  },
  get sh() {
    return sh;
  },
};

/** The guide's text in `lang`, here at once. */
export function guideSourceNow(lang: Lang): string | null {
  return GUIDE_SOURCES[lang];
}

/** Nothing to read: the text is here (guideSourceNow). */
export async function loadGuideSource(_lang: Lang): Promise<void> {}
