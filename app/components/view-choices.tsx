// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Appearance's two choices of how things read (his card 12-12 «Ναι, και τα δύο»): the home as a List
// as the People map (lib/people-map.ts) or as a stack of cards (lib/home-cards.ts), and the chats in Bubbles or as a Thread
// (components/thread-row.tsx). Each is a pair of cards with a small picture of it; one line under
// each pair says what the other one is. Not shown in Clear view, which keeps its own list and thread.
// In a chat's own Appearance, ChatViewHere: Bubbles or Thread for that chat alone, or as the whole
// app (#209: one chat as a Thread, the rest in Bubbles).

import { router, type Href } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';

import { CARD_PAINT } from '../lib/card-face';
import { wordLines } from '../lib/clear-word';
import { tap } from '../lib/haptics';
import { t } from '../lib/i18n';
import { radius, space, withAlpha, type Colors } from '../theme/colors';
import { useTheme } from '../theme/context';
import { type ChatView, type ChatViewHere as Here, type HomeView, type Look } from '../theme/look';
import { Button, SectionTitle, Text } from './ui';

type Mini = 'list' | 'map' | 'stack' | 'bubbles' | 'thread';

/** The small picture on a card: drawn of plain shapes in the look's colours, for the eye only. */
function MiniPicture({ kind, colors }: { kind: Mini; colors: Colors }) {
  const faint = withAlpha(colors.text, 0.18);
  const box = { height: 72, alignSelf: 'stretch' as const, borderRadius: radius.md, backgroundColor: colors.background, overflow: 'hidden' as const, padding: 8 };
  if (kind === 'list') {
    return (
      <View style={[box, { gap: 7 }]}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: i === 0 ? colors.primary : faint }} />
            <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: faint }} />
          </View>
        ))}
      </View>
    );
  }
  if (kind === 'stack') {
    return (
      <View style={[box, { padding: 0, paddingTop: 8, paddingHorizontal: 8 }]}>
        {(['graphite', 'brick', 'petrol', 'wine'] as const).map((colour, i) => (
          <View key={colour} style={{ height: 30, marginTop: i === 0 ? 0 : -14, borderRadius: 8, backgroundColor: CARD_PAINT[colour].ground, borderTopWidth: 1, borderColor: withAlpha('#FFFFFF', 0.3), paddingHorizontal: 7, paddingTop: 6 }}>
            <View style={{ width: '45%', height: 4, borderRadius: 2, backgroundColor: withAlpha('#FFFFFF', 0.8) }} />
          </View>
        ))}
      </View>
    );
  }
  if (kind === 'map') {
    const ring = (size: number, dashed: boolean) => (
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderStyle: dashed ? 'dashed' : 'solid', borderColor: withAlpha(colors.text, 0.3) }} />
    );
    const dot = (x: number, y: number, on = false) => <View style={{ position: 'absolute', left: x, top: y, width: 10, height: 10, borderRadius: 5, backgroundColor: on ? colors.primary : withAlpha(colors.text, 0.45) }} />;
    return (
      <View style={[box, { alignItems: 'center', justifyContent: 'center', padding: 0 }]}>
        {ring(66, true)}
        {ring(44, true)}
        {ring(24, false)}
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
          <View style={{ position: 'absolute', left: '50%', top: '50%' }}>
            {dot(-17, -14, true)}
            {dot(8, -26)}
            {dot(14, 6)}
            {dot(-30, 8)}
          </View>
        </View>
      </View>
    );
  }
  if (kind === 'bubbles') {
    return (
      <View style={[box, { gap: 6, justifyContent: 'center' }]}>
        <View style={{ width: '62%', height: 14, borderRadius: 7, backgroundColor: withAlpha(colors.text, 0.22) }} />
        <View style={{ width: '55%', height: 14, borderRadius: 7, alignSelf: 'flex-end', backgroundColor: colors.primary }} />
        <View style={{ width: '40%', height: 14, borderRadius: 7, backgroundColor: withAlpha(colors.text, 0.22) }} />
      </View>
    );
  }
  return (
    <View style={[box, { flexDirection: 'row', gap: 6 }]}>
      <View style={{ width: 2, marginLeft: 4, backgroundColor: withAlpha(colors.primary, 0.45) }} />
      <View style={{ flex: 1, gap: 9, justifyContent: 'center', marginLeft: -10 }}>
        {[false, true, false].map((mine, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: mine ? colors.primary : colors.textMuted, backgroundColor: mine ? colors.primary : colors.background }} />
            <View style={{ width: i === 1 ? '70%' : '55%', height: 5, borderRadius: 3, backgroundColor: faint }} />
          </View>
        ))}
      </View>
    </View>
  );
}

