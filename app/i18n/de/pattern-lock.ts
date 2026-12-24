// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The German of the pattern that opens hidden chats from the lock screen (lock/gate.tsx,
// components/hidden-way-sheet.tsx, app/chat.tsx, app/security.tsx) (i18n/de/index.ts).
export const patternLock: Record<string, string> = {
  "Open Erevos with its password first": "Öffne Erevos zuerst mit seinem Passwort",
  "These hidden chats are open from the lock screen, and the rest of Erevos is still locked. For this, close them, open Erevos with its password, and then open them with their PIN.":
    "Diese versteckten Chats sind vom Sperrbildschirm aus offen, und der Rest von Erevos ist noch gesperrt. Schließe sie dafür, öffne Erevos mit seinem Passwort und öffne sie dann mit ihrer PIN.",
  "Opens these hidden chats straight from the lock screen, with the rest of Erevos still locked.":
    "Öffnet diese versteckten Chats direkt vom Sperrbildschirm, während der Rest von Erevos gesperrt bleibt.",
  "Pattern for the lock screen": "Muster für den Sperrbildschirm",
  "It is not the same as the first one. Start again.": "Es ist nicht dasselbe wie das erste. Fang noch einmal an.",
  "Easy to guess. Add diagonals and more turns.": "Leicht zu erraten. Nimm Diagonalen und mehr Richtungswechsel dazu.",
  "The pattern is saved. It works from the lock screen. Your PIN stays and works as before.":
    "Das Muster ist gespeichert. Es funktioniert auf dem Sperrbildschirm. Deine PIN bleibt und funktioniert wie zuvor.",
  "This pattern cannot be used here. Draw another one.": "Dieses Muster geht hier nicht. Zeichne ein anderes.",
  "Not saved. Try again.": "Nicht gespeichert. Versuche es noch einmal.",
  "Remove from the lock screen": "Vom Sperrbildschirm entfernen",
  "Nothing will open these hidden chats from the lock screen. Their PIN stays and works as before.":
    "Nichts öffnet diese versteckten Chats dann noch vom Sperrbildschirm aus. Ihre PIN bleibt und funktioniert wie zuvor.",
  "Removed from the lock screen.": "Vom Sperrbildschirm entfernt.",
  "PIN for the lock screen": "PIN für den Sperrbildschirm",
  "The PIN for the lock screen is saved. It works from the lock screen, under Pattern.":
    "Die PIN für den Sperrbildschirm ist gespeichert. Sie funktioniert auf dem Sperrbildschirm unter „Muster“.",
  "Remove PIN for the lock screen": "PIN für den Sperrbildschirm entfernen",
  "Remove pattern": "Muster entfernen",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here, and may be the same as the PIN of these hidden chats.":
    "Mit einem Screenreader nimmt der Sperrbildschirm statt eines Musters eine PIN. Du legst sie hier fest, und sie darf dieselbe sein wie die PIN dieser versteckten Chats.",
  "Whoever knows it opens these hidden chats without your password. The rest of Erevos stays locked.":
    "Wer sie kennt, öffnet diese versteckten Chats ohne dein Passwort. Der Rest von Erevos bleibt gesperrt.",
  "Set PIN for the lock screen": "PIN für den Sperrbildschirm festlegen",
  "Draw it again": "Zeichne es noch einmal",
  "Draw a new pattern": "Zeichne ein neues Muster",
  "The line does not show now, as on the lock screen.": "Die Linie ist jetzt nicht zu sehen, wie auf dem Sperrbildschirm.",
  "At least {n} dots, with diagonals and turns.": "Mindestens {n} Punkte, mit Diagonalen und Richtungswechseln.",
  "Dots: {n}": "Punkte: {n}",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open these hidden chats without your password. The rest of Erevos stays locked.":
    "Wer dir beim Zeichnen zusieht oder die Spuren deines Fingers auf dem Glas sieht, könnte es nachzeichnen und diese versteckten Chats ohne dein Passwort öffnen. Der Rest von Erevos bleibt gesperrt.",
  "Too short. Draw at least {n} dots.": "Zu kurz. Zeichne mindestens {n} Punkte.",
  "Pattern": "Muster",
  "Wrong pattern": "Falsches Muster",
  "The password first. A PIN works here after you open Erevos once with the password.":
    "Zuerst das Passwort. Eine PIN funktioniert hier, nachdem du Erevos einmal mit dem Passwort geöffnet hast.",
  "The password first. The pattern works after you open Erevos once with the password.":
    "Zuerst das Passwort. Das Muster funktioniert, nachdem du Erevos einmal mit dem Passwort geöffnet hast.",
  "With a screen reader, type a PIN here instead of a pattern.": "Mit einem Screenreader gibst du hier statt eines Musters eine PIN ein.",
  "Draw your pattern": "Zeichne dein Muster",
  // The one that opens the space itself (app/security.tsx).
  "On: this space opens from the lock screen with your pattern, or the PIN you gave for it, too. The password always works.":
    "An: Dieser Bereich öffnet sich vom Sperrbildschirm aus auch mit deinem Muster oder der PIN, die du dafür festgelegt hast. Das Passwort funktioniert immer.",
  "Open this space with a pattern drawn on the lock screen instead of typing the password. The password always works too.":
    "Öffne diesen Bereich mit einem Muster auf dem Sperrbildschirm, statt das Passwort einzugeben. Auch das Passwort funktioniert immer.",
  "Each time Erevos starts, the password or the fingerprint comes first, once. Whoever sees you draw it can draw it too.":
    "Nach jedem Start von Erevos kommt zuerst einmal das Passwort oder der Fingerabdruck. Wer dir beim Zeichnen zusieht, kann es auch zeichnen.",
  "The pattern is saved. It works from the lock screen. Your password stays and works as before.":
    "Das Muster ist gespeichert. Es funktioniert auf dem Sperrbildschirm. Dein Passwort bleibt und funktioniert wie zuvor.",
  "Erevos will open from the lock screen with neither a pattern nor a PIN. Your password stays and works as before.":
    "Erevos öffnet sich vom Sperrbildschirm aus dann weder mit einem Muster noch mit einer PIN. Dein Passwort bleibt und funktioniert wie zuvor.",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here.":
    "Mit einem Screenreader nimmt der Sperrbildschirm statt eines Musters eine PIN. Du legst sie hier fest.",
  "Whoever knows it opens Erevos without your password.":
    "Wer sie kennt, öffnet Erevos ohne dein Passwort.",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open Erevos without your password.":
    "Wer dir beim Zeichnen zusieht oder die Spuren deines Fingers auf dem Glas sieht, könnte es nachzeichnen und Erevos ohne dein Passwort öffnen.",
};
