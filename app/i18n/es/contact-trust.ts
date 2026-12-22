// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Spanish of checking contacts in person, introducing contacts and where a contact can be reached (app/chat.tsx, lib/verify-code.ts) (i18n/es/index.ts).
export const contactTrust: Record<string, string> = {
  "Checked in person": "Comprobado en persona",
  "Checked in person on {day}, by the code on their phone, with the post-quantum keys too.": "Comprobado en persona el {day}, con el código de su teléfono, también con las claves poscuánticas.",
  "Checked in person on {day}, by the code on their phone.": "Comprobado en persona el {day}, con el código de su teléfono.",
  "Not checked in person yet.": "Aún no se ha comprobado en persona.",
  "Or check it with codes, side by side: take a photo of the code on their phone, and let them take one of this. Each phone marks the other once it matches; nothing is sent.": "O compruébalo con códigos, uno junto al otro: haz una foto del código de su teléfono y deja que hagan una del de este. Cada teléfono marca al otro cuando coincide; no se envía nada.",
  "Take a photo of their code": "Hacer una foto de su código",
  "Choose a photo of their code": "Elegir una foto de su código",
  "Take the mark off": "Quitar la marca",
  "It matches: no one is in between. Now let them take a photo of the code on this phone, so their phone checks you too.": "Coincide: no hay nadie en medio. Ahora deja que hagan una foto del código de este teléfono, para que su teléfono también te compruebe.",
  "That is the code this phone shows. Take a photo of the code on their phone.": "Ese es el código que muestra este teléfono. Haz una foto del código de su teléfono.",
  "It does not match. Someone may be in between, or it is the code of another chat. Compare the safety numbers, and ask them.": "No coincide. Puede que haya alguien en medio, o es el código de otro chat. Comparad los números de seguridad y pregúntale.",
  "That code is from a newer Erevos. Update Erevos, then take the photo again.": "Ese código es de un Erevos más nuevo. Actualiza Erevos y vuelve a hacer la foto.",
  "That QR code is not a code to check a contact by.": "Ese código QR no es un código para comprobar un contacto.",
  "Another home server ({n})": "Otro servidor de casa ({n})",
  "Each home server is a different one.": "Cada servidor de casa es uno distinto.",
  "Add another home server": "Añadir otro servidor de casa",
  "With more than one, contacts try them in this order, and Erevos takes what comes on each. Each one more makes your contact link a little longer, and its QR code a little denser.": "Con más de uno, los contactos los prueban en este orden, y Erevos recoge lo que llega a cada uno. Cada uno más hace tu enlace de contacto un poco más largo, y su código QR un poco más denso.",
  "Choose two of your contacts.": "Elige dos de tus contactos.",
  "Give both a name first: each sees the name you gave the other.": "Ponles nombre a los dos primero: cada uno ve el nombre que le diste al otro.",
  "I would like you to meet {name}. If you both say yes, Erevos makes you contacts.": "Me gustaría presentarte a {name}. Si los dos decís que sí, Erevos os hace contactos.",
  "That introduction is no longer open.": "Esa presentación ya no está abierta.",
  "Your contact link is not ready yet: you need a server, or to try again in a moment.": "Tu enlace de contacto aún no está listo: necesitas un servidor, o vuelve a intentarlo en un momento.",
  "That introduction gave no contact link.": "Esa presentación no dio ningún enlace de contacto.",
  "{name} is now a contact, introduced by {by}. Compare the safety number with theirs.": "{name} ya es un contacto, presentado por {by}. Compara el número de seguridad con el suyo.",
  "Asked both. If both say yes, they become contacts.": "Se ha preguntado a los dos. Si los dos dicen que sí, se hacen contactos.",
  "Said yes. If the other says yes too, you become contacts.": "Has dicho que sí. Si el otro también dice que sí, os hacéis contactos.",
  "Said no. The other one is not told.": "Has dicho que no. Al otro no se le dice.",
  "Introduce to a contact": "Presentar a un contacto",
  "Choose whom to introduce them to. Each is asked in your chat with them, and sees the name you gave the other; they become contacts only if both say yes. Neither learns whether the other said no.": "Elige a quién presentarle. A cada uno se le pregunta en tu chat con él y ve el nombre que le diste al otro; solo se hacen contactos si los dos dicen que sí. Ninguno sabe si el otro dijo que no.",
  "Ask both": "Preguntar a los dos",
  "{a} and {b}: both said yes.": "{a} y {b}: los dos dijeron que sí.",
  "{a} and {b}: one said no.": "{a} y {b}: uno dijo que no.",
  "{a} and {b}: waiting for their answers.": "{a} y {b}: esperando sus respuestas.",
  "{by} would like you to meet {name}": "{by} quiere presentarte a {name}",
  "If you both say yes, you become contacts, and {name} is named as {by} named them. If you say no, {name} is not told.": "Si los dos decís que sí, os hacéis contactos, y {name} queda con el nombre que le dio {by}. Si dices que no, {name} no lo sabe.",
  "Say yes": "Decir que sí",
  "Say no": "Decir que no",
  "Verified": "Verificado",
  "Added · not verified yet": "Añadido · aún sin verificar",
  "What you write to each other is end-to-end encrypted. To be sure it is them, verify when you meet: in the chat, tap their name, then Safety number.": "Lo que os escribís está cifrado de extremo a extremo. Para estar seguro de quién es, verificadlo cuando os veáis: en el chat, toca su nombre y luego Número de seguridad.",
  "Verified in person, so it is surely them. What you write to each other is end-to-end encrypted.": "Verificado en persona, así que es seguro que es esa persona. Lo que os escribís está cifrado de extremo a extremo.",
  "Contact added and verified: you both saw the same pictures. Messages to it are end-to-end encrypted.": "Contacto añadido y verificado: los dos visteis las mismas imágenes. Los mensajes a él están cifrados de extremo a extremo.",
  "The other phone gives this name. The pictures are the proof.": "Este nombre lo da el otro teléfono. La prueba son las imágenes.",
  "Their number was linked by an SMS invite. The number an SMS says it comes from can be faked: compare the code before you trust that this is them.":
    "Su número se vinculó por una invitación por SMS. El número del que dice venir un SMS se puede falsificar: compara el código antes de confiar en que es esa persona.",
  "Did you take this photo yourself?":
    "¿Tomaste tú esta foto?",
  "Choose only a photo you took yourself of the code on their phone’s screen. A picture of a code that someone sent you proves nothing: whoever is in between could have made it.":
    "Elige solo una foto que tú mismo tomaste del código en la pantalla de su teléfono. Una imagen de un código que alguien te envió no prueba nada: quien esté en medio podría haberla hecho.",
  "I took it myself":
    "La tomé yo",
};
