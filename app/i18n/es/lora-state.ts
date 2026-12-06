// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Spanish of what became of a message over LoRa, of Over LoRa too (app/chat.tsx), and of the
// radio's region from the time zone (app/lora.tsx) (i18n/es/index.ts).
export const loraStateText: Record<string, string> = {
  'It waits on your radio, which sends only so much each hour.': 'Espera en tu radio, que solo puede enviar un poco cada hora.',
  'Your radio sent it; no other radio has said yet that it heard it.': 'Tu radio lo envió; ninguna otra radio ha dicho aún que lo oyó.',
  'Another radio heard it and passed it on. Two ticks: it came to their phone.': 'Otra radio lo oyó y lo pasó. Dos marcas: llegó a su teléfono.',
  'Your radio sent it three times and no other radio passed it on: it may not have come. Without two ticks, send it again later.': 'Tu radio lo envió tres veces y ninguna otra radio lo pasó: puede que no haya llegado. Sin dos marcas, envíalo de nuevo más tarde.',
  'Your radio could not send it in time, or was unlinked first: it did not go over LoRa. Send it again once the radio is linked.': 'Tu radio no pudo enviarlo a tiempo, o se desconectó antes: no fue por LoRa. Envíalo de nuevo cuando la radio esté conectada.',
  'Came over LoRa.': 'Llegó por LoRa.',
  'Went through the server and over LoRa.': 'Enviado por el servidor y por LoRa.',
  'Went through Nostr and over LoRa.': 'Enviado por Nostr y por LoRa.',
  '{what} through the server and over LoRa, end-to-end encrypted.': '{what} por el servidor y por LoRa, cifrado de extremo a extremo.',
  'Over LoRa too': 'También por LoRa',
  'While your LoRa radio is linked, your messages to them go over LoRa too, besides the server, for when they have no internet. Each takes a few seconds of the air time LoRa allows.': 'Mientras tu radio LoRa esté conectada, tus mensajes para esta persona van también por LoRa, además del servidor, por si no tiene internet. Cada uno ocupa unos segundos del tiempo de emisión que permite LoRa.',
  'Your messages to them go over LoRa only when the server cannot be reached, or when their messages came over LoRa within the last hour.': 'Tus mensajes para esta persona van por LoRa solo cuando no se puede llegar al servidor, o cuando sus mensajes llegaron por LoRa en la última hora.',
  'The radio is sending a message now. Try again in a moment.': 'La radio está enviando un mensaje ahora. Inténtalo de nuevo en un momento.',
  'From the phone\'s time zone: {region}. Check that it is the country you are in.': 'Según la zona horaria del teléfono: {region}. Comprueba que es el país donde estás.',
  'Which country are you in? The phone\'s time zone says {zone}, its language settings {language}. Choose the region of the country you are in now.': '¿En qué país estás? La zona horaria del teléfono dice {zone}; su configuración de idioma, {language}. Elige la región del país donde estás ahora.',
};
