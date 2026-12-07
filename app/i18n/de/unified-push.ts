// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// German for notifications while closed through the UnifiedPush app on Android
// (lib/web-push.ts, components/push-app-card.tsx) (i18n/de/index.ts).
export const unifiedPushText: Record<string, string> = {
  "No app for notifications is on this phone.":
    "Auf diesem Telefon ist keine App für Benachrichtigungen.",
  "Notifications while closed are not in this version of Erevos.":
    "Benachrichtigungen, wenn geschlossen, gibt es in dieser Version von Erevos nicht.",
  "No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.":
    "Auf diesem Telefon ist keine App für Benachrichtigungen. Installiere eine UnifiedPush-App wie ntfy und schalte sie dann wieder ein.",
  "No app was chosen, so notifications stay off.":
    "Keine App gewählt, die Benachrichtigungen bleiben aus.",
  "For a phone that closes Erevos in the background, or a space you leave locked: while no space is open, your server sends a push through your UnifiedPush app (such as ntfy), and Erevos shows how many messages came, such as \"3 new messages\", or \"Incoming call\", nothing more. Open Erevos to read them or to answer. While a space is open, Erevos waits at your server itself, as without them.":
    "Für ein Telefon, das Erevos im Hintergrund beendet, oder einen Bereich, den du gesperrt lässt: Solange kein Bereich offen ist, schickt dein Server einen Push über deine UnifiedPush-App (etwa ntfy), und Erevos zeigt, wie viele Nachrichten gekommen sind, etwa „3 neue Nachrichten“, oder „Eingehender Anruf“, mehr nicht. Öffne Erevos, um sie zu lesen oder anzunehmen. Solange ein Bereich offen ist, wartet Erevos selbst an deinem Server, wie ohne sie.",
  "The push carries no message and no sender, and what it says is encrypted for this phone, but your UnifiedPush app's server sees when something comes for this phone. You need a UnifiedPush app installed, and a server of Erevos that takes its addresses. Hidden chats never get notifications.":
    "Der Push enthält keine Nachricht und keinen Absender, und was er sagt, ist für dieses Telefon verschlüsselt, aber der Server deiner UnifiedPush-App sieht, wann etwas für dieses Telefon kommt. Du brauchst eine installierte UnifiedPush-App und einen Erevos-Server, der ihre Adressen annimmt. Verborgene Chats bekommen nie Benachrichtigungen.",
  "Each space has a push address of its own, so the address does not tie two spaces together at their server. The UnifiedPush app lists Erevos as many times whether one space turns them on or several, so its list does not say how many spaces there are.":
    "Jeder Bereich hat eine eigene Push-Adresse, die Adresse verbindet also nicht zwei Bereiche an ihrem Server. Die UnifiedPush-App zeigt Erevos gleich oft, ob ein Bereich sie einschaltet oder mehrere, ihre Liste sagt also nicht, wie viele Bereiche es gibt.",
  "Whoever sees Erevos in that list can tell that some space on this phone turned them on, even one you do not show, and a space on another server registers with that server's key, which the UnifiedPush app sees. So leave them off in a space you do not show.":
    "Wer Erevos in dieser Liste sieht, kann erkennen, dass ein Bereich auf diesem Telefon sie eingeschaltet hat, auch einer, den du nicht zeigst, und ein Bereich auf einem anderen Server meldet sich mit dem Schlüssel dieses Servers an, den die UnifiedPush-App sieht. Lass sie deshalb in einem Bereich aus, den du nicht zeigst.",
  "In {mode}, Erevos goes through Tor, but your UnifiedPush app connects to its server by itself, outside Tor, so that server sees this phone's internet address.":
    "In {mode} geht Erevos über Tor, aber deine UnifiedPush-App verbindet sich selbst mit ihrem Server, außerhalb von Tor, sodass dieser Server die Internetadresse dieses Telefons sieht.",
  "Turn on anyway":
    "Trotzdem einschalten",
  "They come through {app}.":
    "Sie kommen über {app}.",
  "To change the app, pick another: what was registered with the old one goes, and this space registers with the new one now. Another space with them on moves to it as it next opens.":
    "Um die App zu wechseln, wähle eine andere: was bei der alten angemeldet war, geht, und dieser Bereich meldet sich jetzt bei der neuen an. Ein anderer Bereich, in dem sie an sind, wechselt, sobald er wieder geöffnet wird.",
  "Change the app":
    "App wechseln",
  "The new app did not give an address yet. Erevos asks it again as this space next opens.":
    "Die neue App hat noch keine Adresse gegeben. Erevos fragt sie erneut, wenn dieser Bereich das nächste Mal öffnet.",
};