// The web has no adjustsFontSizeToFit (react-native-web cuts the line with «…»): there the card's
// words are drawn smaller from the start, so the widest line of any language fits a 360 px phone's
// third of a row (FABLE! φ2, #209). Each line is at most CARD_LINE_MOST letters (checks).
const WEB = Platform.OS === 'web';
export const CARD_LINE_MOST = 11;

function ViewCard({ kind, label, on, onPress }: { kind: Mini; label: string; on: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => {
        if (on) return;
        tap();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ checked: on, selected: on }} aria-checked={on}
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        gap: space.sm,
        padding: space.sm,
        borderRadius: radius.lg,
        borderWidth: on ? 3 : 1,
        borderColor: on ? colors.primary : colors.border,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <MiniPicture kind={kind} colors={colors} />
      </View>
      {/* Three cards to a row on a 360 dp phone leave about 80 px for the words (FABLE! φ2, #209):
          each line is drawn on its own, split between words, and made smaller until it fits, so
          «Όπως όλη η εφαρμογή» or «✓ Επιλεγμένο» is never cut in the middle of a word. */}
      <View>
        {wordLines(label).map((line, at) => (
          <Text key={at} variant="bodyStrong" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={WEB ? { textAlign: 'center', fontSize: 13 } : { textAlign: 'center' }}>
            {line}
          </Text>
        ))}
      </View>
      {on ? (
        <Text variant="caption" color={colors.accentText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={WEB ? { textAlign: 'center', fontSize: 11 } : { textAlign: 'center' }}>
          {`✓ ${t('Chosen')}`}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function ViewChoices({ look, setLook }: { look: Look; setLook: (patch: Partial<Look>) => void }) {
  const home: { key: HomeView; label: string }[] = [
    { key: 'list', label: t('List') },
    { key: 'map', label: t('People map') },
    { key: 'stack', label: t('Stack of cards') },
  ];
  const chats: { key: ChatView; label: string }[] = [
    { key: 'bubbles', label: t('Bubbles') },
    { key: 'thread', label: t('Thread') },
  ];
  return (
    <>
      <SectionTitle title={t('Home screen')} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: space.sm }}>
        {home.map((one) => (
          <ViewCard key={one.key} kind={one.key} label={one.label} on={look.homeView === one.key} onPress={() => setLook({ homeView: one.key })} />
        ))}
      </View>
      <Text variant="caption" tone="faint">
        {t('The People map shows those you spoke with lately nearer the middle. The list is always a tap away, at the top of the home screen.')}
      </Text>
      {look.homeView === 'stack' ? (
        <>
          <Text variant="caption" tone="faint">
            {t('The stack has what you choose: what is not read, a chat, the Agenda, your photos. A tap opens a card in its place.')}
          </Text>
          <Button title={t('Cards of the home screen')} kind="secondary" compact onPress={() => router.push('/home-cards' as Href)} />
        </>
      ) : null}
      <SectionTitle title={t('Chats')} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: space.sm }}>
        {chats.map((one) => (
          <ViewCard key={one.key} kind={one.key} label={one.label} on={look.chatView === one.key} onPress={() => setLook({ chatView: one.key })} />
        ))}
      </View>
      <Text variant="caption" tone="faint">
        {t('The Thread puts the messages on a line of time: the time at the left, a full dot for yours, an empty one for theirs.')}
      </Text>
    </>
  );
}

/** In a chat's Appearance: how this chat alone reads (#209), or as the whole app reads its chats (`app`). */
export function ChatViewHere({ here, app, setHere }: { here: Here; app: ChatView; setHere: (here: Here) => void }) {
  const choices: { key: Here; kind: ChatView; label: string }[] = [
    { key: 'app', kind: app, label: t('As the whole app') },
    { key: 'bubbles', kind: 'bubbles', label: t('Bubbles') },
    { key: 'thread', kind: 'thread', label: t('Thread') },
  ];
  return (
    <>
      <SectionTitle title={t('This chat')} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: space.sm }}>
        {choices.map((one) => (
          <ViewCard key={one.key} kind={one.kind} label={one.label} on={here === one.key} onPress={() => setHere(one.key)} />
        ))}
      </View>
      <Text variant="caption" tone="faint">
        {t('Bubbles or a Thread for this chat alone; the other chats read as the whole app does.')}
      </Text>
    </>
  );
}
