// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The Serbo-Croatian of connecting an Erevos contact to one of my contacts, whose name it then takes when it
// has none of its own (components/connect-picker.tsx, lib/linked-name.ts) (i18n/sh/index.ts).
export const linkContact: Record<string, string> = {
  'Add and connect to one of my contacts': 'Dodaj i poveži s jednim od mojih kontakata',
  'Connect to one of my contacts': 'Poveži s jednim od mojih kontakata',
  "The Erevos contact takes the name of the one you choose, if it has none of its own, and its card shows the chat and calls. The link is encrypted in Erevos, never in the phone's contacts.":
    'Erevos kontakt preuzima ime onoga kojeg izaberete, ako nema svoje, a njegova kartica prikazuje razgovor i pozive. Veza je zapečaćena u Erevosu, nikad u kontaktima telefona.',
  "Only these hidden chats' contacts. The Erevos contact takes the name of the one you choose, if it has none of its own. The link is encrypted with the hidden chats.":
    'Samo kontakti ovih skrivenih razgovora. Erevos kontakt preuzima ime onoga kojeg izaberete, ako nema svoje. Veza je zapečaćena sa skrivenim razgovorima.',
  'Linked to another Erevos contact. Choosing it links it here instead.':
    'Povezan s drugim Erevos kontaktom. Ako ga izaberete, umjesto toga se povezuje ovdje.',
  "The phone's contacts show here once Erevos may read them.": 'Kontakti telefona se ovdje prikazuju čim ih Erevos smije čitati.',
  '{n} more contact. Search to find it.': 'Još {n} kontakt. Potražite ga pretragom.',
  '{n} more contacts. Search to find them.':
    'Još {n} kontakt. Potražite ga pretragom. | Još {n} kontakta. Potražite ih pretragom. | Još {n} kontakata. Potražite ih pretragom.',
  'Connected to {name}.': 'Povezano s kontaktom {name}.',
  "An Erevos contact without a name of its own takes this contact's name.": 'Erevos kontakt bez svog imena preuzima ime ovog kontakta.',
  'A contact of your Erevos chats. Add it to your contacts, or connect it to one you have, to give it a name, numbers and more.':
    'Kontakt iz vaših Erevos razgovora. Dodajte ga u kontakte ili ga povežite s nekim koga već imate da mu date ime, brojeve i drugo.',
};
