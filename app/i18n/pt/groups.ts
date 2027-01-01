// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Portuguese of photos, files and voice messages in group chats (i18n/pt/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Uma mensagem de voz não chegou. {error}',
  'A file goes as it is, up to {most} MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Um arquivo vai como está, até {most} MB, com tudo o que tem dentro. O servidor o guarda, criptografado, por 14 dias, para cada membro buscar.',
  "Sent. A member whose Erevos is older and does not take files over 100 MB sees a line that asks to update it.": "Enviado. Um membro cujo Erevos é mais antigo e não aceita arquivos acima de 100 MB vê uma linha que pede para atualizar.",
  'Tap to play': 'Toque para ouvir',
  'Tap to open': 'Toque para abrir',
  // Who got and who read one of ours (components/group-messages.tsx, components/who-read.tsx); Who read it is in Matrix chats too.
  'Who read it': 'Quem leu',
  'Each member’s phone tells you, end-to-end encrypted. A member whose Erevos is older than these marks tells nothing, and stays under Not yet.':
    'O celular de cada membro avisa você, com criptografia de ponta a ponta. Um membro cujo Erevos é mais antigo que estas marcas não avisa nada e fica em Ainda não.',
  'No one else was there when you sent it.': 'Não havia mais ninguém quando você a enviou.',
  'Read ✓✓✓': 'Leram ✓✓✓',
  'Reached their phone ✓✓': 'Chegou ao celular deles ✓✓',
  'Not yet': 'Ainda não',
  "Public groups stay on the phone: leave them first to move the groups.": "Os grupos públicos ficam no celular: saia deles primeiro para mover os grupos.",
  "The groups are here already.": "Os grupos já estão aqui.",
  "The groups are on their way to the other device. Try again in a moment.": "Os grupos estão a caminho do outro dispositivo. Tente de novo em instantes.",
  "The groups are too large to move.": "Os grupos são grandes demais para mover.",
  "{name} is typing…":
    "{name} está digitando…",
  "{n} are typing…":
    "{n} estão digitando…",
  "{a} and {b} are typing…": "{a} e {b} estão digitando…",
  "To the message ↑": "Para a mensagem ↑",
  "Answer in the thread…": "Responder no tópico…",
  "Reactions": "Reações",
  "Most used first": "Mais usadas primeiro",
  "All members": "Todos os membros",
  "Only the admin": "Só o administrador",
  "Who sends photos and videos": "Quem envia fotos e vídeos",
  "Phones with an Erevos from before this rule do not follow it: photos and videos they send anyway are not shown on the others.": "Celulares com um Erevos de antes desta regra não a seguem: fotos e vídeos que eles enviam mesmo assim não aparecem para os outros.",
  "Who adds members": "Quem adiciona membros",
  "Only the admin: the group takes changes from its admin alone, so no server has to put them in order.": "Só o administrador: o grupo aceita mudanças apenas do administrador, para que nenhum servidor precise colocá-las em ordem.",
  "Only when named": "Só quando me mencionam",
  "Only a message that names you with @ tells you. Calls still ring.": "Só uma mensagem que menciona você com @ avisa você. As chamadas continuam tocando.",
  "Nothing tells you, not even a message that names you. Calls still ring.": "Nada avisa você, nem uma mensagem que menciona você. As chamadas continuam tocando.",
  "Every message tells you, as the app’s settings say.": "Cada mensagem avisa você, como dizem as configurações do app.",
  "Only the admin sends photos and videos in this group.": "Neste grupo só o administrador envia fotos e vídeos.",
  // Post-quantum groups (#228, lib/groups.ts).
  "The group is post-quantum: not even a quantum computer will open its messages later.":
    "O grupo é pós-quântico: nem um computador quântico vai abrir as mensagens dele depois.",
  "The group is post-quantum now: not even a quantum computer will open its messages later.":
    "O grupo agora é pós-quântico: nem um computador quântico vai abrir as mensagens dele depois.",
  "A post-quantum group has {count} members at most.":
    "Um grupo pós-quântico tem no máximo {count} membros.",
  "{who} has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.":
    "{who} tem uma versão anterior do app, que não pode entrar em um grupo pós-quântico. Adicione essa pessoa de novo quando ela atualizar o app.",
  "The group is not post-quantum: with those asked to join, it has more than 30 members. A quantum computer built later could open its messages.":
    "O grupo não é pós-quântico: com os convidados, tem mais de 30 membros. Um computador quântico construído depois poderia abrir as mensagens dele.",
  "The group is not post-quantum: a quantum computer built later could open its messages.":
    "O grupo não é pós-quântico: um computador quântico construído depois poderia abrir as mensagens dele.",
  "The group is not post-quantum any more: its admin let it grow past 30 members. What was written before stays protected. A quantum computer built later could open what is written from now on.":
    "O grupo já não é pós-quântico: o administrador deixou-o passar dos 30 membros. O que foi escrito antes continua protegido. Um computador quântico construído depois poderia abrir o que se escreve a partir de agora.",
  "More than {count} members":
    "Mais de {count} membros",
  "A post-quantum group has {count} members at most. With more, a quantum computer built later could open what is written in it.":
    "Um grupo pós-quântico tem no máximo {count} membros. Com mais, um computador quântico construído depois poderia abrir o que nele se escreve.",
  "Make it anyway":
    "Criar mesmo assim",
  "Let it grow":
    "Deixar crescer",
  "Stay post-quantum":
    "Continuar pós-quântico",
  "The group is about to grow":
    "O grupo está prestes a crescer",
  "A post-quantum group has {count} members at most. It can grow up to {most}, but then it is not post-quantum: a quantum computer built later could open what is written from then on. What was written before stays protected. This cannot be undone.":
    "Um grupo pós-quântico tem no máximo {count} membros. Pode crescer até {most}, mas então não é pós-quântico: um computador quântico construído depois poderia abrir o que se escreve a partir daí. O que foi escrito antes continua protegido. Isto não se pode desfazer.",
  "It grows once every member’s phone answered: {n} of {of} did. Until then it stays post-quantum.":
    "Cresce quando o telemóvel de cada membro tiver respondido: responderam {n} de {of}. Até lá continua pós-quântico.",
  "Waiting for: {names}. Each needs Erevos open, and up to date. Or take them out.":
    "Faltam: {names}. Cada um precisa do Erevos aberto e atualizado. Ou tira-os do grupo.",
  "Only the phone that holds the group lets it grow.":
    "Só o telemóvel que tem o grupo o deixa crescer.",
  "{n} more asks to join, and waits for your answer.":
    "Mais {n} pede para entrar e espera a tua resposta.",
  "{n} more ask to join, and wait for your answer.":
    "Mais {n} pedem para entrar e esperam a tua resposta.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "O grupo ainda não é pós-quântico: vai ser assim que todos os membros tiverem uma versão do app nova o bastante.",
  "Colour for {name}": "Cor para {name}",
  "For this group, on this device. Nobody else sees it.": "Para este grupo, neste aparelho. Ninguém mais vê.",
};
