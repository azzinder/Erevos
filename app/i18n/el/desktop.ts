// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Τα ελληνικά του Erevos στον υπολογιστή, που μένει ανοιχτό με το παράθυρο κλειστό (lib/desktop.ts,
// components/desktop-background.tsx, Ρυθμίσεις → Ειδοποιήσεις → Στο παρασκήνιο) (i18n/el/index.ts).
export const desktop: Record<string, string> = {
  'Quit Erevos': 'Έξοδος από το Erevos',
  'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its icon in the system tray.':
    'Το Erevos συνεχίζει να τρέχει με το παράθυρό του κλειστό: τα μηνύματα έρχονται και οι κλήσεις χτυπούν. Για έξοδο, χρησιμοποίησε το εικονίδιό του στη γραμμή συστήματος.',
  'Erevos keeps running with its window closed: messages come and calls ring. Quit it from its menu.':
    'Το Erevos συνεχίζει να τρέχει με το παράθυρό του κλειστό: τα μηνύματα έρχονται και οι κλήσεις χτυπούν. Για έξοδο, χρησιμοποίησε το μενού του.',
  '{n} new message': '{n} νέο μήνυμα',
  '{n} new messages': '{n} νέα μηνύματα',
  'Keep running when closed': 'Να τρέχει όταν κλείσει',
  'Quit when closed': 'Έξοδος όταν κλείσει',
  'When you close its window, Erevos keeps running in the system tray: it waits at the server, a call rings and brings the window back, and a notification says how many messages are not read, never who or what. Open it again from its icon there, or by starting Erevos, and quit it from that icon\'s menu. Where the desktop shows no tray, as GNOME without an extension for it, starting Erevos again brings the window back.':
    'Όταν κλείνεις το παράθυρό του, το Erevos συνεχίζει να τρέχει στη γραμμή συστήματος: περιμένει στον server, μια κλήση χτυπά και φέρνει πίσω το παράθυρο, και μια ειδοποίηση λέει πόσα μηνύματα δεν έχουν διαβαστεί, ποτέ ποιος ή τι. Το ανοίγεις ξανά από το εικονίδιό του εκεί, ή ξεκινώντας το Erevos, και βγαίνεις από το μενού αυτού του εικονιδίου. Όπου η επιφάνεια εργασίας δεν δείχνει γραμμή συστήματος, όπως το GNOME χωρίς επέκταση γι’ αυτό, το παράθυρο ξαναβγαίνει όταν ξεκινάς ξανά το Erevos.',
  'When you close its window, Erevos keeps running in the Dock: it waits at the server, a call rings and brings the window back, and a notification says how many messages are not read, never who or what. Click its icon in the Dock to open it again, and quit it from its menu.':
    'Όταν κλείνεις το παράθυρό του, το Erevos συνεχίζει να τρέχει στο Dock: περιμένει στον server, μια κλήση χτυπά και φέρνει πίσω το παράθυρο, και μια ειδοποίηση λέει πόσα μηνύματα δεν έχουν διαβαστεί, ποτέ ποιος ή τι. Πάτα το εικονίδιό του στο Dock για να το ανοίξεις ξανά, και βγες από το μενού του.',
  'Closing its window quits Erevos: messages wait at the server until you open it again, and a call that came meanwhile shows as missed.':
    'Όταν κλείνεις το παράθυρό του, το Erevos τερματίζεται: τα μηνύματα περιμένουν στον server ώσπου να το ανοίξεις ξανά, και μια κλήση που ήρθε στο μεταξύ φαίνεται ως αναπάντητη.',
  "Erevos {version} has no zip for the stick. Take the files by hand: User guide → Updates.": "Το Erevos {version} δεν έχει zip για το stick. Πάρε τα αρχεία με το χέρι: Οδηγός → Ενημερώσεις.",
  "The name of the folder on the stick holds a sign (% ^ & ! \" < > |) that stops Windows from putting the update in place. Rename the folder, or take the zip by hand: User guide → Updates.": "Το όνομα του φακέλου στο stick έχει ένα σύμβολο (% ^ & ! \" < > |) που εμποδίζει τα Windows να βάλουν την ενημέρωση στη θέση της. Μετονόμασε τον φάκελο ή πάρε το zip με το χέρι: Οδηγός → Ενημερώσεις.",
  "The stick could not be updated. Try again later.": "Το stick δεν ενημερώθηκε. Δοκίμασε ξανά αργότερα.",
  "The update of the stick was stopped. Nothing was changed.": "Η ενημέρωση του stick σταμάτησε. Δεν άλλαξε τίποτα.",
  "The update of the stick stopped: {error}. Nothing was changed: try again.": "Η ενημέρωση του stick σταμάτησε: {error}. Δεν άλλαξε τίποτα: δοκίμασε ξανά.",
  "Update the stick": "Ενημέρωση του stick",
  "Erevos {version} is downloaded and checked against the release key. Erevos now closes, puts it in place for Windows and Linux together and opens again: the data folder, with your chats, is not touched.": "Το Erevos {version} κατέβηκε και ελέγχθηκε με το κλειδί της έκδοσης. Το Erevos τώρα κλείνει, το βάζει στη θέση του για Windows και Linux μαζί και ξανανοίγει: ο φάκελος data, με τις συνομιλίες σου, δεν αγγίζεται.",
  "Restart now": "Επανεκκίνηση τώρα",
  "It downloads onto the stick, only once the release key has signed it, for Windows and Linux together; then Erevos opens again as the new version.": "Κατεβαίνει στο stick, μόνο αφού το υπογράψει το κλειδί της έκδοσης, για Windows και Linux μαζί· μετά το Erevos ξανανοίγει ως η νέα έκδοση.",
  "Unpacking onto the stick…": "Αποσυμπίεση στο stick…",
};
