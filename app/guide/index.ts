// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { EDITION, guideNamed, ownNames, unmarkKept, type Edition } from '../lib/edition';
import { editionSource, parseGuide, type GuideSection } from '../lib/guide';
import { useEffect, useState } from 'react';

import { lang, type Lang } from '../lib/i18n';

import { guideSourceNow, loadGuideSource } from './sources';

/**
 * The user guide (Home → User guide), as in LPHL FASOULI: the same for everyone, in every language
 * of the app. Keep it up to date with every visible change, like the README, in all of them, and
 * keep saying plainly what Erevos does not protect yet.
 */
export type GuideLang = Lang;

export const GUIDE_LANGS: GuideLang[] = ['el', 'en', 'de', 'es', 'fr', 'it', 'pt', 'sh'];


/** How each language's guide starts the paragraph that says why ("**Why:** …"). */
export const GUIDE_WHY: Record<GuideLang, string> = {
  de: '**Warum:**',
  el: '**Γιατί:**',
  en: '**Why:**',
  es: '**Por qué:**',
  fr: '**Pourquoi :**',
  it: '**Perché:**',
  pt: '**Por quê:**',
  sh: '**Zašto:**',
};

/** The guide's own words around the sections. */
export const GUIDE_UI: Record<GuideLang, {
  title: string;
  search: string;
  noResults: (query: string) => string;
  sections: string;
  previous: string;
  next: string;
  missing: string;
  version: (version: string) => string;
  update: string;
}> = {
  el: {
    title: 'Οδηγός χρήσης',
    search: 'Αναζήτηση στον οδηγό',
    noResults: (query) => `Δεν βρέθηκε τίποτα για «${query}».`,
    sections: 'Ενότητες',
    previous: 'Προηγούμενη',
    next: 'Επόμενη',
    missing: 'Αυτό το κομμάτι του οδηγού δεν βρέθηκε.',
    version: (version) => `Erevos ${version}, δοκιμαστική έκδοση`,
    update: 'Έλεγχος για ενημέρωση',
  },
  en: {
    title: 'User guide',
    search: 'Search the guide',
    noResults: (query) => `Nothing found for “${query}”.`,
    sections: 'Sections',
    previous: 'Previous',
    next: 'Next',
    missing: 'This part of the guide was not found.',
    version: (version) => `Erevos ${version}, test version`,
    update: 'Check for updates',
  },
  de: {
    title: 'Anleitung',
    search: 'In der Anleitung suchen',
    noResults: (query) => `Nichts gefunden für „${query}“.`,
    sections: 'Abschnitte',
    previous: 'Vorheriger',
    next: 'Nächster',
    missing: 'Dieser Teil der Anleitung wurde nicht gefunden.',
    version: (version) => `Erevos ${version}, Testversion`,
    update: 'Nach Updates suchen',
  },
  es: {
    title: 'Guía de uso',
    search: 'Buscar en la guía',
    noResults: (query) => `No se encontró nada para «${query}».`,
    sections: 'Secciones',
    previous: 'Anterior',
    next: 'Siguiente',
    missing: 'No se encontró esta parte de la guía.',
    version: (version) => `Erevos ${version}, versión de prueba`,
    update: 'Buscar actualizaciones',
  },
  fr: {
    title: 'Guide d’utilisation',
    search: 'Rechercher dans le guide',
    noResults: (query) => `Rien trouvé pour « ${query} ».`,
    sections: 'Sections',
    previous: 'Précédente',
    next: 'Suivante',
    missing: 'Cette partie du guide est introuvable.',
    version: (version) => `Erevos ${version}, version de test`,
    update: 'Rechercher des mises à jour',
  },
  it: {
    title: 'Guida',
    search: 'Cerca nella guida',
    noResults: (query) => `Nessun risultato per «${query}».`,
    sections: 'Sezioni',
    previous: 'Precedente',
    next: 'Successiva',
    missing: 'Questa parte della guida non è stata trovata.',
    version: (version) => `Erevos ${version}, versione di prova`,
    update: 'Cerca aggiornamenti',
  },
  pt: {
    title: 'Guia de uso',
    search: 'Buscar no guia',
    noResults: (query) => `Nada encontrado para “${query}”.`,
    sections: 'Seções',
    previous: 'Anterior',
    next: 'Próxima',
    missing: 'Esta parte do guia não foi encontrada.',
    version: (version) => `Erevos ${version}, versão de teste`,
    update: 'Procurar atualizações',
  },
  sh: {
    title: 'Korisnički vodič',
    search: 'Pretraži vodič',
    noResults: (query) => `Ništa nije pronađeno za „${query}“.`,
    sections: 'Odjeljci',
    previous: 'Prethodni',
    next: 'Sljedeći',
    missing: 'Ovaj dio vodiča nije pronađen.',
    version: (version) => `Erevos ${version}, probna verzija`,
    update: 'Provjeri ažuriranja',
  },
};

const parsed = new Map<string, GuideSection[]>();

/** The sections of networks only Erevos+ has (lib/edition.ts): the plain Erevos leaves them out. */
export const PLUS_SECTIONS: readonly string[] = ['matrix', 'xmpp', 'nostr-chats'];

/** The sections of what only the plain Erevos and Erevos+ have, besides: Erevos Lite leaves them out too. */
export const EREVOS_SECTIONS: readonly string[] = ['modules', 'sms', 'phone', 'collection'];

/**
 * The guide's sections in `lang`, or null while its text is not read yet: in the web and desktop
 * apps it is in their code and always there; in the Android and iOS apps it is a file read as the
 * guide is first asked for (guide/sources.native.ts, loadGuide, useGuide).
 */
export function guideFor(lang: GuideLang, edition: Edition = EDITION): GuideSection[] | null {
  const key = `${lang} ${edition}`;
  let sections = parsed.get(key);
  if (!sections) {
    const text = guideSourceNow(lang);
    if (text === null) return null;
    const source = editionSource(text, edition);
    sections = parseGuide(ownNames() ? guideNamed(source, edition) : unmarkKept(source));
    parsed.set(key, sections);
  }
  if (edition === 'plus') return sections;
  return sections.filter((section) => !PLUS_SECTIONS.includes(section.id) && (edition !== 'lite' || !EREVOS_SECTIONS.includes(section.id)));
}

/** The guide's sections in `lang`, read first where it is a file. */
export async function loadGuide(lang: GuideLang, edition: Edition = EDITION): Promise<GuideSection[]> {
  await loadGuideSource(lang);
  return guideFor(lang, edition) ?? [];
}

/** The guide's sections in `lang` for a screen: null for the moment its file is read, then drawn again. */
export function useGuide(lang: GuideLang): GuideSection[] | null {
  const now = guideFor(lang);
  const [, setRead] = useState(0);
  useEffect(() => {
    if (now) return;
    let live = true;
    loadGuide(lang)
      .then(() => live && setRead((n) => n + 1))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [lang, now]);
  return now;
}

/** The guide shows in the app's language (lib/i18n.ts). */
export function guideLang(): GuideLang {
  return lang();
}
