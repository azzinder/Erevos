// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardAvoidingView } from '../components/keyboard';
import { Button, Chip, Row, Text } from '../components/ui';
import { t } from '../lib/i18n';
import { networkOf, personOf } from '../lib/person-links';
import { defaultWay, personTimeline, personWay, viewKeys, type PersonMessage } from '../lib/person-thread';
import { addOwnPersonWays } from '../lib/person-ways';
import { loadPlace, onSealedChange, spacePlace } from '../lib/sealed-contacts';
import { spaceChats } from '../lib/space-chats';
import { useScreenParams } from '../lib/pane-route';
import { isOwner, type OtherLink } from '../lock/contacts-data';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';

// One chat per person (#245, lib/person-thread.ts): every chat joined to one person (#141), of
// any network, as one view, each message with its network's mark, newest at the bottom. What is
// written goes by the network of their last message, or the one chosen by a tap on its chip, and
// goes from here as a text of that chat does (his card: straight, text only); files, voice and
// answers stay in each chat's own screen. A message tapped opens its own chat. Opened from home,
// each of the person's chats is read. Only the space's chats, never one locked with a PIN of its
// own, nor of a network turned off: a hidden place's are never joined, so they never show here.

/** The most messages the view draws: the latest. */
const SHOWN = 300;

export default function PersonChat() {
  addOwnPersonWays();
  const colors = useColors();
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
      void loadPlace(place).then((data) => live && setLinks(data.others), () => live && setLinks([]));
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
  useEffect(() => {
    const networks = [...new Set(keys.map(networkOf))];
    const stops = networks.map((network) => personWay(network)?.onChange?.(() => setAgain((n) => n + 1)));
    return () => stops.forEach((stop) => stop?.());
  }, [keys]);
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
  const scroll = useRef<ScrollViewInstance>(null);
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
  if (!given || (links && keys.length === 0)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.ground, padding: space.xl }}>
        <Text tone="muted">{t('This person has no chats here to show.')}</Text>
      </View>
    );
  }
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.ground }}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.xs }}>
        <Text variant="title" numberOfLines={1}>{name || t('One chat')}</Text>
        <Text tone="muted">{t('Every chat of this person, of every network, in one place.')}</Text>
      </View>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: space.lg, gap: space.sm }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        {timeline.length === 0 ? <Text tone="muted">{t('No messages yet.')}</Text> : null}
        {timeline.map((m) => (
          <Pressable
            key={`${m.key}|${m.id}`}
            accessibilityRole="button"
            accessibilityHint={t('Opens its own chat')}
            onPress={() => personWay(m.via)?.open(m.key)}
            style={{
              alignSelf: m.mine ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              backgroundColor: m.mine ? (colors.bubbleMine ?? colors.primarySoft) : (colors.bubbleTheirs ?? colors.surface),
              borderRadius: radius.lg,
              paddingHorizontal: space.md,
              paddingVertical: space.sm,
              gap: 2,
            }}
          >
            <Text variant="caption" tone="muted">
              {`${wayName(m.key)} · ${new Date(m.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`}
            </Text>
            <Text selectable>{m.text || (m.files?.[0]?.voice ? t('Voice message') : m.files?.length ? m.files[0].name || t('A file') : m.call ? t('A call') : '')}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: insets.bottom + space.sm, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.border }}>
        {note ? <Text tone="muted">{note}</Text> : null}
        <Row wrap>
          <Text tone="muted">{t('Goes by')}</Text>
          {keys.length > 1 ? <Chip label={wayName(way)} selected onPress={next} /> : <Text>{wayName(way)}</Text>}
        </Row>
        <Row>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={t('Message')}
            placeholderTextColor={colors.textFaint}
            multiline
            style={{ flex: 1, color: colors.text, backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: space.md, paddingVertical: space.sm, maxHeight: 120 }}
          />
          <Button title={t('Send')} compact loading={sending} disabled={!draft.trim() || sending} onPress={() => void send()} />
        </Row>
      </View>
    </KeyboardAvoidingView>
  );
}
