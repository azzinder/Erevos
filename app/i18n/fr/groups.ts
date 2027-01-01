// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The French of photos, files and voice messages in group chats (i18n/fr/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Un message vocal n’est pas arrivé. {error}',
  'A file goes as it is, up to {most} MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Un fichier part tel quel, jusqu’à {most} Mo, avec tout ce qu’il contient. Le serveur le garde, chiffré, 14 jours, pour que chaque membre le récupère.',
  "Sent. A member whose Erevos is older and does not take files over 100 MB sees a line that asks to update it.": "Envoyé. Un membre dont l’Erevos est plus ancien et ne prend pas les fichiers de plus de 100 Mo voit une ligne qui lui demande de le mettre à jour.",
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
  "The group is not post-quantum: with those asked to join, it has more than 30 members. A quantum computer built later could open its messages.":
    "Le groupe n’est pas post-quantique : avec les invités, il a plus de 30 membres. Un ordinateur quantique construit plus tard pourrait ouvrir ses messages.",
  "The group is not post-quantum: a quantum computer built later could open its messages.":
    "Le groupe n’est pas post-quantique : un ordinateur quantique construit plus tard pourrait ouvrir ses messages.",
  "The group is not post-quantum any more: its admin let it grow past 30 members. What was written before stays protected. A quantum computer built later could open what is written from now on.":
    "Le groupe n’est plus post-quantique : son administrateur l’a laissé dépasser 30 membres. Ce qui a été écrit avant reste protégé. Un ordinateur quantique construit plus tard pourrait ouvrir ce qui s’écrit à partir de maintenant.",
  "More than {count} members":
    "Plus de {count} membres",
  "A post-quantum group has {count} members at most. With more, a quantum computer built later could open what is written in it.":
    "Un groupe post-quantique a {count} membres au plus. Au-delà, un ordinateur quantique construit plus tard pourrait ouvrir ce qui s’y écrit.",
  "Make it anyway":
    "Le créer quand même",
  "Let it grow":
    "Le laisser grandir",
  "Stay post-quantum":
    "Rester post-quantique",
  "The group is about to grow":
    "Le groupe va grandir",
  "A post-quantum group has {count} members at most. It can grow up to {most}, but then it is not post-quantum: a quantum computer built later could open what is written from then on. What was written before stays protected. This cannot be undone.":
    "Un groupe post-quantique a {count} membres au plus. Il peut aller jusqu’à {most}, mais il n’est alors plus post-quantique : un ordinateur quantique construit plus tard pourrait ouvrir ce qui s’écrit à partir de là. Ce qui a été écrit avant reste protégé. C’est irréversible.",
  "It grows once every member’s phone answered: {n} of {of} did. Until then it stays post-quantum.":
    "Il grandit dès que le téléphone de chaque membre a répondu : {n} sur {of} l’ont fait. D’ici là, il reste post-quantique.",
  "Waiting for: {names}. Each needs Erevos open, and up to date. Or take them out.":
    "En attente de : {names}. Chacun doit avoir Erevos ouvert et à jour. Sinon, retirez-les du groupe.",
  "Only the phone that holds the group lets it grow.":
    "Seul le téléphone qui tient le groupe le laisse grandir.",
  "{n} more asks to join, and waits for your answer.":
    "{n} autre personne demande à entrer et attend votre réponse.",
  "{n} more ask to join, and wait for your answer.":
    "{n} autres demandent à entrer et attendent votre réponse.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "Le groupe n’est pas encore post-quantique : il le deviendra dès que tous les membres auront une version assez récente de l’app.",
  "Colour for {name}": "Couleur pour {name}",
  "For this group, on this device. Nobody else sees it.": "Pour ce groupe, sur cet appareil. Personne d’autre ne la voit.",
};
