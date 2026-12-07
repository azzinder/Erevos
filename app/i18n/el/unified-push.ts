// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Τα ελληνικά των ειδοποιήσεων όταν είναι κλειστό, μέσω της εφαρμογής UnifiedPush στο Android
// (lib/web-push.ts, components/push-app-card.tsx) (i18n/el/index.ts).
export const unifiedPushText: Record<string, string> = {
  "No app for notifications is on this phone.":
    "Δεν υπάρχει εφαρμογή για ειδοποιήσεις σε αυτό το τηλέφωνο.",
  "Notifications while closed are not in this version of Erevos.":
    "Οι ειδοποιήσεις όταν είναι κλειστό δεν υπάρχουν σε αυτή την έκδοση του Erevos.",
  "No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.":
    "Δεν υπάρχει εφαρμογή για ειδοποιήσεις σε αυτό το τηλέφωνο. Εγκατέστησε μια εφαρμογή UnifiedPush, όπως το ntfy, και ενεργοποίησέ τες ξανά.",
  "No app was chosen, so notifications stay off.":
    "Δεν διάλεξες εφαρμογή, οπότε οι ειδοποιήσεις μένουν ανενεργές.",
  "For a phone that closes Erevos in the background, or a space you leave locked: while no space is open, your server sends a push through your UnifiedPush app (such as ntfy), and Erevos shows how many messages came, such as \"3 new messages\", or \"Incoming call\", nothing more. Open Erevos to read them or to answer. While a space is open, Erevos waits at your server itself, as without them.":
    "Για τηλέφωνο που κλείνει το Erevos στο παρασκήνιο, ή για χώρο που αφήνεις κλειδωμένο: όσο δεν είναι ανοιχτός κανένας χώρος, ο server σου στέλνει ένα push μέσω της εφαρμογής UnifiedPush (όπως το ntfy), και το Erevos δείχνει πόσα μηνύματα ήρθαν, π.χ. «3 νέα μηνύματα», ή «Εισερχόμενη κλήση», τίποτα παραπάνω. Άνοιξε το Erevos για να τα διαβάσεις ή να απαντήσεις. Όσο είναι ανοιχτός ένας χώρος, το Erevos περιμένει μόνο του στον server σου, όπως και χωρίς αυτές.",
  "The push carries no message and no sender, and what it says is encrypted for this phone, but your UnifiedPush app's server sees when something comes for this phone. You need a UnifiedPush app installed, and a server of Erevos that takes its addresses. Hidden chats never get notifications.":
    "Το push δεν έχει μήνυμα ούτε αποστολέα, και ό,τι λέει είναι κρυπτογραφημένο για αυτό το τηλέφωνο, αλλά ο server της εφαρμογής UnifiedPush βλέπει πότε έρχεται κάτι για αυτό το τηλέφωνο. Χρειάζεσαι εγκατεστημένη μια εφαρμογή UnifiedPush, και server του Erevos που δέχεται τις διευθύνσεις της. Οι κρυφές συνομιλίες δεν έχουν ποτέ ειδοποιήσεις.",
  "Each space has a push address of its own, so the address does not tie two spaces together at their server. The UnifiedPush app lists Erevos as many times whether one space turns them on or several, so its list does not say how many spaces there are.":
    "Κάθε χώρος έχει δική του διεύθυνση push, οπότε η διεύθυνση δεν δένει δύο χώρους μεταξύ τους στον server τους. Η εφαρμογή UnifiedPush δείχνει το Erevos τις ίδιες φορές είτε τις ενεργοποιήσει ένας χώρος είτε περισσότεροι, οπότε η λίστα της δεν λέει πόσοι χώροι υπάρχουν.",
  "Whoever sees Erevos in that list can tell that some space on this phone turned them on, even one you do not show, and a space on another server registers with that server's key, which the UnifiedPush app sees. So leave them off in a space you do not show.":
    "Όποιος δει το Erevos σε αυτή τη λίστα μπορεί να καταλάβει ότι κάποιος χώρος σε αυτό το τηλέφωνο τις ενεργοποίησε, ακόμη κι ένας που δεν δείχνεις, και ένας χώρος σε άλλον server γράφεται με το κλειδί εκείνου του server, που το βλέπει η εφαρμογή UnifiedPush. Γι' αυτό άφησέ τες ανενεργές σε χώρο που δεν δείχνεις.",
  "In {mode}, Erevos goes through Tor, but your UnifiedPush app connects to its server by itself, outside Tor, so that server sees this phone's internet address.":
    "Στο {mode}, το Erevos περνά από το Tor, αλλά η εφαρμογή UnifiedPush συνδέεται μόνη της στον server της, έξω από το Tor, οπότε εκείνος ο server βλέπει τη διεύθυνση internet αυτού του τηλεφώνου.",
  "Turn on anyway":
    "Ενεργοποίηση παρ' όλα αυτά",
  "They come through {app}.":
    "Έρχονται μέσω {app}.",
  "To change the app, pick another: what was registered with the old one goes, and this space registers with the new one now. Another space with them on moves to it as it next opens.":
    "Για να αλλάξεις εφαρμογή, διάλεξε άλλη: ό,τι είχε καταχωρηθεί στην παλιά φεύγει, και αυτός ο χώρος καταχωρείται τώρα στη νέα. Άλλος χώρος που τις έχει ενεργές περνά σε αυτήν μόλις ανοίξει ξανά.",
  "Change the app":
    "Αλλαγή εφαρμογής push",
  "The new app did not give an address yet. Erevos asks it again as this space next opens.":
    "Η νέα εφαρμογή δεν έδωσε ακόμη διεύθυνση. Το Erevos τη ρωτά ξανά όταν ανοίξει ξανά αυτός ο χώρος.",
};
