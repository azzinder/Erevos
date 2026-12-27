// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Das Deutsche für Backups auf einen Server (lib/backup-cloud.ts, app/backup.tsx) (i18n/de/index.ts).
export const cloudBackup: Record<string, string> = {
  "Erevos has not kept this server’s key yet, so nothing was sent to it. Add the server again.":
    "Erevos hat den Schlüssel dieses Servers noch nicht gespeichert, deshalb wurde ihm nichts gesendet. Füge den Server erneut hinzu.",
  "The server does not know this phone yet":
    "Der Server kennt dieses Telefon noch nicht",
  "If you sign in there with a key and not a password, add this phone’s line to the file .ssh/authorized_keys of that user on the server, then try again:":
    "Wenn du dich dort mit einem Schlüssel und nicht mit einem Passwort anmeldest, füge die Zeile dieses Telefons in die Datei .ssh/authorized_keys dieses Benutzers auf dem Server ein und versuche es dann erneut:",
  "Is this your server?":
    "Ist das dein Server?",
  "Erevos reached {server}. The fingerprint of its key is:\n\n{fingerprint}\n\nIf you can, compare it with the one your server shows. Erevos keeps it, and from now on sends nothing to a server with another key.":
    "Erevos hat {server} erreicht. Der Fingerabdruck seines Schlüssels ist:\n\n{fingerprint}\n\nWenn du kannst, vergleiche ihn mit dem, den dein Server zeigt. Erevos behält ihn und sendet von nun an nichts an einen Server mit einem anderen Schlüssel.",
  "It is mine":
    "Das ist meiner",
  "WebDAV (Nextcloud)":
    "WebDAV (Nextcloud)",
  "SSH (SFTP)":
    "SSH (SFTP)",
  "The name or IP address you sign in to with SSH, like example.org.":
    "Der Name oder die IP-Adresse, bei der du dich mit SSH anmeldest, etwa example.org.",
  "Port":
    "Port",
  "Leave it empty for 22, the usual one.":
    "Leer lassen für 22, den üblichen.",
  "Folder":
    "Ordner",
  "A folder that is already on the server: backups for one in that user’s home, or a whole path like /srv/backups.":
    "Ein Ordner, den es auf dem Server schon gibt: backups für einen im Home-Verzeichnis dieses Benutzers oder ein ganzer Pfad wie /srv/backups.",
  "Leave it empty if the server takes only keys: then give it this phone’s key, below.":
    "Leer lassen, wenn der Server nur Schlüssel annimmt: Gib ihm dann den Schlüssel dieses Telefons, unten.",
  "This phone’s key: for a server that takes keys, add this line to the file .ssh/authorized_keys of that user on the server. Its private half is kept in this phone’s keystore and, encrypted, in your backups.":
    "Der Schlüssel dieses Telefons: Für einen Server, der Schlüssel annimmt, füge diese Zeile in die Datei .ssh/authorized_keys dieses Benutzers auf dem Server ein. Seine private Hälfte liegt im Schlüsselspeicher dieses Telefons und, verschlüsselt, in deinen Backups.",
  "Copy the line":
    "Zeile kopieren",
  "That is not a server address. It is a name like example.org, or an IP address.":
    "Das ist keine Serveradresse. Sie ist ein Name wie example.org oder eine IP-Adresse.",
  "Put the user name in its own field, not in the address.":
    "Schreibe den Benutzernamen in sein eigenes Feld, nicht in die Adresse.",
  "The port is a number from 1 to 65535. SSH usually has 22.":
    "Der Port ist eine Zahl von 1 bis 65535. SSH hat meist 22.",
  "That is not a folder. Type its path on the server, like backups or /srv/backups.":
    "Das ist kein Ordner. Gib seinen Pfad auf dem Server ein, etwa backups oder /srv/backups.",
  "Backups over SSH go from the phone only: this Erevos has none.":
    "Backups über SSH gehen nur vom Telefon aus: Dieses Erevos hat das nicht.",
  "The server did not take that user name with the password or with Erevos’s key.":
    "Der Server hat diesen Benutzernamen weder mit dem Passwort noch mit dem Schlüssel von Erevos angenommen.",
  "The server does not let that user read or write in that folder.":
    "Der Server lässt diesen Benutzer in diesem Ordner nicht lesen oder schreiben.",
  "The server’s key is not the one Erevos kept for it, so nothing was sent. If the server was set up again, remove it here and add it again; if not, someone may be standing between you and it.":
    "Der Schlüssel des Servers ist nicht der, den Erevos für ihn behalten hat, also wurde nichts gesendet. Wenn der Server neu eingerichtet wurde, entferne ihn hier und füge ihn wieder hinzu; wenn nicht, steht vielleicht jemand zwischen dir und ihm.",
  "The server could not do it ({status}). It may have no room left.":
    "Der Server konnte es nicht tun ({status}). Vielleicht hat er keinen Platz mehr.",
  "The server did not show its key.":
    "Der Server hat seinen Schlüssel nicht gezeigt.",
  "This build of Erevos has no SFTP.":
    "Dieser Build von Erevos hat kein SFTP.",
  'Made a backup in {folder}, but it did not go to the server. {error}': 'Backup in {folder} gemacht, aber es ging nicht an den Server. {error}',
  'Made a backup in {folder} and sent it to {server}.': 'Backup in {folder} gemacht und an {server} gesendet.',
  'Stop sending to the server': 'Nicht mehr an den Server senden',
  'Automatic backups will go only to the folder from now on. Those already on the server stay there until you delete them.':
    'Automatische Backups gehen ab jetzt nur in den Ordner. Die schon auf dem Server bleiben dort, bis du sie löschst.',
  'Backups no longer go to the server.': 'Backups gehen nicht mehr an den Server.',
  'To a server too': 'Auch auf einen Server',
  'To {server}': 'An {server}',
  'Last one sent {when}.': 'Das letzte gesendet {when}.',
  'None sent yet.': 'Noch keines gesendet.',
  'Each automatic backup goes there too, and the server keeps the {n} newest.': 'Jedes automatische Backup geht auch dorthin, und der Server behält die {n} neuesten.',
  'The last one did not go: {error} Erevos tries again next time it opens.': 'Das letzte ging nicht: {error} Erevos versucht es wieder, wenn es das nächste Mal öffnet.',
  'Stop sending': 'Nicht mehr senden',
  'Folder address (WebDAV)': 'Ordneradresse (WebDAV)',
  'In Nextcloud: Files → Files settings → WebDAV gives the start; add a folder you made for backups, like …/remote.php/dav/files/NAME/Backups':
    'In Nextcloud: Dateien → Datei-Einstellungen → WebDAV gibt den Anfang; füge einen Ordner an, den du für Backups gemacht hast, etwa …/remote.php/dav/files/NAME/Backups',
  'User name': 'Benutzername',
  "Best an app password made for Erevos alone, in the server's security settings: you can take it back there without changing your own.":
    'Am besten ein App-Passwort nur für Erevos, aus den Sicherheitseinstellungen des Servers: Du kannst es dort zurücknehmen, ohne dein eigenes zu ändern.',
  'Add a server': 'Server hinzufügen',
  'That is not a folder address. It starts with https://': 'Das ist keine Ordneradresse. Sie beginnt mit https://',
  'The address has to start with https://, so the password and backups go encrypted.': 'Die Adresse muss mit https:// beginnen, damit Passwort und Backups verschlüsselt gehen.',
  'Put the user name and password in their own fields, not in the address.': 'Gib Benutzername und Passwort in ihren eigenen Feldern ein, nicht in der Adresse.',
  'The server did not take that user name and password.': 'Der Server hat diesen Benutzernamen und dieses Passwort nicht angenommen.',
  'That folder is not on the server. Make it there first.': 'Diesen Ordner gibt es auf dem Server nicht. Lege ihn dort zuerst an.',
  'The server has no room left for it.': 'Der Server hat keinen Platz mehr dafür.',
  'The server answered {status}.': 'Der Server antwortete {status}.',
  'Could not reach the server. {error}': 'Der Server war nicht erreichbar. {error}',
  "Each automatic backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, when one comes and roughly how big it is, and your address unless the backup goes through Tor, as the space's Tor setting says. Nothing goes until you add one.":
    "Jedes automatische Backup kann auch in einen Ordner auf einem Server deiner Wahl gehen, etwa deiner Nextcloud, über WebDAV. Der Server bekommt zufällige Bytes unter einem zufälligen Namen: Er kann sie nicht öffnen und nicht erkennen, dass sie von Erevos sind. Er sieht aber dein Konto, wann eines kommt und ungefähr wie groß es ist, und deine Adresse, außer das Backup geht über Tor, wie die Tor-Einstellung des Bereichs sagt. Nichts geht los, bis du einen hinzufügst.",
  "This space sends Everything through Tor, and Tor here cannot reach a server, so nothing went to it.":
    "Dieser Bereich sendet Alles über Tor, und Tor kann hier keinen Server erreichen, also ging nichts dorthin.",
  "There is no Erevos backup in that folder.":
    "In diesem Ordner ist kein Erevos-Backup.",
  "Restore from a server":
    "Von einem Server wiederherstellen",
  "The folder on your server that automatic backups went to. The password is used for this restore only and not kept.":
    "Der Ordner auf deinem Server, in den die automatischen Backups gingen. Das Passwort wird nur für diese Wiederherstellung benutzt und nicht aufbewahrt.",
  "Look there":
    "Dort nachsehen",
  "Backups on {server}, newest first. Choose one, then type its password.":
    "Backups auf {server}, die neuesten zuerst. Wähle eines und gib dann sein Passwort ein.",
  "In a browser the server has to let the web app in (CORS), and this one did not, or could not be reached.":
    "In einem Browser muss der Server die Web-App hereinlassen (CORS), und dieser tat es nicht oder war nicht erreichbar.",
  "Erevos forgets the server and its password here. The backups already on it stay there until you delete them.":
    "Erevos vergisst hier den Server und sein Passwort. Die Backups, die schon darauf sind, bleiben dort, bis du sie löschst.",
  "Send a backup there now and then; the server keeps the {n} newest.":
    "Schick ab und zu ein Backup dorthin; der Server behält die {n} neuesten.",
  "The last one did not go: {error}":
    "Das letzte ging nicht: {error}",
  "Send a backup now":
    "Jetzt ein Backup senden",
  "A backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV, each time you send one. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, your address, when one comes and roughly how big it is. Nothing goes until you add one.":
    "Ein Backup kann auch in einen Ordner auf einem Server deiner Wahl gehen, etwa deiner Nextcloud, über WebDAV, jedes Mal, wenn du eines sendest. Der Server bekommt zufällige Bytes unter einem zufälligen Namen: Er kann sie nicht öffnen und nicht erkennen, dass sie von Erevos sind. Er sieht aber dein Konto, deine Adresse, wann eines kommt und ungefähr wie groß es ist. Nichts geht los, bis du einen hinzufügst.",
  "Each automatic backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, your address, when one comes and roughly how big it is. Nothing goes until you add one.":
    "Jedes automatische Backup kann auch in einen Ordner auf einem Server deiner Wahl gehen, etwa deiner Nextcloud, über WebDAV. Der Server bekommt zufällige Bytes unter einem zufälligen Namen: Er kann sie nicht öffnen und nicht erkennen, dass sie von Erevos sind. Er sieht aber dein Konto, deine Adresse, wann eines kommt und ungefähr wie groß es ist. Nichts geht los, bis du einen hinzufügst.",
  "In a browser this works only with a server set to let the web app in (CORS), which Nextcloud is not as it comes. The desktop app and Android need nothing of it.":
    "In einem Browser geht das nur mit einem Server, der so eingestellt ist, dass er die Web-App hereinlässt (CORS), was Nextcloud von Haus aus nicht ist. Die Desktop-App und Android brauchen nichts davon.",
  "A backup larger than {size} MB does not come from a server. Download it from the server and tap Restore a backup.": "Ein Backup über {size} MB kommt nicht von einem Server. Lade es vom Server herunter und tippe auf Backup wiederherstellen.",
  "Automatic backups need a folder on {device}: choose one.":
    "Automatische Backups brauchen einen Ordner auf {device}: Wähle einen.",
  "Sent a backup to {server}.":
    "Backup an {server} gesendet.",
  "Choose the files":
    "Dateien wählen",
  "Choose the folder":
    "Ordner wählen",
  "No folder on {device} yet":
    "Noch kein Ordner auf {device}",
  "These automatic backups came with a backup made on another device, with their password; the folder they went to stays with that device. Choose a folder here, and they go on into it.":
    "Diese automatischen Backups kamen mit einem Backup von einem anderen Gerät, samt ihrem Passwort; der Ordner, in den sie gingen, bleibt bei jenem Gerät. Wähle hier einen Ordner, dann gehen sie dort weiter.",
  "Until then they go only to the server.":
    "Bis dahin gehen sie nur an den Server.",
  "Choose a folder":
    "Einen Ordner wählen",
  "What stays with each device and comes with no backup: the fingerprint, the folders Erevos may write in, what the phone lets it do and which apps make calls and send SMS. An XMPP account comes back as a new device of itself, and Matrix asks you to sign in again.":
    "Was bei jedem Gerät bleibt und mit keinem Backup kommt: der Fingerabdruck, die Ordner, in die Erevos schreiben darf, was das Telefon ihm erlaubt und welche Apps Anrufe und SMS übernehmen. Ein XMPP-Konto kommt als neues Gerät seiner selbst zurück, und Matrix bittet dich, dich erneut anzumelden.",
  "Its photos, files and voice messages are in {n} more file beside it, with the same start: keep them together.":
    "Seine Fotos, Dateien und Sprachnachrichten sind in {n} weiteren Datei daneben, mit demselben Anfang: Halte sie zusammen.",
  "Its photos, files and voice messages are in {n} more files beside it, with the same start: keep them together.":
    "Seine Fotos, Dateien und Sprachnachrichten sind in {n} weiteren Dateien daneben, mit demselben Anfang: Halte sie zusammen.",
  "A file of this backup is not there: {name}.":
    "Eine Datei dieses Backups ist nicht da: {name}.",
  "{n} files of this backup are not there, {name} among them.":
    "{n} Dateien dieses Backups sind nicht da, darunter {name}.",
  "This backup's photos, files and voice messages are in {n} more file beside it, whose name starts as its own or as an earlier backup's. Choose it.":
    "Die Fotos, Dateien und Sprachnachrichten dieses Backups sind in {n} weiteren Datei daneben, deren Name wie seiner oder wie der eines früheren Backups anfängt. Wähle sie.",
  "This backup's photos, files and voice messages are in {n} more files beside it, whose names start as its own or as an earlier backup's. Choose them all.":
    "Die Fotos, Dateien und Sprachnachrichten dieses Backups sind in {n} weiteren Dateien daneben, deren Namen wie seiner oder wie der eines früheren Backups anfangen. Wähle sie alle.",
  "This backup's photos, files and voice messages are in {n} more file beside it. Choose the folder the backup is in.":
    "Die Fotos, Dateien und Sprachnachrichten dieses Backups sind in {n} weiteren Datei daneben. Wähle den Ordner, in dem das Backup liegt.",
  "This backup's photos, files and voice messages are in {n} more files beside it. Choose the folder the backup is in.":
    "Die Fotos, Dateien und Sprachnachrichten dieses Backups sind in {n} weiteren Dateien daneben. Wähle den Ordner, in dem das Backup liegt.",
  "A file of this backup is missing: {name}. Nothing was changed.":
    "Eine Datei dieses Backups fehlt: {name}. Nichts wurde geändert.",
  "A file of this backup is damaged, or belongs to another backup: {name}. Nothing was changed.":
    "Eine Datei dieses Backups ist beschädigt oder gehört zu einem anderen Backup: {name}. Nichts wurde geändert.",
  "A file of this backup is damaged, or belongs to another backup: {name}.":
    "Eine Datei dieses Backups ist beschädigt oder gehört zu einem anderen Backup: {name}.",
  "Restore everything else without it? The photos, files and voice messages on {device} stay as they are, and those it holds do not come back.":
    "Alles andere ohne sie wiederherstellen? Die Fotos, Dateien und Sprachnachrichten auf {device} bleiben, wie sie sind, und die in ihr kommen nicht zurück.",
  "Restore everything else without them? The photos, files and voice messages on {device} stay as they are, and those they hold do not come back.":
    "Alles andere ohne sie wiederherstellen? Die Fotos, Dateien und Sprachnachrichten auf {device} bleiben, wie sie sind, und die in ihnen kommen nicht zurück.",
  "Restore the rest":
    "Den Rest wiederherstellen",
  "Restored without {n} file of the backup, {name}: the photos, files and voice messages in it did not come back.":
    "Ohne {n} Datei des Backups wiederhergestellt, {name}: Die Fotos, Dateien und Sprachnachrichten darin kamen nicht zurück.",
  "Restored without {n} files of the backup, {name} among them: the photos, files and voice messages in them did not come back.":
    "Ohne {n} Dateien des Backups wiederhergestellt, darunter {name}: Die Fotos, Dateien und Sprachnachrichten darin kamen nicht zurück.",
  "What takes room":
    "Was Platz belegt",
  "How much room Erevos takes on {device}, by kind: each automatic backup holds it all. Only the files’ names and sizes are looked at, here, and nothing is sent.":
    "Wie viel Platz Erevos auf {device} belegt, nach Art: Jedes automatische Backup enthält alles davon. Nur Namen und Größen der Dateien werden angesehen, hier, und nichts wird gesendet.",
  "In all: {size}":
    "Insgesamt: {size}",
  "Measure":
    "Messen",
  "Measure again":
    "Erneut messen",
  "The Collection, and photos and files in chats":
    "Die Sammlung sowie Fotos und Dateien in Chats",
  "Contact pictures":
    "Kontaktbilder",
  "Chat history":
    "Chatverlauf",
  "Backups kept inside Erevos":
    "Backups in Erevos selbst",
  "Left over from writes that did not end":
    "Reste unvollendeter Schreibvorgänge",
  "Cache":
    "Cache",
  "What you typed is not read yet. Tap Add first, then Find leftovers.":
    "Was du getippt hast, ist noch nicht gelesen. Tippe zuerst auf „Hinzufügen“, dann auf „Reste suchen“.",
  "Did you type every PIN and password?":
    "Hast du jede PIN und jedes Passwort eingegeben?",
  "Read so far: this space only.":
    "Bisher gelesen: nur dieser Bereich.",
  "Read so far: this space and one more.":
    "Bisher gelesen: dieser Bereich und einer mehr.",
  "Read so far: this space and {n} more.":
    "Bisher gelesen: dieser Bereich und {n} weitere.",
  "Photos and files of hidden chats, or of a space, whose PIN or password you did not type above are counted as leftovers, and deleting them loses them for good. Erevos cannot tell whether you have any: type each one first.":
    "Fotos und Dateien versteckter Chats oder eines Bereichs, deren PIN oder Passwort du oben nicht eingegeben hast, zählen als Reste, und wenn du sie löschst, sind sie für immer weg. Erevos kann nicht wissen, ob du solche hast: gib zuerst jede ein.",
  "Type them first":
    "Erst eingeben",
  "Every one is typed":
    "Alle sind eingegeben",
  "Photos and videos taken while Erevos was locked":
    "Fotos und Videos, aufgenommen, während Erevos gesperrt war",
  "Speech model, for In words":
    "Sprachmodell für In Worten",
  "Translation model":
    "Übersetzungsmodell",
  "Erevos's folder in the phone's storage":
    "Der Ordner von Erevos im Speicher des Telefons",
  "Contacts, chats and settings, encrypted":
    "Kontakte, Chats und Einstellungen, verschlüsselt",
  "Android's own files for Erevos":
    "Androids eigene Dateien für Erevos",
  "Some of what a place keeps could not be read, so nothing is taken for a leftover. Try again later.":
    "Einiges, was ein Ort aufbewahrt, ließ sich nicht lesen, daher gilt nichts als Rest. Versuche es später noch einmal.",
  "Nothing opens with that. Check it and type it again.":
    "Damit öffnet sich nichts. Prüfe es und gib es erneut ein.",
  "Opened {opened} of {count}; they are read with the rest.":
    "{opened} von {count} geöffnet; sie werden mit dem Rest gelesen.",
  "Opened, and it is read with the rest.":
    "Geöffnet, und es wird mit dem Rest gelesen.",
  "That one is read already.":
    "Das wird schon gelesen.",
  "Delete the leftovers?":
    "Die Reste löschen?",
  "{size} of photos and files that none of the places read here names (places read: {n}). A place you did not open here loses its photos and files for good: open every one first. Backups already made keep them.":
    "{size} an Fotos und Dateien, die keiner der hier gelesenen Orte nennt (gelesene Orte: {n}). Ein Ort, den du hier nicht geöffnet hast, verliert seine Fotos und Dateien für immer: Öffne zuerst alle. Bereits erstellte Backups behalten sie.",
  "{size} freed.":
    "{size} freigegeben.",
  "Photos and files that nothing on the phone names any more, as those of an import that stopped in its middle, stay on it and in every backup. Only a place opened with its key can say which are its own: so first type here, one at a time or several at once separated by commas or spaces, the PIN of each of your hidden chats and the password of any other space you have. This space is read by itself. Nothing is deleted before you see how much and say so; a file written in the last day is never taken.":
    "Fotos und Dateien, die nichts auf dem Telefon mehr nennt, etwa die eines Imports, der mittendrin abbrach, bleiben darauf und in jedem Backup. Nur ein mit seinem Schlüssel geöffneter Ort kann sagen, welche ihm gehören: Gib deshalb hier zuerst, einzeln oder mehrere auf einmal durch Komma oder Leerzeichen getrennt, die PIN jedes deiner versteckten Chats und das Passwort jedes anderen Bereichs ein, den du hast. Dieser Bereich wird von selbst gelesen. Nichts wird gelöscht, bevor du siehst, wie viel es ist, und zustimmst; eine Datei, die am letzten Tag geschrieben wurde, wird nie erfasst.",
  "PIN or password":
    "PIN oder Passwort",
  "Read with this space: {n}":
    "Mit diesem Bereich gelesen: {n}",
  "Leftovers: {size} in {n} chunks.":
    "Reste: {size} in {n} Teilen.",
  "No leftovers.":
    "Keine Reste.",
  "Find leftovers":
    "Reste suchen",
  "Delete them":
    "Sie löschen",
  "Leftovers":
    "Reste",
  "The backup itself is not there.":
    "Das Backup selbst ist nicht da.",
  "The backup itself is still empty there.":
    "Das Backup selbst ist dort noch leer.",
  "The backup could not be checked there.":
    "Das Backup konnte dort nicht geprüft werden.",
  "The backup there does not read back as it was sent.": "Das Backup dort liest sich nicht so, wie es gesendet wurde.",
  "It is not made with the automatic backups’ password, so it cannot be checked here.":
    "Es ist nicht mit dem Passwort der automatischen Backups gemacht und kann hier nicht geprüft werden.",
  "The backup itself is damaged: {error}":
    "Das Backup selbst ist beschädigt: {error}",
  "There is no backup there.":
    "Dort ist kein Backup.",
  "Check the backups":
    "Backups prüfen",
  "After each automatic backup Erevos reads it back from the folder: it opens with its password, every part it names is there, of its size, and two of them, picked at random, are read through and open too. Of the server it then only looks at what is listed there, so nothing is downloaded. Check now also downloads the server’s newest backup and ten of its parts, and reads ten in the folder.":
    "Nach jedem automatischen Backup liest Erevos es aus dem Ordner zurück: Es öffnet sich mit seinem Passwort, jeder Teil, den es nennt, ist da, in seiner Größe, und zwei davon, zufällig gewählt, werden ganz gelesen und öffnen sich auch. Vom Server sieht es dann nur an, was dort gelistet ist, also wird nichts heruntergeladen. Jetzt prüfen lädt außerdem das neueste Backup des Servers und zehn seiner Teile herunter und liest zehn im Ordner.",
  "Checking…":
    "Wird geprüft…",
  "Check now":
    "Jetzt prüfen",
  "{place}: not checked yet.":
    "{place}: noch nicht geprüft.",
  "{place}, {when}: {error}":
    "{place}, {when}: {error}",
  "{place}, {when}: of its {parts} parts, {missing} are missing and {damaged} are not as made. A restore would lack their photos and files. Back up now, then check again.":
    "{place}, {when}: Von seinen {parts} Teilen fehlen {missing} und {damaged} sind nicht wie gemacht. Eine Wiederherstellung hätte ihre Fotos und Dateien nicht. Mach jetzt ein Backup und prüfe dann erneut.",
  "{place}, {when}: whole. It opens, all {parts} parts are there, and the {read} read through open too.":
    "{place}, {when}: vollständig. Es öffnet sich, alle {parts} Teile sind da, und die {read} ganz gelesenen öffnen sich auch.",
  "{place}, {when}: the backup and all {parts} parts are there, each of its size.":
    "{place}, {when}: Das Backup und alle {parts} Teile sind da, jeder in seiner Größe.",
  "Stopped after {done} of {count} parts.":
    "Nach {done} von {count} Teilen angehalten.",
  "Checking the parts: {done} of {count}":
    "Teile werden geprüft: {done} von {count}",
  "Full check of the folder":
    "Ordner vollständig prüfen",
  "The full check reads every part in the folder through and compares it with the SHA-256 the backup wrote down for it. It takes a few minutes for many GB, and nothing leaves the phone.":
    "Die vollständige Prüfung liest jeden Teil im Ordner ganz und vergleicht ihn mit dem SHA-256, den das Backup für ihn festgehalten hat. Bei vielen GB dauert sie einige Minuten, und nichts verlässt das Telefon.",
  "The check after it found a problem: {error}":
    "Die Prüfung danach fand ein Problem: {error}",
  "The check after it found {missing} of its {parts} parts missing and {damaged} damaged.":
    "Die Prüfung danach fand von seinen {parts} Teilen {missing} fehlend und {damaged} beschädigt.",
  "Making the backup…": "Backup wird erstellt…",
  "Gathering chats, contacts, SMS, calls and settings…": "Chats, Kontakte, SMS, Anrufe und Einstellungen werden gesammelt…",
  "Encrypting and saving…": "Verschlüsseln und speichern…",
  "Encrypting photos, files and voice messages…": "Fotos, Dateien und Sprachnachrichten werden verschlüsselt…",
  "Keep Erevos open until it is done: a notice says when.": "Lass Erevos offen, bis es fertig ist: Eine Mitteilung sagt dir, wann.",
  "Backup made": "Backup erstellt",
  "{name} ({size}) is saved in {folder}.": "{name} ({size}) ist in {folder} gespeichert.",
  "Encrypting and sending…": "Wird verschlüsselt und gesendet…",
  "Sent a backup to {server}: {total}.": "Backup an {server} gesendet: {total}.",
  "Or to {server}, your server: it gets the backup encrypted, under a random name.": "Oder an {server}, deinen Server: Er bekommt das Backup verschlüsselt, unter einem zufälligen Namen.",
  "Or to a folder on a server of yours over WebDAV, such as Nextcloud: it gets the backup encrypted, under a random name.": "Oder in einen Ordner auf einem eigenen Server über WebDAV, etwa Nextcloud: Er bekommt das Backup verschlüsselt, unter einem zufälligen Namen.",
  "To a server (WebDAV)": "Auf einen Server (WebDAV)",
  "Sent a backup to {server}, with {n} file beside it: {total} in all.": "Backup an {server} gesendet, mit {n} Datei daneben: {total} insgesamt.",
  "Sent a backup to {server}, with {n} files beside it: {total} in all.": "Backup an {server} gesendet, mit {n} Dateien daneben: {total} insgesamt.",
  "The backup itself is there, but not of the size it was sent with.": "Das Backup selbst ist da, aber nicht in der Größe, mit der es gesendet wurde.",
  "A backup of {total} in all went to {server}.": "Ein Backup von insgesamt {total} ging an {server}.",
  "{name} and {n} file beside it, {total} in all, are saved in {folder}.": "{name} und {n} Datei daneben, insgesamt {total}, sind in {folder} gespeichert.",
  "{name} and {n} files beside it, {total} in all, are saved in {folder}.": "{name} und {n} Dateien daneben, insgesamt {total}, sind in {folder} gespeichert.",
  "A backup sent by hand goes whole each time, with every photo and file: up to about {size} now.":
    "Ein von Hand gesendetes Backup geht jedes Mal ganz, mit jedem Foto und jeder Datei: jetzt bis zu etwa {size}.",
  "A backup sent by hand goes whole each time, with every photo and file.":
    "Ein von Hand gesendetes Backup geht jedes Mal ganz, mit jedem Foto und jeder Datei.",
  "With automatic backups on, only what is new goes each time.":
    "Mit eingeschalteten automatischen Backups geht jedes Mal nur, was neu ist.",
  "The server keeps the {n} newest whole.":
    "Der Server behält die {n} neuesten ganz.",
  "Automatic backups to a server":
    "Automatische Backups auf einen Server",
  "Add the WebDAV folder they go to, such as one in your Nextcloud. Then choose their password: from then on Erevos sends one by itself every day, encrypted.":
    "Füge den WebDAV-Ordner hinzu, in den sie gehen, etwa einen in deiner Nextcloud. Wähle dann ihr Passwort: Ab dann schickt Erevos jeden Tag von selbst eines, verschlüsselt.",
  "Only to {server}":
    "Nur an {server}",
  "Made while Erevos is open, and as it goes to the background, once the last one is older than that. A folder on {device} as well keeps one more copy close at hand.":
    "Erstellt, während Erevos offen ist und wenn es in den Hintergrund geht, sobald das letzte älter ist. Ein Ordner auf {device} dazu hält eine weitere Kopie griffbereit.",
  "Automatic backups stop too, as they have no folder on {device}. Those already on the server stay there until you delete them.":
    "Auch die automatischen Backups hören auf, da sie keinen Ordner auf {device} haben. Die schon auf dem Server bleiben dort, bis du sie löschst.",
  // Google Drive (lib/google-drive.ts).
  "Not sent to Google Drive. {error}": "Nicht an Google Drive gesendet. {error}",
  "Sent a backup to Google Drive.": "Backup an Google Drive gesendet.",
  "Automatic backups will go only to the folder and Google Drive from now on. Those already on the server stay there until you delete them.":
    "Automatische Backups gehen ab jetzt nur in den Ordner und an Google Drive. Die schon auf dem Server bleiben dort, bis du sie löschst.",
  "Automatic backups will go only to Google Drive from now on. Those already on the server stay there until you delete them.":
    "Automatische Backups gehen ab jetzt nur an Google Drive. Die schon auf dem Server bleiben dort, bis du sie löschst.",
  "Automatic backups stop too, as they have no folder on {device}. Those already in your Google Drive stay there until you delete them.":
    "Auch die automatischen Backups hören auf, da sie keinen Ordner auf {device} haben. Die schon in deinem Google Drive bleiben dort, bis du sie löschst.",
  "Google takes back Erevos's access to your Google Drive, and Erevos forgets the sign-in here. The backups already there stay until you delete them.":
    "Google nimmt Erevos den Zugriff auf dein Google Drive wieder, und Erevos vergisst hier die Anmeldung. Die Backups, die schon dort sind, bleiben, bis du sie löschst.",
  "Stop sending to Google Drive": "Nicht mehr an Google Drive senden",
  "Backups no longer go to Google Drive.": "Backups gehen nicht mehr an Google Drive.",
  "Backups no longer go to Google Drive, but Google could not be reached to take back Erevos's access: you can take it back in your Google account's security settings.":
    "Backups gehen nicht mehr an Google Drive, aber Google war nicht erreichbar, um Erevos den Zugriff zu entziehen: Du kannst ihn in den Sicherheitseinstellungen deines Google-Kontos selbst entziehen.",
  "There is no Erevos backup in that Google Drive.": "In diesem Google Drive ist kein Erevos-Backup.",
  "Only to {server} and Google Drive": "Nur an {server} und Google Drive",
  "Only to Google Drive": "Nur an Google Drive",
  "To Google Drive too": "Auch an Google Drive",
  "To Google Drive": "An Google Drive",
  "Each automatic backup goes there too, into the folder named Erevos, which keeps the {n} newest.":
    "Jedes automatische Backup geht auch dorthin, in den Ordner namens Erevos, der die {n} neuesten behält.",
  "Automatic backups are off, so none goes there. Turn them on to send one every day.":
    "Automatische Backups sind aus, also geht keines dorthin. Schalte sie ein, um jeden Tag eines zu senden.",
  "Turn on automatic backups": "Automatische Backups einschalten",
  "Sign in with Google again": "Erneut mit Google anmelden",
  "Each automatic backup can also go to your Google Drive, into a folder named Erevos that Erevos makes there. Google gets random bytes under a random name and cannot open them, but it knows your account, when one comes and how big it is. Nothing goes until you sign in with Google.":
    "Jedes automatische Backup kann auch in dein Google Drive gehen, in einen Ordner namens Erevos, den Erevos dort anlegt. Google bekommt zufällige Bytes unter einem zufälligen Namen und kann sie nicht öffnen, kennt aber dein Konto und weiß, wann eines kommt und wie groß es ist. Nichts geht los, bis du dich mit Google anmeldest.",
  "Sign in with Google": "Mit Google anmelden",
  "Google Drive is checked as a server is.": "Google Drive wird wie ein Server geprüft.",
  "Restore from Google Drive": "Von Google Drive wiederherstellen",
  "Backups in Google Drive, newest first. Choose one, then type its password.":
    "Backups in Google Drive, die neuesten zuerst. Wähle eines und gib dann sein Passwort ein.",
  "Google Drive is not in this build of Erevos.": "Diese Version von Erevos hat kein Google Drive.",
  "Google no longer lets Erevos into your Google Drive. Sign in with Google again.":
    "Google lässt Erevos nicht mehr in dein Google Drive. Melde dich wieder mit Google an.",
  "Google Drive answered {status}.": "Google Drive antwortete {status}.",
  "Your Google Drive has no room left for it.": "Dein Google Drive hat keinen Platz mehr dafür.",
  "That file is not in your Google Drive any more.": "Diese Datei ist nicht mehr in deinem Google Drive.",
  "This sign-in is not one Erevos started here, or it is more than {minutes} minutes old. Start it again.":
    "Diese Anmeldung hat Erevos hier nicht begonnen, oder sie ist älter als {minutes} Minuten. Starte sie noch einmal.",
  "You did not allow it at Google, so nothing changed.": "Du hast es bei Google nicht erlaubt, also hat sich nichts geändert.",
  "Google did not take the sign-in: {error}. Start it again.": "Google hat die Anmeldung nicht angenommen: {error}. Starte sie noch einmal.",
  "Erevos was not allowed to keep files in your Google Drive. Sign in again and allow it.":
    "Erevos durfte keine Dateien in deinem Google Drive ablegen. Melde dich wieder an und erlaube es.",
  "Automatic backups went only to Google Drive, and the Erevos from F-Droid sends none there, so none goes anywhere now. Choose a folder on {device}, or add a server, and they go on there.":
    "Die automatischen Backups gingen nur an Google Drive, und das Erevos aus F-Droid sendet keine dorthin, also geht jetzt keines irgendwohin. Wähle einen Ordner auf {device} oder füge einen Server hinzu, dann gehen sie dort weiter.",
  "No longer sent to Google Drive":
    "Nicht mehr an Google Drive gesendet",
  "The Erevos from F-Droid keeps to services anyone may run, so it sends no backups to Google Drive. Those already there stay until you delete them. Stop sending also takes back, at Google, Erevos's access to your Google Drive.":
    "Das Erevos aus F-Droid bleibt bei Diensten, die jeder selbst betreiben kann, daher sendet es keine Backups an Google Drive. Die schon dort sind, bleiben, bis du sie löschst. „Nicht mehr senden“ nimmt Erevos außerdem bei Google den Zugriff auf dein Google Drive wieder.",
  "The server stopped waiting: the connection was too slow (408). Send again on a faster connection.":
    "Der Server hat aufgehört zu warten: Die Verbindung war zu langsam (408). Sende es noch einmal über eine schnellere Verbindung.",
  "The server keeps a file there, or the folder, locked (423), as a server may for up to an hour after it cut an upload off. Try again later, on a fast connection.":
    "Der Server hält dort eine Datei oder den Ordner gesperrt (423), wie es ein Server bis zu einer Stunde lang tun kann, nachdem er ein Hochladen abgebrochen hat. Versuche es später noch einmal, über eine schnelle Verbindung.",
  "Backup progress": "Fortschritt der Backups",
  "Restoring the backup…":
    "Backup wird wiederhergestellt…",
  "Putting back photos, files and voice messages…":
    "Fotos, Dateien und Sprachnachrichten werden wiederhergestellt…",
  "Putting back chats, contacts and settings…":
    "Chats, Kontakte und Einstellungen werden wiederhergestellt…",
  "Keep Erevos open until it is done: then it opens again as the backup has it.":
    "Lass Erevos offen, bis es fertig ist: Dann öffnet es sich wieder so, wie das Backup es hat.",
  "The last confirmed backup":
    "Das letzte bestätigte Backup",
  "Automatic backups are off, so Erevos has none to confirm. Turn them on under Automatic backups, below.":
    "Automatische Backups sind aus, also hat Erevos keines zu bestätigen. Schalte sie unten unter „Automatische Backups“ ein.",
  "{when}, in {place}.":
    "{when}, in {place}.",
  "None yet: the first is made while Erevos is open.":
    "Noch keines: Das erste entsteht, während Erevos offen ist.",
  "It is older than automatic backups should leave it. Keep Erevos open for a moment, or press Back up now.":
    "Es ist älter, als automatische Backups es werden lassen sollten. Lass Erevos einen Moment offen oder tippe auf „Jetzt sichern“.",
  "It holds every space, with its chats, photos and files, and the phone’s SMS and calls.":
    "Es enthält jeden Bereich mit seinen Chats, Fotos und Dateien sowie die SMS und Anrufe des Telefons.",
  "It holds every space, with its chats, photos and files, and the phone’s SMS.":
    "Es enthält jeden Bereich mit seinen Chats, Fotos und Dateien sowie die SMS des Telefons.",
  "It holds every space, with its chats, photos and files, and the phone’s calls.":
    "Es enthält jeden Bereich mit seinen Chats, Fotos und Dateien sowie die Anrufe des Telefons.",
  "It holds every space, with its chats, photos and files.":
    "Es enthält jeden Bereich mit seinen Chats, Fotos und Dateien.",
  "Restore test, {when}: the password is right, and the newest backup opens in every place it goes to.":
    "Wiederherstellungstest, {when}: Das Passwort stimmt, und das neueste Backup lässt sich an jedem Ort öffnen, an den es geht.",
  "Restore test, {when}: the password is right, but a backup has a problem. See Check the backups, below.":
    "Wiederherstellungstest, {when}: Das Passwort stimmt, aber ein Backup hat ein Problem. Siehe „Backups prüfen“ weiter unten.",
  "Restore test":
    "Wiederherstellungstest",
  "Type the password of automatic backups, as a restore would ask for it. Erevos checks it is the right one, then reads the newest backup back from each place and opens it. Nothing Erevos keeps here changes.":
    "Gib das Passwort der automatischen Backups ein, so wie eine Wiederherstellung danach fragen würde. Erevos prüft, ob es das richtige ist, liest dann das neueste Backup von jedem Ort zurück und öffnet es. Nichts von dem, was Erevos hier aufbewahrt, ändert sich.",
  "Test":
    "Testen",
  "Every space, with its contacts, chats and hidden chats, as they were when the backup was made.":
    "Jeder Bereich mit seinen Kontakten, Chats und versteckten Chats, so wie sie waren, als das Backup gemacht wurde.",
  "Every space, with its contacts, chats, photos, files and hidden chats, as they were when the backup was made.":
    "Jeder Bereich mit seinen Kontakten, Chats, Fotos, Dateien und versteckten Chats, so wie sie waren, als das Backup gemacht wurde.",
  "Your settings, such as the language and the notices.":
    "Deine Einstellungen, etwa die Sprache und die Benachrichtigungen.",
  "What was written or received after the backup was made.":
    "Was nach dem Backup geschrieben oder empfangen wurde.",
  "The phone’s SMS.":
    "Die SMS des Telefons.",
  "The phone’s calls and blocked numbers.":
    "Die Anrufe des Telefons und die blockierten Nummern.",
  "Nostr, if the backup has it: its key and its chats.":
    "Nostr, falls das Backup es enthält: sein Schlüssel und seine Chats.",
  "XMPP, if the backup has it: the account, its contacts and its chats.":
    "XMPP, falls das Backup es enthält: das Konto, seine Kontakte und seine Chats.",
  "Chats that went on after the backup start a new encrypted conversation by themselves. A contact whose Erevos is older may have to send you their contact link again.":
    "Chats, die nach dem Backup weitergingen, beginnen von selbst eine neue verschlüsselte Unterhaltung. Ein Kontakt, dessen Erevos älter ist, muss dir vielleicht seinen Kontaktlink erneut schicken.",
  "A group that moved on much since then: ask to be added again.":
    "Eine Gruppe, die sich seitdem stark verändert hat: Bitte darum, wieder hinzugefügt zu werden.",
  "Matrix, if the backup has it: the space signs in again, as a new device. Its Security Key opens the messages from before.":
    "Matrix, falls das Backup es enthält: Der Bereich meldet sich erneut an, als neues Gerät. Sein Sicherheitsschlüssel öffnet die Nachrichten von früher.",
  "XMPP, if the backup has it: it goes on as a new device, and every encrypted conversation begins again.":
    "XMPP, falls das Backup es enthält: Es geht als neues Gerät weiter, und jede verschlüsselte Unterhaltung beginnt neu.",
  "Automatic backups, on another phone: choose their folder again under Backups.":
    "Automatische Backups, auf einem anderen Telefon: Wähle ihren Ordner unter „Backups“ erneut.",
  "The backup’s photos, files and voice messages: you chose to restore without them.":
    "Die Fotos, Dateien und Sprachnachrichten des Backups: Du hast gewählt, ohne sie wiederherzustellen.",
  "The SMS in the backup: Erevos is not the SMS app.":
    "Die SMS im Backup: Erevos ist nicht die SMS-App.",
  "The calls in the backup: Erevos is not the phone app.":
    "Die Anrufe im Backup: Erevos ist nicht die Telefon-App.",
  "XMPP, if the backup has it: messages encrypted to the old device after the backup.":
    "XMPP, falls das Backup es enthält: Nachrichten, die nach dem Backup für das alte Gerät verschlüsselt wurden.",
  "What comes back":
    "Was zurückkommt",
  "What starts or connects again":
    "Was neu beginnt oder sich neu verbindet",
  "What does not come back":
    "Was nicht zurückkommt",
  // The card at the top of Backups (#143).
  "Fewer choices": "Weniger Optionen",
  "More choices: other places, room taken": "Mehr Optionen: andere Orte, belegter Platz",
  "Read back since it was made: it opens, and its parts are there.": "Seit es gemacht wurde, zurückgelesen: Es öffnet sich, und seine Teile sind da.",
  "Not read back since it was made, so not yet known to open. Back up and check now reads it back.": "Seit es gemacht wurde, nicht zurückgelesen, also noch nicht sicher, dass es sich öffnet. „Jetzt sichern und prüfen“ liest es zurück.",
  "Its password has not been tried on it here yet: Restore test does that, as a restore would.": "Sein Passwort wurde hier noch nicht daran ausprobiert: Das macht der Wiederherstellungstest, wie eine Wiederherstellung.",
  "Back up and check now": "Jetzt sichern und prüfen",
  "Less than a minute left": "Weniger als eine Minute übrig",
  "About {n} minute left": "Etwa {n} Minute übrig",
  "About {n} minutes left": "Etwa {n} Minuten übrig",
  "The server’s settings changed while the backup was going there. The next one goes with the new ones.":
    "Die Einstellungen des Servers haben sich geändert, während das Backup dorthin ging. Das nächste geht mit den neuen.",
  "Some of what Erevos keeps cannot be read, so no automatic backup is made now. The backups made before stay as they are.":
    "Ein Teil dessen, was Erevos aufbewahrt, lässt sich nicht lesen, daher wird jetzt kein automatisches Backup erstellt. Die früheren Backups bleiben, wie sie sind.",
  "Some of what Erevos keeps cannot be read":
    "Ein Teil dessen, was Erevos aufbewahrt, lässt sich nicht lesen",
  "A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. Restore a backup: one tap opens Backups. Or start that part empty; the damaged file is set aside, not deleted.":
    "Eine Datei von Erevos ist beschädigt, daher erscheint dieser Teil leer und es wird nichts Neues darin aufbewahrt. Stelle ein Backup wieder her: Ein Tippen öffnet Backups. Oder beginne diesen Teil leer; die beschädigte Datei wird beiseitegelegt, nicht gelöscht.",
  "A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. You can start that part empty; the damaged file is set aside, not deleted.":
    "Eine Datei von Erevos ist beschädigt, daher erscheint dieser Teil leer und es wird nichts Neues darin aufbewahrt. Du kannst diesen Teil leer beginnen; die beschädigte Datei wird beiseitegelegt, nicht gelöscht.",
  "Start it empty":
    "Leer beginnen",
  "Tap again to start it empty":
    "Erneut tippen, um leer zu beginnen",
  "Pieces given to friends":
    "An Freunde gegebene Teile",
  "You gave friends pieces of the backup password you have now. With a new password those pieces open none of the backups made from now on. Set it, then give new pieces under Give pieces to friends.":
    "Du hast Freunden Teile des jetzigen Backup-Passworts gegeben. Mit einem neuen Passwort öffnen diese Teile keines der Backups, die ab jetzt erstellt werden. Lege es fest und gib dann unter „Teile an Freunde geben“ neue Teile aus.",
  "Linked computers and browsers: on each, open Linked devices and tap Link again.":
    "Verbundene Computer und Browser: Öffne auf jedem „Verbundene Geräte“ und tippe auf „Erneut verbinden“.",
  "The backup itself is larger than {size} MB, which is more than comes back from a server. Make it into a folder instead, or keep fewer messages.":
    "Das Backup selbst ist größer als {size} MB, mehr als von einem Server zurückkommt. Erstelle es stattdessen in einem Ordner oder behalte weniger Nachrichten.",
  "The Collection you keep out of backups: its photos and files on this phone are deleted, and no backup holds them. Copy them elsewhere first.":
    "Die Sammlung, die du aus den Backups heraushältst: Ihre Fotos und Dateien auf diesem Telefon werden gelöscht, und kein Backup enthält sie. Kopiere sie vorher woandershin.",
  "A group you made yourself, if it moved on since the backup: its members no longer see what you write there. Make it again and add them.":
    "Eine Gruppe, die du selbst erstellt hast, falls sie seit dem Backup weitergegangen ist: Ihre Mitglieder sehen nicht mehr, was du dort schreibst. Erstelle sie neu und füge sie hinzu.",
  "The server did not answer in time, so Erevos stopped waiting for it.":
    "Der Server hat nicht rechtzeitig geantwortet, deshalb wartet Erevos nicht länger auf ihn.",
  "It stopped for the restore, and goes again next time.":
    "Es wurde für die Wiederherstellung angehalten und läuft beim nächsten Mal wieder.",
  "Waiting for the automatic backup under way to stop…":
    "Warten, bis das laufende automatische Backup anhält…",
  "There is one, but this device’s clock was ahead when it was made, so when is not known.":
    "Es gibt eines, aber die Uhr dieses Geräts ging vor, als es gemacht wurde, daher ist nicht bekannt, wann.",
  "Erevos makes a new one by itself. Keep it open for a moment, or press Back up now.":
    "Erevos macht von selbst ein neues. Lass es einen Moment offen oder tippe auf „Jetzt sichern“.",
};
