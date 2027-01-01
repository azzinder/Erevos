// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Greek of invites by plain SMS: making one on a contact's card, and taking one (app/contact-card.tsx, app/text-invite.tsx, app/chat.tsx, lib/sms-relay.ts) (i18n/el/index.ts).
export const textInvite: Record<string, string> = {
  'An invite lasts only a few days. Ask whoever sent it for a new one.': 'Μια πρόσκληση ισχύει μόνο λίγες μέρες. Ζήτα καινούργια από όποιον την έστειλε.',
  'This Erevos cannot answer an invite by SMS yet: update it, then open the link again.': 'Αυτό το Erevos δεν μπορεί ακόμα να απαντήσει σε πρόσκληση με SMS: ενημέρωσέ το και άνοιξε ξανά τον σύνδεσμο.',
  'Joined. {name} is your contact as soon as their phone hears from yours, in a moment if it is on.': 'Μπήκες. Η επαφή {name} μπαίνει στις επαφές σου μόλις το κινητό της ακούσει το δικό σου, σε λίγο αν είναι ανοιχτό.',
  'Joined. Whoever invited you is your contact as soon as their phone hears from yours, in a moment if it is on.': 'Μπήκες. Όποιος σε προσκάλεσε μπαίνει στις επαφές σου μόλις το κινητό του ακούσει το δικό σου, σε λίγο αν είναι ανοιχτό.',
  'An invite by SMS is taken in the chats of the space, not in hidden chats.': 'Μια πρόσκληση με SMS γίνεται δεκτή στις συνομιλίες του χώρου, όχι στις κρυφές συνομιλίες.',
  'Join me on Erevos, for messages and calls only we can read: {link}': 'Έλα στο Erevos, για μηνύματα και κλήσεις που διαβάζουμε μόνο εμείς: {link}',
  'Invite by SMS': 'Πρόσκληση με SMS',
  "An invite by SMS": "Πρόσκληση με SMS",
  "{number} sent you an Erevos invite by SMS. Answer it with your contact link, so they can write to you here? Only if you know this number: the sender of an SMS can be made up.": "Ο αριθμός {number} σού έστειλε πρόσκληση Erevos με SMS. Να απαντήσεις με τον σύνδεσμο επαφής σου, ώστε να μπορεί να σου γράφει εδώ; Μόνο αν ξέρεις αυτόν τον αριθμό: ο αποστολέας ενός SMS μπορεί να είναι πλαστός.",
  "Answer it": "Απάντησε",
  'No Erevos yet? An SMS with a link: it offers them Erevos, and once they join you are each other’s contacts, end-to-end encrypted. For one person, for two days.': 'Δεν έχει ακόμα Erevos; Ένα SMS με σύνδεσμο που του προσφέρει το Erevos· μόλις μπει, είστε ο ένας στις επαφές του άλλου, με κρυπτογράφηση από άκρη σε άκρη. Για ένα άτομο, για δύο μέρες.',
  'This invite is over': 'Αυτή η πρόσκληση έληξε',
  "Messages are protected with end-to-end encryption. They are your contact as soon as their phone hears of it, and Erevos sets itself up to reach them, typing nothing. Take the invite only if it came from them.": "Τα μηνύματα προστατεύονται με κρυπτογράφηση από άκρη σε άκρη. Γίνεται επαφή σου μόλις το μάθει το κινητό του και το Erevos ρυθμίζεται μόνο του για να τον βρίσκει, χωρίς να γράψεις τίποτα. Δέξου την πρόσκληση μόνο αν ήρθε από αυτόν.",
  'An invite by SMS needs a server: your phone has none yet.': 'Μια πρόσκληση με SMS θέλει server: το κινητό σου δεν έχει ακόμα.',
  'Your server does not let this phone invite anyone, so an invite by SMS could not let them in. Invite them with a QR code instead, from Add a contact.': 'Ο server σου δεν αφήνει αυτό το κινητό να προσκαλεί κανέναν, οπότε μια πρόσκληση με SMS δεν θα τους έβαζε μέσα. Προσκάλεσέ τους καλύτερα με κωδικό QR, από τη Προσθήκη επαφής.',
  "Talk in Erevos": "Μίλα στο Erevos",
  "Not in your Erevos chats yet.": "Δεν είναι ακόμα στις συνομιλίες σου στο Erevos.",
  "More than one of your Erevos contacts has this number. Who do you want to talk to?": "Περισσότερες από μία επαφές σου στο Erevos έχουν αυτόν τον αριθμό. Με ποια θέλεις να μιλήσεις;",
  "Only this phone looked, in your contacts and chats. You see the SMS before it goes.": "Έψαξε μόνο αυτό το τηλέφωνο, στις επαφές και στις συνομιλίες σου. Βλέπεις το SMS πριν φύγει.",
};
