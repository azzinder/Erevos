// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Greek of checking contacts in person, introducing contacts and where a contact can be reached (app/chat.tsx, lib/verify-code.ts) (i18n/el/index.ts).
export const contactTrust: Record<string, string> = {
  "Checked in person": "Ελέγχθηκε από κοντά",
  "Checked in person on {day}, by the code on their phone, with the post-quantum keys too.": "Ελέγχθηκε από κοντά στις {day}, με τον κωδικό στο τηλέφωνό τους, και με τα μετα-κβαντικά κλειδιά.",
  "Checked in person on {day}, by the code on their phone.": "Ελέγχθηκε από κοντά στις {day}, με τον κωδικό στο τηλέφωνό τους.",
  "Not checked in person yet.": "Δεν έχει ελεγχθεί ακόμα από κοντά.",
  "Or check it with codes, side by side: take a photo of the code on their phone, and let them take one of this. Each phone marks the other once it matches; nothing is sent.": "Ή έλεγξέ το με κωδικούς, δίπλα δίπλα: βγάλε φωτογραφία τον κωδικό στο τηλέφωνό τους και άφησέ τους να βγάλουν τον κωδικό αυτού εδώ. Κάθε τηλέφωνο σημειώνει το άλλο μόλις ταιριάξει· δεν στέλνεται τίποτα.",
  "Take a photo of their code": "Φωτογράφισε τον κωδικό τους",
  "Choose a photo of their code": "Διάλεξε φωτογραφία του κωδικού τους",
  "Take the mark off": "Αφαίρεση της σημείωσης",
  "It matches: no one is in between. Now let them take a photo of the code on this phone, so their phone checks you too.": "Ταιριάζει: δεν είναι κανείς ανάμεσα. Τώρα άφησέ τους να φωτογραφίσουν τον κωδικό σε αυτό το τηλέφωνο, για να σε ελέγξει και το δικό τους.",
  "That is the code this phone shows. Take a photo of the code on their phone.": "Αυτός είναι ο κωδικός που δείχνει αυτό το τηλέφωνο. Φωτογράφισε τον κωδικό στο τηλέφωνό τους.",
  "It does not match. Someone may be in between, or it is the code of another chat. Compare the safety numbers, and ask them.": "Δεν ταιριάζει. Μπορεί να είναι κάποιος ανάμεσα, ή είναι ο κωδικός άλλης συνομιλίας. Σύγκρινε τους αριθμούς ασφαλείας και ρώτησέ τους.",
  "That code is from a newer Erevos. Update Erevos, then take the photo again.": "Αυτός ο κωδικός είναι από νεότερο Erevos. Ενημέρωσε το Erevos και βγάλε ξανά τη φωτογραφία.",
  "That QR code is not a code to check a contact by.": "Αυτός ο κωδικός QR δεν είναι κωδικός ελέγχου επαφής.",
  "Another home server ({n})": "Άλλος σπιτικός server ({n})",
  "Each home server is a different one.": "Κάθε σπιτικός server είναι διαφορετικός.",
  "Add another home server": "Προσθήκη κι άλλου σπιτικού server",
  "With more than one, contacts try them in this order, and Erevos takes what comes on each. Each one more makes your contact link a little longer, and its QR code a little denser.": "Με περισσότερα από ένα, οι επαφές τα δοκιμάζουν με αυτή τη σειρά, και το Erevos παίρνει ό,τι έρχεται στο καθένα. Κάθε επιπλέον κάνει τον σύνδεσμο επαφής σου λίγο μεγαλύτερο, και τον κωδικό QR του λίγο πιο πυκνό.",
  "Choose two of your contacts.": "Διάλεξε δύο από τις επαφές σου.",
  "Give both a name first: each sees the name you gave the other.": "Δώσε πρώτα όνομα και στους δύο: ο καθένας βλέπει το όνομα που έδωσες στον άλλον.",
  "I would like you to meet {name}. If you both say yes, Erevos makes you contacts.": "Θα ήθελα να γνωρίσεις τον/την {name}. Αν πείτε και οι δύο ναι, το Erevos σας κάνει επαφές.",
  "That introduction is no longer open.": "Αυτή η σύσταση δεν είναι πια ανοιχτή.",
  "Your contact link is not ready yet: you need a server, or to try again in a moment.": "Ο σύνδεσμος επαφής σου δεν είναι ακόμα έτοιμος: χρειάζεσαι server, ή δοκίμασε ξανά σε λίγο.",
  "That introduction gave no contact link.": "Αυτή η σύσταση δεν έδωσε σύνδεσμο επαφής.",
  "{name} is now a contact, introduced by {by}. Compare the safety number with theirs.": "Ο/Η {name} είναι τώρα επαφή, με σύσταση από {by}. Σύγκρινε τον αριθμό ασφαλείας με τον δικό τους.",
  "Asked both. If both say yes, they become contacts.": "Ρωτήθηκαν και οι δύο. Αν πουν και οι δύο ναι, γίνονται επαφές.",
  "Said yes. If the other says yes too, you become contacts.": "Είπες ναι. Αν πει ναι και ο άλλος, γίνεστε επαφές.",
  "Said no. The other one is not told.": "Είπες όχι. Ο άλλος δεν το μαθαίνει.",
  "Introduce to a contact": "Σύσταση σε μια επαφή",
  "Choose whom to introduce them to. Each is asked in your chat with them, and sees the name you gave the other; they become contacts only if both say yes. Neither learns whether the other said no.": "Διάλεξε σε ποιον να τους συστήσεις. Ο καθένας ρωτιέται στη συνομιλία σας και βλέπει το όνομα που έδωσες στον άλλον· γίνονται επαφές μόνο αν πουν και οι δύο ναι. Κανείς δεν μαθαίνει αν ο άλλος είπε όχι.",
  "Ask both": "Ρώτα και τους δύο",
  "{a} and {b}: both said yes.": "{a} και {b}: είπαν και οι δύο ναι.",
  "{a} and {b}: one said no.": "{a} και {b}: ο ένας είπε όχι.",
  "{a} and {b}: waiting for their answers.": "{a} και {b}: αναμονή για τις απαντήσεις τους.",
  "{by} would like you to meet {name}": "{by} θα ήθελε να γνωρίσεις τον/την {name}",
  "If you both say yes, you become contacts, and {name} is named as {by} named them. If you say no, {name} is not told.": "Αν πείτε και οι δύο ναι, γίνεστε επαφές, και ο/η {name} παίρνει το όνομα που του/της έδωσε {by}. Αν πεις όχι, ο/η {name} δεν το μαθαίνει.",
  "Say yes": "Ναι",
  "Say no": "Όχι",
  "Verified": "Επαληθεύτηκε",
  "Added · not verified yet": "Προστέθηκε · δεν επαληθεύτηκε ακόμη",
  "What you write to each other is end-to-end encrypted. To be sure it is them, verify when you meet: in the chat, tap their name, then Safety number.": "Ό,τι γράφετε μεταξύ σας είναι κρυπτογραφημένο από άκρη σε άκρη. Για να είσαι σίγουρος ότι είναι αυτός, επαλήθευσε όταν βρεθείτε: στη συνομιλία πάτα το όνομά του και μετά Αριθμός ασφαλείας.",
  "Verified in person, so it is surely them. What you write to each other is end-to-end encrypted.": "Επαληθεύτηκε από κοντά, άρα είναι σίγουρα αυτός. Ό,τι γράφετε μεταξύ σας είναι κρυπτογραφημένο από άκρη σε άκρη.",
  "Contact added and verified: you both saw the same pictures. Messages to it are end-to-end encrypted.": "Η επαφή προστέθηκε και επαληθεύτηκε: είδατε και οι δύο τις ίδιες εικόνες. Τα μηνύματα προς αυτήν είναι κρυπτογραφημένα από άκρη σε άκρη.",
  "The other phone gives this name. The pictures are the proof.": "Το όνομα το δίνει το άλλο κινητό. Απόδειξη είναι οι εικόνες.",
  "Their number was linked by an SMS invite. The number an SMS says it comes from can be faked: compare the code before you trust that this is them.":
    "Ο αριθμός του συνδέθηκε από πρόσκληση με SMS. Ο αριθμός αποστολέα ενός SMS μπορεί να πλαστογραφηθεί: σύγκρινε τον κωδικό πριν εμπιστευτείς ότι είναι αυτός.",
  "Did you take this photo yourself?":
    "Έβγαλες εσύ αυτή τη φωτογραφία;",
  "Choose only a photo you took yourself of the code on their phone’s screen. A picture of a code that someone sent you proves nothing: whoever is in between could have made it.":
    "Διάλεξε μόνο φωτογραφία που έβγαλες εσύ από τον κωδικό στην οθόνη του κινητού τους. Μια εικόνα κωδικού που σου έστειλε κάποιος δεν αποδεικνύει τίποτα: όποιος έχει μπει ανάμεσα θα μπορούσε να την έχει φτιάξει.",
  "I took it myself":
    "Την έβγαλα εγώ",
};
