// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { matrixInboxRows, nostrInboxRows, shownName, xmppInboxRows, type InboxRow } from '../lib/inbox';
import { t } from '../lib/i18n';
import { matrixNow, onMatrixChange } from '../lib/matrix-store';
import { useModules } from '../lib/modules';
import { nostrDmNow, onNostrDmChange } from '../lib/nostr-dm-store';
import { accountOf, joinable, joinedTo, networkOf, type OtherNetwork } from '../lib/person-links';
import { linkOther, loadPlace, spacePlace } from '../lib/sealed-contacts';
import { onXmppChange, xmppNow } from '../lib/xmpp-store';
import type { OtherLink } from '../lock/contacts-data';
import { rowHref, RowFace } from './chat-row';
import { Button, Card, Row, Text, TextButton } from './ui';

// The person's chats on other networks, on their card (#141, lib/person-links.ts): each opens on its
// own network, with its own keys; one is joined only by choosing it here, and parted as easily.
// The space's only, as the networks are.

const NETWORK: Record<OtherNetwork, string> = { xmpp: 'XMPP', nostr: 'Nostr', matrix: 'Matrix' };

export function OtherNetworksCard({ owners }: { owners: string[] }) {
  const owner = owners[0];
  const modules = useModules();
  const [others, setOthers] = useState<OtherLink[] | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [, setTick] = useState(0);
  useEffect(() => {
    const again = () => setTick((n) => n + 1);
    const stops = [onMatrixChange(again), onXmppChange(again), onNostrDmChange(again)];
    return () => stops.forEach((stop) => stop());
  }, []);
  const read = () =>
    void loadPlace(spacePlace()).then(
      async (data) => {
        // Joins kept under the card's other names (a contact moved between the phone and Erevos) move to its lasting one.
        const moved = data.others.filter((o) => o.owner !== owner && owners.includes(o.owner));
        for (const o of moved) await linkOther(spacePlace(), owner, o.row, true).catch(() => undefined);
        setOthers(data.others.map((o) => (owners.includes(o.owner) ? { ...o, owner } : o)));
      },
      () => setOthers([]),
    );
  useEffect(read, [owners.join(' ')]);

  const xmpp = modules.has('xmpp') ? xmppNow().state : null;
  const nostr = modules.has('nostr') ? nostrDmNow().state : null;
  const matrix = modules.has('matrix') ? matrixNow().state : null;
  const rows: InboxRow[] = [...(xmpp ? xmppInboxRows(xmpp) : []), ...(nostr ? nostrInboxRows(nostr) : []), ...(matrix ? matrixInboxRows(matrix) : [])];
  if (rows.length === 0 || others === null) return null;
  const mine = joinedTo(owners, others)
    .map((identity) => rows.find((row) => row.identity === identity))
    .filter((row): row is InboxRow => !!row);
  const free = joinable(rows, others);

  const join = async (row: InboxRow, on: boolean) => {
    await linkOther(spacePlace(), owner, row.identity, on).catch(() => undefined);
    setChoosing(false);
    read();
  };

  return (
    <Card>
      <Text variant="label" tone="muted">
        {t('On other networks')}
      </Text>
      {mine.map((row) => (
        <Row key={row.identity}>
          <RowFace row={row} size={32} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1}>{shownName(row)}</Text>
            <Text variant="caption" tone="muted" numberOfLines={1} ellipsizeMode="middle">
              {`${NETWORK[networkOf(row.identity)!]} · ${accountOf(row.identity)}`}
            </Text>
          </View>
          <Button title={t('Message')} kind="secondary" compact onPress={() => router.push(rowHref(row) as Href)} />
        </Row>
      ))}
      {mine.length > 0 ? (
        <Text variant="caption" tone="muted">
          {t('Each writes on its own network, with its own keys: check them in each chat. Nothing goes on one network for another.')}
        </Text>
      ) : null}
      {choosing ? (
        <>
          {free.length === 0 ? <Text tone="muted">{t('No other chat to join: each is joined to a card already.')}</Text> : null}
          {free.map((row) => (
            <Row key={row.identity}>
              <RowFace row={row} size={32} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1}>{shownName(row)}</Text>
                <Text variant="caption" tone="muted" numberOfLines={1} ellipsizeMode="middle">
                  {`${NETWORK[networkOf(row.identity)!]} · ${accountOf(row.identity)}`}
                </Text>
              </View>
              <Button title={t('This is them')} compact onPress={() => void join(row, true)} />
            </Row>
          ))}
          <TextButton title={t('Cancel')} onPress={() => setChoosing(false)} />
        </>
      ) : (
        <Row wrap>
          <Button title={t('Join a chat of theirs')} kind="secondary" compact onPress={() => setChoosing(true)} />
          {mine.map((row) => (
            <TextButton key={row.identity} title={t('Not them: {name}', { name: shownName(row) })} onPress={() => void join(row, false)} />
          ))}
        </Row>
      )}
      <Text variant="caption" tone="faint">
        {t('Only you join chats here. Erevos never joins them by a name, a photo or a number that looks the same.')}
      </Text>
    </Card>
  );
}
