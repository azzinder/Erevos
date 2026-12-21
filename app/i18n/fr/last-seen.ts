// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The French of "last seen" (lib/last-seen.ts): the chat's header and details (app/chat.tsx), and its
// part of Settings → Privacy and security (app/security.tsx, lib/settings.ts) (i18n/fr/index.ts).
export const lastSeen: Record<string, string> = {
  'last seen today at {time}': 'vu pour la dernière fois aujourd’hui à {time}',
  'last seen yesterday at {time}': 'vu pour la dernière fois hier à {time}',
  'last seen {date} at {time}': 'vu pour la dernière fois le {date} à {time}',
  'Last seen': 'Vu pour la dernière fois',
  'Who sees when you last had Erevos open: off in a new space, until you turn it on':
    'Qui voit quand tu as eu Erevos ouvert pour la dernière fois : désactivé dans un nouvel espace, jusqu’à ce que tu l’actives',
  'Your contacts see the exact time you last had Erevos open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. In all chats of this space; hidden chats have their own switch.':
    'Tes contacts voient l’heure exacte à laquelle tu as eu Erevos ouvert pour la dernière fois, et tu vois la leur. Elle part chiffrée de bout en bout vers eux seuls, jamais vers le serveur. Dans toutes les discussions de cet espace ; les discussions masquées ont leur propre interrupteur.',
  'Your contacts here see the exact time you last had these hidden chats open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. Only in these hidden chats, with a time of their own: the space’s chats have their own switch.':
    'Tes contacts d’ici voient l’heure exacte à laquelle tu as eu ces discussions masquées ouvertes, et tu vois la leur. Elle part chiffrée de bout en bout vers eux seuls, jamais vers le serveur. Seulement dans ces discussions masquées, avec une heure à part : les discussions de l’espace ont leur propre interrupteur.',
  'No one here sees when you last had these hidden chats open, and you see no one’s here either. Those who saw it lose it with your next message.':
    'Personne ici ne voit quand tu as eu ces discussions masquées ouvertes, et tu ne vois celle de personne ici. Ceux qui la voyaient la perdent avec ton message suivant.',
  'No one sees when you last had Erevos open, and you see no one’s either. Those who saw it lose it with your next message.':
    'Personne ne voit quand tu as eu Erevos ouvert pour la dernière fois, et tu ne vois celle de personne. Ceux qui la voyaient la perdent avec ton message suivant.',
  'On: your contacts see the exact time you last had Erevos open, and you see theirs.':
    'Activé : tes contacts voient l’heure exacte à laquelle tu as eu Erevos ouvert pour la dernière fois, et tu vois la leur.',
  'Off: no one sees when you last had Erevos open, and you see no one’s either.':
    'Désactivé : personne ne voit quand tu as eu Erevos ouvert pour la dernière fois, et tu ne vois celle de personne.',
  'It goes end-to-end encrypted, inside what goes to your contacts anyway, never to the server. Only for the chats of this space: hidden chats have their own switch, in a chat’s details there. Whether you are online now has its own switch in each chat: Appear offline.':
    'Elle part chiffrée de bout en bout, à l’intérieur de ce qui part de toute façon vers tes contacts, jamais vers le serveur. Seulement pour les discussions de cet espace : les discussions masquées ont leur propre interrupteur, dans les détails d’une discussion de là-bas. Savoir si tu es en ligne maintenant a son propre interrupteur dans chaque discussion : Apparaître hors ligne.',
  // Matrix and XMPP contacts online, as their servers say (lib/net-presence.ts), and our own on Matrix (components/say-typing.tsx).
  "Away":
    "Absent",
  "Do not disturb":
    "Ne pas déranger",
  "Say when I am online":
    "Dire quand je suis en ligne",
  "The others see when you are online, and when you last were. It goes through the {server} server not encrypted, so the server learns it too.":
    "Les autres voient quand tu es en ligne, et quand tu l’étais pour la dernière fois. Cela passe par le serveur {server} sans chiffrement, donc le serveur l’apprend aussi.",
  "The others do not see when you are online. You still see it of those whose server says it.":
    "Les autres ne voient pas quand tu es en ligne. Tu le vois toujours pour ceux dont le serveur le dit.",
  "Say when I open and close Erevos":
    "Dire quand j’ouvre et ferme Erevos",
  "As Erevos opens, the contacts you talked with in the last 30 days, who show their own time too, are told so at once, each after a random wait of up to a minute, at most every 15 minutes. As it closes, those told while it was open, and those whose wait had not ended yet, are told when it closed. The server sees that something goes to them then, so it can tell when you open and close Erevos.":
    "Dès qu’Erevos s’ouvre, les contacts avec qui tu as parlé ces 30 derniers jours, et qui montrent aussi leur propre heure, l’apprennent aussitôt, chacun après une attente aléatoire d’au plus une minute, au plus toutes les 15 minutes. Quand il se ferme, ceux qui ont été prévenus pendant qu’il était ouvert, et ceux dont l’attente n’était pas finie, apprennent quand il s’est fermé. Le serveur voit que quelque chose leur part à ce moment, il peut donc savoir quand tu ouvres et fermes Erevos.",
  "Your time goes only with what goes to your contacts anyway: a message, a mark that theirs came or was read, or an answer while they have your chat open. The server learns nothing new.":
    "Ton heure ne part qu’avec ce qui part de toute façon vers tes contacts : un message, une marque que les leurs sont arrivés ou ont été lus, ou une réponse pendant qu’ils ont votre discussion ouverte. Le serveur n’apprend rien de nouveau.",
  "Contacts who show online see “typing…” while you write to them, in their chat and in groups. In SPEED it goes straight from your phone to theirs once a link between them is open, so the server never sees when you write, and each phone sees the other’s internet address, as in a call. Otherwise it goes end-to-end encrypted through the server. In all chats and groups of this space.":
    "Les contacts affichés en ligne voient « écrit… » pendant que tu leur écris, dans votre discussion et dans les groupes. En SPEED, cela va directement de ton téléphone au leur dès qu’un lien entre eux est ouvert : le serveur ne voit donc jamais quand tu écris, et chaque téléphone voit l’adresse internet de l’autre, comme pendant un appel. Sinon, cela passe chiffré de bout en bout par le serveur. Dans toutes les discussions et tous les groupes de cet espace.",
  "No one sees when you write, in the chats and groups of this space. You still see when they write.":
    "Personne ne voit quand tu écris, dans les discussions et les groupes de cet espace. Tu vois toujours quand eux écrivent.",
  // Whether a contact's phone takes this chat's messages (#227, lib/phone-takes.ts, components/phone-takes.tsx).
  "today at {time}":
    "aujourd’hui à {time}",
  "yesterday at {time}":
    "hier à {time}",
  "{date} at {time}":
    "le {date} à {time}",
  "Yes · took a message {when} with Erevos closed":
    "Oui · a pris un message {when}, Erevos fermé",
  "Not since {when}":
    "Non · dernier signe {when}",
  "Does not show":
    "Ne s’affiche pas",
  "Nothing seen yet":
    "Rien vu pour l’instant",
  "No sign from it since {when}. See why.":
    "Dernier signe {when}. Vois pourquoi.",
  "No sign from it yet. See why.":
    "Aucun signe pour l’instant. Vois pourquoi.",
  "Tap to see why.":
    "Touche pour voir pourquoi.",
  "Their phone does not seem to have taken them yet":
    "Son téléphone ne semble pas encore les avoir pris",
  "Why have they not arrived yet?":
    "Pourquoi ne sont-ils pas encore arrivés ?",
  "This is what your phone knows. The server was not asked, and nothing was sent to your contact.":
    "Voici ce que sait ton téléphone. Le serveur n’a pas été interrogé, et rien n’a été envoyé à ton contact.",
  "No word yet that your messages came":
    "Pas encore de signe que tes messages sont arrivés",
  "The server has had them since {when}, encrypted, and keeps them until their phone takes them. A phone that appears offline takes them without saying so.":
    "Le serveur les a depuis {when}, chiffrés, et les garde jusqu’à ce que son téléphone les prenne. Un téléphone qui apparaît hors ligne les prend sans le dire.",
  "Last sign from their phone: {when}":
    "Dernier signe de son téléphone : {when}",
  "Their phone has given no sign yet":
    "Son téléphone n’a encore donné aucun signe",
  "Their Erevos was last open {when}.":
    "Son Erevos a été ouvert pour la dernière fois {when}.",
  "In the background it has taken messages before":
    "En arrière-plan, il a déjà pris des messages",
  "It last took one with Erevos closed {when}.":
    "La dernière fois, Erevos fermé, {when}.",
  "In the background it does not seem to take messages":
    "En arrière-plan, il ne semble pas prendre les messages",
  "It has not been seen taking a message with Erevos closed yet.":
    "On ne l’a pas encore vu prendre un message avec Erevos fermé.",
  "Whether it takes messages in the background does not show":
    "On ne voit pas s’il prend les messages en arrière-plan",
  "One of you has Last seen off, or they appear offline. It stays hidden.":
    "L’un de vous a « Vu pour la dernière fois » désactivé, ou ce contact apparaît hors ligne. Cela reste caché.",
  "Usually it is one of these: the phone is off or has no internet, Android stopped Erevos in the background, or they chose to appear offline, and then their phone does not say that messages came. They arrive as soon as it connects.":
    "En général, c’est l’une de ces raisons : le téléphone est éteint ou sans internet, Android a arrêté Erevos en arrière-plan, ou ce contact a choisi d’apparaître hors ligne, et alors son téléphone ne dit pas que les messages sont arrivés. Ils arrivent dès qu’il se connecte.",
  "On their phone this is set under Settings → Notifications → In the background.":
    "Sur son téléphone, cela se règle dans Réglages → Notifications → En arrière-plan.",
  "Takes messages in the background":
    "Reçoit en arrière-plan",
  "Your phone works this out by itself, from the marks that messages came, which come anyway. Nothing new is sent, to them or to the server. It shows only while both of you have Last seen on.":
    "Ton téléphone le déduit tout seul, à partir des marques indiquant que les messages sont arrivés, qui arrivent de toute façon. Rien de nouveau n’est envoyé, ni à ton contact ni au serveur. Cela ne s’affiche que tant que vous avez tous les deux « Vu pour la dernière fois » activé.",
  "Their phone":
    "Son téléphone",
  "Delivery check code":
    "Code de vérification de remise",
  "If your messages reach the server but come late, give this code to whoever runs the server: they see how this chat’s messages wait there and when their phone last asked, even if they hide when they were last seen, never what you wrote. They will know the code came from you.":
    "Si tes messages atteignent le serveur mais arrivent en retard, donne ce code à la personne qui gère le serveur : elle voit comment les messages de cette discussion y attendent et quand le téléphone de ton contact a demandé pour la dernière fois, même s’il cache quand il était en ligne, jamais ce que tu as écrit. Elle saura que le code vient de toi.",
};
