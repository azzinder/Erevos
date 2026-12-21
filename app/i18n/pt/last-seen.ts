// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Portuguese of "last seen" (lib/last-seen.ts): the chat's header and details (app/chat.tsx), and its
// part of Settings → Privacy and security (app/security.tsx, lib/settings.ts) (i18n/pt/index.ts).
export const lastSeen: Record<string, string> = {
  'last seen today at {time}': 'visto por último hoje às {time}',
  'last seen yesterday at {time}': 'visto por último ontem às {time}',
  'last seen {date} at {time}': 'visto por último em {date} às {time}',
  'Last seen': 'Visto por último',
  'Who sees when you last had Erevos open: off in a new space, until you turn it on':
    'Quem vê quando você abriu o Erevos pela última vez: desativado em um espaço novo, até você ativar',
  'Your contacts see the exact time you last had Erevos open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. In all chats of this space; hidden chats have their own switch.':
    'Seus contatos veem a hora exata em que você abriu o Erevos pela última vez, e você vê a deles. Ela vai criptografada de ponta a ponta só para eles, nunca para o servidor. Em todas as conversas deste espaço; as conversas ocultas têm um interruptor próprio.',
  'Your contacts here see the exact time you last had these hidden chats open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. Only in these hidden chats, with a time of their own: the space’s chats have their own switch.':
    'Seus contatos daqui veem a hora exata em que você abriu estas conversas ocultas pela última vez, e você vê a deles. Ela vai criptografada de ponta a ponta só para eles, nunca para o servidor. Só nestas conversas ocultas, com uma hora própria: as conversas do espaço têm um interruptor próprio.',
  'No one here sees when you last had these hidden chats open, and you see no one’s here either. Those who saw it lose it with your next message.':
    'Ninguém daqui vê quando você abriu estas conversas ocultas pela última vez, e você também não vê a de ninguém daqui. Quem a via a perde com a sua próxima mensagem.',
  'No one sees when you last had Erevos open, and you see no one’s either. Those who saw it lose it with your next message.':
    'Ninguém vê quando você abriu o Erevos pela última vez, e você também não vê a de ninguém. Quem a via a perde com a sua próxima mensagem.',
  'On: your contacts see the exact time you last had Erevos open, and you see theirs.':
    'Ativado: seus contatos veem a hora exata em que você abriu o Erevos pela última vez, e você vê a deles.',
  'Off: no one sees when you last had Erevos open, and you see no one’s either.':
    'Desativado: ninguém vê quando você abriu o Erevos pela última vez, e você também não vê a de ninguém.',
  'It goes end-to-end encrypted, inside what goes to your contacts anyway, never to the server. Only for the chats of this space: hidden chats have their own switch, in a chat’s details there. Whether you are online now has its own switch in each chat: Appear offline.':
    'Ela vai criptografada de ponta a ponta, dentro do que já vai para os seus contatos de qualquer forma, nunca para o servidor. Só para as conversas deste espaço: as conversas ocultas têm um interruptor próprio, nos detalhes de uma conversa de lá. Se você está online agora tem um interruptor próprio em cada conversa: Aparecer offline.',
  // Matrix and XMPP contacts online, as their servers say (lib/net-presence.ts), and our own on Matrix (components/say-typing.tsx).
  "Away":
    "Ausente",
  "Do not disturb":
    "Não incomodar",
  "Say when I am online":
    "Avisar quando estou online",
  "The others see when you are online, and when you last were. It goes through the {server} server not encrypted, so the server learns it too.":
    "Os outros veem quando você está online e quando esteve pela última vez. Passa pelo servidor {server} sem criptografia, então o servidor também fica sabendo.",
  "The others do not see when you are online. You still see it of those whose server says it.":
    "Os outros não veem quando você está online. Você ainda vê isso de quem tem um servidor que diz.",
  "Say when I open and close Erevos":
    "Avisar quando eu abrir e fechar o Erevos",
  "As Erevos opens, the contacts you talked with in the last 30 days, who show their own time too, are told so at once, each after a random wait of up to a minute, at most every 15 minutes. As it closes, those told while it was open, and those whose wait had not ended yet, are told when it closed. The server sees that something goes to them then, so it can tell when you open and close Erevos.":
    "Assim que o Erevos abre, os contatos com quem você conversou nos últimos 30 dias, que também mostram o próprio horário, ficam sabendo na hora, cada um depois de uma espera aleatória de até um minuto, no máximo a cada 15 minutos. Quando ele fecha, quem foi avisado enquanto estava aberto, e quem ainda esperava o aviso, fica sabendo quando fechou. O servidor vê que algo vai para eles nesse momento, então pode saber quando você abre e fecha o Erevos.",
  "Your time goes only with what goes to your contacts anyway: a message, a mark that theirs came or was read, or an answer while they have your chat open. The server learns nothing new.":
    "Seu horário vai só com o que já vai para seus contatos de qualquer forma: uma mensagem, uma marca de que as deles chegaram ou foram lidas, ou uma resposta enquanto eles estão com a conversa de vocês aberta. O servidor não fica sabendo nada de novo.",
  "Contacts who show online see “typing…” while you write to them, in their chat and in groups. In SPEED it goes straight from your phone to theirs once a link between them is open, so the server never sees when you write, and each phone sees the other’s internet address, as in a call. Otherwise it goes end-to-end encrypted through the server. In all chats and groups of this space.":
    "Os contatos que aparecem on-line veem “digitando…” enquanto você escreve para eles, na conversa de vocês e nos grupos. No SPEED, vai direto do seu celular para o deles assim que uma conexão entre eles se abre, então o servidor nunca vê quando você escreve, e cada celular vê o endereço de internet do outro, como numa chamada. Caso contrário, vai criptografado de ponta a ponta pelo servidor. Em todas as conversas e grupos deste espaço.",
  "No one sees when you write, in the chats and groups of this space. You still see when they write.":
    "Ninguém vê quando você escreve, nas conversas e grupos deste espaço. Você continua vendo quando eles escrevem.",
  // Whether a contact's phone takes this chat's messages (#227, lib/phone-takes.ts, components/phone-takes.tsx).
  "today at {time}":
    "hoje às {time}",
  "yesterday at {time}":
    "ontem às {time}",
  "{date} at {time}":
    "em {date} às {time}",
  "Yes · took a message {when} with Erevos closed":
    "Sim · recebeu uma mensagem {when} com o Erevos fechado",
  "Not since {when}":
    "Não · último sinal {when}",
  "Does not show":
    "Não aparece",
  "Nothing seen yet":
    "Ainda não se viu",
  "No sign from it since {when}. See why.":
    "Último sinal {when}. Veja por quê.",
  "No sign from it yet. See why.":
    "Nenhum sinal ainda. Veja por quê.",
  "Tap to see why.":
    "Toque para ver por quê.",
  "Their phone does not seem to have taken them yet":
    "O celular do contato parece ainda não ter recebido",
  "Why have they not arrived yet?":
    "Por que ainda não chegaram?",
  "This is what your phone knows. The server was not asked, and nothing was sent to your contact.":
    "Isto é o que o seu celular sabe. O servidor não foi consultado, e nada foi enviado ao seu contato.",
  "No word yet that your messages came":
    "Ainda sem sinal de que suas mensagens chegaram",
  "The server has had them since {when}, encrypted, and keeps them until their phone takes them. A phone that appears offline takes them without saying so.":
    "Elas chegaram ao servidor {when}, criptografadas, e ele as guarda até o celular do contato buscá-las. Um celular que aparece offline as busca sem avisar.",
  "Last sign from their phone: {when}":
    "Último sinal do celular do contato: {when}",
  "Their phone has given no sign yet":
    "O celular do contato ainda não deu nenhum sinal",
  "Their Erevos was last open {when}.":
    "O Erevos dele esteve aberto pela última vez {when}.",
  "In the background it has taken messages before":
    "Em segundo plano ele já recebeu mensagens antes",
  "It last took one with Erevos closed {when}.":
    "A última vez, com o Erevos fechado, foi {when}.",
  "In the background it does not seem to take messages":
    "Em segundo plano ele parece não receber mensagens",
  "It has not been seen taking a message with Erevos closed yet.":
    "Ainda não se viu ele receber uma mensagem com o Erevos fechado.",
  "Whether it takes messages in the background does not show":
    "Não aparece se ele recebe mensagens em segundo plano",
  "One of you has Last seen off, or they appear offline. It stays hidden.":
    "Um de vocês está com “Visto por último” desativado, ou este contato aparece offline. Fica oculto.",
  "Usually it is one of these: the phone is off or has no internet, Android stopped Erevos in the background, or they chose to appear offline, and then their phone does not say that messages came. They arrive as soon as it connects.":
    "Normalmente é uma destas coisas: o celular está desligado ou sem internet, o Android parou o Erevos em segundo plano, ou este contato escolheu aparecer offline, e aí o celular dele não diz que as mensagens chegaram. Elas chegam assim que ele se conectar.",
  "On their phone this is set under Settings → Notifications → In the background.":
    "No celular dele isso se ajusta em Configurações → Notificações → Em segundo plano.",
  "Takes messages in the background":
    "Recebe em segundo plano",
  "Your phone works this out by itself, from the marks that messages came, which come anyway. Nothing new is sent, to them or to the server. It shows only while both of you have Last seen on.":
    "Seu celular descobre isso sozinho, pelas marcas de que as mensagens chegaram, que vêm de qualquer forma. Nada de novo é enviado, nem ao contato nem ao servidor. Só aparece enquanto vocês dois estão com “Visto por último” ativado.",
  "Their phone":
    "O celular do contato",
  "Delivery check code":
    "Código de verificação de entrega",
  "If your messages reach the server but come late, give this code to whoever runs the server: they see how this chat’s messages wait there and when their phone last asked, even if they hide when they were last seen, never what you wrote. They will know the code came from you.":
    "Se suas mensagens chegam ao servidor mas demoram a chegar, passe este código para quem administra o servidor: ele vê como as mensagens desta conversa esperam lá e quando o celular do contato perguntou pela última vez, mesmo que o contato esconda quando esteve online, nunca o que você escreveu. Ele saberá que o código veio de você.",
};
