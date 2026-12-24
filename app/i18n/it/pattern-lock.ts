// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Italian of the pattern that opens hidden chats from the lock screen (lock/gate.tsx,
// components/hidden-way-sheet.tsx, app/chat.tsx, app/security.tsx) (i18n/it/index.ts).
export const patternLock: Record<string, string> = {
  "Open Erevos with its password first": "Apri prima Erevos con la sua password",
  "These hidden chats are open from the lock screen, and the rest of Erevos is still locked. For this, close them, open Erevos with its password, and then open them with their PIN.":
    "Queste chat nascoste sono aperte dalla schermata di blocco, e il resto di Erevos è ancora bloccato. Per questo, chiudile, apri Erevos con la sua password e poi aprile con il loro PIN.",
  "Opens these hidden chats straight from the lock screen, with the rest of Erevos still locked.":
    "Apre queste chat nascoste direttamente dalla schermata di blocco, con il resto di Erevos ancora bloccato.",
  "Pattern for the lock screen": "Sequenza per la schermata di blocco",
  "It is not the same as the first one. Start again.": "Non è uguale alla prima. Ricomincia.",
  "Easy to guess. Add diagonals and more turns.": "Facile da indovinare. Aggiungi diagonali e più cambi di direzione.",
  "The pattern is saved. It works from the lock screen. Your PIN stays and works as before.":
    "La sequenza è salvata. Funziona dalla schermata di blocco. Il tuo PIN resta e funziona come prima.",
  "This pattern cannot be used here. Draw another one.": "Questa sequenza non si può usare qui. Disegnane un’altra.",
  "Not saved. Try again.": "Non salvato. Riprova.",
  "Remove from the lock screen": "Togli dalla schermata di blocco",
  "Nothing will open these hidden chats from the lock screen. Their PIN stays and works as before.":
    "Niente aprirà più queste chat nascoste dalla schermata di blocco. Il loro PIN resta e funziona come prima.",
  "Removed from the lock screen.": "Tolto dalla schermata di blocco.",
  "PIN for the lock screen": "PIN per la schermata di blocco",
  "The PIN for the lock screen is saved. It works from the lock screen, under Pattern.":
    "Il PIN per la schermata di blocco è salvato. Funziona dalla schermata di blocco, sotto «Sequenza».",
  "Remove PIN for the lock screen": "Togli il PIN per la schermata di blocco",
  "Remove pattern": "Togli la sequenza",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here, and may be the same as the PIN of these hidden chats.":
    "Con uno screen reader, la schermata di blocco prende un PIN al posto di una sequenza. Lo imposti qui, e può essere lo stesso PIN di queste chat nascoste.",
  "Whoever knows it opens these hidden chats without your password. The rest of Erevos stays locked.":
    "Chi lo conosce apre queste chat nascoste senza la tua password. Il resto di Erevos resta bloccato.",
  "Set PIN for the lock screen": "Imposta il PIN per la schermata di blocco",
  "Draw it again": "Disegnala di nuovo",
  "Draw a new pattern": "Disegna una nuova sequenza",
  "The line does not show now, as on the lock screen.": "Ora la linea non si vede, come sulla schermata di blocco.",
  "At least {n} dots, with diagonals and turns.": "Almeno {n} punti, con diagonali e cambi di direzione.",
  "Dots: {n}": "Punti: {n}",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open these hidden chats without your password. The rest of Erevos stays locked.":
    "Chi ti guarda mentre la disegni, o vede i segni lasciati dal dito sul vetro, potrebbe disegnarla anche lui e aprire queste chat nascoste senza la tua password. Il resto di Erevos resta bloccato.",
  "Too short. Draw at least {n} dots.": "Troppo corta. Disegna almeno {n} punti.",
  "Pattern": "Sequenza",
  "Wrong pattern": "Sequenza errata",
  "The password first. A PIN works here after you open Erevos once with the password.":
    "Prima la password. Qui un PIN funziona dopo che hai aperto Erevos una volta con la password.",
  "The password first. The pattern works after you open Erevos once with the password.":
    "Prima la password. La sequenza funziona dopo che hai aperto Erevos una volta con la password.",
  "With a screen reader, type a PIN here instead of a pattern.": "Con uno screen reader, qui scrivi un PIN al posto di una sequenza.",
  "Draw your pattern": "Disegna la tua sequenza",
  // The one that opens the space itself (app/security.tsx).
  "On: this space opens from the lock screen with your pattern, or the PIN you gave for it, too. The password always works.":
    "Attiva: questo spazio si apre dalla schermata di blocco anche con la tua sequenza, o con il PIN che hai impostato per essa. La password funziona sempre.",
  "Open this space with a pattern drawn on the lock screen instead of typing the password. The password always works too.":
    "Apri questo spazio con una sequenza sulla schermata di blocco invece di scrivere la password. Anche la password funziona sempre.",
  "Each time Erevos starts, the password or the fingerprint comes first, once. Whoever sees you draw it can draw it too.":
    "Ogni volta che Erevos parte, prima serve una volta la password o l’impronta. Chi ti vede disegnarla può disegnarla anche lui.",
  "The pattern is saved. It works from the lock screen. Your password stays and works as before.":
    "La sequenza è salvata. Funziona dalla schermata di blocco. La tua password resta e funziona come prima.",
  "Erevos will open from the lock screen with neither a pattern nor a PIN. Your password stays and works as before.":
    "Erevos non si aprirà dalla schermata di blocco né con una sequenza né con un PIN. La tua password resta e funziona come prima.",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here.":
    "Con uno screen reader, la schermata di blocco prende un PIN al posto di una sequenza. Lo imposti qui.",
  "Whoever knows it opens Erevos without your password.":
    "Chi lo conosce apre Erevos senza la tua password.",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open Erevos without your password.":
    "Chi ti guarda mentre la disegni, o vede i segni lasciati dal dito sul vetro, potrebbe disegnarla anche lui e aprire Erevos senza la tua password.",
};
