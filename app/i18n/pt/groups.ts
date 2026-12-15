// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Portuguese of photos, files and voice messages in group chats (i18n/pt/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Uma mensagem de voz não chegou. {error}',
  'A file goes as it is, up to 100 MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Um arquivo vai como está, até 100 MB, com tudo o que tem dentro. O servidor o guarda, criptografado, por 14 dias, para cada membro buscar.',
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
  "The group is not post-quantum: with those asked to join, it has more than 15 members. A quantum computer built later could open its messages.":
    "O grupo não é pós-quântico: com os convidados, tem mais de 15 membros. Um computador quântico construído depois poderia abrir as mensagens dele.",
  "The group is not post-quantum: no public group is. A quantum computer built later could open its messages.":
    "O grupo não é pós-quântico: nenhum grupo público é. Um computador quântico construído depois poderia abrir as mensagens dele.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "O grupo ainda não é pós-quântico: vai ser assim que todos os membros tiverem uma versão do app nova o bastante.",
};
