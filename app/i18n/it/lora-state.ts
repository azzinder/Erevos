// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Italian of what became of a message over LoRa, of Over LoRa too (app/chat.tsx), and of the
// radio's region from the time zone (app/lora.tsx) (i18n/it/index.ts).
export const loraStateText: Record<string, string> = {
  'It waits on your radio, which sends only so much each hour.': 'Attende sulla tua radio, che può trasmettere solo un po\' ogni ora.',
  'Your radio sent it; no other radio has said yet that it heard it.': 'La tua radio l\'ha inviato; nessun\'altra radio ha ancora detto di averlo sentito.',
  'Another radio heard it and passed it on. Two ticks: it came to their phone.': 'Un\'altra radio l\'ha sentito e l\'ha passato avanti. Due spunte: è arrivato sul suo telefono.',
  'Your radio sent it three times and no other radio passed it on: it may not have come. Without two ticks, send it again later.': 'La tua radio l\'ha inviato tre volte e nessun\'altra radio l\'ha passato avanti: potrebbe non essere arrivato. Senza due spunte, invialo di nuovo più tardi.',
  'Your radio could not send it in time, or was unlinked first: it did not go over LoRa. Send it again once the radio is linked.': 'La tua radio non è riuscita a inviarlo in tempo, o è stata scollegata prima: non è andato tramite LoRa. Invialo di nuovo quando la radio è collegata.',
  'Came over LoRa.': 'Arrivato tramite LoRa.',
  'Went through the server and over LoRa.': 'Inviato tramite il server e tramite LoRa.',
  'Went through Nostr and over LoRa.': 'Inviato tramite Nostr e tramite LoRa.',
  '{what} through the server and over LoRa, end-to-end encrypted.': '{what} tramite il server e tramite LoRa, crittografato end-to-end.',
  'Over LoRa too': 'Anche tramite LoRa',
  'While your LoRa radio is linked, your messages to them go over LoRa too, besides the server, for when they have no internet. Each takes a few seconds of the air time LoRa allows.': 'Finché la tua radio LoRa è collegata, i tuoi messaggi a questa persona vanno anche tramite LoRa, oltre al server, per quando non ha internet. Ognuno occupa qualche secondo del tempo di trasmissione che LoRa consente.',
  'Your messages to them go over LoRa only when the server cannot be reached, or when their messages came over LoRa within the last hour.': 'I tuoi messaggi a questa persona vanno tramite LoRa solo quando il server non è raggiungibile, o quando i suoi messaggi sono arrivati tramite LoRa nell\'ultima ora.',
  'The radio is sending a message now. Try again in a moment.': 'La radio sta inviando un messaggio. Riprova tra un momento.',
  'From the phone\'s time zone: {region}. Check that it is the country you are in.': 'Dal fuso orario del telefono: {region}. Controlla che sia il paese in cui ti trovi.',
  'Which country are you in? The phone\'s time zone says {zone}, its language settings {language}. Choose the region of the country you are in now.': 'In quale paese ti trovi? Il fuso orario del telefono dice {zone}, le sue impostazioni di lingua {language}. Scegli la regione del paese in cui sei adesso.',
};
