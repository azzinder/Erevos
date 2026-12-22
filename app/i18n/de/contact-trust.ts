// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The German of checking contacts in person, introducing contacts and where a contact can be reached (app/chat.tsx, lib/verify-code.ts) (i18n/de/index.ts).
export const contactTrust: Record<string, string> = {
  "Checked in person": "Persönlich geprüft",
  "Checked in person on {day}, by the code on their phone, with the post-quantum keys too.": "Am {day} persönlich geprüft, mit dem Code auf dem Telefon deines Kontakts, auch mit den Post-Quanten-Schlüsseln.",
  "Checked in person on {day}, by the code on their phone.": "Am {day} persönlich geprüft, mit dem Code auf dem Telefon deines Kontakts.",
  "Not checked in person yet.": "Noch nicht persönlich geprüft.",
  "Or check it with codes, side by side: take a photo of the code on their phone, and let them take one of this. Each phone marks the other once it matches; nothing is sent.": "Oder prüfe sie mit Codes, nebeneinander: Fotografiere den Code auf dem Telefon deines Kontakts und lass ihn den Code auf diesem fotografieren. Jedes Telefon markiert das andere, sobald er passt; nichts wird gesendet.",
  "Take a photo of their code": "Code des Kontakts fotografieren",
  "Choose a photo of their code": "Foto des Codes auswählen",
  "Take the mark off": "Markierung entfernen",
  "It matches: no one is in between. Now let them take a photo of the code on this phone, so their phone checks you too.": "Er passt: Niemand ist dazwischen. Lass jetzt deinen Kontakt den Code auf diesem Telefon fotografieren, damit sein Telefon dich auch prüft.",
  "That is the code this phone shows. Take a photo of the code on their phone.": "Das ist der Code, den dieses Telefon zeigt. Fotografiere den Code auf dem Telefon deines Kontakts.",
  "It does not match. Someone may be in between, or it is the code of another chat. Compare the safety numbers, and ask them.": "Er passt nicht. Vielleicht ist jemand dazwischen, oder es ist der Code eines anderen Chats. Vergleicht die Sicherheitsnummern und frag nach.",
  "That code is from a newer Erevos. Update Erevos, then take the photo again.": "Dieser Code stammt von einem neueren Erevos. Aktualisiere Erevos und fotografiere ihn dann erneut.",
  "That QR code is not a code to check a contact by.": "Dieser QR-Code ist kein Code zum Prüfen eines Kontakts.",
  "Another home server ({n})": "Weiterer Heimserver ({n})",
  "Each home server is a different one.": "Jeder Heimserver ist ein anderer.",
  "Add another home server": "Weiteren Heimserver hinzufügen",
  "With more than one, contacts try them in this order, and Erevos takes what comes on each. Each one more makes your contact link a little longer, and its QR code a little denser.": "Bei mehreren probieren Kontakte sie in dieser Reihenfolge, und Erevos holt ab, was bei jedem ankommt. Jedes weitere macht deinen Kontaktlink etwas länger und seinen QR-Code etwas dichter.",
  "Choose two of your contacts.": "Wähle zwei deiner Kontakte.",
  "Give both a name first: each sees the name you gave the other.": "Gib zuerst beiden einen Namen: Jeder sieht den Namen, den du dem anderen gegeben hast.",
  "I would like you to meet {name}. If you both say yes, Erevos makes you contacts.": "Ich möchte dir {name} vorstellen. Wenn ihr beide zustimmt, macht Erevos euch zu Kontakten.",
  "That introduction is no longer open.": "Diese Vorstellung ist nicht mehr offen.",
  "Your contact link is not ready yet: you need a server, or to try again in a moment.": "Dein Kontaktlink ist noch nicht bereit: Du brauchst einen Server, oder versuch es gleich noch einmal.",
  "That introduction gave no contact link.": "Diese Vorstellung enthielt keinen Kontaktlink.",
  "{name} is now a contact, introduced by {by}. Compare the safety number with theirs.": "{name} ist jetzt ein Kontakt, vorgestellt von {by}. Vergleiche die Sicherheitsnummer mit der deines Kontakts.",
  "Asked both. If both say yes, they become contacts.": "Beide gefragt. Wenn beide zustimmen, werden sie Kontakte.",
  "Said yes. If the other says yes too, you become contacts.": "Zugestimmt. Wenn der andere auch zustimmt, werdet ihr Kontakte.",
  "Said no. The other one is not told.": "Abgelehnt. Der andere erfährt es nicht.",
  "Introduce to a contact": "Einem Kontakt vorstellen",
  "Choose whom to introduce them to. Each is asked in your chat with them, and sees the name you gave the other; they become contacts only if both say yes. Neither learns whether the other said no.": "Wähle, wem du ihn vorstellen willst. Jeder wird in deinem Chat mit ihm gefragt und sieht den Namen, den du dem anderen gegeben hast; sie werden nur Kontakte, wenn beide zustimmen. Keiner erfährt, ob der andere abgelehnt hat.",
  "Ask both": "Beide fragen",
  "{a} and {b}: both said yes.": "{a} und {b}: Beide haben zugestimmt.",
  "{a} and {b}: one said no.": "{a} und {b}: Einer hat abgelehnt.",
  "{a} and {b}: waiting for their answers.": "{a} und {b}: Warten auf ihre Antworten.",
  "{by} would like you to meet {name}": "{by} möchte dir {name} vorstellen",
  "If you both say yes, you become contacts, and {name} is named as {by} named them. If you say no, {name} is not told.": "Wenn ihr beide zustimmt, werdet ihr Kontakte, und {name} bekommt den Namen, den {by} vergeben hat. Wenn du ablehnst, erfährt {name} es nicht.",
  "Say yes": "Zustimmen",
  "Say no": "Ablehnen",
  "Verified": "Verifiziert",
  "Added · not verified yet": "Hinzugefügt · noch nicht verifiziert",
  "What you write to each other is end-to-end encrypted. To be sure it is them, verify when you meet: in the chat, tap their name, then Safety number.": "Was ihr einander schreibt, ist Ende-zu-Ende-verschlüsselt. Um sicher zu sein, wer es ist, verifiziert euch, wenn ihr euch trefft: Tippe im Chat auf den Namen, dann auf Sicherheitsnummer.",
  "Verified in person, so it is surely them. What you write to each other is end-to-end encrypted.": "Persönlich verifiziert, also ist es sicher die Person. Was ihr euch schreibt, ist Ende-zu-Ende-verschlüsselt.",
  "Contact added and verified: you both saw the same pictures. Messages to it are end-to-end encrypted.": "Kontakt hinzugefügt und verifiziert: Ihr habt beide dieselben Bilder gesehen. Nachrichten an ihn sind Ende-zu-Ende-verschlüsselt.",
  "The other phone gives this name. The pictures are the proof.": "Diesen Namen gibt das andere Telefon an. Der Beweis sind die Bilder.",
  "Their number was linked by an SMS invite. The number an SMS says it comes from can be faked: compare the code before you trust that this is them.":
    "Die Nummer wurde durch eine SMS-Einladung verknüpft. Die Absendernummer einer SMS lässt sich fälschen: Vergleiche den Code, bevor du darauf vertraust, dass es diese Person ist.",
  "Did you take this photo yourself?":
    "Hast du dieses Foto selbst gemacht?",
  "Choose only a photo you took yourself of the code on their phone’s screen. A picture of a code that someone sent you proves nothing: whoever is in between could have made it.":
    "Wähle nur ein Foto, das du selbst vom Code auf dem Bildschirm ihres Telefons gemacht hast. Ein Bild eines Codes, das dir jemand geschickt hat, beweist nichts: Wer dazwischen sitzt, könnte es erstellt haben.",
  "I took it myself":
    "Selbst gemacht",
};
