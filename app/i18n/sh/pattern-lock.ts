// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Serbo-Croatian of the pattern that opens hidden chats from the lock screen (lock/gate.tsx,
// components/hidden-way-sheet.tsx, app/chat.tsx, app/security.tsx) (i18n/sh/index.ts).
export const patternLock: Record<string, string> = {
  "Open Erevos with its password first": "Prvo otvorite Erevos lozinkom",
  "These hidden chats are open from the lock screen, and the rest of Erevos is still locked. For this, close them, open Erevos with its password, and then open them with their PIN.":
    "Ovi skriveni razgovori otvoreni su s ekrana za zaključavanje, a ostatak Erevosa je još zaključan. Za ovo ih zatvorite, otvorite Erevos lozinkom, pa ih onda otvorite njihovim PIN-om.",
  "Opens these hidden chats straight from the lock screen, with the rest of Erevos still locked.":
    "Otvara ove skrivene razgovore pravo s ekrana za zaključavanje, dok ostatak Erevosa ostaje zaključan.",
  "Pattern for the lock screen": "Uzorak za ekran za zaključavanje",
  "It is not the same as the first one. Start again.": "Nije isti kao prvi. Počnite ponovo.",
  "Easy to guess. Add diagonals and more turns.": "Lako se pogodi. Dodajte dijagonale i više skretanja.",
  "The pattern is saved. It works from the lock screen. Your PIN stays and works as before.":
    "Uzorak je sačuvan. Radi s ekrana za zaključavanje. Vaš PIN ostaje i radi kao prije.",
  "This pattern cannot be used here. Draw another one.": "Ovaj uzorak se ovdje ne može koristiti. Nacrtajte drugi.",
  "Not saved. Try again.": "Nije sačuvano. Pokušajte ponovo.",
  "Remove from the lock screen": "Ukloni s ekrana za zaključavanje",
  "Nothing will open these hidden chats from the lock screen. Their PIN stays and works as before.":
    "Ništa više neće otvarati ove skrivene razgovore s ekrana za zaključavanje. Njihov PIN ostaje i radi kao prije.",
  "Removed from the lock screen.": "Uklonjeno s ekrana za zaključavanje.",
  "PIN for the lock screen": "PIN za ekran za zaključavanje",
  "The PIN for the lock screen is saved. It works from the lock screen, under Pattern.":
    "PIN za ekran za zaključavanje je sačuvan. Radi s ekrana za zaključavanje, pod „Uzorak“.",
  "Remove PIN for the lock screen": "Ukloni PIN za ekran za zaključavanje",
  "Remove pattern": "Ukloni uzorak",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here, and may be the same as the PIN of these hidden chats.":
    "Uz čitač ekrana, ekran za zaključavanje prima PIN umjesto uzorka. Postavljate ga ovdje, a može biti isti kao PIN ovih skrivenih razgovora.",
  "Whoever knows it opens these hidden chats without your password. The rest of Erevos stays locked.":
    "Ko ga zna, otvara ove skrivene razgovore bez vaše lozinke. Ostatak Erevosa ostaje zaključan.",
  "Set PIN for the lock screen": "Postavi PIN za ekran za zaključavanje",
  "Draw it again": "Nacrtajte ga ponovo",
  "Draw a new pattern": "Nacrtajte novi uzorak",
  "The line does not show now, as on the lock screen.": "Linija se sada ne vidi, kao na ekranu za zaključavanje.",
  "At least {n} dots, with diagonals and turns.": "Najmanji broj tačaka: {n}, s dijagonalama i skretanjima.",
  "Dots: {n}": "Tačke: {n}",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open these hidden chats without your password. The rest of Erevos stays locked.":
    "Ko vas vidi dok ga crtate, ili vidi tragove prsta na staklu, mogao bi ga i sam nacrtati i otvoriti ove skrivene razgovore bez vaše lozinke. Ostatak Erevosa ostaje zaključan.",
  "Too short. Draw at least {n} dots.": "Prekratko. Najmanji broj tačaka: {n}.",
  "Pattern": "Uzorak",
  "Wrong pattern": "Pogrešan uzorak",
  "The password first. A PIN works here after you open Erevos once with the password.":
    "Prvo lozinka. PIN ovdje radi nakon što jednom otvorite Erevos lozinkom.",
  "The password first. The pattern works after you open Erevos once with the password.":
    "Prvo lozinka. Uzorak radi nakon što jednom otvorite Erevos lozinkom.",
  "With a screen reader, type a PIN here instead of a pattern.": "Uz čitač ekrana, ovdje upišite PIN umjesto uzorka.",
  "Draw your pattern": "Nacrtajte svoj uzorak",
  // The one that opens the space itself (app/security.tsx).
  "On: this space opens from the lock screen with your pattern, or the PIN you gave for it, too. The password always works.":
    "Uključeno: ovaj prostor se s ekrana za zaključavanje otvara i vašim uzorkom, ili PIN-om koji ste za to postavili. Lozinka uvijek radi.",
  "Open this space with a pattern drawn on the lock screen instead of typing the password. The password always works too.":
    "Otvorite ovaj prostor uzorkom na ekranu za zaključavanje umjesto upisivanja lozinke. I lozinka uvijek radi.",
  "Each time Erevos starts, the password or the fingerprint comes first, once. Whoever sees you draw it can draw it too.":
    "Svaki put kad se Erevos pokrene, prvo jednom ide lozinka ili otisak prsta. Ko vas vidi dok ga crtate može ga i sam nacrtati.",
  "The pattern is saved. It works from the lock screen. Your password stays and works as before.":
    "Uzorak je sačuvan. Radi s ekrana za zaključavanje. Vaša lozinka ostaje i radi kao prije.",
  "Erevos will open from the lock screen with neither a pattern nor a PIN. Your password stays and works as before.":
    "Erevos se s ekrana za zaključavanje neće otvarati ni uzorkom ni PIN-om. Vaša lozinka ostaje i radi kao prije.",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here.":
    "Uz čitač ekrana, ekran za zaključavanje prima PIN umjesto uzorka. Postavljate ga ovdje.",
  "Whoever knows it opens Erevos without your password.":
    "Ko ga zna, otvara Erevos bez vaše lozinke.",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open Erevos without your password.":
    "Ko vas vidi dok ga crtate, ili vidi tragove prsta na staklu, mogao bi ga i sam nacrtati i otvoriti Erevos bez vaše lozinke.",
};
