// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Greek of photos, files and voice messages in group chats (i18n/el/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Ένα φωνητικό μήνυμα δεν ήρθε. {error}',
  'A file goes as it is, up to {most} MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Ένα αρχείο πηγαίνει όπως είναι, έως {most} MB, με ό,τι γράφει μέσα του. Ο server το κρατά κρυπτογραφημένο 14 ημέρες, για να το πάρει κάθε μέλος.',
  "Sent. A member whose Erevos is older and does not take files over 100 MB sees a line that asks to update it.": "Στάλθηκε. Όποιο μέλος έχει παλιότερο Erevos, που δεν δέχεται αρχεία πάνω από 100 MB, βλέπει μια γραμμή που ζητά να το ενημερώσει.",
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
  "The group is not post-quantum: with those asked to join, it has more than 30 members. A quantum computer built later could open its messages.":
    "Η ομάδα δεν είναι μετακβαντική: μαζί με όσους έχουν προσκληθεί, έχει πάνω από 30 μέλη. Ένας κβαντικός υπολογιστής που θα φτιαχτεί αργότερα θα μπορούσε να ανοίξει τα μηνύματά της.",
  "The group is not post-quantum: a quantum computer built later could open its messages.":
    "Η ομάδα δεν είναι μετακβαντική: ένας κβαντικός υπολογιστής που θα φτιαχτεί αργότερα θα μπορούσε να ανοίξει τα μηνύματά της.",
  "The group is not post-quantum any more: its admin let it grow past 30 members. What was written before stays protected. A quantum computer built later could open what is written from now on.":
    "Η ομάδα δεν είναι πια μετακβαντική: ο διαχειριστής της την άφησε να περάσει τα 30 μέλη. Ό,τι γράφτηκε πριν μένει προστατευμένο. Ένας κβαντικός υπολογιστής που θα φτιαχτεί αργότερα θα μπορούσε να ανοίξει ό,τι γράφεται από εδώ και πέρα.",
  "More than {count} members":
    "Πάνω από {count} μέλη",
  "A post-quantum group has {count} members at most. With more, a quantum computer built later could open what is written in it.":
    "Μια μετακβαντική ομάδα έχει το πολύ {count} μέλη. Με περισσότερα, ένας κβαντικός υπολογιστής που θα φτιαχτεί αργότερα θα μπορούσε να ανοίξει ό,τι γράφεται σε αυτή.",
  "Make it anyway":
    "Φτιάξ’ την έτσι κι αλλιώς",
  "Let it grow":
    "Να μεγαλώσει",
  "Stay post-quantum":
    "Να μείνει μετακβαντική",
  "The group is about to grow":
    "Η ομάδα πρόκειται να μεγαλώσει",
  "A post-quantum group has {count} members at most. It can grow up to {most}, but then it is not post-quantum: a quantum computer built later could open what is written from then on. What was written before stays protected. This cannot be undone.":
    "Μια μετακβαντική ομάδα έχει το πολύ {count} μέλη. Μπορεί να φτάσει τα {most}, αλλά τότε δεν είναι μετακβαντική: ένας κβαντικός υπολογιστής που θα φτιαχτεί αργότερα θα μπορούσε να ανοίξει ό,τι γράφεται από τότε και μετά. Ό,τι γράφτηκε πριν μένει προστατευμένο. Αυτό δεν αναιρείται.",
  "It grows once every member’s phone answered: {n} of {of} did. Until then it stays post-quantum.":
    "Μεγαλώνει μόλις απαντήσει το κινητό κάθε μέλους: απάντησαν {n} από τα {of}. Ως τότε μένει μετακβαντική.",
  "Waiting for: {names}. Each needs Erevos open, and up to date. Or take them out.":
    "Περιμένει: {names}. Το καθένα χρειάζεται ανοιχτό και ενημερωμένο Erevos. Αλλιώς βγάλε τους από την ομάδα.",
  "Only the phone that holds the group lets it grow.":
    "Μόνο το κινητό που κρατά την ομάδα την αφήνει να μεγαλώσει.",
  "{n} more asks to join, and waits for your answer.":
    "{n} ακόμη ζητά να μπει και περιμένει την απάντησή σου.",
  "{n} more ask to join, and wait for your answer.":
    "{n} ακόμη ζητούν να μπουν και περιμένουν την απάντησή σου.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "Η ομάδα δεν είναι ακόμη μετακβαντική: θα γίνει μόλις όλα τα μέλη έχουν αρκετά νέα έκδοση της εφαρμογής.",
  "Colour for {name}": "Χρώμα για {name}",
  "For this group, on this device. Nobody else sees it.": "Για αυτή την ομάδα, σε αυτή τη συσκευή. Δεν το βλέπει κανείς άλλος.",
};
