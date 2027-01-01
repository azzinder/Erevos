// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The German of photos, files and voice messages in group chats (i18n/de/index.ts).
export const groups: Record<string, string> = {
  'A voice message did not come. {error}': 'Eine Sprachnachricht ist nicht angekommen. {error}',
  'A file goes as it is, up to {most} MB, with whatever it says inside. The server keeps it, encrypted, 14 days, for each member to take.':
    'Eine Datei geht, wie sie ist, bis {most} MB, mit allem, was darin steht. Der Server hebt sie verschlüsselt 14 Tage auf, damit jedes Mitglied sie abholen kann.',
  "Sent. A member whose Erevos is older and does not take files over 100 MB sees a line that asks to update it.": "Gesendet. Ein Mitglied, dessen Erevos älter ist und keine Dateien über 100 MB nimmt, sieht eine Zeile mit der Bitte, es zu aktualisieren.",
  'Tap to play': 'Tippen zum Abspielen',
  'Tap to open': 'Tippen zum Öffnen',
  // Who got and who read one of ours (components/group-messages.tsx, components/who-read.tsx); Who read it is in Matrix chats too.
  'Who read it': 'Wer hat es gelesen',
  'Each member’s phone tells you, end-to-end encrypted. A member whose Erevos is older than these marks tells nothing, and stays under Not yet.':
    'Das Telefon jedes Mitglieds sagt es dir, Ende-zu-Ende-verschlüsselt. Ein Mitglied, dessen Erevos älter ist als diese Markierungen, sagt nichts und bleibt unter Noch nicht.',
  'No one else was there when you sent it.': 'Als du die Nachricht gesendet hast, war sonst niemand da.',
  'Read ✓✓✓': 'Gelesen ✓✓✓',
  'Reached their phone ✓✓': 'Auf ihrem Telefon angekommen ✓✓',
  'Not yet': 'Noch nicht',
  "Public groups stay on the phone: leave them first to move the groups.": "Öffentliche Gruppen bleiben auf dem Telefon: Verlass sie zuerst, um die Gruppen umzuziehen.",
  "The groups are here already.": "Die Gruppen sind schon hier.",
  "The groups are on their way to the other device. Try again in a moment.": "Die Gruppen sind auf dem Weg zum anderen Gerät. Versuch es gleich noch einmal.",
  "The groups are too large to move.": "Die Gruppen sind zu groß zum Verschieben.",
  "{name} is typing…":
    "{name} schreibt…",
  "{n} are typing…":
    "{n} schreiben…",
  "{a} and {b} are typing…": "{a} und {b} schreiben…",
  "To the message ↑": "Zur Nachricht ↑",
  "Answer in the thread…": "Im Thread antworten…",
  "Reactions": "Reaktionen",
  "Most used first": "Häufigste zuerst",
  "All members": "Alle Mitglieder",
  "Only the admin": "Nur der Admin",
  "Who sends photos and videos": "Wer Fotos und Videos sendet",
  "Phones with an Erevos from before this rule do not follow it: photos and videos they send anyway are not shown on the others.": "Handys mit einem Erevos von vor dieser Regel befolgen sie nicht: Fotos und Videos, die sie trotzdem senden, werden bei den anderen nicht gezeigt.",
  "Who adds members": "Wer Mitglieder hinzufügt",
  "Only the admin: the group takes changes from its admin alone, so no server has to put them in order.": "Nur der Admin: Die Gruppe nimmt Änderungen nur von ihrem Admin an, damit kein Server sie ordnen muss.",
  "Only when named": "Nur wenn ich erwähnt werde",
  "Only a message that names you with @ tells you. Calls still ring.": "Nur eine Nachricht, die dich mit @ erwähnt, benachrichtigt dich. Anrufe klingeln weiter.",
  "Nothing tells you, not even a message that names you. Calls still ring.": "Nichts benachrichtigt dich, auch keine Nachricht, die dich erwähnt. Anrufe klingeln weiter.",
  "Every message tells you, as the app’s settings say.": "Jede Nachricht benachrichtigt dich, wie es die Einstellungen der App sagen.",
  "Only the admin sends photos and videos in this group.": "In dieser Gruppe sendet nur der Admin Fotos und Videos.",
  // Post-quantum groups (#228, lib/groups.ts).
  "The group is post-quantum: not even a quantum computer will open its messages later.":
    "Die Gruppe ist Post-Quanten-verschlüsselt: Nicht einmal ein Quantencomputer wird ihre Nachrichten später öffnen.",
  "The group is post-quantum now: not even a quantum computer will open its messages later.":
    "Die Gruppe ist jetzt Post-Quanten-verschlüsselt: Nicht einmal ein Quantencomputer wird ihre Nachrichten später öffnen.",
  "A post-quantum group has {count} members at most.":
    "Eine Post-Quanten-Gruppe hat höchstens {count} Mitglieder.",
  "{who} has an older version of the app, which cannot join a post-quantum group. Add them again once they update it.":
    "{who} hat eine ältere Version der App, die keiner Post-Quanten-Gruppe beitreten kann. Füge die Person wieder hinzu, sobald sie die App aktualisiert hat.",
  "The group is not post-quantum: with those asked to join, it has more than 30 members. A quantum computer built later could open its messages.":
    "Die Gruppe ist nicht Post-Quanten-verschlüsselt: Mit den Eingeladenen hat sie mehr als 30 Mitglieder. Ein später gebauter Quantencomputer könnte ihre Nachrichten öffnen.",
  "The group is not post-quantum: a quantum computer built later could open its messages.":
    "Die Gruppe ist nicht Post-Quanten-verschlüsselt: Ein später gebauter Quantencomputer könnte ihre Nachrichten öffnen.",
  "The group is not post-quantum any more: its admin let it grow past 30 members. What was written before stays protected. A quantum computer built later could open what is written from now on.":
    "Die Gruppe ist nicht mehr Post-Quanten-verschlüsselt: Ihr Admin hat sie über 30 Mitglieder wachsen lassen. Was vorher geschrieben wurde, bleibt geschützt. Ein später gebauter Quantencomputer könnte öffnen, was von jetzt an geschrieben wird.",
  "More than {count} members":
    "Mehr als {count} Mitglieder",
  "A post-quantum group has {count} members at most. With more, a quantum computer built later could open what is written in it.":
    "Eine Post-Quanten-Gruppe hat höchstens {count} Mitglieder. Mit mehr könnte ein später gebauter Quantencomputer öffnen, was darin geschrieben wird.",
  "Make it anyway":
    "Trotzdem erstellen",
  "Let it grow":
    "Wachsen lassen",
  "Stay post-quantum":
    "Post-Quanten bleiben",
  "The group is about to grow":
    "Die Gruppe wird bald wachsen",
  "A post-quantum group has {count} members at most. It can grow up to {most}, but then it is not post-quantum: a quantum computer built later could open what is written from then on. What was written before stays protected. This cannot be undone.":
    "Eine Post-Quanten-Gruppe hat höchstens {count} Mitglieder. Sie kann bis {most} wachsen, ist dann aber nicht mehr Post-Quanten-verschlüsselt: Ein später gebauter Quantencomputer könnte öffnen, was von da an geschrieben wird. Was vorher geschrieben wurde, bleibt geschützt. Das lässt sich nicht rückgängig machen.",
  "It grows once every member’s phone answered: {n} of {of} did. Until then it stays post-quantum.":
    "Sie wächst, sobald das Handy jedes Mitglieds geantwortet hat: {n} von {of} haben es. Bis dahin bleibt sie Post-Quanten-verschlüsselt.",
  "Waiting for: {names}. Each needs Erevos open, and up to date. Or take them out.":
    "Es fehlen: {names}. Dort muss Erevos offen und aktuell sein. Oder nimm sie aus der Gruppe.",
  "Only the phone that holds the group lets it grow.":
    "Nur das Handy, das die Gruppe hält, lässt sie wachsen.",
  "{n} more asks to join, and waits for your answer.":
    "{n} weitere Person möchte beitreten und wartet auf deine Antwort.",
  "{n} more ask to join, and wait for your answer.":
    "{n} weitere möchten beitreten und warten auf deine Antwort.",
  "The group is not post-quantum yet: it becomes so once every member has an app new enough.":
    "Die Gruppe ist noch nicht Post-Quanten-verschlüsselt: Sie wird es, sobald alle Mitglieder eine ausreichend neue Version der App haben.",
  "Colour for {name}": "Farbe für {name}",
  "For this group, on this device. Nobody else sees it.": "Für diese Gruppe, auf diesem Gerät. Niemand sonst sieht sie.",
};
