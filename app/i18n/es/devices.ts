// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Spanish of linked devices: the account on the phone and on a computer (lib/devices.ts, app/devices.tsx; i18n/es/index.ts).
export const devices: Record<string, string> = {
  // Linking and the links (lib/devices.ts).
  Computer: 'Ordenador',
  'Linked devices could not open.': 'No se han podido abrir los dispositivos vinculados.',
  'That device is linked already.': 'Ese dispositivo ya está vinculado.',
  'That is not a code from Linked devices.': 'Eso no es un código de «Dispositivos vinculados».',
  'The code changed. Compare it again.': 'El código ha cambiado. Vuelve a compararlo.',
  'This device is no longer linked to a phone.': 'Este dispositivo ya no está vinculado a un teléfono.',
  'This is a linked device. Link from the phone that holds the account.': 'Este es un dispositivo vinculado. Vincula desde el teléfono que tiene la cuenta.',
  'This space has chats of its own. Link from a space with none, such as one that opens with a new password.':
    'Este espacio tiene chats propios. Vincula desde un espacio sin ninguno, como uno que se abra con una contraseña nueva.',
  'This space is linked already.': 'Este espacio ya está vinculado.',
  'These hidden chats are linked already.': 'Estos chats ocultos ya están vinculados.',
  'These hidden chats have chats of their own. Link from hidden chats with none, such as those a new PIN sets.':
    'Estos chats ocultos tienen chats propios. Vincula desde chats ocultos sin ninguno, como los que abre un PIN nuevo.',
  'Too long to go through the phone.': 'Demasiado largo para pasar por el teléfono.',
  'Type the server address in Server first: linked devices reach this phone through it.':
    'Escribe primero la dirección del servidor en «Servidor»: los dispositivos vinculados llegan a este teléfono a través de él.',
  '{n} devices are linked already, the most there can be.': 'Ya hay {n} dispositivos vinculados, el máximo posible.',

  // The menu, and the chat on a linked device (app/index.tsx, app/chat.tsx).
  'Linked devices': 'Dispositivos vinculados',
  'Not sent by the phone': 'El teléfono no lo envió',
  'These chats came from a linked device’s backup: you can read them here, but not write in them. To write, link this device to the phone again, in Linked devices.':
    'Estos chats vienen de la copia de seguridad de un dispositivo vinculado: puedes leerlos aquí, pero no escribir en ellos. Para escribir, vuelve a vincular este dispositivo al teléfono en Dispositivos vinculados.',
  'This account on a computer or in a browser too': 'Esta cuenta también en un ordenador o en un navegador',
  "This chat is the phone's: move it into hidden chats there.": 'Este chat es del teléfono: muévelo a los chats ocultos desde ahí.',
  'These hidden chats are linked to a phone: move the chat into them there.':
    'Estos chats ocultos están vinculados a un teléfono: mueve el chat a ellos desde ahí.',
  "This chat is the phone's: move it out of the hidden chats there.": 'Este chat es del teléfono: sácalo de los chats ocultos desde ahí.',

  // A call answered on another device of the account (components/call-screen.tsx, lib/call-lines.ts).
  'Answered on another device': 'Respondida en otro dispositivo',
  'answered on another device': 'respondida en otro dispositivo',

  // Linked devices (app/devices.tsx).
  'All of it': 'Todos',
  'The last month': 'El último mes',
  'The last week': 'La última semana',
  None: 'Ninguno',
  'Web browser': 'Navegador web',
  'Code copied. Paste it on the phone in Settings → Data and devices → Linked devices.': 'Código copiado. Pégalo en el teléfono, en «Ajustes → Datos y dispositivos → Dispositivos vinculados».',
  'Code copied. Paste it on the phone, in Linked devices of the same hidden chats.':
    'Código copiado. Pégalo en el teléfono, en «Dispositivos vinculados» de los mismos chats ocultos.',
  'Linked. The chats come from the phone, and with them the messages it chose to bring over.':
    'Vinculado. Los chats llegan desde el teléfono, y con ellos los mensajes que se eligió traer.',
  'Not linked. Someone else may have read the code. Make a new one, and link again.':
    'No vinculado. Puede que otra persona haya leído el código. Crea uno nuevo y vuelve a vincular.',
  'Now the computer shows a code too. If it is {code}, tap They match there.': 'Ahora el ordenador también muestra un código. Si es {code}, toca «Coinciden» ahí.',
  'Unlink this device': 'Desvincular este dispositivo',
  'Unlink {name}': 'Desvincular {name}',
  "The account's chats leave this device, messages and all, and so do the accounts it brought over from the phone. The phone keeps them.":
    'Los chats de la cuenta salen de este dispositivo, con todos sus mensajes, igual que las cuentas que trajo del teléfono. El teléfono los conserva.',
  'Nothing more goes to it, and nothing it sends is taken. What it has stays on it, behind its own lock.':
    'Ya no se le envía nada, y no se acepta nada de lo que envíe. Lo que tiene se queda en él, tras su propio bloqueo.',
  'Unlinked.': 'Desvinculado.',
  'Unlinked here. The phone was not told: unlink this device there too.': 'Desvinculado aquí. El teléfono no se ha enterado: desvincula este dispositivo también desde ahí.',
  'Unlinked: it gets nothing more. The server did not answer, so the device was not told yet. Erevos tells it again by itself for two weeks.': 'Desvinculado: ya no recibe nada. El servidor no respondió, así que el dispositivo aún no se ha enterado. Erevos se lo vuelve a decir por sí solo durante dos semanas.',
  'The messages go to it now. What it has already is not kept twice.': 'Ahora se le envían los mensajes. Lo que ya tiene no se guarda dos veces.',
  'Messages to bring over': 'Mensajes que traer',
  'Photos and files too': 'También fotos y archivos',
  'This device has the chats and groups of the phone that holds the account. What you write here goes through the phone, which has to be on and reach the server. Calls ring here too. New groups, public groups and group calls stay on the phone for now.':
    'Este dispositivo tiene los chats y los grupos del teléfono que tiene la cuenta. Lo que escribes aquí pasa por el teléfono, que tiene que estar encendido y llegar al servidor. Las llamadas también suenan aquí. Por ahora, los grupos nuevos, los grupos públicos y las llamadas de grupo se quedan en el teléfono.',
  'These hidden chats have the chats and groups of the same hidden chats on the phone that holds the account. What you write here goes through the phone, which has to be on and reach the server, with these hidden chats open or receiving while closed there. Calls ring here too. New groups and group calls stay on the phone for now.':
    'Estos chats ocultos tienen los chats y los grupos de los mismos chats ocultos del teléfono que tiene la cuenta. Lo que escribes aquí pasa por el teléfono, que tiene que estar encendido y llegar al servidor, con estos chats ocultos abiertos allí o recibiendo estando cerrados. Las llamadas también suenan aquí. Por ahora, los grupos nuevos y las llamadas de grupo se quedan en el teléfono.',
  'Make or join groups on the phone that holds this account.': 'Crea grupos o únete a ellos desde el teléfono que tiene esta cuenta.',
  'Group calls ring on the phone that holds this account, for now. Call from there.':
    'Por ahora, las llamadas de grupo suenan en el teléfono que tiene esta cuenta. Llama desde ahí.',
  Link: 'Vincular',
  Devices: 'Dispositivos',
  'Linked {when}.': 'Vinculado el {when}.',
  'Waiting for They match to be tapped on it.': 'Esperando a que se toque «Coinciden» en él.',
  'Bring over': 'Traer',
  'Bring over messages again': 'Volver a traer los mensajes',
  'Signed in as {name}: this device has a token of its own there. Now tap Link to my phone.':
    'Sesión iniciada como {name}: este dispositivo tiene ahí un token propio. Ahora toca «Vincular a mi teléfono».',
  'Link a computer to this phone': 'Vincular un ordenador a este teléfono',
  "On the computer, open Settings → Data and devices → Linked devices → Link to my phone. Then scan its code with this phone's camera, or copy it there and paste it here.":
    'En el ordenador, abre «Ajustes → Datos y dispositivos → Dispositivos vinculados → Vincular a mi teléfono». Luego escanea su código con la cámara de este teléfono, o cópialo ahí y pégalo aquí.',
  "On the computer, open the same hidden chats with their PIN, then Linked devices → Link to my phone in them. Then scan its code with this phone's camera while these hidden chats are open, or copy it there and paste it here.":
    'En el ordenador, abre los mismos chats ocultos con su PIN y luego, dentro de ellos, «Dispositivos vinculados → Vincular a mi teléfono». Después escanea su código con la cámara de este teléfono mientras estos chats ocultos están abiertos, o cópialo allí y pégalo aquí.',
  'Code from the computer': 'Código del ordenador',
  Next: 'Siguiente',
  'Link to my phone': 'Vincular a mi teléfono',
  'The phone read the code. Does it show this one too?': 'El teléfono ha leído el código. ¿Muestra también este?',
  'They match': 'Coinciden',
  'They differ': 'No coinciden',
  'On the phone that holds the account, scan this code with the camera, or paste it in Settings → Data and devices → Linked devices. This space must have no chats of its own.':
    'En el teléfono que tiene la cuenta, escanea este código con la cámara, o pégalo en «Ajustes → Datos y dispositivos → Dispositivos vinculados». Este espacio no debe tener chats propios.',
  'On the phone that holds the account, open the same hidden chats with their PIN, then scan this code with the camera, or paste it in Linked devices in them. These hidden chats must have no chats of their own.':
    'En el teléfono que tiene la cuenta, abre los mismos chats ocultos con su PIN y luego escanea este código con la cámara, o pégalo en sus «Dispositivos vinculados». Estos chats ocultos no deben tener chats propios.',
  'Copy the code': 'Copiar el código',
  'Share the code': 'Compartir el código',
  'Waiting for the phone. The code works for half an hour.': 'Esperando al teléfono. El código vale durante media hora.',
  'Use this when this device is the computer: its chats become those of the phone that holds the account.':
    'Usa esto cuando este dispositivo sea el ordenador: sus chats pasan a ser los del teléfono que tiene la cuenta.',
  'Use this when this device is the computer: these hidden chats become those of the same hidden chats on the phone that holds the account.':
    'Úsalo cuando este dispositivo sea el ordenador: estos chats ocultos pasan a ser los mismos chats ocultos del teléfono que tiene la cuenta.',
  'The phone answers on a queue of this device on a server: the one the phone uses, or any other. If the server asks for a token, sign in when it offers that, or type one.':
    'El teléfono responde en una cola de este dispositivo en un servidor: el que usa el teléfono, u otro cualquiera. Si el servidor pide un token, inicia sesión cuando lo ofrezca, o escribe uno.',
  'Name of this device': 'Nombre de este dispositivo',
  'Tap Link to my phone, and a QR code for the phone shows here.': 'Toca «Vincular a mi teléfono» y aquí aparece un código QR para el teléfono.',
  'Send the accounts to {name}': 'Enviar las cuentas a {name}',
  "This space's Matrix, XMPP and Nostr accounts go to it, end-to-end encrypted, and it signs in to each as a new device. Once unlinked, it signs out of them.":
    'Las cuentas de Matrix, XMPP y Nostr de este espacio se le envían, cifradas de extremo a extremo, y él inicia sesión en cada una como un dispositivo nuevo. Una vez desvinculado, cierra sesión en ellas.',
  "These hidden chats' own Matrix, XMPP and Nostr accounts go to it, end-to-end encrypted, into the same hidden chats there, and it signs in to each as a new device. Once unlinked, it signs out of them.":
    'Las cuentas propias de Matrix, XMPP y Nostr de estos chats ocultos van a él, cifradas de extremo a extremo, a los mismos chats ocultos de allí, y él inicia sesión en cada una como dispositivo nuevo. Al desvincularse, cierra la sesión en ellas.',
  'Sent to {name}: {accounts}.': 'Enviado a {name}: {accounts}.',
  'Nothing went: this space has no Matrix, XMPP or Nostr account, or too much waits for that device already.':
    'No se envió nada: este espacio no tiene ninguna cuenta de Matrix, XMPP ni Nostr, o ya hay demasiado esperando a ese dispositivo.',
  'Nothing went: these hidden chats have no Matrix, XMPP or Nostr account of their own, or too much waits for that device already.':
    'No se envió nada: estos chats ocultos no tienen cuenta propia de Matrix, XMPP ni Nostr, o ya espera demasiado para ese dispositivo.',
  'Accounts from the phone': 'Cuentas del teléfono',
  'Matrix: {id}, signed in here as a new device.': 'Matrix: {id}, con la sesión iniciada aquí como un dispositivo nuevo.',
  'Matrix: sign in to {id} here once, with its password. Its keys come from the phone, so no Security Key or check by emoji is needed.':
    'Matrix: inicia sesión aquí una vez en {id}, con su contraseña. Sus claves vienen del teléfono, así que no hace falta clave de seguridad ni comprobar con emojis.',
  'Sign in to Matrix': 'Iniciar sesión en Matrix',
  'XMPP: {id}, signed in here as a new device.': 'XMPP: {id}, con la sesión iniciada aquí como un dispositivo nuevo.',
  'Nostr: the key of the Nostr chats is here too.': 'Nostr: la clave de los chats de Nostr también está aquí.',
  'Not brought over yet: {accounts}. Tried again each time this space opens.':
    'Aún sin traer: {accounts}. Se vuelve a intentar cada vez que se abre este espacio.',
  'Not brought over yet: {accounts}. Tried again each time these hidden chats open.':
    'Aún sin traer: {accounts}. Se vuelve a intentar cada vez que se abren estos chats ocultos.',
  'Once this device is unlinked, it signs out of the accounts it brought over.':
    'Cuando se desvincule este dispositivo, cerrará sesión en las cuentas que trajo.',
  'Send the accounts': 'Enviar las cuentas',
  "The groups come back to this phone once the device that holds them hears it.": "Los grupos vuelven a este teléfono en cuanto lo sepa el dispositivo que los tiene.",
  "The groups go to {name} once it hears it.": "Los grupos van a {name} en cuanto lo sepa.",
  "Groups stay on": "Los grupos están en",
  "Moving: both devices have to be on.": "Se están moviendo: los dos dispositivos tienen que estar encendidos.",
  "The keys of the groups are on one device at a time, never copied. There, groups work with the phone off; the other devices write in them through it, so it has to be on. Moving them needs both on, and the server. Public groups stay on the phone.": "Las claves de los grupos están en un solo dispositivo a la vez, nunca copiadas. Allí los grupos funcionan con el teléfono apagado; los otros dispositivos escriben en ellos a través de él, así que tiene que estar encendido. Para moverlos hacen falta los dos encendidos, y el servidor. Los grupos públicos se quedan en el teléfono.",
  "The groups are held here": "Los grupos están aquí",
  "Groups work on this device with the phone off, and you can make new ones here. The phone and the other devices write in them through this one, so it has to be on.": "Los grupos funcionan en este dispositivo con el teléfono apagado, y puedes crear grupos nuevos aquí. El teléfono y los otros dispositivos escriben en ellos a través de este, así que tiene que estar encendido.",
  "The groups are held on this device. On the phone, move them back to it first, under Groups stay on.": "Los grupos están en este dispositivo. En el teléfono, devuélvelos primero allí, en Los grupos están en.",
  "The groups are held on {name}. Move them back to this phone first, under Groups stay on.": "Los grupos están en {name}. Devuélvelos primero a este teléfono, en Los grupos están en.",
  "That device is no longer linked.": "Ese dispositivo ya no está vinculado.",
  "The groups go to the other device through the server. Type its address in Server first.": "Los grupos van al otro dispositivo a través del servidor. Escribe primero su dirección en Servidor.",
  "Unlink all the same?": "¿Desvincular de todos modos?",
  "Unlinked now, the groups go from this device, and the phone shows each as left.": "Al desvincular, los grupos se van de este dispositivo y el teléfono muestra cada uno como abandonado.",
  "Unlinked now, this phone shows each of the groups as left, unless they are still on their way to it: those stay here. Do it if the device is lost.": "Al desvincular, este teléfono muestra cada grupo como abandonado, salvo los que aún van de camino hacia él: esos se quedan aquí. Hazlo si perdiste el dispositivo.",
  "A device whose Erevos is older cannot hold them: update it there first.": "Un dispositivo con un Erevos más antiguo no puede guardarlos: actualízalo allí primero.",
  "{name} has an older Erevos: update it there first.": "{name} tiene un Erevos más antiguo: actualízalo allí primero.",
  "The other device could not take the groups: they stay here.": "El otro dispositivo no pudo recibir los grupos: se quedan aquí.",

  // Linking with the short code (components/quick-link.tsx, lib/link-nostr.ts).
  'Inside hidden chats, link with the code Link to my phone shows inside the same hidden chats on the computer.':
    'Dentro de los chats ocultos, vincula con el código que muestra «Vincular a mi teléfono» dentro de los mismos chats ocultos en el ordenador.',
  '{why} Link this way instead: sign in to the server below, then tap Link to my phone.':
    '{why} Vincula de otra forma: inicia sesión en el servidor de abajo y toca «Vincular a mi teléfono».',
  'Link another way':
    'Vincular de otra forma',
  'The phone that answered is not the one that read the code. Make a new code, and link again.':
    'El teléfono que respondió no es el que leyó el código. Crea un código nuevo y vincula de nuevo.',
  'The phone answered, but this computer could not use its server: {error}':
    'El teléfono respondió, pero este ordenador no pudo usar su servidor: {error}',
  'The phone answered. Setting up this computer…':
    'El teléfono respondió. Preparando este ordenador…',
  'Linking with the phone…':
    'Vinculando con el teléfono…',
  'Keep both open for a moment. Nothing has to be typed or compared.':
    'Deja ambos abiertos un momento. No hay que escribir ni comparar nada.',
  'Scan this with the phone that holds the account, then tap Link on the phone. Nothing else.':
    'Escanea esto con el teléfono que tiene la cuenta y toca «Vincular» en el teléfono. Nada más.',
  'Making the code…':
    'Creando el código…',
  'The phone sends this computer what it needs through Nostr, end-to-end encrypted. The code works for half an hour.':
    'El teléfono envía a este ordenador lo que necesita a través de Nostr, cifrado de extremo a extremo. El código funciona media hora.',
  'The computer did not answer. On it, tap Link another way and sign in to the server there, then scan its code again.':
    'El ordenador no respondió. En él, toca «Vincular de otra forma», inicia sesión en el servidor allí y escanea su código de nuevo.',
  'Linked to {name}. The chats go to it now.':
    'Vinculado a {name}. Los chats van ahora a él.',
  'Link {name} to this phone?':
    '¿Vincular {name} a este teléfono?',
  'Link only a computer of yours, whose code you scanned just now. It gets the chats of this space and the messages chosen below.':
    'Vincula solo un ordenador tuyo, cuyo código acabas de escanear. Recibe los chats de este espacio y los mensajes elegidos abajo.',
  'Waiting for the computer…':
    'Esperando al ordenador…',
  'No Nostr server could be reached.':
    'No se pudo llegar a ningún servidor de Nostr.',
  'The Nostr server did not take it.':
    'El servidor de Nostr no lo aceptó.',
  'No Nostr server took it.':
    'Ningún servidor de Nostr lo aceptó.',
  'Asked. On {name}, tap Link again: it links to this phone and keeps its chats.':
    'Pedido. En {name}, toca «Volver a vincular»: se vincula a este teléfono y conserva sus chats.',
  'Let go of {name}':
    'Olvidar {name}',
  'It is asked nothing from this phone. To link it later, link it as the first time.':
    'Este teléfono ya no le pide nada. Para vincularlo más tarde, vincúlalo como la primera vez.',
  'Let go':
    'Olvidar',
  'Said yes. Once the phone hears it, this device is linked to it again.':
    'Dijiste que sí. En cuanto el teléfono lo sepa, este dispositivo vuelve a estar vinculado a él.',
  '{name} asks to link again':
    '{name} pide volver a vincular',
  'A backup of the phone was put back on {name}, which asked {when}. If you did that, link this device to it: it keeps its chats and gets what came since, and the phone before gets nothing more from it. If not, tap Not now: it stays linked as it is.':
    'Se restauró una copia de seguridad del teléfono en {name}, que lo pidió el {when}. Si lo hiciste tú, vincula este dispositivo a él: conserva sus chats y recibe lo que llegó desde entonces, y el teléfono anterior ya no recibe nada de él. Si no, toca «Ahora no»: sigue vinculado como está.',
  'Waiting for {name}: it has to be on.':
    'Esperando a {name}: tiene que estar encendido.',
  'Link again':
    'Volver a vincular',
  'From the backup':
    'De la copia de seguridad',
  'These devices were linked to the phone this backup was made on. Ask only those that are still yours: each shows the ask, and links to this phone once Link again is tapped on it. It keeps its chats, and gets what came since.':
    'Estos dispositivos estaban vinculados al teléfono en que se hizo esta copia de seguridad. Pide solo a los que siguen siendo tuyos: cada uno muestra la petición y se vincula a este teléfono en cuanto se toca «Volver a vincular» en él. Conserva sus chats y recibe lo que llegó desde entonces.',
  'It said yes. Linking…':
    'Dijo que sí. Vinculando…',
  'Asked {when}. Waiting for Link again to be tapped on it.':
    'Pedido el {when}. Esperando a que se toque «Volver a vincular» en él.',
  'Linked there {when}.':
    'Vinculado allí el {when}.',
  'Not asked yet.':
    'Aún no se ha pedido.',
  'Ask to link again':
    'Pedir que vuelva a vincularse',
  'The phone no longer asks this device to link again.':
    'El teléfono ya no pide a este dispositivo que vuelva a vincularse.',
  '{name} asks this device to link again, as a backup of the phone was put back there. If you did that, tap Link again in Linked devices.':
    '{name} pide a este dispositivo que vuelva a vincularse, porque allí se restauró una copia de seguridad del teléfono. Si lo hiciste tú, toca «Volver a vincular» en Dispositivos vinculados.',
  'The phone this backup was made on had linked devices. In Linked devices, ask those that are yours to link again: each keeps its chats.':
    'El teléfono en que se hizo esta copia de seguridad tenía dispositivos vinculados. En Dispositivos vinculados, pide a los que son tuyos que vuelvan a vincularse: cada uno conserva sus chats.',
  "The Collection too": "La Colección también",
  "SMS too": "Los SMS también",
  "Your PIN, fingerprint, the phone’s permissions and LoRa stay on each device. Signal, Telegram, Messenger and Session keep their own rules.": "Tu PIN, la huella, los permisos del teléfono y LoRa se quedan en cada dispositivo por separado. Signal, Telegram, Messenger y Session mantienen sus propias reglas.",
  "{name} seems to be off": "{name} parece apagado",
  "Last heard from {last}. Contacts on this version of Erevos still write to you here, and you to them. Contacts on older versions, public groups and linking a new device wait until it is on.": "Última vez {last}. Los contactos con esta versión de Erevos te siguen escribiendo aquí, y tú a ellos. Los contactos con versiones anteriores, los grupos públicos y vincular un dispositivo nuevo esperan a que se encienda.",
  "Your messages are here": "Tus mensajes están aquí",
  "Some older messages did not come": "Algunos mensajes antiguos no llegaron",
  "{n} messages came from the phone. Others were lost on the way, and are still on the phone. To bring them, open there {devices} → this device → {security} → {advanced} → {again}, and choose «{all}». What is here already is not kept twice.": "Llegaron {n} mensajes del teléfono. Otros se perdieron por el camino y siguen en el teléfono. Para traerlos, abre allí {devices} → este dispositivo → {security} → {advanced} → {again}, y elige «{all}». Lo que ya está aquí no se guarda dos veces.",
  "Bringing over your messages…": "Trayendo tus mensajes…",
  "{n} messages came from the phone. From now on everything comes here as it does there.": "Llegaron {n} mensajes del teléfono. A partir de ahora todo llega aquí igual que allí.",
  "{n} so far. You can use Erevos meanwhile: what is new comes at once, the older messages follow.": "{n} hasta ahora. Puedes usar Erevos mientras tanto: lo nuevo llega al momento, los mensajes antiguos siguen.",
  "These hidden chats get a server queue of their own as you tap Link to my phone: nothing to set first.": "Estos chats ocultos reciben una cola propia en el servidor al tocar Vincular a mi teléfono: no hay nada que ajustar antes.",
  // A lost device (#137, lib/lost-device.ts, app/devices.tsx).
  "Holds the account": "Tiene la cuenta",
  "Trusted": "De confianza",
  "Unlinked": "Desvinculado",
  "Nothing new goes to it, and what it sends is not taken.": "Ya no le llega nada nuevo, y lo que envíe no se acepta.",
  "Your contacts get the list of your devices without it.": "Tus contactos reciben la lista de tus dispositivos sin él.",
  "When it goes online, it is told, and erases the account’s chats by itself.": "Cuando se conecte a internet, se entera y borra por sí solo los chats de la cuenta.",
  "Until then, what it had stays on it, behind its own PIN. Kept offline, it stays.": "Hasta entonces, lo que tenía se queda en él, tras su propio PIN. Si lo mantienen sin conexión, se queda.",
  "If its PIN was easy to guess, change the passwords of the accounts it was signed in to.": "Si su PIN era fácil de adivinar, cambia las contraseñas de las cuentas en las que tenía sesión.",
  "Contacts on this version of Erevos still write to you here, and you to them.": "Los contactos con esta versión de Erevos te siguen escribiendo aquí, y tú a ellos.",
  "From here you cannot unlink other devices. Only the phone can, or a new phone with your backup.": "Desde aquí no puedes desvincular otros dispositivos. Solo puede el teléfono, o un teléfono nuevo con tu copia de seguridad.",
  "Contacts on older versions, public groups and linking a new device wait for the phone.": "Los contactos con versiones antiguas, los grupos públicos y vincular un dispositivo nuevo esperan al teléfono.",
  "The lost phone keeps the account’s keys behind its own PIN: Erevos cannot take them back from it.": "El teléfono perdido guarda las claves de la cuenta tras su propio PIN: Erevos no puede quitárselas.",
  "On a new phone, install Erevos and put back your backup.": "En un teléfono nuevo, instala Erevos y restaura tu copia de seguridad.",
  "In Linked devices there, ask to link again only the devices you have in your hands. Let go of the others.": "Allí, en Dispositivos vinculados, pide volver a vincular solo los dispositivos que tienes en tus manos. Suelta los demás.",
  "Once this computer is linked to the new phone, it takes nothing more from the lost one.": "En cuanto este ordenador se vincule al teléfono nuevo, ya no acepta nada del perdido.",
  "I lost a device": "He perdido un dispositivo",
  "What was lost?": "¿Qué se perdió?",
  "A computer or tablet": "Un ordenador o tableta",
  "You unlink it from here, now.": "Lo desvinculas desde aquí, ahora.",
  "My phone": "Mi teléfono",
  "What happens, and what you do from another device.": "Qué pasa, y qué haces desde otro dispositivo.",
  "Which one?": "¿Cuál?",
  "Happens at once": "Pasa al momento",
  "Does not happen": "No pasa",
  "Unlink now": "Desvincular ahora",
  "Unlinked {when}. It gets nothing new.": "Desvinculado {when}. No recibe nada nuevo.",
  "I lost my phone": "He perdido mi teléfono",
  "What you do": "Qué haces",
  "This phone holds the account. If you lose it, open Linked devices on a linked computer and tap I lost my phone. Then:": "Este teléfono tiene la cuenta. Si lo pierdes, abre Dispositivos vinculados en un ordenador vinculado y toca He perdido mi teléfono. Luego:",
  "Hidden chats link on their own, from inside them, with their own PIN: they do not show here. The PIN, fingerprint, permissions and LoRa stay on each device.": "Los chats ocultos se vinculan aparte, desde dentro, con su propio PIN: no aparecen aquí. El PIN, la huella, los permisos y LoRa se quedan en cada dispositivo.",
  // Quick link checked by eye (#140, components/quick-link.tsx).
  "Check with a safety code": "Comprobar con un código de seguridad",
  "Both screens show a code, and the computer is linked only once you tap They match on it. It makes sure this is your own computer, not another that photographed its code.": "Ambas pantallas muestran un código, y el ordenador se vincula solo cuando tocas «Coinciden» en él. Así te aseguras de que es tu propio ordenador, no otro que fotografió su código.",
  "Keep both open for a moment: a code to compare comes on both screens.": "Mantén ambos abiertos un momento: aparece un código para comparar en las dos pantallas.",
  "Only on each phone: the PIN, fingerprint, permissions, LoRa and the contacts you verified in person. Never copied.": "Solo en cada teléfono: el PIN, la huella, los permisos, LoRa y los contactos que verificaste en persona. Nunca se copian.",
  "Waiting for the phone to confirm": "Esperando que el teléfono lo confirme",
  "Matrix needs signing in here": "Matrix necesita iniciar sesión aquí",
  "Not brought over yet: {accounts}": "Aún no traídas: {accounts}",
  "Matrix, XMPP and Nostr from the phone; Telegram, Signal, Messenger and Session sign in here": "Matrix, XMPP y Nostr del teléfono; Telegram, Signal, Messenger y Session inician sesión aquí",
  "My devices": "Mis dispositivos",
  "Your chats, the same on phone and computer. The account stays on the phone {name}.": "Tus chats, iguales en el teléfono y el ordenador. La cuenta se queda en el teléfono {name}.",
  "What is the same on this device": "Qué es igual en este dispositivo",
  "Language, look and Last seen.": "Idioma, aspecto y «Última vez».",
  "The phone": "El teléfono",
  "Holds the account · last heard {last}": "Tiene la cuenta · última vez {last}",
  "Link a new device": "Vincular un dispositivo nuevo",
  "On the computer, open the same hidden chats, then Link to my phone in them.": "En el ordenador, abre los mismos chats ocultos y, dentro, toca Vincular a mi teléfono.",
  "On the computer, open Erevos and tap Link to my phone.": "En el ordenador, abre Erevos y toca Vincular a mi teléfono.",
  "Scan its code with this phone, or copy it there and paste it here.": "Escanea su código con este teléfono, o cópialo allí y pégalo aquí.",
  "Compare the numbers: link only if the computer shows the same.": "Compara los números: vincula solo si el ordenador muestra los mismos.",
  "Once you tap Link, {name} shows this code. Link only if it shows the same:": "Al tocar Vincular, {name} muestra este código. Vincula solo si muestra el mismo:",
  "What goes to the computer": "Qué va al ordenador",
  "Security and advanced": "Seguridad y avanzado",
  "Advanced options": "Opciones avanzadas",
  "Linked {when} · open now": "Vinculado {when} · abierto ahora",
  "Linked {when} · last open {last}": "Vinculado {when} · abierto por última vez {last}",
  "Not everything came": "No llegó todo",
  "{what}. Everything else is the same, and you can use it as usual.": "{what}. Todo lo demás es igual, y puedes usarlo como siempre.",
  "For all linked devices.": "Para todos los dispositivos vinculados.",
  "It says what it has once it is open. An Erevos older than this one never says, so it shows only what went.": "Dice lo que tiene en cuanto se abre. Un Erevos más antiguo que este nunca lo dice, así que solo se ve lo que se envió.",
  "These hidden chats on a computer or in a browser, linked on their own. Nothing of it shows in the space, nor goes to its linked devices.": "Estos chats ocultos en un ordenador o en un navegador, vinculados por su cuenta. Nada de ello aparece en el espacio, ni va a sus dispositivos vinculados.",
  "Your chats, the same on phone and computer. The account stays on the phone.": "Tus chats, iguales en el teléfono y el ordenador. La cuenta se queda en el teléfono.",
  "Your chats, the same on phone and computer. The account stays on this phone.": "Tus chats, iguales en el teléfono y el ordenador. La cuenta se queda en este teléfono.",
  "Not linked yet": "Aún no vinculado",
  "Same as here at {time}": "Igual que aquí a las {time}",
  "Open now": "Abierto ahora",
  "Closed since {when}": "Cerrado desde {when}",
  "Coming · {n} so far": "Llegando · {n} hasta ahora",
  "The same · {time}": "Iguales · {time}",
  "Not sent to this device": "No van a este dispositivo",
  "Chats and groups": "Chats y grupos",
  "Photos and files": "Fotos y archivos",
  "Network accounts": "Cuentas de redes",
  "Accounts": "Cuentas",
  "Waits for the link": "Esperan la vinculación",
  "Behind since {time}: it gets what is new once it is on": "Atrasado desde las {time}: recibe lo nuevo en cuanto se encienda",
  "Waiting for the server": "Esperando al servidor",
  "Sent, not confirmed yet": "Enviado, sin confirmar aún",
  "Matrix, XMPP and Nostr go from here; Telegram, Signal, Messenger and Session sign in on the device itself": "Matrix, XMPP y Nostr van desde aquí; Telegram, Signal, Messenger y Session inician sesión en el propio dispositivo",
  "Linking…": "Vinculando…",
  "Missing: {what}": "Faltan: {what}",
  "Bringing over…": "Llegando…",
  "All the same": "Todo igual",
  "Closed since {time}": "Cerrado desde {time}",
  "It gets what is new once it opens": "Recibe lo nuevo en cuanto se abra",
  "Not confirmed yet": "Sin confirmar aún",
  "{n} waits for it to take it": "{n} espera a que lo recoja",
  "{n} wait for it to take them": "{n} esperan a que los recoja",
  "Your password, to link":
    "Tu contraseña, para vincular",
  "That is not the password of this space. Nothing was linked.":
    "Esa no es la contraseña de este espacio. No se ha vinculado nada.",
  "Linking gives the other device this space’s chats, and all that comes from now on. Link only a computer of your own, on which you opened Erevos yourself just now. Nobody needs this from you: not to join a group, not to help you.":
    "Vincular da al otro dispositivo los chats de este espacio y todo lo que llegue a partir de ahora. Vincula solo un ordenador tuyo, en el que tú mismo acabas de abrir Erevos. Nadie necesita esto de ti: ni para entrar en un grupo ni para ayudarte.",
  "Erevos could not read whether it has a password lock, so nothing was linked. Close Erevos, open it and try again.":
    "Erevos no pudo leer si tiene bloqueo con contraseña, así que no se ha vinculado nada. Cierra Erevos, ábrelo y prueba otra vez.",
  "This space’s Matrix, XMPP and Nostr accounts go to it too, always, and it signs in to them.":
    "Las cuentas de Matrix, XMPP y Nostr de este espacio también van siempre a él, e inicia sesión en ellas.",
};
