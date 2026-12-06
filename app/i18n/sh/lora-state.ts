// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Serbo-Croatian of what became of a message over LoRa, of Over LoRa too (app/chat.tsx), and of the
// radio's region from the time zone (app/lora.tsx) (i18n/sh/index.ts).
export const loraStateText: Record<string, string> = {
  'It waits on your radio, which sends only so much each hour.': 'Čeka na tvom radiju, koji smije slati samo malo svakog sata.',
  'Your radio sent it; no other radio has said yet that it heard it.': 'Tvoj radio ga je poslao; nijedan drugi radio još nije javio da ga je čuo.',
  'Another radio heard it and passed it on. Two ticks: it came to their phone.': 'Drugi radio ga je čuo i proslijedio dalje. Dvije kvačice: stiglo je na njihov telefon.',
  'Your radio sent it three times and no other radio passed it on: it may not have come. Without two ticks, send it again later.': 'Tvoj radio ga je poslao tri puta i nijedan drugi radio ga nije proslijedio: možda nije stiglo. Bez dvije kvačice, pošalji ga ponovo kasnije.',
  'Your radio could not send it in time, or was unlinked first: it did not go over LoRa. Send it again once the radio is linked.': 'Tvoj radio ga nije stigao poslati na vrijeme, ili je prije toga odspojen: nije otišlo preko LoRa. Pošalji ga ponovo kad se radio poveže.',
  'Came over LoRa.': 'Stiglo preko LoRa.',
  'Went through the server and over LoRa.': 'Poslano preko servera i preko LoRa.',
  'Went through Nostr and over LoRa.': 'Poslano preko Nostra i preko LoRa.',
  '{what} through the server and over LoRa, end-to-end encrypted.': '{what} preko servera i preko LoRa, šifrirano s kraja na kraj.',
  'Over LoRa too': 'I preko LoRa',
  'While your LoRa radio is linked, your messages to them go over LoRa too, besides the server, for when they have no internet. Each takes a few seconds of the air time LoRa allows.': 'Dok je tvoj LoRa radio povezan, tvoje poruke njima idu i preko LoRa, pored servera, za kad nemaju internet. Svaka uzima nekoliko sekundi vremena slanja koje LoRa dopušta.',
  'Your messages to them go over LoRa only when the server cannot be reached, or when their messages came over LoRa within the last hour.': 'Tvoje poruke njima idu preko LoRa samo kad server nije dostupan, ili kad su njihove poruke stigle preko LoRa u posljednjih sat vremena.',
  'The radio is sending a message now. Try again in a moment.': 'Radio upravo šalje poruku. Pokušajte ponovo za trenutak.',
  'From the phone\'s time zone: {region}. Check that it is the country you are in.': 'Po vremenskoj zoni telefona: {region}. Provjerite da li je to zemlja u kojoj ste.',
  'Which country are you in? The phone\'s time zone says {zone}, its language settings {language}. Choose the region of the country you are in now.': 'U kojoj ste zemlji? Vremenska zona telefona kaže {zone}, njegove postavke jezika {language}. Izaberite regiju zemlje u kojoj ste sada.',
};
