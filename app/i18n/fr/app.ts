// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The home screen, its menu, the language switch and the app's frame (app/_layout.tsx), in French.
export const app: Record<string, string> = {
  Language: 'Langue',
  Cancel: 'Annuler',
  'Erevos could not open': 'Erevos n’a pas pu s’ouvrir',
  // One look for reading, not read and nothing there (#144, components/screen-state.tsx).
  "Reading…": "Lecture…",
  "This could not be read.": "Impossible de lire ceci.",
  "Nothing was changed. Try again; if it goes on, restart Erevos.": "Rien n’a été changé. Réessaie ; si ça continue, redémarre Erevos.",
  "Reading the security settings…": "Lecture des réglages de sécurité…",
  "Reading the linked devices…": "Lecture des appareils liés…",
  "Something went wrong. Try again.":
    "Un problème est survenu. Réessaie.",
  "No connection, or the other side did not answer. Check the internet and try again.":
    "Pas de connexion, ou l’autre côté n’a pas répondu. Vérifie internet et réessaie.",
  "It took too long and stopped. Try again.":
    "C’était trop long et ça s’est arrêté. Réessaie.",
  "Less":
    "Moins",
};
