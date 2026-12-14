// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Italian of "last seen" (lib/last-seen.ts): the chat's header and details (app/chat.tsx), and its
// part of Settings → Privacy and security (app/security.tsx, lib/settings.ts) (i18n/it/index.ts).
export const lastSeen: Record<string, string> = {
  'last seen today at {time}': 'ultimo accesso oggi alle {time}',
  'last seen yesterday at {time}': 'ultimo accesso ieri alle {time}',
  'last seen {date} at {time}': 'ultimo accesso il {date} alle {time}',
  'Last seen': 'Ultimo accesso',
  'Who sees when you last had Erevos open: off in a new space, until you turn it on':
    'Chi vede quando hai avuto Erevos aperto l’ultima volta: disattivato in un nuovo spazio, finché non lo attivi',
  'Your contacts see the exact time you last had Erevos open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. In all chats of this space; hidden chats have their own switch.':
    'I tuoi contatti vedono l’ora esatta in cui hai avuto Erevos aperto l’ultima volta, e tu vedi la loro. Viene inviata crittografata end-to-end solo a loro, mai al server. In tutte le chat di questo spazio; le chat nascoste hanno un interruttore proprio.',
  'Your contacts here see the exact time you last had these hidden chats open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. Only in these hidden chats, with a time of their own: the space’s chats have their own switch.':
    'I tuoi contatti qui vedono l’ora esatta in cui hai avuto aperte queste chat nascoste, e tu vedi la loro. Viene inviata crittografata end-to-end solo a loro, mai al server. Solo in queste chat nascoste, con un’ora propria: le chat dello spazio hanno un interruttore proprio.',
  'No one here sees when you last had these hidden chats open, and you see no one’s here either. Those who saw it lose it with your next message.':
    'Nessuno qui vede quando hai avuto aperte queste chat nascoste, e tu non vedi quella di nessuno qui. Chi la vedeva la perde con il tuo messaggio successivo.',
  'No one sees when you last had Erevos open, and you see no one’s either. Those who saw it lose it with your next message.':
    'Nessuno vede quando hai avuto Erevos aperto l’ultima volta, e tu non vedi quella di nessuno. Chi la vedeva la perde con il tuo messaggio successivo.',
  'On: your contacts see the exact time you last had Erevos open, and you see theirs.':
    'Attivo: i tuoi contatti vedono l’ora esatta in cui hai avuto Erevos aperto l’ultima volta, e tu vedi la loro.',
  'Off: no one sees when you last had Erevos open, and you see no one’s either.':
    'Disattivato: nessuno vede quando hai avuto Erevos aperto l’ultima volta, e tu non vedi quella di nessuno.',
  'It goes end-to-end encrypted, inside what goes to your contacts anyway, never to the server. Only for the chats of this space: hidden chats have their own switch, in a chat’s details there. Whether you are online now has its own switch in each chat: Appear offline.':
    'Viene inviata crittografata end-to-end, dentro quello che va comunque ai tuoi contatti, mai al server. Solo per le chat di questo spazio: le chat nascoste hanno un interruttore proprio, nei dettagli di una chat di lì. Se sei online adesso ha un interruttore tutto suo in ogni chat: Mostrati offline.',
  // Matrix and XMPP contacts online, as their servers say (lib/net-presence.ts), and our own on Matrix (components/say-typing.tsx).
  "Away":
    "Assente",
  "Do not disturb":
    "Non disturbare",
  "Say when I am online":
    "Dire quando sono online",
  "The others see when you are online, and when you last were. It goes through the {server} server not encrypted, so the server learns it too.":
    "Gli altri vedono quando sei online e quando lo eri l’ultima volta. Passa dal server {server} senza cifratura, quindi lo sa anche il server.",
  "The others do not see when you are online. You still see it of those whose server says it.":
    "Gli altri non vedono quando sei online. Tu lo vedi ancora per chi ha un server che lo dice.",
  "Say when I open and close Erevos":
    "Dire quando apro e chiudo Erevos",
  "As Erevos opens, the contacts you talked with in the last 30 days, who show their own time too, are told so at once, each after a random wait of up to a minute, at most every 15 minutes. As it closes, those told while it was open, and those whose wait had not ended yet, are told when it closed. The server sees that something goes to them then, so it can tell when you open and close Erevos.":
    "Appena Erevos si apre, i contatti con cui hai parlato negli ultimi 30 giorni, che mostrano anche la propria ora, lo sanno subito, ciascuno dopo un’attesa casuale fino a un minuto, al massimo ogni 15 minuti. Quando si chiude, chi è stato avvisato mentre era aperto, e chi era ancora in attesa, sa quando si è chiuso. Il server vede che in quel momento qualcosa va verso di loro, quindi può capire quando apri e chiudi Erevos.",
  "Your time goes only with what goes to your contacts anyway: a message, a mark that theirs came or was read, or an answer while they have your chat open. The server learns nothing new.":
    "La tua ora va solo con ciò che va comunque ai tuoi contatti: un messaggio, un segno che i loro sono arrivati o sono stati letti, o una risposta mentre hanno aperta la vostra chat. Il server non viene a sapere niente di nuovo.",
  "Contacts who show online see “typing…” while you write to them, in their chat and in groups. In SPEED it goes straight from your phone to theirs once a link between them is open, so the server never sees when you write, and each phone sees the other’s internet address, as in a call. Otherwise it goes end-to-end encrypted through the server. In all chats and groups of this space.":
    "I contatti che risultano online vedono «sta scrivendo…» mentre scrivi loro, nella vostra chat e nei gruppi. In SPEED va direttamente dal tuo telefono al loro appena si apre un collegamento tra i due, quindi il server non vede mai quando scrivi, e ogni telefono vede l’indirizzo internet dell’altro, come in una chiamata. Altrimenti passa crittografato end-to-end attraverso il server. In tutte le chat e i gruppi di questo spazio.",
  "No one sees when you write, in the chats and groups of this space. You still see when they write.":
    "Nessuno vede quando scrivi, nelle chat e nei gruppi di questo spazio. Tu continui a vedere quando scrivono loro.",
};
