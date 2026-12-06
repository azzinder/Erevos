// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The French of what became of a message over LoRa, of Over LoRa too (app/chat.tsx), and of the
// radio's region from the time zone (app/lora.tsx) (i18n/fr/index.ts).
export const loraStateText: Record<string, string> = {
  'It waits on your radio, which sends only so much each hour.': 'Il attend sur ta radio, qui ne peut émettre qu\'un peu chaque heure.',
  'Your radio sent it; no other radio has said yet that it heard it.': 'Ta radio l\'a envoyé ; aucune autre radio n\'a encore dit l\'avoir entendu.',
  'Another radio heard it and passed it on. Two ticks: it came to their phone.': 'Une autre radio l\'a entendu et l\'a relayé. Deux coches : il est arrivé sur son téléphone.',
  'Your radio sent it three times and no other radio passed it on: it may not have come. Without two ticks, send it again later.': 'Ta radio l\'a envoyé trois fois et aucune autre radio ne l\'a relayé : il n\'est peut-être pas arrivé. Sans deux coches, renvoie-le plus tard.',
  'Your radio could not send it in time, or was unlinked first: it did not go over LoRa. Send it again once the radio is linked.': 'Ta radio n\'a pas pu l\'envoyer à temps, ou a été déconnectée avant : il n\'est pas passé par LoRa. Renvoie-le une fois la radio connectée.',
  'Came over LoRa.': 'Arrivé par LoRa.',
  'Went through the server and over LoRa.': 'Envoyé par le serveur et par LoRa.',
  'Went through Nostr and over LoRa.': 'Envoyé par Nostr et par LoRa.',
  '{what} through the server and over LoRa, end-to-end encrypted.': '{what} par le serveur et par LoRa, chiffré de bout en bout.',
  'Over LoRa too': 'Aussi par LoRa',
  'While your LoRa radio is linked, your messages to them go over LoRa too, besides the server, for when they have no internet. Each takes a few seconds of the air time LoRa allows.': 'Tant que ta radio LoRa est connectée, tes messages pour cette personne passent aussi par LoRa, en plus du serveur, pour quand elle n\'a pas internet. Chacun prend quelques secondes du temps d\'émission que LoRa permet.',
  'Your messages to them go over LoRa only when the server cannot be reached, or when their messages came over LoRa within the last hour.': 'Tes messages pour cette personne passent par LoRa seulement quand le serveur est injoignable, ou quand ses messages sont arrivés par LoRa dans la dernière heure.',
  'The radio is sending a message now. Try again in a moment.': 'La radio envoie un message en ce moment. Réessaie dans un instant.',
  'From the phone\'s time zone: {region}. Check that it is the country you are in.': 'D\'après le fuseau horaire du téléphone : {region}. Vérifie que c\'est le pays où tu te trouves.',
  'Which country are you in? The phone\'s time zone says {zone}, its language settings {language}. Choose the region of the country you are in now.': 'Dans quel pays es-tu ? Le fuseau horaire du téléphone dit {zone}, ses réglages de langue {language}. Choisis la région du pays où tu es maintenant.',
};
