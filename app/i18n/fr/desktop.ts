// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Le français d’Erevos sur l’ordinateur, qui continue de tourner fenêtre fermée (lib/desktop.ts,
// components/desktop-background.tsx, Réglages → Notifications) (i18n/fr/index.ts).
export const desktop: Record<string, string> = {
  'Quit Erevos': 'Quitter Erevos',
  'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its icon in the system tray.':
    'Erevos continue de tourner fenêtre fermée : les messages arrivent et les appels sonnent. Pour le quitter, passe par son icône dans la zone de notification.',
  'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its menu.':
    'Erevos continue de tourner fenêtre fermée : les messages arrivent et les appels sonnent. Pour le quitter, passe par son menu.',
  '{n} new message': '{n} nouveau message',
  '{n} new messages': '{n} nouveaux messages',
  'Keep running when closed': 'Continuer fenêtre fermée',
  'Quit when closed': 'Quitter à la fermeture',
  'When you close its window, Erevos keeps running in the system tray: it waits at the server, a call rings and brings the window back, and a notification says how many messages are not read, never who or what. Open it again from its icon there, or by starting Erevos, and quit it from that icon\'s menu. Where the desktop shows no tray, as GNOME without an extension for it, starting Erevos again brings the window back.':
    'Quand tu fermes sa fenêtre, Erevos continue de tourner dans la zone de notification : il attend au serveur, un appel sonne et fait revenir la fenêtre, et une notification dit combien de messages ne sont pas lus, jamais de qui ni quoi. Tu le rouvres depuis son icône à cet endroit, ou en lançant Erevos, et tu le quittes depuis le menu de cette icône. Là où le bureau n’affiche pas de zone de notification, comme GNOME sans extension pour cela, relancer Erevos fait revenir la fenêtre.',
  'When you close its window, Erevos keeps running in the Dock: it waits at the server, a call rings and brings the window back, and a notification says how many messages are not read, never who or what. Click its icon in the Dock to open it again, and quit it from its menu.':
    'Quand tu fermes sa fenêtre, Erevos continue de tourner dans le Dock : il attend au serveur, un appel sonne et fait revenir la fenêtre, et une notification dit combien de messages ne sont pas lus, jamais de qui ni quoi. Clique sur son icône dans le Dock pour le rouvrir, et quitte-le depuis son menu.',
  'Closing its window quits Erevos: messages wait at the server until you open it again, and a call that came meanwhile shows as missed.':
    'Fermer sa fenêtre quitte Erevos : les messages attendent au serveur jusqu’à ce que tu le rouvres, et un appel arrivé entre-temps s’affiche comme manqué.',
  "Erevos {version} has no zip for the stick. Take the files by hand: User guide → Updates.": "Erevos {version} n’a pas de zip pour la clé. Prends les fichiers à la main : Guide → Mises à jour.",
  "The name of the folder on the stick holds a sign (% ^ & ! \" < > |) that stops Windows from putting the update in place. Rename the folder, or take the zip by hand: User guide → Updates.": "Le nom du dossier sur la clé contient un signe (% ^ & ! \" < > |) qui empêche Windows de mettre la mise à jour en place. Renomme le dossier, ou prends le zip à la main : Guide → Mises à jour.",
  "The stick could not be updated. Try again later.": "La clé n’a pas pu être mise à jour. Réessaie plus tard.",
  "The update of the stick was stopped. Nothing was changed.": "La mise à jour de la clé a été arrêtée. Rien n’a changé.",
  "The update of the stick stopped: {error}. Nothing was changed: try again.": "La mise à jour de la clé s’est arrêtée : {error}. Rien n’a changé : réessaie.",
  "Update the stick": "Mettre la clé à jour",
  "Erevos {version} is downloaded and checked against the release key. Erevos now closes, puts it in place for Windows and Linux together and opens again: the data folder, with your chats, is not touched.": "Erevos {version} est téléchargé et vérifié avec la clé des versions. Erevos se ferme maintenant, le met en place pour Windows et Linux ensemble et se rouvre : le dossier data, avec tes discussions, n’est pas touché.",
  "Restart now": "Redémarrer maintenant",
  "It downloads onto the stick, only once the release key has signed it, for Windows and Linux together; then Erevos opens again as the new version.": "Il se télécharge sur la clé, seulement une fois signé par la clé des versions, pour Windows et Linux ensemble ; puis Erevos se rouvre dans la nouvelle version.",
  "Unpacking onto the stick…": "Décompression sur la clé…",
};
