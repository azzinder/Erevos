// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { personLinksOf } from '../lib/card-sms';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatScreen } from '../components/chat-look';
import { clock, DayMark, makeStyles as lineStyles } from '../components/chat-thread-lines';
import { Composer } from '../components/composer';
import { KeyboardPaddedView } from '../components/keyboard';
import { NetworkListScreen, THREAD_FOOT, useNetworkList } from '../components/network-list';
import { useListRise } from '../components/rise';
import { Chip, Row, Text } from '../components/ui';
import { newDayAt } from '../lib/day-mark';
import { messageTo } from '../lib/greet-name';
import { t } from '../lib/i18n';
import type { NetworkRow } from '../lib/network-rows';
import { networkOf, personOf } from '../lib/person-links';
import { defaultWay, personTimeline, personWay, viewKeys, type PersonMessage } from '../lib/person-thread';
import { addOwnPersonWays } from '../lib/person-ways';
import { loadPlace, onSealedChange, spacePlace } from '../lib/sealed-contacts';
import { spaceChats } from '../lib/space-chats';
import { useScreenParams } from '../lib/pane-route';
import { isOwner, type OtherLink } from '../lock/contacts-data';
import { bubbleStyles } from '../theme/bubbles';
import { space } from '../theme/colors';
import { useTheme } from '../theme/context';

// One chat per person (#245, lib/person-thread.ts): every chat joined to one person (#141), of
// any network, as one view drawn as an Erevos chat is (#248: its bubbles, days and message bar),
// each message with its network's mark, opened at the newest. What is
// written goes by the network of their last message, or the one chosen by a tap on its chip, and
// goes from here as a text of that chat does (his card: straight, text only); files, voice and
// answers stay in each chat's own screen. A message tapped opens its own chat. Opened from home,
// each of the person's chats is read. Only the space's chats, never one locked with a PIN of its
// own, nor of a network turned off: a hidden place's are never joined, so they never show here.

/** The most messages the view draws: the latest. */
const SHOWN = 300;

/** The one view, in the space's look, as a chat of a network is (components/chat-look.tsx). */
export default function PersonChatScreen() {
  return (
    <ChatScreen chat={null} header>
      <PersonChat />
    </ChatScreen>
  );
}

const idOf = (m: PersonMessage) => `${m.key}|${m.id}`;
const isMine = (m: PersonMessage) => m.mine;
const atOf = (m: PersonMessage) => m.at;

