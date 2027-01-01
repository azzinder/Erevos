// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Spanish of photos, files and voice messages in group chats (i18n/es/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Un mensaje de voz no llegó. {error}',
  'A file goes as it is, up to {most} MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Un archivo se envía tal cual, hasta {most} MB, con todo lo que contenga. El servidor lo guarda, cifrado, 14 días, para que cada miembro lo recoja.',
  "Sent. A member whose Erevos is older and does not take files over 100 MB sees a line that asks to update it.": "Enviado. Un miembro cuyo Erevos es más antiguo y no acepta archivos de más de 100 MB ve una línea que le pide actualizarlo.",
  'Tap to play': 'Toca para reproducir',
  'Tap to open': 'Toca para abrir',
  // Who got and who read one of ours (components/group-messages.tsx, components/who-read.tsx); Who read it is in Matrix chats too.
  'Who read it': 'Quién lo leyó',
  'Each member’s phone tells you, end-to-end encrypted. A member whose Erevos is older than these marks tells nothing, and stays under Not yet.':
    'El teléfono de cada miembro te lo dice, cifrado de extremo a extremo. Un miembro cuyo Erevos es anterior a estas marcas no dice nada, y se queda en Todavía no.',
  'No one else was there when you sent it.': 'No había nadie más cuando lo enviaste.',
  'Read ✓✓✓': 'Lo leyeron ✓✓✓',
  'Reached their phone ✓✓': 'Llegó a su teléfono ✓✓',
  'Not yet': 'Todavía no',
  "Public groups stay on the phone: leave them first to move the groups.": "Los grupos públicos se quedan en el teléfono: sal de ellos primero para mover los grupos.",
  "The groups are here already.": "Los grupos ya están aquí.",
  "The groups are on their way to the other device. Try again in a moment.": "Los grupos van de camino al otro dispositivo. Inténtalo de nuevo en un momento.",
  "The groups are too large to move.": "Los grupos son demasiado grandes para moverlos.",
  "{name} is typing…":
    "{name} está escribiendo…",
  "{n} are typing…":
    "{n} están escribiendo…",
  "{a} and {b} are typing…": "{a} y {b} están escribiendo…",
  "To the message ↑": "Al mensaje ↑",
  "Answer in the thread…": "Responder en el hilo…",
  "Reactions": "Reacciones",
  "Most used first": "Más usadas primero",
  "All members": "Todos los miembros",
  "Only the admin": "Solo el administrador",
  "Who sends photos and videos": "Quién envía fotos y vídeos",
  "Phones with an Erevos from before this rule do not follow it: photos and videos they send anyway are not shown on the others.": "Los teléfonos con un Erevos de antes de esta regla no la siguen: las fotos y vídeos que envíen igualmente no se muestran a los demás.",
  "Who adds members": "Quién añade miembros",
  "Only the admin: the group takes changes from its admin alone, so no server has to put them in order.": "Solo el administrador: el grupo acepta cambios solo de su administrador, para que ningún servidor tenga que ordenarlos.",
  "Only when named": "Solo cuando me mencionan",
  "Only a message that names you with @ tells you. Calls still ring.": "Solo te avisa un mensaje que te mencione con @. Las llamadas siguen sonando.",
  "Nothing tells you, not even a message that names you. Calls still ring.": "Nada te avisa, ni siquiera un mensaje que te mencione. Las llamadas siguen sonando.",
  "Every message tells you, as the app’s settings say.": "Te avisa cada mensaje, como dicen los ajustes de la app.",
  "Only the admin sends photos and videos in this group.": "En este grupo solo el administrador envía fotos y vídeos.",
  // Post-quantum groups (#228, lib/groups.ts).
  "The group is post-quantum: not even a quantum computer will open its messages later.":
    "El grupo es poscuántico: ni siquiera un ordenador cuántico abrirá sus mensajes más adelante.",
  "The group is post-quantum now: not even a quantum computer will open its messages later.":
    "El grupo ya es poscuántico: ni siquiera un ordenador cuántico abrirá sus mensajes más adelante.",
  "A post-quantum group has {count} members at most.":
    "Un grupo poscuántico tiene como máximo {count} miembros.",
  "{who} has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.":
    "{who} tiene una versión anterior de la app, que no puede unirse a un grupo poscuántico. Cuando la actualice, vuelve a añadir a esa persona.",
  "The group is not post-quantum: with those asked to join, it has more than 30 members. A quantum computer built later could open its messages.":
    "El grupo no es poscuántico: con los invitados, tiene más de 30 miembros. Un ordenador cuántico construido más adelante podría abrir sus mensajes.",
  "The group is not post-quantum: a quantum computer built later could open its messages.":
    "El grupo no es poscuántico: un ordenador cuántico construido más adelante podría abrir sus mensajes.",
  "The group is not post-quantum any more: its admin let it grow past 30 members. What was written before stays protected. A quantum computer built later could open what is written from now on.":
    "El grupo ya no es poscuántico: su administrador lo dejó pasar de 30 miembros. Lo escrito antes sigue protegido. Un ordenador cuántico construido más adelante podría abrir lo que se escriba desde ahora.",
  "More than {count} members":
    "Más de {count} miembros",
  "A post-quantum group has {count} members at most. With more, a quantum computer built later could open what is written in it.":
    "Un grupo poscuántico tiene como máximo {count} miembros. Con más, un ordenador cuántico construido más adelante podría abrir lo que se escriba en él.",
  "Make it anyway":
    "Crearlo igualmente",
  "Let it grow":
    "Dejarlo crecer",
  "Stay post-quantum":
    "Seguir poscuántico",
  "The group is about to grow":
    "El grupo está a punto de crecer",
  "A post-quantum group has {count} members at most. It can grow up to {most}, but then it is not post-quantum: a quantum computer built later could open what is written from then on. What was written before stays protected. This cannot be undone.":
    "Un grupo poscuántico tiene como máximo {count} miembros. Puede crecer hasta {most}, pero entonces no es poscuántico: un ordenador cuántico construido más adelante podría abrir lo que se escriba desde entonces. Lo escrito antes sigue protegido. Esto no se puede deshacer.",
  "It grows once every member’s phone answered: {n} of {of} did. Until then it stays post-quantum.":
    "Crece cuando haya respondido el móvil de cada miembro: han respondido {n} de {of}. Hasta entonces sigue siendo poscuántico.",
  "Waiting for: {names}. Each needs Erevos open, and up to date. Or take them out.":
    "Faltan: {names}. Cada uno necesita Erevos abierto y actualizado. O sácalos del grupo.",
  "Only the phone that holds the group lets it grow.":
    "Solo el móvil que tiene el grupo lo deja crecer.",
  "{n} more asks to join, and waits for your answer.":
    "{n} más pide entrar y espera tu respuesta.",
  "{n} more ask to join, and wait for your answer.":
    "{n} más piden entrar y esperan tu respuesta.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "El grupo aún no es poscuántico: lo será en cuanto todos los miembros tengan una versión de la app lo bastante nueva.",
  "Colour for {name}": "Color para {name}",
  "For this group, on this device. Nobody else sees it.": "Para este grupo, en este dispositivo. Nadie más lo ve.",
};
