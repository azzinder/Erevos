// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// French for notifications while closed through the UnifiedPush app on Android
// (lib/web-push.ts, components/push-app-card.tsx) (i18n/fr/index.ts).
export const unifiedPushText: Record<string, string> = {
  "No app for notifications is on this phone.":
    "Aucune app de notifications n’est installée sur ce téléphone.",
  "Notifications while closed are not in this version of Erevos.":
    "Les notifications quand l’app est fermée ne sont pas dans cette version d’Erevos.",
  "No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.":
    "Aucune app de notifications n’est installée sur ce téléphone. Installe une app UnifiedPush, comme ntfy, puis réactive-les.",
  "No app was chosen, so notifications stay off.":
    "Aucune app choisie : les notifications restent désactivées.",
  "For a phone that closes Erevos in the background, or a space you leave locked: while no space is open, your server sends a push through your UnifiedPush app (such as ntfy), and Erevos shows how many messages came, such as \"3 new messages\", or \"Incoming call\", nothing more. Open Erevos to read them or to answer. While a space is open, Erevos waits at your server itself, as without them.":
    "Pour un téléphone qui ferme Erevos en arrière-plan, ou un espace que tu laisses verrouillé : tant qu’aucun espace n’est ouvert, ton serveur envoie un push via ton app UnifiedPush (comme ntfy), et Erevos montre combien de messages sont arrivés, comme « 3 nouveaux messages », ou « Appel entrant », rien de plus. Ouvre Erevos pour les lire ou pour répondre. Tant qu’un espace est ouvert, Erevos attend lui-même sur ton serveur, comme sans elles.",
  "The push carries no message and no sender, and what it says is encrypted for this phone, but your UnifiedPush app's server sees when something comes for this phone. You need a UnifiedPush app installed, and a server of Erevos that takes its addresses. Hidden chats never get notifications.":
    "Le push ne contient ni message ni expéditeur, et ce qu’il dit est chiffré pour ce téléphone, mais le serveur de ton app UnifiedPush voit quand quelque chose arrive pour ce téléphone. Il te faut une app UnifiedPush installée, et un serveur d’Erevos qui accepte ses adresses. Les discussions cachées n’ont jamais de notifications.",
  "Each space has a push address of its own, so the address does not tie two spaces together at their server. The UnifiedPush app lists Erevos as many times whether one space turns them on or several, so its list does not say how many spaces there are.":
    "Chaque espace a sa propre adresse push, donc l’adresse ne relie pas deux espaces sur leur serveur. L’app UnifiedPush affiche Erevos autant de fois qu’un seul espace les active ou plusieurs, donc sa liste ne dit pas combien d’espaces il y a.",
  "Whoever sees Erevos in that list can tell that some space on this phone turned them on, even one you do not show, and a space on another server registers with that server's key, which the UnifiedPush app sees. So leave them off in a space you do not show.":
    "Qui voit Erevos dans cette liste peut savoir qu’un espace de ce téléphone les a activées, même un que tu ne montres pas, et un espace sur un autre serveur s’inscrit avec la clé de ce serveur, que l’app UnifiedPush voit. Laisse-les donc désactivées dans un espace que tu ne montres pas.",
  "In {mode}, Erevos goes through Tor, but your UnifiedPush app connects to its server by itself, outside Tor, so that server sees this phone's internet address.":
    "En {mode}, Erevos passe par Tor, mais ton app UnifiedPush se connecte d’elle-même à son serveur, hors de Tor, donc ce serveur voit l’adresse internet de ce téléphone.",
  "Turn on anyway":
    "Activer quand même",
  "They come through {app}.":
    "Elles arrivent par {app}.",
  "To change the app, pick another: what was registered with the old one goes, and this space registers with the new one now. Another space with them on moves to it as it next opens.":
    "Pour changer d’app, choisis-en une autre : ce qui était enregistré auprès de l’ancienne s’en va, et cet espace s’enregistre maintenant auprès de la nouvelle. Un autre espace où elles sont activées passe à elle à sa prochaine ouverture.",
  "Change the app":
    "Changer d’app",
  "The new app did not give an address yet. Erevos asks it again as this space next opens.":
    "La nouvelle app n’a pas encore donné d’adresse. Erevos la lui redemande à la prochaine ouverture de cet espace.",
};
