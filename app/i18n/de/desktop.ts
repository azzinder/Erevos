// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Das Deutsche für Erevos auf dem Computer, das mit geschlossenem Fenster weiterläuft (lib/desktop.ts,
// components/desktop-background.tsx, Einstellungen → Benachrichtigungen) (i18n/de/index.ts).
export const desktop: Record<string, string> = {
  'Quit Erevos': 'Erevos beenden',
  'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its icon in the system tray.':
    'Erevos läuft mit geschlossenem Fenster weiter: Nachrichten kommen an und Anrufe klingeln. Beenden kannst du es über sein Symbol im Infobereich.',
  'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its menu.':
    'Erevos läuft mit geschlossenem Fenster weiter: Nachrichten kommen an und Anrufe klingeln. Beenden kannst du es über sein Menü.',
  '{n} new message': '{n} neue Nachricht',
  '{n} new messages': '{n} neue Nachrichten',
  'Keep running when closed': 'Geschlossen weiterlaufen',
  'Quit when closed': 'Beim Schließen beenden',
  'When you close its window, Erevos keeps running in the system tray: it waits at the server, a call rings and brings the window back, and a notification says how many messages are not read, never who or what. Open it again from its icon there, or by starting Erevos, and quit it from that icon\'s menu. Where the desktop shows no tray, as GNOME without an extension for it, starting Erevos again brings the window back.':
    'Wenn du sein Fenster schließt, läuft Erevos im Infobereich weiter: Es wartet am Server, ein Anruf klingelt und holt das Fenster zurück, und eine Benachrichtigung sagt, wie viele Nachrichten ungelesen sind, nie von wem oder was. Du öffnest es wieder über sein Symbol dort oder indem du Erevos startest, und beendest es über das Menü dieses Symbols. Wo der Desktop keinen Infobereich zeigt, etwa GNOME ohne eine Erweiterung dafür, holt ein erneuter Start von Erevos das Fenster zurück.',
  'When you close its window, Erevos keeps running in the Dock: it waits at the server, a call rings and brings the window back, and a notification says how many messages are not read, never who or what. Click its icon in the Dock to open it again, and quit it from its menu.':
    'Wenn du sein Fenster schließt, läuft Erevos im Dock weiter: Es wartet am Server, ein Anruf klingelt und holt das Fenster zurück, und eine Benachrichtigung sagt, wie viele Nachrichten ungelesen sind, nie von wem oder was. Klicke sein Symbol im Dock an, um es wieder zu öffnen, und beende es über sein Menü.',
  'Closing its window quits Erevos: messages wait at the server until you open it again, and a call that came meanwhile shows as missed.':
    'Das Schließen des Fensters beendet Erevos: Nachrichten warten am Server, bis du es wieder öffnest, und ein Anruf in der Zwischenzeit erscheint als verpasst.',
  "Erevos {version} has no zip for the stick. Take the files by hand: User guide → Updates.": "Erevos {version} hat kein Zip für den Stick. Nimm die Dateien von Hand: Anleitung → Updates.",
  "The name of the folder on the stick holds a sign (% ^ & ! \" < > |) that stops Windows from putting the update in place. Rename the folder, or take the zip by hand: User guide → Updates.": "Der Name des Ordners auf dem Stick enthält ein Zeichen (% ^ & ! \" < > |), das Windows daran hindert, das Update einzusetzen. Benenne den Ordner um, oder nimm das Zip von Hand: Anleitung → Updates.",
  "The stick could not be updated. Try again later.": "Der Stick konnte nicht aktualisiert werden. Versuche es später wieder.",
  "The update of the stick was stopped. Nothing was changed.": "Das Update des Sticks wurde gestoppt. Nichts wurde geändert.",
  "The update of the stick stopped: {error}. Nothing was changed: try again.": "Das Update des Sticks hat angehalten: {error}. Nichts wurde geändert: Versuche es wieder.",
  "Update the stick": "Stick aktualisieren",
  "Erevos {version} is downloaded and checked against the release key. Erevos now closes, puts it in place for Windows and Linux together and opens again: the data folder, with your chats, is not touched.": "Erevos {version} ist heruntergeladen und mit dem Release-Schlüssel geprüft. Erevos schließt sich jetzt, setzt es für Windows und Linux zusammen ein und öffnet sich wieder: Der Ordner data mit deinen Chats wird nicht angerührt.",
  "Restart now": "Jetzt neu starten",
  "It downloads onto the stick, only once the release key has signed it, for Windows and Linux together; then Erevos opens again as the new version.": "Es lädt auf den Stick, erst wenn der Release-Schlüssel es signiert hat, für Windows und Linux zusammen; dann öffnet sich Erevos als neue Version.",
  "Unpacking onto the stick…": "Wird auf den Stick entpackt…",
};
