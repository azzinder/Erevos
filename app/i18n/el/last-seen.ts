// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Greek of "last seen" (lib/last-seen.ts): the chat's header and details (app/chat.tsx), and its
// part of Settings → Privacy and security (app/security.tsx, lib/settings.ts) (i18n/el/index.ts).
export const lastSeen: Record<string, string> = {
  'last seen today at {time}': 'τελευταία φορά σήμερα {time}',
  'last seen yesterday at {time}': 'τελευταία φορά χθες {time}',
  'last seen {date} at {time}': 'τελευταία φορά {date} {time}',
  'Last seen': 'Τελευταία φορά ενεργός',
  'Who sees when you last had Erevos open: off in a new space, until you turn it on': 'Ποιος βλέπει πότε άνοιξες τελευταία το Erevos: κλειστό σε νέο χώρο, μέχρι να το ανοίξεις',
  'Your contacts see the exact time you last had Erevos open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. In all chats of this space; hidden chats have their own switch.':
    'Οι επαφές σου βλέπουν την ακριβή ώρα που είχες τελευταία φορά ανοικτό το Erevos, κι εσύ τη δική τους. Πηγαίνει κρυπτογραφημένο από άκρη σε άκρη μόνο σε αυτές, ποτέ στον server. Σε όλες τις συνομιλίες αυτού του χώρου· οι κρυφές συνομιλίες έχουν δικό τους διακόπτη.',
  'Your contacts here see the exact time you last had these hidden chats open, and you see theirs. It goes end-to-end encrypted to them only, never to the server. Only in these hidden chats, with a time of their own: the space’s chats have their own switch.':
    'Οι επαφές σου εδώ βλέπουν την ακριβή ώρα που είχες τελευταία φορά ανοικτές αυτές τις κρυφές συνομιλίες, κι εσύ τη δική τους. Πηγαίνει κρυπτογραφημένο από άκρη σε άκρη μόνο σε αυτές, ποτέ στον server. Μόνο σε αυτές τις κρυφές συνομιλίες, με δική τους ώρα: οι συνομιλίες του χώρου έχουν δικό τους διακόπτη.',
  'No one here sees when you last had these hidden chats open, and you see no one’s here either. Those who saw it lose it with your next message.':
    'Κανείς εδώ δεν βλέπει πότε είχες τελευταία φορά ανοικτές αυτές τις κρυφές συνομιλίες, και δεν βλέπεις ούτε εσύ κανενός εδώ. Όσοι το είχαν δει το χάνουν με το επόμενο μήνυμά σου.',
  'No one sees when you last had Erevos open, and you see no one’s either. Those who saw it lose it with your next message.':
    'Κανείς δεν βλέπει πότε είχες τελευταία φορά ανοικτό το Erevos, και δεν βλέπεις ούτε εσύ κανενός. Όσοι το είχαν δει το χάνουν με το επόμενο μήνυμά σου.',
  'On: your contacts see the exact time you last had Erevos open, and you see theirs.':
    'Ανοικτό: οι επαφές σου βλέπουν την ακριβή ώρα που είχες τελευταία φορά ανοικτό το Erevos, κι εσύ τη δική τους.',
  'Off: no one sees when you last had Erevos open, and you see no one’s either.':
    'Κλειστό: κανείς δεν βλέπει πότε είχες τελευταία φορά ανοικτό το Erevos, και δεν βλέπεις ούτε εσύ κανενός.',
  'It goes end-to-end encrypted, inside what goes to your contacts anyway, never to the server. Only for the chats of this space: hidden chats have their own switch, in a chat’s details there. Whether you are online now has its own switch in each chat: Appear offline.':
    'Πηγαίνει κρυπτογραφημένο από άκρη σε άκρη, μέσα σε ό,τι στέλνεται έτσι κι αλλιώς στις επαφές σου, ποτέ στον server. Μόνο για τις συνομιλίες αυτού του χώρου: οι κρυφές συνομιλίες έχουν δικό τους διακόπτη, στις λεπτομέρειες μιας συνομιλίας εκεί. Το αν είσαι συνδεδεμένος τώρα έχει δικό του διακόπτη σε κάθε συνομιλία: Εμφάνιση εκτός σύνδεσης.',
  // Matrix and XMPP contacts online, as their servers say (lib/net-presence.ts), and our own on Matrix (components/say-typing.tsx).
  "Away":
    "Λείπει",
  "Do not disturb":
    "Μην ενοχλείτε",
  "Say when I am online":
    "Να λέει όταν είμαι συνδεδεμένος",
  "The others see when you are online, and when you last were. It goes through the {server} server not encrypted, so the server learns it too.":
    "Οι άλλοι βλέπουν πότε είσαι συνδεδεμένος, και πότε ήσουν τελευταία φορά. Περνά από τον server του {server} χωρίς κρυπτογράφηση, οπότε το μαθαίνει και ο server.",
  "The others do not see when you are online. You still see it of those whose server says it.":
    "Οι άλλοι δεν βλέπουν πότε είσαι συνδεδεμένος. Εσύ το βλέπεις ακόμα για όσους το λέει ο server τους.",
  "Say when I open and close Erevos":
    "Να λέει πότε ανοίγω και κλείνω το Erevos",
  "As Erevos opens, the contacts you talked with in the last 30 days, who show their own time too, are told so at once, each after a random wait of up to a minute, at most every 15 minutes. As it closes, those told while it was open, and those whose wait had not ended yet, are told when it closed. The server sees that something goes to them then, so it can tell when you open and close Erevos.":
    "Μόλις ανοίγει το Erevos, οι επαφές με τις οποίες μίλησες τις τελευταίες 30 μέρες, και που δείχνουν κι αυτές τη δική τους ώρα, το μαθαίνουν αμέσως, η καθεμία μετά από τυχαία αναμονή έως ένα λεπτό, το πολύ κάθε 15 λεπτά. Μόλις κλείνει, όσες το έμαθαν όσο ήταν ανοιχτό, και όσες περίμεναν ακόμη να το μάθουν, μαθαίνουν πότε έκλεισε. Ο server βλέπει ότι κάτι πηγαίνει σε αυτές εκείνη τη στιγμή, οπότε μπορεί να καταλάβει πότε ανοίγεις και κλείνεις το Erevos.",
  "Your time goes only with what goes to your contacts anyway: a message, a mark that theirs came or was read, or an answer while they have your chat open. The server learns nothing new.":
    "Η ώρα σου πηγαίνει μόνο μαζί με ό,τι πηγαίνει έτσι κι αλλιώς στις επαφές σου: ένα μήνυμα, μια ένδειξη ότι τα δικά τους ήρθαν ή διαβάστηκαν, ή μια απάντηση όσο έχουν ανοιχτή τη συνομιλία σας. Ο server δεν μαθαίνει τίποτα νέο.",
  "Contacts who show online see “typing…” while you write to them, in their chat and in groups. In SPEED it goes straight from your phone to theirs once a link between them is open, so the server never sees when you write, and each phone sees the other’s internet address, as in a call. Otherwise it goes end-to-end encrypted through the server. In all chats and groups of this space.":
    "Οι επαφές που φαίνονται συνδεδεμένες βλέπουν «γράφει…» όσο τους γράφεις, στη συνομιλία σας και στις ομάδες. Στο SPEED πηγαίνει κατευθείαν από το τηλέφωνό σου στο δικό τους μόλις ανοίξει μια σύνδεση ανάμεσά τους, οπότε ο server δεν βλέπει ποτέ πότε γράφεις, και κάθε τηλέφωνο βλέπει τη διεύθυνση internet του άλλου, όπως σε μια κλήση. Αλλιώς πηγαίνει κρυπτογραφημένα από άκρη σε άκρη μέσω του server. Σε όλες τις συνομιλίες και τις ομάδες αυτού του χώρου.",
  "No one sees when you write, in the chats and groups of this space. You still see when they write.":
    "Κανείς δεν βλέπει πότε γράφεις, στις συνομιλίες και τις ομάδες αυτού του χώρου. Εσύ βλέπεις ακόμα πότε γράφουν οι άλλοι.",
  // Whether a contact's phone takes this chat's messages (#227, lib/phone-takes.ts, components/phone-takes.tsx).
  "today at {time}":
    "σήμερα {time}",
  "yesterday at {time}":
    "χθες {time}",
  "{date} at {time}":
    "{date} {time}",
  "Yes · took a message {when} with Erevos closed":
    "Ναι · πήρε μήνυμα {when} με κλειστό το Erevos",
  "Not since {when}":
    "Όχι από {when}",
  "Does not show":
    "Δεν φαίνεται",
  "Nothing seen yet":
    "Δεν έχει φανεί ακόμα",
  "No sign from it since {when}. See why.":
    "Κανένα σημάδι του από {when}. Δες γιατί.",
  "No sign from it yet. See why.":
    "Κανένα σημάδι του ακόμα. Δες γιατί.",
  "Tap to see why.":
    "Πάτησε για να δεις γιατί.",
  "Their phone does not seem to have taken them yet":
    "Το κινητό τους δεν φαίνεται να τα πήρε ακόμα",
  "Why have they not arrived yet?":
    "Γιατί δεν έφτασαν ακόμα;",
  "This is what your phone knows. The server was not asked, and nothing was sent to your contact.":
    "Αυτά ξέρει το κινητό σου. Ο server δεν ρωτήθηκε, και στην επαφή σου δεν στάλθηκε τίποτα.",
  "No word yet that your messages came":
    "Καμία ένδειξη ακόμα ότι έφτασαν τα μηνύματά σου",
  "The server has had them since {when}, encrypted, and keeps them until their phone takes them. A phone that appears offline takes them without saying so.":
    "Ο server τα έχει από {when}, κρυπτογραφημένα, και τα κρατά μέχρι να τα πάρει το κινητό τους. Ένα κινητό που εμφανίζεται εκτός σύνδεσης τα παίρνει χωρίς να το λέει.",
  "Last sign from their phone: {when}":
    "Τελευταίο σημάδι από το κινητό τους: {when}",
  "Their phone has given no sign yet":
    "Το κινητό τους δεν έδωσε ακόμα κανένα σημάδι",
  "Their Erevos was last open {when}.":
    "Το Erevos τους ήταν τελευταία φορά ανοιχτό {when}.",
  "In the background it has taken messages before":
    "Στο παρασκήνιο έχει πάρει μηνύματα παλιότερα",
  "It last took one with Erevos closed {when}.":
    "Τελευταία φορά πήρε μήνυμα με κλειστό το Erevos {when}.",
  "In the background it does not seem to take messages":
    "Στο παρασκήνιο δεν φαίνεται να παίρνει μηνύματα",
  "It has not been seen taking a message with Erevos closed yet.":
    "Δεν έχει φανεί ακόμα να παίρνει μήνυμα με κλειστό το Erevos.",
  "Whether it takes messages in the background does not show":
    "Δεν φαίνεται αν παίρνει μηνύματα στο παρασκήνιο",
  "One of you has Last seen off, or they appear offline. It stays hidden.":
    "Ένας από τους δύο έχει κλειστό το «Τελευταία φορά ενεργός», ή η επαφή εμφανίζεται εκτός σύνδεσης. Μένει κρυφό.",
  "Usually it is one of these: the phone is off or has no internet, Android stopped Erevos in the background, or they chose to appear offline, and then their phone does not say that messages came. They arrive as soon as it connects.":
    "Συνήθως είναι ένα από αυτά: το κινητό είναι κλειστό ή χωρίς internet, το Android σταμάτησε το Erevos στο παρασκήνιο, ή η επαφή διάλεξε να εμφανίζεται εκτός σύνδεσης, και τότε το κινητό της δεν λέει ότι ήρθαν μηνύματα. Φτάνουν μόλις συνδεθεί.",
  "On their phone this is set under Settings → Notifications → In the background.":
    "Στο κινητό τους αυτό ρυθμίζεται στις Ρυθμίσεις → Ειδοποιήσεις → Στο παρασκήνιο.",
  "Takes messages in the background":
    "Λαμβάνει στο παρασκήνιο",
  "Your phone works this out by itself, from the marks that messages came, which come anyway. Nothing new is sent, to them or to the server. It shows only while both of you have Last seen on.":
    "Το κινητό σου το βγάζει μόνο του, από τις ενδείξεις ότι ήρθαν τα μηνύματα, που έρχονται έτσι κι αλλιώς. Τίποτα νέο δεν στέλνεται, ούτε στην επαφή ούτε στον server. Φαίνεται μόνο όσο έχετε και οι δύο ανοικτό το «Τελευταία φορά ενεργός».",
  "Their phone":
    "Το κινητό τους",
  "Delivery check code":
    "Κωδικός ελέγχου παράδοσης",
  "If your messages reach the server but come late, give this code to whoever runs the server: they see how this chat’s messages wait there and when their phone last asked, even if they hide when they were last seen, never what you wrote. They will know the code came from you.":
    "Αν τα μηνύματά σου φτάνουν στον server αλλά αργούν να έρθουν, δώσε αυτόν τον κωδικό σε όποιον έχει τον server: βλέπει πώς περιμένουν εκεί τα μηνύματα αυτής της συνομιλίας και πότε ρώτησε τελευταία το κινητό της επαφής, ακόμα κι αν κρύβει πότε ήταν τελευταία συνδεδεμένη, ποτέ τι έγραψες. Θα ξέρει ότι τον κωδικό τον έδωσες εσύ.",
};
