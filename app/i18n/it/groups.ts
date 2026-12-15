// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Italian of photos, files and voice messages in group chats (i18n/it/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Un messaggio vocale non è arrivato. {error}',
  'A file goes as it is, up to 100 MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Un file parte così com’è, fino a 100 MB, con tutto quello che contiene. Il server lo conserva, crittografato, per 14 giorni, perché ogni membro possa ritirarlo.',
  'Tap to play': 'Tocca per riprodurre',
  'Tap to open': 'Tocca per aprire',
  // Who got and who read one of ours (components/group-messages.tsx, components/who-read.tsx); Who read it is in Matrix chats too.
  'Who read it': 'Chi l’ha letto',
  'Each member’s phone tells you, end-to-end encrypted. A member whose Erevos is older than these marks tells nothing, and stays under Not yet.':
    'Il telefono di ogni membro te lo dice, con crittografia end-to-end. Un membro il cui Erevos è più vecchio di questi segni non dice nulla, e resta sotto Non ancora.',
  'No one else was there when you sent it.': 'Non c’era nessun altro quando l’hai inviato.',
  'Read ✓✓✓': 'Hanno letto ✓✓✓',
  'Reached their phone ✓✓': 'Arrivato al loro telefono ✓✓',
  'Not yet': 'Non ancora',
  "Public groups stay on the phone: leave them first to move the groups.": "I gruppi pubblici restano sul telefono: esci prima da quelli per spostare i gruppi.",
  "The groups are here already.": "I gruppi sono già qui.",
  "The groups are on their way to the other device. Try again in a moment.": "I gruppi stanno andando all’altro dispositivo. Riprova tra un momento.",
  "The groups are too large to move.": "I gruppi sono troppo grandi per essere spostati.",
  "{name} is typing…":
    "{name} sta scrivendo…",
  "{n} are typing…":
    "{n} stanno scrivendo…",
  "{a} and {b} are typing…": "{a} e {b} stanno scrivendo…",
  "To the message ↑": "Al messaggio ↑",
  "Answer in the thread…": "Rispondi nel thread…",
  "Reactions": "Reazioni",
  "Most used first": "Prima le più usate",
  "All members": "Tutti i membri",
  "Only the admin": "Solo l’amministratore",
  "Who sends photos and videos": "Chi invia foto e video",
  "Phones with an Erevos from before this rule do not follow it: photos and videos they send anyway are not shown on the others.": "I telefoni con un Erevos di prima di questa regola non la seguono: le foto e i video che inviano comunque non vengono mostrati agli altri.",
  "Who adds members": "Chi aggiunge membri",
  "Only the admin: the group takes changes from its admin alone, so no server has to put them in order.": "Solo l’amministratore: il gruppo accetta modifiche solo dal suo amministratore, così nessun server deve metterle in ordine.",
  "Only when named": "Solo quando mi menzionano",
  "Only a message that names you with @ tells you. Calls still ring.": "Ti avvisa solo un messaggio che ti menziona con @. Le chiamate squillano comunque.",
  "Nothing tells you, not even a message that names you. Calls still ring.": "Niente ti avvisa, nemmeno un messaggio che ti menziona. Le chiamate squillano comunque.",
  "Every message tells you, as the app’s settings say.": "Ti avvisa ogni messaggio, come dicono le impostazioni dell’app.",
  "Only the admin sends photos and videos in this group.": "In questo gruppo solo l’amministratore invia foto e video.",
  // Post-quantum groups (#228, lib/groups.ts).
  "The group is post-quantum: not even a quantum computer will open its messages later.":
    "Il gruppo è post-quantistico: nemmeno un computer quantistico aprirà i suoi messaggi in futuro.",
  "The group is post-quantum now: not even a quantum computer will open its messages later.":
    "Il gruppo ora è post-quantistico: nemmeno un computer quantistico aprirà i suoi messaggi in futuro.",
  "A post-quantum group has {count} members at most.":
    "Un gruppo post-quantistico ha al massimo {count} membri.",
  "{who} has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.":
    "{who} ha una versione precedente dell’app, che non può entrare in un gruppo post-quantistico. Aggiungi di nuovo questa persona quando avrà aggiornato l’app.",
  "The group is not post-quantum: with those asked to join, it has more than 15 members. A quantum computer built later could open its messages.":
    "Il gruppo non è post-quantistico: con gli invitati, ha più di 15 membri. Un computer quantistico costruito in futuro potrebbe aprire i suoi messaggi.",
  "The group is not post-quantum: no public group is. A quantum computer built later could open its messages.":
    "Il gruppo non è post-quantistico: nessun gruppo pubblico lo è. Un computer quantistico costruito in futuro potrebbe aprire i suoi messaggi.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "Il gruppo non è ancora post-quantistico: lo diventerà appena tutti i membri avranno una versione dell’app abbastanza recente.",
};
