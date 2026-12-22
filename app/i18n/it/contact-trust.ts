// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Italian of checking contacts in person, introducing contacts and where a contact can be reached (app/chat.tsx, lib/verify-code.ts) (i18n/it/index.ts).
export const contactTrust: Record<string, string> = {
  "Checked in person": "Verificato di persona",
  "Checked in person on {day}, by the code on their phone, with the post-quantum keys too.": "Verificato di persona il {day}, con il codice sul suo telefono, anche con le chiavi post-quantistiche.",
  "Checked in person on {day}, by the code on their phone.": "Verificato di persona il {day}, con il codice sul suo telefono.",
  "Not checked in person yet.": "Non ancora verificato di persona.",
  "Or check it with codes, side by side: take a photo of the code on their phone, and let them take one of this. Each phone marks the other once it matches; nothing is sent.": "Oppure verificalo con i codici, uno accanto all’altro: fotografa il codice sul suo telefono e lascia che fotografi quello di questo. Ogni telefono segna l’altro appena corrisponde; non viene inviato nulla.",
  "Take a photo of their code": "Fotografa il suo codice",
  "Choose a photo of their code": "Scegli una foto del suo codice",
  "Take the mark off": "Togli il segno",
  "It matches: no one is in between. Now let them take a photo of the code on this phone, so their phone checks you too.": "Corrisponde: nessuno è in mezzo. Ora lascia che fotografi il codice su questo telefono, così anche il suo telefono verifica te.",
  "That is the code this phone shows. Take a photo of the code on their phone.": "Questo è il codice che mostra questo telefono. Fotografa il codice sul suo telefono.",
  "It does not match. Someone may be in between, or it is the code of another chat. Compare the safety numbers, and ask them.": "Non corrisponde. Forse qualcuno è in mezzo, o è il codice di un’altra chat. Confrontate i codici di sicurezza e chiediglielo.",
  "That code is from a newer Erevos. Update Erevos, then take the photo again.": "Questo codice è di un Erevos più recente. Aggiorna Erevos, poi rifai la foto.",
  "That QR code is not a code to check a contact by.": "Questo codice QR non è un codice per verificare un contatto.",
  "Another home server ({n})": "Altro server di casa ({n})",
  "Each home server is a different one.": "Ogni server di casa è uno diverso.",
  "Add another home server": "Aggiungi un altro server di casa",
  "With more than one, contacts try them in this order, and Erevos takes what comes on each. Each one more makes your contact link a little longer, and its QR code a little denser.": "Con più di uno, i contatti li provano in quest’ordine, ed Erevos prende ciò che arriva su ciascuno. Ognuno in più rende il tuo link di contatto un po’ più lungo, e il suo codice QR un po’ più fitto.",
  "Choose two of your contacts.": "Scegli due dei tuoi contatti.",
  "Give both a name first: each sees the name you gave the other.": "Dai prima un nome a entrambi: ognuno vede il nome che hai dato all’altro.",
  "I would like you to meet {name}. If you both say yes, Erevos makes you contacts.": "Vorrei presentarti {name}. Se dite entrambi di sì, Erevos vi rende contatti.",
  "That introduction is no longer open.": "Questa presentazione non è più aperta.",
  "Your contact link is not ready yet: you need a server, or to try again in a moment.": "Il tuo link di contatto non è ancora pronto: ti serve un server, o riprova tra un momento.",
  "That introduction gave no contact link.": "Questa presentazione non ha dato alcun link di contatto.",
  "{name} is now a contact, introduced by {by}. Compare the safety number with theirs.": "{name} ora è un contatto, presentato da {by}. Confronta il codice di sicurezza con il suo.",
  "Asked both. If both say yes, they become contacts.": "Chiesto a entrambi. Se dicono entrambi di sì, diventano contatti.",
  "Said yes. If the other says yes too, you become contacts.": "Hai detto di sì. Se anche l’altro dice di sì, diventate contatti.",
  "Said no. The other one is not told.": "Hai detto di no. All’altro non viene detto.",
  "Introduce to a contact": "Presenta a un contatto",
  "Choose whom to introduce them to. Each is asked in your chat with them, and sees the name you gave the other; they become contacts only if both say yes. Neither learns whether the other said no.": "Scegli a chi presentarlo. Ognuno viene chiesto nella tua chat con lui e vede il nome che hai dato all’altro; diventano contatti solo se entrambi dicono di sì. Nessuno sa se l’altro ha detto di no.",
  "Ask both": "Chiedi a entrambi",
  "{a} and {b}: both said yes.": "{a} e {b}: entrambi hanno detto di sì.",
  "{a} and {b}: one said no.": "{a} e {b}: uno ha detto di no.",
  "{a} and {b}: waiting for their answers.": "{a} e {b}: in attesa delle loro risposte.",
  "{by} would like you to meet {name}": "{by} vorrebbe presentarti {name}",
  "If you both say yes, you become contacts, and {name} is named as {by} named them. If you say no, {name} is not told.": "Se dite entrambi di sì, diventate contatti, e {name} ha il nome che gli ha dato {by}. Se dici di no, {name} non lo sa.",
  "Say yes": "Di’ di sì",
  "Say no": "Di’ di no",
  "Verified": "Verificato",
  "Added · not verified yet": "Aggiunto · non ancora verificato",
  "What you write to each other is end-to-end encrypted. To be sure it is them, verify when you meet: in the chat, tap their name, then Safety number.": "Ciò che vi scrivete è cifrato end-to-end. Per essere sicuro di chi sia, verificate quando vi incontrate: nella chat tocca il suo nome, poi Numero di sicurezza.",
  "Verified in person, so it is surely them. What you write to each other is end-to-end encrypted.": "Verificato di persona, quindi è davvero lui. Quello che vi scrivete è cifrato end-to-end.",
  "Contact added and verified: you both saw the same pictures. Messages to it are end-to-end encrypted.": "Contatto aggiunto e verificato: avete visto entrambi le stesse immagini. I messaggi a questo contatto sono cifrati end-to-end.",
  "The other phone gives this name. The pictures are the proof.": "Questo nome lo dà l’altro telefono. La prova sono le immagini.",
  "Their number was linked by an SMS invite. The number an SMS says it comes from can be faked: compare the code before you trust that this is them.":
    "Il suo numero è stato collegato da un invito via SMS. Il numero da cui un SMS dice di arrivare si può falsificare: confronta il codice prima di fidarti che sia questa persona.",
  "Did you take this photo yourself?":
    "Hai scattato tu questa foto?",
  "Choose only a photo you took yourself of the code on their phone’s screen. A picture of a code that someone sent you proves nothing: whoever is in between could have made it.":
    "Scegli solo una foto che hai scattato tu al codice sullo schermo del suo telefono. Un’immagine di un codice che qualcuno ti ha inviato non prova nulla: chi sta in mezzo avrebbe potuto crearla.",
  "I took it myself":
    "L’ho scattata io",
};
