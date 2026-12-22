// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Serbo-Croatian of checking contacts in person, introducing contacts and where a contact can be reached (app/chat.tsx, lib/verify-code.ts) (i18n/sh/index.ts).
export const contactTrust: Record<string, string> = {
  "Checked in person": "Provjereno uživo",
  "Checked in person on {day}, by the code on their phone, with the post-quantum keys too.": "Provjereno uživo {day}, kodom s telefona te osobe, i s post-kvantnim ključevima.",
  "Checked in person on {day}, by the code on their phone.": "Provjereno uživo {day}, kodom s telefona te osobe.",
  "Not checked in person yet.": "Još nije provjereno uživo.",
  "Or check it with codes, side by side: take a photo of the code on their phone, and let them take one of this. Each phone marks the other once it matches; nothing is sent.": "Ili provjerite kodovima, jedan pored drugog: fotografirajte kod na telefonu te osobe i neka ona fotografira kod na ovom. Svaki telefon označi drugi čim se podudare; ništa se ne šalje.",
  "Take a photo of their code": "Fotografirajte njihov kod",
  "Choose a photo of their code": "Odaberite fotografiju njihovog koda",
  "Take the mark off": "Uklonite oznaku",
  "It matches: no one is in between. Now let them take a photo of the code on this phone, so their phone checks you too.": "Podudara se: niko nije između. Sada neka ta osoba fotografira kod na ovom telefonu, da i njen telefon provjeri vas.",
  "That is the code this phone shows. Take a photo of the code on their phone.": "To je kod koji prikazuje ovaj telefon. Fotografirajte kod na telefonu te osobe.",
  "It does not match. Someone may be in between, or it is the code of another chat. Compare the safety numbers, and ask them.": "Ne podudara se. Možda je neko između, ili je to kod drugog razgovora. Uporedite sigurnosne brojeve i pitajte tu osobu.",
  "That code is from a newer Erevos. Update Erevos, then take the photo again.": "Taj kod je iz novijeg Erevosa. Ažurirajte Erevos, pa ga ponovo fotografirajte.",
  "That QR code is not a code to check a contact by.": "Taj QR kod nije kod za provjeru kontakta.",
  "Another home server ({n})": "Još jedan kućni server ({n})",
  "Each home server is a different one.": "Svaki kućni server je drugi.",
  "Add another home server": "Dodajte još jedan kućni server",
  "With more than one, contacts try them in this order, and Erevos takes what comes on each. Each one more makes your contact link a little longer, and its QR code a little denser.": "S više njih, kontakti ih probaju ovim redom, a Erevos preuzima ono što stigne na svaki. Svaki dodatni čini vaš link za kontakt malo dužim, a njegov QR kod malo gušćim.",
  "Choose two of your contacts.": "Izaberite dva svoja kontakta.",
  "Give both a name first: each sees the name you gave the other.": "Prvo dajte ime obojici: svako vidi ime koje ste dali drugome.",
  "I would like you to meet {name}. If you both say yes, Erevos makes you contacts.": "Želio bih da upoznate osobu {name}. Ako oboje kažete da, Erevos vas čini kontaktima.",
  "That introduction is no longer open.": "To upoznavanje više nije otvoreno.",
  "Your contact link is not ready yet: you need a server, or to try again in a moment.": "Vaš link za kontakt još nije spreman: treba vam server, ili pokušajte ponovo za trenutak.",
  "That introduction gave no contact link.": "To upoznavanje nije dalo link za kontakt.",
  "{name} is now a contact, introduced by {by}. Compare the safety number with theirs.": "{name} je sada kontakt, preko osobe {by}. Uporedite sigurnosni broj s njihovim.",
  "Asked both. If both say yes, they become contacts.": "Oboje su pitani. Ako oboje kažu da, postaju kontakti.",
  "Said yes. If the other says yes too, you become contacts.": "Rekli ste da. Ako i druga osoba kaže da, postajete kontakti.",
  "Said no. The other one is not told.": "Rekli ste ne. Druga osoba to ne saznaje.",
  "Introduce to a contact": "Upoznajte s kontaktom",
  "Choose whom to introduce them to. Each is asked in your chat with them, and sees the name you gave the other; they become contacts only if both say yes. Neither learns whether the other said no.": "Izaberite koga da im predstavite. Svako se pita u vašem razgovoru s njim i vidi ime koje ste dali drugome; postaju kontakti samo ako oboje kažu da. Niko ne saznaje je li drugi rekao ne.",
  "Ask both": "Pitajte oboje",
  "{a} and {b}: both said yes.": "{a} i {b}: oboje su rekli da.",
  "{a} and {b}: one said no.": "{a} i {b}: jedno je reklo ne.",
  "{a} and {b}: waiting for their answers.": "{a} i {b}: čeka se njihov odgovor.",
  "{by} would like you to meet {name}": "{by} želi da upoznate osobu {name}",
  "If you both say yes, you become contacts, and {name} is named as {by} named them. If you say no, {name} is not told.": "Ako oboje kažete da, postajete kontakti, a {name} dobija ime koje je dao/la {by}. Ako kažete ne, {name} to ne saznaje.",
  "Say yes": "Recite da",
  "Say no": "Recite ne",
  "Verified": "Provereno",
  "Added · not verified yet": "Dodato · još nije provereno",
  "What you write to each other is end-to-end encrypted. To be sure it is them, verify when you meet: in the chat, tap their name, then Safety number.": "Ono što pišete jedno drugom šifrovano je s kraja na kraj. Da budeš siguran ko je to, proverite kad se sretnete: u razgovoru dodirni ime, pa Sigurnosni broj.",
  "Verified in person, so it is surely them. What you write to each other is end-to-end encrypted.": "Provjereno uživo, dakle sigurno je ta osoba. Ono što pišete jedno drugom je šifrovano s kraja na kraj.",
  "Contact added and verified: you both saw the same pictures. Messages to it are end-to-end encrypted.": "Kontakt dodat i provjeren: oboje ste vidjeli iste slike. Poruke njemu su šifrovane s kraja na kraj.",
  "The other phone gives this name. The pictures are the proof.": "Ovo ime daje drugi telefon. Dokaz su slike.",
  "Their number was linked by an SMS invite. The number an SMS says it comes from can be faked: compare the code before you trust that this is them.":
    "Broj je povezan pozivnicom putem SMS-a. Broj s kojeg SMS kaže da dolazi može se lažirati: usporedi kod prije nego što povjeruješ da je to ta osoba.",
  "Did you take this photo yourself?":
    "Jesi li sam snimio ovu fotografiju?",
  "Choose only a photo you took yourself of the code on their phone’s screen. A picture of a code that someone sent you proves nothing: whoever is in between could have made it.":
    "Odaberi samo fotografiju koju si sam snimio s koda na zaslonu njihova telefona. Slika koda koju ti je netko poslao ne dokazuje ništa: tko je između vas mogao ju je napraviti.",
  "I took it myself":
    "Sam sam je snimio",
};
