// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The French of photos, files and voice messages in group chats (i18n/fr/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Un message vocal n’est pas arrivé. {error}',
  'A file goes as it is, up to 100 MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Un fichier part tel quel, jusqu’à 100 Mo, avec tout ce qu’il contient. Le serveur le garde, chiffré, 14 jours, pour que chaque membre le récupère.',
  'Tap to play': 'Appuie pour lire',
  'Tap to open': 'Appuie pour ouvrir',
  // Who got and who read one of ours (components/group-messages.tsx, components/who-read.tsx); Who read it is in Matrix chats too.
  'Who read it': 'Qui l’a lu',
  'Each member’s phone tells you, end-to-end encrypted. A member whose Erevos is older than these marks tells nothing, and stays under Not yet.':
    'Le téléphone de chaque membre te le dit, chiffré de bout en bout. Un membre dont l’Erevos est plus ancien que ces marques ne dit rien, et reste sous Pas encore.',
  'No one else was there when you sent it.': 'Personne d’autre n’était là quand tu l’as envoyé.',
  'Read ✓✓✓': 'Ont lu ✓✓✓',
  'Reached their phone ✓✓': 'Arrivé sur leur téléphone ✓✓',
  'Not yet': 'Pas encore',
  "Public groups stay on the phone: leave them first to move the groups.": "Les groupes publics restent sur le téléphone : quitte-les d’abord pour déplacer les groupes.",
  "The groups are here already.": "Les groupes sont déjà ici.",
  "The groups are on their way to the other device. Try again in a moment.": "Les groupes sont en route vers l’autre appareil. Réessaie dans un instant.",
  "The groups are too large to move.": "Les groupes sont trop volumineux pour être déplacés.",
  "{name} is typing…":
    "{name} écrit…",
  "{n} are typing…":
    "{n} écrivent…",
  "{a} and {b} are typing…": "{a} et {b} écrivent…",
  "To the message ↑": "Au message ↑",
  "Answer in the thread…": "Répondre dans le fil…",
  "Reactions": "Réactions",
  "Most used first": "Les plus utilisées d’abord",
  "All members": "Tous les membres",
  "Only the admin": "Seulement l’admin",
  "Who sends photos and videos": "Qui envoie des photos et des vidéos",
  "Phones with an Erevos from before this rule do not follow it: photos and videos they send anyway are not shown on the others.": "Les téléphones avec un Erevos d’avant cette règle ne la suivent pas : les photos et vidéos qu’ils envoient quand même ne s’affichent pas chez les autres.",
  "Who adds members": "Qui ajoute des membres",
  "Only the admin: the group takes changes from its admin alone, so no server has to put them in order.": "Seulement l’admin : le groupe n’accepte de changements que de son admin, pour qu’aucun serveur n’ait à les mettre en ordre.",
  "Only when named": "Seulement quand on me mentionne",
  "Only a message that names you with @ tells you. Calls still ring.": "Seul un message qui te mentionne avec @ te prévient. Les appels sonnent toujours.",
  "Nothing tells you, not even a message that names you. Calls still ring.": "Rien ne te prévient, pas même un message qui te mentionne. Les appels sonnent toujours.",
  "Every message tells you, as the app’s settings say.": "Chaque message te prévient, comme le disent les réglages de l’app.",
  "Only the admin sends photos and videos in this group.": "Dans ce groupe, seul l’admin envoie des photos et des vidéos.",
  // Post-quantum groups (#228, lib/groups.ts).
  "The group is post-quantum: not even a quantum computer will open its messages later.":
    "Le groupe est post-quantique : même un ordinateur quantique n’ouvrira pas ses messages plus tard.",
  "The group is post-quantum now: not even a quantum computer will open its messages later.":
    "Le groupe est désormais post-quantique : même un ordinateur quantique n’ouvrira pas ses messages plus tard.",
  "A post-quantum group has {count} members at most.":
    "Un groupe post-quantique compte au plus {count} membres.",
  "{who} has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.":
    "{who} a une version plus ancienne de l’app, qui ne peut pas rejoindre un groupe post-quantique. Ajoute cette personne à nouveau une fois l’app mise à jour.",
  "The group is not post-quantum: with those asked to join, it has more than 15 members. A quantum computer built later could open its messages.":
    "Le groupe n’est pas post-quantique : avec les invités, il a plus de 15 membres. Un ordinateur quantique construit plus tard pourrait ouvrir ses messages.",
  "The group is not post-quantum: no public group is. A quantum computer built later could open its messages.":
    "Le groupe n’est pas post-quantique : aucun groupe public ne l’est. Un ordinateur quantique construit plus tard pourrait ouvrir ses messages.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "Le groupe n’est pas encore post-quantique : il le deviendra dès que tous les membres auront une version assez récente de l’app.",
};
