// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Le français des sauvegardes vers un serveur (lib/backup-cloud.ts, app/backup.tsx) (i18n/fr/index.ts).
export const cloudBackup: Record<string, string> = {
  "Erevos has not kept this server’s key yet, so nothing was sent to it. Add the server again.":
    "Erevos n’a pas encore gardé la clé de ce serveur, donc rien ne lui a été envoyé. Ajoute le serveur à nouveau.",
  "The server does not know this phone yet":
    "Le serveur ne connaît pas encore ce téléphone",
  "If you sign in there with a key and not a password, add this phone’s line to the file .ssh/authorized_keys of that user on the server, then try again:":
    "Si tu t’y connectes avec une clé et non un mot de passe, ajoute la ligne de ce téléphone au fichier .ssh/authorized_keys de cet utilisateur sur le serveur, puis réessaie :",
  "Is this your server?":
    "Est-ce bien ton serveur ?",
  "Erevos reached {server}. The fingerprint of its key is:\n\n{fingerprint}\n\nIf you can, compare it with the one your server shows. Erevos keeps it, and from now on sends nothing to a server with another key.":
    "Erevos a joint {server}. L’empreinte de sa clé est :\n\n{fingerprint}\n\nSi tu peux, compare-la avec celle que ton serveur affiche. Erevos la garde et, désormais, n’envoie rien à un serveur qui a une autre clé.",
  "It is mine":
    "C’est le mien",
  "WebDAV (Nextcloud)":
    "WebDAV (Nextcloud)",
  "SSH (SFTP)":
    "SSH (SFTP)",
  "The name or IP address you sign in to with SSH, like example.org.":
    "Le nom ou l’adresse IP où tu te connectes en SSH, comme example.org.",
  "Port":
    "Port",
  "Leave it empty for 22, the usual one.":
    "Laisse vide pour 22, l’habituel.",
  "Folder":
    "Dossier",
  "A folder that is already on the server: backups for one in that user’s home, or a whole path like /srv/backups.":
    "Un dossier déjà présent sur le serveur : backups pour un dossier dans le répertoire personnel de cet utilisateur, ou un chemin entier comme /srv/backups.",
  "Leave it empty if the server takes only keys: then give it this phone’s key, below.":
    "Laisse vide si le serveur n’accepte que des clés : donne-lui alors la clé de ce téléphone, ci-dessous.",
  "This phone’s key: for a server that takes keys, add this line to the file .ssh/authorized_keys of that user on the server. Its private half is kept in this phone’s keystore and, encrypted, in your backups.":
    "La clé de ce téléphone : pour un serveur qui accepte les clés, ajoute cette ligne au fichier .ssh/authorized_keys de cet utilisateur sur le serveur. Sa moitié privée est gardée dans le magasin de clés de ce téléphone et, chiffrée, dans tes sauvegardes.",
  "Copy the line":
    "Copier la ligne",
  "That is not a server address. It is a name like example.org, or an IP address.":
    "Ce n’est pas une adresse de serveur. C’est un nom comme example.org, ou une adresse IP.",
  "Put the user name in its own field, not in the address.":
    "Mets le nom d’utilisateur dans son propre champ, pas dans l’adresse.",
  "The port is a number from 1 to 65535. SSH usually has 22.":
    "Le port est un nombre de 1 à 65535. SSH a d’ordinaire 22.",
  "That is not a folder. Type its path on the server, like backups or /srv/backups.":
    "Ce n’est pas un dossier. Saisis son chemin sur le serveur, comme backups ou /srv/backups.",
  "Backups over SSH go from the phone only: this Erevos has none.":
    "Les sauvegardes par SSH ne partent que du téléphone : cet Erevos n’en a pas.",
  "The server did not take that user name with the password or with Erevos’s key.":
    "Le serveur n’a accepté ce nom d’utilisateur ni avec le mot de passe ni avec la clé d’Erevos.",
  "The server does not let that user read or write in that folder.":
    "Le serveur ne laisse pas cet utilisateur lire ou écrire dans ce dossier.",
  "The server’s key is not the one Erevos kept for it, so nothing was sent. If the server was set up again, remove it here and add it again; if not, someone may be standing between you and it.":
    "La clé du serveur n’est pas celle qu’Erevos a gardée pour lui, donc rien n’a été envoyé. Si le serveur a été réinstallé, retire-le ici et ajoute-le de nouveau ; sinon, quelqu’un se tient peut-être entre toi et lui.",
  "The server could not do it ({status}). It may have no room left.":
    "Le serveur n’a pas pu le faire ({status}). Il n’a peut-être plus de place.",
  "The server did not show its key.":
    "Le serveur n’a pas montré sa clé.",
  "This build of Erevos has no SFTP.":
    "Cette version d’Erevos n’a pas SFTP.",
  'Made a backup in {folder}, but it did not go to the server. {error}': 'Sauvegarde faite dans {folder}, mais elle n’est pas partie vers le serveur. {error}',
  'Made a backup in {folder} and sent it to {server}.': 'Sauvegarde faite dans {folder} et envoyée à {server}.',
  'Stop sending to the server': 'Ne plus envoyer au serveur',
  'Automatic backups will go only to the folder from now on. Those already on the server stay there until you delete them.':
    'Les sauvegardes automatiques iront désormais seulement dans le dossier. Celles déjà sur le serveur y restent jusqu’à ce que tu les supprimes.',
  'Backups no longer go to the server.': 'Les sauvegardes ne vont plus au serveur.',
  'To a server too': 'Aussi vers un serveur',
  'To {server}': 'Vers {server}',
  'Last one sent {when}.': 'La dernière envoyée {when}.',
  'None sent yet.': 'Aucune envoyée encore.',
  'Each automatic backup goes there too, and the server keeps the {n} newest.': 'Chaque sauvegarde automatique y va aussi, et le serveur garde les {n} plus récentes.',
  'The last one did not go: {error} Erevos tries again next time it opens.': 'La dernière n’est pas partie : {error} Erevos réessaie la prochaine fois qu’il s’ouvre.',
  'Stop sending': 'Ne plus envoyer',
  'Folder address (WebDAV)': 'Adresse du dossier (WebDAV)',
  'In Nextcloud: Files → Files settings → WebDAV gives the start; add a folder you made for backups, like …/remote.php/dav/files/NAME/Backups':
    'Dans Nextcloud : Fichiers → Paramètres des fichiers → WebDAV donne le début ; ajoute un dossier que tu as créé pour les sauvegardes, comme …/remote.php/dav/files/NOM/Backups',
  'User name': 'Nom d’utilisateur',
  "Best an app password made for Erevos alone, in the server's security settings: you can take it back there without changing your own.":
    'Mieux vaut un mot de passe d’application rien que pour Erevos, pris dans les paramètres de sécurité du serveur : tu peux le retirer là-bas sans changer le tien.',
  'Add a server': 'Ajouter un serveur',
  'That is not a folder address. It starts with https://': 'Ce n’est pas une adresse de dossier. Elle commence par https://',
  'The address has to start with https://, so the password and backups go encrypted.':
    'L’adresse doit commencer par https://, pour que le mot de passe et les sauvegardes passent chiffrés.',
  'Put the user name and password in their own fields, not in the address.': 'Mets le nom d’utilisateur et le mot de passe dans leurs propres champs, pas dans l’adresse.',
  'The server did not take that user name and password.': 'Le serveur n’a pas accepté ce nom d’utilisateur et ce mot de passe.',
  'That folder is not on the server. Make it there first.': 'Ce dossier n’est pas sur le serveur. Crée-le d’abord là-bas.',
  'The server has no room left for it.': 'Le serveur n’a plus de place pour elle.',
  'The server answered {status}.': 'Le serveur a répondu {status}.',
  'Could not reach the server. {error}': 'Impossible de joindre le serveur. {error}',
  "Each automatic backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, when one comes and roughly how big it is, and your address unless the backup goes through Tor, as the space's Tor setting says. Nothing goes until you add one.":
    "Chaque sauvegarde automatique peut aussi aller dans un dossier sur un serveur de ton choix, comme ton Nextcloud, par WebDAV. Le serveur reçoit des octets aléatoires sous un nom aléatoire : il ne peut ni les ouvrir ni savoir qu’ils sont d’Erevos. Il voit quand même ton compte, quand une arrive et à peu près sa taille, et ton adresse, sauf si la sauvegarde passe par Tor, comme le dit le réglage Tor de l’espace. Rien ne part tant que tu n’en ajoutes pas un.",
  "This space sends Everything through Tor, and Tor here cannot reach a server, so nothing went to it.":
    "Cet espace envoie Tout par Tor, et ici Tor ne peut pas joindre de serveur : rien n’y est allé.",
  "There is no Erevos backup in that folder.":
    "Il n’y a aucune sauvegarde Erevos dans ce dossier.",
  "Restore from a server":
    "Restaurer depuis un serveur",
  "The folder on your server that automatic backups went to. The password is used for this restore only and not kept.":
    "Le dossier de ton serveur où allaient les sauvegardes automatiques. Le mot de passe sert seulement à cette restauration et n’est pas gardé.",
  "Look there":
    "Chercher là",
  "Backups on {server}, newest first. Choose one, then type its password.":
    "Sauvegardes sur {server}, les plus récentes d’abord. Choisis-en une, puis tape son mot de passe.",
  "In a browser the server has to let the web app in (CORS), and this one did not, or could not be reached.":
    "Dans un navigateur, le serveur doit laisser entrer l’app web (CORS), et celui-ci ne l’a pas fait ou n’a pas pu être joint.",
  "Erevos forgets the server and its password here. The backups already on it stay there until you delete them.":
    "Erevos oublie ici le serveur et son mot de passe. Les sauvegardes déjà dessus y restent jusqu’à ce que tu les supprimes.",
  "Send a backup there now and then; the server keeps the {n} newest.":
    "Envoies-y une sauvegarde de temps en temps ; le serveur garde les {n} plus récentes.",
  "The last one did not go: {error}":
    "La dernière n’est pas partie : {error}",
  "Send a backup now":
    "Envoyer une sauvegarde maintenant",
  "A backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV, each time you send one. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, your address, when one comes and roughly how big it is. Nothing goes until you add one.":
    "Une sauvegarde peut aussi aller dans un dossier sur un serveur de ton choix, comme ton Nextcloud, par WebDAV, chaque fois que tu en envoies une. Le serveur reçoit des octets aléatoires sous un nom aléatoire : il ne peut ni les ouvrir ni savoir qu’ils sont d’Erevos. Il voit quand même ton compte, ton adresse, quand une arrive et à peu près sa taille. Rien ne part tant que tu n’en ajoutes pas un.",
  "Each automatic backup can also go to a folder on a server you choose, such as your Nextcloud, over WebDAV. The server gets random bytes under a random name: it cannot open them or tell they are Erevos's. It still sees your account, your address, when one comes and roughly how big it is. Nothing goes until you add one.":
    "Chaque sauvegarde automatique peut aussi aller dans un dossier sur un serveur de ton choix, comme ton Nextcloud, par WebDAV. Le serveur reçoit des octets aléatoires sous un nom aléatoire : il ne peut ni les ouvrir ni savoir qu’ils sont d’Erevos. Il voit quand même ton compte, ton adresse, quand une arrive et à peu près sa taille. Rien ne part tant que tu n’en ajoutes pas un.",
  "In a browser this works only with a server set to let the web app in (CORS), which Nextcloud is not as it comes. The desktop app and Android need nothing of it.":
    "Dans un navigateur, cela ne marche qu’avec un serveur réglé pour laisser entrer l’app web (CORS), ce que Nextcloud n’est pas de base. L’app de bureau et Android n’en ont pas besoin.",
  "A backup larger than {size} MB does not come from a server. Download it from the server and tap Restore a backup.": "Une sauvegarde de plus de {size} Mo ne vient pas d’un serveur. Télécharge-la depuis le serveur et appuie sur Restaurer une sauvegarde.",
  "Automatic backups need a folder on {device}: choose one.":
    "Les sauvegardes automatiques ont besoin d’un dossier sur {device} : choisis-en un.",
  "Sent a backup to {server}.":
    "Sauvegarde envoyée à {server}.",
  "Choose the files":
    "Choisir les fichiers",
  "Choose the folder":
    "Choisir le dossier",
  "No folder on {device} yet":
    "Pas encore de dossier sur {device}",
  "These automatic backups came with a backup made on another device, with their password; the folder they went to stays with that device. Choose a folder here, and they go on into it.":
    "Ces sauvegardes automatiques sont venues avec une sauvegarde faite sur un autre appareil, avec leur mot de passe ; le dossier où elles allaient reste lié à cet appareil. Choisis un dossier ici, et elles continuent dedans.",
  "Until then they go only to the server.":
    "D’ici là, elles vont seulement au serveur.",
  "Choose a folder":
    "Choisir un dossier",
  "What stays with each device and comes with no backup: the fingerprint, the folders Erevos may write in, what the phone lets it do and which apps make calls and send SMS. An XMPP account comes back as a new device of itself, and Matrix asks you to sign in again.":
    "Ce qui reste propre à chaque appareil et ne vient avec aucune sauvegarde : l’empreinte digitale, les dossiers où Erevos peut écrire, ce que le téléphone lui permet de faire et quelles apps passent les appels et envoient les SMS. Un compte XMPP revient comme un nouvel appareil de lui-même, et Matrix te demande de te reconnecter.",
  "Its photos, files and voice messages are in {n} more file beside it, with the same start: keep them together.":
    "Ses photos, fichiers et messages vocaux sont dans {n} autre fichier à côté d’elle, avec le même début de nom : garde-les ensemble.",
  "Its photos, files and voice messages are in {n} more files beside it, with the same start: keep them together.":
    "Ses photos, fichiers et messages vocaux sont dans {n} autres fichiers à côté d’elle, avec le même début de nom : garde-les ensemble.",
  "A file of this backup is not there: {name}.":
    "Un fichier de cette sauvegarde n’est pas là : {name}.",
  "{n} files of this backup are not there, {name} among them.":
    "{n} fichiers de cette sauvegarde ne sont pas là, dont {name}.",
  "This backup's photos, files and voice messages are in {n} more file beside it, whose name starts as its own or as an earlier backup's. Choose it.":
    "Les photos, fichiers et messages vocaux de cette sauvegarde sont dans {n} autre fichier à côté d’elle, dont le nom commence comme le sien ou comme celui d’une sauvegarde précédente. Choisis-le.",
  "This backup's photos, files and voice messages are in {n} more files beside it, whose names start as its own or as an earlier backup's. Choose them all.":
    "Les photos, fichiers et messages vocaux de cette sauvegarde sont dans {n} autres fichiers à côté d’elle, dont les noms commencent comme le sien ou comme celui d’une sauvegarde précédente. Choisis-les tous.",
  "This backup's photos, files and voice messages are in {n} more file beside it. Choose the folder the backup is in.":
    "Les photos, fichiers et messages vocaux de cette sauvegarde sont dans {n} autre fichier à côté d’elle. Choisis le dossier où se trouve la sauvegarde.",
  "This backup's photos, files and voice messages are in {n} more files beside it. Choose the folder the backup is in.":
    "Les photos, fichiers et messages vocaux de cette sauvegarde sont dans {n} autres fichiers à côté d’elle. Choisis le dossier où se trouve la sauvegarde.",
  "A file of this backup is missing: {name}. Nothing was changed.":
    "Il manque un fichier de cette sauvegarde : {name}. Rien n’a changé.",
  "A file of this backup is damaged, or belongs to another backup: {name}. Nothing was changed.":
    "Un fichier de cette sauvegarde est abîmé ou appartient à une autre sauvegarde : {name}. Rien n’a changé.",
  "A file of this backup is damaged, or belongs to another backup: {name}.":
    "Un fichier de cette sauvegarde est abîmé ou appartient à une autre sauvegarde : {name}.",
  "Restore everything else without it? The photos, files and voice messages on {device} stay as they are, and those it holds do not come back.":
    "Restaurer tout le reste sans lui ? Les photos, les fichiers et les messages vocaux sur {device} restent tels quels, et ceux qu’il contient ne reviennent pas.",
  "Restore everything else without them? The photos, files and voice messages on {device} stay as they are, and those they hold do not come back.":
    "Restaurer tout le reste sans eux ? Les photos, les fichiers et les messages vocaux sur {device} restent tels quels, et ceux qu’ils contiennent ne reviennent pas.",
  "Restore the rest":
    "Restaurer le reste",
  "Restored without {n} file of the backup, {name}: the photos, files and voice messages in it did not come back.":
    "Restaurée sans {n} fichier de la sauvegarde, {name} : les photos, les fichiers et les messages vocaux qu’il contenait ne sont pas revenus.",
  "Restored without {n} files of the backup, {name} among them: the photos, files and voice messages in them did not come back.":
    "Restaurée sans {n} fichiers de la sauvegarde, dont {name} : les photos, les fichiers et les messages vocaux qu’ils contenaient ne sont pas revenus.",
  "What takes room":
    "Ce qui prend de la place",
  "How much room Erevos takes on {device}, by kind: each automatic backup holds it all. Only the files’ names and sizes are looked at, here, and nothing is sent.":
    "La place qu’Erevos prend sur {device}, par type : chaque sauvegarde automatique contient tout cela. Seuls les noms et tailles des fichiers sont regardés, ici, et rien n’est envoyé.",
  "In all: {size}":
    "En tout : {size}",
  "Measure":
    "Mesurer",
  "Measure again":
    "Mesurer à nouveau",
  "The Collection, and photos and files in chats":
    "La Collection, et les photos et fichiers des discussions",
  "Contact pictures":
    "Photos des contacts",
  "Chat history":
    "Historique des discussions",
  "Backups kept inside Erevos":
    "Sauvegardes gardées dans Erevos",
  "Left over from writes that did not end":
    "Restes d’écritures inachevées",
  "Cache":
    "Cache",
  "What you typed is not read yet. Tap Add first, then Find leftovers.":
    "Ce que tu as saisi n’est pas encore lu. Touche d’abord « Ajouter », puis « Chercher les restes ».",
  "Did you type every PIN and password?":
    "Avez-vous saisi chaque PIN et mot de passe ?",
  "Read so far: this space only.":
    "Lu jusqu’ici : cet espace seulement.",
  "Read so far: this space and one more.":
    "Lus jusqu’ici : cet espace et un autre.",
  "Read so far: this space and {n} more.":
    "Lus jusqu’ici : cet espace et {n} autres.",
  "Photos and files of hidden chats, or of a space, whose PIN or password you did not type above are counted as leftovers, and deleting them loses them for good. Erevos cannot tell whether you have any: type each one first.":
    "Les photos et fichiers de discussions masquées, ou d’un espace, dont vous n’avez pas saisi le PIN ou le mot de passe ci-dessus comptent comme restes, et les supprimer les perd pour toujours. Erevos ne peut pas savoir si vous en avez : saisissez d’abord chacun.",
  "Type them first":
    "Les saisir d’abord",
  "Every one is typed":
    "Tous sont saisis",
  "Photos and videos taken while Erevos was locked":
    "Photos et vidéos prises pendant qu’Erevos était verrouillé",
  "Speech model, for In words":
    "Modèle vocal, pour En mots",
  "Translation model":
    "Modèle de traduction",
  "Erevos's folder in the phone's storage":
    "Le dossier d’Erevos dans le stockage du téléphone",
  "Contacts, chats and settings, encrypted":
    "Contacts, discussions et réglages, chiffrés",
  "Android's own files for Erevos":
    "Fichiers d’Android pour Erevos",
  "Some of what a place keeps could not be read, so nothing is taken for a leftover. Try again later.":
    "Une partie de ce que garde un lieu n’a pas pu être lue, donc rien n’est pris pour un reste. Réessaie plus tard.",
  "Nothing opens with that. Check it and type it again.":
    "Rien ne s’ouvre avec cela. Vérifie-le et tape-le à nouveau.",
  "Opened {opened} of {count}; they are read with the rest.":
    "{opened} sur {count} ouverts ; ils sont lus avec le reste.",
  "Opened, and it is read with the rest.":
    "Ouvert, et il est lu avec le reste.",
  "That one is read already.":
    "Celui-ci est déjà lu.",
  "Delete the leftovers?":
    "Supprimer les restes ?",
  "{size} of photos and files that none of the places read here names (places read: {n}). A place you did not open here loses its photos and files for good: open every one first. Backups already made keep them.":
    "{size} de photos et fichiers qu’aucun des lieux lus ici ne nomme (lieux lus : {n}). Un lieu que tu n’as pas ouvert ici perd ses photos et fichiers pour toujours : ouvre-les tous d’abord. Les sauvegardes déjà faites les gardent.",
  "{size} freed.":
    "{size} libérés.",
  "Photos and files that nothing on the phone names any more, as those of an import that stopped in its middle, stay on it and in every backup. Only a place opened with its key can say which are its own: so first type here, one at a time or several at once separated by commas or spaces, the PIN of each of your hidden chats and the password of any other space you have. This space is read by itself. Nothing is deleted before you see how much and say so; a file written in the last day is never taken.":
    "Les photos et fichiers que plus rien sur le téléphone ne nomme, comme ceux d’une importation interrompue en plein milieu, restent dessus et dans chaque sauvegarde. Seul un lieu ouvert avec sa clé peut dire lesquels sont à lui : tape donc d’abord ici, un à la fois ou plusieurs ensemble séparés par des virgules ou des espaces, le PIN de chacune de tes discussions cachées et le mot de passe de tout autre espace que tu as. Cet espace est lu de lui-même. Rien n’est supprimé avant que tu voies combien et que tu le dises ; un fichier écrit le dernier jour n’est jamais pris.",
  "PIN or password":
    "PIN ou mot de passe",
  "Read with this space: {n}":
    "Lus avec cet espace : {n}",
  "Leftovers: {size} in {n} chunks.":
    "Restes : {size} en {n} morceaux.",
  "No leftovers.":
    "Aucun reste.",
  "Find leftovers":
    "Chercher les restes",
  "Delete them":
    "Les supprimer",
  "Leftovers":
    "Restes",
  "The backup itself is not there.":
    "La sauvegarde elle-même n’est pas là.",
  "The backup itself is still empty there.":
    "La sauvegarde elle-même est encore vide là.",
  "The backup could not be checked there.":
    "La sauvegarde n’a pas pu être vérifiée là.",
  "The backup there does not read back as it was sent.": "La sauvegarde là-bas ne se relit pas telle qu’elle a été envoyée.",
  "It is not made with the automatic backups’ password, so it cannot be checked here.":
    "Elle n’est pas faite avec le mot de passe des sauvegardes automatiques, elle ne peut donc pas être vérifiée ici.",
  "The backup itself is damaged: {error}":
    "La sauvegarde elle-même est endommagée : {error}",
  "There is no backup there.":
    "Il n’y a pas de sauvegarde là.",
  "Check the backups":
    "Vérifier les sauvegardes",
  "After each automatic backup Erevos reads it back from the folder: it opens with its password, every part it names is there, of its size, and two of them, picked at random, are read through and open too. Of the server it then only looks at what is listed there, so nothing is downloaded. Check now also downloads the server’s newest backup and ten of its parts, and reads ten in the folder.":
    "Après chaque sauvegarde automatique, Erevos la relit depuis le dossier : elle s’ouvre avec son mot de passe, chaque partie qu’elle nomme est là, à sa taille, et deux d’entre elles, prises au hasard, sont lues en entier et s’ouvrent aussi. Du serveur, il ne regarde alors que ce qui y est listé, donc rien n’est téléchargé. Vérifier maintenant télécharge en plus la dernière sauvegarde du serveur et dix de ses parties, et en lit dix dans le dossier.",
  "Checking…":
    "Vérification…",
  "Check now":
    "Vérifier maintenant",
  "{place}: not checked yet.":
    "{place} : pas encore vérifiée.",
  "{place}, {when}: {error}":
    "{place}, {when} : {error}",
  "{place}, {when}: of its {parts} parts, {missing} are missing and {damaged} are not as made. A restore would lack their photos and files. Back up now, then check again.":
    "{place}, {when} : de ses {parts} parties, {missing} manquent et {damaged} ne sont pas comme faites. Une restauration n’aurait pas leurs photos et fichiers. Fais une sauvegarde maintenant, puis vérifie à nouveau.",
  "{place}, {when}: whole. It opens, all {parts} parts are there, and the {read} read through open too.":
    "{place}, {when} : complète. Elle s’ouvre, les {parts} parties sont là, et les {read} lues en entier s’ouvrent aussi.",
  "{place}, {when}: the backup and all {parts} parts are there, each of its size.":
    "{place}, {when} : la sauvegarde et ses {parts} parties sont là, chacune à sa taille.",
  "Stopped after {done} of {count} parts.":
    "Arrêtée après {done} parties sur {count}.",
  "Checking the parts: {done} of {count}":
    "Vérification des parties : {done} sur {count}",
  "Full check of the folder":
    "Vérification complète du dossier",
  "The full check reads every part in the folder through and compares it with the SHA-256 the backup wrote down for it. It takes a few minutes for many GB, and nothing leaves the phone.":
    "La vérification complète lit en entier chaque partie du dossier et la compare avec le SHA-256 que la sauvegarde a noté pour elle. Pour beaucoup de Go, elle prend quelques minutes, et rien ne quitte le téléphone.",
  "The check after it found a problem: {error}":
    "La vérification qui a suivi a trouvé un problème : {error}",
  "The check after it found {missing} of its {parts} parts missing and {damaged} damaged.":
    "La vérification qui a suivi a trouvé, sur ses {parts} parties, {missing} manquantes et {damaged} endommagées.",
  "Making the backup…": "Sauvegarde en cours…",
  "Gathering chats, contacts, SMS, calls and settings…": "Rassemblement des discussions, contacts, SMS, appels et réglages…",
  "Encrypting and saving…": "Chiffrement et enregistrement…",
  "Encrypting photos, files and voice messages…": "Chiffrement des photos, fichiers et messages vocaux…",
  "Keep Erevos open until it is done: a notice says when.": "Garde Erevos ouvert jusqu’à la fin : une notification te dira quand.",
  "Backup made": "Sauvegarde faite",
  "{name} ({size}) is saved in {folder}.": "{name} ({size}) est enregistré dans {folder}.",
  "Encrypting and sending…": "Chiffrement et envoi…",
  "Sent a backup to {server}: {total}.": "Sauvegarde envoyée à {server} : {total}.",
  "Or to {server}, your server: it gets the backup encrypted, under a random name.": "Ou vers {server}, ton serveur : il reçoit la sauvegarde chiffrée, sous un nom au hasard.",
  "Or to a folder on a server of yours over WebDAV, such as Nextcloud: it gets the backup encrypted, under a random name.": "Ou vers un dossier sur un serveur à toi en WebDAV, comme Nextcloud : il reçoit la sauvegarde chiffrée, sous un nom au hasard.",
  "To a server (WebDAV)": "Vers un serveur (WebDAV)",
  "Sent a backup to {server}, with {n} file beside it: {total} in all.": "Sauvegarde envoyée à {server}, avec {n} fichier à côté : {total} en tout.",
  "Sent a backup to {server}, with {n} files beside it: {total} in all.": "Sauvegarde envoyée à {server}, avec {n} fichiers à côté : {total} en tout.",
  "The backup itself is there, but not of the size it was sent with.": "La sauvegarde elle-même est là, mais pas de la taille avec laquelle elle a été envoyée.",
  "A backup of {total} in all went to {server}.": "Une sauvegarde de {total} en tout est partie vers {server}.",
  "{name} and {n} file beside it, {total} in all, are saved in {folder}.": "{name} et {n} fichier à côté, {total} en tout, sont enregistrés dans {folder}.",
  "{name} and {n} files beside it, {total} in all, are saved in {folder}.": "{name} et {n} fichiers à côté, {total} en tout, sont enregistrés dans {folder}.",
  "A backup sent by hand goes whole each time, with every photo and file: up to about {size} now.":
    "Une sauvegarde envoyée à la main part en entier à chaque fois, avec chaque photo et fichier : jusqu’à environ {size} maintenant.",
  "A backup sent by hand goes whole each time, with every photo and file.":
    "Une sauvegarde envoyée à la main part en entier à chaque fois, avec chaque photo et fichier.",
  "With automatic backups on, only what is new goes each time.":
    "Avec les sauvegardes automatiques activées, seul ce qui est nouveau part à chaque fois.",
  "The server keeps the {n} newest whole.":
    "Le serveur garde en entier les {n} plus récentes.",
  "Automatic backups to a server":
    "Sauvegardes automatiques vers un serveur",
  "Add the WebDAV folder they go to, such as one in your Nextcloud. Then choose their password: from then on Erevos sends one by itself every day, encrypted.":
    "Ajoute le dossier WebDAV où elles iront, par exemple un dossier de ton Nextcloud. Choisis ensuite leur mot de passe : dès lors, Erevos en envoie une de lui-même chaque jour, chiffrée.",
  "Only to {server}":
    "Seulement vers {server}",
  "Made while Erevos is open, and as it goes to the background, once the last one is older than that. A folder on {device} as well keeps one more copy close at hand.":
    "Créée pendant qu’Erevos est ouvert, et quand il passe en arrière-plan, dès que la dernière est plus ancienne que ça. Un dossier sur {device} en plus garde une copie de plus à portée de main.",
  "Automatic backups stop too, as they have no folder on {device}. Those already on the server stay there until you delete them.":
    "Les sauvegardes automatiques s’arrêtent aussi, car elles n’ont pas de dossier sur {device}. Celles déjà sur le serveur y restent jusqu’à ce que tu les supprimes.",
  // Google Drive (lib/google-drive.ts).
  "Not sent to Google Drive. {error}": "Non envoyé à Google Drive. {error}",
  "Sent a backup to Google Drive.": "Sauvegarde envoyée à Google Drive.",
  "Automatic backups will go only to the folder and Google Drive from now on. Those already on the server stay there until you delete them.":
    "Les sauvegardes automatiques iront désormais seulement dans le dossier et vers Google Drive. Celles déjà sur le serveur y restent jusqu’à ce que tu les supprimes.",
  "Automatic backups will go only to Google Drive from now on. Those already on the server stay there until you delete them.":
    "Les sauvegardes automatiques iront désormais seulement vers Google Drive. Celles déjà sur le serveur y restent jusqu’à ce que tu les supprimes.",
  "Automatic backups stop too, as they have no folder on {device}. Those already in your Google Drive stay there until you delete them.":
    "Les sauvegardes automatiques s’arrêtent aussi, car elles n’ont pas de dossier sur {device}. Celles déjà dans ton Google Drive y restent jusqu’à ce que tu les supprimes.",
  "Google takes back Erevos's access to your Google Drive, and Erevos forgets the sign-in here. The backups already there stay until you delete them.":
    "Google reprend à Erevos l’accès à ton Google Drive, et Erevos oublie ici la connexion. Les sauvegardes déjà là-bas y restent jusqu’à ce que tu les supprimes.",
  "Stop sending to Google Drive": "Ne plus envoyer vers Google Drive",
  "Backups no longer go to Google Drive.": "Les sauvegardes ne vont plus vers Google Drive.",
  "Backups no longer go to Google Drive, but Google could not be reached to take back Erevos's access: you can take it back in your Google account's security settings.":
    "Les sauvegardes ne vont plus vers Google Drive, mais Google n’a pas pu être joint pour reprendre à Erevos son accès : tu peux le lui reprendre toi-même dans les paramètres de sécurité de ton compte Google.",
  "There is no Erevos backup in that Google Drive.": "Il n’y a aucune sauvegarde Erevos dans ce Google Drive.",
  "Only to {server} and Google Drive": "Seulement vers {server} et Google Drive",
  "Only to Google Drive": "Seulement vers Google Drive",
  "To Google Drive too": "Aussi vers Google Drive",
  "To Google Drive": "Vers Google Drive",
  "Each automatic backup goes there too, into the folder named Erevos, which keeps the {n} newest.":
    "Chaque sauvegarde automatique y va aussi, dans le dossier nommé Erevos, qui garde les {n} plus récentes.",
  "Automatic backups are off, so none goes there. Turn them on to send one every day.":
    "Les sauvegardes automatiques sont désactivées, donc aucune n’y va. Active-les pour en envoyer une chaque jour.",
  "Turn on automatic backups": "Activer les sauvegardes automatiques",
  "Sign in with Google again": "Se reconnecter avec Google",
  "Each automatic backup can also go to your Google Drive, into a folder named Erevos that Erevos makes there. Google gets random bytes under a random name and cannot open them, but it knows your account, when one comes and how big it is. Nothing goes until you sign in with Google.":
    "Chaque sauvegarde automatique peut aussi aller dans ton Google Drive, dans un dossier nommé Erevos qu’Erevos y crée. Google reçoit des octets aléatoires sous un nom aléatoire et ne peut pas les ouvrir, mais il connaît ton compte, sait quand une arrive et quelle est sa taille. Rien ne part tant que tu ne te connectes pas avec Google.",
  "Sign in with Google": "Se connecter avec Google",
  "Google Drive is checked as a server is.": "Google Drive est vérifié comme un serveur.",
  "Restore from Google Drive": "Restaurer depuis Google Drive",
  "Backups in Google Drive, newest first. Choose one, then type its password.":
    "Sauvegardes dans Google Drive, les plus récentes d’abord. Choisis-en une, puis tape son mot de passe.",
  "Google Drive is not in this build of Erevos.": "Google Drive n’est pas dans cette version d’Erevos.",
  "Google no longer lets Erevos into your Google Drive. Sign in with Google again.":
    "Google ne laisse plus Erevos entrer dans ton Google Drive. Reconnecte-toi avec Google.",
  "Google Drive answered {status}.": "Google Drive a répondu {status}.",
  "Your Google Drive has no room left for it.": "Ton Google Drive n’a plus de place pour elle.",
  "That file is not in your Google Drive any more.": "Ce fichier n’est plus dans ton Google Drive.",
  "This sign-in is not one Erevos started here, or it is more than {minutes} minutes old. Start it again.":
    "Cette connexion n’a pas été lancée ici par Erevos, ou elle date de plus de {minutes} minutes. Recommence.",
  "You did not allow it at Google, so nothing changed.": "Tu ne l’as pas autorisé chez Google, donc rien n’a changé.",
  "Google did not take the sign-in: {error}. Start it again.": "Google n’a pas accepté la connexion : {error}. Recommence.",
  "Erevos was not allowed to keep files in your Google Drive. Sign in again and allow it.":
    "Erevos n’a pas eu le droit de garder des fichiers dans ton Google Drive. Reconnecte-toi et autorise-le.",
  "Automatic backups went only to Google Drive, and the Erevos from F-Droid sends none there, so none goes anywhere now. Choose a folder on {device}, or add a server, and they go on there.":
    "Les sauvegardes automatiques allaient seulement vers Google Drive, et l’Erevos de F-Droid n’en envoie aucune là-bas : aucune ne va donc nulle part maintenant. Choisis un dossier sur {device}, ou ajoute un serveur, et elles continuent là.",
  "No longer sent to Google Drive":
    "Plus envoyées vers Google Drive",
  "The Erevos from F-Droid keeps to services anyone may run, so it sends no backups to Google Drive. Those already there stay until you delete them. Stop sending also takes back, at Google, Erevos's access to your Google Drive.":
    "L’Erevos de F-Droid s’en tient aux services que chacun peut faire tourner, il n’envoie donc aucune sauvegarde vers Google Drive. Celles déjà là-bas y restent jusqu’à ce que tu les supprimes. « Ne plus envoyer » reprend aussi, chez Google, l’accès d’Erevos à ton Google Drive.",
  "The server stopped waiting: the connection was too slow (408). Send again on a faster connection.":
    "Le serveur a cessé d’attendre : la connexion était trop lente (408). Renvoie-le avec une connexion plus rapide.",
  "The server keeps a file there, or the folder, locked (423), as a server may for up to an hour after it cut an upload off. Try again later, on a fast connection.":
    "Le serveur garde un fichier là-bas, ou le dossier, verrouillé (423), comme un serveur peut le faire jusqu’à une heure après avoir coupé un envoi. Réessaie plus tard, avec une connexion rapide.",
  "Backup progress": "Progression des sauvegardes",
  "Restoring the backup…":
    "Restauration en cours…",
  "Putting back photos, files and voice messages…":
    "Remise en place des photos, fichiers et messages vocaux…",
  "Putting back chats, contacts and settings…":
    "Remise en place des discussions, contacts et réglages…",
  "Keep Erevos open until it is done: then it opens again as the backup has it.":
    "Garde Erevos ouvert jusqu’à la fin : il se rouvre ensuite tel que la sauvegarde l’a.",
  "The last confirmed backup":
    "La dernière sauvegarde confirmée",
  "Automatic backups are off, so Erevos has none to confirm. Turn them on under Automatic backups, below.":
    "Les sauvegardes automatiques sont désactivées : Erevos n’en a donc aucune à confirmer. Active-les plus bas, sous « Sauvegardes automatiques ».",
  "{when}, in {place}.":
    "{when}, dans {place}.",
  "None yet: the first is made while Erevos is open.":
    "Aucune pour l’instant : la première se fait pendant qu’Erevos est ouvert.",
  "It is older than automatic backups should leave it. Keep Erevos open for a moment, or press Back up now.":
    "Elle est plus ancienne que ne devraient le permettre les sauvegardes automatiques. Laisse Erevos ouvert un moment, ou appuie sur « Sauvegarder maintenant ».",
  "It holds every space, with its chats, photos and files, and the phone’s SMS and calls.":
    "Elle contient chaque espace, avec ses discussions, ses photos et ses fichiers, ainsi que les SMS et les appels du téléphone.",
  "It holds every space, with its chats, photos and files, and the phone’s SMS.":
    "Elle contient chaque espace, avec ses discussions, ses photos et ses fichiers, ainsi que les SMS du téléphone.",
  "It holds every space, with its chats, photos and files, and the phone’s calls.":
    "Elle contient chaque espace, avec ses discussions, ses photos et ses fichiers, ainsi que les appels du téléphone.",
  "It holds every space, with its chats, photos and files.":
    "Elle contient chaque espace, avec ses discussions, ses photos et ses fichiers.",
  "Restore test, {when}: the password is right, and the newest backup opens in every place it goes to.":
    "Test de restauration, {when} : le mot de passe est le bon, et la sauvegarde la plus récente s’ouvre à chaque endroit où elle va.",
  "Restore test, {when}: the password is right, but a backup has a problem. See Check the backups, below.":
    "Test de restauration, {when} : le mot de passe est le bon, mais une sauvegarde a un problème. Vois « Vérifier les sauvegardes », plus bas.",
  "Restore test":
    "Test de restauration",
  "Type the password of automatic backups, as a restore would ask for it. Erevos checks it is the right one, then reads the newest backup back from each place and opens it. Nothing Erevos keeps here changes.":
    "Saisis le mot de passe des sauvegardes automatiques, comme une restauration le demanderait. Erevos vérifie que c’est le bon, puis relit la sauvegarde la plus récente à chaque endroit et l’ouvre. Rien de ce qu’Erevos garde ici ne change.",
  "Test":
    "Tester",
  "Every space, with its contacts, chats and hidden chats, as they were when the backup was made.":
    "Chaque espace, avec ses contacts, ses discussions et ses discussions masquées, tels qu’ils étaient quand la sauvegarde a été faite.",
  "Every space, with its contacts, chats, photos, files and hidden chats, as they were when the backup was made.":
    "Chaque espace, avec ses contacts, ses discussions, ses photos, ses fichiers et ses discussions masquées, tels qu’ils étaient quand la sauvegarde a été faite.",
  "Your settings, such as the language and the notices.":
    "Tes réglages, comme la langue et les notifications.",
  "What was written or received after the backup was made.":
    "Ce qui a été écrit ou reçu après la sauvegarde.",
  "The phone’s SMS.":
    "Les SMS du téléphone.",
  "The phone’s calls and blocked numbers.":
    "Les appels du téléphone et les numéros bloqués.",
  "Nostr, if the backup has it: its key and its chats.":
    "Nostr, si la sauvegarde l’a : sa clé et ses discussions.",
  "XMPP, if the backup has it: the account, its contacts and its chats.":
    "XMPP, si la sauvegarde l’a : le compte, ses contacts et ses discussions.",
  "Chats that went on after the backup start a new encrypted conversation by themselves. A contact whose Erevos is older may have to send you their contact link again.":
    "Les discussions qui ont continué après la sauvegarde démarrent d’elles-mêmes une nouvelle conversation chiffrée. Un contact dont l’Erevos est plus ancien devra peut-être t’envoyer de nouveau son lien de contact.",
  "A group that moved on much since then: ask to be added again.":
    "Un groupe qui a beaucoup avancé depuis : demande à y être ajouté de nouveau.",
  "Matrix, if the backup has it: the space signs in again, as a new device. Its Security Key opens the messages from before.":
    "Matrix, si la sauvegarde l’a : l’espace se reconnecte, comme un nouvel appareil. Sa clé de sécurité ouvre les messages d’avant.",
  "XMPP, if the backup has it: it goes on as a new device, and every encrypted conversation begins again.":
    "XMPP, si la sauvegarde l’a : il continue comme un nouvel appareil, et chaque conversation chiffrée recommence.",
  "Automatic backups, on another phone: choose their folder again under Backups.":
    "Les sauvegardes automatiques, sur un autre téléphone : choisis de nouveau leur dossier dans « Sauvegardes ».",
  "The backup’s photos, files and voice messages: you chose to restore without them.":
    "Les photos, fichiers et messages vocaux de la sauvegarde : tu as choisi de restaurer sans eux.",
  "The SMS in the backup: Erevos is not the SMS app.":
    "Les SMS de la sauvegarde : Erevos n’est pas l’appli de SMS.",
  "The calls in the backup: Erevos is not the phone app.":
    "Les appels de la sauvegarde : Erevos n’est pas l’appli de téléphone.",
  "XMPP, if the backup has it: messages encrypted to the old device after the backup.":
    "XMPP, si la sauvegarde l’a : les messages chiffrés pour l’ancien appareil après la sauvegarde.",
  "What comes back":
    "Ce qui revient",
  "What starts or connects again":
    "Ce qui recommence ou se reconnecte",
  "What does not come back":
    "Ce qui ne revient pas",
  // The card at the top of Backups (#143).
  "Fewer choices": "Moins de choix",
  "More choices: other places, room taken": "Plus de choix : autres lieux, place prise",
  "Read back since it was made: it opens, and its parts are there.": "Relue depuis sa création : elle s’ouvre, et ses parties sont là.",
  "Not read back since it was made, so not yet known to open. Back up and check now reads it back.": "Pas relue depuis sa création, donc pas encore sûre de s’ouvrir. « Sauvegarder et vérifier maintenant » la relit.",
  "Its password has not been tried on it here yet: Restore test does that, as a restore would.": "Son mot de passe n’a pas encore été essayé ici : le test de restauration le fait, comme le ferait une restauration.",
  "Back up and check now": "Sauvegarder et vérifier maintenant",
  "Less than a minute left": "Moins d'une minute restante",
  "About {n} minute left": "Environ {n} minute restante",
  "About {n} minutes left": "Environ {n} minutes restantes",
  "The server’s settings changed while the backup was going there. The next one goes with the new ones.":
    "Les réglages du serveur ont changé pendant l’envoi de la sauvegarde. La prochaine partira avec les nouveaux.",
  "Some of what Erevos keeps cannot be read, so no automatic backup is made now. The backups made before stay as they are.":
    "Une partie de ce qu’Erevos conserve est illisible, aucune sauvegarde automatique n’est donc faite pour l’instant. Les sauvegardes faites avant restent telles quelles.",
  "Some of what Erevos keeps cannot be read":
    "Une partie de ce qu’Erevos conserve est illisible",
  "A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. Restore a backup: one tap opens Backups. Or start that part empty; the damaged file is set aside, not deleted.":
    "Un fichier d’Erevos est endommagé, cette partie apparaît donc vide et rien de nouveau n’y est conservé. Restaure une sauvegarde : un appui ouvre Sauvegardes. Ou repars de zéro pour cette partie ; le fichier endommagé est mis de côté, pas supprimé.",
  "A file of Erevos is damaged, so that part shows empty and nothing new is kept in it. You can start that part empty; the damaged file is set aside, not deleted.":
    "Un fichier d’Erevos est endommagé, cette partie apparaît donc vide et rien de nouveau n’y est conservé. Tu peux repartir de zéro pour cette partie ; le fichier endommagé est mis de côté, pas supprimé.",
  "Start it empty":
    "Repartir de zéro",
  "Tap again to start it empty":
    "Appuie encore pour repartir de zéro",
  "Pieces given to friends":
    "Morceaux donnés à des amis",
  "You gave friends pieces of the backup password you have now. With a new password those pieces open none of the backups made from now on. Set it, then give new pieces under Give pieces to friends.":
    "Tu as donné à des amis des morceaux du mot de passe de sauvegarde actuel. Avec un nouveau mot de passe, ces morceaux n’ouvrent aucune des sauvegardes faites désormais. Définis-le, puis donne de nouveaux morceaux dans « Donner des morceaux à des amis ».",
  "Linked computers and browsers: on each, open Linked devices and tap Link again.":
    "Ordinateurs et navigateurs associés : sur chacun, ouvre Appareils associés et appuie sur Associer à nouveau.",
  "The backup itself is larger than {size} MB, which is more than comes back from a server. Make it into a folder instead, or keep fewer messages.":
    "La sauvegarde elle-même dépasse {size} Mo, plus que ce qui revient d’un serveur. Fais-la plutôt dans un dossier, ou garde moins de messages.",
  "The Collection you keep out of backups: its photos and files on this phone are deleted, and no backup holds them. Copy them elsewhere first.":
    "La Collection que tu gardes hors des sauvegardes : ses photos et fichiers sur ce téléphone sont supprimés, et aucune sauvegarde ne les contient. Copie-les d’abord ailleurs.",
  "A group you made yourself, if it moved on since the backup: its members no longer see what you write there. Make it again and add them.":
    "Un groupe que tu as créé, s’il a avancé depuis la sauvegarde : ses membres ne voient plus ce que tu y écris. Recrée-le et ajoute-les.",
  "The server did not answer in time, so Erevos stopped waiting for it.":
    "Le serveur n’a pas répondu à temps, Erevos a donc cessé de l’attendre.",
  "It stopped for the restore, and goes again next time.":
    "Elle s’est arrêtée pour la restauration, et reprendra la prochaine fois.",
  "Waiting for the automatic backup under way to stop…":
    "En attente de l’arrêt de la sauvegarde automatique en cours…",
  "There is one, but this device’s clock was ahead when it was made, so when is not known.":
    "Il y en a une, mais l’horloge de cet appareil avançait quand elle a été faite, on ne sait donc pas quand.",
  "Erevos makes a new one by itself. Keep it open for a moment, or press Back up now.":
    "Erevos en fait une nouvelle tout seul. Laisse-le ouvert un moment, ou appuie sur « Sauvegarder maintenant ».",
};
