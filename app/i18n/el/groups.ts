// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Greek of photos, files and voice messages in group chats (i18n/el/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Ένα φωνητικό μήνυμα δεν ήρθε. {error}',
  'A file goes as it is, up to 100 MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Ένα αρχείο πηγαίνει όπως είναι, έως 100 MB, με ό,τι γράφει μέσα του. Ο server το κρατά κρυπτογραφημένο 14 ημέρες, για να το πάρει κάθε μέλος.',
  'Tap to play': 'Πάτα για αναπαραγωγή',
  'Tap to open': 'Πάτα για άνοιγμα',
  // Who got and who read one of ours (components/group-messages.tsx, components/who-read.tsx); Who read it is in Matrix chats too.
  'Who read it': 'Ποιος το διάβασε',
  'Each member’s phone tells you, end-to-end encrypted. A member whose Erevos is older than these marks tells nothing, and stays under Not yet.':
    'Το τηλέφωνο κάθε μέλους σε ενημερώνει, κρυπτογραφημένα από άκρη σε άκρη. Ένα μέλος με παλιότερο Erevos από αυτά τα σημάδια δεν λέει τίποτα και μένει στο Όχι ακόμα.',
  'No one else was there when you sent it.': 'Δεν ήταν κανείς άλλος εκεί όταν το έστειλες.',
  'Read ✓✓✓': 'Διάβασαν ✓✓✓',
  'Reached their phone ✓✓': 'Έφτασε στο τηλέφωνό τους ✓✓',
  'Not yet': 'Όχι ακόμα',
  "Public groups stay on the phone: leave them first to move the groups.": "Οι δημόσιες ομάδες μένουν στο τηλέφωνο: βγες πρώτα από αυτές για να μετακινήσεις τις ομάδες.",
  "The groups are here already.": "Οι ομάδες είναι ήδη εδώ.",
  "The groups are on their way to the other device. Try again in a moment.": "Οι ομάδες είναι καθ’ οδόν προς την άλλη συσκευή. Δοκίμασε ξανά σε λίγο.",
  "The groups are too large to move.": "Οι ομάδες είναι πολύ μεγάλες για να μετακινηθούν.",
  "{name} is typing…":
    "{name} γράφει…",
  "{n} are typing…":
    "{n} γράφουν…",
  "{a} and {b} are typing…": "{a} και {b} γράφουν…",
  "To the message ↑": "Στο μήνυμα ↑",
  "Answer in the thread…": "Απάντηση στο νήμα…",
  "Reactions": "Αντιδράσεις",
  "Most used first": "Πρώτα οι πιο συχνές",
  "All members": "Όλα τα μέλη",
  "Only the admin": "Μόνο ο διαχειριστής",
  "Who sends photos and videos": "Ποιος στέλνει φωτογραφίες και βίντεο",
  "Phones with an Erevos from before this rule do not follow it: photos and videos they send anyway are not shown on the others.": "Τα κινητά με Erevos από πριν από αυτόν τον κανόνα δεν τον ακολουθούν: φωτογραφίες και βίντεο που στέλνουν παρ' όλα αυτά δεν φαίνονται στους άλλους.",
  "Who adds members": "Ποιος προσθέτει μέλη",
  "Only the admin: the group takes changes from its admin alone, so no server has to put them in order.": "Μόνο ο διαχειριστής: η ομάδα δέχεται αλλαγές μόνο από τον διαχειριστή της, ώστε κανένας server να μη χρειάζεται να τις βάζει σε σειρά.",
  "Only when named": "Μόνο όταν με αναφέρουν",
  "Only a message that names you with @ tells you. Calls still ring.": "Σε ειδοποιεί μόνο ένα μήνυμα που σε αναφέρει με @. Οι κλήσεις χτυπούν κανονικά.",
  "Nothing tells you, not even a message that names you. Calls still ring.": "Τίποτα δεν σε ειδοποιεί, ούτε ένα μήνυμα που σε αναφέρει. Οι κλήσεις χτυπούν κανονικά.",
  "Every message tells you, as the app’s settings say.": "Σε ειδοποιεί κάθε μήνυμα, όπως λένε οι ρυθμίσεις της εφαρμογής.",
  "Only the admin sends photos and videos in this group.": "Σε αυτή την ομάδα μόνο ο διαχειριστής στέλνει φωτογραφίες και βίντεο.",
  // Post-quantum groups (#228, lib/groups.ts).
  "The group is post-quantum: not even a quantum computer will open its messages later.":
    "Η ομάδα είναι μετακβαντική: ούτε ένας κβαντικός υπολογιστής δεν θα ανοίξει αργότερα τα μηνύματά της.",
  "The group is post-quantum now: not even a quantum computer will open its messages later.":
    "Η ομάδα είναι πλέον μετακβαντική: ούτε ένας κβαντικός υπολογιστής δεν θα ανοίξει αργότερα τα μηνύματά της.",
  "A post-quantum group has {count} members at most.":
    "Μια μετακβαντική ομάδα έχει έως {count} μέλη.",
  "{who} has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.":
    "{who}: έχει παλιότερη έκδοση της εφαρμογής, που δεν μπαίνει σε μετακβαντική ομάδα. Κάνε ξανά την προσθήκη μόλις την ενημερώσει.",
  "The group is not post-quantum: with those asked to join, it has more than 15 members. A quantum computer built later could open its messages.":
    "Η ομάδα δεν είναι μετακβαντική: μαζί με όσους έχουν προσκληθεί, έχει πάνω από 15 μέλη. Ένας κβαντικός υπολογιστής που θα φτιαχτεί αργότερα θα μπορούσε να ανοίξει τα μηνύματά της.",
  "The group is not post-quantum: no public group is. A quantum computer built later could open its messages.":
    "Η ομάδα δεν είναι μετακβαντική: καμία δημόσια ομάδα δεν είναι. Ένας κβαντικός υπολογιστής που θα φτιαχτεί αργότερα θα μπορούσε να ανοίξει τα μηνύματά της.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "Η ομάδα δεν είναι ακόμη μετακβαντική: θα γίνει μόλις όλα τα μέλη έχουν αρκετά νέα έκδοση της εφαρμογής.",
};
