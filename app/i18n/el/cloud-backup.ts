// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Τα ελληνικά του αντιγράφου σε server (lib/backup-cloud.ts, app/backup.tsx, Ρυθμίσεις →
// Δεδομένα και συσκευές → Αντίγραφα ασφαλείας) (i18n/el/index.ts).
export const cloudBackup: Record<string, string> = {
  "Erevos has not kept this server’s key yet, so nothing was sent to it. Add the server again.":
    "Το Erevos δεν έχει κρατήσει ακόμα το κλειδί αυτού του server, γι’ αυτό δεν του έστειλε τίποτα. Πρόσθεσε ξανά τον server.",
  "The server does not know this phone yet":
    "Ο server δεν γνωρίζει ακόμα αυτό το κινητό",
  "If you sign in there with a key and not a password, add this phone’s line to the file .ssh/authorized_keys of that user on the server, then try again:":
    "Αν συνδέεσαι εκεί με κλειδί και όχι με κωδικό, πρόσθεσε τη γραμμή αυτού του κινητού στο αρχείο .ssh/authorized_keys αυτού του χρήστη στον server και δοκίμασε ξανά:",
  "Is this your server?":
    "Είναι αυτός ο server σου;",
  "Erevos reached {server}. The fingerprint of its key is:\n\n{fingerprint}\n\nIf you can, compare it with the one your server shows. Erevos keeps it, and from now on sends nothing to a server with another key.":
    "Το Erevos έφτασε στο {server}. Το αποτύπωμα του κλειδιού του είναι:\n\n{fingerprint}\n\nΑν μπορείς, σύγκρινέ το με αυτό που δείχνει ο server σου. Το Erevos το κρατά, και από εδώ και πέρα δεν στέλνει τίποτα σε server με άλλο κλειδί.",
  "It is mine":
    "Είναι ο δικός μου",
  "WebDAV (Nextcloud)":
    "WebDAV (Nextcloud)",
  "SSH (SFTP)":
    "SSH (SFTP)",
  "The name or IP address you sign in to with SSH, like example.org.":
    "Το όνομα ή η διεύθυνση IP όπου συνδέεσαι με SSH, όπως example.org.",
  "Port":
    "Θύρα",
  "Leave it empty for 22, the usual one.":
    "Άφησέ το κενό για την 22, τη συνηθισμένη.",
  "Folder":
    "Φάκελος",
  "A folder that is already on the server: backups for one in that user’s home, or a whole path like /srv/backups.":
    "Ένας φάκελος που υπάρχει ήδη στον server: backups για έναν μέσα στον προσωπικό φάκελο αυτού του χρήστη, ή ολόκληρη διαδρομή όπως /srv/backups.",
  "Leave it empty if the server takes only keys: then give it this phone’s key, below.":
    "Άφησέ το κενό αν ο server δέχεται μόνο κλειδιά: τότε δώσ' του το κλειδί αυτού του κινητού, πιο κάτω.",
  "This phone’s key: for a server that takes keys, add this line to the file .ssh/authorized_keys of that user on the server. Its private half is kept in this phone’s keystore and, encrypted, in your backups.":
    "Το κλειδί αυτού του κινητού: για server που δέχεται κλειδιά, πρόσθεσε αυτή τη γραμμή στο αρχείο .ssh/authorized_keys αυτού του χρήστη στον server. Το ιδιωτικό του μισό κρατιέται στο keystore αυτού του κινητού και, κρυπτογραφημένο, μέσα στα αντίγραφά σου.",
  "Copy the line":
    "Αντιγραφή της γραμμής",
  "That is not a server address. It is a name like example.org, or an IP address.":
    "Αυτό δεν είναι διεύθυνση server. Είναι ένα όνομα όπως example.org, ή μια διεύθυνση IP.",
  "Put the user name in its own field, not in the address.":
    "Γράψε το όνομα χρήστη στο δικό του πεδίο, όχι μέσα στη διεύθυνση.",
  "The port is a number from 1 to 65535. SSH usually has 22.":
    "Η θύρα είναι αριθμός από 1 έως 65535. Το SSH έχει συνήθως την 22.",
  "That is not a folder. Type its path on the server, like backups or /srv/backups.":
    "Αυτό δεν είναι φάκελος. Γράψε τη διαδρομή του στον server, όπως backups ή /srv/backups.",
  "Backups over SSH go from the phone only: this Erevos has none.":
    "Τα αντίγραφα ασφαλείας μέσω SSH φεύγουν μόνο από το κινητό: αυτό το Erevos δεν το έχει.",
  "The server did not take that user name with the password or with Erevos’s key.":
    "Ο server δεν δέχτηκε αυτό το όνομα χρήστη με τον κωδικό ή με το κλειδί του Erevos.",
  "The server does not let that user read or write in that folder.":
    "Ο server δεν αφήνει αυτόν τον χρήστη να διαβάσει ή να γράψει σε αυτόν τον φάκελο.",
  "The server’s key is not the one Erevos kept for it, so nothing was sent. If the server was set up again, remove it here and add it again; if not, someone may be standing between you and it.":
    "Το κλειδί του server δεν είναι αυτό που κράτησε το Erevos γι' αυτόν, οπότε δεν στάλθηκε τίποτα. Αν ο server στήθηκε ξανά, αφαίρεσέ τον εδώ και πρόσθεσέ τον πάλι· αν όχι, ίσως κάποιος στέκεται ανάμεσα σε σένα και σε αυτόν.",
  "The server could not do it ({status}). It may have no room left.":
    "Ο server δεν μπόρεσε να το κάνει ({status}). Ίσως δεν έχει άλλο χώρο.",
  "The server did not show its key.":
    "Ο server δεν έδειξε το κλειδί του.",
  "This build of Erevos has no SFTP.":
    "Αυτή η έκδοση του Erevos δεν έχει SFTP.",
  'Made a backup in {folder}, but it did not go to the server. {error}': 'Έγινε αντίγραφο στο {folder}, αλλά δεν πήγε στον server. {error}',
  'Made a backup in {folder} and sent it to {server}.': 'Έγινε αντίγραφο στο {folder} και στάλθηκε στο {server}.',
  'Stop sending to the server': 'Τέλος η αποστολή στον server',
  'Automatic backups will go only to the folder from now on. Those already on the server stay there until you delete them.':
    'Τα αυτόματα αντίγραφα θα πηγαίνουν από τώρα μόνο στον φάκελο. Όσα είναι ήδη στον server μένουν εκεί μέχρι να τα σβήσεις.',
  'Backups no longer go to the server.': 'Τα αντίγραφα δεν πηγαίνουν πια στον server.',
  'To a server too': 'Και σε server',
  'To {server}': 'Στο {server}',
  'Last one sent {when}.': 'Το τελευταίο στάλθηκε {when}.',
  'None sent yet.': 'Δεν έχει σταλεί κανένα ακόμα.',
  'Each automatic backup goes there too, and the server keeps the {n} newest.': 'Κάθε αυτόματο αντίγραφο πηγαίνει και εκεί, και ο server κρατά τα {n} πιο πρόσφατα.',
  'The last one did not go: {error} Erevos tries again next time it opens.': 'Το τελευταίο δεν πήγε: {error} Το Erevos ξαναδοκιμάζει την επόμενη φορά που θα ανοίξει.',
  'Stop sending': 'Τέλος η αποστολή',
  'Folder address (WebDAV)': 'Διεύθυνση φακέλου (WebDAV)',
  'In Nextcloud: Files → Files settings → WebDAV gives the start; add a folder you made for backups, like …/remote.php/dav/files/NAME/Backups':
    'Στο Nextcloud: Αρχεία → Ρυθμίσεις αρχείων → WebDAV δίνει την αρχή· πρόσθεσε έναν φάκελο που έφτιαξες για τα αντίγραφα, π.χ. …/remote.php/dav/files/ΟΝΟΜΑ/Backups',
  'User name': 'Όνομα χρήστη',
  "Best an app password made for Erevos alone, in the server's security settings: you can take it back there without changing your own.":
    'Καλύτερα ένας κωδικός εφαρμογής μόνο για το Erevos, από τις ρυθμίσεις ασφαλείας του server: τον παίρνεις πίσω από εκεί χωρίς να αλλάξεις τον δικό σου.',
  'Add a server': 'Προσθήκη server',
  'That is not a folder address. It starts with https://': 'Αυτό δεν είναι διεύθυνση φακέλου. Αρχίζει με https://',
  'The address has to start with https://, so the password and backups go encrypted.':
    'Η διεύθυνση πρέπει να αρχίζει με https://, ώστε ο κωδικός και τα αντίγραφα να πηγαίνουν κρυπτογραφημένα.',
  'Put the user name and password in their own fields, not in the address.': 'Βάλε το όνομα χρήστη και τον κωδικό στα δικά τους πεδία, όχι στη διεύθυνση.',
  'The server did not take that user name and password.': 'Ο server δεν δέχτηκε αυτό το όνομα χρήστη και τον κωδικό.',
  'That folder is not on the server. Make it there first.': 'Αυτός ο φάκελος δεν υπάρχει στον server. Φτιάξ’ τον εκεί πρώτα.',
  'The server has no room left for it.': 'Ο server δεν έχει άλλο χώρο γι’ αυτό.',
  'The server answered {status}.': 'Ο server απάντησε {status}.',
  'Could not reach the server. {error}': 'Δεν βρέθηκε ο server. {error}',
  "Each automatic backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, when one comes and roughly how big it is, and your address unless the backup goes through Tor, as the space's Tor setting says. Nothing goes until you add one.":
    "Κάθε αυτόματο αντίγραφο μπορεί να πηγαίνει και σε έναν φάκελο σε server που διαλέγεις εσύ, όπως το Nextcloud σου, μέσω WebDAV. Ο server παίρνει τυχαία bytes με τυχαίο όνομα: δεν μπορεί να τα ανοίξει ούτε να καταλάβει ότι είναι του Erevos. Βλέπει όμως τον λογαριασμό σου, πότε έρχεται ένα και περίπου πόσο μεγάλο είναι, και τη διεύθυνσή σου, εκτός αν το αντίγραφο πηγαίνει μέσω Tor, όπως λέει η ρύθμιση Tor του χώρου. Τίποτα δεν στέλνεται μέχρι να προσθέσεις server.",
  "This space sends Everything through Tor, and Tor here cannot reach a server, so nothing went to it.":
    "Αυτός ο χώρος στέλνει τα Όλα μέσω Tor, και το Tor εδώ δεν μπορεί να φτάσει σε server, οπότε δεν πήγε τίποτα.",
  "There is no Erevos backup in that folder.":
    "Δεν υπάρχει αντίγραφο του Erevos σε αυτόν τον φάκελο.",
  "Restore from a server":
    "Επαναφορά από server",
  "The folder on your server that automatic backups went to. The password is used for this restore only and not kept.":
    "Ο φάκελος στον server σου όπου πήγαιναν τα αυτόματα αντίγραφα. Ο κωδικός χρησιμοποιείται μόνο για αυτή την επαναφορά και δεν κρατιέται.",
  "Look there":
    "Αναζήτηση εκεί",
  "Backups on {server}, newest first. Choose one, then type its password.":
    "Αντίγραφα στο {server}, τα νεότερα πρώτα. Διάλεξε ένα και μετά γράψε τον κωδικό του.",
  "In a browser the server has to let the web app in (CORS), and this one did not, or could not be reached.":
    "Σε έναν browser ο server πρέπει να αφήνει το web app να μπει (CORS), και αυτός δεν το άφησε ή δεν βρέθηκε.",
  "Erevos forgets the server and its password here. The backups already on it stay there until you delete them.":
    "Το Erevos ξεχνά εδώ τον server και τον κωδικό του. Τα αντίγραφα που είναι ήδη εκεί μένουν μέχρι να τα σβήσεις.",
  "Send a backup there now and then; the server keeps the {n} newest.":
    "Στέλνε εκεί ένα αντίγραφο πού και πού· ο server κρατά τα {n} πιο πρόσφατα.",
  "The last one did not go: {error}":
    "Το τελευταίο δεν πήγε: {error}",
  "Send a backup now":
    "Αποστολή αντιγράφου τώρα",
  "A backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV, each time you send one. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, your address, when one comes and roughly how big it is. Nothing goes until you add one.":
    "Ένα αντίγραφο μπορεί να πηγαίνει και σε έναν φάκελο σε server που διαλέγεις εσύ, όπως το Nextcloud σου, μέσω WebDAV, κάθε φορά που στέλνεις ένα. Ο server παίρνει τυχαία bytes με τυχαίο όνομα: δεν μπορεί να τα ανοίξει ούτε να καταλάβει ότι είναι του Erevos. Βλέπει όμως τον λογαριασμό σου, τη διεύθυνσή σου, πότε έρχεται ένα και περίπου πόσο μεγάλο είναι. Τίποτα δεν στέλνεται μέχρι να προσθέσεις server.",
  "Each automatic backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, your address, when one comes and roughly how big it is. Nothing goes until you add one.":
    "Κάθε αυτόματο αντίγραφο μπορεί να πηγαίνει και σε έναν φάκελο σε server που διαλέγεις εσύ, όπως το Nextcloud σου, μέσω WebDAV. Ο server παίρνει τυχαία bytes με τυχαίο όνομα: δεν μπορεί να τα ανοίξει ούτε να καταλάβει ότι είναι του Erevos. Βλέπει όμως τον λογαριασμό σου, τη διεύθυνσή σου, πότε έρχεται ένα και περίπου πόσο μεγάλο είναι. Τίποτα δεν στέλνεται μέχρι να προσθέσεις server.",
  "In a browser this works only with a server set to let the web app in (CORS), which Nextcloud is not as it comes. The desktop app and Android need nothing of it.":
    "Σε έναν browser αυτό δουλεύει μόνο με server ρυθμισμένο να αφήνει το web app να μπει (CORS), όπως δεν είναι το Nextcloud από μόνο του. Η εφαρμογή υπολογιστή και το Android δεν χρειάζονται τίποτα τέτοιο.",
  "A backup larger than {size} MB does not come from a server. Download it from the server and tap Restore a backup.": "Ένα αντίγραφο μεγαλύτερο από {size} MB δεν έρχεται από server. Κατέβασέ το από τον server και πάτα Επαναφορά αντιγράφου.",
  "Automatic backups need a folder on {device}: choose one.":
    "Τα αυτόματα αντίγραφα χρειάζονται έναν φάκελο σε {device}: διάλεξε έναν.",
  "Sent a backup to {server}.":
    "Στάλθηκε αντίγραφο στο {server}.",
  "Choose the files":
    "Επιλογή αρχείων",
  "Choose the folder":
    "Επιλογή φακέλου",
  "No folder on {device} yet":
    "Ακόμα κανένας φάκελος σε {device}",
  "These automatic backups came with a backup made on another device, with their password; the folder they went to stays with that device. Choose a folder here, and they go on into it.":
    "Αυτά τα αυτόματα αντίγραφα ήρθαν με ένα αντίγραφο από άλλη συσκευή, μαζί με τον κωδικό τους· ο φάκελος όπου πήγαιναν μένει σε εκείνη τη συσκευή. Διάλεξε εδώ έναν φάκελο, και συνεχίζουν σε αυτόν.",
  "Until then they go only to the server.":
    "Μέχρι τότε πηγαίνουν μόνο στον server.",
  "Choose a folder":
    "Επιλογή φακέλου",
  "What stays with each device and comes with no backup: the fingerprint, the folders Erevos may write in, what the phone lets it do and which apps make calls and send SMS. An XMPP account comes back as a new device of itself, and Matrix asks you to sign in again.":
    "Μένουν σε κάθε συσκευή και δεν έρχονται με κανένα αντίγραφο: το δακτυλικό αποτύπωμα, οι φάκελοι όπου μπορεί να γράφει το Erevos, ό,τι του επιτρέπει το τηλέφωνο και ποιες εφαρμογές κάνουν τις κλήσεις και στέλνουν τα SMS. Ένας λογαριασμός XMPP επιστρέφει ως νέα συσκευή του ίδιου λογαριασμού, και το Matrix σού ζητά να συνδεθείς ξανά.",
  "Its photos, files and voice messages are in {n} more file beside it, with the same start: keep them together.":
    "Οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματά του είναι σε {n} ακόμα αρχείο δίπλα του, με την ίδια αρχή στο όνομα: κράτα τα μαζί.",
  "Its photos, files and voice messages are in {n} more files beside it, with the same start: keep them together.":
    "Οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματά του είναι σε {n} ακόμα αρχεία δίπλα του, με την ίδια αρχή στο όνομα: κράτα τα μαζί.",
  "A file of this backup is not there: {name}.":
    "Ένα αρχείο αυτού του αντιγράφου δεν βρίσκεται εκεί: {name}.",
  "{n} files of this backup are not there, {name} among them.":
    "{n} αρχεία αυτού του αντιγράφου δεν βρίσκονται εκεί, ανάμεσά τους το {name}.",
  "This backup's photos, files and voice messages are in {n} more file beside it, whose name starts as its own or as an earlier backup's. Choose it.":
    "Οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματα αυτού του αντιγράφου είναι σε {n} ακόμα αρχείο δίπλα του, με όνομα που αρχίζει όπως του αντιγράφου ή όπως ενός παλαιότερου. Διάλεξέ το.",
  "This backup's photos, files and voice messages are in {n} more files beside it, whose names start as its own or as an earlier backup's. Choose them all.":
    "Οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματα αυτού του αντιγράφου είναι σε {n} ακόμα αρχεία δίπλα του, με ονόματα που αρχίζουν όπως του αντιγράφου ή όπως ενός παλαιότερου. Διάλεξέ τα όλα.",
  "This backup's photos, files and voice messages are in {n} more file beside it. Choose the folder the backup is in.":
    "Οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματα αυτού του αντιγράφου είναι σε {n} ακόμα αρχείο δίπλα του. Διάλεξε τον φάκελο όπου είναι το αντίγραφο.",
  "This backup's photos, files and voice messages are in {n} more files beside it. Choose the folder the backup is in.":
    "Οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματα αυτού του αντιγράφου είναι σε {n} ακόμα αρχεία δίπλα του. Διάλεξε τον φάκελο όπου είναι το αντίγραφο.",
  "A file of this backup is missing: {name}. Nothing was changed.":
    "Λείπει ένα αρχείο αυτού του αντιγράφου: {name}. Δεν άλλαξε τίποτα.",
  "A file of this backup is damaged, or belongs to another backup: {name}. Nothing was changed.":
    "Ένα αρχείο αυτού του αντιγράφου είναι χαλασμένο ή ανήκει σε άλλο αντίγραφο: {name}. Δεν άλλαξε τίποτα.",
  "A file of this backup is damaged, or belongs to another backup: {name}.":
    "Ένα αρχείο αυτού του αντιγράφου είναι χαλασμένο ή ανήκει σε άλλο αντίγραφο: {name}.",
  "Restore everything else without it? The photos, files and voice messages on {device} stay as they are, and those it holds do not come back.":
    "Επαναφορά όλων των άλλων χωρίς αυτό; Οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματα σε {device} μένουν όπως είναι, και όσα κρατά αυτό δεν επιστρέφουν.",
  "Restore everything else without them? The photos, files and voice messages on {device} stay as they are, and those they hold do not come back.":
    "Επαναφορά όλων των άλλων χωρίς αυτά; Οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματα σε {device} μένουν όπως είναι, και όσα κρατούν αυτά δεν επιστρέφουν.",
  "Restore the rest":
    "Επαναφορά των υπολοίπων",
  "Restored without {n} file of the backup, {name}: the photos, files and voice messages in it did not come back.":
    "Επανήλθε χωρίς {n} αρχείο του αντιγράφου, το {name}: οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματα που είχε δεν επέστρεψαν.",
  "Restored without {n} files of the backup, {name} among them: the photos, files and voice messages in them did not come back.":
    "Επανήλθε χωρίς {n} αρχεία του αντιγράφου, ανάμεσά τους το {name}: οι φωτογραφίες, τα αρχεία και τα φωνητικά μηνύματα που είχαν δεν επέστρεψαν.",
  "What takes room":
    "Τι πιάνει χώρο",
  "How much room Erevos takes on {device}, by kind: each automatic backup holds it all. Only the files’ names and sizes are looked at, here, and nothing is sent.":
    "Πόσο χώρο πιάνει το Erevos σε {device}, ανά είδος: κάθε αυτόματο αντίγραφο τα περιέχει όλα. Κοιτάζονται μόνο τα ονόματα και τα μεγέθη των αρχείων, εδώ, και δεν στέλνεται τίποτα.",
  "In all: {size}":
    "Συνολικά: {size}",
  "Measure":
    "Μέτρηση",
  "Measure again":
    "Νέα μέτρηση",
  "The Collection, and photos and files in chats":
    "Η Συλλογή, και φωτογραφίες και αρχεία στις συνομιλίες",
  "Contact pictures":
    "Φωτογραφίες επαφών",
  "Chat history":
    "Ιστορικό συνομιλιών",
  "Backups kept inside Erevos":
    "Αντίγραφα ασφαλείας μέσα στο Erevos",
  "Left over from writes that did not end":
    "Υπολείμματα από εγγραφές που δεν ολοκληρώθηκαν",
  "Cache":
    "Κρυφή μνήμη",
  "What you typed is not read yet. Tap Add first, then Find leftovers.":
    "Αυτό που έγραψες δεν διαβάστηκε ακόμα. Πάτα πρώτα «Προσθήκη» και μετά «Εύρεση υπολειμμάτων».",
  "Did you type every PIN and password?":
    "Έγραψες κάθε PIN και κωδικό;",
  "Read so far: this space only.":
    "Διαβάστηκε ως τώρα: μόνο αυτός ο χώρος.",
  "Read so far: this space and one more.":
    "Διαβάστηκαν ως τώρα: αυτός ο χώρος και ένας ακόμα.",
  "Read so far: this space and {n} more.":
    "Διαβάστηκαν ως τώρα: αυτός ο χώρος και {n} ακόμα.",
  "Photos and files of hidden chats, or of a space, whose PIN or password you did not type above are counted as leftovers, and deleting them loses them for good. Erevos cannot tell whether you have any: type each one first.":
    "Οι φωτογραφίες και τα αρχεία κρυφών συνομιλιών, ή ενός χώρου, που το PIN ή τον κωδικό τους δεν έγραψες παραπάνω μετριούνται ως υπολείμματα, και αν τα διαγράψεις χάνονται για πάντα. Το Erevos δεν μπορεί να ξέρει αν έχεις τέτοια: γράψε πρώτα το καθένα.",
  "Type them first":
    "Θα τα γράψω πρώτα",
  "Every one is typed":
    "Τα έγραψα όλα",
  "Photos and videos taken while Erevos was locked":
    "Φωτογραφίες και βίντεο που τραβήχτηκαν με το Erevos κλειδωμένο",
  "Speech model, for In words":
    "Μοντέλο ομιλίας, για το Σε λέξεις",
  "Translation model":
    "Μοντέλο μετάφρασης",
  "Erevos's folder in the phone's storage":
    "Ο φάκελος του Erevos στον χώρο αποθήκευσης του τηλεφώνου",
  "Contacts, chats and settings, encrypted":
    "Επαφές, συνομιλίες και ρυθμίσεις, κρυπτογραφημένα",
  "Android's own files for Erevos":
    "Αρχεία του Android για το Erevos",
  "Some of what a place keeps could not be read, so nothing is taken for a leftover. Try again later.":
    "Κάποια από όσα κρατά ένα μέρος δεν διαβάστηκαν, οπότε τίποτα δεν θεωρείται υπόλειμμα. Δοκίμασε ξανά αργότερα.",
  "Nothing opens with that. Check it and type it again.":
    "Δεν ανοίγει τίποτα με αυτό. Έλεγξέ το και γράψ' το ξανά.",
  "Opened {opened} of {count}; they are read with the rest.":
    "Άνοιξαν {opened} από {count}· διαβάζονται με τα υπόλοιπα.",
  "Opened, and it is read with the rest.":
    "Άνοιξε, και διαβάζεται μαζί με τα υπόλοιπα.",
  "That one is read already.":
    "Αυτό διαβάζεται ήδη.",
  "Delete the leftovers?":
    "Διαγραφή των υπολειμμάτων;",
  "{size} of photos and files that none of the places read here names (places read: {n}). A place you did not open here loses its photos and files for good: open every one first. Backups already made keep them.":
    "{size} φωτογραφιών και αρχείων που δεν τα αναφέρει κανένα από τα μέρη που διαβάστηκαν εδώ (μέρη: {n}). Ένα μέρος που δεν άνοιξες εδώ χάνει τις φωτογραφίες και τα αρχεία του για πάντα: άνοιξε πρώτα όλα. Τα αντίγραφα ασφαλείας που έχουν ήδη γίνει τα κρατούν.",
  "{size} freed.":
    "Ελευθερώθηκαν {size}.",
  "Photos and files that nothing on the phone names any more, as those of an import that stopped in its middle, stay on it and in every backup. Only a place opened with its key can say which are its own: so first type here, one at a time or several at once separated by commas or spaces, the PIN of each of your hidden chats and the password of any other space you have. This space is read by itself. Nothing is deleted before you see how much and say so; a file written in the last day is never taken.":
    "Φωτογραφίες και αρχεία που δεν τα αναφέρει πια τίποτα στο τηλέφωνο, όπως όσα έμειναν από μια εισαγωγή που κόπηκε στη μέση, μένουν σε αυτό και σε κάθε αντίγραφο ασφαλείας. Μόνο ένα μέρος ανοιγμένο με το κλειδί του μπορεί να πει ποια είναι δικά του: γι' αυτό γράψε πρώτα εδώ, ένα ένα ή πολλά μαζί χωρισμένα με κόμμα ή κενό, το PIN καθεμιάς από τις κρυφές σου συνομιλίες και τον κωδικό κάθε άλλου χώρου που έχεις. Αυτός ο χώρος διαβάζεται μόνος του. Τίποτα δεν σβήνεται πριν δεις πόσα είναι και πεις ναι· ένα αρχείο που γράφτηκε την τελευταία μέρα δεν πιάνεται ποτέ.",
  "PIN or password":
    "PIN ή κωδικός",
  "Read with this space: {n}":
    "Διαβάζονται μαζί με αυτόν τον χώρο: {n}",
  "Leftovers: {size} in {n} chunks.":
    "Υπολείμματα: {size} σε {n} κομμάτια.",
  "No leftovers.":
    "Δεν υπάρχουν υπολείμματα.",
  "Find leftovers":
    "Εύρεση υπολειμμάτων",
  "Delete them":
    "Διαγραφή τους",
  "Leftovers":
    "Υπολείμματα",
  "The backup itself is not there.":
    "Το ίδιο το αντίγραφο δεν είναι εκεί.",
  "The backup itself is still empty there.":
    "Το ίδιο το αντίγραφο είναι ακόμα άδειο εκεί.",
  "The backup could not be checked there.":
    "Το αντίγραφο δεν μπόρεσε να ελεγχθεί εκεί.",
  "The backup there does not read back as it was sent.": "Το αντίγραφο εκεί δεν διαβάζεται όπως στάλθηκε.",
  "It is not made with the automatic backups’ password, so it cannot be checked here.":
    "Δεν έγινε με τον κωδικό των αυτόματων αντιγράφων, οπότε δεν ελέγχεται εδώ.",
  "The backup itself is damaged: {error}":
    "Το ίδιο το αντίγραφο είναι χαλασμένο: {error}",
  "There is no backup there.":
    "Δεν υπάρχει αντίγραφο εκεί.",
  "Check the backups":
    "Έλεγχος αντιγράφων",
  "After each automatic backup Erevos reads it back from the folder: it opens with its password, every part it names is there, of its size, and two of them, picked at random, are read through and open too. Of the server it then only looks at what is listed there, so nothing is downloaded. Check now also downloads the server’s newest backup and ten of its parts, and reads ten in the folder.":
    "Μετά από κάθε αυτόματο αντίγραφο το Erevos το ξαναδιαβάζει από τον φάκελο: ανοίγει με τον κωδικό του, κάθε κομμάτι που αναφέρει είναι εκεί, στο μέγεθός του, και δύο από αυτά, στην τύχη, διαβάζονται ολόκληρα και ανοίγουν κι αυτά. Από τον server κοιτάζει τότε μόνο τι υπάρχει στη λίστα του, οπότε δεν κατεβαίνει τίποτα. Ο «Έλεγχος τώρα» κατεβάζει επίσης το νεότερο αντίγραφο του server και δέκα κομμάτια του, και διαβάζει δέκα στον φάκελο.",
  "Checking…":
    "Έλεγχος…",
  "Check now":
    "Έλεγχος τώρα",
  "{place}: not checked yet.":
    "{place}: δεν έχει ελεγχθεί ακόμα.",
  "{place}, {when}: {error}":
    "{place}, {when}: {error}",
  "{place}, {when}: of its {parts} parts, {missing} are missing and {damaged} are not as made. A restore would lack their photos and files. Back up now, then check again.":
    "{place}, {when}: από τα {parts} κομμάτια του, λείπουν {missing} και {damaged} δεν είναι όπως φτιάχτηκαν. Μια επαναφορά θα έχανε τις φωτογραφίες και τα αρχεία τους. Κάνε αντίγραφο τώρα και έλεγξε ξανά.",
  "{place}, {when}: whole. It opens, all {parts} parts are there, and the {read} read through open too.":
    "{place}, {when}: ακέραιο. Ανοίγει, και τα {parts} κομμάτια είναι εκεί, και τα {read} που διαβάστηκαν ολόκληρα ανοίγουν κι αυτά.",
  "{place}, {when}: the backup and all {parts} parts are there, each of its size.":
    "{place}, {when}: το αντίγραφο και όλα τα {parts} κομμάτια είναι εκεί, το καθένα στο μέγεθός του.",
  "Stopped after {done} of {count} parts.":
    "Σταμάτησε μετά από {done} από {count} κομμάτια.",
  "Checking the parts: {done} of {count}":
    "Έλεγχος κομματιών: {done} από {count}",
  "Full check of the folder":
    "Πλήρης έλεγχος φακέλου",
  "The full check reads every part in the folder through and compares it with the SHA-256 the backup wrote down for it. It takes a few minutes for many GB, and nothing leaves the phone.":
    "Ο πλήρης έλεγχος διαβάζει ολόκληρο κάθε κομμάτι στον φάκελο και το συγκρίνει με το SHA-256 που κράτησε γι' αυτό το αντίγραφο. Για πολλά GB θέλει λίγα λεπτά, και τίποτα δεν φεύγει από το κινητό.",
  "The check after it found a problem: {error}":
    "Ο έλεγχος μετά βρήκε πρόβλημα: {error}",
  "The check after it found {missing} of its {parts} parts missing and {damaged} damaged.":
    "Ο έλεγχος μετά βρήκε ότι από τα {parts} κομμάτια του λείπουν {missing} και {damaged} είναι χαλασμένα.",
  "Making the backup…": "Δημιουργία αντιγράφου…",
  "Gathering chats, contacts, SMS, calls and settings…": "Συγκέντρωση συνομιλιών, επαφών, SMS, κλήσεων και ρυθμίσεων…",
  "Encrypting and saving…": "Κρυπτογράφηση και αποθήκευση…",
  "Encrypting photos, files and voice messages…": "Κρυπτογράφηση φωτογραφιών, αρχείων και φωνητικών μηνυμάτων…",
  "Keep Erevos open until it is done: a notice says when.": "Κράτα το Erevos ανοιχτό μέχρι να τελειώσει: μια ειδοποίηση θα σου το πει.",
  "Backup made": "Το αντίγραφο έγινε",
  "{name} ({size}) is saved in {folder}.": "Το {name} ({size}) αποθηκεύτηκε στο {folder}.",
  "Encrypting and sending…": "Κρυπτογράφηση και αποστολή…",
  "Sent a backup to {server}: {total}.": "Στάλθηκε αντίγραφο στο {server}: {total}.",
  "Or to {server}, your server: it gets the backup encrypted, under a random name.": "Ή στο {server}, τον server σου: παίρνει το αντίγραφο κρυπτογραφημένο, με τυχαίο όνομα.",
  "Or to a folder on a server of yours over WebDAV, such as Nextcloud: it gets the backup encrypted, under a random name.": "Ή σε φάκελο σε δικό σου server μέσω WebDAV, όπως το Nextcloud: παίρνει το αντίγραφο κρυπτογραφημένο, με τυχαίο όνομα.",
  "To a server (WebDAV)": "Σε server (WebDAV)",
  "Sent a backup to {server}, with {n} file beside it: {total} in all.": "Στάλθηκε αντίγραφο στο {server}, με {n} αρχείο δίπλα του: {total} συνολικά.",
  "Sent a backup to {server}, with {n} files beside it: {total} in all.": "Στάλθηκε αντίγραφο στο {server}, με {n} αρχεία δίπλα του: {total} συνολικά.",
  "The backup itself is there, but not of the size it was sent with.": "Το ίδιο το αντίγραφο είναι εκεί, αλλά όχι με το μέγεθος που στάλθηκε.",
  "A backup of {total} in all went to {server}.": "Ένα αντίγραφο {total} συνολικά πήγε στο {server}.",
  "{name} and {n} file beside it, {total} in all, are saved in {folder}.": "Το {name} και {n} αρχείο δίπλα του, {total} συνολικά, αποθηκεύτηκαν στο {folder}.",
  "{name} and {n} files beside it, {total} in all, are saved in {folder}.": "Το {name} και {n} αρχεία δίπλα του, {total} συνολικά, αποθηκεύτηκαν στο {folder}.",
  "A backup sent by hand goes whole each time, with every photo and file: up to about {size} now.":
    "Ένα αντίγραφο που στέλνεται με το χέρι πηγαίνει ολόκληρο κάθε φορά, με κάθε φωτογραφία και αρχείο: έως περίπου {size} τώρα.",
  "A backup sent by hand goes whole each time, with every photo and file.":
    "Ένα αντίγραφο που στέλνεται με το χέρι πηγαίνει ολόκληρο κάθε φορά, με κάθε φωτογραφία και αρχείο.",
  "With automatic backups on, only what is new goes each time.":
    "Με τα αυτόματα αντίγραφα ανοιχτά, πηγαίνει κάθε φορά μόνο ό,τι είναι νέο.",
  "The server keeps the {n} newest whole.":
    "Ο server κρατά τα {n} πιο πρόσφατα ολόκληρα.",
  "Automatic backups to a server":
    "Αυτόματα αντίγραφα σε server",
  "Add the WebDAV folder they go to, such as one in your Nextcloud. Then choose their password: from then on Erevos sends one by itself every day, encrypted.":
    "Πρόσθεσε τον φάκελο WebDAV όπου θα πηγαίνουν, π.χ. έναν στο Nextcloud σου. Μετά διάλεξε τον κωδικό τους: από εκεί και πέρα το Erevos στέλνει ένα μόνο του κάθε μέρα, κρυπτογραφημένο.",
  "Only to {server}":
    "Μόνο στο {server}",
  "Made while Erevos is open, and as it goes to the background, once the last one is older than that. A folder on {device} as well keeps one more copy close at hand.":
    "Γίνεται όσο το Erevos είναι ανοιχτό, και όταν πηγαίνει στο παρασκήνιο, μόλις το τελευταίο είναι παλαιότερο από αυτό. Ένας φάκελος και σε {device} κρατά ένα ακόμα αντίγραφο κοντά σου.",
  "Automatic backups stop too, as they have no folder on {device}. Those already on the server stay there until you delete them.":
    "Σταματούν και τα αυτόματα αντίγραφα, αφού δεν έχουν φάκελο σε {device}. Όσα είναι ήδη στον server μένουν εκεί μέχρι να τα σβήσεις.",
  // Το Google Drive (lib/google-drive.ts).
  "Not sent to Google Drive. {error}": "Δεν στάλθηκε στο Google Drive. {error}",
  "Sent a backup to Google Drive.": "Στάλθηκε αντίγραφο στο Google Drive.",
  "Automatic backups will go only to the folder and Google Drive from now on. Those already on the server stay there until you delete them.":
    "Τα αυτόματα αντίγραφα θα πηγαίνουν από τώρα μόνο στον φάκελο και στο Google Drive. Όσα είναι ήδη στον server μένουν εκεί μέχρι να τα σβήσεις.",
  "Automatic backups will go only to Google Drive from now on. Those already on the server stay there until you delete them.":
    "Τα αυτόματα αντίγραφα θα πηγαίνουν από τώρα μόνο στο Google Drive. Όσα είναι ήδη στον server μένουν εκεί μέχρι να τα σβήσεις.",
  "Automatic backups stop too, as they have no folder on {device}. Those already in your Google Drive stay there until you delete them.":
    "Σταματούν και τα αυτόματα αντίγραφα, αφού δεν έχουν φάκελο σε {device}. Όσα είναι ήδη στο Google Drive σου μένουν εκεί μέχρι να τα σβήσεις.",
  "Google takes back Erevos's access to your Google Drive, and Erevos forgets the sign-in here. The backups already there stay until you delete them.":
    "Η Google παίρνει πίσω την πρόσβαση του Erevos στο Google Drive σου, και το Erevos ξεχνά εδώ τη σύνδεση. Τα αντίγραφα που είναι ήδη εκεί μένουν μέχρι να τα σβήσεις.",
  "Stop sending to Google Drive": "Τέλος η αποστολή στο Google Drive",
  "Backups no longer go to Google Drive.": "Τα αντίγραφα δεν πηγαίνουν πια στο Google Drive.",
  "Backups no longer go to Google Drive, but Google could not be reached to take back Erevos's access: you can take it back in your Google account's security settings.":
    "Τα αντίγραφα δεν πηγαίνουν πια στο Google Drive, αλλά η Google δεν βρέθηκε για να πάρει πίσω την πρόσβαση του Erevos: μπορείς να την πάρεις πίσω εσύ, στις ρυθμίσεις ασφαλείας του λογαριασμού σου στη Google.",
  "There is no Erevos backup in that Google Drive.": "Δεν υπάρχει αντίγραφο του Erevos σε αυτό το Google Drive.",
  "Only to {server} and Google Drive": "Μόνο στο {server} και στο Google Drive",
  "Only to Google Drive": "Μόνο στο Google Drive",
  "To Google Drive too": "Και στο Google Drive",
  "To Google Drive": "Στο Google Drive",
  "Each automatic backup goes there too, into the folder named Erevos, which keeps the {n} newest.":
    "Κάθε αυτόματο αντίγραφο πηγαίνει και εκεί, στον φάκελο με το όνομα Erevos, που κρατά τα {n} πιο πρόσφατα.",
  "Automatic backups are off, so none goes there. Turn them on to send one every day.":
    "Τα αυτόματα αντίγραφα είναι απενεργοποιημένα, οπότε δεν πηγαίνει κανένα εκεί. Ενεργοποίησέ τα για να στέλνεται ένα κάθε μέρα.",
  "Turn on automatic backups": "Ενεργοποίηση αυτόματων αντιγράφων",
  "Sign in with Google again": "Νέα σύνδεση με Google",
  "Each automatic backup can also go to your Google Drive, into a folder named Erevos that Erevos makes there. Google gets random bytes under a random name and cannot open them, but it knows your account, when one comes and how big it is. Nothing goes until you sign in with Google.":
    "Κάθε αυτόματο αντίγραφο μπορεί να πηγαίνει και στο Google Drive σου, σε έναν φάκελο με το όνομα Erevos που φτιάχνει εκεί το Erevos. Η Google παίρνει τυχαία bytes με τυχαίο όνομα και δεν μπορεί να τα ανοίξει, αλλά ξέρει τον λογαριασμό σου, πότε έρχεται ένα και πόσο μεγάλο είναι. Τίποτα δεν στέλνεται μέχρι να συνδεθείς με τη Google.",
  "Sign in with Google": "Σύνδεση με Google",
  "Google Drive is checked as a server is.": "Το Google Drive ελέγχεται όπως ένας server.",
  "Restore from Google Drive": "Επαναφορά από Google Drive",
  "Backups in Google Drive, newest first. Choose one, then type its password.":
    "Αντίγραφα στο Google Drive, τα νεότερα πρώτα. Διάλεξε ένα και μετά γράψε τον κωδικό του.",
  "Google Drive is not in this build of Erevos.": "Το Google Drive δεν υπάρχει σε αυτή την έκδοση του Erevos.",
  "Google no longer lets Erevos into your Google Drive. Sign in with Google again.":
    "Η Google δεν αφήνει πια το Erevos στο Google Drive σου. Συνδέσου ξανά με τη Google.",
  "Google Drive answered {status}.": "Το Google Drive απάντησε {status}.",
  "Your Google Drive has no room left for it.": "Το Google Drive σου δεν έχει άλλο χώρο γι’ αυτό.",
  "That file is not in your Google Drive any more.": "Αυτό το αρχείο δεν είναι πια στο Google Drive σου.",
  "This sign-in is not one Erevos started here, or it is more than {minutes} minutes old. Start it again.":
    "Αυτή τη σύνδεση δεν την ξεκίνησε εδώ το Erevos, ή έχουν περάσει πάνω από {minutes} λεπτά. Ξεκίνα την ξανά.",
  "You did not allow it at Google, so nothing changed.": "Δεν το επέτρεψες στη Google, οπότε δεν άλλαξε τίποτα.",
  "Google did not take the sign-in: {error}. Start it again.": "Η Google δεν δέχτηκε τη σύνδεση: {error}. Ξεκίνα την ξανά.",
  "Erevos was not allowed to keep files in your Google Drive. Sign in again and allow it.":
    "Το Erevos δεν πήρε άδεια να κρατά αρχεία στο Google Drive σου. Συνδέσου ξανά και επίτρεψέ το.",
  "Automatic backups went only to Google Drive, and the Erevos from F-Droid sends none there, so none goes anywhere now. Choose a folder on {device}, or add a server, and they go on there.":
    "Τα αυτόματα αντίγραφα πήγαιναν μόνο στο Google Drive, και το Erevos του F-Droid δεν στέλνει κανένα εκεί, οπότε τώρα δεν πηγαίνει κανένα πουθενά. Διάλεξε φάκελο σε {device}, ή πρόσθεσε server, και συνεχίζουν εκεί.",
  "No longer sent to Google Drive":
    "Δεν στέλνονται πια στο Google Drive",
  "The Erevos from F-Droid keeps to services anyone may run, so it sends no backups to Google Drive. Those already there stay until you delete them. Stop sending also takes back, at Google, Erevos's access to your Google Drive.":
    "Το Erevos του F-Droid χρησιμοποιεί μόνο υπηρεσίες που μπορεί να τρέξει ο καθένας, γι' αυτό δεν στέλνει αντίγραφα στο Google Drive. Όσα είναι ήδη εκεί μένουν μέχρι να τα σβήσεις. Το «Τέλος η αποστολή» παίρνει επίσης πίσω, στη Google, την πρόσβαση του Erevos στο Google Drive σου.",
  "The server stopped waiting: the connection was too slow (408). Send again on a faster connection.":
    "Ο server σταμάτησε να περιμένει: η σύνδεση ήταν πολύ αργή (408). Στείλε ξανά από πιο γρήγορη σύνδεση.",
  "The server keeps a file there, or the folder, locked (423), as a server may for up to an hour after it cut an upload off. Try again later, on a fast connection.":
    "Ο server κρατά κλειδωμένο ένα αρχείο εκεί ή τον φάκελο (423), όπως μπορεί να κάνει ένας server για έως μία ώρα αφού κόψει ένα ανέβασμα. Ξαναδοκίμασε αργότερα, από γρήγορη σύνδεση.",
  "Backup progress": "Πρόοδος αντιγράφων",
  "Restoring the backup…":
    "Επαναφορά αντιγράφου…",
  "Putting back photos, files and voice messages…":
    "Επαναφορά φωτογραφιών, αρχείων και φωνητικών μηνυμάτων…",
  "Putting back chats, contacts and settings…":
    "Επαναφορά συνομιλιών, επαφών και ρυθμίσεων…",
  "Keep Erevos open until it is done: then it opens again as the backup has it.":
    "Κράτα το Erevos ανοιχτό μέχρι να τελειώσει: μετά ανοίγει ξανά όπως το έχει το αντίγραφο.",
  "The last confirmed backup":
    "Το τελευταίο επιβεβαιωμένο αντίγραφο",
  "Automatic backups are off, so Erevos has none to confirm. Turn them on under Automatic backups, below.":
    "Τα αυτόματα αντίγραφα ασφαλείας είναι κλειστά, οπότε το Erevos δεν έχει κάποιο να επιβεβαιώσει. Άνοιξέ τα πιο κάτω, στα «Αυτόματα αντίγραφα ασφαλείας».",
  "{when}, in {place}.":
    "{when}, σε: {place}.",
  "None yet: the first is made while Erevos is open.":
    "Κανένα ακόμα: το πρώτο γίνεται όσο το Erevos είναι ανοιχτό.",
  "It is older than automatic backups should leave it. Keep Erevos open for a moment, or press Back up now.":
    "Είναι παλαιότερο από όσο θα έπρεπε με τα αυτόματα αντίγραφα. Κράτα το Erevos ανοιχτό για λίγο ή πάτησε «Αντίγραφο τώρα».",
  "It holds every space, with its chats, photos and files, and the phone’s SMS and calls.":
    "Περιέχει κάθε χώρο, με τις συνομιλίες, τις φωτογραφίες και τα αρχεία του, και τα SMS και τις κλήσεις του τηλεφώνου.",
  "It holds every space, with its chats, photos and files, and the phone’s SMS.":
    "Περιέχει κάθε χώρο, με τις συνομιλίες, τις φωτογραφίες και τα αρχεία του, και τα SMS του τηλεφώνου.",
  "It holds every space, with its chats, photos and files, and the phone’s calls.":
    "Περιέχει κάθε χώρο, με τις συνομιλίες, τις φωτογραφίες και τα αρχεία του, και τις κλήσεις του τηλεφώνου.",
  "It holds every space, with its chats, photos and files.":
    "Περιέχει κάθε χώρο, με τις συνομιλίες, τις φωτογραφίες και τα αρχεία του.",
  "Restore test, {when}: the password is right, and the newest backup opens in every place it goes to.":
    "Δοκιμή επαναφοράς, {when}: ο κωδικός είναι σωστός και το νεότερο αντίγραφο ανοίγει σε κάθε μέρος όπου πηγαίνει.",
  "Restore test, {when}: the password is right, but a backup has a problem. See Check the backups, below.":
    "Δοκιμή επαναφοράς, {when}: ο κωδικός είναι σωστός, αλλά ένα αντίγραφο έχει πρόβλημα. Δες τον «Έλεγχο αντιγράφων» πιο κάτω.",
  "Restore test":
    "Δοκιμή επαναφοράς",
  "Type the password of automatic backups, as a restore would ask for it. Erevos checks it is the right one, then reads the newest backup back from each place and opens it. Nothing Erevos keeps here changes.":
    "Γράψε τον κωδικό των αυτόματων αντιγράφων, όπως θα τον ζητούσε μια επαναφορά. Το Erevos ελέγχει ότι είναι ο σωστός, μετά ξαναδιαβάζει το νεότερο αντίγραφο από κάθε μέρος και το ανοίγει. Τίποτα από όσα κρατά εδώ το Erevos δεν αλλάζει.",
  "Test":
    "Δοκιμή",
  "Every space, with its contacts, chats and hidden chats, as they were when the backup was made.":
    "Κάθε χώρος, με τις επαφές, τις συνομιλίες και τις κρυφές συνομιλίες του, όπως ήταν όταν έγινε το αντίγραφο.",
  "Every space, with its contacts, chats, photos, files and hidden chats, as they were when the backup was made.":
    "Κάθε χώρος, με τις επαφές, τις συνομιλίες, τις φωτογραφίες, τα αρχεία και τις κρυφές συνομιλίες του, όπως ήταν όταν έγινε το αντίγραφο.",
  "Your settings, such as the language and the notices.":
    "Οι ρυθμίσεις σου, όπως η γλώσσα και οι ειδοποιήσεις.",
  "What was written or received after the backup was made.":
    "Ό,τι γράφτηκε ή ήρθε μετά το αντίγραφο.",
  "The phone’s SMS.":
    "Τα SMS του τηλεφώνου.",
  "The phone’s calls and blocked numbers.":
    "Οι κλήσεις του τηλεφώνου και οι αποκλεισμένοι αριθμοί.",
  "Nostr, if the backup has it: its key and its chats.":
    "Nostr, αν το έχει το αντίγραφο: το κλειδί του και οι συνομιλίες του.",
  "XMPP, if the backup has it: the account, its contacts and its chats.":
    "XMPP, αν το έχει το αντίγραφο: ο λογαριασμός, οι επαφές και οι συνομιλίες του.",
  "Chats that went on after the backup start a new encrypted conversation by themselves. A contact whose Erevos is older may have to send you their contact link again.":
    "Οι συνομιλίες που συνεχίστηκαν μετά το αντίγραφο ξεκινούν μόνες τους νέα κρυπτογραφημένη συνομιλία. Μια επαφή με παλαιότερο Erevos ίσως χρειαστεί να σου στείλει ξανά τον σύνδεσμο επαφής της.",
  "A group that moved on much since then: ask to be added again.":
    "Μια ομάδα που προχώρησε πολύ από τότε: ζήτα να σε προσθέσουν ξανά.",
  "Matrix, if the backup has it: the space signs in again, as a new device. Its Security Key opens the messages from before.":
    "Matrix, αν το έχει το αντίγραφο: ο χώρος συνδέεται ξανά, ως νέα συσκευή. Το Κλειδί Ασφαλείας του ανοίγει τα παλιά μηνύματα.",
  "XMPP, if the backup has it: it goes on as a new device, and every encrypted conversation begins again.":
    "XMPP, αν το έχει το αντίγραφο: συνεχίζει ως νέα συσκευή, και κάθε κρυπτογραφημένη συνομιλία ξεκινά από την αρχή.",
  "Automatic backups, on another phone: choose their folder again under Backups.":
    "Τα αυτόματα αντίγραφα, σε άλλο κινητό: διάλεξε ξανά τον φάκελό τους στα «Αντίγραφα ασφαλείας».",
  "The backup’s photos, files and voice messages: you chose to restore without them.":
    "Οι φωτογραφίες, τα αρχεία και τα φωνητικά του αντιγράφου: διάλεξες επαναφορά χωρίς αυτά.",
  "The SMS in the backup: Erevos is not the SMS app.":
    "Τα SMS του αντιγράφου: το Erevos δεν είναι η εφαρμογή SMS.",
  "The calls in the backup: Erevos is not the phone app.":
    "Οι κλήσεις του αντιγράφου: το Erevos δεν είναι η εφαρμογή τηλεφώνου.",
  "XMPP, if the backup has it: messages encrypted to the old device after the backup.":
    "XMPP, αν το έχει το αντίγραφο: μηνύματα που κρυπτογραφήθηκαν για την παλιά συσκευή μετά το αντίγραφο.",
  "What comes back":
    "Τι επανέρχεται",
  "What starts or connects again":
    "Τι ξεκινά ή συνδέεται ξανά",
  "What does not come back":
    "Τι δεν επανέρχεται",
  // The card at the top of Backups (#143).
  "Fewer choices": "Λιγότερες επιλογές",
  "More choices: other places, room taken": "Περισσότερες επιλογές: άλλα μέρη, χώρος που πιάνει",
  "Read back since it was made: it opens, and its parts are there.": "Διαβάστηκε πίσω αφού φτιάχτηκε: ανοίγει, και τα κομμάτια του είναι εκεί.",
  "Not read back since it was made, so not yet known to open. Back up and check now reads it back.": "Δεν διαβάστηκε πίσω αφού φτιάχτηκε, οπότε δεν είναι ακόμα γνωστό ότι ανοίγει. Το «Αντίγραφο και έλεγχος τώρα» το διαβάζει πίσω.",
  "Its password has not been tried on it here yet: Restore test does that, as a restore would.": "Ο κωδικός του δεν έχει δοκιμαστεί ακόμα εδώ: αυτό κάνει η Δοκιμή επαναφοράς, όπως θα έκανε μια επαναφορά.",
  "Back up and check now": "Αντίγραφο και έλεγχος τώρα",
  "Less than a minute left": "Λιγότερο από ένα λεπτό ακόμα",
  "About {n} minute left": "Περίπου {n} λεπτό ακόμα",
  "About {n} minutes left": "Περίπου {n} λεπτά ακόμα",
  "The server’s settings changed while the backup was going there. The next one goes with the new ones.":
    "Οι ρυθμίσεις του server άλλαξαν όσο πήγαινε εκεί το αντίγραφο. Το επόμενο πάει με τις νέες.",
  "Some of what Erevos keeps cannot be read, so no automatic backup is made now. The backups made before stay as they are.":
    "Κάποια από όσα κρατά το Erevos δεν διαβάζονται, γι’ αυτό δεν γίνεται τώρα αυτόματο αντίγραφο. Τα αντίγραφα που έγιναν πριν μένουν όπως είναι.",
  "Some of what Erevos keeps cannot be read":
    "Κάποια από όσα κρατά το Erevos δεν διαβάζονται",
  "A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. Restore a backup: one tap opens Backups. Or start that part empty; the damaged file is set aside, not deleted.":
    "Ένα αρχείο του Erevos έχει χαλάσει, γι’ αυτό εκείνο το μέρος φαίνεται άδειο και δεν κρατιέται τίποτα νέο σε αυτό. Κάνε επαναφορά από αντίγραφο: ένα πάτημα ανοίγει τα Αντίγραφα. Ή ξεκίνα εκείνο το μέρος άδειο· το χαλασμένο αρχείο μπαίνει στην άκρη, δεν σβήνεται.",
  "A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. You can start that part empty; the damaged file is set aside, not deleted.":
    "Ένα αρχείο του Erevos έχει χαλάσει, γι’ αυτό εκείνο το μέρος φαίνεται άδειο και δεν κρατιέται τίποτα νέο σε αυτό. Μπορείς να ξεκινήσεις εκείνο το μέρος άδειο· το χαλασμένο αρχείο μπαίνει στην άκρη, δεν σβήνεται.",
  "Start it empty":
    "Ξεκίνα το άδειο",
  "Tap again to start it empty":
    "Πάτα ξανά για να ξεκινήσει άδειο",
  "Pieces given to friends":
    "Κομμάτια σε φίλους",
  "You gave friends pieces of the backup password you have now. With a new password those pieces open none of the backups made from now on. Set it, then give new pieces under Give pieces to friends.":
    "Έχεις δώσει σε φίλους κομμάτια του κωδικού αντιγράφων που έχεις τώρα. Με νέο κωδικό, εκείνα τα κομμάτια δεν ανοίγουν κανένα από τα αντίγραφα που θα γίνουν από εδώ και πέρα. Όρισέ τον και μετά δώσε νέα κομμάτια από τα «Δώσε κομμάτια σε φίλους».",
  "Linked computers and browsers: on each, open Linked devices and tap Link again.":
    "Συνδεδεμένοι υπολογιστές και browsers: σε καθέναν, άνοιξε τις Συνδεδεμένες συσκευές και πάτα «Σύνδεση ξανά».",
  "The backup itself is larger than {size} MB, which is more than comes back from a server. Make it into a folder instead, or keep fewer messages.":
    "Το ίδιο το αντίγραφο είναι μεγαλύτερο από {size} MB, περισσότερο από όσο επιστρέφει από server. Κάνε το σε φάκελο, ή κράτα λιγότερα μηνύματα.",
  "The Collection you keep out of backups: its photos and files on this phone are deleted, and no backup holds them. Copy them elsewhere first.":
    "Η Συλλογή που κρατάς έξω από τα αντίγραφα: οι φωτογραφίες και τα αρχεία της σε αυτό το τηλέφωνο σβήνονται, και κανένα αντίγραφο δεν τα έχει. Αντίγραψέ τα πρώτα αλλού.",
  "A group you made yourself, if it moved on since the backup: its members no longer see what you write there. Make it again and add them.":
    "Ομάδα που έφτιαξες εσύ, αν προχώρησε μετά το αντίγραφο: τα μέλη της δεν βλέπουν πια ό,τι γράφεις εκεί. Φτιάξ’ την ξανά και πρόσθεσέ τα.",
  "The server did not answer in time, so Erevos stopped waiting for it.":
    "Ο server δεν απάντησε εγκαίρως, και το Erevos σταμάτησε να τον περιμένει.",
  "It stopped for the restore, and goes again next time.":
    "Σταμάτησε για την επαναφορά, και ξαναγίνεται την επόμενη φορά.",
  "Waiting for the automatic backup under way to stop…":
    "Περιμένω να σταματήσει το αυτόματο αντίγραφο που γίνεται τώρα…",
  "There is one, but this device’s clock was ahead when it was made, so when is not known.":
    "Υπάρχει ένα, αλλά το ρολόι της συσκευής ήταν μπροστά όταν έγινε, γι’ αυτό δεν ξέρουμε πότε.",
  "Erevos makes a new one by itself. Keep it open for a moment, or press Back up now.":
    "Το Erevos κάνει καινούριο μόνο του. Κράτα το ανοιχτό για λίγο ή πάτησε «Αντίγραφο τώρα».",
};
