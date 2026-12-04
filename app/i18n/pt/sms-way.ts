// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Brazilian Portuguese of encrypted messages by SMS when nothing else works (lib/sms-way.ts, app/sms-settings.tsx, app/chat.tsx) (i18n/pt/index.ts).
export const smsWay: Record<string, string> = {
  "Went by SMS, end-to-end encrypted.": "Foi por SMS, criptografada de ponta a ponta.",
  "Came by SMS, end-to-end encrypted.": "Veio por SMS, criptografada de ponta a ponta.",
  "{what} by SMS, end-to-end encrypted, as nothing else could take it. The phone company sees that you wrote to {name}'s number, and when, as with any SMS.": "{what} por SMS, criptografada de ponta a ponta, porque nada mais conseguia levá-la. A operadora vê que você escreveu para o número de {name}, e quando, como em qualquer SMS.",
  "It went without the link’s preview, which is too much for SMS.": "Foi sem a prévia do link, que é grande demais para SMS.",
  "It is too long for SMS.": "É longa demais para SMS.",
  "SMS is on for every contact with a number. Turn it off in Settings → Phone and SMS → SMS.": "O SMS está ativado para todo contato com número. Desative em “Configurações → Telefone e SMS → SMS”.",
  "SMS can be on for {n} contacts one by one at most. Turn it on for all in Settings → Phone and SMS → SMS.": "O SMS pode ser ativado um a um para no máximo {n} contatos. Ative para todos em “Configurações → Telefone e SMS → SMS”.",
  "When nothing else can take a text to {name}, it goes by SMS, end-to-end encrypted. Each SMS costs what your plan says, and the phone company sees that you wrote to their number, and when.": "Quando nada mais conseguir levar um texto para {name}, ele vai por SMS, criptografado de ponta a ponta. Cada SMS custa o que diz o seu plano, e a operadora vê que você escreveu para o número dele, e quando.",
  "Messages to {name} no longer go by SMS.": "As mensagens para {name} não vão mais por SMS.",
  "Texts go by SMS to their number, end-to-end encrypted, only when the server, Nostr, the phones nearby and LoRa all fail. Each costs SMS, and the phone company sees who wrote to whom, and when. Both phones need Erevos as the SMS app.": "Os textos vão por SMS para o número, criptografados de ponta a ponta, só quando o servidor, o Nostr, os celulares por perto e o LoRa falham todos. Cada um custa SMS, e a operadora vê quem escreveu para quem, e quando. Os dois celulares precisam do Erevos como app de SMS.",
  "SMS when nothing else works": "SMS quando nada mais funciona",
  "Texts to Erevos contacts by SMS, encrypted: off unless turned on": "Textos para contatos do Erevos por SMS, criptografados: desativado até você ativar",
  "When the server, Nostr, the phones nearby and LoRa all fail, a text to an Erevos contact whose number is linked can go by SMS instead, end-to-end encrypted like any Erevos message, as hidden data SMS their SMS app does not show. Off unless you turn it on, here for all such contacts or in a chat's Details for one.": "Quando o servidor, o Nostr, os celulares por perto e o LoRa falham todos, um texto para um contato do Erevos com número vinculado pode ir por SMS, criptografado de ponta a ponta como qualquer mensagem do Erevos, em SMS de dados ocultos que o app de SMS dele não mostra. Desativado até você ativar, aqui para todos esses contatos ou nos Detalhes de uma conversa para um só.",
  "Mind what it costs: each SMS costs what your plan says, a short text takes 3 SMS and a longer one up to 10. And the phone company sees which number wrote to which, and when, as with any SMS; never what was written.": "Atenção ao custo: cada SMS custa o que diz o seu plano; um texto curto ocupa 3 SMS e um mais longo até 10. E a operadora vê qual número escreveu para qual, e quando, como em qualquer SMS; nunca o que foi escrito.",
  "Only texts and deletes go so, not photos, files, voice messages, marks or calls, nor long texts (about 800 Latin letters at most, or 400 Greek ones), nor anything from hidden chats. Both phones need Erevos as the SMS app.": "Assim só vão textos e exclusões, não fotos, arquivos, mensagens de voz, marcas nem chamadas, nem textos longos (no máximo cerca de 800 letras latinas ou 400 gregas), nem nada das conversas ocultas. Os dois celulares precisam do Erevos como app de SMS.",
  "Turn off for all contacts": "Desativar para todos os contatos",
  "Type your number first.": "Digite seu número primeiro.",
  "Your number for your Erevos contacts": "Seu número para seus contatos do Erevos",
  "SMS reaches only a contact whose number is linked. With your yes, Erevos gives your number, encrypted, to each of your Erevos contacts, and to those you add or accept later, and says whether Erevos is your SMS app. Each of them sees it in your chat and links it with one tap. Never to a message request, nor from hidden chats. Turned off, their phones unlink it, though whoever saw it may have kept it.": "O SMS só chega a um contato com número vinculado. Com o seu sim, o Erevos dá seu número, criptografado, a cada um dos seus contatos do Erevos, e aos que você adicionar ou aceitar depois, e diz se o Erevos é seu app de SMS. Cada um o vê na conversa de vocês e o vincula com um toque. Nunca a uma solicitação de mensagem, nem de conversas ocultas. Desligado, os celulares deles o desvinculam, mas quem o viu pode tê-lo guardado.",
  "{name} gave you their phone number: {number}": "{name} lhe deu o número de telefone: {number}",
  "Linked, their SMS show in this chat, and SMS when nothing else works reaches them, at what your plan charges for SMS. Link it only if you know it is theirs.": "Vinculado, os SMS desse número aparecem nesta conversa, e o «SMS quando nada mais funciona» chega a ele, pelo que seu plano cobra por SMS. Vincule só se souber que é o número dessa pessoa.",
  "Write the number with its country code, like +30 691 234 5678.": "Escreva o número com o código do país, como +55 11 91234 5678.",
  "Your number": "Seu número",
  "Stop giving my number": "Parar de dar meu número",
  "Give my number to my Erevos contacts": "Dar meu número aos meus contatos do Erevos",
  "Given to your Erevos contacts: {number}.": "Dado aos seus contatos do Erevos: {number}.",
  "Turn on for all contacts": "Ativar para todos os contatos",
  "Erevos is not the SMS app yet, so nothing goes by SMS.": "O Erevos ainda não é o app de SMS, então nada vai por SMS.",
  "On for {n} contact in their chat's Details.": "Ativado para {n} contato nos Detalhes da conversa dele.",
  "On for {n} contacts in their chats' Details.": "Ativado para {n} contatos nos Detalhes das conversas deles.",
  "Too long for SMS, which takes only short texts. It can go once the server can be reached, or near their phone.": "Longa demais para SMS, que só levam textos curtos. Ela pode ir quando o servidor estiver acessível, ou perto do celular da pessoa.",
  "The SMS did not go.": "O SMS não foi.",
};
