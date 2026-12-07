// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Italian for notifications while closed through the UnifiedPush app on Android
// (lib/web-push.ts, components/push-app-card.tsx) (i18n/it/index.ts).
export const unifiedPushText: Record<string, string> = {
  "No app for notifications is on this phone.":
    "Su questo telefono non c’è nessuna app per le notifiche.",
  "Notifications while closed are not in this version of Erevos.":
    "Le notifiche ad app chiusa non sono in questa versione di Erevos.",
  "No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.":
    "Su questo telefono non c’è nessuna app per le notifiche. Installa un’app UnifiedPush, come ntfy, poi riattivale.",
  "No app was chosen, so notifications stay off.":
    "Nessuna app scelta, quindi le notifiche restano disattivate.",
  "For a phone that closes Erevos in the background, or a space you leave locked: while no space is open, your server sends a push through your UnifiedPush app (such as ntfy), and Erevos shows how many messages came, such as \"3 new messages\", or \"Incoming call\", nothing more. Open Erevos to read them or to answer. While a space is open, Erevos waits at your server itself, as without them.":
    "Per un telefono che chiude Erevos in background, o per uno spazio che lasci bloccato: finché nessuno spazio è aperto, il tuo server invia un push tramite la tua app UnifiedPush (come ntfy), ed Erevos mostra quanti messaggi sono arrivati, come «3 nuovi messaggi», o «Chiamata in arrivo», niente di più. Apri Erevos per leggerli o per rispondere. Finché uno spazio è aperto, Erevos aspetta da solo sul tuo server, come senza di esse.",
  "The push carries no message and no sender, and what it says is encrypted for this phone, but your UnifiedPush app's server sees when something comes for this phone. You need a UnifiedPush app installed, and a server of Erevos that takes its addresses. Hidden chats never get notifications.":
    "Il push non porta né messaggi né mittente, e quello che dice è cifrato per questo telefono, ma il server della tua app UnifiedPush vede quando arriva qualcosa per questo telefono. Ti serve un’app UnifiedPush installata e un server di Erevos che accetti i suoi indirizzi. Le chat nascoste non ricevono mai notifiche.",
  "Each space has a push address of its own, so the address does not tie two spaces together at their server. The UnifiedPush app lists Erevos as many times whether one space turns them on or several, so its list does not say how many spaces there are.":
    "Ogni spazio ha un suo indirizzo push, quindi l’indirizzo non lega due spazi sul loro server. L’app UnifiedPush mostra Erevos lo stesso numero di volte sia che le attivi uno spazio sia più spazi, quindi la sua lista non dice quanti spazi ci sono.",
  "Whoever sees Erevos in that list can tell that some space on this phone turned them on, even one you do not show, and a space on another server registers with that server's key, which the UnifiedPush app sees. So leave them off in a space you do not show.":
    "Chi vede Erevos in quell’elenco può capire che qualche spazio su questo telefono le ha attivate, anche uno che non mostri, e uno spazio su un altro server si registra con la chiave di quel server, che l’app UnifiedPush vede. Quindi lasciale disattivate in uno spazio che non mostri.",
  "In {mode}, Erevos goes through Tor, but your UnifiedPush app connects to its server by itself, outside Tor, so that server sees this phone's internet address.":
    "In {mode}, Erevos passa per Tor, ma la tua app UnifiedPush si collega da sola al suo server, fuori da Tor, quindi quel server vede l’indirizzo internet di questo telefono.",
  "Turn on anyway":
    "Attiva comunque",
  "They come through {app}.":
    "Arrivano tramite {app}.",
  "To change the app, pick another: what was registered with the old one goes, and this space registers with the new one now. Another space with them on moves to it as it next opens.":
    "Per cambiare app, scegline un’altra: ciò che era registrato con la vecchia se ne va, e questo spazio si registra ora con la nuova. Un altro spazio che le ha attive passa a lei quando si riapre.",
  "Change the app":
    "Cambia app",
  "The new app did not give an address yet. Erevos asks it again as this space next opens.":
    "La nuova app non ha ancora dato un indirizzo. Erevos glielo richiede quando questo spazio si riapre.",
};
