// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Spanish of "last seen" (lib/last-seen.ts): the chat's header and details (app/chat.tsx), and its
// part of Settings → Privacy and security (app/security.tsx, lib/settings.ts) (i18n/es/index.ts).
export const lastSeen: Record<string, string> = {
  'last seen today at {time}': 'última vez hoy a las {time}',
  'last seen yesterday at {time}': 'última vez ayer a las {time}',
  'last seen {date} at {time}': 'última vez el {date} a las {time}',
  'Last seen': 'Última vez',
  'Who sees when you last had Erevos open: off in a new space, until you turn it on':
    'Quién ve cuándo tuviste Erevos abierto por última vez: desactivado en un espacio nuevo, hasta que lo actives',
  'Your contacts see the exact time you last had Erevos open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. In all chats of this space; hidden chats have their own switch.':
    'Tus contactos ven la hora exacta en que tuviste Erevos abierto por última vez, y tú ves la suya. Va cifrada de extremo a extremo solo a ellos, nunca al servidor. En todos los chats de este espacio; los chats ocultos tienen su propio interruptor.',
  'Your contacts here see the exact time you last had these hidden chats open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. Only in these hidden chats, with a time of their own: the space’s chats have their own switch.':
    'Tus contactos de aquí ven la hora exacta en que tuviste estos chats ocultos abiertos, y tú ves la suya. Va cifrada de extremo a extremo solo a ellos, nunca al servidor. Solo en estos chats ocultos, con una hora propia: los chats del espacio tienen su propio interruptor.',
  'No one here sees when you last had these hidden chats open, and you see no one’s here either. Those who saw it lose it with your next message.':
    'Nadie de aquí ve cuándo tuviste estos chats ocultos abiertos, y tú tampoco ves la de nadie de aquí. Quienes la veían la pierden con tu siguiente mensaje.',
  'No one sees when you last had Erevos open, and you see no one’s either. Those who saw it lose it with your next message.':
    'Nadie ve cuándo tuviste Erevos abierto por última vez, y tú tampoco ves la de nadie. Quienes la veían la pierden con tu siguiente mensaje.',
  'On: your contacts see the exact time you last had Erevos open, and you see theirs.':
    'Activado: tus contactos ven la hora exacta en que tuviste Erevos abierto por última vez, y tú ves la suya.',
  'Off: no one sees when you last had Erevos open, and you see no one’s either.':
    'Desactivado: nadie ve cuándo tuviste Erevos abierto por última vez, y tú tampoco ves la de nadie.',
  'It goes end-to-end encrypted, inside what goes to your contacts anyway, never to the server. Only for the chats of this space: hidden chats have their own switch, in a chat’s details there. Whether you are online now has its own switch in each chat: Appear offline.':
    'Va cifrada de extremo a extremo, dentro de lo que ya va a tus contactos de todos modos, nunca al servidor. Solo para los chats de este espacio: los chats ocultos tienen su propio interruptor, en los detalles de un chat de allí. Si estás en línea ahora tiene su propio interruptor en cada chat: Aparecer sin conexión.',
  // Matrix and XMPP contacts online, as their servers say (lib/net-presence.ts), and our own on Matrix (components/say-typing.tsx).
  "Away":
    "Ausente",
  "Do not disturb":
    "No molestar",
  "Say when I am online":
    "Avisar cuando estoy en línea",
  "The others see when you are online, and when you last were. It goes through the {server} server not encrypted, so the server learns it too.":
    "Los demás ven cuándo estás en línea y cuándo lo estuviste por última vez. Pasa por el servidor de {server} sin cifrar, así que el servidor también lo sabe.",
  "The others do not see when you are online. You still see it of those whose server says it.":
    "Los demás no ven cuándo estás en línea. Tú sigues viéndolo de aquellos cuyo servidor lo dice.",
  "Say when I open and close Erevos":
    "Avisar cuando abro y cierro Erevos",
  "As Erevos opens, the contacts you talked with in the last 30 days, who show their own time too, are told so at once, each after a random wait of up to a minute, at most every 15 minutes. As it closes, those told while it was open, and those whose wait had not ended yet, are told when it closed. The server sees that something goes to them then, so it can tell when you open and close Erevos.":
    "En cuanto Erevos se abre, los contactos con los que hablaste en los últimos 30 días, que también muestran su propia hora, lo saben al momento, cada uno tras una espera aleatoria de hasta un minuto, como mucho cada 15 minutos. Al cerrarse, a quienes se avisó mientras estaba abierto, y a quienes aún esperaban el aviso, se les dice cuándo se cerró. El servidor ve que entonces algo va hacia ellos, así que puede saber cuándo abres y cierras Erevos.",
  "Your time goes only with what goes to your contacts anyway: a message, a mark that theirs came or was read, or an answer while they have your chat open. The server learns nothing new.":
    "Tu hora va solo con lo que va a tus contactos de todos modos: un mensaje, una marca de que los suyos llegaron o se leyeron, o una respuesta mientras tienen vuestro chat abierto. El servidor no sabe nada nuevo.",
  "Contacts who show online see “typing…” while you write to them, in their chat and in groups. In SPEED it goes straight from your phone to theirs once a link between them is open, so the server never sees when you write, and each phone sees the other’s internet address, as in a call. Otherwise it goes end-to-end encrypted through the server. In all chats and groups of this space.":
    "Los contactos que aparecen en línea ven «escribiendo…» mientras les escribes, en vuestro chat y en los grupos. En SPEED va directamente de tu teléfono al suyo en cuanto se abre un enlace entre ellos, así que el servidor nunca ve cuándo escribes, y cada teléfono ve la dirección de internet del otro, como en una llamada. Si no, va cifrado de extremo a extremo a través del servidor. En todos los chats y grupos de este espacio.",
  "No one sees when you write, in the chats and groups of this space. You still see when they write.":
    "Nadie ve cuándo escribes, en los chats y grupos de este espacio. Tú sigues viendo cuándo escriben ellos.",
  // Whether a contact's phone takes this chat's messages (#227, lib/phone-takes.ts, components/phone-takes.tsx).
  "today at {time}":
    "hoy a las {time}",
  "yesterday at {time}":
    "ayer a las {time}",
  "{date} at {time}":
    "el {date} a las {time}",
  "Yes · took a message {when} with Erevos closed":
    "Sí · recogió un mensaje {when} con Erevos cerrado",
  "Not since {when}":
    "No · última señal {when}",
  "Does not show":
    "No se muestra",
  "Nothing seen yet":
    "Aún no se ha visto",
  "No sign from it since {when}. See why.":
    "Última señal {when}. Mira por qué.",
  "No sign from it yet. See why.":
    "Aún ninguna señal. Mira por qué.",
  "Tap to see why.":
    "Toca para ver por qué.",
  "Their phone does not seem to have taken them yet":
    "Su teléfono no parece haberlos recogido todavía",
  "Why have they not arrived yet?":
    "¿Por qué no han llegado todavía?",
  "This is what your phone knows. The server was not asked, and nothing was sent to your contact.":
    "Esto es lo que sabe tu teléfono. No se preguntó al servidor ni se envió nada a tu contacto.",
  "No word yet that your messages came":
    "Aún no hay aviso de que tus mensajes llegaron",
  "The server has had them since {when}, encrypted, and keeps them until their phone takes them. A phone that appears offline takes them without saying so.":
    "El servidor los tiene desde {when}, cifrados, y los guarda hasta que su teléfono los recoja. Un teléfono que aparece desconectado los recoge sin decirlo.",
  "Last sign from their phone: {when}":
    "Última señal de su teléfono: {when}",
  "Their phone has given no sign yet":
    "Su teléfono aún no ha dado ninguna señal",
  "Their Erevos was last open {when}.":
    "Su Erevos estuvo abierto por última vez {when}.",
  "In the background it has taken messages before":
    "En segundo plano ya ha recogido mensajes antes",
  "It last took one with Erevos closed {when}.":
    "La última vez, con Erevos cerrado, {when}.",
  "In the background it does not seem to take messages":
    "En segundo plano no parece recoger mensajes",
  "It has not been seen taking a message with Erevos closed yet.":
    "Aún no se le ha visto recoger un mensaje con Erevos cerrado.",
  "Whether it takes messages in the background does not show":
    "No se muestra si recoge mensajes en segundo plano",
  "One of you has Last seen off, or they appear offline. It stays hidden.":
    "Uno de los dos tiene «Última vez» desactivado, o este contacto aparece sin conexión. Queda oculto.",
  "Usually it is one of these: the phone is off or has no internet, Android stopped Erevos in the background, or they chose to appear offline, and then their phone does not say that messages came. They arrive as soon as it connects.":
    "Suele ser una de estas cosas: el teléfono está apagado o sin internet, Android detuvo Erevos en segundo plano, o este contacto eligió aparecer sin conexión, y entonces su teléfono no dice que llegaron los mensajes. Llegan en cuanto se conecte.",
  "On their phone this is set under Settings → Notifications → In the background.":
    "En su teléfono esto se ajusta en Ajustes → Notificaciones → En segundo plano.",
  "Takes messages in the background":
    "Recibe en segundo plano",
  "Your phone works this out by itself, from the marks that messages came, which come anyway. Nothing new is sent, to them or to the server. It shows only while both of you have Last seen on.":
    "Tu teléfono lo deduce por sí mismo, a partir de las marcas de que los mensajes llegaron, que llegan de todos modos. No se envía nada nuevo, ni a tu contacto ni al servidor. Solo se muestra mientras los dos tenéis «Última vez» activado.",
  "Their phone":
    "Su teléfono",
  "Delivery check code":
    "Código de comprobación de entrega",
  "If your messages reach the server but come late, give this code to whoever runs the server: they see how this chat’s messages wait there and when their phone last asked, even if they hide when they were last seen, never what you wrote. They will know the code came from you.":
    "Si tus mensajes llegan al servidor pero tardan en llegar, da este código a quien administra el servidor: ve cómo esperan allí los mensajes de este chat y cuándo preguntó por última vez el teléfono de tu contacto, aunque oculte cuándo estuvo en línea, nunca qué escribiste. Sabrá que el código vino de ti.",
};
