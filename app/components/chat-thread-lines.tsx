// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The lines of a chat's thread, the rows of its details, and the chat screen's styles
// (app/chat.tsx).

import { memo, useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, useWindowDimensions, View, type StyleProp, type TextStyle } from 'react-native';
import { isTaped, shownLine } from '../lib/call-lines';
import { voiceDuration } from '../lib/voice';
import { type FileRef } from '../lock/attachment-files';
import { Attachment, comingText } from './attachment';
import { Text, TextButton, Toggle } from './ui';
import { LinkedText } from './linked-text';
import { AlbumGrid } from './album-grid';
import { FoldText } from './fold-text';
import { PHOTO_WIDE } from '../lib/photo-box';
import { useDoubleTap } from './double-tap';
import { PlaceCard, PreviewCard, Quote, Reactions } from './message-parts';
import { PhotoSticker, StickerView } from './stickers';
import { EDITION } from '../lib/edition';
import { PayCard } from './pay-card';
import { AppointmentCard } from './appointment-card';
import { PollCard } from './poll';
import { AirCard, airHere } from './air-card';
import { CardBubble } from './card-share';
import { ChosenMark, chosenStyle } from './select-bar';
import { smsFailed, smsLineId, smsMark } from '../lib/sms-chat';
import { SmsExtras } from './sms-parts';
import { messageLine } from '../lib/message-line';
import { mediaText } from '../lib/imports';
import { sharedLine } from '../lib/chat-share';
import { onceLine } from '../lib/see-once';
import { isImportedSticker, isSound, isVoice } from '../lib/chat-media';
import { type LinkedMessage } from '../lock/archive';
import { radius, space, withAlpha, type Colors } from '../theme/colors';
import { CLEAR_TEXT_SCALES, isClearColors } from '../theme/clear';
import { canReadAloud } from '../lib/read-aloud';
import { ReadButton } from './read-aloud';
import { bubbleStyles, NO_GLOSS, THREAD_FLAT } from '../theme/bubbles';
import { TheirsChosenInks, useColors, useMotion, useTheme } from '../theme/context';
import { litGlow, personInk } from '../lib/person-colour';
import { VoiceWave } from './voice-wave';
import { AnswersPill } from './face-stack';
import { ThreadDay, ThreadRow, ThreadVanish, useThreadView } from './thread-row';
import { useLifted } from './rise';

const NO_PEOPLE: { identity: string }[] = [];
import { type SmsMessage } from '../modules/erevos-sms';
import { press, tap } from '../lib/haptics';
import { t, locale, plural, useLang } from '../lib/i18n';
import { caption, clearWhere, pad, threadCaption, timerLabel, type Message } from '../lib/chat-screen';
import { partLeft, secondsLeft, THREAD_DOT, THREAD_LINE, timeColumn, vanishTick } from '../lib/clear-chat';
import { dayLabel } from '../lib/day-mark';
import { onWhy, whyLine, whyWaits } from '../lib/waiting-why';
import { WAITING } from '../lock/history';

// A round button under the picture in a chat's details, with its name under it.
export function QuickAction({ title, sign, on = false, onPress }: { title: string; sign: string; on?: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected: on }}
      style={({ pressed }) => ({ alignItems: 'center', gap: 6, minWidth: 64, opacity: pressed ? 0.7 : 1 })}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 26,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: on ? colors.primary : colors.surface,
          borderWidth: 1,
          borderColor: on ? colors.primary : withAlpha(colors.border, 0.6),
        }}
      >
        <Text style={{ fontSize: 20, lineHeight: 24, color: on ? colors.onPrimary : colors.accentText }}>{sign}</Text>
      </View>
      <Text variant="caption" tone={on ? undefined : 'muted'}>
        {title}
      </Text>
    </Pressable>
  );
}

// A row in a chat's details: its name, and its value or a switch, with an arrow when it opens more.
export function DetailRow({ title, value, right, checked, open, danger = false, onPress }: {
  title: string;
  value?: string;
  right?: ReactNode;
  /** A switch, on or off, in place of the arrow; the row is read out as a switch. */
  checked?: boolean;
  /** Whether what it opens under it shows; without it, the row goes somewhere or acts at once. */
  open?: boolean;
  danger?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole={checked === undefined ? 'button' : 'switch'}
      accessibilityState={checked !== undefined ? { checked } : open === undefined ? undefined : { expanded: open }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: 48,
        paddingVertical: 6,
        borderRadius: radius.md,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ flex: 1, color: danger ? colors.danger : colors.text }}>{title}</Text>
      {value ? (
        <Text tone="muted" numberOfLines={1} style={{ flexShrink: 1, textAlign: 'right' }}>
          {value}
        </Text>
      ) : null}
      {right}
      {checked !== undefined ? <Toggle on={checked} /> : null}
      {!right && checked === undefined && !danger ? (
        <Text style={{ fontSize: 20, lineHeight: 22, color: colors.textFaint, transform: [{ rotate: open ? '90deg' : '0deg' }] }}>›</Text>
      ) : null}
    </Pressable>
  );
}

/** A step of the search in a chat: to what it found earlier or later, or closing it. */
export function SearchStep({ sign, label, onPress }: { sign: string; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => ({ padding: 6, opacity: pressed ? 0.6 : 1 })}>
      <Text style={{ fontSize: 16, color: colors.accentText }}>{sign}</Text>
    </Pressable>
  );
}

export const dayOf = (at: number) => new Date(at).toDateString();

// A day as the chat's details say it, in the app's language: 21 October 2026.
export function dayText(at: number): string {
  try {
    return new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return new Date(at).toLocaleDateString();
  }
}

