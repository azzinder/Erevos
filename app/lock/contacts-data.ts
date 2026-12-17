// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { cleanFields, EMPTY_FIELDS, KINDS, MAX_ENTRIES, type Entry, type Fields, type Kind } from '../lib/contacts';
import { isPhotoRef, type PhotoRef } from './avatar-photos';
import { sealedFile, type Holder } from './sealed-file';

// What each space, and each space's hidden chats, keeps of the contacts screen (app/contacts.tsx),
// sealed like its chats (sealed-file.ts): the contacts kept only in Erevos, never in Android's
// contacts, with their photos sealed in files of their own (avatar-photos.ts); and which of the
// phone's contacts are the same person as an Erevos contact, so the two show as one card. A hidden
// place's contacts are in its own value, so they show only while it is open. The phone's
// contacts themselves stay in Android's contacts, where every app with the permission reads them.

export type { Holder };

/** A contact kept only in Erevos. `erevos`: the Erevos contact it is (identity, hex), or empty. */
export type SealedContact = Fields & {
  id: string;
  starred: boolean;
  photo: PhotoRef | null;
  erevos: string;
  /** When it was last changed, milliseconds. */
  at: number;
};

/** A phone contact (Android's lookup key, which stays the same as the phone syncs it) that is an Erevos contact. */
export type ContactLink = { lookup: string; identity: string };

/**
 * Two chats that are the same person (#141, lib/person-links.ts), joined by hand only, never by a
 * name, a photo or a number: each end is a card (`erevos:` and the Erevos contact's key, `sealed:`
 * and a contact kept in Erevos, `phone:` and Android's lookup key) or a chat as the home list names
 * it (`xmpp:`, `nostr:`, `matrix:` and who, and in Erevos+ its own networks'). A person is every
 * chat joined to another, however; the names `owner` and `row` stay as first kept.
 */
export type OtherLink = { owner: string; row: string };

/**
 * `apart`: a card and an SMS conversation of one of its own numbers (lib/card-sms.ts), which are its
 * chats without a join, that the owner said are not the same person (#248): kept apart.
 */
export type ContactsData = { contacts: SealedContact[]; links: ContactLink[]; others: OtherLink[]; apart: OtherLink[] };

export const EMPTY_CONTACTS: ContactsData = { contacts: [], links: [], others: [], apart: [] };

export const FILE = 'erevos-contacts';
const BLOCK = 16 * 1024;
/** The most contacts kept only in Erevos, in each space and each hidden place, and the most links. */
export const MAX_SEALED = 2000;
export const MAX_LINKS = 2000;

const isText = (v: unknown): v is string => typeof v === 'string';
const isIdentity = (v: unknown): v is string => isText(v) && /^[0-9a-f]{64}$/.test(v);
const isId = (v: unknown): v is string => isText(v) && /^[A-Za-z0-9_-]{8,32}$/.test(v);

/** One end of an OtherLink: a card's name, or a chat's on a network. */
export const isOwner = (v: unknown): v is string =>
  isText(v) && v.length <= 1000 && (/^erevos:[0-9a-f]{64}$/.test(v) || /^sealed:[A-Za-z0-9_-]{8,32}$/.test(v) || /^phone:.{1,990}$/s.test(v) || isOtherRow(v));
/** A chat on a network as the home list names it: its network, a colon and who. */
export const isOtherRow = (v: unknown): v is string =>
  isText(v) &&
  v.length <= 600 &&
  // An SMS conversation (#248) is named by its number as the phone keeps it, spaces and all («+30 698 …»).
  (/^[a-z][a-z0-9]{1,15}:\S{1,590}$/.test(v) || /^sms:[^\s,;][^\n\r,;]{0,589}$/.test(v)) &&
  !/^(sealed|phone|group|contact):/.test(v);

function checkedEntries(v: unknown): Entry[] {
  return (Array.isArray(v) ? v : []).slice(0, MAX_ENTRIES).flatMap((item) => {
    const e = (item ?? {}) as Partial<Record<keyof Entry, unknown>>;
    if (!isText(e.value) || !KINDS.includes(e.kind as Kind)) return [];
    return [{ value: e.value, kind: e.kind as Kind, label: isText(e.label) ? e.label : '' }];
  });
}

function checkedContact(value: unknown): SealedContact | null {
  const v = (value ?? {}) as Partial<Record<keyof SealedContact, unknown>>;
  if (!isId(v.id)) return null;
  const text = (x: unknown) => (isText(x) ? x : '');
  const fields = cleanFields({
    ...EMPTY_FIELDS,
    given: text(v.given),
    family: text(v.family),
    company: text(v.company),
    title: text(v.title),
    phones: checkedEntries(v.phones),
    emails: checkedEntries(v.emails),
    addresses: checkedEntries(v.addresses),
    note: text(v.note),
    birthday: text(v.birthday),
  });
  return {
    ...fields,
    id: v.id,
    starred: v.starred === true,
    photo: isPhotoRef(v.photo) ? { id: v.photo.id, key: v.photo.key } : null,
    erevos: isIdentity(v.erevos) ? v.erevos : '',
    at: typeof v.at === 'number' && Number.isFinite(v.at) && v.at >= 0 ? v.at : 0,
  };
}

function checked(value: unknown): ContactsData {
  const v = (value ?? {}) as Partial<Record<keyof ContactsData, unknown>>;
  const contacts = (Array.isArray(v.contacts) ? v.contacts : []).map(checkedContact).filter((c): c is SealedContact => c !== null);
  const links = (Array.isArray(v.links) ? v.links : []).flatMap((item) => {
    const l = (item ?? {}) as Partial<Record<keyof ContactLink, unknown>>;
    return isText(l.lookup) && l.lookup.length > 0 && l.lookup.length <= 1000 && isIdentity(l.identity) ? [{ lookup: l.lookup, identity: l.identity }] : [];
  });
  const others = (Array.isArray(v.others) ? v.others : []).flatMap((item) => {
    const o = (item ?? {}) as Partial<Record<keyof OtherLink, unknown>>;
    return isOwner(o.owner) && isOwner(o.row) && o.owner !== o.row ? [{ owner: o.owner, row: o.row }] : [];
  });
  const apart = (Array.isArray(v.apart) ? v.apart : []).flatMap((item) => {
    const o = (item ?? {}) as Partial<Record<keyof OtherLink, unknown>>;
    return isOwner(o.owner) && isOwner(o.row) && o.owner !== o.row ? [{ owner: o.owner, row: o.row }] : [];
  });
  return { contacts: contacts.slice(0, MAX_SEALED), links: links.slice(-MAX_LINKS), others: others.slice(-MAX_LINKS), apart: apart.slice(-MAX_LINKS) };
}

const store = sealedFile({ name: FILE, empty: EMPTY_CONTACTS, checked, block: BLOCK });

export const loadContactsData = store.load;
export const saveContactsData = store.save;
