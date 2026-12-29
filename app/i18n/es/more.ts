// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Spanish of settings that stand apart: Tor bridges, unlocking with a fingerprint, colors, languages (i18n/es/index.ts).
export const more: Record<string, string> = {
  // Tor bridges (the Tor screen).
  Bridges: 'Puentes',
  'Automatic': 'Automático',
  'straight': 'directo',
  'your own bridges': 'tus propios puentes',
  'Tor is off for this space: messages go straight to the server.': 'Tor está desactivado en este espacio: los mensajes van directos al servidor.',
  'Tor is connected, {how}.': 'Tor está conectado, {how}.',
  'Tor is connected.': 'Tor está conectado.',
  'Tor cannot connect from this network. Try Automatic, or bridges of your own.': 'Tor no puede conectarse desde esta red. Prueba Automático, o puentes propios.',
  'Erevos tries the ways in turn until Tor connects: straight, then the obfs4 bridges, then Snowflake, then your own bridges, if you have any. It remembers the one that worked on Wi-Fi and on mobile data for 30 days, and tries it first.': 'Erevos prueba las formas por turnos hasta que Tor se conecta: directo, luego los puentes obfs4, luego Snowflake, luego tus propios puentes, si tienes. Recuerda durante 30 días la que funcionó en Wi-Fi y en datos móviles, y la prueba primero.',
  'My network is watched': 'Mi red está vigilada',
  'On, Tor never goes straight: whoever watches the network sees only a bridge, never that Tor is used.': 'Activado, Tor nunca va directo: quien vigila la red solo ve un puente, nunca que se usa Tor.',
  'Trying: {how}…': 'Probando: {how}…',
  'Connected: {how}.': 'Conectado: {how}.',
  'No way worked from this network. Add bridges of your own, from bridges.torproject.org.': 'Ninguna forma funcionó desde esta red. Añade puentes propios, de bridges.torproject.org.',
  'Check my connection': 'Comprobar mi conexión',
  'No bridges': 'Sin puentes',
  'My own': 'Los míos',
  'None of these is a bridge Erevos can use, so Tor stays off and messages wait.':
    'Ninguno de estos es un puente que Erevos pueda usar, así que Tor se queda apagado y los mensajes esperan.',
  'None of these is a bridge Erevos can use, so Tor stays off and messages go straight.':
    'Ninguno de estos es un puente que Erevos pueda usar, así que Tor se queda apagado y los mensajes van directamente.',
  'Tor goes straight to its relays. Where Tor is blocked, choose bridges: Tor then reaches its network only through them.':
    'Tor va directamente a sus repetidores. Donde Tor está bloqueado, elige puentes: entonces Tor llega a su red solo a través de ellos.',
  'The obfs4 bridges Tor Browser comes with: to whoever watches the network, Tor looks like random bytes. Where a censor blocks these too, choose Snowflake or bridges of your own.':
    'Los puentes obfs4 que trae Tor Browser: para quien vigila la red, Tor parece bytes aleatorios. Donde un censor también bloquea estos, elige Snowflake o tus propios puentes.',
  "Snowflake goes through volunteers' browsers, over WebRTC, the way a video call does. To find one, Erevos asks Snowflake's broker through a CDN, behind another site's name, and STUN servers tell the phone its own address: they see that address, never your messages. Slower, and hard to block.":
    'Snowflake pasa por los navegadores de voluntarios, con WebRTC, como una videollamada. Para encontrar uno, Erevos pregunta al broker de Snowflake a través de una CDN, tras el nombre de otro sitio, y unos servidores STUN le dicen al teléfono su propia dirección: ven esa dirección, nunca tus mensajes. Más lento, y difícil de bloquear.',
  'Bridge lines from bridges.torproject.org, from bridges@torproject.org by email, or from @GetBridgesBot on Telegram, one per line. obfs4, Snowflake, WebTunnel, meek and plain bridges work.':
    'Líneas de puentes de bridges.torproject.org, de bridges@torproject.org por correo, o de @GetBridgesBot en Telegram, una por línea. Funcionan obfs4, Snowflake, WebTunnel, meek y puentes normales.',
  'Bridge lines': 'Líneas de puentes',
  'Not a bridge line Erevos can use: {line}': 'No es una línea de puente que Erevos pueda usar: {line}',
  '{n} bridge': '{n} puente',
  '{n} bridges': '{n} puentes',
  'Use these bridges': 'Usar estos puentes',
  'Not in use until you tap Use these bridges.': 'No se usan hasta que toques «Usar estos puentes».',
  'With bridges, Tor never goes straight to its relays: when no bridge answers, messages wait. Bridges count only while Tor is on.':
    'Con puentes, Tor nunca va directamente a sus repetidores: si ningún puente responde, los mensajes esperan. Los puentes solo cuentan mientras Tor está activado.',
  'With bridges, Tor never goes straight to its relays: when no bridge answers, messages go to the server without Tor until one does.':
    'Con puentes, Tor nunca va directamente a sus repetidores: si ningún puente responde, los mensajes van al servidor sin Tor hasta que uno responda.',

  // Updates on Windows, and on every computer: the file to take.
  'The download page opens: take {file}, see User guide → Updates.': 'Se abre la página de descargas: elige {file}, consulta «Guía de uso → Actualizaciones».',

  // Material You: the phone's own colors (Appearance).
  "Your phone's own colors, which Android makes from its wallpaper: a new wallpaper changes them here too.":
    'Los colores de tu propio teléfono, que Android crea a partir de su fondo de pantalla: un fondo nuevo también los cambia aquí.',
  "Material You takes the phone's own colors, on Android 12 and later. Here it shows in Classic's.":
    'Material You toma los colores del propio teléfono, en Android 12 y posteriores. Aquí se muestra con los de Classic.',

  // Unlocking with a fingerprint or face (Lock, and the password screen).
  'Fingerprint or face': 'Huella o cara',
  'On: Erevos opens with your fingerprint or face too. The password always works.':
    'Activado: Erevos también se abre con tu huella o tu cara. La contraseña siempre funciona.',
  'Open Erevos with your fingerprint or face instead of typing the password. The password always works too.':
    'Abre Erevos con tu huella o tu cara en lugar de escribir la contraseña. La contraseña también funciona siempre.',
  'It opens only what your first password opens, never the space of a second password or hidden chats. Someone who holds you can press your finger to the phone: if that may happen, keep it off.':
    'Solo abre lo que abre tu primera contraseña, nunca el espacio de una segunda contraseña ni los chats ocultos. Alguien que te retenga puede ponerte el dedo en el teléfono: si eso puede pasar, déjalo desactivado.',
  'Fingerprint or face for Erevos': 'Huella o cara para Erevos',
  'Erevos opens with your fingerprint or face too.': 'Ahora Erevos también se abre con tu huella o tu cara.',
  'Unlock Erevos': 'Desbloquear Erevos',
  'Use password': 'Usar contraseña',
  'Unlocking with a fingerprint or face stopped working, so it is off now. Type your password, and turn it on again in Lock.':
    'El desbloqueo con huella o cara ha dejado de funcionar, así que ahora está desactivado. Escribe tu contraseña y vuelve a activarlo en «Bloqueo».',
  'The phone did not let Erevos use the fingerprint or face key. Try again; if it keeps happening, restart the phone, or open with your password and turn fingerprint or face unlock off and on once, under Settings → Privacy and security → Lock and second password.':
    'El teléfono no dejó que Erevos usara la llave de la huella o la cara. Inténtalo de nuevo; si sigue pasando, reinicia el teléfono, o abre con tu contraseña y apaga y vuelve a encender una vez el desbloqueo con huella o cara, en Ajustes → Privacidad y seguridad → Bloqueo y segunda contraseña.',
  'The phone could not use the fingerprint or face key this time. Try again; if it keeps happening, restart the phone.':
    'El teléfono no pudo usar esta vez la llave de la huella o la cara. Inténtalo de nuevo; si sigue pasando, reinicia el teléfono.',
  'The phone did not answer this time. Type your password; unlocking with a fingerprint or face stays on.':
    'El teléfono no respondió esta vez. Escribe tu contraseña; el desbloqueo con huella o cara sigue activado.',
  'Renew fingerprint or face unlock': 'Renovar el desbloqueo con huella o rostro',
  'Renew the key': 'Renovar la clave',
  'The phone did not take your fingerprint or face, as its key in Erevos is of an older kind that the phone refuses after some ways of unlocking it, such as Smart Lock. A new key works every time. The phone asks for your fingerprint or face once or twice.':
    'El teléfono no aceptó tu huella o tu rostro, porque su clave en Erevos es de un tipo antiguo que el teléfono rechaza tras algunas formas de desbloquearlo, como Smart Lock. Una clave nueva funciona siempre. El teléfono pedirá tu huella o tu rostro una o dos veces.',
  'No new key was made, so fingerprint or face unlock is off now. You can turn it on again under Settings → Privacy and security → Lock and second password.':
    'No se creó una clave nueva, así que el desbloqueo con huella o cara está desactivado ahora. Puedes activarlo otra vez en Ajustes → Privacidad y seguridad → Bloqueo y segunda contraseña.',
  'The phone says no fingerprint or face that apps can trust is set up on it. Set one up in the phone’s own Settings, then come back here.':
    'El teléfono dice que no tiene configurada una huella o cara en la que las apps puedan confiar. Configúrala en los ajustes del teléfono y vuelve aquí.',
  'The phone wants a security update before apps can use its fingerprint or face.':
    'El teléfono pide una actualización de seguridad antes de que las apps puedan usar la huella o la cara.',
  'The phone does not let Erevos use its fingerprint or face now. Look in the phone’s own Settings, where fingerprints are set up, whether apps may use them. If they may already, turn that off and on again.':
    'El teléfono no deja que Erevos use la huella o la cara ahora. Mira en los ajustes del teléfono, donde se configuran las huellas, si las apps pueden usarlas. Si ya pueden, desactívalo y vuelve a activarlo.',
};
