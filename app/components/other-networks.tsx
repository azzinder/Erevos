// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { View } from 'react-native';

import { cardHref, erevosPeople, phoneCards, sealedCards, type Card as ContactCard } from '../lib/contact-book';
import { buildInbox, matrixInboxRows, nostrInboxRows, shownName, xmppInboxRows, type InboxRow } from '../lib/inbox';
import { plural, t } from '../lib/i18n';
import { matrixNow, onMatrixChange } from '../lib/matrix-store';
import { useModules } from '../lib/modules';
import { nostrDmNow, onNostrDmChange } from '../lib/nostr-dm-store';
import { personLinksOf } from '../lib/card-sms';
import { addedPersonChats, type PersonChat } from '../lib/person-chats';
import { accountOf, chatKey, joinedTo, networkOf, personOf } from '../lib/person-links';
import { personWay } from '../lib/person-thread';
import { addOwnPersonWays } from '../lib/person-ways';
import { WAY_TONE, wayWord, type WayGuard } from '../lib/way-guard';
import { joinPerson, loadPlace, partPerson, spacePlace } from '../lib/sealed-contacts';
import { smsRows } from '../lib/sms-rows';
import { onXmppChange, xmppNow } from '../lib/xmpp-store';
import { smsReady, smsStatus } from '../modules/erevos-sms';
import { currentSpace } from '../lock/keys';
import type { OtherLink } from '../lock/contacts-data';
import { rowHref, RowFace } from './chat-row';
import { Button, Card, Row, Text, TextButton } from './ui';
import { useTheme } from '../theme/context';

// The same person's other chats (#141, lib/person-links.ts), on a contact's card or a chat's own
// screen (app/person.tsx): any chat joined to any other, Erevos's and every network's, only by
// choosing it here, and parted as easily. Each opens on its own network, with its own keys. The
// space's only, as the networks are.

const NETWORK: Record<string, string> = { erevos: 'Erevos', xmpp: 'XMPP', nostr: 'Nostr', matrix: 'Matrix', sms: 'SMS' };

/** A row for an Erevos contact, to show and open it as the home list does. */
function erevosRow(identity: string, name: string): InboxRow {
  return { identity, name, last: '', mine: false, mark: 0, at: 0, unread: 0, timer: 0, imported: false, avatar: null, sms: '', lastSms: false };
}

type Shown = { key: string; name: string; note: string; row: InboxRow | null; open: (() => void) | null; comes?: string; guard?: WayGuard | null };

/** How the chat `key` keeps its messages, as its network says (lib/way-guard.ts); null when not known. */
function guardOf(key: string): WayGuard | null {
  addOwnPersonWays();
  try {
    return personWay(networkOf(key))?.guard?.(key) ?? null;
  } catch {
    return null;
  }
}

/** A way that is the card's own (its Erevos chat, its number's SMS), shown first, as the joined ones are. */
export type OwnWay = Shown;

/** A chat of the person on another network, as the card's top counts and opens it. */
export type JoinedWay = { key: string; network: string; guard: WayGuard | null; open: (() => void) | null };

/**
 * `keys`: the card's names for its joins (lib/person-links.ts cardOwners), or the chat's own (chatKey); the first is the one joined to.
 * `alone`: what shows when there is nothing to join to, no other network being on; nothing without it.
 * `onWays`: told the chats joined, each time they change, for the card's top (its count of ways, Message by the safest).
 * `own`: the card's own ways, shown first in the one list «Where you talk».
 */