export const clock = (at: number) => {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export { dayLabel };

/**
 * Over the first message of each day, in every chat: the day in bold on its own chip, with a line
 * either side, so it stands out from the messages (lib/day-mark.ts says the day).
 */
export function DayMark({ at }: { at: number }) {
  useLang();
  const colors = useColors();
  const thread = useThreadView();
  const label = dayLabel(at);
  // In a Thread, beside the line, where the messages' words are.
  if (thread) return <ThreadDay label={label} />;
  return (
    <View style={dayStyles.row} accessible accessibilityRole="header" accessibilityLabel={label}>
      <View style={[dayStyles.rule, { backgroundColor: colors.border }]} />
      <Text style={[dayStyles.chip, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}>{label}</Text>
      <View style={[dayStyles.rule, { backgroundColor: colors.border }]} />
    </View>
  );
}

const dayStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md, marginBottom: space.sm, paddingHorizontal: space.sm },
  rule: { flex: 1, height: StyleSheet.hairlineWidth * 2 },
  chip: {
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

// What a line of the thread does when pressed, held or laid out (ChatScreen's rowDo).
export type RowActs = {
  play: (message: Message) => void;
  open: (message: Message) => void;
  menu: (message: Message) => void;
  /** A double tap on it: the reaction chosen for that, or taking it back (components/double-tap.ts). */
  react: (message: Message, emoji: string) => void;
  /** Clear view's Read aloud under a message (components/read-aloud.tsx). */
  hear: (message: Message) => void;
  goTo: (peer: string, tag: string) => void;
  vote: (message: Message, option: number) => void;
  /** Ends an appointment of ours. */
  endAppointment: (message: Message) => void;
  paid: (message: Message) => void;
  fasouli: (message: Message) => void;
  placed: (message: Message, y: number) => void;
  smsAgain: (sms: SmsMessage) => void;
  smsMenu: (sms: SmsMessage) => void;
  smsEarlier: () => void;
  smsPlaced: (id: string, y: number) => void;
  importedPlaced: (index: number, message: LinkedMessage, y: number) => void;
  importedMenu: (message: LinkedMessage) => void;
  importedOpen: (file: FileRef) => void;
  importedPlay: (file: FileRef) => void;
  /** While messages are chosen (components/select-bar.tsx): adds it, or takes it out. */
  choose: (message: Message) => void;
  /** Opens a new contact filled with a contact card's (components/card-share.tsx). */
  saveCard: (card: string) => void;
  /** Plays the radio station or TV channel a message is (components/air-card.tsx), and opens the player's screen on it. */
  air: (message: Message) => void;
  airOpen: () => void;
  /** Shows a thread alone, by the tag of its first message. */
  thread: (tag: string) => void;
  /** Takes back the place the contact came onto this phone's relay with (lib/invite-place.ts). */
  takeBack: (message: Message) => void;
  /** Plays a voice message from this part of it, 0 to 1 (#145 Ν). */
  seek: (message: Message, part: number) => void;
  /** The next speed for voice messages. */
  speed: () => void;
};

/** One RowActs that stays the same, doing what the latest render's does. */
export function steadyActs(latest: RefObject<RowActs | null>): RowActs {
  const now = () => latest.current!;
  return {
    play: (message) => now().play(message),
    open: (message) => now().open(message),
    menu: (message) => now().menu(message),
    react: (message, emoji) => now().react(message, emoji),
    hear: (message) => now().hear(message),
    goTo: (peer, tag) => now().goTo(peer, tag),
    vote: (message, option) => now().vote(message, option),
    endAppointment: (message) => now().endAppointment(message),
    paid: (message) => now().paid(message),
    fasouli: (message) => now().fasouli(message),
    placed: (message, y) => now().placed(message, y),
    smsAgain: (sms) => now().smsAgain(sms),
    smsMenu: (sms) => now().smsMenu(sms),
    smsEarlier: () => now().smsEarlier(),
    smsPlaced: (id, y) => now().smsPlaced(id, y),
    importedPlaced: (index, message, y) => now().importedPlaced(index, message, y),
    importedMenu: (message) => now().importedMenu(message),
    importedOpen: (file) => now().importedOpen(file),
    importedPlay: (file) => now().importedPlay(file),
    choose: (message) => now().choose(message),
    saveCard: (card) => now().saveCard(card),
    air: (message) => now().air(message),
    airOpen: () => now().airOpen(),
    thread: (tag) => now().thread(tag),
    takeBack: (message) => now().takeBack(message),
    seek: (message, part) => now().seek(message, part),
    speed: () => now().speed(),
  };
}

/**
 * The line under a message: when it was sent, Forwarded, Edited, and, for ours, its marks, or with
 * «Where the message is, live» on (#139) where it is in words, which fade in anew each time it moves
 * on while the motion effects are on.
 */
function CaptionLine({ message, waits, style }: { message: Message; waits: boolean; style: StyleProp<TextStyle> }) {
  const { look } = useTheme();
  const moving = useMotion();
  const shown = useRef(new Animated.Value(1)).current;
  const was = useRef(message.mark);
  useEffect(() => {
    if (was.current === message.mark) return;
    was.current = message.mark;
    if (!moving || !look.liveWhere) return;
    shown.setValue(0.15);
    Animated.timing(shown, { toValue: 1, duration: 420, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [message.mark, moving, look.liveWhere, shown]);
  // Clear view: the time and where it is are in the line above it (ClearWho), so only the rest here.
  const clear = look.clear;
  // A Thread: the time in the column at the left, where it is in words (threadCaption).
  if (look.chatView === 'thread' && !clear) {
    const said = [message.forwarded ? t('Forwarded') : '', message.edited ? t('Edited') : '', threadCaption(message)].filter(Boolean).join('  ·  ');
    if (!said) return null;
    return (
      <Animated.View style={{ opacity: shown }}>
        <Text style={style}>{said}</Text>
      </Animated.View>
    );
  }
  // What disappears at a set time says so in its own line there, with its bar (ClearVanish, Κ7 3).
  const line = [message.forwarded ? t('Forwarded') : '', message.at && !waits && !clear ? clock(message.at) : '', message.edited ? t('Edited') : '', caption(clear && message.until ? { ...message, until: 0, lasts: 0 } : message, look.liveWhere, clear)].filter(Boolean).join('  ·  ');
  if (clear && !line) return null;
  return (
    <Animated.View style={{ opacity: shown }}>
      <Text style={style}>{line}</Text>
    </Animated.View>
  );
}

/**
 * Clear view's line above a message (Κ4, Κ7 2): who wrote it, and for ours where it is, in words:
 * «Anna», «You. Read by them.». The time stands in its own column at the left (ClearThread).
 */
function ClearWho({ message, name, colors }: { message: Message; name: string; colors: Colors }) {
  const where = clearWhere(message);
  const who = message.mine ? t('You') : name;
  return (
    <Text variant="label" color={message.mine ? colors.text : colors.textMuted} style={message.mine ? { fontWeight: '700' } : undefined} importantForAccessibility="no" accessibilityElementsHidden>
      {where ? `${who}. ${where}.` : who}
    </Text>
  );
}

/** What a screen reader says of a message in Clear view, as one thing (Κ7 2): «You, 15:12, read by them: …». */
export function clearSpoken(message: Message, name: string, why = ''): string {
  const where = clearWhere(message);
  const head = [message.mine ? t('You') : name, message.at ? clock(message.at) : '', where, why].filter(Boolean).join(', ');
  return `${head}: ${message.voice && !isTaped(message) ? t('Voice message, {n} sec.', { n: Math.round(message.voice.ms / 1000) }) : messageLine(message)}`;
}

/**
 * A message in Clear view as a part of a thread (Κ7 2): its time at the left, in a column; a line
 * down the thread with a dot, full for ours and empty for theirs; and the message beside it.
 */
function ClearThread({ message, colors, children }: { message: Message; colors: Colors; children: ReactNode }) {
  const { width, fontScale } = useWindowDimensions();
  const { look } = useTheme();
  // The column is as wide as the time's letters at this size (Clear view's size times the phone's).
  const column = timeColumn(width, CLEAR_TEXT_SCALES[look.clearSize] * fontScale);
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      <Text variant="label" color={colors.textMuted} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} importantForAccessibility="no" accessibilityElementsHidden style={{ width: column, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
        {message.at ? clock(message.at) : ''}
      </Text>
      <View style={{ width: THREAD_DOT, alignItems: 'center' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={{ position: 'absolute', top: 0, bottom: -space.sm, width: THREAD_LINE, backgroundColor: colors.border }} />
        <View
          style={{
            width: THREAD_DOT,
            height: THREAD_DOT,
            borderRadius: THREAD_DOT / 2,
            borderWidth: 3,
            borderColor: message.mine ? colors.primary : colors.text,
            backgroundColor: message.mine ? colors.primary : colors.background,
          }}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2, paddingBottom: space.sm }}>{children}</View>
    </View>
  );
}

/**
 * Under a message that disappears at a set time, in Clear view (Κ7 3): a bar that empties and
 * «Disappears in 58 seconds». With less motion asked, the bar does not move and the words change
 * every ten seconds.
 */
function ClearVanish({ until, lasts, colors }: { until: number; lasts?: number; colors: Colors }) {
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
    <View style={{ gap: 4, alignSelf: 'stretch' }}>
      {part !== null ? (
        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' }} importantForAccessibility="no" accessibilityElementsHidden>
          <View style={{ width: `${Math.round(part * 100)}%`, height: 8, backgroundColor: colors.text }} />
        </View>
      ) : null}
      <Text variant="label" color={colors.text} style={{ fontWeight: '700' }}>
        {words}
      </Text>
    </View>
  );
}

/** A bubble in the thread of Clear view: no box and no line of its own, the thread's dot says whose it is. */
const CLEAR_FLAT = { backgroundColor: 'transparent', borderWidth: 0, borderLeftWidth: 0, borderRadius: 0, paddingHorizontal: 0, paddingLeft: 0, paddingTop: 0, paddingBottom: 0, maxWidth: '100%', alignSelf: 'stretch' } as const;

/** The message in its place in the thread in Clear view (ClearThread), else as it is. */
function Threaded({ clear, thread = false, name = '', message, colors, onLongPress, children }: { clear: boolean; thread?: boolean; name?: string; message: Message; colors: Colors; onLongPress?: () => void; children: ReactNode }) {
  if (clear) {
    return (
      <ClearThread message={message} colors={colors}>
        {children}
      </ClearThread>
    );
  }
  // A Thread (12-12): the same, in the ordinary look (components/thread-row.tsx).
  if (thread) {
    return (
      <ThreadRow at={message.at} mine={message.mine} who={message.mine ? t('You') : name} onLongPress={onLongPress}>
        {children}
      </ThreadRow>
    );
  }
  return <>{children}</>;
}

/** A line in its place in a Thread (components/thread-row.tsx) when `on`, else as it is. */
export function InThread({ on, at, mine, who, whoColor, onLongPress, children }: { on: boolean; at: number; mine: boolean; who: string; whoColor?: string; onLongPress?: () => void; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <ThreadRow at={at} mine={mine} who={who} whoColor={whoColor} onLongPress={onLongPress}>
      {children}
    </ThreadRow>
  );
}

export type LineLook = { styles: ReturnType<typeof makeStyles>; b: ReturnType<typeof bubbleStyles>; colors: Colors; acts: RowActs };

// A message of the thread. It draws again only when what it shows changes, not each time the
// chat does (a voice message playing, a note), which keeps a long thread light to scroll.
export const MessageLine = memo(function MessageLine({ message, quoted, name, newDay, tail, lit, played, photo, taking, stranger = false, plays, canAnswer, waits, choosing = false, chosen = false, answers = 0, answerPeople, holds = false, rate = 1, words, album, said, albumPhotos, albumTaking, chosenOnes, styles, b, colors, acts }: LineLook & {
  message: Message;
  /** Photos sent together with it, itself the first, in a grid (lib/albums.ts); and the words they went with, in the same bubble. */
  album?: Message[];
  said?: Message;
  /** Those photos as they show, how far those that come are, and which of them are chosen. */
  albumPhotos?: Record<string, string>;
  albumTaking?: Record<string, string>;
  chosenOnes?: ReadonlySet<number>;
  /** How fast voice messages play, shown beside the one playing (#145 Ν). */
  rate?: number;
  /** A voice message written out here, shown under it, in memory only. */
  words?: string;
  /** The message it answers, when here. */
  quoted?: Message;
  /** The contact's name. */
  name: string;
  newDay: boolean;
  tail: boolean;
  lit: boolean;
  /** How far it has played, ms, while it is the voice message playing. */
  played: number | null;
  photo?: string;
  taking?: string;
  /** From a message request not accepted yet: its photos and files wait, and its links show no preview. */
  stranger?: boolean;
  /** A sticker among the last of the thread, which moves. */
  plays: boolean;
  /** They have it, so it can be voted on. */
  canAnswer: boolean;
  /** Ours sent for later, its time not come yet (scheduled): it says when it goes, until then. */
  waits: boolean;
  /** Messages are being chosen (components/select-bar.tsx): a tap adds it or takes it out, and nothing in it acts. */
  choosing?: boolean;
  /** It is one of those chosen. */
  chosen?: boolean;
  /** How many answers its thread has, shown under it outside a thread (lib/chat-parts.ts threadSizes). */
  answers?: number;
  /** Who wrote those answers, for their faces (#145 Ι). */
  answerPeople?: { identity: string; name?: string }[];
  /** The line that the contact came onto this phone's relay with its invite, while they are there:
   *  Take back shows under it (lib/invite-place.ts holdsPlace). */
  holds?: boolean;
}) {
  useLang();
  const moving = useMotion();
  // In an Arrive, which says where it is in the thread (components/rise.tsx).
  const lifted = useLifted();
  const ink = message.mine ? [styles.mineText, b.mineText] : [styles.theirsText, b.theirsText];
  const clear = isClearColors(colors);
  // Ours that waits says what stopped its last try, as it happens (lib/waiting-why.ts).
  const held = useSyncExternalStore(onWhy, () => (message.mine && message.mark === WAITING && !message.sending ? whyWaits(message.tag) : null), () => null);
  const why = held ? whyLine(held) : '';
  // Words, a place, a sticker: a double tap reacts.
  const twice = useDoubleTap(canAnswer && !choosing ? (emoji) => acts.react(message, emoji) : undefined);
  // Under photos sent together, the time and the ticks of the one furthest behind.
  const together = [...(album ?? [message]), ...(said ? [said] : [])];
  const slowest = together.reduce((a, m) => (!!m.sending !== !!a.sending ? m.sending : m.mark < a.mark || (m.mark === a.mark && m.at > a.at)) ? m : a);
  // A Thread (12-12): no bubble; the time, a line and a dot at the left, who wrote it above.
  const thread = useThreadView();
  // A sticker, built in or made from a photo, shows on its own, with no bubble.
  const stuck = !!message.sticker || !!message.file?.sticker;
  // Imported chats shared (lib/chat-share.ts): a line where they went or came, and how far they
  // came while they do, then how far their files did (lib/share-rounds.ts). Their messages show
  // ahead of the new ones, as what was imported does.
  if (message.file?.history) {
    const status = !message.mine && message.file.from ? comingText(message.file, taking) : (taking ?? null);
    return (
      <View onLayout={lifted ? undefined : (event) => acts.placed(message, event.nativeEvent.layout.y)}>
        {newDay && message.at ? <DayMark at={message.at} /> : null}
        <Pressable
          onPress={() => (choosing ? acts.choose(message) : acts.open(message))}
          onLongPress={() => {
            press();
            if (choosing) acts.choose(message);
            else acts.menu(message);
          }}
          accessibilityHint={t('Hold for more')}
          style={[chosen ? chosenStyle(colors, 3, 0) : undefined, lit && styles.lit]}
        >
          <Text variant="caption" tone="muted" style={[styles.divider, styles.day]}>
            {[sharedLine(message.file.history, message.mine, name), status].filter(Boolean).join('  ·  ')}
          </Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View onLayout={lifted ? undefined : (event) => acts.placed(message, event.nativeEvent.layout.y)}>
      {newDay && message.at ? <DayMark at={message.at} /> : null}
      <Pressable
        disabled={!choosing || !!album}
        accessible={choosing && !album}
        focusable={choosing}
        onPress={() => acts.choose(message)}
        onLongPress={() => acts.choose(message)}
        accessibilityRole={choosing ? 'checkbox' : undefined}
        accessibilityState={choosing ? { checked: chosen } : undefined}
        accessibilityLabel={choosing ? messageLine(message) : undefined}
        style={chosen ? chosenStyle(colors, 3, 0) : undefined}
      >
        {choosing && !album ? <ChosenMark on={chosen} mine={message.mine} side={space.xs} /> : null}
        <Threaded
          clear={clear}
          thread={thread}
          name={name}
          message={message}
          colors={colors}
          onLongPress={
            choosing
              ? undefined
              : () => {
                  press();
                  acts.menu(message);
                }
          }
        >
        <View pointerEvents={choosing ? (album ? 'box-none' : 'none') : 'auto'}>
          {clear ? <ClearWho message={message} name={name} colors={colors} /> : null}
          <TheirsChosenInks on={!message.mine && !!colors.bubbleTheirs && !thread && !clear}>
          <Pressable
            disabled={choosing}
            onPress={album ? undefined : message.voice ? () => acts.play(message) : message.file ? () => acts.open(message) : twice}
            onLongPress={() => {
              press();
              acts.menu(message);
            }}
            // Clear view: one thing for a screen reader, who, when, where it is, and what it says (Κ7 2).
            accessibilityLabel={clear ? clearSpoken(message, name, why) : undefined}
            accessibilityHint={message.voice ? t('Tap to play, hold for more') : message.file ? t('Tap to open, hold for more') : t('Hold for more')}
            style={[
              styles.bubble,
              message.mine ? b.mine : b.theirs,
              message.file?.kind === 'photo' && !stuck && styles.photoBubble,
              tail && !stuck && (message.mine ? [b.mineTail, styles.mineTail] : [b.theirsTail, styles.theirsTail]),
              stuck && styles.stickerBubble,
              together.some((m) => m.myReaction || m.theirReaction) && styles.reacted,
              clear && CLEAR_FLAT,
              thread && THREAD_FLAT,
              lit && litGlow(message.mine ? colors.primary : personInk(message.peer, colors), moving),
            ]}
          >
            {message.re ? (
              <Quote
                name={quoted ? (quoted.mine ? t('You') : name) : ''}
                line={quoted ? messageLine(quoted) : ''}
                ink={ink}
                onPress={() => acts.goTo(message.peer, message.re!)}
              />
            ) : null}
            {message.shot ? (
              // Said in place of its words, as the line of a nudge is (lib/shot-told.ts).
              <Text style={[ink, { fontStyle: 'italic' }]}>{message.mine ? t('📸 You took a screenshot of this chat') : t('📸 {name} took a screenshot of this chat', { name })}</Text>
            ) : message.sticker ? (
              <>
                <StickerView name={message.sticker} fallback={message.text} play={plays} tap onLongPress={() => acts.menu(message)} />
                {/* The bell sent as a nudge (#192): said under it, who nudged whom. */}
                {message.ping ? (
                  <Text variant="caption" tone="muted" style={{ textAlign: message.mine ? 'right' : 'left' }}>
                    {message.mine ? t('You nudged {name}', { name }) : t('{name} nudged you', { name })}
                  </Text>
                ) : null}
              </>
            ) : message.file?.sticker ? (
              <PhotoSticker uri={photo} status={comingText(message.file, taking)} id={message.file.id} />
            ) : message.place ? (
              <PlaceCard place={message.place} ink={ink} />
            ) : message.pay && EDITION !== 'lite' ? (
              // Erevos Lite has no payment requests (docs/editions.md): one from a contact shows as
              // its words, as an Erevos from before shows it.
              <PayCard
                pay={message.pay}
                mine={message.mine}
                paid={message.paid}
                onPaid={canAnswer ? () => acts.paid(message) : undefined}
                onFasouli={message.pay.r ? () => acts.fasouli(message) : undefined}
                ink={ink}
              />
            ) : message.poll?.w ? (
              <AppointmentCard
                w={message.poll.w}
                tag={message.tag}
                mine={message.mine}
                voters={[{ name, chose: message.theirVote ?? [] }]}
                chose={message.myVote ?? []}
                closed={!!message.closed}
                onChoose={canAnswer ? (option) => acts.vote(message, option) : undefined}
                onEnd={canAnswer && message.mine ? () => acts.endAppointment(message) : undefined}
                ink={ink}
              />
            ) : message.poll ? (
              <PollCard
                poll={message.poll}
                voters={[
                  { name: t('You'), chose: message.myVote ?? [] },
                  { name, chose: message.theirVote ?? [] },
                ]}
                mine={message.myVote ?? []}
                onChoose={canAnswer ? (option) => acts.vote(message, option) : undefined}
                ink={ink}
                ended={!!message.closed}
              />
            ) : message.card ? (
              <CardBubble card={message.card} ink={ink} onSave={() => acts.saveCard(message.card!)} />
            ) : airHere(message) ? (
              <AirCard message={message} ink={ink} onPlay={() => acts.air(message)} onOpen={acts.airOpen} onLongPress={() => acts.menu(message)} />
            ) : message.seenOnce && !message.file ? (
              <Text style={[ink, { fontStyle: 'italic' }]}>{onceLine(message.mine, true, !!message.onceVoice)}</Text>
            ) : album ? (
              <AlbumGrid
                photos={album.map((m) => ({ key: String(m.id), file: m.file, uri: m.file ? albumPhotos?.[m.file.id] : undefined, taking: stranger && m.file?.from ? 'stranger' : albumTaking?.[`${m.peer}|${m.tag}`], goes: m.goes, ...(choosing ? { chosen: !!chosenOnes?.has(m.id) } : {}) }))}
                onOpen={(i) => (choosing ? acts.choose(album[i]) : acts.open(album[i]))}
                onHold={(i) => {
                  press();
                  if (choosing) acts.choose(album[i]);
                  else acts.menu(album[i]);
                }}
              />
            ) : message.file ? (
              <Attachment file={message.file} uri={photo} state={stranger && message.file.from && !taking ? 'stranger' : taking} goes={message.goes} ink={ink} mine={message.mine} />
            ) : message.voice && clear ? (
              // Clear view (Κ7 2): a button with its word and how long it is, in words; no wave to read.
              <View style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' }}>
                  <View style={{ minHeight: 52, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
                    <Text variant="bodyStrong" color={colors.background}>
                      {played !== null ? `❚❚ ${t('Pause')}` : `▶ ${t('Listen')}`}
                    </Text>
                  </View>
                  <Text variant="bodyStrong" style={{ flexShrink: 1 }}>
                    {isTaped(message) ? shownLine(message.text) : t('Voice message, {n} sec.', { n: Math.round(message.voice.ms / 1000) })}
                  </Text>
                </View>
                {words ? (
                  <Text style={[ink, { fontStyle: 'italic' }]} selectable>
                    {words}
                  </Text>
                ) : null}
              </View>
            ) : message.voice ? (
              <View style={{ gap: 4 }}>
                {isTaped(message) ? <Text style={[ink, styles.time]}>{t('Call recording')}</Text> : null}
                <VoiceWave
                  seed={message.tag || String(message.id)}
                  from={message.mine ? undefined : name}
                  said={isTaped(message) ? shownLine(message.text) : undefined}
                  ms={message.voice.ms}
                  played={played}
                  rate={rate}
                  ink={String((StyleSheet.flatten(ink) as TextStyle).color ?? colors.text)}
                  onSeek={(part) => acts.seek(message, part)}
                  onSpeed={acts.speed}
                  round={thread ? { ground: colors.primary, sign: colors.onPrimary } : undefined}
                />
                {words ? (
                  <Text style={[ink, { fontStyle: 'italic', fontSize: 14 }]} selectable>
                    {words}
                  </Text>
                ) : null}
              </View>
            ) : (
              <FoldText text={message.text} style={ink} open={lit}>
                <LinkedText text={shownLine(message.text)} />
              </FoldText>
            )}
            {message.preview && !message.voice && !message.file && !stranger ? <PreviewCard preview={message.preview} ink={ink} /> : null}
            {said ? (
              // The words photos went with: a message of its own, with its own menu.
              <Pressable
                disabled={choosing && !album}
                onPress={choosing ? () => acts.choose(said) : undefined}
                onLongPress={() => {
                  press();
                  if (choosing) acts.choose(said);
                  else acts.menu(said);
                }}
                style={{ maxWidth: PHOTO_WIDE, paddingHorizontal: space.xs, paddingTop: 4, ...(choosing && chosenOnes?.has(said.id) ? { backgroundColor: withAlpha(colors.primary, 0.3) } : {}) }}
              >
                <FoldText text={said.text} style={ink} open={lit}>
                  <LinkedText text={shownLine(said.text)} />
                </FoldText>
              </Pressable>
            ) : null}
            <CaptionLine message={slowest} waits={waits} style={[ink, styles.time, message.mine ? b.mineTime : b.theirsTime, stuck && { color: colors.textMuted }]} />
            {why ? <Text style={[ink, styles.time, message.mine ? b.mineTime : b.theirsTime, stuck && { color: colors.textMuted }]}>{why}</Text> : null}
            {clear && !choosing && canReadAloud() && !message.voice && !message.file && !message.place && !message.poll && !message.air && !message.sticker && !message.shot && message.text ? <ReadButton id={`${message.peer}|${message.tag || message.id}`} onPress={() => acts.hear(message)} /> : null}
            {clear && message.until ? <ClearVanish until={message.until} lasts={message.lasts} colors={colors} /> : null}
            {thread && message.until ? <ThreadVanish until={message.until} lasts={message.lasts} /> : null}
          </Pressable>
          </TheirsChosenInks>
          <Reactions
            signs={together.flatMap((m) => [m.theirReaction, m.myReaction]).filter((sign): sign is string => !!sign)}
            mine={message.myReaction}
            mineSide={message.mine && !thread}
            onPress={() => acts.menu(message)}
          />
        </View>
        </Threaded>
      </Pressable>
      {answers > 0 && !choosing ? (
        <AnswersPill count={answers} people={answerPeople ?? NO_PEOPLE} mine={message.mine && !thread} onPress={() => acts.thread(message.tag)} />
      ) : null}
      {holds && !choosing ? (
        <View style={{ alignSelf: message.mine ? 'flex-end' : 'flex-start', paddingHorizontal: space.sm }}>
          <TextButton title={t('Take back')} onPress={() => acts.takeBack(message)} />
        </View>
      ) : null}
    </View>
  );
});

// An SMS or MMS with their number among the thread's messages, drawn again only when it changes.
export const SmsLine = memo(function SmsLine({ sms: m, earlier, newDay, tail, lit, name = '', styles, b, colors, acts }: LineLook & {
  sms: SmsMessage;
  /** The contact's name, over theirs in a Thread. */
  name?: string;
  /** The first SMS read, with a way to ask for earlier ones above it. */
  earlier: boolean;
  newDay: boolean;
  tail: boolean;
  lit: boolean;
}) {
  useLang();
  const liveWhere = useTheme().look.liveWhere;
  const thread = useThreadView();
  const lifted = useLifted();
  const id = smsLineId(m);
  const ink = m.mine ? [styles.mineText, b.mineText] : [styles.theirsText, b.theirsText];
  return (
    <View onLayout={lifted ? undefined : (event) => acts.smsPlaced(id, event.nativeEvent.layout.y)}>
      {earlier ? <TextButton title={t('Show earlier SMS')} onPress={acts.smsEarlier} /> : null}
      {newDay ? <DayMark at={m.at} /> : null}
      <InThread on={thread} at={m.at} mine={m.mine} who={m.mine ? t('You') : name} onLongPress={() => acts.smsMenu(m)}>
      <Pressable
        onPress={smsFailed(m) ? () => acts.smsAgain(m) : undefined}
        onLongPress={() => acts.smsMenu(m)}
        accessibilityHint={smsFailed(m) ? t('Tap to send it again.') : t('Hold for more')}
        style={[
          styles.bubble,
          m.mine ? b.mine : b.theirs,
          tail && (m.mine ? [b.mineTail, styles.mineTail] : [b.theirsTail, styles.theirsTail]),
          styles.sms,
          thread && THREAD_FLAT,
          lit && styles.lit,
        ]}
      >
        {(m.pictures ?? []).map((p) => (
          <Image key={p.uri} source={{ uri: p.uri }} style={styles.smsPicture} resizeMode="cover" accessibilityLabel={t('Picture')} />
        ))}
        {m.text ? (
          <FoldText text={m.text} style={ink} open={lit}>
            <LinkedText text={m.text} />
          </FoldText>
        ) : null}
        <SmsExtras m={m} ink={ink} />
        {/* Marked plain: what the SMS screen says of every SMS, and its marks. */}
        <Text style={[ink, styles.time, m.mine ? b.mineTime : b.theirsTime]}>
          {[m.kind === 'mms' ? t('MMS (not encrypted)') : t('SMS (not encrypted)'), thread ? '' : clock(m.at), m.mine ? smsMark(m.state, liveWhere || thread) : ''].filter(Boolean).join('  ·  ')}
        </Text>
        {smsFailed(m) ? <Text style={[styles.time, { color: colors.danger }]}>{t('Tap to send it again.')}</Text> : null}
      </Pressable>
      </InThread>
    </View>
  );
});

// A message of what was imported, among the thread's as if it had always been one of them: its day,
// its bubble and tail, its photos as they come near, its sounds played where they are. It is only
// to read: held, it is copied or its file opened. It draws again only when what it shows changes:
// of the photos read, only its own are looked at.
export const ImportedLine = memo(
  function ImportedLine({ message, index, sender, name = '', newDay, tail, lit, photos, playing, played, styles, b, colors, acts }: LineLook & {
    message: LinkedMessage;
    /** The contact's name, over theirs in a Thread when no sender is given. */
    name?: string;
    /** Its place in what was imported. */
    index: number;
    /** Who wrote it, over the first of their run in an imported group; or nothing. */
    sender: string;
    newDay: boolean;
    tail: boolean;
    lit: boolean;
    /** The photos read, by their file's id. */
    photos: Record<string, string>;
    /** Its sound playing (the file's id), and how far, ms. */
    playing: string | null;
    played: number;
  }) {
    useLang();
    const thread = useThreadView();
    const lifted = useLifted();
    const ink = message.mine ? [styles.mineText, b.mineText] : [styles.theirsText, b.theirsText];
    const missing = mediaText(message.media);
    // A sticker shows on its own, with no bubble, as the thread's do.
    const stuck = !message.text && !missing && message.files.length === 1 && isImportedSticker(message.files[0]);
    const pictures = !stuck && message.files.length > 0 && message.files.every((file) => file.kind === 'photo');
    const menu = () => acts.importedMenu(message);
    return (
      <View onLayout={lifted ? undefined : (event) => acts.importedPlaced(index, message, event.nativeEvent.layout.y)}>
        {newDay ? <DayMark at={message.at} /> : null}
        <InThread on={thread} at={message.at} mine={message.mine} who={message.mine ? t('You') : sender || name} onLongPress={menu}>
        <Pressable
          onLongPress={menu}
          accessibilityHint={t('Hold for more')}
          style={[
            styles.bubble,
            message.mine ? b.mine : b.theirs,
            pictures && styles.photoBubble,
            tail && !stuck && (message.mine ? [b.mineTail, styles.mineTail] : [b.theirsTail, styles.theirsTail]),
            stuck && styles.stickerBubble,
            thread && THREAD_FLAT,
            lit && styles.lit,
          ]}
        >
          {sender && !thread ? <Text style={[ink, styles.sender]}>{sender}</Text> : null}
          {message.files.map((file, n) =>
            isSound(file) ? (
              <Pressable key={`${file.id}-${n}`} onPress={() => acts.importedPlay(file)} onLongPress={menu} accessibilityRole="button" accessibilityHint={t('Tap to play, hold for more')}>
                <Text style={ink}>
                  {playing === file.id
                    ? `■  ${t('Playing, {time}', { time: voiceDuration(played) })}`
                    : `▶  ${isVoice(file) ? t('Voice message') : file.name}`}
                </Text>
              </Pressable>
            ) : (
              <Pressable key={`${file.id}-${n}`} onPress={() => acts.importedOpen(file)} onLongPress={menu} accessibilityRole="button" accessibilityHint={t('Tap to open, hold for more')}>
                {stuck ? <PhotoSticker uri={photos[file.id]} id={file.id} /> : <Attachment file={file} uri={photos[file.id]} ink={ink} />}
              </Pressable>
            ),
          )}
          {message.text ? (
            <FoldText text={message.text} style={ink} open={lit}>
              <LinkedText text={message.text} />
            </FoldText>
          ) : null}
          {missing ? <Text style={[ink, styles.files]}>{t('{files}, not imported', { files: missing })}</Text> : null}
          {message.at && !thread ? <Text style={[ink, styles.time, message.mine ? b.mineTime : b.theirsTime, stuck && { color: colors.textMuted }]}>{clock(message.at)}</Text> : null}
        </Pressable>
        </InThread>
      </View>
    );
  },
  (was, now) =>
    (Object.keys(now) as (keyof typeof now)[]).every((key) => key === 'photos' || was[key] === now[key]) &&
    now.message.files.every((file) => was.photos[file.id] === now.photos[file.id]),
);


export const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    // The wide home's pane (#139 Δ3): the chat and, beside it, the contact's details.
    withPanel: { flex: 1, flexDirection: 'row' },
    fill: { flex: 1 },
    sidePanel: { width: 340, borderLeftWidth: 1 },
    container: {
      flex: 1,
      paddingHorizontal: space.lg,
      paddingTop: space.sm,
      gap: space.sm,
      backgroundColor: colors.ground,
    },
    kicker: {
      paddingHorizontal: space.md,
    },
    // The chat's bar at the top, across the screen and behind the status bar, on the bars' glass.
    topBar: {
      marginHorizontal: -space.lg,
      backgroundColor: colors.sheet,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    // The buttons' own room (44 across, the icon in the middle) spaces them, so the name has the rest.
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 60,
    },
    // The contact's picture and name: tapped, it shows or hides the chat's details.
    who: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 6,
      paddingLeft: 2,
      paddingRight: 2,
      borderRadius: radius.lg,
    },
    name: {
      fontSize: 17,
      lineHeight: 22,
    },
    // ⋯ keeps apart from the calls beside it, so a slip on it calls no one.
    moreGap: {
      marginLeft: space.sm,
    },
    // Hidden chats' links at the bar's end, apart from each other and from the screen's edge.
    headerLinks: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.lg,
      paddingRight: space.lg,
    },
    pressed: {
      backgroundColor: colors.surfacePressed,
    },
    subtitle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    onlineDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    monoName: {
      fontFamily: 'monospace',
      fontSize: 16,
    },
    monoSmall: {
      fontFamily: 'monospace',
      fontSize: 11,
    },
    section: {
      gap: space.sm,
    },
    // A group of the chat's details, on a card.
    panel: {
      gap: space.sm,
      padding: space.md,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: withAlpha(colors.border, 0.5),
    },
    // A line in the middle, under New chat's QR code (app/chat.tsx).
    centered: {
      textAlign: 'center',
    },
    faces: {
      gap: space.md,
      paddingVertical: 2,
    },
    face: {
      width: 64,
      alignItems: 'center',
      gap: 4,
    },
    ring: {
      padding: 3,
      borderRadius: 30,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    ringOn: {
      borderColor: colors.primary,
    },
    faceName: {
      fontSize: 12,
      maxWidth: 64,
      textAlign: 'center',
    },
    grow: {
      flex: 1,
      // A browser's field otherwise keeps its own width and pushes the button beside it out.
      minWidth: 0,
    },
    // Under the messages: the message bar (components/composer.tsx), across the screen, and the
    // panel "+" opens under it.
    dock: {
      marginHorizontal: -space.lg,
      marginTop: -space.xs,
    },
    // The chat's details between the title and the messages: they give way, and scroll, when the
    // keyboard leaves too little room, so the message field stays in view.
    top: {
      flexGrow: 0,
      flexShrink: 1,
    },
    topContent: {
      gap: space.sm,
    },
    thread: {
      flex: 1,
    },
    threadContent: {
      gap: 3,
      paddingVertical: space.sm,
    },
    hello: {
      alignItems: 'center',
      gap: space.md,
      paddingTop: space.xxl * 2,
      paddingHorizontal: space.xl,
    },
    bubble: {
      maxWidth: '82%',
      paddingTop: space.sm,
      paddingBottom: 6,
      paddingHorizontal: space.md,
      gap: 2,
    },
    // A message with reactions leaves room for them under it.
    reacted: {
      marginBottom: 0,
    },
    // A sticker stands on its own, with no bubble behind it.
    stickerBubble: {
      ...NO_GLOSS,
      backgroundColor: 'transparent',
      borderWidth: 0,
      paddingHorizontal: 0,
      shadowOpacity: 0,
      elevation: 0,
    },
    // The search in the chat, over its thread.
    searchBar: {
      paddingHorizontal: space.lg,
      paddingBottom: space.xs,
      gap: space.xs,
    },
    // A message found, or starred, in the chat's details.
    found: {
      gap: 2,
      paddingVertical: space.sm,
    },
    // One of the phone's SMS among the messages: edged, as it is plain (lib/sms-chat.ts).
    sms: {
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.warning,
    },
    smsPicture: {
      width: 220,
      height: 220,
      borderRadius: radius.md,
      backgroundColor: colors.border,
    },
    // A message gone to, lit a moment.
    lit: {
      borderWidth: 2,
      borderColor: colors.primary,
    },
    // A photo fills its bubble, with a thin edge.
    photoBubble: {
      paddingTop: 4,
      paddingHorizontal: 4,
    },
    // The last message of a run leaves room before the next run (its corner: theme/bubbles.ts).
    mineTail: {
      marginBottom: space.sm,
    },
    theirsTail: {
      marginBottom: space.sm,
    },
    divider: {
      alignSelf: 'center',
      textAlign: 'center',
    },
    day: {
      marginVertical: space.sm,
      paddingHorizontal: space.md,
      paddingVertical: 3,
      borderRadius: radius.pill,
      backgroundColor: withAlpha(colors.surfaceAlt, 0.7),
      overflow: 'hidden',
      fontSize: 12,
    },
    sender: {
      fontSize: 13,
      fontWeight: '700',
    },
    files: {
      fontSize: 13,
      fontStyle: 'italic',
    },
    time: {
      fontSize: 11,
      alignSelf: 'flex-end',
    },
    mineText: {
      fontSize: 15,
      lineHeight: 21,
    },
    theirsText: {
      fontSize: 15,
      lineHeight: 21,
    },
    note: {
      color: colors.accentText,
      paddingHorizontal: 2,
    },
    // A chat's details, over the chat.
    sheetBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingHorizontal: space.lg,
      paddingVertical: space.xs,
    },
    sheetContent: {
      gap: space.sm,
      paddingHorizontal: space.lg,
      width: '100%',
      maxWidth: 640,
      alignSelf: 'center',
    },
    hero: {
      alignItems: 'center',
      gap: space.xs,
      paddingTop: space.md,
      paddingBottom: space.sm,
    },
    heroName: {
      textAlign: 'center',
      marginTop: space.sm,
    },
    badge: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      borderWidth: 3,
      borderColor: colors.ground,
    },
    badgeText: {
      fontSize: 14,
      lineHeight: 18,
      color: colors.onPrimary,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.md,
      paddingBottom: space.sm,
    },
    mediaTabs: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.sm,
      paddingBottom: space.sm,
    },
    groupTitle: {
      paddingHorizontal: space.xs,
      marginTop: space.sm,
    },
    group: {
      gap: space.xs,
      paddingVertical: space.xs,
      paddingHorizontal: space.md,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: withAlpha(colors.border, 0.5),
    },
    groupGap: {
      marginTop: space.md,
    },
    rowMore: {
      gap: space.sm,
      paddingBottom: space.sm,
    },
    importedChat: {
      gap: 2,
      paddingTop: space.sm,
    },
    rule: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    // The signs and colours offered for a contact's picture.
    signs: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    sign: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: 'transparent',
    },
    signOn: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceAlt,
    },
    signText: {
      fontSize: 22,
      lineHeight: 28,
    },
    swatch: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: colors.border,
    },
    swatchOn: {
      borderWidth: 3,
      borderColor: colors.text,
    },
    safety: {
      fontSize: 15,
      lineHeight: 24,
    },
  });
