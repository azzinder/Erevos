// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Spanish for notifications while closed through the UnifiedPush app on Android
// (lib/web-push.ts, components/push-app-card.tsx) (i18n/es/index.ts).
export const unifiedPushText: Record<string, string> = {
  "No app for notifications is on this phone.":
    "No hay ninguna app de notificaciones en este teléfono.",
  "Notifications while closed are not in this version of Erevos.":
    "Las notificaciones con la app cerrada no están en esta versión de Erevos.",
  "No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.":
    "No hay ninguna app de notificaciones en este teléfono. Instala una app de UnifiedPush, como ntfy, y vuelve a activarlas.",
  "No app was chosen, so notifications stay off.":
    "No elegiste ninguna app, así que las notificaciones siguen desactivadas.",
  "For a phone that closes Erevos in the background, or a space you leave locked: while no space is open, your server sends a push through your UnifiedPush app (such as ntfy), and Erevos shows how many messages came, such as \"3 new messages\", or \"Incoming call\", nothing more. Open Erevos to read them or to answer. While a space is open, Erevos waits at your server itself, as without them.":
    "Para un teléfono que cierra Erevos en segundo plano, o un espacio que dejas bloqueado: mientras no haya ningún espacio abierto, tu servidor envía un push a través de tu app de UnifiedPush (como ntfy), y Erevos muestra cuántos mensajes llegaron, como «3 mensajes nuevos», o «Llamada entrante», nada más. Abre Erevos para leerlos o para responder. Mientras un espacio está abierto, Erevos espera en tu servidor por sí mismo, como sin ellas.",
  "The push carries no message and no sender, and what it says is encrypted for this phone, but your UnifiedPush app's server sees when something comes for this phone. You need a UnifiedPush app installed, and a server of Erevos that takes its addresses. Hidden chats never get notifications.":
    "El push no lleva ningún mensaje ni remitente, y lo que dice va cifrado para este teléfono, pero el servidor de tu app de UnifiedPush ve cuándo llega algo para este teléfono. Necesitas una app de UnifiedPush instalada y un servidor de Erevos que acepte sus direcciones. Los chats ocultos nunca reciben notificaciones.",
  "Each space has a push address of its own, so the address does not tie two spaces together at their server. The UnifiedPush app lists Erevos as many times whether one space turns them on or several, so its list does not say how many spaces there are.":
    "Cada espacio tiene su propia dirección push, así que la dirección no une dos espacios en su servidor. La app de UnifiedPush muestra Erevos las mismas veces tanto si las activa un espacio como varios, así que su lista no dice cuántos espacios hay.",
  "Whoever sees Erevos in that list can tell that some space on this phone turned them on, even one you do not show, and a space on another server registers with that server's key, which the UnifiedPush app sees. So leave them off in a space you do not show.":
    "Quien vea Erevos en esa lista puede saber que algún espacio de este teléfono las activó, incluso uno que no muestras, y un espacio en otro servidor se registra con la clave de ese servidor, que la app UnifiedPush ve. Así que déjalas desactivadas en un espacio que no muestras.",
  "In {mode}, Erevos goes through Tor, but your UnifiedPush app connects to its server by itself, outside Tor, so that server sees this phone's internet address.":
    "En {mode}, Erevos va por Tor, pero tu app UnifiedPush se conecta sola a su servidor, fuera de Tor, así que ese servidor ve la dirección de internet de este teléfono.",
  "Turn on anyway":
    "Activar de todos modos",
  "They come through {app}.":
    "Llegan a través de {app}.",
  "To change the app, pick another: what was registered with the old one goes, and this space registers with the new one now. Another space with them on moves to it as it next opens.":
    "Para cambiar de app, elige otra: lo que estaba registrado en la anterior se va, y este espacio se registra ahora en la nueva. Otro espacio que las tenga activadas pasa a ella cuando se vuelva a abrir.",
  "Change the app":
    "Cambiar la app",
  "The new app did not give an address yet. Erevos asks it again as this space next opens.":
    "La nueva app aún no dio una dirección. Erevos se la vuelve a pedir cuando este espacio se abra de nuevo.",
};
