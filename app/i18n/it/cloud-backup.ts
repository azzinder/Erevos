// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// L’italiano dei backup su un server (lib/backup-cloud.ts, app/backup.tsx) (i18n/it/index.ts).
export const cloudBackup: Record<string, string> = {
  "Erevos has not kept this server’s key yet, so nothing was sent to it. Add the server again.":
    "Erevos non ha ancora conservato la chiave di questo server, quindi non gli è stato inviato nulla. Aggiungi di nuovo il server.",
  "The server does not know this phone yet":
    "Il server non conosce ancora questo telefono",
  "If you sign in there with a key and not a password, add this phone’s line to the file .ssh/authorized_keys of that user on the server, then try again:":
    "Se accedi lì con una chiave e non con una password, aggiungi la riga di questo telefono al file .ssh/authorized_keys di quell’utente sul server, poi riprova:",
  "Is this your server?":
    "È questo il tuo server?",
  "Erevos reached {server}. The fingerprint of its key is:\n\n{fingerprint}\n\nIf you can, compare it with the one your server shows. Erevos keeps it, and from now on sends nothing to a server with another key.":
    "Erevos ha raggiunto {server}. L’impronta della sua chiave è:\n\n{fingerprint}\n\nSe puoi, confrontala con quella che mostra il tuo server. Erevos la conserva e d’ora in poi non invia nulla a un server con un’altra chiave.",
  "It is mine":
    "È il mio",
  "WebDAV (Nextcloud)":
    "WebDAV (Nextcloud)",
  "SSH (SFTP)":
    "SSH (SFTP)",
  "The name or IP address you sign in to with SSH, like example.org.":
    "Il nome o l’indirizzo IP a cui accedi con SSH, come example.org.",
  "Port":
    "Porta",
  "Leave it empty for 22, the usual one.":
    "Lascia vuoto per la 22, quella solita.",
  "Folder":
    "Cartella",
  "A folder that is already on the server: backups for one in that user’s home, or a whole path like /srv/backups.":
    "Una cartella che c’è già sul server: backups per una nella home di quell’utente, o un percorso intero come /srv/backups.",
  "Leave it empty if the server takes only keys: then give it this phone’s key, below.":
    "Lasciala vuota se il server accetta solo chiavi: dagli allora la chiave di questo telefono, qui sotto.",
  "This phone’s key: for a server that takes keys, add this line to the file .ssh/authorized_keys of that user on the server. Its private half is kept in this phone’s keystore and, encrypted, in your backups.":
    "La chiave di questo telefono: per un server che accetta chiavi, aggiungi questa riga al file .ssh/authorized_keys di quell’utente sul server. La sua metà privata è custodita nell’archivio chiavi di questo telefono e, cifrata, nei tuoi backup.",
  "Copy the line":
    "Copia la riga",
  "That is not a server address. It is a name like example.org, or an IP address.":
    "Non è un indirizzo di server. È un nome come example.org, o un indirizzo IP.",
  "Put the user name in its own field, not in the address.":
    "Metti il nome utente nel suo campo, non nell’indirizzo.",
  "The port is a number from 1 to 65535. SSH usually has 22.":
    "La porta è un numero da 1 a 65535. SSH di solito ha la 22.",
  "That is not a folder. Type its path on the server, like backups or /srv/backups.":
    "Non è una cartella. Scrivi il suo percorso sul server, come backups o /srv/backups.",
  "Backups over SSH go from the phone only: this Erevos has none.":
    "I backup via SSH partono solo dal telefono: questo Erevos non ce l’ha.",
  "The server did not take that user name with the password or with Erevos’s key.":
    "Il server non ha accettato quel nome utente né con la password né con la chiave di Erevos.",
  "The server does not let that user read or write in that folder.":
    "Il server non lascia leggere o scrivere a quell’utente in quella cartella.",
  "The server’s key is not the one Erevos kept for it, so nothing was sent. If the server was set up again, remove it here and add it again; if not, someone may be standing between you and it.":
    "La chiave del server non è quella che Erevos ha conservato per lui, quindi non è stato inviato nulla. Se il server è stato reinstallato, toglilo qui e aggiungilo di nuovo; altrimenti qualcuno potrebbe trovarsi tra te e lui.",
  "The server could not do it ({status}). It may have no room left.":
    "Il server non è riuscito a farlo ({status}). Forse non ha più spazio.",
  "The server did not show its key.":
    "Il server non ha mostrato la sua chiave.",
  "This build of Erevos has no SFTP.":
    "Questa build di Erevos non ha SFTP.",
  'Made a backup in {folder}, but it did not go to the server. {error}': 'Backup fatto in {folder}, ma non è arrivato al server. {error}',
  'Made a backup in {folder} and sent it to {server}.': 'Backup fatto in {folder} e inviato a {server}.',
  'Stop sending to the server': 'Smetti di inviare al server',
  'Automatic backups will go only to the folder from now on. Those already on the server stay there until you delete them.':
    'D’ora in poi i backup automatici andranno solo nella cartella. Quelli già sul server restano lì finché non li cancelli.',
  'Backups no longer go to the server.': 'I backup non vanno più al server.',
  'To a server too': 'Anche su un server',
  'To {server}': 'A {server}',
  'Last one sent {when}.': 'L’ultimo inviato {when}.',
  'None sent yet.': 'Nessuno inviato ancora.',
  'Each automatic backup goes there too, and the server keeps the {n} newest.': 'Ogni backup automatico va anche lì, e il server tiene i {n} più recenti.',
  'The last one did not go: {error} Erevos tries again next time it opens.': 'L’ultimo non è partito: {error} Erevos riprova la prossima volta che si apre.',
  'Stop sending': 'Smetti di inviare',
  'Folder address (WebDAV)': 'Indirizzo della cartella (WebDAV)',
  'In Nextcloud: Files → Files settings → WebDAV gives the start; add a folder you made for backups, like …/remote.php/dav/files/NAME/Backups':
    'In Nextcloud: File → Impostazioni file → WebDAV dà l’inizio; aggiungi una cartella creata per i backup, come …/remote.php/dav/files/NOME/Backups',
  'User name': 'Nome utente',
  "Best an app password made for Erevos alone, in the server's security settings: you can take it back there without changing your own.":
    'Meglio una password per app solo per Erevos, dalle impostazioni di sicurezza del server: puoi revocarla lì senza cambiare la tua.',
  'Add a server': 'Aggiungi un server',
  'That is not a folder address. It starts with https://': 'Questo non è l’indirizzo di una cartella. Inizia con https://',
  'The address has to start with https://, so the password and backups go encrypted.': 'L’indirizzo deve iniziare con https://, così password e backup viaggiano cifrati.',
  'Put the user name and password in their own fields, not in the address.': 'Metti nome utente e password nei loro campi, non nell’indirizzo.',
  'The server did not take that user name and password.': 'Il server non ha accettato questo nome utente e questa password.',
  'That folder is not on the server. Make it there first.': 'Questa cartella non è sul server. Creala prima lì.',
  'The server has no room left for it.': 'Il server non ha più spazio per esso.',
  'The server answered {status}.': 'Il server ha risposto {status}.',
  'Could not reach the server. {error}': 'Impossibile raggiungere il server. {error}',
  "Each automatic backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, when one comes and roughly how big it is, and your address unless the backup goes through Tor, as the space's Tor setting says. Nothing goes until you add one.":
    "Ogni backup automatico può andare anche in una cartella su un server che scegli tu, come il tuo Nextcloud, via WebDAV. Il server riceve byte casuali con un nome casuale: non può aprirli né capire che sono di Erevos. Vede comunque il tuo account, quando ne arriva uno e più o meno quanto è grande, e il tuo indirizzo, a meno che il backup non passi per Tor, come dice l'impostazione Tor dello spazio. Non parte nulla finché non ne aggiungi uno.",
  "This space sends Everything through Tor, and Tor here cannot reach a server, so nothing went to it.":
    "Questo spazio invia Tutto tramite Tor, e qui Tor non può raggiungere un server, quindi non gli è andato nulla.",
  "There is no Erevos backup in that folder.":
    "In quella cartella non c'è nessun backup di Erevos.",
  "Restore from a server":
    "Ripristina da un server",
  "The folder on your server that automatic backups went to. The password is used for this restore only and not kept.":
    "La cartella sul tuo server in cui andavano i backup automatici. La password serve solo per questo ripristino e non viene conservata.",
  "Look there":
    "Cerca lì",
  "Backups on {server}, newest first. Choose one, then type its password.":
    "Backup su {server}, i più recenti per primi. Scegline uno, poi scrivi la sua password.",
  "In a browser the server has to let the web app in (CORS), and this one did not, or could not be reached.":
    "In un browser il server deve far entrare la web app (CORS), e questo non l'ha fatto o non è stato raggiunto.",
  "Erevos forgets the server and its password here. The backups already on it stay there until you delete them.":
    "Erevos dimentica qui il server e la sua password. I backup che ci sono già restano lì finché non li elimini.",
  "Send a backup there now and then; the server keeps the {n} newest.":
    "Invia lì un backup ogni tanto; il server tiene i {n} più recenti.",
  "The last one did not go: {error}":
    "L'ultimo non è partito: {error}",
  "Send a backup now":
    "Invia un backup ora",
  "A backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV, each time you send one. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, your address, when one comes and roughly how big it is. Nothing goes until you add one.":
    "Un backup può andare anche in una cartella su un server che scegli tu, come il tuo Nextcloud, via WebDAV, ogni volta che ne invii uno. Il server riceve byte casuali con un nome casuale: non può aprirli né capire che sono di Erevos. Vede comunque il tuo account, il tuo indirizzo, quando ne arriva uno e più o meno quanto è grande. Non parte nulla finché non ne aggiungi uno.",
  "Each automatic backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, your address, when one comes and roughly how big it is. Nothing goes until you add one.":
    "Ogni backup automatico può andare anche in una cartella su un server che scegli tu, come il tuo Nextcloud, via WebDAV. Il server riceve byte casuali con un nome casuale: non può aprirli né capire che sono di Erevos. Vede comunque il tuo account, il tuo indirizzo, quando ne arriva uno e più o meno quanto è grande. Non parte nulla finché non ne aggiungi uno.",
  "In a browser this works only with a server set to let the web app in (CORS), which Nextcloud is not as it comes. The desktop app and Android need nothing of it.":
    "In un browser funziona solo con un server impostato per far entrare la web app (CORS), cosa che Nextcloud di suo non fa. L'app per computer e Android non ne hanno bisogno.",
  "A backup larger than {size} MB does not come from a server. Download it from the server and tap Restore a backup.": "Un backup di più di {size} MB non arriva da un server. Scaricalo dal server e tocca Ripristina un backup.",
  "Automatic backups need a folder on {device}: choose one.":
    "I backup automatici hanno bisogno di una cartella su {device}: scegline una.",
  "Sent a backup to {server}.":
    "Backup inviato a {server}.",
  "Choose the files":
    "Scegli i file",
  "Choose the folder":
    "Scegli la cartella",
  "No folder on {device} yet":
    "Ancora nessuna cartella su {device}",
  "These automatic backups came with a backup made on another device, with their password; the folder they went to stays with that device. Choose a folder here, and they go on into it.":
    "Questi backup automatici sono arrivati con un backup fatto su un altro dispositivo, con la loro password; la cartella in cui andavano resta legata a quel dispositivo. Scegli qui una cartella, e continuano lì.",
  "Until then they go only to the server.":
    "Fino ad allora vanno solo al server.",
  "Choose a folder":
    "Scegli una cartella",
  "What stays with each device and comes with no backup: the fingerprint, the folders Erevos may write in, what the phone lets it do and which apps make calls and send SMS. An XMPP account comes back as a new device of itself, and Matrix asks you to sign in again.":
    "Quello che resta a ogni dispositivo e non arriva con nessun backup: l’impronta digitale, le cartelle in cui Erevos può scrivere, quello che il telefono gli consente di fare e quali app fanno le chiamate e mandano gli SMS. Un account XMPP torna come un nuovo dispositivo di sé stesso, e Matrix ti chiede di accedere di nuovo.",
  "Its photos, files and voice messages are in {n} more file beside it, with the same start: keep them together.":
    "Le sue foto, i file e i messaggi vocali sono in {n} altro file accanto a lui, con lo stesso inizio del nome: tienili insieme.",
  "Its photos, files and voice messages are in {n} more files beside it, with the same start: keep them together.":
    "Le sue foto, i file e i messaggi vocali sono in altri {n} file accanto a lui, con lo stesso inizio del nome: tienili insieme.",
  "A file of this backup is not there: {name}.":
    "Un file di questo backup non c’è: {name}.",
  "{n} files of this backup are not there, {name} among them.":
    "{n} file di questo backup non ci sono, tra cui {name}.",
  "This backup's photos, files and voice messages are in {n} more file beside it, whose name starts as its own or as an earlier backup's. Choose it.":
    "Le foto, i file e i messaggi vocali di questo backup sono in {n} altro file accanto a lui, il cui nome inizia come il suo o come quello di un backup precedente. Sceglilo.",
  "This backup's photos, files and voice messages are in {n} more files beside it, whose names start as its own or as an earlier backup's. Choose them all.":
    "Le foto, i file e i messaggi vocali di questo backup sono in altri {n} file accanto a lui, i cui nomi iniziano come il suo o come quello di un backup precedente. Sceglili tutti.",
  "This backup's photos, files and voice messages are in {n} more file beside it. Choose the folder the backup is in.":
    "Le foto, i file e i messaggi vocali di questo backup sono in {n} altro file accanto a lui. Scegli la cartella in cui si trova il backup.",
  "This backup's photos, files and voice messages are in {n} more files beside it. Choose the folder the backup is in.":
    "Le foto, i file e i messaggi vocali di questo backup sono in altri {n} file accanto a lui. Scegli la cartella in cui si trova il backup.",
  "A file of this backup is missing: {name}. Nothing was changed.":
    "Manca un file di questo backup: {name}. Non è cambiato niente.",
  "A file of this backup is damaged, or belongs to another backup: {name}. Nothing was changed.":
    "Un file di questo backup è danneggiato o appartiene a un altro backup: {name}. Non è cambiato niente.",
  "A file of this backup is damaged, or belongs to another backup: {name}.":
    "Un file di questo backup è danneggiato o appartiene a un altro backup: {name}.",
  "Restore everything else without it? The photos, files and voice messages on {device} stay as they are, and those it holds do not come back.":
    "Ripristinare tutto il resto senza di esso? Le foto, i file e i messaggi vocali su {device} restano come sono, e quelli che contiene non tornano.",
  "Restore everything else without them? The photos, files and voice messages on {device} stay as they are, and those they hold do not come back.":
    "Ripristinare tutto il resto senza di essi? Le foto, i file e i messaggi vocali su {device} restano come sono, e quelli che contengono non tornano.",
  "Restore the rest":
    "Ripristina il resto",
  "Restored without {n} file of the backup, {name}: the photos, files and voice messages in it did not come back.":
    "Ripristinato senza {n} file del backup, {name}: le foto, i file e i messaggi vocali che conteneva non sono tornati.",
  "Restored without {n} files of the backup, {name} among them: the photos, files and voice messages in them did not come back.":
    "Ripristinato senza {n} file del backup, tra cui {name}: le foto, i file e i messaggi vocali che contenevano non sono tornati.",
  "What takes room":
    "Cosa occupa spazio",
  "How much room Erevos takes on {device}, by kind: each automatic backup holds it all. Only the files’ names and sizes are looked at, here, and nothing is sent.":
    "Quanto spazio occupa Erevos su {device}, per tipo: ogni backup automatico lo contiene tutto. Si guardano solo i nomi e le dimensioni dei file, qui, e non si invia nulla.",
  "In all: {size}":
    "In tutto: {size}",
  "Measure":
    "Misura",
  "Measure again":
    "Misura di nuovo",
  "The Collection, and photos and files in chats":
    "La Raccolta, e foto e file nelle chat",
  "Contact pictures":
    "Foto dei contatti",
  "Chat history":
    "Cronologia delle chat",
  "Backups kept inside Erevos":
    "Backup tenuti dentro Erevos",
  "Left over from writes that did not end":
    "Resti di scritture non concluse",
  "Cache":
    "Cache",
  "What you typed is not read yet. Tap Add first, then Find leftovers.":
    "Ciò che hai scritto non è ancora stato letto. Tocca prima «Aggiungi», poi «Cerca avanzi».",
  "Did you type every PIN and password?":
    "Hai scritto ogni PIN e password?",
  "Read so far: this space only.":
    "Letto finora: solo questo spazio.",
  "Read so far: this space and one more.":
    "Letti finora: questo spazio e un altro.",
  "Read so far: this space and {n} more.":
    "Letti finora: questo spazio e altri {n}.",
  "Photos and files of hidden chats, or of a space, whose PIN or password you did not type above are counted as leftovers, and deleting them loses them for good. Erevos cannot tell whether you have any: type each one first.":
    "Le foto e i file di chat nascoste, o di uno spazio, di cui non hai scritto sopra il PIN o la password contano come avanzi, e se li elimini si perdono per sempre. Erevos non può sapere se ne hai: scrivi prima ognuno.",
  "Type them first":
    "Prima li scrivo",
  "Every one is typed":
    "Li ho scritti tutti",
  "Photos and videos taken while Erevos was locked":
    "Foto e video fatti con Erevos bloccato",
  "Speech model, for In words":
    "Modello vocale, per In parole",
  "Translation model":
    "Modello di traduzione",
  "Erevos's folder in the phone's storage":
    "La cartella di Erevos nella memoria del telefono",
  "Contacts, chats and settings, encrypted":
    "Contatti, chat e impostazioni, cifrati",
  "Android's own files for Erevos":
    "File di Android per Erevos",
  "Some of what a place keeps could not be read, so nothing is taken for a leftover. Try again later.":
    "Parte di ciò che un luogo conserva non si è potuta leggere, quindi nulla viene preso per un avanzo. Riprova più tardi.",
  "Nothing opens with that. Check it and type it again.":
    "Con questo non si apre nulla. Controllalo e scrivilo di nuovo.",
  "Opened {opened} of {count}; they are read with the rest.":
    "Aperti {opened} su {count}; vengono letti con il resto.",
  "Opened, and it is read with the rest.":
    "Aperto, e viene letto con il resto.",
  "That one is read already.":
    "Questo è già letto.",
  "Delete the leftovers?":
    "Eliminare gli avanzi?",
  "{size} of photos and files that none of the places read here names (places read: {n}). A place you did not open here loses its photos and files for good: open every one first. Backups already made keep them.":
    "{size} di foto e file che nessuno dei luoghi letti qui nomina (luoghi letti: {n}). Un luogo che non hai aperto qui perde le sue foto e i suoi file per sempre: aprili tutti prima. I backup già fatti li conservano.",
  "{size} freed.":
    "{size} liberati.",
  "Photos and files that nothing on the phone names any more, as those of an import that stopped in its middle, stay on it and in every backup. Only a place opened with its key can say which are its own: so first type here, one at a time or several at once separated by commas or spaces, the PIN of each of your hidden chats and the password of any other space you have. This space is read by itself. Nothing is deleted before you see how much and say so; a file written in the last day is never taken.":
    "Le foto e i file che più nulla sul telefono nomina, come quelli di un'importazione interrotta a metà, restano su di esso e in ogni backup. Solo un luogo aperto con la sua chiave può dire quali sono suoi: quindi scrivi prima qui, uno alla volta o più insieme separati da virgole o spazi, il PIN di ciascuna delle tue chat nascoste e la password di ogni altro spazio che hai. Questo spazio viene letto da sé. Nulla viene eliminato prima che tu veda quanto è e dica di sì; un file scritto nell'ultimo giorno non viene mai preso.",
  "PIN or password":
    "PIN o password",
  "Read with this space: {n}":
    "Letti con questo spazio: {n}",
  "Leftovers: {size} in {n} chunks.":
    "Avanzi: {size} in {n} pezzi.",
  "No leftovers.":
    "Nessun avanzo.",
  "Find leftovers":
    "Cerca avanzi",
  "Delete them":
    "Eliminali",
  "Leftovers":
    "Avanzi",
  "The backup itself is not there.":
    "Il backup stesso non c’è.",
  "The backup itself is still empty there.":
    "Il backup stesso lì è ancora vuoto.",
  "The backup could not be checked there.":
    "Non è stato possibile verificare lì il backup.",
  "The backup there does not read back as it was sent.": "Il backup lì non si rilegge come è stato inviato.",
  "It is not made with the automatic backups’ password, so it cannot be checked here.":
    "Non è fatto con la password dei backup automatici, quindi qui non si può controllare.",
  "The backup itself is damaged: {error}":
    "Il backup stesso è danneggiato: {error}",
  "There is no backup there.":
    "Lì non c’è nessun backup.",
  "Check the backups":
    "Controlla i backup",
  "After each automatic backup Erevos reads it back from the folder: it opens with its password, every part it names is there, of its size, and two of them, picked at random, are read through and open too. Of the server it then only looks at what is listed there, so nothing is downloaded. Check now also downloads the server’s newest backup and ten of its parts, and reads ten in the folder.":
    "Dopo ogni backup automatico Erevos lo rilegge dalla cartella: si apre con la sua password, ogni parte che nomina c’è, della sua dimensione, e due di esse, scelte a caso, vengono lette per intero e si aprono anche loro. Del server guarda allora solo ciò che è elencato lì, quindi non si scarica nulla. Controlla ora scarica anche il backup più recente del server e dieci sue parti, e ne legge dieci nella cartella.",
  "Checking…":
    "Controllo…",
  "Check now":
    "Controlla ora",
  "{place}: not checked yet.":
    "{place}: non ancora controllato.",
  "{place}, {when}: {error}":
    "{place}, {when}: {error}",
  "{place}, {when}: of its {parts} parts, {missing} are missing and {damaged} are not as made. A restore would lack their photos and files. Back up now, then check again.":
    "{place}, {when}: delle sue {parts} parti, {missing} mancano e {damaged} non sono come fatte. Un ripristino non avrebbe le loro foto e i loro file. Fai un backup ora, poi controlla di nuovo.",
  "{place}, {when}: whole. It opens, all {parts} parts are there, and the {read} read through open too.":
    "{place}, {when}: integro. Si apre, tutte le {parts} parti ci sono, e le {read} lette per intero si aprono anche loro.",
  "{place}, {when}: the backup and all {parts} parts are there, each of its size.":
    "{place}, {when}: il backup e tutte le {parts} parti ci sono, ciascuna della sua dimensione.",
  "Stopped after {done} of {count} parts.":
    "Fermato dopo {done} di {count} parti.",
  "Checking the parts: {done} of {count}":
    "Controllo delle parti: {done} di {count}",
  "Full check of the folder":
    "Controllo completo della cartella",
  "The full check reads every part in the folder through and compares it with the SHA-256 the backup wrote down for it. It takes a few minutes for many GB, and nothing leaves the phone.":
    "Il controllo completo legge per intero ogni parte nella cartella e la confronta con lo SHA-256 che il backup ha annotato per essa. Con molti GB richiede qualche minuto, e nulla lascia il telefono.",
  "The check after it found a problem: {error}":
    "Il controllo successivo ha trovato un problema: {error}",
  "The check after it found {missing} of its {parts} parts missing and {damaged} damaged.":
    "Il controllo successivo ha trovato che delle sue {parts} parti ne mancano {missing} e {damaged} sono danneggiate.",
  "Making the backup…": "Backup in corso…",
  "Gathering chats, contacts, SMS, calls and settings…": "Raccolta di chat, contatti, SMS, chiamate e impostazioni…",
  "Encrypting and saving…": "Cifratura e salvataggio…",
  "Encrypting photos, files and voice messages…": "Cifratura di foto, file e messaggi vocali…",
  "Keep Erevos open until it is done: a notice says when.": "Tieni Erevos aperto finché non ha finito: una notifica ti dirà quando.",
  "Backup made": "Backup fatto",
  "{name} ({size}) is saved in {folder}.": "{name} ({size}) è salvato in {folder}.",
  "Encrypting and sending…": "Cifratura e invio…",
  "Sent a backup to {server}: {total}.": "Backup inviato a {server}: {total}.",
  "Or to {server}, your server: it gets the backup encrypted, under a random name.": "Oppure a {server}, il tuo server: riceve il backup cifrato, con un nome casuale.",
  "Or to a folder on a server of yours over WebDAV, such as Nextcloud: it gets the backup encrypted, under a random name.": "Oppure in una cartella su un tuo server via WebDAV, come Nextcloud: riceve il backup cifrato, con un nome casuale.",
  "To a server (WebDAV)": "Su un server (WebDAV)",
  "Sent a backup to {server}, with {n} file beside it: {total} in all.": "Backup inviato a {server}, con {n} file accanto: {total} in tutto.",
  "Sent a backup to {server}, with {n} files beside it: {total} in all.": "Backup inviato a {server}, con {n} file accanto: {total} in tutto.",
  "The backup itself is there, but not of the size it was sent with.": "Il backup stesso c’è, ma non della dimensione con cui è stato inviato.",
  "A backup of {total} in all went to {server}.": "Un backup di {total} in tutto è andato a {server}.",
  "{name} and {n} file beside it, {total} in all, are saved in {folder}.": "{name} e {n} file accanto, {total} in tutto, sono salvati in {folder}.",
  "{name} and {n} files beside it, {total} in all, are saved in {folder}.": "{name} e {n} file accanto, {total} in tutto, sono salvati in {folder}.",
  "A backup sent by hand goes whole each time, with every photo and file: up to about {size} now.":
    "Un backup inviato a mano parte intero ogni volta, con ogni foto e file: fino a circa {size} adesso.",
  "A backup sent by hand goes whole each time, with every photo and file.":
    "Un backup inviato a mano parte intero ogni volta, con ogni foto e file.",
  "With automatic backups on, only what is new goes each time.":
    "Con i backup automatici attivati, ogni volta parte solo ciò che è nuovo.",
  "The server keeps the {n} newest whole.":
    "Il server tiene interi i {n} più recenti.",
  "Automatic backups to a server":
    "Backup automatici su un server",
  "Add the WebDAV folder they go to, such as one in your Nextcloud. Then choose their password: from then on Erevos sends one by itself every day, encrypted.":
    "Aggiungi la cartella WebDAV in cui andranno, per esempio una nel tuo Nextcloud. Poi scegli la loro password: da allora Erevos ne invia uno da solo ogni giorno, cifrato.",
  "Only to {server}":
    "Solo a {server}",
  "Made while Erevos is open, and as it goes to the background, once the last one is older than that. A folder on {device} as well keeps one more copy close at hand.":
    "Creato mentre Erevos è aperto, e quando va in secondo piano, appena l’ultimo è più vecchio di così. Una cartella anche su {device} tiene un’altra copia a portata di mano.",
  "Automatic backups stop too, as they have no folder on {device}. Those already on the server stay there until you delete them.":
    "Si fermano anche i backup automatici, perché non hanno una cartella su {device}. Quelli già sul server restano lì finché non li cancelli.",
  // Google Drive (lib/google-drive.ts).
  "Not sent to Google Drive. {error}": "Non inviato a Google Drive. {error}",
  "Sent a backup to Google Drive.": "Backup inviato a Google Drive.",
  "Automatic backups will go only to the folder and Google Drive from now on. Those already on the server stay there until you delete them.":
    "D’ora in poi i backup automatici andranno solo nella cartella e su Google Drive. Quelli già sul server restano lì finché non li cancelli.",
  "Automatic backups will go only to Google Drive from now on. Those already on the server stay there until you delete them.":
    "D’ora in poi i backup automatici andranno solo su Google Drive. Quelli già sul server restano lì finché non li cancelli.",
  "Automatic backups stop too, as they have no folder on {device}. Those already in your Google Drive stay there until you delete them.":
    "Si fermano anche i backup automatici, perché non hanno una cartella su {device}. Quelli già nel tuo Google Drive restano lì finché non li cancelli.",
  "Google takes back Erevos's access to your Google Drive, and Erevos forgets the sign-in here. The backups already there stay until you delete them.":
    "Google toglie a Erevos l’accesso al tuo Google Drive, ed Erevos qui se ne dimentica. I backup già lì restano finché non li cancelli.",
  "Stop sending to Google Drive": "Smetti di inviare a Google Drive",
  "Backups no longer go to Google Drive.": "I backup non vanno più su Google Drive.",
  "Backups no longer go to Google Drive, but Google could not be reached to take back Erevos's access: you can take it back in your Google account's security settings.":
    "I backup non vanno più su Google Drive, ma non è stato possibile raggiungere Google per togliere a Erevos l’accesso: puoi toglierlo tu nelle impostazioni di sicurezza del tuo account Google.",
  "There is no Erevos backup in that Google Drive.": "In quel Google Drive non c’è nessun backup di Erevos.",
  "Only to {server} and Google Drive": "Solo a {server} e su Google Drive",
  "Only to Google Drive": "Solo su Google Drive",
  "To Google Drive too": "Anche su Google Drive",
  "To Google Drive": "Su Google Drive",
  "Each automatic backup goes there too, into the folder named Erevos, which keeps the {n} newest.":
    "Ogni backup automatico va anche lì, nella cartella chiamata Erevos, che tiene i {n} più recenti.",
  "Automatic backups are off, so none goes there. Turn them on to send one every day.":
    "I backup automatici sono disattivati, quindi lì non ne va nessuno. Attivali per inviarne uno ogni giorno.",
  "Turn on automatic backups": "Attiva i backup automatici",
  "Sign in with Google again": "Accedi di nuovo con Google",
  "Each automatic backup can also go to your Google Drive, into a folder named Erevos that Erevos makes there. Google gets random bytes under a random name and cannot open them, but it knows your account, when one comes and how big it is. Nothing goes until you sign in with Google.":
    "Ogni backup automatico può andare anche nel tuo Google Drive, in una cartella chiamata Erevos che Erevos crea lì. Google riceve byte casuali con un nome casuale e non può aprirli, ma conosce il tuo account, sa quando ne arriva uno e quanto è grande. Non parte nulla finché non accedi con Google.",
  "Sign in with Google": "Accedi con Google",
  "Google Drive is checked as a server is.": "Google Drive viene controllato come un server.",
  "Restore from Google Drive": "Ripristina da Google Drive",
  "Backups in Google Drive, newest first. Choose one, then type its password.":
    "Backup su Google Drive, i più recenti per primi. Scegline uno, poi scrivi la sua password.",
  "Google Drive is not in this build of Erevos.": "Google Drive non è in questa versione di Erevos.",
  "Google no longer lets Erevos into your Google Drive. Sign in with Google again.":
    "Google non lascia più entrare Erevos nel tuo Google Drive. Accedi di nuovo con Google.",
  "Google Drive answered {status}.": "Google Drive ha risposto {status}.",
  "Your Google Drive has no room left for it.": "Il tuo Google Drive non ha più spazio per esso.",
  "That file is not in your Google Drive any more.": "Quel file non è più nel tuo Google Drive.",
  "This sign-in is not one Erevos started here, or it is more than {minutes} minutes old. Start it again.":
    "Questo accesso non l’ha avviato Erevos qui, oppure è di più di {minutes} minuti fa. Ricomincia.",
  "You did not allow it at Google, so nothing changed.": "Non l’hai permesso su Google, quindi non è cambiato nulla.",
  "Google did not take the sign-in: {error}. Start it again.": "Google non ha accettato l’accesso: {error}. Ricomincia.",
  "Erevos was not allowed to keep files in your Google Drive. Sign in again and allow it.":
    "Erevos non ha avuto il permesso di tenere file nel tuo Google Drive. Accedi di nuovo e permettilo.",
  "Automatic backups went only to Google Drive, and the Erevos from F-Droid sends none there, so none goes anywhere now. Choose a folder on {device}, or add a server, and they go on there.":
    "I backup automatici andavano solo su Google Drive, e l’Erevos di F-Droid non ne invia lì, quindi ora non vanno da nessuna parte. Scegli una cartella su {device}, o aggiungi un server, e continuano lì.",
  "No longer sent to Google Drive":
    "Non più inviati su Google Drive",
  "The Erevos from F-Droid keeps to services anyone may run, so it sends no backups to Google Drive. Those already there stay until you delete them. Stop sending also takes back, at Google, Erevos's access to your Google Drive.":
    "L’Erevos di F-Droid si attiene a servizi che chiunque può far girare, quindi non invia backup su Google Drive. Quelli già lì restano finché non li cancelli. «Smetti di inviare» toglie anche, presso Google, l’accesso di Erevos al tuo Google Drive.",
  "The server stopped waiting: the connection was too slow (408). Send again on a faster connection.":
    "Il server ha smesso di aspettare: la connessione era troppo lenta (408). Invialo di nuovo con una connessione più veloce.",
  "The server keeps a file there, or the folder, locked (423), as a server may for up to an hour after it cut an upload off. Try again later, on a fast connection.":
    "Il server tiene bloccato un file lì, o la cartella (423), come può fare un server fino a un’ora dopo aver interrotto un caricamento. Riprova più tardi, con una connessione veloce.",
  "Backup progress": "Avanzamento dei backup",
  "Restoring the backup…":
    "Ripristino in corso…",
  "Putting back photos, files and voice messages…":
    "Ripristino di foto, file e messaggi vocali…",
  "Putting back chats, contacts and settings…":
    "Ripristino di chat, contatti e impostazioni…",
  "Keep Erevos open until it is done: then it opens again as the backup has it.":
    "Tieni Erevos aperto finché non ha finito: poi si riapre come lo ha il backup.",
  "The last confirmed backup":
    "L’ultimo backup confermato",
  "Automatic backups are off, so Erevos has none to confirm. Turn them on under Automatic backups, below.":
    "I backup automatici sono disattivati, quindi Erevos non ne ha nessuno da confermare. Attivali più sotto, in «Backup automatici».",
  "{when}, in {place}.":
    "{when}, in {place}.",
  "None yet: the first is made while Erevos is open.":
    "Ancora nessuno: il primo viene fatto mentre Erevos è aperto.",
  "It is older than automatic backups should leave it. Keep Erevos open for a moment, or press Back up now.":
    "È più vecchio di quanto i backup automatici dovrebbero lasciarlo. Tieni Erevos aperto un momento, oppure premi «Fai il backup ora».",
  "It holds every space, with its chats, photos and files, and the phone’s SMS and calls.":
    "Contiene ogni spazio, con le sue chat, foto e file, e gli SMS e le chiamate del telefono.",
  "It holds every space, with its chats, photos and files, and the phone’s SMS.":
    "Contiene ogni spazio, con le sue chat, foto e file, e gli SMS del telefono.",
  "It holds every space, with its chats, photos and files, and the phone’s calls.":
    "Contiene ogni spazio, con le sue chat, foto e file, e le chiamate del telefono.",
  "It holds every space, with its chats, photos and files.":
    "Contiene ogni spazio, con le sue chat, foto e file.",
  "Restore test, {when}: the password is right, and the newest backup opens in every place it goes to.":
    "Prova di ripristino, {when}: la password è giusta e il backup più recente si apre in ogni posto in cui va.",
  "Restore test, {when}: the password is right, but a backup has a problem. See Check the backups, below.":
    "Prova di ripristino, {when}: la password è giusta, ma un backup ha un problema. Vedi «Controlla i backup», più sotto.",
  "Restore test":
    "Prova di ripristino",
  "Type the password of automatic backups, as a restore would ask for it. Erevos checks it is the right one, then reads the newest backup back from each place and opens it. Nothing Erevos keeps here changes.":
    "Scrivi la password dei backup automatici, come la chiederebbe un ripristino. Erevos controlla che sia quella giusta, poi rilegge il backup più recente da ogni posto e lo apre. Niente di ciò che Erevos conserva qui cambia.",
  "Test":
    "Prova",
  "Every space, with its contacts, chats and hidden chats, as they were when the backup was made.":
    "Ogni spazio, con i suoi contatti, le sue chat e le chat nascoste, com’erano quando è stato fatto il backup.",
  "Every space, with its contacts, chats, photos, files and hidden chats, as they were when the backup was made.":
    "Ogni spazio, con i suoi contatti, le sue chat, foto, file e chat nascoste, com’erano quando è stato fatto il backup.",
  "Your settings, such as the language and the notices.":
    "Le tue impostazioni, come la lingua e le notifiche.",
  "What was written or received after the backup was made.":
    "Ciò che è stato scritto o ricevuto dopo il backup.",
  "The phone’s SMS.":
    "Gli SMS del telefono.",
  "The phone’s calls and blocked numbers.":
    "Le chiamate del telefono e i numeri bloccati.",
  "Nostr, if the backup has it: its key and its chats.":
    "Nostr, se il backup lo contiene: la sua chiave e le sue chat.",
  "XMPP, if the backup has it: the account, its contacts and its chats.":
    "XMPP, se il backup lo contiene: l’account, i suoi contatti e le sue chat.",
  "Chats that went on after the backup start a new encrypted conversation by themselves. A contact whose Erevos is older may have to send you their contact link again.":
    "Le chat proseguite dopo il backup iniziano da sole una nuova conversazione cifrata. Un contatto con un Erevos più vecchio potrebbe doverti mandare di nuovo il suo link di contatto.",
  "A group that moved on much since then: ask to be added again.":
    "Un gruppo che da allora è andato molto avanti: chiedi di essere aggiunto di nuovo.",
  "Matrix, if the backup has it: the space signs in again, as a new device. Its Security Key opens the messages from before.":
    "Matrix, se il backup lo contiene: lo spazio accede di nuovo, come nuovo dispositivo. La sua chiave di sicurezza apre i messaggi di prima.",
  "XMPP, if the backup has it: it goes on as a new device, and every encrypted conversation begins again.":
    "XMPP, se il backup lo contiene: prosegue come nuovo dispositivo, e ogni conversazione cifrata ricomincia.",
  "Automatic backups, on another phone: choose their folder again under Backups.":
    "I backup automatici, su un altro telefono: scegli di nuovo la loro cartella in «Backup».",
  "The backup’s photos, files and voice messages: you chose to restore without them.":
    "Le foto, i file e i messaggi vocali del backup: hai scelto di ripristinare senza.",
  "The SMS in the backup: Erevos is not the SMS app.":
    "Gli SMS del backup: Erevos non è l’app degli SMS.",
  "The calls in the backup: Erevos is not the phone app.":
    "Le chiamate del backup: Erevos non è l’app del telefono.",
  "XMPP, if the backup has it: messages encrypted to the old device after the backup.":
    "XMPP, se il backup lo contiene: i messaggi cifrati per il vecchio dispositivo dopo il backup.",
  "What comes back":
    "Che cosa torna",
  "What starts or connects again":
    "Che cosa ricomincia o si ricollega",
  "What does not come back":
    "Che cosa non torna",
  // The card at the top of Backups (#143).
  "Fewer choices": "Meno scelte",
  "More choices: other places, room taken": "Più scelte: altri luoghi, spazio occupato",
  "Read back since it was made: it opens, and its parts are there.": "Riletta da quando è stata fatta: si apre e le sue parti ci sono.",
  "Not read back since it was made, so not yet known to open. Back up and check now reads it back.": "Non riletta da quando è stata fatta, quindi non si sa ancora se si apre. «Fai il backup e controlla ora» la rilegge.",
  "Its password has not been tried on it here yet: Restore test does that, as a restore would.": "La sua password non è ancora stata provata qui: lo fa la prova di ripristino, come farebbe un ripristino.",
  "Back up and check now": "Fai il backup e controlla ora",
  "Less than a minute left": "Manca meno di un minuto",
  "About {n} minute left": "Manca circa {n} minuto",
  "About {n} minutes left": "Mancano circa {n} minuti",
  "The server’s settings changed while the backup was going there. The next one goes with the new ones.":
    "Le impostazioni del server sono cambiate mentre il backup veniva inviato. Il prossimo parte con quelle nuove.",
  "Some of what Erevos keeps cannot be read, so no automatic backup is made now. The backups made before stay as they are.":
    "Una parte di ciò che Erevos conserva non si può leggere, quindi ora non viene fatto alcun backup automatico. I backup fatti prima restano come sono.",
  "Some of what Erevos keeps cannot be read":
    "Una parte di ciò che Erevos conserva non si può leggere",
  "A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. Restore a backup: one tap opens Backups. Or start that part empty; the damaged file is set aside, not deleted.":
    "Un file di Erevos è danneggiato, quindi quella parte appare vuota e non vi si conserva nulla di nuovo. Ripristina un backup: un tocco apre Backup. Oppure ricomincia quella parte da vuota; il file danneggiato viene messo da parte, non eliminato.",
  "A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. You can start that part empty; the damaged file is set aside, not deleted.":
    "Un file di Erevos è danneggiato, quindi quella parte appare vuota e non vi si conserva nulla di nuovo. Puoi ricominciare quella parte da vuota; il file danneggiato viene messo da parte, non eliminato.",
  "Start it empty":
    "Ricomincia da vuoto",
  "Tap again to start it empty":
    "Tocca di nuovo per ricominciare da vuoto",
  "Pieces given to friends":
    "Pezzi dati agli amici",
  "You gave friends pieces of the backup password you have now. With a new password those pieces open none of the backups made from now on. Set it, then give new pieces under Give pieces to friends.":
    "Hai dato agli amici pezzi della password dei backup che hai ora. Con una nuova password quei pezzi non aprono nessuno dei backup fatti d’ora in poi. Impostala, poi dai nuovi pezzi in «Dai pezzi ad amici».",
  "Linked computers and browsers: on each, open Linked devices and tap Link again.":
    "Computer e browser collegati: su ciascuno, apri Dispositivi collegati e tocca Collega di nuovo.",
  "The backup itself is larger than {size} MB, which is more than comes back from a server. Make it into a folder instead, or keep fewer messages.":
    "Il backup stesso supera {size} MB, più di quanto torna da un server. Fallo invece in una cartella, oppure conserva meno messaggi.",
  "The Collection you keep out of backups: its photos and files on this phone are deleted, and no backup holds them. Copy them elsewhere first.":
    "La Raccolta che tieni fuori dai backup: le sue foto e i suoi file su questo telefono vengono eliminati, e nessun backup li contiene. Copiali prima altrove.",
  "A group you made yourself, if it moved on since the backup: its members no longer see what you write there. Make it again and add them.":
    "Un gruppo creato da te, se è andato avanti dopo il backup: i suoi membri non vedono più ciò che vi scrivi. Crealo di nuovo e aggiungili.",
  "The server did not answer in time, so Erevos stopped waiting for it.":
    "Il server non ha risposto in tempo, quindi Erevos ha smesso di aspettarlo.",
  "It stopped for the restore, and goes again next time.":
    "Si è fermato per il ripristino, e verrà rifatto la prossima volta.",
  "Waiting for the automatic backup under way to stop…":
    "In attesa che si fermi il backup automatico in corso…",
  "There is one, but this device’s clock was ahead when it was made, so when is not known.":
    "Ce n’è uno, ma l’orologio di questo dispositivo era avanti quando è stato fatto, quindi non si sa quando.",
  "Erevos makes a new one by itself. Keep it open for a moment, or press Back up now.":
    "Erevos ne fa uno nuovo da solo. Tienilo aperto un momento, oppure premi «Fai il backup ora».",
};
