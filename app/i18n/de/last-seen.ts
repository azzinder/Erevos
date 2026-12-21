// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The German of "last seen" (lib/last-seen.ts): the chat's header and details (app/chat.tsx), and its
// part of Settings → Privacy and security (app/security.tsx, lib/settings.ts) (i18n/de/index.ts).
export const lastSeen: Record<string, string> = {
  'last seen today at {time}': 'zuletzt online heute um {time}',
  'last seen yesterday at {time}': 'zuletzt online gestern um {time}',
  'last seen {date} at {time}': 'zuletzt online am {date} um {time}',
  'Last seen': 'Zuletzt online',
  'Who sees when you last had Erevos open: off in a new space, until you turn it on':
    'Wer sieht, wann du Erevos zuletzt offen hattest: aus in einem neuen Bereich, bis du es einschaltest',
  'Your contacts see the exact time you last had Erevos open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. In all chats of this space; hidden chats have their own switch.':
    'Deine Kontakte sehen die genaue Zeit, zu der du Erevos zuletzt offen hattest, und du siehst ihre. Sie geht Ende-zu-Ende-verschlüsselt nur an sie, nie an den Server. In allen Chats dieses Bereichs; versteckte Chats haben einen eigenen Schalter.',
  'Your contacts here see the exact time you last had these hidden chats open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. Only in these hidden chats, with a time of their own: the space’s chats have their own switch.':
    'Deine Kontakte hier sehen die genaue Zeit, zu der du diese versteckten Chats zuletzt offen hattest, und du siehst ihre. Sie geht Ende-zu-Ende-verschlüsselt nur an sie, nie an den Server. Nur in diesen versteckten Chats, mit einer eigenen Zeit: Die Chats des Bereichs haben einen eigenen Schalter.',
  'No one here sees when you last had these hidden chats open, and you see no one’s here either. Those who saw it lose it with your next message.':
    'Niemand hier sieht, wann du diese versteckten Chats zuletzt offen hattest, und du siehst hier auch niemandes. Wer sie sah, verliert sie mit deiner nächsten Nachricht.',
  'No one sees when you last had Erevos open, and you see no one’s either. Those who saw it lose it with your next message.':
    'Niemand sieht, wann du Erevos zuletzt offen hattest, und du siehst auch niemandes. Wer sie sah, verliert sie mit deiner nächsten Nachricht.',
  'On: your contacts see the exact time you last had Erevos open, and you see theirs.':
    'An: Deine Kontakte sehen die genaue Zeit, zu der du Erevos zuletzt offen hattest, und du siehst ihre.',
  'Off: no one sees when you last had Erevos open, and you see no one’s either.':
    'Aus: Niemand sieht, wann du Erevos zuletzt offen hattest, und du siehst auch niemandes.',
  'It goes end-to-end encrypted, inside what goes to your contacts anyway, never to the server. Only for the chats of this space: hidden chats have their own switch, in a chat’s details there. Whether you are online now has its own switch in each chat: Appear offline.':
    'Sie geht Ende-zu-Ende-verschlüsselt, innerhalb dessen, was ohnehin an deine Kontakte geht, nie an den Server. Nur für die Chats dieses Bereichs: Versteckte Chats haben einen eigenen Schalter, dort in den Details eines Chats. Ob du gerade online bist, hat in jedem Chat einen eigenen Schalter: Offline erscheinen.',
  // Matrix and XMPP contacts online, as their servers say (lib/net-presence.ts), and our own on Matrix (components/say-typing.tsx).
  "Away":
    "Abwesend",
  "Do not disturb":
    "Nicht stören",
  "Say when I am online":
    "Sagen, wenn ich online bin",
  "The others see when you are online, and when you last were. It goes through the {server} server not encrypted, so the server learns it too.":
    "Die anderen sehen, wann du online bist und wann du es zuletzt warst. Es geht unverschlüsselt über den {server}-Server, also erfährt es auch der Server.",
  "The others do not see when you are online. You still see it of those whose server says it.":
    "Die anderen sehen nicht, wann du online bist. Du siehst es weiterhin bei denen, deren Server es sagt.",
  "Say when I open and close Erevos":
    "Sagen, wenn ich Erevos öffne und schließe",
  "As Erevos opens, the contacts you talked with in the last 30 days, who show their own time too, are told so at once, each after a random wait of up to a minute, at most every 15 minutes. As it closes, those told while it was open, and those whose wait had not ended yet, are told when it closed. The server sees that something goes to them then, so it can tell when you open and close Erevos.":
    "Sobald Erevos öffnet, erfahren es die Kontakte, mit denen du in den letzten 30 Tagen geschrieben hast und die ihre eigene Zeit auch zeigen, sofort, jeder nach einer zufälligen Wartezeit von bis zu einer Minute, höchstens alle 15 Minuten. Sobald es schließt, erfahren die, denen es gesagt wurde, solange es offen war, und die, deren Wartezeit noch lief, wann es geschlossen wurde. Der Server sieht, dass dann etwas an sie geht, und kann so erkennen, wann du Erevos öffnest und schließt.",
  "Your time goes only with what goes to your contacts anyway: a message, a mark that theirs came or was read, or an answer while they have your chat open. The server learns nothing new.":
    "Deine Zeit geht nur mit dem, was ohnehin an deine Kontakte geht: eine Nachricht, eine Markierung, dass ihre ankam oder gelesen wurde, oder eine Antwort, während sie euren Chat offen haben. Der Server erfährt nichts Neues.",
  "Contacts who show online see “typing…” while you write to them, in their chat and in groups. In SPEED it goes straight from your phone to theirs once a link between them is open, so the server never sees when you write, and each phone sees the other’s internet address, as in a call. Otherwise it goes end-to-end encrypted through the server. In all chats and groups of this space.":
    "Kontakte, die online sind, sehen „schreibt…“, während du ihnen schreibst, in eurem Chat und in Gruppen. In SPEED geht es direkt von deinem Telefon zu ihrem, sobald eine Verbindung zwischen ihnen offen ist, sodass der Server nie sieht, wann du schreibst, und jedes Telefon die Internetadresse des anderen sieht, wie bei einem Anruf. Sonst geht es Ende-zu-Ende-verschlüsselt über den Server. In allen Chats und Gruppen dieses Bereichs.",
  "No one sees when you write, in the chats and groups of this space. You still see when they write.":
    "Niemand sieht, wann du schreibst, in den Chats und Gruppen dieses Bereichs. Du siehst weiterhin, wann sie schreiben.",
  // Whether a contact's phone takes this chat's messages (#227, lib/phone-takes.ts, components/phone-takes.tsx).
  "today at {time}":
    "heute um {time}",
  "yesterday at {time}":
    "gestern um {time}",
  "{date} at {time}":
    "am {date} um {time}",
  "Yes · took a message {when} with Erevos closed":
    "Ja · hat {when} bei geschlossenem Erevos eine Nachricht geholt",
  "Not since {when}":
    "Nein · letztes Zeichen {when}",
  "Does not show":
    "Wird nicht angezeigt",
  "Nothing seen yet":
    "Noch nichts gesehen",
  "No sign from it since {when}. See why.":
    "Letztes Zeichen {when}. Sieh nach, warum.",
  "No sign from it yet. See why.":
    "Noch kein Zeichen. Sieh nach, warum.",
  "Tap to see why.":
    "Tippe, um zu sehen, warum.",
  "Their phone does not seem to have taken them yet":
    "Das Telefon deines Kontakts scheint sie noch nicht geholt zu haben",
  "Why have they not arrived yet?":
    "Warum sind sie noch nicht angekommen?",
  "This is what your phone knows. The server was not asked, and nothing was sent to your contact.":
    "Das weiß dein Telefon. Der Server wurde nicht gefragt, und an deinen Kontakt wurde nichts gesendet.",
  "No word yet that your messages came":
    "Noch kein Zeichen, dass deine Nachrichten angekommen sind",
  "The server has had them since {when}, encrypted, and keeps them until their phone takes them. A phone that appears offline takes them without saying so.":
    "Beim Server sind sie {when} angekommen, verschlüsselt; er behält sie, bis das Telefon deines Kontakts sie holt. Ein Telefon, das offline erscheint, holt sie, ohne es zu sagen.",
  "Last sign from their phone: {when}":
    "Letztes Zeichen vom Telefon deines Kontakts: {when}",
  "Their phone has given no sign yet":
    "Das Telefon deines Kontakts hat noch kein Zeichen gegeben",
  "Their Erevos was last open {when}.":
    "Sein Erevos war zuletzt {when} offen.",
  "In the background it has taken messages before":
    "Im Hintergrund hat es schon Nachrichten geholt",
  "It last took one with Erevos closed {when}.":
    "Zuletzt {when}, bei geschlossenem Erevos.",
  "In the background it does not seem to take messages":
    "Im Hintergrund scheint es keine Nachrichten zu holen",
  "It has not been seen taking a message with Erevos closed yet.":
    "Bisher wurde nicht gesehen, dass es bei geschlossenem Erevos eine Nachricht holt.",
  "Whether it takes messages in the background does not show":
    "Ob es im Hintergrund Nachrichten holt, wird nicht angezeigt",
  "One of you has Last seen off, or they appear offline. It stays hidden.":
    "Einer von euch hat „Zuletzt online“ ausgeschaltet, oder dein Kontakt erscheint offline. Es bleibt verborgen.",
  "Usually it is one of these: the phone is off or has no internet, Android stopped Erevos in the background, or they chose to appear offline, and then their phone does not say that messages came. They arrive as soon as it connects.":
    "Meist ist es eins davon: Das Telefon ist aus oder hat kein Internet, Android hat Erevos im Hintergrund beendet, oder dein Kontakt hat gewählt, offline zu erscheinen, und dann sagt sein Telefon nicht, dass Nachrichten angekommen sind. Sie kommen an, sobald es sich verbindet.",
  "On their phone this is set under Settings → Notifications → In the background.":
    "Auf dem Telefon deines Kontakts wird das unter Einstellungen → Benachrichtigungen → Im Hintergrund eingestellt.",
  "Takes messages in the background":
    "Empfängt im Hintergrund",
  "Your phone works this out by itself, from the marks that messages came, which come anyway. Nothing new is sent, to them or to the server. It shows only while both of you have Last seen on.":
    "Dein Telefon ermittelt das selbst, aus den Markierungen, dass Nachrichten angekommen sind, die ohnehin kommen. Es wird nichts Neues gesendet, weder an deinen Kontakt noch an den Server. Es wird nur angezeigt, solange ihr beide „Zuletzt online“ eingeschaltet habt.",
  "Their phone":
    "Das Telefon deines Kontakts",
  "Delivery check code":
    "Prüfcode für die Zustellung",
  "If your messages reach the server but come late, give this code to whoever runs the server: they see how this chat’s messages wait there and when their phone last asked, even if they hide when they were last seen, never what you wrote. They will know the code came from you.":
    "Wenn deine Nachrichten den Server erreichen, aber spät ankommen, gib diesen Code an die Person, die den Server betreibt: Sie sieht, wie die Nachrichten dieses Chats dort warten und wann das Telefon deines Kontakts zuletzt nachgefragt hat, auch wenn dein Kontakt verbirgt, wann er zuletzt online war, nie, was du geschrieben hast. Sie weiß, dass der Code von dir kommt.",
};