function PersonChat() {
  addOwnPersonWays();
  const { colors, look } = useTheme();
  const styles = useMemo(() => lineStyles(colors), [colors]);
  const b = useMemo(() => bubbleStyles(look.bubbles, colors, look.textSize, look.chatView), [look.bubbles, colors, look.textSize, look.chatView]);
  const insets = useSafeAreaInsets();
  const params = useScreenParams<{ key?: string; name?: string }>();
  const given = typeof params.key === 'string' && isOwner(params.key) ? params.key : '';
  const name = typeof params.name === 'string' ? params.name.slice(0, 200) : '';
  const [links, setLinks] = useState<OtherLink[] | null>(null);
  // Read as the screen shows, each time: a space opened after it was drawn is read then too.
  const [looked, setLooked] = useState(0);
  useEffect(() => {
    let live = true;
    const read = () => {
      // With no space open (closing, or at the lock), nothing is read: it throws.
      let place;
      try {
        place = spacePlace();
      } catch {
        return;
      }
      // With the cards' own SMS conversations (#248, lib/card-sms.ts).
      void loadPlace(place).then(personLinksOf).then((links) => live && setLinks(links), () => live && setLinks([]));
    };
    read();
    const stop = onSealedChange(read);
    return () => {
      live = false;
      stop();
    };
  }, [looked]);
  const [timeline, setTimeline] = useState<PersonMessage[]>([]);
  const [again, setAgain] = useState(0);
  // The person's chats this edition reaches and has on, the given one first; never one locked
  // with a PIN of its own (lib/person-thread.ts viewKeys): read again as anything changes.
  const keysText = links && given ? viewKeys(given, personOf([given], links)).join('\n') : '';
  const keys = useMemo(() => (keysText ? keysText.split('\n') : []), [keysText]);
  useEffect(() => {
    let live = true;
    void Promise.all(keys.map(async (key) => ({ key, messages: await personWay(networkOf(key))!.history(key).catch(() => []) }))).then(
      (parts) => live && setTimeline(personTimeline(parts).slice(-SHOWN)),
    );
    return () => {
      live = false;
    };
  }, [keys, again]);
  // Heard from every network of theirs, a chat left out too: one whose PIN is read only once heard
  // (an SMS conversation's, lib/person-ways.ts) comes in when it is not locked (FABLE! f1).
  const networksText = links && given ? [...new Set([given, ...personOf([given], links)].map(networkOf))].filter((network) => personWay(network)).sort().join(' ') : '';
  useEffect(() => {
    const networks = networksText ? networksText.split(' ') : [];
    const stops = networks.map((network) => personWay(network)?.onChange?.(() => setAgain((n) => n + 1)));
    return () => stops.forEach((stop) => stop?.());
  }, [networksText]);
  // Opened before the space's Erevos chats were read, they show as soon as they are.
  useEffect(() => {
    let live = true;
    void spaceChats().then(
      () => live && setAgain((n) => n + 1),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      setLooked((n) => n + 1);
      setAgain((n) => n + 1);
    }, []),
  );
  const [chosen, setChosen] = useState<string | null>(null);
  const way = chosen && keys.includes(chosen) ? chosen : defaultWay(timeline, keys);
  const [draft, setDraft] = useState('');
  const next = () => setChosen(keys[(keys.indexOf(way) + 1) % keys.length] ?? null);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');
  // A text goes straight from here, as its own chat sends one. A network that sends no text from
  // here opens its own chat with the words in its field; one that failed (an XMPP chat with no
  // OMEMO on their side) keeps them here and says so, as below.
  const send = async () => {
    const words = draft.trim();
    const through = personWay(networkOf(way));
    if (!words || !through || sending) return;
    setNote('');
    if (!through.send) {
      setDraft('');
      through.open(way, words);
      return;
    }
    setSending(true);
    try {
      await through.send(way, words);
      setDraft('');
      setAgain((n) => n + 1);
    } catch {
      // Not opened with the words: a network's failed message may wait in its chat to go again,
      // and the same words sent there too would go twice. They stay here, and a tap on a message
      // of that network opens its chat.
      setNote(t('It did not go. It may wait in its own chat to be sent again: your words stay here.'));
    } finally {
      setSending(false);
    }
  };
  const wayName = (key: string) => personWay(networkOf(key))?.name ?? networkOf(key);
  // The thread is the one message list of every chat (components/network-list.tsx): it opens at
  // its last message (#248), with the arrows to its start and its end.
  const opening = `person:${given}`;
  const parts = useNetworkList({ opening, messages: timeline, idOf, mine: isMine, atOf, unread: 0 });
  const rise = useListRise(opening, timeline.length > 0);
  // What only each chat's own screen sends (a voice message, a file) says so, and where.
  const elsewhere = () => setNote(t('Voice messages, files and answers go in each chat: tap a message of theirs to open its chat.'));
  const drawRow = (row: NetworkRow<PersonMessage>, i: number) => {
    const m = row.message;
    const ink = m.mine ? [styles.mineText, b.mineText] : [styles.theirsText, b.theirsText];
    const nextOne = timeline[i + 1];
    const tail = !nextOne || nextOne.mine !== m.mine || newDayAt(m.at, nextOne.at);
    const words = m.text || (m.files?.[0]?.voice ? t('Voice message') : m.files?.length ? m.files[0].name || t('A file') : m.call ? t('A call') : '');
    return (
      <View>
        {newDayAt(timeline[i - 1]?.at, m.at) ? <DayMark at={m.at} /> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('Opens its own chat')}
          onPress={() => personWay(m.via)?.open(m.key)}
          style={[styles.bubble, m.mine ? b.mine : b.theirs, tail && (m.mine ? [b.mineTail, styles.mineTail] : [b.theirsTail, styles.theirsTail])]}
        >
          <Text style={ink} selectable>
            {words}
          </Text>
          <Text style={[ink, styles.time, m.mine ? b.mineTime : b.theirsTime]}>{`${wayName(m.key)}  ·  ${clock(m.at)}`}</Text>
        </Pressable>
      </View>
    );
  };
  if (!given || (links && keys.length === 0)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.ground, padding: space.xl }}>
        <Text tone="muted">{t('This person has no chats here to show.')}</Text>
      </View>
    );
  }
  return (
    <KeyboardPaddedView bottom={insets.bottom} style={{ flex: 1 }}>
      <NetworkListScreen
        opening={opening}
        top={
          <Text variant="title" numberOfLines={1}>
            {name || t('One chat')}
          </Text>
        }
        ground={colors.ground}
        parts={parts}
        renderRow={drawRow}
        rise={rise}
        footRoom={THREAD_FOOT}
        head={
          <Text variant="caption" tone="muted">
            {t('Every chat of this person, of every network, in one place.')}
          </Text>
        }
        foot={
          <>
            {note ? (
              <Text variant="caption" tone="muted">
                {note}
              </Text>
            ) : null}
            {keys.length > 1 ? (
              <Row wrap>
                <Text variant="caption" tone="muted">
                  {t('Goes by')}
                </Text>
                <Chip label={wayName(way)} selected onPress={next} />
              </Row>
            ) : null}
            <Composer
              value={draft}
              onChangeText={setDraft}
              placeholder={name ? messageTo(name) : t('Message')}
              to={name}
              maxLength={4000}
              enterSends
              onSend={() => void send()}
              voice={{ recording: false, start: elsewhere, stop: () => undefined }}
              panelOpen={false}
              onPanel={(open) => open && elsewhere()}
            />
          </>
        }
      />
    </KeyboardPaddedView>
  );
}
