// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Portuguese of checking contacts in person, introducing contacts and where a contact can be reached (app/chat.tsx, lib/verify-code.ts) (i18n/pt/index.ts).
export const contactTrust: Record<string, string> = {
  "Checked in person": "Conferido pessoalmente",
  "Checked in person on {day}, by the code on their phone, with the post-quantum keys too.": "Conferido pessoalmente em {day}, pelo código no celular da pessoa, também com as chaves pós-quânticas.",
  "Checked in person on {day}, by the code on their phone.": "Conferido pessoalmente em {day}, pelo código no celular da pessoa.",
  "Not checked in person yet.": "Ainda não conferido pessoalmente.",
  "Or check it with codes, side by side: take a photo of the code on their phone, and let them take one of this. Each phone marks the other once it matches; nothing is sent.": "Ou confira com códigos, lado a lado: tire uma foto do código no celular da pessoa e deixe que ela tire uma do código deste. Cada celular marca o outro assim que bater; nada é enviado.",
  "Take a photo of their code": "Tirar foto do código dela",
  "Choose a photo of their code": "Escolher uma foto do código dela",
  "Take the mark off": "Tirar a marca",
  "It matches: no one is in between. Now let them take a photo of the code on this phone, so their phone checks you too.": "Bate: não há ninguém no meio. Agora deixe a pessoa tirar uma foto do código deste celular, para que o celular dela confira você também.",
  "That is the code this phone shows. Take a photo of the code on their phone.": "Esse é o código que este celular mostra. Tire uma foto do código no celular da pessoa.",
  "It does not match. Someone may be in between, or it is the code of another chat. Compare the safety numbers, and ask them.": "Não bate. Pode haver alguém no meio, ou é o código de outra conversa. Comparem os números de segurança e pergunte a ela.",
  "That code is from a newer Erevos. Update Erevos, then take the photo again.": "Esse código é de um Erevos mais novo. Atualize o Erevos e tire a foto de novo.",
  "That QR code is not a code to check a contact by.": "Esse código QR não é um código para conferir um contato.",
  "Another home server ({n})": "Outro servidor de casa ({n})",
  "Each home server is a different one.": "Cada servidor de casa é um diferente.",
  "Add another home server": "Adicionar outro servidor de casa",
  "With more than one, contacts try them in this order, and Erevos takes what comes on each. Each one more makes your contact link a little longer, and its QR code a little denser.": "Com mais de um, os contatos tentam nesta ordem, e o Erevos pega o que chega em cada um. Cada um a mais deixa seu link de contato um pouco mais longo, e o código QR dele um pouco mais denso.",
  "Choose two of your contacts.": "Escolha dois dos seus contatos.",
  "Give both a name first: each sees the name you gave the other.": "Dê um nome aos dois primeiro: cada um vê o nome que você deu ao outro.",
  "I would like you to meet {name}. If you both say yes, Erevos makes you contacts.": "Eu queria te apresentar {name}. Se vocês dois disserem sim, o Erevos torna vocês contatos.",
  "That introduction is no longer open.": "Essa apresentação não está mais aberta.",
  "Your contact link is not ready yet: you need a server, or to try again in a moment.": "Seu link de contato ainda não está pronto: você precisa de um servidor, ou tente de novo daqui a pouco.",
  "That introduction gave no contact link.": "Essa apresentação não deu nenhum link de contato.",
  "{name} is now a contact, introduced by {by}. Compare the safety number with theirs.": "{name} agora é um contato, apresentado por {by}. Compare o número de segurança com o da pessoa.",
  "Asked both. If both say yes, they become contacts.": "Os dois foram perguntados. Se os dois disserem sim, viram contatos.",
  "Said yes. If the other says yes too, you become contacts.": "Você disse sim. Se o outro também disser sim, vocês viram contatos.",
  "Said no. The other one is not told.": "Você disse não. O outro não fica sabendo.",
  "Introduce to a contact": "Apresentar a um contato",
  "Choose whom to introduce them to. Each is asked in your chat with them, and sees the name you gave the other; they become contacts only if both say yes. Neither learns whether the other said no.": "Escolha para quem apresentar. Cada um é perguntado na sua conversa com ele e vê o nome que você deu ao outro; só viram contatos se os dois disserem sim. Nenhum fica sabendo se o outro disse não.",
  "Ask both": "Perguntar aos dois",
  "{a} and {b}: both said yes.": "{a} e {b}: os dois disseram sim.",
  "{a} and {b}: one said no.": "{a} e {b}: um disse não.",
  "{a} and {b}: waiting for their answers.": "{a} e {b}: esperando as respostas.",
  "{by} would like you to meet {name}": "{by} quer te apresentar {name}",
  "If you both say yes, you become contacts, and {name} is named as {by} named them. If you say no, {name} is not told.": "Se vocês dois disserem sim, viram contatos, e {name} fica com o nome que {by} deu. Se você disser não, {name} não fica sabendo.",
  "Say yes": "Dizer sim",
  "Say no": "Dizer não",
  "Verified": "Verificado",
  "Added · not verified yet": "Adicionado · ainda não verificado",
  "What you write to each other is end-to-end encrypted. To be sure it is them, verify when you meet: in the chat, tap their name, then Safety number.": "O que vocês escrevem um ao outro é criptografado de ponta a ponta. Para ter certeza de quem é, verifiquem quando se encontrarem: na conversa, toque no nome e depois em Número de segurança.",
  "Verified in person, so it is surely them. What you write to each other is end-to-end encrypted.": "Verificado pessoalmente, então é mesmo essa pessoa. O que vocês escrevem um ao outro é criptografado de ponta a ponta.",
  "Contact added and verified: you both saw the same pictures. Messages to it are end-to-end encrypted.": "Contato adicionado e verificado: vocês dois viram as mesmas imagens. As mensagens para ele são criptografadas de ponta a ponta.",
  "The other phone gives this name. The pictures are the proof.": "Este nome é dado pelo outro celular. A prova são as imagens.",
  "Their number was linked by an SMS invite. The number an SMS says it comes from can be faked: compare the code before you trust that this is them.":
    "O número foi vinculado por um convite por SMS. O número de onde um SMS diz vir pode ser falsificado: compare o código antes de confiar que é essa pessoa.",
  "Did you take this photo yourself?":
    "Você mesmo tirou esta foto?",
  "Choose only a photo you took yourself of the code on their phone’s screen. A picture of a code that someone sent you proves nothing: whoever is in between could have made it.":
    "Escolha só uma foto que você mesmo tirou do código na tela do telefone da pessoa. Uma imagem de um código que alguém enviou não prova nada: quem estiver no meio poderia tê-la feito.",
  "I took it myself":
    "Eu mesmo tirei",
};
