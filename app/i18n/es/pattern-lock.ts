// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Spanish of the pattern that opens hidden chats from the lock screen (lock/gate.tsx,
// components/hidden-way-sheet.tsx, app/chat.tsx, app/security.tsx) (i18n/es/index.ts).
export const patternLock: Record<string, string> = {
  "Open Erevos with its password first": "Abre antes Erevos con su contraseña",
  "These hidden chats are open from the lock screen, and the rest of Erevos is still locked. For this, close them, open Erevos with its password, and then open them with their PIN.":
    "Estos chats ocultos se abrieron desde la pantalla de bloqueo, y el resto de Erevos sigue bloqueado. Para esto, ciérralos, abre Erevos con su contraseña y luego ábrelos con su PIN.",
  "Opens these hidden chats straight from the lock screen, with the rest of Erevos still locked.":
    "Abre estos chats ocultos directamente desde la pantalla de bloqueo, con el resto de Erevos aún bloqueado.",
  "Pattern for the lock screen": "Patrón para la pantalla de bloqueo",
  "It is not the same as the first one. Start again.": "No es igual que el primero. Empieza de nuevo.",
  "Easy to guess. Add diagonals and more turns.": "Es fácil de adivinar. Añade diagonales y más giros.",
  "The pattern is saved. It works from the lock screen. Your PIN stays and works as before.":
    "El patrón está guardado. Funciona desde la pantalla de bloqueo. Tu PIN se queda y funciona como antes.",
  "This pattern cannot be used here. Draw another one.": "Este patrón no se puede usar aquí. Dibuja otro.",
  "Not saved. Try again.": "No guardado. Inténtalo de nuevo.",
  "Remove from the lock screen": "Quitar de la pantalla de bloqueo",
  "Nothing will open these hidden chats from the lock screen. Their PIN stays and works as before.":
    "Nada abrirá estos chats ocultos desde la pantalla de bloqueo. Su PIN se queda y funciona como antes.",
  "Removed from the lock screen.": "Quitado de la pantalla de bloqueo.",
  "PIN for the lock screen": "PIN para la pantalla de bloqueo",
  "The PIN for the lock screen is saved. It works from the lock screen, under Pattern.":
    "El PIN para la pantalla de bloqueo está guardado. Funciona desde la pantalla de bloqueo, en «Patrón».",
  "Remove PIN for the lock screen": "Quitar el PIN para la pantalla de bloqueo",
  "Remove pattern": "Quitar el patrón",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here, and may be the same as the PIN of these hidden chats.":
    "Con un lector de pantalla, la pantalla de bloqueo pide un PIN en lugar de un patrón. Lo pones aquí, y puede ser el mismo que el PIN de estos chats ocultos.",
  "Whoever knows it opens these hidden chats without your password. The rest of Erevos stays locked.":
    "Quien lo sepa abre estos chats ocultos sin tu contraseña. El resto de Erevos sigue bloqueado.",
  "Set PIN for the lock screen": "Poner PIN para la pantalla de bloqueo",
  "Draw it again": "Dibújalo otra vez",
  "Draw a new pattern": "Dibuja un patrón nuevo",
  "The line does not show now, as on the lock screen.": "Ahora la línea no se ve, como en la pantalla de bloqueo.",
  "At least {n} dots, with diagonals and turns.": "Al menos {n} puntos, con diagonales y giros.",
  "Dots: {n}": "Puntos: {n}",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open these hidden chats without your password. The rest of Erevos stays locked.":
    "Quien te vea dibujarlo, o vea las marcas que dejó tu dedo en el cristal, podría dibujarlo también y abrir estos chats ocultos sin tu contraseña. El resto de Erevos sigue bloqueado.",
  "Too short. Draw at least {n} dots.": "Demasiado corto. Dibuja al menos {n} puntos.",
  "Pattern": "Patrón",
  "Wrong pattern": "Patrón incorrecto",
  "The password first. A PIN works here after you open Erevos once with the password.":
    "Primero la contraseña. Aquí funciona un PIN después de abrir Erevos una vez con la contraseña.",
  "The password first. The pattern works after you open Erevos once with the password.":
    "Primero la contraseña. El patrón funciona después de abrir Erevos una vez con la contraseña.",
  "With a screen reader, type a PIN here instead of a pattern.": "Con un lector de pantalla, aquí escribes un PIN en lugar de un patrón.",
  "Draw your pattern": "Dibuja tu patrón",
  // The one that opens the space itself (app/security.tsx).
  "On: this space opens from the lock screen with your pattern, or the PIN you gave for it, too. The password always works.":
    "Activado: este espacio se abre desde la pantalla de bloqueo también con tu patrón, o con el PIN que pusiste para ella. La contraseña funciona siempre.",
  "Open this space with a pattern drawn on the lock screen instead of typing the password. The password always works too.":
    "Abre este espacio con un patrón en la pantalla de bloqueo en lugar de escribir la contraseña. La contraseña también funciona siempre.",
  "Each time Erevos starts, the password or the fingerprint comes first, once. Whoever sees you draw it can draw it too.":
    "Cada vez que Erevos arranca, primero va una vez la contraseña o la huella. Quien te vea dibujarlo puede dibujarlo también.",
  "The pattern is saved. It works from the lock screen. Your password stays and works as before.":
    "El patrón está guardado. Funciona desde la pantalla de bloqueo. Tu contraseña se queda y funciona como antes.",
  "Erevos will open from the lock screen with neither a pattern nor a PIN. Your password stays and works as before.":
    "Erevos no se abrirá desde la pantalla de bloqueo ni con un patrón ni con un PIN. Tu contraseña se queda y funciona como antes.",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here.":
    "Con un lector de pantalla, la pantalla de bloqueo pide un PIN en lugar de un patrón. Lo pones aquí.",
  "Whoever knows it opens Erevos without your password.":
    "Quien lo sepa abre Erevos sin tu contraseña.",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open Erevos without your password.":
    "Quien te vea dibujarlo, o vea las marcas que dejó tu dedo en el cristal, podría dibujarlo también y abrir Erevos sin tu contraseña.",
};
