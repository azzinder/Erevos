// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Portuguese of the pattern that opens hidden chats from the lock screen (lock/gate.tsx,
// components/hidden-way-sheet.tsx, app/chat.tsx, app/security.tsx) (i18n/pt/index.ts).
export const patternLock: Record<string, string> = {
  "Open Erevos with its password first": "Abra antes o Erevos com a senha",
  "These hidden chats are open from the lock screen, and the rest of Erevos is still locked. For this, close them, open Erevos with its password, and then open them with their PIN.":
    "Estas conversas ocultas foram abertas pela tela de bloqueio, e o resto do Erevos continua bloqueado. Para isso, feche-as, abra o Erevos com a senha e depois abra-as com o PIN delas.",
  "Opens these hidden chats straight from the lock screen, with the rest of Erevos still locked.":
    "Abre estas conversas ocultas direto da tela de bloqueio, com o resto do Erevos ainda bloqueado.",
  "Pattern for the lock screen": "Padrão para a tela de bloqueio",
  "It is not the same as the first one. Start again.": "Não é igual ao primeiro. Comece de novo.",
  "Easy to guess. Add diagonals and more turns.": "Fácil de adivinhar. Use diagonais e mais mudanças de direção.",
  "The pattern is saved. It works from the lock screen. Your PIN stays and works as before.":
    "O padrão foi salvo. Ele funciona na tela de bloqueio. Seu PIN continua e funciona como antes.",
  "This pattern cannot be used here. Draw another one.": "Este padrão não pode ser usado aqui. Desenhe outro.",
  "Not saved. Try again.": "Não salvo. Tente de novo.",
  "Remove from the lock screen": "Remover da tela de bloqueio",
  "Nothing will open these hidden chats from the lock screen. Their PIN stays and works as before.":
    "Nada vai abrir estas conversas ocultas pela tela de bloqueio. O PIN delas continua e funciona como antes.",
  "Removed from the lock screen.": "Removido da tela de bloqueio.",
  "PIN for the lock screen": "PIN para a tela de bloqueio",
  "The PIN for the lock screen is saved. It works from the lock screen, under Pattern.":
    "O PIN para a tela de bloqueio foi salvo. Ele funciona na tela de bloqueio, em “Padrão”.",
  "Remove PIN for the lock screen": "Remover o PIN da tela de bloqueio",
  "Remove pattern": "Remover o padrão",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here, and may be the same as the PIN of these hidden chats.":
    "Com um leitor de tela, a tela de bloqueio pede um PIN no lugar de um padrão. Você o define aqui, e ele pode ser o mesmo PIN destas conversas ocultas.",
  "Whoever knows it opens these hidden chats without your password. The rest of Erevos stays locked.":
    "Quem o souber abre estas conversas ocultas sem a sua senha. O resto do Erevos continua bloqueado.",
  "Set PIN for the lock screen": "Definir PIN para a tela de bloqueio",
  "Draw it again": "Desenhe de novo",
  "Draw a new pattern": "Desenhe um novo padrão",
  "The line does not show now, as on the lock screen.": "Agora a linha não aparece, como na tela de bloqueio.",
  "At least {n} dots, with diagonals and turns.": "Pelo menos {n} pontos, com diagonais e mudanças de direção.",
  "Dots: {n}": "Pontos: {n}",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open these hidden chats without your password. The rest of Erevos stays locked.":
    "Quem vir você desenhar, ou vir as marcas que o seu dedo deixou no vidro, pode desenhá-lo também e abrir estas conversas ocultas sem a sua senha. O resto do Erevos continua bloqueado.",
  "Too short. Draw at least {n} dots.": "Curto demais. Desenhe pelo menos {n} pontos.",
  "Pattern": "Padrão",
  "Wrong pattern": "Padrão incorreto",
  "The password first. A PIN works here after you open Erevos once with the password.":
    "Primeiro a senha. Um PIN funciona aqui depois que você abrir o Erevos uma vez com a senha.",
  "The password first. The pattern works after you open Erevos once with the password.":
    "Primeiro a senha. O padrão funciona depois que você abrir o Erevos uma vez com a senha.",
  "With a screen reader, type a PIN here instead of a pattern.": "Com um leitor de tela, digite aqui um PIN no lugar de um padrão.",
  "Draw your pattern": "Desenhe o seu padrão",
  // The one that opens the space itself (app/security.tsx).
  "On: this space opens from the lock screen with your pattern, or the PIN you gave for it, too. The password always works.":
    "Ativado: este espaço também abre pela tela de bloqueio com o seu padrão, ou com o PIN que você definiu para ela. A senha funciona sempre.",
  "Open this space with a pattern drawn on the lock screen instead of typing the password. The password always works too.":
    "Abra este espaço com um padrão na tela de bloqueio em vez de digitar a senha. A senha também funciona sempre.",
  "Each time Erevos starts, the password or the fingerprint comes first, once. Whoever sees you draw it can draw it too.":
    "Cada vez que o Erevos inicia, primeiro vem uma vez a senha ou a impressão digital. Quem vir você desenhar pode desenhá-lo também.",
  "The pattern is saved. It works from the lock screen. Your password stays and works as before.":
    "O padrão foi salvo. Ele funciona na tela de bloqueio. Sua senha continua e funciona como antes.",
  "Erevos will open from the lock screen with neither a pattern nor a PIN. Your password stays and works as before.":
    "O Erevos não vai abrir pela tela de bloqueio nem com um padrão nem com um PIN. Sua senha continua e funciona como antes.",
  "With a screen reader on, the lock screen takes a PIN in place of a pattern. It is one you give here.":
    "Com um leitor de tela, a tela de bloqueio pede um PIN no lugar de um padrão. Você o define aqui.",
  "Whoever knows it opens Erevos without your password.":
    "Quem o souber abre o Erevos sem a sua senha.",
  "Whoever watches you draw it, or sees the marks your finger left on the glass, could draw it too, and open Erevos without your password.":
    "Quem vir você desenhar, ou vir as marcas que o seu dedo deixou no vidro, pode desenhá-lo também e abrir o Erevos sem a sua senha.",
};
