// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Greek of what became of a message over LoRa, of Over LoRa too (app/chat.tsx), and of the
// radio's region from the time zone (app/lora.tsx) (i18n/el/index.ts).
export const loraStateText: Record<string, string> = {
  'It waits on your radio, which sends only so much each hour.': 'Περιμένει στον ασύρματό σου, που στέλνει μόνο λίγα κάθε ώρα.',
  'Your radio sent it; no other radio has said yet that it heard it.': 'Ο ασύρματός σου το έστειλε· κανένας άλλος ασύρματος δεν είπε ακόμη ότι το άκουσε.',
  'Another radio heard it and passed it on. Two ticks: it came to their phone.': 'Άλλος ασύρματος το άκουσε και το πέρασε παρακάτω. Δύο τικ: έφτασε στο κινητό τους.',
  'Your radio sent it three times and no other radio passed it on: it may not have come. Without two ticks, send it again later.': 'Ο ασύρματός σου το έστειλε τρεις φορές και κανένας άλλος ασύρματος δεν το πέρασε: μπορεί να μην έφτασε. Αν δεν δεις δύο τικ, στείλ\' το ξανά αργότερα.',
  'Your radio could not send it in time, or was unlinked first: it did not go over LoRa. Send it again once the radio is linked.': 'Ο ασύρματός σου δεν πρόλαβε να το στείλει, ή αποσυνδέθηκε πρώτα: δεν πήγε μέσω LoRa. Στείλ\' το ξανά μόλις συνδεθεί ο ασύρματος.',
  'Came over LoRa.': 'Ήρθε μέσω LoRa.',
  'Went through the server and over LoRa.': 'Πήγε μέσω του server και μέσω LoRa.',
  'Went through Nostr and over LoRa.': 'Πήγε μέσω Nostr και μέσω LoRa.',
  '{what} through the server and over LoRa, end-to-end encrypted.': '{what} μέσω του server και μέσω LoRa, κρυπτογραφημένο από άκρη σε άκρη.',
  'Over LoRa too': 'Και μέσω LoRa',
  'While your LoRa radio is linked, your messages to them go over LoRa too, besides the server, for when they have no internet. Each takes a few seconds of the air time LoRa allows.': 'Όσο ο ασύρματος LoRa σου είναι συνδεδεμένος, τα μηνύματά σου προς αυτούς πηγαίνουν και μέσω LoRa, εκτός από τον server, για όταν δεν έχουν internet. Το καθένα παίρνει λίγα δευτερόλεπτα από τον χρόνο εκπομπής που επιτρέπει το LoRa.',
  'Your messages to them go over LoRa only when the server cannot be reached, or when their messages came over LoRa within the last hour.': 'Τα μηνύματά σου προς αυτούς πηγαίνουν μέσω LoRa μόνο όταν ο server δεν απαντά, ή όταν τα δικά τους ήρθαν μέσω LoRa την τελευταία ώρα.',
  'The radio is sending a message now. Try again in a moment.': 'Ο ασύρματος στέλνει τώρα ένα μήνυμα. Δοκίμασε ξανά σε λίγο.',
  'From the phone\'s time zone: {region}. Check that it is the country you are in.': 'Από τη ζώνη ώρας του κινητού: {region}. Έλεγξε ότι είναι η χώρα όπου βρίσκεσαι.',
  'Which country are you in? The phone\'s time zone says {zone}, its language settings {language}. Choose the region of the country you are in now.': 'Σε ποια χώρα βρίσκεσαι; Η ζώνη ώρας του κινητού λέει {zone}, οι ρυθμίσεις γλώσσας του {language}. Διάλεξε την περιοχή της χώρας όπου είσαι τώρα.',
};
