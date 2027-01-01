// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Serbo-Croatian of photos, files and voice messages in group chats (i18n/sh/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Glasovna poruka nije stigla. {error}',
  'A file goes as it is, up to {most} MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Datoteka ide onakva kakva je, do {most} MB, sa svime što je u njoj. Server je čuva, šifriranu, 14 dana, da je svaki član preuzme.',
  "Sent. A member whose Erevos is older and does not take files over 100 MB sees a line that asks to update it.": "Poslano. Član čiji je Erevos stariji i ne prima datoteke veće od 100 MB vidi red koji traži da ga ažurira.",
  'Tap to play': 'Dodirnite za reprodukciju',
  'Tap to open': 'Dodirnite za otvaranje',
  // Who got and who read one of ours (components/group-messages.tsx, components/who-read.tsx); Who read it is in Matrix chats too.
  'Who read it': 'Ko je pročitao',
  'Each member’s phone tells you, end-to-end encrypted. A member whose Erevos is older than these marks tells nothing, and stays under Not yet.':
    'Telefon svakog člana to javlja vama, šifrirano s kraja na kraj. Član čiji je Erevos stariji od ovih oznaka ne javlja ništa i ostaje pod Još ne.',
  'No one else was there when you sent it.': 'Nikoga drugog nije bilo kad ste je poslali.',
  'Read ✓✓✓': 'Pročitali ✓✓✓',
  'Reached their phone ✓✓': 'Stiglo na njihov telefon ✓✓',
  'Not yet': 'Još ne',
  "Public groups stay on the phone: leave them first to move the groups.": "Javne grupe ostaju na telefonu: prvo izađi iz njih da bi premjestio grupe.",
  "The groups are here already.": "Grupe su već ovdje.",
  "The groups are on their way to the other device. Try again in a moment.": "Grupe su na putu do drugog uređaja. Pokušaj ponovo za trenutak.",
  "The groups are too large to move.": "Grupe su prevelike za premještanje.",
  "{name} is typing…":
    "{name} piše…",
  "{n} are typing…":
    "{n} pišu…",
  "{a} and {b} are typing…": "{a} i {b} pišu…",
  "To the message ↑": "Na poruku ↑",
  "Answer in the thread…": "Odgovori u niti…",
  "Reactions": "Reakcije",
  "Most used first": "Najčešće prvo",
  "All members": "Svi članovi",
  "Only the admin": "Samo administrator",
  "Who sends photos and videos": "Ko šalje fotografije i video",
  "Phones with an Erevos from before this rule do not follow it: photos and videos they send anyway are not shown on the others.": "Telefoni sa Erevosom od prije ovog pravila ga ne slijede: fotografije i video koje ipak pošalju ne prikazuju se drugima.",
  "Who adds members": "Ko dodaje članove",
  "Only the admin: the group takes changes from its admin alone, so no server has to put them in order.": "Samo administrator: grupa prima izmjene samo od svog administratora, pa nijedan server ne mora da ih slaže po redu.",
  "Only when named": "Samo kada me spomenu",
  "Only a message that names you with @ tells you. Calls still ring.": "Obavještava vas samo poruka koja vas spominje sa @. Pozivi i dalje zvone.",
  "Nothing tells you, not even a message that names you. Calls still ring.": "Ništa vas ne obavještava, ni poruka koja vas spominje. Pozivi i dalje zvone.",
  "Every message tells you, as the app’s settings say.": "Obavještava vas svaka poruka, kako kažu postavke aplikacije.",
  "Only the admin sends photos and videos in this group.": "U ovoj grupi samo administrator šalje fotografije i video.",
  // Post-quantum groups (#228, lib/groups.ts).
  "The group is post-quantum: not even a quantum computer will open its messages later.":
    "Grupa je postkvantna: ni kvantni računar kasnije neće otvoriti njene poruke.",
  "The group is post-quantum now: not even a quantum computer will open its messages later.":
    "Grupa je sada postkvantna: ni kvantni računar kasnije neće otvoriti njene poruke.",
  "A post-quantum group has {count} members at most.":
    "Postkvantna grupa ima najviše {count} članova.",
  "{who} has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.":
    "{who}: ima stariju verziju aplikacije, koja ne može ući u postkvantnu grupu. Dodajte tu osobu ponovo kada ažurira aplikaciju.",
  "The group is not post-quantum: with those asked to join, it has more than 30 members. A quantum computer built later could open its messages.":
    "Grupa nije postkvantna: sa pozvanima, ima više od 30 članova. Kvantni računar napravljen kasnije mogao bi da otvori njene poruke.",
  "The group is not post-quantum: a quantum computer built later could open its messages.":
    "Grupa nije postkvantna: kvantni računar napravljen kasnije mogao bi da otvori njene poruke.",
  "The group is not post-quantum any more: its admin let it grow past 30 members. What was written before stays protected. A quantum computer built later could open what is written from now on.":
    "Grupa više nije postkvantna: njen administrator je pustio da pređe 30 članova. Ono što je pisano ranije ostaje zaštićeno. Kvantni računar napravljen kasnije mogao bi da otvori ono što se piše od sada.",
  "More than {count} members":
    "Više od {count} članova",
  "A post-quantum group has {count} members at most. With more, a quantum computer built later could open what is written in it.":
    "Postkvantna grupa ima najviše {count} članova. Sa više njih, kvantni računar napravljen kasnije mogao bi da otvori ono što se u njoj piše.",
  "Make it anyway":
    "Ipak je napravi",
  "Let it grow":
    "Pusti je da raste",
  "Stay post-quantum":
    "Neka ostane postkvantna",
  "The group is about to grow":
    "Grupa će uskoro porasti",
  "A post-quantum group has {count} members at most. It can grow up to {most}, but then it is not post-quantum: a quantum computer built later could open what is written from then on. What was written before stays protected. This cannot be undone.":
    "Postkvantna grupa ima najviše {count} članova. Može da poraste do {most}, ali tada nije postkvantna: kvantni računar napravljen kasnije mogao bi da otvori ono što se od tada piše. Ono što je pisano ranije ostaje zaštićeno. Ovo se ne može poništiti.",
  "It grows once every member’s phone answered: {n} of {of} did. Until then it stays post-quantum.":
    "Raste čim odgovori telefon svakog člana: odgovorilo je {n} od {of}. Do tada ostaje postkvantna.",
  "Waiting for: {names}. Each needs Erevos open, and up to date. Or take them out.":
    "Čeka se: {names}. Svakome treba otvoren i ažuriran Erevos. Ili ih izbaci iz grupe.",
  "Only the phone that holds the group lets it grow.":
    "Samo telefon koji drži grupu pušta je da raste.",
  "{n} more asks to join, and waits for your answer.":
    "Još {n} traži da uđe i čeka tvoj odgovor.",
  "{n} more ask to join, and wait for your answer.":
    "Još {n} traži da uđe i čeka tvoj odgovor. | Još {n} traže da uđu i čekaju tvoj odgovor. | Još {n} traži da uđe i čeka tvoj odgovor.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "Grupa još nije postkvantna: postaće čim svi članovi budu imali dovoljno novu verziju aplikacije.",
  "Colour for {name}": "Boja za {name}",
  "For this group, on this device. Nobody else sees it.": "Za ovu grupu, na ovom uređaju. Niko drugi je ne vidi.",
};
