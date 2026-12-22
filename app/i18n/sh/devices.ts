// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Serbo-Croatian of linked devices: the account on the phone and on a computer (lib/devices.ts, app/devices.tsx; i18n/sh/index.ts).
export const devices: Record<string, string> = {
  // Linking and the links (lib/devices.ts).
  Computer: 'Računar',
  'Linked devices could not open.': 'Povezani uređaji nisu se mogli otvoriti.',
  'That device is linked already.': 'Taj uređaj je već povezan.',
  'That is not a code from Linked devices.': 'To nije kod iz „Povezani uređaji“.',
  'The code changed. Compare it again.': 'Kod se promijenio. Ponovo provjerite da je isti.',
  'This device is no longer linked to a phone.': 'Ovaj uređaj više nije povezan s telefonom.',
  'This is a linked device. Link from the phone that holds the account.':
    'Ovo je povezani uređaj. Povezivanje pokrenite s telefona na kojem je račun.',
  'This space has chats of its own. Link from a space with none, such as one that opens with a new password.':
    'Ovaj prostor ima vlastite razgovore. Povezivanje pokrenite iz prostora bez njih, na primjer onog koji se otvara novom lozinkom.',
  'This space is linked already.': 'Ovaj prostor je već povezan.',
  'These hidden chats are linked already.': 'Ovi skriveni razgovori su već povezani.',
  'These hidden chats have chats of their own. Link from hidden chats with none, such as those a new PIN sets.':
    'Ovi skriveni razgovori imaju vlastite razgovore. Povežite iz skrivenih razgovora bez ijednog, poput onih koje otvara novi PIN.',
  'Too long to go through the phone.': 'Predugo za slanje preko telefona.',
  'Type the server address in Server first: linked devices reach this phone through it.':
    'Prvo upišite adresu servera u „Server“: povezani uređaji dolaze do ovog telefona preko njega.',
  '{n} devices are linked already, the most there can be.': 'Već je povezan najveći mogući broj uređaja: {n}.',

  // The menu, and the chat on a linked device (app/index.tsx, app/chat.tsx).
  'Linked devices': 'Povezani uređaji',
  'Not sent by the phone': 'Telefon nije poslao',
  'These chats came from a linked device’s backup: you can read them here, but not write in them. To write, link this device to the phone again, in Linked devices.':
    'Ovi razgovori su došli iz rezervne kopije povezanog uređaja: ovdje ih možete čitati, ali ne i pisati u njima. Da biste pisali, ponovo povežite ovaj uređaj s telefonom, u „Povezani uređaji“.',
  'This account on a computer or in a browser too': 'Ovaj račun i na računaru ili u pregledniku',
  "This chat is the phone's: move it into hidden chats there.": 'Ovaj razgovor pripada telefonu: tamo ga premjestite u skrivene razgovore.',
  'These hidden chats are linked to a phone: move the chat into them there.':
    'Ovi skriveni razgovori su povezani s telefonom: tamo premjestite razgovor u njih.',
  "This chat is the phone's: move it out of the hidden chats there.": 'Ovaj razgovor pripada telefonu: tamo ga izvadite iz skrivenih razgovora.',

  // A call answered on another device of the account (components/call-screen.tsx, lib/call-lines.ts).
  'Answered on another device': 'Javljeno na drugom uređaju',
  'answered on another device': 'javljeno na drugom uređaju',

  // Linked devices (app/devices.tsx).
  'All of it': 'Sve',
  'The last month': 'Posljednji mjesec',
  'The last week': 'Posljednja sedmica',
  None: 'Ništa',
  'Web browser': 'Web-preglednik',
  'Code copied. Paste it on the phone in Settings → Data and devices → Linked devices.': 'Kod je kopiran. Zalijepite ga na telefonu u „Postavke → Podaci i uređaji → Povezani uređaji“.',
  'Code copied. Paste it on the phone, in Linked devices of the same hidden chats.':
    'Kod je kopiran. Zalijepite ga na telefonu, u „Povezani uređaji“ istih skrivenih razgovora.',
  'Linked. The chats come from the phone, and with them the messages it chose to bring over.':
    'Povezano. Razgovori dolaze s telefona, a s njima i poruke koje je izabrao da prenese.',
  'Not linked. Someone else may have read the code. Make a new one, and link again.':
    'Nije povezano. Možda je kod pročitala i druga osoba. Napravite novi i ponovo povežite.',
  'Now the computer shows a code too. If it is {code}, tap They match there.':
    'Sada i računar prikazuje kod. Ako je {code}, tamo dodirnite „Podudaraju se“.',
  'Unlink this device': 'Odvoji ovaj uređaj',
  'Unlink {name}': 'Odvoji uređaj {name}',
  "The account's chats leave this device, messages and all, and so do the accounts it brought over from the phone. The phone keeps them.":
    'Razgovori računa uklanjaju se s ovog uređaja, zajedno s porukama, a isto i računi koje je prenio s telefona. Telefon ih zadržava.',
  'Nothing more goes to it, and nothing it sends is taken. What it has stays on it, behind its own lock.':
    'Na njega više ništa ne ide, a ništa što pošalje ne prima se. Ono što ima ostaje na njemu, iza njegovog zaključavanja.',
  'Unlinked.': 'Odvojeno.',
  'Unlinked here. The phone was not told: unlink this device there too.':
    'Odvojeno ovdje. Telefon nije obaviješten: odvojite ovaj uređaj i tamo.',
  'Unlinked: it gets nothing more. The server did not answer, so the device was not told yet. Erevos tells it again by itself for two weeks.': 'Odvojeno: više ništa ne prima. Server nije odgovorio, pa uređaj još nije obaviješten. Erevos mu to sam ponovo javlja dvije sedmice.',
  'The messages go to it now. What it has already is not kept twice.':
    'Poruke sada idu na njega. Ono što već ima ne čuva se dva puta.',
  'Messages to bring over': 'Koje poruke prenijeti',
  'Photos and files too': 'I fotografije i datoteke',
  'This device has the chats and groups of the phone that holds the account. What you write here goes through the phone, which has to be on and reach the server. Calls ring here too. New groups, public groups and group calls stay on the phone for now.':
    'Ovaj uređaj ima razgovore i grupe telefona na kojem je račun. Ono što ovdje napišete ide preko telefona, koji mora biti uključen i povezan sa serverom. Pozivi zvone i ovdje. Nove grupe, javne grupe i grupni pozivi zasad ostaju na telefonu.',
  'These hidden chats have the chats and groups of the same hidden chats on the phone that holds the account. What you write here goes through the phone, which has to be on and reach the server, with these hidden chats open or receiving while closed there. Calls ring here too. New groups and group calls stay on the phone for now.':
    'Ovi skriveni razgovori imaju razgovore i grupe istih skrivenih razgovora telefona na kojem je račun. Ono što ovdje napišete ide preko telefona, koji mora biti uključen i povezan sa serverom, s ovim skrivenim razgovorima tamo otvorenim ili s primanjem dok su zatvoreni. Pozivi zvone i ovdje. Nove grupe i grupni pozivi zasad ostaju na telefonu.',
  'Make or join groups on the phone that holds this account.': 'Grupe pravite i pridružujete im se na telefonu na kojem je ovaj račun.',
  'Group calls ring on the phone that holds this account, for now. Call from there.':
    'Grupni pozivi zasad zvone na telefonu na kojem je ovaj račun. Pozovite odande.',
  Link: 'Poveži',
  Devices: 'Uređaji',
  'Linked {when}.': 'Povezan {when}.',
  'Waiting for They match to be tapped on it.': 'Čeka se da se na njemu dodirne „Podudaraju se“.',
  'Bring over': 'Prenesi',
  'Bring over messages again': 'Ponovo prenesi poruke',
  'Signed in as {name}: this device has a token of its own there. Now tap Link to my phone.':
    'Prijavljeni ste kao {name}: ovaj uređaj tamo ima vlastiti token. Sada dodirnite „Poveži s mojim telefonom“.',
  'Link a computer to this phone': 'Poveži računar s ovim telefonom',
  "On the computer, open Settings → Data and devices → Linked devices → Link to my phone. Then scan its code with this phone's camera, or copy it there and paste it here.":
    'Na računaru otvorite „Postavke → Podaci i uređaji → Povezani uređaji → Poveži s mojim telefonom“. Zatim skenirajte njegov kod kamerom ovog telefona ili ga tamo kopirajte i zalijepite ovdje.',
  "On the computer, open the same hidden chats with their PIN, then Linked devices → Link to my phone in them. Then scan its code with this phone's camera while these hidden chats are open, or copy it there and paste it here.":
    'Na računaru otvorite iste skrivene razgovore njihovim PIN-om, pa u njima „Povezani uređaji → Poveži s mojim telefonom“. Zatim skenirajte njegov kod kamerom ovog telefona dok su ovi skriveni razgovori otvoreni, ili ga tamo kopirajte i zalijepite ovdje.',
  'Code from the computer': 'Kod s računara',
  Next: 'Dalje',
  'Link to my phone': 'Poveži s mojim telefonom',
  'The phone read the code. Does it show this one too?': 'Telefon je pročitao kod. Prikazuje li i on ovaj isti?',
  'They match': 'Podudaraju se',
  'They differ': 'Razlikuju se',
  'On the phone that holds the account, scan this code with the camera, or paste it in Settings → Data and devices → Linked devices. This space must have no chats of its own.':
    'Na telefonu na kojem je račun skenirajte ovaj kod kamerom ili ga zalijepite u „Postavke → Podaci i uređaji → Povezani uređaji“. Ovaj prostor ne smije imati vlastite razgovore.',
  'On the phone that holds the account, open the same hidden chats with their PIN, then scan this code with the camera, or paste it in Linked devices in them. These hidden chats must have no chats of their own.':
    'Na telefonu na kojem je račun otvorite iste skrivene razgovore njihovim PIN-om, pa skenirajte ovaj kod kamerom, ili ga zalijepite u njihove „Povezani uređaji“. Ovi skriveni razgovori ne smiju imati vlastite razgovore.',
  'Copy the code': 'Kopiraj kod',
  'Share the code': 'Podijeli kod',
  'Waiting for the phone. The code works for half an hour.': 'Čeka se telefon. Kod vrijedi pola sata.',
  'Use this when this device is the computer: its chats become those of the phone that holds the account.':
    'Koristite ovo kad je ovaj uređaj računar: njegovi razgovori postaju razgovori telefona na kojem je račun.',
  'Use this when this device is the computer: these hidden chats become those of the same hidden chats on the phone that holds the account.':
    'Koristite ovo kad je ovaj uređaj računar: ovi skriveni razgovori postaju isti skriveni razgovori telefona na kojem je račun.',
  'The phone answers on a queue of this device on a server: the one the phone uses, or any other. If the server asks for a token, sign in when it offers that, or type one.':
    'Telefon odgovara na redu ovog uređaja na serveru: onom koji telefon koristi ili bilo kojem drugom. Ako server traži token, prijavite se kad to ponudi ili upišite jedan.',
  'Name of this device': 'Naziv ovog uređaja',
  'Tap Link to my phone, and a QR code for the phone shows here.': 'Dodirnite „Poveži s mojim telefonom“ i ovdje se prikazuje QR kod za telefon.',
  'Send the accounts to {name}': 'Pošalji račune uređaju {name}',
  "This space's Matrix, XMPP and Nostr accounts go to it, end-to-end encrypted, and it signs in to each as a new device. Once unlinked, it signs out of them.":
    'Matrix, XMPP i Nostr računi ovog prostora idu na njega, šifrirano s kraja na kraj, a on se prijavljuje na svaki kao novi uređaj. Kad se odvoji, odjavljuje se s njih.',
  "These hidden chats' own Matrix, XMPP and Nostr accounts go to it, end-to-end encrypted, into the same hidden chats there, and it signs in to each as a new device. Once unlinked, it signs out of them.":
    'Vlastiti Matrix, XMPP i Nostr računi ovih skrivenih razgovora idu na njega, šifrirani s kraja na kraj, u iste skrivene razgovore tamo, i on se na svaki prijavljuje kao novi uređaj. Kad se odveže, odjavljuje se s njih.',
  'Sent to {name}: {accounts}.': 'Poslano uređaju {name}: {accounts}.',
  'Nothing went: this space has no Matrix, XMPP or Nostr account, or too much waits for that device already.':
    'Ništa nije poslano: ovaj prostor nema Matrix, XMPP ni Nostr račun, ili za taj uređaj već čeka previše.',
  'Nothing went: these hidden chats have no Matrix, XMPP or Nostr account of their own, or too much waits for that device already.':
    'Ništa nije poslano: ovi skriveni razgovori nemaju vlastiti Matrix, XMPP ili Nostr račun, ili za taj uređaj već čeka previše.',
  'Accounts from the phone': 'Računi s telefona',
  'Matrix: {id}, signed in here as a new device.': 'Matrix: {id}, prijavljen ovdje kao novi uređaj.',
  'Matrix: sign in to {id} here once, with its password. Its keys come from the phone, so no Security Key or check by emoji is needed.':
    'Matrix: prijavite se ovdje jednom na {id}, njegovom lozinkom. Njegovi ključevi dolaze s telefona, pa nisu potrebni ni sigurnosni ključ ni provjera emojijima.',
  'Sign in to Matrix': 'Prijavite se na Matrix',
  'XMPP: {id}, signed in here as a new device.': 'XMPP: {id}, prijavljen ovdje kao novi uređaj.',
  'Nostr: the key of the Nostr chats is here too.': 'Nostr: ključ Nostr razgovora je i ovdje.',
  'Not brought over yet: {accounts}. Tried again each time this space opens.':
    'Još nije preneseno: {accounts}. Pokušava se ponovo svaki put kad se ovaj prostor otvori.',
  'Not brought over yet: {accounts}. Tried again each time these hidden chats open.':
    'Još nije preneseno: {accounts}. Pokušava se ponovo svaki put kad se ovi skriveni razgovori otvore.',
  'Once this device is unlinked, it signs out of the accounts it brought over.':
    'Kad se ovaj uređaj odvoji, odjavljuje se s računa koje je prenio s telefona.',
  'Send the accounts': 'Pošalji račune',
  "The groups come back to this phone once the device that holds them hears it.": "Grupe se vraćaju na ovaj telefon čim to sazna uređaj na kojem su.",
  "The groups go to {name} once it hears it.": "Grupe idu na {name} čim to sazna.",
  "Groups stay on": "Grupe ostaju na",
  "Moving: both devices have to be on.": "Premještaju se: oba uređaja moraju biti uključena.",
  "The keys of the groups are on one device at a time, never copied. There, groups work with the phone off; the other devices write in them through it, so it has to be on. Moving them needs both on, and the server. Public groups stay on the phone.": "Ključevi grupa su na samo jednom uređaju odjednom, nikad kopirani. Tamo grupe rade i kad je telefon isključen; ostali uređaji pišu u njima preko njega, pa mora biti uključen. Za premještanje oba moraju biti uključena, i server. Javne grupe ostaju na telefonu.",
  "The groups are held here": "Grupe su ovdje",
  "Groups work on this device with the phone off, and you can make new ones here. The phone and the other devices write in them through this one, so it has to be on.": "Grupe rade na ovom uređaju i kad je telefon isključen, i ovdje možeš praviti nove. Telefon i ostali uređaji pišu u njima preko ovoga, pa mora biti uključen.",
  "The groups are held on this device. On the phone, move them back to it first, under Groups stay on.": "Grupe su na ovom uređaju. Na telefonu ih prvo vrati na njega, pod Grupe ostaju na.",
  "The groups are held on {name}. Move them back to this phone first, under Groups stay on.": "Grupe su na {name}. Prvo ih vrati na ovaj telefon, pod Grupe ostaju na.",
  "That device is no longer linked.": "Taj uređaj više nije povezan.",
  "The groups go to the other device through the server. Type its address in Server first.": "Grupe idu na drugi uređaj preko servera. Prvo upiši njegovu adresu pod Server.",
  "Unlink all the same?": "Ipak odvojiti?",
  "Unlinked now, the groups go from this device, and the phone shows each as left.": "Nakon odvajanja, grupe odlaze s ovog uređaja, a telefon svaku prikazuje kao napuštenu.",
  "Unlinked now, this phone shows each of the groups as left, unless they are still on their way to it: those stay here. Do it if the device is lost.": "Nakon odvajanja, ovaj telefon svaku grupu prikazuje kao napuštenu, osim onih koje su još na putu do njega: one ostaju ovdje. Učini to ako je uređaj izgubljen.",
  "A device whose Erevos is older cannot hold them: update it there first.": "Uređaj sa starijim Erevosom ne može ih držati: prvo ga ondje ažuriraj.",
  "{name} has an older Erevos: update it there first.": "{name} ima stariji Erevos: prvo ga ondje ažuriraj.",
  "The other device could not take the groups: they stay here.": "Drugi uređaj nije mogao preuzeti grupe: ostaju ovdje.",

  // Linking with the short code (components/quick-link.tsx, lib/link-nostr.ts).
  'Inside hidden chats, link with the code Link to my phone shows inside the same hidden chats on the computer.':
    'Unutar skrivenih razgovora poveži kodom koji „Poveži s mojim telefonom“ prikazuje unutar istih skrivenih razgovora na računaru.',
  '{why} Link this way instead: sign in to the server below, then tap Link to my phone.':
    '{why} Poveži drugačije: prijavi se na server ispod, pa dodirni „Poveži s mojim telefonom“.',
  'Link another way':
    'Poveži drugačije',
  'The phone that answered is not the one that read the code. Make a new code, and link again.':
    'Telefon koji je odgovorio nije onaj koji je pročitao kod. Napravi novi kod i poveži ponovo.',
  'The phone answered, but this computer could not use its server: {error}':
    'Telefon je odgovorio, ali ovaj računar nije mogao koristiti njegov server: {error}',
  'The phone answered. Setting up this computer…':
    'Telefon je odgovorio. Podešava se ovaj računar…',
  'Linking with the phone…':
    'Povezivanje s telefonom…',
  'Keep both open for a moment. Nothing has to be typed or compared.':
    'Ostavi oba otvorena još malo. Ništa se ne mora ukucavati ni upoređivati.',
  'Scan this with the phone that holds the account, then tap Link on the phone. Nothing else.':
    'Skeniraj ovo telefonom koji ima nalog, pa dodirni „Poveži“ na telefonu. Ništa više.',
  'Making the code…':
    'Pravi se kod…',
  'The phone sends this computer what it needs through Nostr, end-to-end encrypted. The code works for half an hour.':
    'Telefon šalje ovom računaru ono što mu treba preko Nostra, šifrovano od kraja do kraja. Kod važi pola sata.',
  'The computer did not answer. On it, tap Link another way and sign in to the server there, then scan its code again.':
    'Računar nije odgovorio. Na njemu dodirni „Poveži drugačije“, tamo se prijavi na server i ponovo skeniraj njegov kod.',
  'Linked to {name}. The chats go to it now.':
    'Povezano s uređajem {name}. Razgovori sada idu tamo.',
  'Link {name} to this phone?':
    'Poveži {name} s ovim telefonom?',
  'Link only a computer of yours, whose code you scanned just now. It gets the chats of this space and the messages chosen below.':
    'Povezuj samo svoj računar, čiji si kod upravo skenirao. Dobija razgovore ovog prostora i poruke izabrane ispod.',
  'Waiting for the computer…':
    'Čeka se računar…',
  'No Nostr server could be reached.':
    'Nijedan Nostr server nije bio dostupan.',
  'The Nostr server did not take it.':
    'Nostr server ga nije prihvatio.',
  'No Nostr server took it.':
    'Nijedan Nostr server ga nije prihvatio.',
  'Asked. On {name}, tap Link again: it links to this phone and keeps its chats.':
    'Zatraženo. Na uređaju {name} dodirnite „Ponovo poveži“: povezuje se s ovim telefonom i zadržava svoje razgovore.',
  'Let go of {name}':
    'Zaboravi {name}',
  'It is asked nothing from this phone. To link it later, link it as the first time.':
    'Ovaj telefon od njega više ništa ne traži. Da biste ga kasnije povezali, povežite ga kao prvi put.',
  'Let go':
    'Zaboravi',
  'Said yes. Once the phone hears it, this device is linked to it again.':
    'Pristali ste. Čim telefon to sazna, ovaj uređaj je ponovo povezan s njim.',
  '{name} asks to link again':
    '{name} traži ponovno povezivanje',
  'A backup of the phone was put back on {name}, which asked {when}. If you did that, link this device to it: it keeps its chats and gets what came since, and the phone before gets nothing more from it. If not, tap Not now: it stays linked as it is.':
    'Rezervna kopija telefona vraćena je na {name}, koji je to zatražio {when}. Ako ste to vi uradili, povežite ovaj uređaj s njim: zadržava svoje razgovore i dobija ono što je stiglo u međuvremenu, a prethodni telefon od njega više ništa ne dobija. Ako niste, dodirnite „Ne sada“: ostaje povezan kao što jeste.',
  'Waiting for {name}: it has to be on.':
    'Čeka se {name}: mora biti uključen.',
  'Link again':
    'Ponovo poveži',
  'From the backup':
    'Iz rezervne kopije',
  'These devices were linked to the phone this backup was made on. Ask only those that are still yours: each shows the ask, and links to this phone once Link again is tapped on it. It keeps its chats, and gets what came since.':
    'Ovi uređaji su bili povezani s telefonom na kojem je napravljena ova rezervna kopija. Zatražite samo od onih koji su još vaši: svaki prikazuje zahtjev i povezuje se s ovim telefonom čim se na njemu dodirne „Ponovo poveži“. Zadržava svoje razgovore i dobija ono što je stiglo u međuvremenu.',
  'It said yes. Linking…':
    'Pristao je. Povezuje se…',
  'Asked {when}. Waiting for Link again to be tapped on it.':
    'Zatraženo {when}. Čeka se da se na njemu dodirne „Ponovo poveži“.',
  'Linked there {when}.':
    'Tamo povezan {when}.',
  'Not asked yet.':
    'Još nije zatraženo.',
  'Ask to link again':
    'Zatraži ponovno povezivanje',
  'The phone no longer asks this device to link again.':
    'Telefon više ne traži od ovog uređaja ponovno povezivanje.',
  '{name} asks this device to link again, as a backup of the phone was put back there. If you did that, tap Link again in Linked devices.':
    '{name} traži od ovog uređaja ponovno povezivanje, jer je tamo vraćena rezervna kopija telefona. Ako ste to vi uradili, dodirnite „Ponovo poveži“ u „Povezani uređaji“.',
  'The phone this backup was made on had linked devices. In Linked devices, ask those that are yours to link again: each keeps its chats.':
    'Telefon na kojem je napravljena ova rezervna kopija imao je povezane uređaje. U „Povezani uređaji“ zatražite ponovno povezivanje od onih koji su vaši: svaki zadržava svoje razgovore.',
  "The Collection too": "I Kolekcija",
  "SMS too": "I SMS",
  "Your PIN, fingerprint, the phone’s permissions and LoRa stay on each device. Signal, Telegram, Messenger and Session keep their own rules.": "Tvoj PIN, otisak prsta, dozvole telefona i LoRa ostaju na svakom uređaju posebno. Signal, Telegram, Messenger i Session zadržavaju svoja pravila.",
  "{name} seems to be off": "{name} izgleda isključen",
  "Last heard from {last}. Contacts on this version of Erevos still write to you here, and you to them. Contacts on older versions, public groups and linking a new device wait until it is on.": "Posljednji put {last}. Kontakti s ovom verzijom Erevosa ti i dalje pišu ovdje, i ti njima. Kontakti sa starijim verzijama, javne grupe i povezivanje novog uređaja čekaju da se uključi.",
  "Your messages are here": "Tvoje poruke su ovdje",
  "Some older messages did not come": "Neke starije poruke nisu stigle",
  "{n} messages came from the phone. Others were lost on the way, and are still on the phone. To bring them, open there {devices} → this device → {security} → {advanced} → {again}, and choose «{all}». What is here already is not kept twice.": "Stiglo je {n} poruka s telefona. Druge su se izgubile na putu i još su na telefonu. Da ih doneseš, otvori tamo {devices} → ovaj uređaj → {security} → {advanced} → {again} i izaberi «{all}». Ono što je već ovdje ne čuva se dvaput.",
  "Bringing over your messages…": "Donosim tvoje poruke…",
  "{n} messages came from the phone. From now on everything comes here as it does there.": "Stiglo je {n} poruka s telefona. Od sada sve stiže ovdje kao i tamo.",
  "{n} so far. You can use Erevos meanwhile: what is new comes at once, the older messages follow.": "{n} do sada. U međuvremenu možeš koristiti Erevos: novo stiže odmah, starije poruke slijede.",
  "These hidden chats get a server queue of their own as you tap Link to my phone: nothing to set first.": "Ovi skriveni razgovori dobijaju svoj red na serveru kad dodirneš Poveži s mojim telefonom: ništa ne treba podešavati prije.",
  // A lost device (#137, lib/lost-device.ts, app/devices.tsx).
  "Holds the account": "Drži nalog",
  "Trusted": "Pouzdan",
  "Unlinked": "Odvezan",
  "Nothing new goes to it, and what it sends is not taken.": "Ništa novo mu više ne ide, a ono što pošalje se ne prima.",
  "Your contacts get the list of your devices without it.": "Tvoji kontakti dobijaju listu tvojih uređaja bez njega.",
  "When it goes online, it is told, and erases the account’s chats by itself.": "Kad izađe na internet, saznaje to i sam briše razgovore naloga.",
  "Until then, what it had stays on it, behind its own PIN. Kept offline, it stays.": "Do tada, ono što je imao ostaje na njemu, iza njegovog PIN-a. Ako ga drže van mreže, ostaje.",
  "If its PIN was easy to guess, change the passwords of the accounts it was signed in to.": "Ako se njegov PIN lako pogađa, promijeni lozinke naloga u koje je bio prijavljen.",
  "Contacts on this version of Erevos still write to you here, and you to them.": "Kontakti s ovom verzijom Erevosa ti i dalje pišu ovdje, i ti njima.",
  "From here you cannot unlink other devices. Only the phone can, or a new phone with your backup.": "Odavde ne možeš odvezati druge uređaje. To može samo telefon, ili novi telefon s tvojom rezervnom kopijom.",
  "Contacts on older versions, public groups and linking a new device wait for the phone.": "Kontakti sa starijim verzijama, javne grupe i povezivanje novog uređaja čekaju telefon.",
  "The lost phone keeps the account’s keys behind its own PIN: Erevos cannot take them back from it.": "Izgubljeni telefon čuva ključeve naloga iza svog PIN-a: Erevos mu ih ne može oduzeti.",
  "On a new phone, install Erevos and put back your backup.": "Na novom telefonu instaliraj Erevos i vrati svoju rezervnu kopiju.",
  "In Linked devices there, ask to link again only the devices you have in your hands. Let go of the others.": "Tamo, u Povezanim uređajima, traži ponovno povezivanje samo od uređaja koje imaš u rukama. Ostale pusti.",
  "Once this computer is linked to the new phone, it takes nothing more from the lost one.": "Čim se ovaj računar poveže s novim telefonom, više ništa ne prima od izgubljenog.",
  "I lost a device": "Izgubio sam uređaj",
  "What was lost?": "Šta je izgubljeno?",
  "A computer or tablet": "Računar ili tablet",
  "You unlink it from here, now.": "Odvežeš ga odavde, sada.",
  "My phone": "Moj telefon",
  "What happens, and what you do from another device.": "Šta se dešava, i šta radiš s drugog uređaja.",
  "Which one?": "Koji?",
  "Happens at once": "Dešava se odmah",
  "Does not happen": "Ne dešava se",
  "Unlink now": "Odveži sada",
  "Unlinked {when}. It gets nothing new.": "Odvezan {when}. Ne dobija ništa novo.",
  "I lost my phone": "Izgubio sam telefon",
  "What you do": "Šta radiš",
  "This phone holds the account. If you lose it, open Linked devices on a linked computer and tap I lost my phone. Then:": "Ovaj telefon drži nalog. Ako ga izgubiš, otvori Povezane uređaje na povezanom računaru i dodirni Izgubio sam telefon. Zatim:",
  "Hidden chats link on their own, from inside them, with their own PIN: they do not show here. The PIN, fingerprint, permissions and LoRa stay on each device.": "Skriveni razgovori se povezuju zasebno, iznutra, svojim PIN-om: ovdje se ne prikazuju. PIN, otisak prsta, dozvole i LoRa ostaju na svakom uređaju.",
  // Quick link checked by eye (#140, components/quick-link.tsx).
  "Check with a safety code": "Provjeri sigurnosnim kodom",
  "Both screens show a code, and the computer is linked only once you tap They match on it. It makes sure this is your own computer, not another that photographed its code.": "Oba ekrana pokazuju kod, a računar se povezuje tek kad na njemu dodirnete „Podudaraju se“. Tako ste sigurni da je to vaš računar, a ne neki drugi koji je fotografisao njegov kod.",
  "Keep both open for a moment: a code to compare comes on both screens.": "Držite oba otvorena trenutak: na oba ekrana stiže kod za poređenje.",
  "Only on each phone: the PIN, fingerprint, permissions, LoRa and the contacts you verified in person. Never copied.": "Samo na svakom telefonu: PIN, otisak prsta, dozvole, LoRa i kontakti koje ste proverili uživo. Nikad se ne kopiraju.",
  "Waiting for the phone to confirm": "Čeka potvrdu telefona",
  "Matrix needs signing in here": "Matrix traži prijavu ovde",
  "Not brought over yet: {accounts}": "Još nisu preneseni: {accounts}",
  "Matrix, XMPP and Nostr from the phone; Telegram, Signal, Messenger and Session sign in here": "Matrix, XMPP i Nostr s telefona; Telegram, Signal, Messenger i Session se prijavljuju ovde",
  "My devices": "Moji uređaji",
  "Your chats, the same on phone and computer. The account stays on the phone {name}.": "Vaši razgovori, isti na telefonu i računaru. Nalog ostaje na telefonu {name}.",
  "What is the same on this device": "Šta je isto na ovom uređaju",
  "Language, look and Last seen.": "Jezik, izgled i „Posljednji put viđen”.",
  "The phone": "Telefon",
  "Holds the account · last heard {last}": "Drži nalog · posljednji put {last}",
  "Link a new device": "Poveži novi uređaj",
  "On the computer, open the same hidden chats, then Link to my phone in them.": "Na računaru otvorite iste skrivene razgovore i u njima dodirnite Poveži s mojim telefonom.",
  "On the computer, open Erevos and tap Link to my phone.": "Na računaru otvorite Erevos i dodirnite Poveži s mojim telefonom.",
  "Scan its code with this phone, or copy it there and paste it here.": "Skenirajte njegov kod ovim telefonom, ili ga tamo kopirajte i ovde nalepite.",
  "Compare the numbers: link only if the computer shows the same.": "Uporedite brojeve: povežite samo ako računar pokazuje iste.",
  "Once you tap Link, {name} shows this code. Link only if it shows the same:": "Čim dodirnete Poveži, {name} pokazuje ovaj kod. Povežite samo ako pokazuje isti:",
  "What goes to the computer": "Šta ide na računar",
  "Security and advanced": "Sigurnost i napredno",
  "Advanced options": "Napredne opcije",
  "Linked {when} · open now": "Povezan {when} · sada otvoren",
  "Linked {when} · last open {last}": "Povezan {when} · posljednji put otvoren {last}",
  "Not everything came": "Nije sve stiglo",
  "{what}. Everything else is the same, and you can use it as usual.": "{what}. Sve ostalo je isto, i možete ga koristiti kao i obično.",
  "For all linked devices.": "Za sve povezane uređaje.",
  "It says what it has once it is open. An Erevos older than this one never says, so it shows only what went.": "Kaže šta ima čim se otvori. Erevos stariji od ovoga to nikad ne kaže, pa se vidi samo šta je poslato.",
  "These hidden chats on a computer or in a browser, linked on their own. Nothing of it shows in the space, nor goes to its linked devices.": "Ovi skriveni razgovori na računaru ili u pregledaču, povezani zasebno. Ništa od njih se ne vidi u prostoru, niti ide na njegove povezane uređaje.",
  "Your chats, the same on phone and computer. The account stays on the phone.": "Vaši razgovori, isti na telefonu i računaru. Nalog ostaje na telefonu.",
  "Your chats, the same on phone and computer. The account stays on this phone.": "Vaši razgovori, isti na telefonu i računaru. Nalog ostaje na ovom telefonu.",
  "Not linked yet": "Još nije povezan",
  "Same as here at {time}": "Isto kao ovde u {time}",
  "Open now": "Sada otvoren",
  "Closed since {when}": "Zatvoren od {when}",
  "Coming · {n} so far": "Stižu · {n} do sada",
  "The same · {time}": "Isti · {time}",
  "Not sent to this device": "Ne idu na ovaj uređaj",
  "Chats and groups": "Razgovori i grupe",
  "Photos and files": "Fotografije i fajlovi",
  "Network accounts": "Nalozi mreža",
  "Accounts": "Nalozi",
  "Waits for the link": "Čekaju povezivanje",
  "Behind since {time}: it gets what is new once it is on": "Zaostaje od {time}: dobiće novo čim se uključi",
  "Waiting for the server": "Čekaju server",
  "Sent, not confirmed yet": "Poslato, još nije potvrđeno",
  "Matrix, XMPP and Nostr go from here; Telegram, Signal, Messenger and Session sign in on the device itself": "Matrix, XMPP i Nostr idu odavde; Telegram, Signal, Messenger i Session se prijavljuju na samom uređaju",
  "Linking…": "Povezuje se…",
  "Missing: {what}": "Nedostaje: {what}",
  "Bringing over…": "Stižu…",
  "All the same": "Sve isto",
  "Closed since {time}": "Zatvoren od {time}",
  "It gets what is new once it opens": "Dobija novo čim se otvori",
  "Not confirmed yet": "Još nije potvrđeno",
  "{n} waits for it to take it": "{n} čeka da ga preuzme",
  "{n} wait for it to take them": "{n} čeka da ga preuzme | {n} čekaju da ih preuzme | {n} čeka da ih preuzme",
  "Your password, to link":
    "Vaša lozinka, za povezivanje",
  "That is not the password of this space. Nothing was linked.":
    "To nije lozinka ovog prostora. Ništa nije povezano.",
  "Linking gives the other device this space’s chats, and all that comes from now on. Link only a computer of your own, on which you opened Erevos yourself just now. Nobody needs this from you: not to join a group, not to help you.":
    "Povezivanje daje drugom uređaju razgovore ovog prostora i sve što stigne od sada. Povežite samo svoj računar, na kojem ste upravo sami otvorili Erevos. Ovo od vas nikome ne treba: ni da uđete u grupu, ni da vam pomogne.",
  "Erevos could not read whether it has a password lock, so nothing was linked. Close Erevos, open it and try again.":
    "Erevos nije mogao pročitati ima li zaključavanje lozinkom, pa ništa nije povezano. Zatvorite Erevos, otvorite ga i pokušajte ponovo.",
  "This space’s Matrix, XMPP and Nostr accounts go to it too, always, and it signs in to them.":
    "Uvijek mu idu i Matrix, XMPP i Nostr računi ovog prostora, i on se na njih prijavljuje.",
};