export function OtherNetworksCard({ keys, alone = null, onWays, own }: { keys: string[]; alone?: ReactElement | null; onWays?: (ways: JoinedWay[]) => void; own?: OwnWay[] }) {
  const modules = useModules();
  const { colors } = useTheme();
  const [others, setOthers] = useState<OtherLink[] | null>(null);
  const [people, setPeople] = useState<PersonChat[]>([]);
  const [cards, setCards] = useState<ContactCard[]>([]);
  const [sms, setSms] = useState<InboxRow[]>([]);
  const [choosing, setChoosing] = useState(false);
  // The chat chosen to join, shown with what joining it makes before it is joined.
  const [picked, setPicked] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const said = keys.join(' ');
  useEffect(() => {
    const again = () => setTick((n) => n + 1);
    const stops = [onMatrixChange(again), onXmppChange(again), onNostrDmChange(again)];
    return () => stops.forEach((stop) => stop());
  }, []);
  // With the cards' own SMS conversations (#248, lib/card-sms.ts), shown joined and parted as any.
  const read = () => void loadPlace(spacePlace()).then(personLinksOf).then(setOthers, () => setOthers([]));
  useEffect(read, [said]);
  useEffect(() => {
    let active = true;
    void erevosPeople(null).then((list) => active && setPeople(list.map((p) => ({ key: `erevos:${p.identity}`, row: erevosRow(p.identity, p.name), network: 'Erevos' }))));
    return () => {
      active = false;
    };
  }, []);
  // The phone's SMS conversations with one number (#248), once Erevos is its SMS app: those locked with a PIN of their own are not offered.
  const smsOn = modules.has('sms');
  useEffect(() => {
    if (!smsOn || !smsReady() || !smsStatus()?.isDefault) return;
    let open: ReturnType<typeof currentSpace>;
    try {
      open = currentSpace();
    } catch {
      return;
    }
    let active = true;
    void smsRows(open.space, open.key).then(
      (list) => active && setSms(buildInbox([], [], [], Date.now(), list.threads).filter((row) => !row.locked && !!chatKey(row))),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [smsOn]);
  // The contact cards a chat is joined to, by name, only when there are such: those kept in Erevos, and the phone's once Erevos may read them.
  const cardsWanted = !!others?.some((o) => /^(sealed|phone):/.test(o.owner) || /^(sealed|phone):/.test(o.row));
  useEffect(() => {
    if (!cardsWanted) return;
    let active = true;
    void Promise.all([sealedCards(spacePlace()).catch((): ContactCard[] => []), phoneCards().catch((): ContactCard[] => [])]).then(([kept, phone]) => active && setCards([...kept, ...phone]));
    return () => {
      active = false;
    };
  }, [cardsWanted]);

  const xmpp = modules.has('xmpp') ? xmppNow().state : null;
  const nostr = modules.has('nostr') ? nostrDmNow().state : null;
  const matrix = modules.has('matrix') ? matrixNow().state : null;
  const rows: InboxRow[] = [...(xmpp ? xmppInboxRows(xmpp) : []), ...(nostr ? nostrInboxRows(nostr) : []), ...(matrix ? matrixInboxRows(matrix) : []), ...(smsOn ? sms : [])];
  const added = addedPersonChats();
  const chats = new Map<string, PersonChat>();
  for (const chat of [...people, ...rows.map((row) => ({ key: chatKey(row), row, network: row.sms ? 'SMS' : NETWORK[row.network ?? ''] ?? '' })), ...added])
    if (chat.key && !chats.has(chat.key)) chats.set(chat.key, chat);
  // The chats joined that are here now, for the card's top; told only when they change.
  const joinedNow: JoinedWay[] = others
    ? joinedTo(keys, others)
        .filter((key) => chats.has(key))
        .map((key) => ({ key, network: networkOf(key), guard: guardOf(key), open: () => router.push(rowHref(chats.get(key)!.row) as Href) }))
    : [];
  const told = joinedNow.map((way) => `${way.key}=${way.guard ?? ''}`).join(' ');
  const tell = useRef(onWays);
  tell.current = onWays;
  const latest = useRef(joinedNow);
  latest.current = joinedNow;
  useEffect(() => {
    if (others !== null) tell.current?.(latest.current);
  }, [told, others === null]);
  // Only with another network on: Erevos's chats alone are one network, with nothing to join across.
  if (others === null) return null;
  const nothing = rows.length === 0 && added.length === 0 && joinedTo(keys, others).length === 0;
  if (nothing && !own?.length) return alone;

  const cardOf = (key: string): ContactCard | undefined =>
    key.startsWith('sealed:') ? cards.find((c) => c.sealed?.id === key.slice(7)) : key.startsWith('phone:') ? cards.find((c) => c.phone?.lookup === key.slice(6)) : undefined;
  const shown = (key: string): Shown | null => {
    const chat = chats.get(key);
    if (chat) {
      const account = accountOf(key);
      return { key, name: shownName(chat.row), note: account ? `${chat.network} · ${account}` : chat.network, row: chat.row, open: () => router.push(rowHref(chat.row) as Href), guard: guardOf(key) };
    }
    const card = cardOf(key);
    if (card) return { key, name: card.name, note: t('Contact card'), row: null, open: () => router.push(cardHref(card) as Href) };
    // A chat no longer here (its network off, the chat gone, or a card not read yet): still shown, to part it.
    if (/^(sealed|phone):/.test(key) && !cardsWanted) return null;
    return { key, name: accountOf(key) || key, note: [NETWORK[networkOf(key)] ?? networkOf(key), t('Not here now')].filter(Boolean).join(' · '), row: null, open: null };
  };
  const mine = joinedTo(keys, others)
    .map(shown)
    .filter((item): item is Shown => !!item);
  // What a chat already joined to another person brings along when it is joined here.
  const along = (key: string): string => {
    const names = [...personOf([key], others)].filter((other) => other !== key).map((other) => shown(other)?.name ?? '').filter(Boolean);
    return names.length > 0 ? t('Comes with: {names}', { names: names.join(', ') }) : '';
  };
  const person = personOf(keys, others);
  const free = [...chats.values()].filter((chat) => !person.has(chat.key) && !chat.row.invited);

  // How many ways the card has once `key` is joined: its own, those joined now, and `key` with what comes along.
  // Counted as the card's top counts them (FABLE n1): only chats that are here, and the card's own SMS not again once an SMS chat is joined.
  const waysAfter = (key: string) => {
    const joinedThen = new Set([...joinedNow.map((way) => way.key), ...[key, ...personOf([key], others)].filter((other) => chats.has(other))]);
    const smsJoined = [...joinedThen].some((other) => networkOf(other) === 'sms');
    return joinedThen.size + (own ?? []).filter((way) => !(smsJoined && way.key.startsWith('sms:'))).length;
  };
  const join = async (key: string) => {
    await joinPerson(spacePlace(), keys, key).catch(() => undefined);
    setPicked(null);
    setChoosing(false);
    read();
  };
  const part = async (key: string) => {
    // As shown here: a card's own SMS conversation, parted, is kept apart (#248).
    await partPerson(spacePlace(), keys, key, others ?? []).catch(() => undefined);
    read();
  };

  const line = (item: Shown, action: ReactElement | null) => (
    <Row key={item.key}>
      {item.row ? <RowFace row={item.row} size={32} /> : null}
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1}>{item.name}</Text>
        {item.note ? (
          <Text variant="caption" tone="muted" numberOfLines={1} ellipsizeMode="middle">
            {item.note}
          </Text>
        ) : null}
        {/* How it keeps their messages, in one word the same on every network (the unified card). */}
        {item.guard ? (
          <Text variant="caption" color={colors[WAY_TONE[item.guard]]}>
            {wayWord(item.guard, item.note.split(' · ')[0])}
          </Text>
        ) : null}
        {item.comes ? (
          <Text variant="caption">
            {item.comes}
          </Text>
        ) : null}
      </View>
      {action}
    </Row>
  );

  // The card's own ways first, Erevos's chat and its number's SMS, as one list with the joined ones (the unified contact card).
  const ownLines = (own ?? []).map((item) => line(item, item.open ? <Button title={t('Message')} kind="secondary" compact onPress={item.open} /> : null));
  const heading = (
    <Text variant="label" tone="muted">
      {own ? t('Where you talk') : t('On other networks')}
    </Text>
  );
  if (nothing)
    return (
      <Card>
        {heading}
        {ownLines}
      </Card>
    );

  return (
    <Card>
      {heading}
      {ownLines}
      {mine.map((item) => line(item, item.open ? <Button title={t('Message')} kind="secondary" compact onPress={item.open} /> : null))}
      {mine.length > 0 ? (
        <Text variant="caption" tone="muted">
          {t('Each writes on its own network, with its own keys: check them in each chat. Nothing goes on one network for another.')}
        </Text>
      ) : null}
      {/* What joining it makes, before it is joined (the unified contact card): one card with every way. */}
      {picked && shown(picked) ? (
        <>
          {line({ ...shown(picked)!, comes: along(picked) }, null)}
          <Text variant="label">{own ? plural(waysAfter(picked), '1 card · {n} way', '1 card · {n} ways') : plural(waysAfter(picked), '{n} way', '{n} ways')}</Text>
          <Text variant="caption" tone="muted">
            {t('Each way keeps its own encryption, and they come apart again with Not them whenever you like.')}
          </Text>
          <Row wrap>
            <Button title={t('Join into one card')} compact onPress={() => void join(picked)} />
            <TextButton title={t('Cancel')} onPress={() => setPicked(null)} />
          </Row>
        </>
      ) : choosing ? (
        <>
          {free.length === 0 ? <Text tone="muted">{t('No other chat to join.')}</Text> : null}
          {free.map((chat) => {
            const item = shown(chat.key)!;
            const comes = along(chat.key);
            return line({ ...item, comes }, <Button title={t('This is them')} compact onPress={() => setPicked(chat.key)} />);
          })}
          <TextButton title={t('Cancel')} onPress={() => setChoosing(false)} />
        </>
      ) : (
        <Row wrap>
          <Button title={t('Join a chat of theirs')} kind="secondary" compact onPress={() => setChoosing(true)} />
          {mine.map((item) => (
            <TextButton key={item.key} title={t('Not them: {name}', { name: item.name })} onPress={() => void part(item.key)} />
          ))}
        </Row>
      )}
      <Text variant="caption" tone="faint">
        {t('Only you join chats here. Erevos never joins them by a name, a photo or a number that looks the same.')}
      </Text>
    </Card>
  );
}
