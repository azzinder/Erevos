// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Serbo-Croatian of "last seen" (lib/last-seen.ts): the chat's header and details (app/chat.tsx), and its
// part of Settings → Privacy and security (app/security.tsx, lib/settings.ts) (i18n/sh/index.ts).
export const lastSeen: Record<string, string> = {
  'last seen today at {time}': 'posljednji put viđen danas u {time}',
  'last seen yesterday at {time}': 'posljednji put viđen jučer u {time}',
  'last seen {date} at {time}': 'posljednji put viđen {date} u {time}',
  'Last seen': 'Posljednji put viđen',
  'Who sees when you last had Erevos open: off in a new space, until you turn it on':
    'Ko vidi kad ste posljednji put imali otvoren Erevos: isključeno u novom prostoru, dok ne uključite',
  'Your contacts see the exact time you last had Erevos open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. In all chats of this space; hidden chats have their own switch.':
    'Vaši kontakti vide tačno vrijeme kad ste posljednji put imali otvoren Erevos, a vi vidite njihovo. Ide šifrirano s kraja na kraj samo njima, nikad serveru. U svim razgovorima ovog prostora; skriveni razgovori imaju vlastiti prekidač.',
  'Your contacts here see the exact time you last had these hidden chats open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. Only in these hidden chats, with a time of their own: the space’s chats have their own switch.':
    'Vaši kontakti ovdje vide tačno vrijeme kad ste posljednji put imali otvorene ove skrivene razgovore, a vi vidite njihovo. Ide šifrirano s kraja na kraj samo njima, nikad serveru. Samo u ovim skrivenim razgovorima, s vlastitim vremenom: razgovori prostora imaju vlastiti prekidač.',
  'No one here sees when you last had these hidden chats open, and you see no one’s here either. Those who saw it lose it with your next message.':
    'Niko ovdje ne vidi kad ste posljednji put imali otvorene ove skrivene razgovore, a ni vi ne vidite ničije ovdje. Oni koji su ga vidjeli gube ga s vašom sljedećom porukom.',
  'No one sees when you last had Erevos open, and you see no one’s either. Those who saw it lose it with your next message.':
    'Niko ne vidi kad ste posljednji put imali otvoren Erevos, a ni vi ne vidite ničije. Oni koji su ga vidjeli gube ga s vašom sljedećom porukom.',
  'On: your contacts see the exact time you last had Erevos open, and you see theirs.':
    'Uključeno: vaši kontakti vide tačno vrijeme kad ste posljednji put imali otvoren Erevos, a vi vidite njihovo.',
  'Off: no one sees when you last had Erevos open, and you see no one’s either.':
    'Isključeno: niko ne vidi kad ste posljednji put imali otvoren Erevos, a ni vi ne vidite ničije.',
  'It goes end-to-end encrypted, inside what goes to your contacts anyway, never to the server. Only for the chats of this space: hidden chats have their own switch, in a chat’s details there. Whether you are online now has its own switch in each chat: Appear offline.':
    'Ide šifrirano s kraja na kraj, unutar onoga što ionako ide vašim kontaktima, nikad serveru. Samo za razgovore ovog prostora: skriveni razgovori imaju vlastiti prekidač, u detaljima razgovora tamo. Jeste li sada na mreži ima vlastiti prekidač u svakom razgovoru: Prikazuj me kao da nisam na mreži.',
  // Matrix and XMPP contacts online, as their servers say (lib/net-presence.ts), and our own on Matrix (components/say-typing.tsx).
  "Away":
    "Odsutan",
  "Do not disturb":
    "Ne ometaj",
  "Say when I am online":
    "Reci kad sam na mreži",
  "The others see when you are online, and when you last were. It goes through the {server} server not encrypted, so the server learns it too.":
    "Drugi vide kad ste na mreži i kad ste bili posljednji put. Ide preko {server} servera nešifrirano, pa to saznaje i server.",
  "The others do not see when you are online. You still see it of those whose server says it.":
    "Drugi ne vide kad ste na mreži. Vi to i dalje vidite kod onih čiji server to kaže.",
  "Say when I open and close Erevos":
    "Javi kad otvorim i zatvorim Erevos",
  "As Erevos opens, the contacts you talked with in the last 30 days, who show their own time too, are told so at once, each after a random wait of up to a minute, at most every 15 minutes. As it closes, those told while it was open, and those whose wait had not ended yet, are told when it closed. The server sees that something goes to them then, so it can tell when you open and close Erevos.":
    "Čim se Erevos otvori, kontakti s kojima si razgovarao u zadnjih 30 dana, a koji i sami pokazuju svoje vrijeme, saznaju to odmah, svaki nakon nasumičnog čekanja do jedne minute, najviše svakih 15 minuta. Kad se zatvori, oni kojima je javljeno dok je bio otvoren, i oni čije čekanje još nije isteklo, saznaju kada se zatvorio. Server vidi da im tada nešto ide, pa može znati kada otvaraš i zatvaraš Erevos.",
  "Your time goes only with what goes to your contacts anyway: a message, a mark that theirs came or was read, or an answer while they have your chat open. The server learns nothing new.":
    "Tvoje vrijeme ide samo s onim što ionako ide tvojim kontaktima: s porukom, s oznakom da su njihove stigle ili pročitane, ili s odgovorom dok imaju otvoren vaš razgovor. Server ne saznaje ništa novo.",
  "Contacts who show online see “typing…” while you write to them, in their chat and in groups. In SPEED it goes straight from your phone to theirs once a link between them is open, so the server never sees when you write, and each phone sees the other’s internet address, as in a call. Otherwise it goes end-to-end encrypted through the server. In all chats and groups of this space.":
    "Kontakti koji su na mreži vide „piše…“ dok Vi njima pišete, u Vašem razgovoru i u grupama. U SPEED-u ide direktno s Vašeg telefona na njihov čim se otvori veza između njih, tako da server nikada ne vidi kada pišete, a svaki telefon vidi internet adresu drugog, kao u pozivu. Inače ide šifrovano s kraja na kraj preko servera. U svim razgovorima i grupama ovog prostora.",
  "No one sees when you write, in the chats and groups of this space. You still see when they write.":
    "Niko ne vidi kada pišete, u razgovorima i grupama ovog prostora. Vi i dalje vidite kada oni pišu.",
  // Whether a contact's phone takes this chat's messages (#227, lib/phone-takes.ts, components/phone-takes.tsx).
  "today at {time}":
    "danas u {time}",
  "yesterday at {time}":
    "jučer u {time}",
  "{date} at {time}":
    "{date} u {time}",
  "Yes · took a message {when} with Erevos closed":
    "Da · preuzeo je poruku {when} dok je Erevos bio zatvoren",
  "Not since {when}":
    "Ne · posljednji znak {when}",
  "Does not show":
    "Ne prikazuje se",
  "Nothing seen yet":
    "Još se nije vidjelo",
  "No sign from it since {when}. See why.":
    "Posljednji znak {when}. Pogledajte zašto.",
  "No sign from it yet. See why.":
    "Još nema znaka. Pogledajte zašto.",
  "Tap to see why.":
    "Dodirnite da vidite zašto.",
  "Their phone does not seem to have taken them yet":
    "Čini se da ih telefon kontakta još nije preuzeo",
  "Why have they not arrived yet?":
    "Zašto još nisu stigle?",
  "This is what your phone knows. The server was not asked, and nothing was sent to your contact.":
    "Ovo zna vaš telefon. Server nije pitan i kontaktu ništa nije poslano.",
  "No word yet that your messages came":
    "Još nema znaka da su vaše poruke stigle",
  "The server has had them since {when}, encrypted, and keeps them until their phone takes them. A phone that appears offline takes them without saying so.":
    "Server ih ima od {when}, šifrirane, i čuva ih dok ih telefon kontakta ne preuzme. Telefon koji se prikazuje kao offline preuzima ih a da to ne javi.",
  "Last sign from their phone: {when}":
    "Posljednji znak s telefona kontakta: {when}",
  "Their phone has given no sign yet":
    "Telefon kontakta još nije dao nikakav znak",
  "Their Erevos was last open {when}.":
    "Njegov Erevos je posljednji put bio otvoren {when}.",
  "In the background it has taken messages before":
    "U pozadini je već preuzimao poruke",
  "It last took one with Erevos closed {when}.":
    "Posljednji put, dok je Erevos bio zatvoren, {when}.",
  "In the background it does not seem to take messages":
    "Čini se da u pozadini ne preuzima poruke",
  "It has not been seen taking a message with Erevos closed yet.":
    "Još nije viđeno da preuzima poruku dok je Erevos zatvoren.",
  "Whether it takes messages in the background does not show":
    "Ne prikazuje se preuzima li poruke u pozadini",
  "One of you has Last seen off, or they appear offline. It stays hidden.":
    "Jedno od vas ima isključeno „Posljednji put viđen“, ili se kontakt prikazuje kao da nije na mreži. Ostaje skriveno.",
  "Usually it is one of these: the phone is off or has no internet, Android stopped Erevos in the background, or they chose to appear offline, and then their phone does not say that messages came. They arrive as soon as it connects.":
    "Obično je jedno od ovoga: telefon je isključen ili nema internet, Android je zaustavio Erevos u pozadini, ili je kontakt odabrao da se prikazuje kao da nije na mreži, pa njegov telefon tada ne javlja da su poruke stigle. Stižu čim se poveže.",
  "On their phone this is set under Settings → Notifications → In the background.":
    "Na njegovom telefonu to se podešava u Postavke → Obavijesti → U pozadini.",
  "Takes messages in the background":
    "Prima u pozadini",
  "Your phone works this out by itself, from the marks that messages came, which come anyway. Nothing new is sent, to them or to the server. It shows only while both of you have Last seen on.":
    "Vaš telefon to sam zaključuje, iz oznaka da su poruke stigle, koje ionako dolaze. Ništa novo se ne šalje, ni kontaktu ni serveru. Prikazuje se samo dok oboje imate uključeno „Posljednji put viđen“.",
  "Their phone":
    "Telefon kontakta",
  "Delivery check code":
    "Kod za provjeru isporuke",
  "If your messages reach the server but come late, give this code to whoever runs the server: they see how this chat’s messages wait there and when their phone last asked, even if they hide when they were last seen, never what you wrote. They will know the code came from you.":
    "Ako tvoje poruke stignu do servera, ali kasne, daj ovaj kod onome ko vodi server: vidi kako poruke ovog razgovora tamo čekaju i kada je telefon tvog kontakta posljednji put pitao, čak i ako kontakt krije kada je zadnji put bio na mreži, nikad šta si napisao. Znaće da je kod od tebe.",
};
