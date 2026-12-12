// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// O português do Erevos no computador, que continua rodando com a janela fechada (lib/desktop.ts,
// components/desktop-background.tsx, Configurações → Notificações) (i18n/pt/index.ts).
export const desktop: Record<string, string> = {
  'Quit Erevos': 'Sair do Erevos',
  'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its icon in the system tray.':
    'O Erevos continua rodando com a janela fechada: as mensagens chegam e as chamadas tocam. Para sair, use o ícone dele na bandeja do sistema.',
  'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its menu.':
    'O Erevos continua rodando com a janela fechada: as mensagens chegam e as chamadas tocam. Para sair, use o menu dele.',
  '{n} new message': '{n} nova mensagem',
  '{n} new messages': '{n} novas mensagens',
  'Keep running when closed': 'Continuar com a janela fechada',
  'Quit when closed': 'Sair ao fechar',
  'When you close its window, Erevos keeps running in the system tray: it waits at the server, a call rings and brings the window back, and a notification says how many messages are not read, never who or what. Open it again from its icon there, or by starting Erevos, and quit it from that icon\'s menu. Where the desktop shows no tray, as GNOME without an extension for it, starting Erevos again brings the window back.':
    'Quando você fecha a janela dele, o Erevos continua rodando na bandeja do sistema: espera no servidor, uma chamada toca e traz a janela de volta, e uma notificação diz quantas mensagens não foram lidas, nunca de quem nem o quê. Você o abre de novo pelo ícone dele ali, ou iniciando o Erevos, e sai pelo menu desse ícone. Onde a área de trabalho não mostra bandeja, como o GNOME sem uma extensão para isso, iniciar o Erevos de novo traz a janela de volta.',
  'When you close its window, Erevos keeps running in the Dock: it waits at the server, a call rings and brings the window back, and a notification says how many messages are not read, never who or what. Click its icon in the Dock to open it again, and quit it from its menu.':
    'Quando você fecha a janela dele, o Erevos continua rodando no Dock: espera no servidor, uma chamada toca e traz a janela de volta, e uma notificação diz quantas mensagens não foram lidas, nunca de quem nem o quê. Clique no ícone dele no Dock para abri-lo de novo, e saia pelo menu dele.',
  'Closing its window quits Erevos: messages wait at the server until you open it again, and a call that came meanwhile shows as missed.':
    'Fechar a janela dele encerra o Erevos: as mensagens esperam no servidor até você abri-lo de novo, e uma chamada que chegou nesse meio-tempo aparece como perdida.',
  "Erevos {version} has no zip for the stick. Take the files by hand: User guide → Updates.": "O Erevos {version} não tem zip para o pendrive. Pegue os arquivos à mão: Guia → Atualizações.",
  "The name of the folder on the stick holds a sign (% ^ & ! \" < > |) that stops Windows from putting the update in place. Rename the folder, or take the zip by hand: User guide → Updates.": "O nome da pasta no pendrive tem um sinal (% ^ & ! \" < > |) que impede o Windows de pôr a atualização no lugar. Renomeie a pasta, ou pegue o zip à mão: Guia → Atualizações.",
  "The stick could not be updated. Try again later.": "Não foi possível atualizar o pendrive. Tente de novo mais tarde.",
  "The update of the stick was stopped. Nothing was changed.": "A atualização do pendrive foi parada. Nada foi alterado.",
  "The update of the stick stopped: {error}. Nothing was changed: try again.": "A atualização do pendrive parou: {error}. Nada foi alterado: tente de novo.",
  "Update the stick": "Atualizar o pendrive",
  "Erevos {version} is downloaded and checked against the release key. Erevos now closes, puts it in place for Windows and Linux together and opens again: the data folder, with your chats, is not touched.": "O Erevos {version} foi baixado e verificado com a chave das versões. Agora o Erevos fecha, põe-no no lugar para Windows e Linux juntos e abre de novo: a pasta data, com suas conversas, não é tocada.",
  "Restart now": "Reiniciar agora",
  "It downloads onto the stick, only once the release key has signed it, for Windows and Linux together; then Erevos opens again as the new version.": "Ele é baixado para o pendrive, só depois que a chave das versões o assinou, para Windows e Linux juntos; depois o Erevos abre como a nova versão.",
  "Unpacking onto the stick…": "Descompactando no pendrive…",
};
