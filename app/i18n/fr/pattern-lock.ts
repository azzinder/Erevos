// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The French of the pattern that opens hidden chats from the lock screen (lock/gate.tsx,
// components/hidden-way-sheet.tsx, app/chat.tsx, app/security.tsx) (i18n/fr/index.ts).
export const patternLock: Record<string, string> = {
  "Open Erevos with its password first": "Ouvre d’abord Erevos avec son mot de passe",
  "These hidden chats are open from the lock screen, and the rest of Erevos is still locked. For this, close them, open Erevos with its password, and then open them with their PIN.":
    "Ces discussions masquées sont ouvertes depuis l’écran de verrouillage, et le reste d’Erevos est encore verrouillé. Pour cela, ferme-les, ouvre Erevos avec son mot de passe, puis ouvre-les avec leur code PIN.",
  "Opens these hidden chats straight from the lock screen, with the rest of Erevos still locked.":
    "Ouvre ces discussions masquées directement depuis l’écran de verrouillage, le reste d’Erevos restant verrouillé.",
  "Pattern for the lock screen": "Schéma pour l’écran de verrouillage",
  "It is not the same as the first one. Start again.": "Ce n’est pas le même que le premier. Recommence.",
  "Easy to guess. Add diagonals and more turns.": "Facile à deviner. Ajoute des diagonales et plus de changements de direction.",
  "The pattern is saved. It works from the lock screen. Your PIN stays and works as before.":
    "Le schéma est enregistré. Il fonctionne depuis l’écran de verrouillage. Ton code PIN reste et fonctionne comme avant.",
  "This pattern cannot be used here. Draw another one.": "Ce schéma ne peut pas servir ici. Dessine-en un autre.",
  "Not saved. Try again.": "Non enregistré. Réessaie.",
  "Remove from the lock screen": "Retirer de l’écran de verrouillage",
  "Nothing will open these hidden chats from the lock screen. Their PIN stays and works as before.":
    "Rien n’ouvrira plus ces discussions masquées depuis l’écran de verrouillage. Leur code PIN reste et fonctionne comme avant.",
  "Removed from the lock screen.": "Retiré de l’écran de verrouillage.",
  "PIN for the lock screen": "Code PIN pour l’écran de verrouillage",
  "The PIN for the lock screen is saved. It works from the lock screen, under Pattern.":
    "Le code PIN pour l’écran de verrouillage est enregistré. Il fonctionne depuis l’écran de verrouillage, sous « Schéma ».",
  "Remove PIN for the lock screen": "Retirer le code PIN de l’écran de verrouillage",
  "Remove pattern": "Retirer le schéma",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here, and may be the same as the PIN of these hidden chats.":
    "Avec un lecteur d’écran, l’écran de verrouillage prend un code PIN à la place d’un schéma. Tu le définis ici, et il peut être le même que celui de ces discussions masquées.",
  "Whoever knows it opens these hidden chats without your password. The rest of Erevos stays locked.":
    "Qui le connaît ouvre ces discussions masquées sans ton mot de passe. Le reste d’Erevos reste verrouillé.",
  "Set PIN for the lock screen": "Définir un code PIN pour l’écran de verrouillage",
  "Draw it again": "Dessine-le encore une fois",
  "Draw a new pattern": "Dessine un nouveau schéma",
  "The line does not show now, as on the lock screen.": "La ligne ne se voit plus maintenant, comme sur l’écran de verrouillage.",
  "At least {n} dots, with diagonals and turns.": "Au moins {n} points, avec des diagonales et des changements de direction.",
  "Dots: {n}": "Points : {n}",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open these hidden chats without your password. The rest of Erevos stays locked.":
    "Qui te regarde le dessiner, ou voit les traces laissées par ton doigt sur le verre, pourrait le dessiner aussi et ouvrir ces discussions masquées sans ton mot de passe. Le reste d’Erevos reste verrouillé.",
  "Too short. Draw at least {n} dots.": "Trop court. Dessine au moins {n} points.",
  "Pattern": "Schéma",
  "Wrong pattern": "Schéma incorrect",
  "The password first. A PIN works here after you open Erevos once with the password.":
    "D’abord le mot de passe. Un code PIN fonctionne ici une fois Erevos ouvert avec le mot de passe.",
  "The password first. The pattern works after you open Erevos once with the password.":
    "D’abord le mot de passe. Le schéma fonctionne une fois Erevos ouvert avec le mot de passe.",
  "With a screen reader, type a PIN here instead of a pattern.": "Avec un lecteur d’écran, saisis ici un code PIN à la place d’un schéma.",
  "Draw your pattern": "Dessine ton schéma",
  // The one that opens the space itself (app/security.tsx).
  "On: this space opens from the lock screen with your pattern, or the PIN you gave for it, too. The password always works.":
    "Activé : cet espace s’ouvre aussi depuis l’écran de verrouillage avec ton schéma, ou avec le code PIN que tu y as défini. Le mot de passe fonctionne toujours.",
  "Open this space with a pattern drawn on the lock screen instead of typing the password. The password always works too.":
    "Ouvre cet espace avec un schéma sur l’écran de verrouillage au lieu de saisir le mot de passe. Le mot de passe fonctionne toujours aussi.",
  "Each time Erevos starts, the password or the fingerprint comes first, once. Whoever sees you draw it can draw it too.":
    "À chaque démarrage d’Erevos, le mot de passe ou l’empreinte vient d’abord, une fois. Qui te voit le dessiner peut le dessiner aussi.",
  "The pattern is saved. It works from the lock screen. Your password stays and works as before.":
    "Le schéma est enregistré. Il fonctionne depuis l’écran de verrouillage. Ton mot de passe reste et fonctionne comme avant.",
  "Erevos will open from the lock screen with neither a pattern nor a PIN. Your password stays and works as before.":
    "Erevos ne s’ouvrira depuis l’écran de verrouillage ni avec un schéma ni avec un code PIN. Ton mot de passe reste et fonctionne comme avant.",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here.":
    "Avec un lecteur d’écran, l’écran de verrouillage prend un code PIN à la place d’un schéma. Tu le définis ici.",
  "Whoever knows it opens Erevos without your password.":
    "Qui le connaît ouvre Erevos sans ton mot de passe.",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open Erevos without your password.":
    "Qui te regarde le dessiner, ou voit les traces laissées par ton doigt sur le verre, pourrait le dessiner aussi et ouvrir Erevos sans ton mot de passe.",
};
