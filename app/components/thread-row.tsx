// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A chat read as a Thread (Νήμα, his card 12-12 «Ναι, και τα δύο», Appearance → Chats): no bubbles;
// the time in a column at the left, a thin line down the chat with a dot for each message, full in
// the accent for ours and empty for theirs, and above each message who wrote it, «You» or the name.
// Only how each line looks changes: the menu, reactions, answers and swipes stay as they are. Clear
// view keeps its own, larger thread (chat-thread-lines.tsx ClearThread).

import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { partLeft, secondsLeft, timeColumn, vanishTick } from '../lib/clear-chat';
import { plural, t } from '../lib/i18n';
import { pad, timerLabel } from '../lib/chat-screen';
import { space, withAlpha, type Colors } from '../theme/colors';
import { useMotion, useTheme } from '../theme/context';
import { TEXT_SCALE } from '../theme/look';
import { Text } from './ui';

/** The thread's dot, and how thick its line is. */
export const THREAD_VIEW_DOT = 14;
export const THREAD_VIEW_LINE = 2;

/** Whether the chats read as a Thread here: chosen in Appearance, and never in Clear view, which has its own. */
export function threadOn(look: { chatView: string; clear: boolean }): boolean {
  return look.chatView === 'thread' && !look.clear;
}

export function useThreadView(): boolean {
  return threadOn(useTheme().look);
}

const clockOf = (at: number) => {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** The colour of the thread's line: a soft accent, so it reads as one with the dots. */
export function threadLine(colors: Colors): string {
  return withAlpha(colors.primary, 0.45);
}

/** How wide the column of times is: 66 dp, 58 on a narrow phone, wider as the letters grow. */
function useTimeColumn(): number {
  const { width, fontScale } = useWindowDimensions();
  const { look } = useTheme();
  return timeColumn(width, (TEXT_SCALE[look.textSize] ?? 1) * fontScale);
}

/**
 * One message in the Thread: its time at the left, the line with its dot, and beside them who wrote
 * it and the message. `who` is «You» or the sender's name; `whoColor` a group member's own colour.
 * For a screen reader the time is said with who wrote it; the dot and the line are for the eye.
 * `onLongPress`: holding anywhere on the line, its time and who wrote it too, opens the message's
 * menu (#207): with no bubble around it, the words alone were a narrow place to hold.
 */
export function ThreadRow({ at, mine, who, whoColor, onLongPress, children }: { at: number; mine: boolean; who: string; whoColor?: string; onLongPress?: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  const column = useTimeColumn();
  const time = at ? clockOf(at) : '';
  return (
    // Never a stop of its own for Tab on a computer (FABLE! φ2): the message's own Pressable is.
    // react-native-web reads tabIndex before focusable, so both are said.
    <Pressable onLongPress={onLongPress} disabled={!onLongPress} accessible={false} focusable={false} tabIndex={-1} style={{ flexDirection: 'row', gap: space.sm, cursor: 'auto' }}>
      <Text
        variant="caption"
        color={colors.textFaint}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        importantForAccessibility="no"
        accessibilityElementsHidden
        style={{ width: column, textAlign: 'right', fontVariant: ['tabular-nums'], paddingTop: 1 }}
      >
        {time}
      </Text>
      <View style={{ width: THREAD_VIEW_DOT, alignItems: 'center' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={{ position: 'absolute', top: 0, bottom: -space.md, width: THREAD_VIEW_LINE, backgroundColor: threadLine(colors) }} />
        <View
          style={{
            marginTop: 2,
            width: THREAD_VIEW_DOT,
            height: THREAD_VIEW_DOT,
            borderRadius: THREAD_VIEW_DOT / 2,
            borderWidth: 2,
            borderColor: mine ? colors.primary : colors.textMuted,
            backgroundColor: mine ? colors.primary : colors.background,
            boxShadow: mine ? `0px 0px 8px ${withAlpha(colors.primary, 0.6)}` : undefined,
          }}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2, paddingBottom: space.md }}>
        <Text variant="label" color={whoColor ?? (mine ? colors.accentText : colors.textMuted)} numberOfLines={1} accessibilityLabel={time ? `${who}, ${time}` : who} style={{ fontWeight: '600' }}>
          {who}
        </Text>
        {children}
      </View>
    </Pressable>
  );
}

/** A day's heading in the Thread (Yesterday, Today): beside the line, where the messages' words are. */
export function ThreadDay({ label }: { label: string }) {
  const { colors } = useTheme();
  const column = useTimeColumn();
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }} accessible accessibilityRole="header" accessibilityLabel={label}>
      <View style={{ width: column }} />
      <View style={{ width: THREAD_VIEW_DOT, alignItems: 'center' }}>
        <View style={{ position: 'absolute', top: 0, bottom: 0, width: THREAD_VIEW_LINE, backgroundColor: threadLine(colors) }} />
      </View>
      <Text variant="label" color={colors.textMuted} style={{ flex: 1, paddingTop: space.md, paddingBottom: space.md, fontWeight: '700' }}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Under a message that disappears at a set time, in the Thread: a bar of the accent that empties,
 * and «Disappears in 58 seconds». With less motion asked, no bar, and the words change every ten seconds.
 */
export function ThreadVanish({ until, lasts }: { until: number; lasts?: number }) {
  const { colors } = useTheme();
  const still = !useMotion();
  const [now, setNow] = useState(() => Date.now());
  const left = secondsLeft(until, now, still);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setNow(Date.now()), vanishTick(left, still));
    return () => clearTimeout(timer);
  }, [now, left, still]);
  const part = still ? null : partLeft(until, lasts, now);
  const words = left < 60 ? plural(left, 'Disappears in {n} second', 'Disappears in {n} seconds') : t('Disappears in {time}', { time: timerLabel(left) });
  return (
    <View style={{ gap: 4, alignSelf: 'stretch', maxWidth: 320, marginTop: 2 }}>
      {part !== null ? (
        <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' }} importantForAccessibility="no" accessibilityElementsHidden>
          <View style={{ width: `${Math.round(part * 100)}%`, height: 4, backgroundColor: colors.primary }} />
        </View>
      ) : null}
      <Text variant="caption" color={colors.textMuted}>
        {words}
      </Text>
    </View>
  );
}
