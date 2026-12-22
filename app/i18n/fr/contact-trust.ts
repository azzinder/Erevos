// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The French of checking contacts in person, introducing contacts and where a contact can be reached (app/chat.tsx, lib/verify-code.ts) (i18n/fr/index.ts).
export const contactTrust: Record<string, string> = {
  "Checked in person": "Vérifié en personne",
  "Checked in person on {day}, by the code on their phone, with the post-quantum keys too.": "Vérifié en personne le {day}, avec le code de son téléphone, et aussi avec les clés post-quantiques.",
  "Checked in person on {day}, by the code on their phone.": "Vérifié en personne le {day}, avec le code de son téléphone.",
  "Not checked in person yet.": "Pas encore vérifié en personne.",
  "Or check it with codes, side by side: take a photo of the code on their phone, and let them take one of this. Each phone marks the other once it matches; nothing is sent.": "Ou vérifiez-le avec des codes, côte à côte : prenez en photo le code de son téléphone, et laissez-le prendre celui de ce téléphone. Chaque téléphone marque l’autre dès que ça correspond ; rien n’est envoyé.",
  "Take a photo of their code": "Photographier son code",
  "Choose a photo of their code": "Choisir une photo de son code",
  "Take the mark off": "Retirer la marque",
  "It matches: no one is in between. Now let them take a photo of the code on this phone, so their phone checks you too.": "Ça correspond : personne n’est entre vous. Laissez-le maintenant photographier le code de ce téléphone, pour que son téléphone vous vérifie aussi.",
  "That is the code this phone shows. Take a photo of the code on their phone.": "C’est le code que montre ce téléphone. Photographiez le code de son téléphone.",
  "It does not match. Someone may be in between, or it is the code of another chat. Compare the safety numbers, and ask them.": "Ça ne correspond pas. Quelqu’un est peut-être entre vous, ou c’est le code d’une autre discussion. Comparez les numéros de sécurité, et demandez-lui.",
  "That code is from a newer Erevos. Update Erevos, then take the photo again.": "Ce code vient d’un Erevos plus récent. Mettez Erevos à jour, puis reprenez la photo.",
  "That QR code is not a code to check a contact by.": "Ce code QR n’est pas un code pour vérifier un contact.",
  "Another home server ({n})": "Autre serveur d’attache ({n})",
  "Each home server is a different one.": "Chaque serveur d’attache est un serveur différent.",
  "Add another home server": "Ajouter un autre serveur d’attache",
  "With more than one, contacts try them in this order, and Erevos takes what comes on each. Each one more makes your contact link a little longer, and its QR code a little denser.": "Avec plusieurs, vos contacts les essaient dans cet ordre, et Erevos prend ce qui arrive sur chacun. Chacun de plus rend votre lien de contact un peu plus long, et son code QR un peu plus dense.",
  "Choose two of your contacts.": "Choisissez deux de vos contacts.",
  "Give both a name first: each sees the name you gave the other.": "Donnez d’abord un nom aux deux : chacun voit le nom que vous avez donné à l’autre.",
  "I would like you to meet {name}. If you both say yes, Erevos makes you contacts.": "J’aimerais vous présenter {name}. Si vous dites oui tous les deux, Erevos fait de vous des contacts.",
  "That introduction is no longer open.": "Cette présentation n’est plus ouverte.",
  "Your contact link is not ready yet: you need a server, or to try again in a moment.": "Votre lien de contact n’est pas encore prêt : il vous faut un serveur, ou réessayez dans un instant.",
  "That introduction gave no contact link.": "Cette présentation n’a donné aucun lien de contact.",
  "{name} is now a contact, introduced by {by}. Compare the safety number with theirs.": "{name} est maintenant un contact, présenté par {by}. Comparez le numéro de sécurité avec le sien.",
  "Asked both. If both say yes, they become contacts.": "Les deux ont été sollicités. S’ils disent oui tous les deux, ils deviennent contacts.",
  "Said yes. If the other says yes too, you become contacts.": "Vous avez dit oui. Si l’autre dit oui aussi, vous devenez contacts.",
  "Said no. The other one is not told.": "Vous avez dit non. L’autre n’en est pas informé.",
  "Introduce to a contact": "Présenter à un contact",
  "Choose whom to introduce them to. Each is asked in your chat with them, and sees the name you gave the other; they become contacts only if both say yes. Neither learns whether the other said no.": "Choisissez à qui le présenter. Chacun est sollicité dans votre discussion avec lui, et voit le nom que vous avez donné à l’autre ; ils ne deviennent contacts que si les deux disent oui. Aucun ne sait si l’autre a dit non.",
  "Ask both": "Demander aux deux",
  "{a} and {b}: both said yes.": "{a} et {b} : les deux ont dit oui.",
  "{a} and {b}: one said no.": "{a} et {b} : l’un a dit non.",
  "{a} and {b}: waiting for their answers.": "{a} et {b} : en attente de leurs réponses.",
  "{by} would like you to meet {name}": "{by} aimerait vous présenter {name}",
  "If you both say yes, you become contacts, and {name} is named as {by} named them. If you say no, {name} is not told.": "Si vous dites oui tous les deux, vous devenez contacts, et {name} porte le nom que {by} lui a donné. Si vous dites non, {name} n’en est pas informé.",
  "Say yes": "Dire oui",
  "Say no": "Dire non",
  "Verified": "Vérifié",
  "Added · not verified yet": "Ajouté · pas encore vérifié",
  "What you write to each other is end-to-end encrypted. To be sure it is them, verify when you meet: in the chat, tap their name, then Safety number.": "Ce que vous vous écrivez est chiffré de bout en bout. Pour être sûr de qui c’est, vérifiez quand vous vous voyez : dans la discussion, touche son nom, puis Numéro de sécurité.",
  "Verified in person, so it is surely them. What you write to each other is end-to-end encrypted.": "Vérifié en personne, c’est donc bien cette personne. Ce que vous vous écrivez est chiffré de bout en bout.",
  "Contact added and verified: you both saw the same pictures. Messages to it are end-to-end encrypted.": "Contact ajouté et vérifié : vous avez vu tous les deux les mêmes images. Les messages qui lui sont envoyés sont chiffrés de bout en bout.",
  "The other phone gives this name. The pictures are the proof.": "C’est l’autre téléphone qui donne ce nom. La preuve, ce sont les images.",
  "Their number was linked by an SMS invite. The number an SMS says it comes from can be faked: compare the code before you trust that this is them.":
    "Son numéro a été lié par une invitation par SMS. Le numéro d’expéditeur d’un SMS peut être falsifié : compare le code avant de croire que c’est bien cette personne.",
  "Did you take this photo yourself?":
    "As-tu pris cette photo toi-même ?",
  "Choose only a photo you took yourself of the code on their phone’s screen. A picture of a code that someone sent you proves nothing: whoever is in between could have made it.":
    "Choisis seulement une photo que tu as prise toi-même du code sur l’écran de son téléphone. Une image de code qu’on t’a envoyée ne prouve rien : quelqu’un qui s’est mis entre vous aurait pu la fabriquer.",
  "I took it myself":
    "Je l’ai prise moi-même",
};
