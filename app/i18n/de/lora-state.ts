// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The German of what became of a message over LoRa, of Over LoRa too (app/chat.tsx), and of the
// radio's region from the time zone (app/lora.tsx) (i18n/de/index.ts).
export const loraStateText: Record<string, string> = {
  'It waits on your radio, which sends only so much each hour.': 'Es wartet auf deinem Funkgerät, das pro Stunde nur so viel senden darf.',
  'Your radio sent it; no other radio has said yet that it heard it.': 'Dein Funkgerät hat es gesendet; noch hat kein anderes Funkgerät gemeldet, dass es sie gehört hat.',
  'Another radio heard it and passed it on. Two ticks: it came to their phone.': 'Ein anderes Funkgerät hat es gehört und weitergegeben. Zwei Haken: Es ist auf ihrem Handy angekommen.',
  'Your radio sent it three times and no other radio passed it on: it may not have come. Without two ticks, send it again later.': 'Dein Funkgerät hat es dreimal gesendet und kein anderes hat es weitergegeben: Es ist vielleicht nicht angekommen. Ohne zwei Haken sende es später noch einmal.',
  'Your radio could not send it in time, or was unlinked first: it did not go over LoRa. Send it again once the radio is linked.': 'Dein Funkgerät konnte es nicht rechtzeitig senden oder wurde vorher getrennt: Es ging nicht über LoRa. Sende es noch einmal, sobald das Funkgerät verbunden ist.',
  'Came over LoRa.': 'Über LoRa empfangen.',
  'Went through the server and over LoRa.': 'Über den Server und über LoRa gesendet.',
  'Went through Nostr and over LoRa.': 'Über Nostr und über LoRa gesendet.',
  '{what} through the server and over LoRa, end-to-end encrypted.': '{what}: über den Server und über LoRa, Ende-zu-Ende-verschlüsselt.',
  'Over LoRa too': 'Auch über LoRa',
  'While your LoRa radio is linked, your messages to them go over LoRa too, besides the server, for when they have no internet. Each takes a few seconds of the air time LoRa allows.': 'Solange dein LoRa-Funkgerät verbunden ist, gehen deine Nachrichten an sie neben dem Server auch über LoRa, für den Fall, dass sie kein Internet haben. Jede braucht ein paar Sekunden der Sendezeit, die LoRa erlaubt.',
  'Your messages to them go over LoRa only when the server cannot be reached, or when their messages came over LoRa within the last hour.': 'Deine Nachrichten an sie gehen nur über LoRa, wenn der Server nicht erreichbar ist oder wenn ihre Nachrichten in der letzten Stunde über LoRa kamen.',
  'The radio is sending a message now. Try again in a moment.': 'Das Funkgerät sendet gerade eine Nachricht. Versuche es gleich noch einmal.',
  'From the phone\'s time zone: {region}. Check that it is the country you are in.': 'Nach der Zeitzone des Handys: {region}. Prüfe, ob das das Land ist, in dem du bist.',
  'Which country are you in? The phone\'s time zone says {zone}, its language settings {language}. Choose the region of the country you are in now.': 'In welchem Land bist du? Die Zeitzone des Handys sagt {zone}, seine Spracheinstellungen {language}. Wähle die Region des Landes, in dem du gerade bist.',
};
