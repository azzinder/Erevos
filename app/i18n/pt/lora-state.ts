// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Portuguese of what became of a message over LoRa, of Over LoRa too (app/chat.tsx), and of the
// radio's region from the time zone (app/lora.tsx) (i18n/pt/index.ts).
export const loraStateText: Record<string, string> = {
  'It waits on your radio, which sends only so much each hour.': 'Está esperando no seu rádio, que só pode transmitir um pouco por hora.',
  'Your radio sent it; no other radio has said yet that it heard it.': 'Seu rádio a enviou; nenhum outro rádio disse ainda que a ouviu.',
  'Another radio heard it and passed it on. Two ticks: it came to their phone.': 'Outro rádio a ouviu e passou adiante. Dois tiques: chegou ao celular da pessoa.',
  'Your radio sent it three times and no other radio passed it on: it may not have come. Without two ticks, send it again later.': 'Seu rádio a enviou três vezes e nenhum outro rádio a passou adiante: pode não ter chegado. Sem dois tiques, envie de novo mais tarde.',
  'Your radio could not send it in time, or was unlinked first: it did not go over LoRa. Send it again once the radio is linked.': 'Seu rádio não conseguiu enviá-la a tempo, ou foi desconectado antes: não foi por LoRa. Envie de novo quando o rádio estiver conectado.',
  'Came over LoRa.': 'Chegou por LoRa.',
  'Went through the server and over LoRa.': 'Foi pelo servidor e por LoRa.',
  'Went through Nostr and over LoRa.': 'Foi pelo Nostr e por LoRa.',
  '{what} through the server and over LoRa, end-to-end encrypted.': '{what} pelo servidor e por LoRa, criptografada de ponta a ponta.',
  'Over LoRa too': 'Também por LoRa',
  'While your LoRa radio is linked, your messages to them go over LoRa too, besides the server, for when they have no internet. Each takes a few seconds of the air time LoRa allows.': 'Enquanto seu rádio LoRa estiver conectado, suas mensagens para essa pessoa vão também por LoRa, além do servidor, para quando ela estiver sem internet. Cada uma ocupa alguns segundos do tempo no ar que o LoRa permite.',
  'Your messages to them go over LoRa only when the server cannot be reached, or when their messages came over LoRa within the last hour.': 'Suas mensagens para essa pessoa vão por LoRa só quando o servidor não está acessível, ou quando as mensagens dela chegaram por LoRa na última hora.',
  'The radio is sending a message now. Try again in a moment.': 'O rádio está enviando uma mensagem agora. Tente de novo daqui a pouco.',
  'From the phone\'s time zone: {region}. Check that it is the country you are in.': 'Pelo fuso horário do celular: {region}. Confira se é o país onde você está.',
  'Which country are you in? The phone\'s time zone says {zone}, its language settings {language}. Choose the region of the country you are in now.': 'Em que país você está? O fuso horário do celular diz {zone}, as configurações de idioma, {language}. Escolha a região do país onde você está agora.',
};
