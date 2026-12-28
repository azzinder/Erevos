// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A voice message in words (lib/speech.ts, components/speech-sheet.tsx) in Greek (i18n/el/index.ts).
export const speechText: Record<string, string> = {
  "In words": "Σε λέξεις",
  "Voice message in words": "Φωνητικό μήνυμα σε λέξεις",
  "To write out voice messages, Erevos needs a speech model ({size} MB), once. It is downloaded from {host}, which sees your IP address, as for any download. Then everything is done on this phone: the sound and its words never leave it.": "Για να γράφει τα φωνητικά μηνύματα, το Erevos χρειάζεται ένα μοντέλο ομιλίας ({size} MB), μία φορά. Κατεβαίνει από το {host}, που βλέπει τη διεύθυνση IP σου, όπως σε κάθε λήψη. Μετά όλα γίνονται σε αυτό το τηλέφωνο: ο ήχος και οι λέξεις του δεν φεύγουν ποτέ από αυτό.",
  "It hears about a hundred languages, Greek among them, and finds the one spoken. Best over Wi-Fi.": "Ακούει περίπου εκατό γλώσσες, ανάμεσά τους και τα ελληνικά, και βρίσκει αυτή που μιλιέται. Καλύτερα μέσω Wi-Fi.",
  "Download ({size} MB)": "Λήψη ({size} MB)",
  "Downloading the speech model: {got} of {size} MB": "Λήψη του μοντέλου ομιλίας: {got} από {size} MB",
  "Writing it out…": "Γράφεται…",
  "No words were heard.": "Δεν ακούστηκαν λέξεις.",
  "Written out on this phone, so it may have mistakes. It is not kept.": "Γράφτηκε σε αυτό το τηλέφωνο, οπότε μπορεί να έχει λάθη. Δεν κρατιέται.",
  "Copied": "Αντιγράφηκε",
  "Not downloaded. {error}": "Δεν κατέβηκε. {error}",
  "Delete the speech model": "Διαγραφή του μοντέλου ομιλίας",
  "Voice messages cannot be written out until it is downloaded again ({size} MB).": "Τα φωνητικά μηνύματα δεν θα γράφονται σε λέξεις μέχρι να κατέβει ξανά ({size} MB).",
  "The download stopped each time it was tried, as the connection brought nothing for a while. Try again later, or on another network.": "Η λήψη σταμάτησε κάθε φορά που δοκιμάστηκε, καθώς η σύνδεση δεν έφερνε τίποτα για λίγο. Δοκίμασε ξανά αργότερα ή σε άλλο δίκτυο.",
  "This Erevos cannot write out voice messages.": "Αυτό το Erevos δεν μπορεί να γράψει φωνητικά μηνύματα σε λέξεις.",
  "The speech model is not on this phone.": "Το μοντέλο ομιλίας δεν είναι σε αυτό το τηλέφωνο.",
  "Android could not read the sound of this voice message.": "Το Android δεν μπόρεσε να διαβάσει τον ήχο αυτού του φωνητικού μηνύματος.",
  "The speech model on this phone is not the one expected, so it was deleted. Download it again.": "Το μοντέλο ομιλίας σε αυτό το τηλέφωνο δεν είναι το αναμενόμενο, οπότε διαγράφηκε. Κατέβασέ το ξανά.",
  "Language spoken: {name}": "Γλώσσα που μιλιέται: {name}",
  "Automatic finds the language by itself, and may take it for another, above all when little is said. Then choose it here. It needs no other download.": "Με το Αυτόματα βρίσκεται μόνη της η γλώσσα, και μπορεί να μπερδευτεί με άλλη, κυρίως όταν ειπώθηκαν λίγα. Τότε διάλεξέ την εδώ. Δεν χρειάζεται άλλη λήψη.",
  "No language by this name.": "Δεν υπάρχει γλώσσα με αυτό το όνομα.",
  "Speak to write": "Μίλα για να γράψεις",
  "To write what you say, Erevos needs a speech model ({size} MB), once. It is downloaded from {host}, which sees your IP address, as for any download. Then everything is done on this phone: your voice and its words never leave it.": "Για να γράφει ό,τι λες, το Erevos χρειάζεται ένα μοντέλο ομιλίας ({size} MB), μία φορά. Κατεβαίνει από το {host}, που βλέπει τη διεύθυνση IP σου, όπως σε κάθε λήψη. Μετά όλα γίνονται σε αυτό το τηλέφωνο: η φωνή σου και οι λέξεις της δεν φεύγουν ποτέ από αυτό.",
  "Listening… {time}": "Ακούω… {time}",
  "Speak, then tap Done: the words go into the field, to change before you send them. Written out on this phone, so it may have mistakes.": "Μίλα και μετά πάτα Τέλος: οι λέξεις μπαίνουν στο πεδίο, για να τις αλλάξεις πριν τις στείλεις. Γράφονται σε αυτό το τηλέφωνο, οπότε μπορεί να έχουν λάθη.",
  "Erevos may not use the microphone. Allow it in the phone settings to speak into the field.": "Το Erevos δεν έχει άδεια για το μικρόφωνο. Επίτρεψέ το στις ρυθμίσεις του τηλεφώνου για να μιλάς στο πεδίο.",
  "A long one takes a while, up to a minute or two, as the phone writes it out by itself.": "Ένα μεγάλο θέλει χρόνο, έως ένα με δύο λεπτά, γιατί το γράφει το ίδιο το τηλέφωνο.",
  "What the microphone does": "Τι κάνει το μικρόφωνο",
  "Hold the microphone to record, and let go to send.": "Κράτα πατημένο το μικρόφωνο για ηχογράφηση, και άφησε για αποστολή.",
  "Hold the microphone, and the words go into the field.": "Κράτα πατημένο το μικρόφωνο, και οι λέξεις μπαίνουν στο πεδίο.",
  "Hold to speak, and the words go into the field. Tap to choose a voice message instead.": "Κράτα πατημένο για να μιλήσεις, και οι λέξεις μπαίνουν στο πεδίο. Πάτα για να διαλέξεις φωνητικό μήνυμα.",
  "Hold to record, and let go to send. Tap to choose speaking to write instead.": "Κράτα πατημένο για ηχογράφηση, και άφησε για αποστολή. Πάτα για να διαλέξεις «Μίλα για να γράψεις».",
};
