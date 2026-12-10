// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

import type { Lang } from '../lib/i18n';

// The guide's texts in the Android and iOS apps: not in their code, but files beside it
// (assets/guide/<lang>.txt, written by scripts/guide-assets.mjs), which the APK keeps compressed,
// read the first time the guide in that language is asked for, and kept while Erevos runs.

const FILES: Record<Lang, number> = {
  el: require('../assets/guide/el.txt'),
  en: require('../assets/guide/en.txt'),
  de: require('../assets/guide/de.txt'),
  es: require('../assets/guide/es.txt'),
  fr: require('../assets/guide/fr.txt'),
  it: require('../assets/guide/it.txt'),
  pt: require('../assets/guide/pt.txt'),
  sh: require('../assets/guide/sh.txt'),
};

const read = new Map<Lang, string>();
const reading = new Map<Lang, Promise<void>>();

/** The guide's text in `lang` once read (loadGuideSource), or null. */
export function guideSourceNow(lang: Lang): string | null {
  return read.get(lang) ?? null;
}

/** Reads the guide's text in `lang` from its file, once. */
export function loadGuideSource(lang: Lang): Promise<void> {
  if (read.has(lang)) return Promise.resolve();
  let now = reading.get(lang);
  if (!now) {
    now = (async () => {
      const asset = Asset.fromModule(FILES[lang]);
      await asset.downloadAsync();
      if (!asset.localUri) throw new Error('The guide could not be read');
      read.set(lang, await new File(asset.localUri).text());
    })().finally(() => reading.delete(lang));
    reading.set(lang, now);
  }
  return now;
}
