// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The French of connecting an Erevos contact to one of my contacts, whose name it then takes when it
// has none of its own (components/connect-picker.tsx, lib/linked-name.ts) (i18n/fr/index.ts).
export const linkContact: Record<string, string> = {
  'Add and connect to one of my contacts': 'Ajouter et associer à un de mes contacts',
  'Connect to one of my contacts': 'Associer à un de mes contacts',
  "The Erevos contact takes the name of the one you choose, if it has none of its own, and its card shows the chat and calls. The link is encrypted in Erevos, never in the phone's contacts.":
    'Le contact Erevos prend le nom de celui que tu choisis, s’il n’en a pas, et sa fiche affiche la discussion et les appels. L’association est scellée dans Erevos, jamais dans les contacts du téléphone.',
  "Only these hidden chats' contacts. The Erevos contact takes the name of the one you choose, if it has none of its own. The link is encrypted with the hidden chats.":
    'Seulement les contacts de ces discussions masquées. Le contact Erevos prend le nom de celui que tu choisis, s’il n’en a pas. L’association est scellée avec les discussions masquées.',
  'Linked to another Erevos contact. Choosing it links it here instead.': 'Associé à un autre contact Erevos. Si tu le choisis, il est associé ici à la place.',
  "The phone's contacts show here once Erevos may read them.": 'Les contacts du téléphone s’affichent ici dès qu’Erevos peut les lire.',
  '{n} more contact. Search to find it.': '{n} autre contact. Cherche pour le trouver.',
  '{n} more contacts. Search to find them.': '{n} autres contacts. Cherche pour les trouver.',
  'Connected to {name}.': 'Associé à {name}.',
  "An Erevos contact without a name of its own takes this contact's name.": 'Un contact Erevos sans nom à lui prend le nom de ce contact.',
  'A contact of your Erevos chats. Add it to your contacts, or connect it to one you have, to give it a name, numbers and more.':
    'Un contact de tes discussions Erevos. Ajoute-le à tes contacts ou associe-le à un contact que tu as déjà pour lui donner un nom, des numéros et plus encore.',
};
