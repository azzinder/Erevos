// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The French of the dots that say messages came unread elsewhere (lib/unread-signs.ts): on the home
// screen, the switch of a hidden place (app/chat.tsx) and of a space's door (app/security.tsx) (i18n/fr/index.ts).
export const unreadSigns: Record<string, string> = {
  "Unread messages elsewhere":
    "Messages non lus ailleurs",
  "Dot in the other spaces":
    "Point dans les autres espaces",
  "No dot":
    "Pas de point",
  "When a message comes here while another space is open, a small dot shows on the padlock at the top of that space's chats, until you open this one: never how many, nor which space. Whoever sees those chats sees the dot too, and may guess there is another space.":
    "Quand un message arrive ici pendant qu'un autre espace est ouvert, un petit point s'affiche sur le cadenas au-dessus des discussions de cet espace, jusqu'à ce que tu ouvres celui-ci : jamais combien, ni quel espace. Qui voit ces discussions voit aussi le point, et peut deviner qu'il existe un autre espace.",
  "The other spaces show no sign of this one: only the notice says a message came.":
    "Les autres espaces ne montrent aucun signe de celui-ci : seule la notification dit qu'un message est arrivé.",
  "Dot for unread messages":
    "Point pour les non-lus",
  "While one of these hidden chats has a message unread, a small dot shows on the magnifier of Search chats in this space: never how many, nor where. Whoever sees the space's chats sees it too, and may guess there are hidden chats.":
    "Tant qu'une de ces discussions masquées a un message non lu, un petit point s'affiche sur la loupe de Rechercher dans les discussions dans cet espace : jamais combien, ni où. Qui voit les discussions de l'espace le voit aussi, et peut deviner qu'il y a des discussions masquées.",
  "Messages unread here show only once you open these hidden chats.":
    "Les messages non lus ici ne se voient qu'une fois ces discussions masquées ouvertes.",
  "Light on the lock screen":
    "Lumière sur l’écran de verrouillage",
  "While one of these hidden chats has a message unread, the light behind the logo on the lock screen changes colour and comes from the right. Nothing says why, but whoever knows Erevos well may guess it.":
    "Tant qu’une de ces discussions masquées a un message non lu, la lumière derrière le logo sur l’écran de verrouillage change de couleur et vient de la droite. Rien ne dit pourquoi, mais qui connaît bien Erevos peut le deviner.",
  "The light behind the logo on the lock screen stays as it is, whatever comes here.":
    "La lumière derrière le logo sur l’écran de verrouillage reste comme elle est, quoi qu’il arrive ici.",
  "Dot on the lock screen":
    "Point sur l’écran de verrouillage",
  "While one of these hidden chats has a message unread, a small dot shows beside Pattern on the lock screen: never how many, nor where. Whoever looks at the locked phone sees it too, and may guess there are hidden chats.":
    "Tant qu’une de ces discussions masquées a un message non lu, un petit point s’affiche à côté de Schéma sur l’écran de verrouillage : jamais combien, ni où. Qui regarde le téléphone verrouillé le voit aussi, et peut deviner qu’il y a des discussions masquées.",
  "The lock screen shows no dot, whatever comes here.":
    "L’écran de verrouillage n’affiche aucun point, quoi qu’il arrive ici.",
  "After Erevos starts again, the lock screen says nothing until you open it once with the password.":
    "Après un nouveau démarrage d’Erevos, l’écran de verrouillage ne dit rien tant que tu ne l’as pas ouvert une fois avec le mot de passe.",
};
