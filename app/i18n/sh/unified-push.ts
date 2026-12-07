// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Serbo-Croatian for notifications while closed through the UnifiedPush app on Android
// (lib/web-push.ts, components/push-app-card.tsx) (i18n/sh/index.ts).
export const unifiedPushText: Record<string, string> = {
  "No app for notifications is on this phone.":
    "Na ovom telefonu nema aplikacije za obavijesti.",
  "Notifications while closed are not in this version of Erevos.":
    "Obavijesti dok je Erevos zatvoren nisu u ovoj verziji Erevosa.",
  "No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.":
    "Na ovom telefonu nema aplikacije za obavijesti. Instalirajte UnifiedPush aplikaciju, kao što je ntfy, pa ih ponovo uključite.",
  "No app was chosen, so notifications stay off.":
    "Niste izabrali aplikaciju, pa obavijesti ostaju isključene.",
  "For a phone that closes Erevos in the background, or a space you leave locked: while no space is open, your server sends a push through your UnifiedPush app (such as ntfy), and Erevos shows how many messages came, such as \"3 new messages\", or \"Incoming call\", nothing more. Open Erevos to read them or to answer. While a space is open, Erevos waits at your server itself, as without them.":
    "Za telefon koji gasi Erevos u pozadini, ili prostor koji ostavite zaključan: dok nijedan prostor nije otvoren, Vaš server šalje push preko Vaše UnifiedPush aplikacije (kao što je ntfy), a Erevos pokazuje koliko je poruka stiglo, npr. „3 nove poruke“, ili „Dolazni poziv“, ništa više. Otvorite Erevos da ih pročitate ili da se javite. Dok je neki prostor otvoren, Erevos sam čeka na Vašem serveru, kao i bez njih.",
  "The push carries no message and no sender, and what it says is encrypted for this phone, but your UnifiedPush app's server sees when something comes for this phone. You need a UnifiedPush app installed, and a server of Erevos that takes its addresses. Hidden chats never get notifications.":
    "Push ne nosi ni poruku ni pošiljaoca, a ono što kaže šifrovano je za ovaj telefon, ali server Vaše UnifiedPush aplikacije vidi kada nešto stigne za ovaj telefon. Potrebna Vam je instalirana UnifiedPush aplikacija i Erevos server koji prima njene adrese. Skriveni razgovori nikad ne dobijaju obavijesti.",
  "Each space has a push address of its own, so the address does not tie two spaces together at their server. The UnifiedPush app lists Erevos as many times whether one space turns them on or several, so its list does not say how many spaces there are.":
    "Svaki prostor ima svoju push adresu, pa adresa ne povezuje dva prostora na njihovom serveru. UnifiedPush aplikacija prikazuje Erevos isti broj puta bez obzira na to da li ih uključi jedan prostor ili više njih, pa njen spisak ne kaže koliko prostora postoji.",
  "Whoever sees Erevos in that list can tell that some space on this phone turned them on, even one you do not show, and a space on another server registers with that server's key, which the UnifiedPush app sees. So leave them off in a space you do not show.":
    "Ko vidi Erevos na tom spisku može zaključiti da ih je neki prostor na ovom telefonu uključio, čak i onaj koji ne pokazujete, a prostor na drugom serveru se prijavljuje ključem tog servera, koji UnifiedPush aplikacija vidi. Zato ih ostavite isključene u prostoru koji ne pokazujete.",
  "In {mode}, Erevos goes through Tor, but your UnifiedPush app connects to its server by itself, outside Tor, so that server sees this phone's internet address.":
    "U {mode}, Erevos ide preko Tora, ali vaša UnifiedPush aplikacija se sama povezuje sa svojim serverom, izvan Tora, pa taj server vidi internet adresu ovog telefona.",
  "Turn on anyway":
    "Ipak uključi",
  "They come through {app}.":
    "Stižu preko {app}.",
  "To change the app, pick another: what was registered with the old one goes, and this space registers with the new one now. Another space with them on moves to it as it next opens.":
    "Da promijenite aplikaciju, izaberite drugu: ono što je bilo prijavljeno kod stare odlazi, a ovaj prostor se sada prijavljuje kod nove. Drugi prostor u kojem su uključene prelazi na nju kad se sljedeći put otvori.",
  "Change the app":
    "Promijeni aplikaciju",
  "The new app did not give an address yet. Erevos asks it again as this space next opens.":
    "Nova aplikacija još nije dala adresu. Erevos je ponovo pita kad se ovaj prostor sljedeći put otvori.",
};
