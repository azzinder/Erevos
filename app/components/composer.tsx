// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useIsFocused } from 'expo-router';
import { createContext, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { ActivityIndicator, Animated, BackHandler, Easing, Keyboard, LayoutAnimation, Platform, Pressable, ScrollView, TextInput, View, useWindowDimensions, type AccessibilityActionEvent, type GestureResponderEvent, type NativeSyntheticEvent, type TextInputKeyPressEvent, type TextStyle, type HostInstance, type TextInputInstance } from 'react-native';

import Reanimated, { cancelAnimation, Easing as Curve, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { MicGlow } from './mic-glow';
import { FLIP_AWAY_MS, FLIP_BACK_MS, GLIDE_MS, MORE_CLOSE_MS, MORE_OPEN_MS, panelOrder, quickOrder, tileColor, TILE_COLUMNS, quickTiles } from '../lib/composer-quick';
import { withDictated } from '../lib/dictate';
import { press, tap } from '../lib/haptics';
import { t } from '../lib/i18n';
import { setMicMode, useMicMode, type MicMode } from '../lib/mic-mode';
import { QUALITIES, qualityNote } from '../lib/photo-quality';
import type { PhotoQuality } from '../lib/pick-photo';
import { canWriteOut } from '../lib/speech';
import { MAX_VOICE_MS } from '../lib/voice';
import { slashMatches, slashTyped, type SlashCommand } from '../lib/slash-commands';
import { radius, shape, space, withAlpha, type Colors } from '../theme/colors';
import { CLEAR_TARGET } from '../theme/clear';
import { ClearWord } from './clear-word';
import { useMotion, useTheme } from '../theme/context';
import { glossOf } from '../theme/bubbles';
import { glassLift, glassSide } from '../theme/glass';

import { DictateSheet } from './dictate-sheet';
import { useGlassBlur, useGlassLift } from './glass';
import { GlassUnder, useGlassGround } from './glass-blur';
import { Rise } from './rise';
import { BackIcon, BellIcon, CameraIcon, CheckIcon, ChevronIcon, CloseIcon, DictateIcon, FileIcon, LaterIcon, LockIcon, MicIcon, PencilIcon, PersonIcon, PhotoIcon, PlaceIcon, PlusIcon, PollIcon, QuietIcon, SendIcon, ShieldIcon, SmileIcon, SmsIcon, StopwatchIcon, TalkieIcon, VideoIcon } from './icons';
import { dismissKeyboard } from './keyboard';
import { buttonColors, Chip, fontStyle, Text, Toggle } from './ui';
import { ScreenModal } from './behind-lock';

// The message bar under a chat's thread, a contact's (app/chat.tsx) or a group's (components/group-chat.tsx):
// one floating bar of glass with "+" for the panel under it, the field, the sticker button at the
// field's end, the stopwatch for a message that disappears (contacts' chats only), and one round
// button: the microphone, held to record a voice message, which turns into the send arrow once
// something is typed. Held down, the arrow offers more ways to send (without sound, later, …),
// which TalkBack offers as actions too. What the next message is (an answer to one, sent later,
// Talkie, disappearing) shows in strips inside the top of the bar, the answer above the rest.
//
// "+" opens the panel where the keyboard would be, so the bar and what is typed stay in view: what
// to send (photo, camera, file, sticker, place, poll) as a grid of tiles, then how it goes, as rows.
// While the panel is open "+" is a cross that closes it, and tapping the field closes it too.
//
// The microphone records only while it is held. Sliding left lets go of the recording; sliding up
// locks it, so it goes on with the finger lifted, until Send, Cancel or Stop (to listen first, where
// the chat offers it). A press just after the arrow turned back into the microphone (a double tap on send) does nothing, and a
// screen reader starts and stops recording with a tap each, as holding is hard with one.

/** How long after the send arrow turns back into the microphone a press on it does nothing, ms. */
const MIC_REST_MS = 600;
// Let go of the microphone sooner than this, where it can also write, and it was a tap: its menu opens.
const MIC_TAP_MS = 250;

// What the microphone can do, in its menu (lib/mic-mode.ts).
const MIC_MODES: { mode: MicMode; icon: ComponentType<{ color: string; size?: number }>; title: () => string; hint: () => string }[] = [
  { mode: 'voice', icon: MicIcon, title: () => t('Voice message'), hint: () => t('Hold the microphone to record, and let go to send.') },
  { mode: 'write', icon: DictateIcon, title: () => t('Speak to write'), hint: () => t('Hold the microphone, and the words go into the field.') },
];
/** How far left the finger slides, holding the microphone, to let go of the recording, px. */
const CANCEL_SLIDE = 96;
/** The English word of each command (#145 Π), which works in every language too. */
const SLASH_ENGLISH: Record<string, string> = { place: 'location', reminder: 'reminder', poll: 'poll', outing: 'outing', vanish: 'disappear' };

/** How far up the finger slides, holding the microphone, to lock the recording on, px. */
const LOCK_SLIDE = 72;
/** The bar's corners where the style rounds them; square styles keep theirs. */
const BAR_ROUND = 26;
const TILE_SIDE = 52;
const TILE_ROUND = 17;

/** The icons the panel's tiles and rows, and the send arrow's menu, are drawn with. */
export type ComposerIcon = 'photo' | 'video' | 'camera' | 'file' | 'sticker' | 'place' | 'poll' | 'timer' | 'talkie' | 'later' | 'sms' | 'quiet' | 'collection' | 'contact' | 'sketch' | 'nudge' | 'appointment';

const ICONS: Record<ComposerIcon, ComponentType<{ color: string; size?: number }>> = {
  photo: PhotoIcon,
  video: VideoIcon,
  camera: CameraIcon,
  file: FileIcon,
  sticker: SmileIcon,
  place: PlaceIcon,
  poll: PollIcon,
  appointment: LaterIcon,
  timer: StopwatchIcon,
  talkie: TalkieIcon,
  later: LaterIcon,
  sms: SmsIcon,
  quiet: QuietIcon,
  collection: LockIcon,
  contact: PersonIcon,
  sketch: PencilIcon,
  nudge: BellIcon,
};

type QuickPlaces = ReturnType<typeof quickTiles<ComposerTile>>;
const NO_QUICK: QuickPlaces = { top: [], bottom: [], overClose: null, overMic: null };

/**
 * The open panel tells the bar its tiles, for the round buttons that rise in the empty field's place (#150).
 * While those buttons show (`onBar`, their keys), the panel stays out of view until «⋯» asks for the rest
 * (`more`, his word 12-10 on APK 127), and then shows only what is not on the bar.
 */
const QuickTiles = createContext<{ tell: (tiles: ComposerTile[], ways: ComposerTile[]) => void; onBar: string[] | null; more: boolean; hide: boolean } | null>(null);

/** Something to send, a tile of the panel's grid. */
export interface ComposerTile {
  key: string;
  title: string;
  icon: ComposerIcon;
  onPress: () => void;
}

/** A way for the next message to go, a row of the panel under its tiles. */
export interface ComposerWay {
  key: string;
  title: string;
  /** One line under the title, cut short where it does not fit, so what matters goes first. */
  description: string;
  icon: ComposerIcon;
  /** A grey tile, not the accent's: the one way that is not end-to-end encrypted (an SMS). */
  plain?: boolean;
  /** What it is set to, beside its arrow ("Off", "1 hour"). */
  value?: string;
  /** A switch in place of the arrow, on or off. */
  on?: boolean;
  onPress: () => void;
}

/** A way to send what is typed, in the send arrow's menu. */
export interface SendWay {
  key: string;
  title: string;
  icon: ComposerIcon;
  /** Said by a screen reader, and nowhere else. */
  hint?: string;
  onPress: () => void;
}

/** The microphone: `start` once it is pressed, `stop` once let go, or `stop(true)` to let the recording go. */
export interface VoiceControl {
  /** While it records (the recorder is ready). */
  recording: boolean;
  start: () => void;
  stop: (cancel: boolean) => void;
  /** Stops a locked recording and keeps it to listen to before it goes (`heard`); none, no Stop. */
  keep?: () => void;
  /** Stops a locked recording for a moment, or goes on with it, true when it did; none where it cannot. */
  pause?: (on: boolean) => boolean;
}

/** A voice message recorded and kept, to listen to first: it goes on Send, or is deleted. */
export interface Heard {
  ms: number;
  playing: boolean;
  onPlay: () => void;
  onSend: () => void;
  onDelete: () => void;
}

/** The next message disappears, `seconds` after it is read, until turned off. */
export interface Vanish {
  on: boolean;
  seconds: number;
  /** The times it can be, and how each is said. */
  choices: number[];
  label: (seconds: number) => string;
  onToggle: () => void;
  onChoose: (seconds: number) => void;
}

/** The message of ours the bar gives new words, by its line, and how to stop editing it. */
export interface Editing {
  line: string;
  onClose: () => void;
}

/** The message the next one answers, and who wrote it. */
export interface Answering {
  name: string;
  line: string;
  onPress: () => void;
  onClose: () => void;
}

/** A tint of the accent, or Nocturne's wash where the style draws lines instead of fills. */
function tint(colors: Colors, alpha: number): string {
  return shape.lines ? colors.surfacePressed : withAlpha(colors.primary, alpha);
}

/** A round button the size of a finger: 44 across at least. */
export function IconButton({ label, word, onPress, onLongPress, children, state, role = 'button', width = 44, disabled }: {
  label: string;
  /** The word under it in Easy-read view, when shorter than the label (#201). */
  word?: string;
  onPress: () => void;
  onLongPress?: () => void;
  children: ReactNode;
  state?: { checked?: boolean; expanded?: boolean };
  role?: 'button' | 'switch';
  width?: number;
  disabled?: boolean;
}) {
  const { colors, look } = useTheme();
  // Clear view (Κ2): no button is a sign alone; its word under it, and 56 dp at least.
  const clear = look.clear;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={state}
      style={({ pressed }) => ({
        ...(clear ? { minWidth: Math.max(width, CLEAR_TARGET), maxWidth: 112, flexShrink: 1, minHeight: CLEAR_TARGET, paddingHorizontal: 4, paddingVertical: 4, gap: 2, borderRadius: radius.md } : { width, height: 44, borderRadius: radius.pill > 100 ? 22 : radius.pill }),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.surfacePressed : 'transparent',
        opacity: disabled ? 0.45 : 1,
      })}
    >
      {children}
      {clear ? <ClearWord word={word ?? label} color={colors.text} /> : null}
    </Pressable>
  );
}

/**
 * The round Send of a bar of its own, as the chat bar's (app/sms.tsx): it leaves the field the
 * width a word would take, on a narrow phone with large letters too. `busy`: a spinner in its place.
 */
export function SendDisc({ onPress, onLongPress, disabled, busy }: { onPress: () => void; onLongPress?: () => void; disabled?: boolean; busy?: boolean }) {
  const { colors } = useTheme();
  const button = buttonColors('primary', colors);
  return (
    <Pressable
      onPress={
        disabled
          ? undefined
          : () => {
              press();
              onPress();
            }
      }
      onLongPress={onLongPress}
      delayLongPress={350}
      disabled={(disabled && !onLongPress) || busy}
      accessibilityRole="button"
      accessibilityLabel={t('Send')}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={({ pressed }) => [
        disc(button.line),
        { backgroundColor: pressed ? button.pressed : button.bg, opacity: disabled ? 0.45 : 1 },
        shape.glow && !disabled ? { boxShadow: `0px 0px 14px ${withAlpha(colors.primary, 0.55)}` } : null,
      ]}
    >
      {busy ? <ActivityIndicator color={button.fg} /> : <SendIcon color={button.fg} cut={button.line ? 'transparent' : button.bg} size={22} />}
    </Pressable>
  );
}

/** A strip inside the top of the bar: what the next message is. `first`: the topmost, rounded as the bar. */
function Strip({ first, icon, children, onClose, closeLabel, ground }: {
  first: boolean;
  /** Its own ground, in place of the accent's: a soft warning. */
  ground?: string;
  icon?: ReactNode;
  children: ReactNode;
  onClose: () => void;
  closeLabel: string;
}) {
  const { colors } = useTheme();
  const top = Math.max(0, Math.min(BAR_ROUND, radius.xl) - 4);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: 40,
        paddingLeft: space.md,
        borderTopLeftRadius: first ? top : Math.min(10, radius.md),
        borderTopRightRadius: first ? top : Math.min(10, radius.md),
        borderBottomLeftRadius: Math.min(10, radius.md),
        borderBottomRightRadius: Math.min(10, radius.md),
        backgroundColor: ground ?? tint(colors, 0.18),
      }}
    >
      {icon}
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        style={({ pressed }) => ({ width: 44, height: 44, marginVertical: -2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
      >
        <CloseIcon color={colors.accentText} size={18} />
      </Pressable>
    </View>
  );
}

/** The small mark of a soft warning in a strip: a ring with "!" in it. */
function WarnDot({ color }: { color: string }) {
  return (
    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text variant="caption" color={color} style={[fontStyle('700'), { fontSize: 12, lineHeight: 14 }]}>
        !
      </Text>
    </View>
  );
}

/** A word in a strip that does something: Try again, Change the words. */
function StripAction({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={({ pressed }) => ({ minHeight: 28, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Text variant="label" color={colors.accentText} style={{ fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A minute and its seconds: 0:07. */
const clockOf = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export interface ComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  /** Who it goes to, in a contact's chat: a screen reader says «Send to Anna» (Clear view, Κ2). */
  to?: string;
  maxLength: number;
  /** Enter sends what is typed (a contact's chat), or starts a new line (a group). */
  enterSends?: boolean;
  /** ↑ in the empty field, on a computer: puts the last message of ours in it to change; false when there is none. */
  onEditLast?: () => boolean;
  onSend: () => void;
  /** Held down, the send arrow offers these; so do TalkBack's actions on it. */
  sendWays?: SendWay[];
  voice: VoiceControl;
  /** Talkie is on: the microphone's hold plays on their phone as it comes, until `onOff`. */
  talkie?: { on: boolean; onOff: () => void } | null;
  vanish?: Vanish | null;
  answering?: Answering | null;
  /** The bar edits one of ours: what it sends gives that message new words. */
  editing?: Editing | null;
  /** The next message goes later: `line` says when. */
  later?: { line: string; onCancel: () => void } | null;
  onSticker?: () => void;
  /** The last message did not go, and is back in the field: `line` says why; Try again sends it. */
  problem?: { line: string; onAgain: () => void; onClose: () => void } | null;
  /** Nothing or only texts go now: `line` says that writing goes on as usual, and what waits. */
  waiting?: { line: string; onClose: () => void } | null;
  /** A voice message stopped to listen to first. */
  heard?: Heard | null;
  /** What "/" at the start of the field lists (#145 Π, lib/slash-commands.ts). */
  commands?: SlashCommand[];
  /** What "+" opens under the bar (ComposerPanel). */
  panel?: ReactNode;
  panelOpen: boolean;
  /** The panel opens or closes; `writing`: it closes as the field, or the stickers, took its place, not to leave what was chosen in it. */
  onPanel: (open: boolean, writing?: boolean) => void;
}

export function Composer({
  value,
  onChangeText,
  placeholder,
  to,
  maxLength,
  enterSends = false,
  onEditLast,
  onSend,
  sendWays = [],
  voice,
  talkie,
  vanish,
  answering,
  editing,
  later,
  onSticker,
  problem,
  waiting,
  heard,
  commands = [],
  panel,
  panelOpen,
  onPanel,
}: ComposerProps) {
  const { colors, look, scheme } = useTheme();
  const blur = useGlassBlur();
  const barGround = useGlassGround();
  const window = useWindowDimensions();
  const input = useRef<TextInputInstance>(null);
  const bar = useRef<HostInstance>(null);
  const canSend = value.trim().length > 0;
  const button = buttonColors('primary', colors);
  // Dictation (components/dictate-sheet.tsx): open, and what is in the field as the words come.
  const [dictating, setDictating] = useState(false);
  const typed = useRef(value);
  typed.current = value;
  const canDictate = canWriteOut();
  // What the microphone does when held (lib/mic-mode.ts): a tap on it opens a menu to choose.
  // With Talkie on, or where nothing can be written out, it only records, as before.
  const micMode = useMicMode();
  const micChooses = canDictate && !talkie?.on;
  const micWrites = micChooses && micMode === 'write';
  // A press is a tap until it is held this long; then it records, or listens to write.
  const pressing = useRef<ReturnType<typeof setTimeout> | null>(null);
  function dictated(words: string) {
    onChangeText(withDictated(typed.current, words, maxLength));
    // The field takes the keyboard, so the words can be changed at once.
    setTimeout(() => input.current?.focus(), 350);
  }
  // While the microphone is held (or, for a screen reader, on), from when, and how far it slid left.
  const [holding, setHolding] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [since, setSince] = useState(0);
  const [now, setNow] = useState(0);
  const [slide, setSlide] = useState(0);
  // Slid up so far (to lock), and locked: it records on with the finger lifted.
  const [rise, setRise] = useState(0);
  const [locked, setLocked] = useState(false);
  // When a locked recording was paused, or 0 while it records.
  const [pausedAt, setPausedAt] = useState(0);
  const held = useRef({ on: false, tapped: false, ignored: false, x: 0, y: 0, locked: false, stopPress: false });
  // A press on the microphone before then does nothing (just after sending).
  const restUntil = useRef(0);
  const sent = useRef(canSend);
  const [menuAt, setMenuAt] = useState<{ bottom: number; right: number } | null>(null);
  // Which menu shows there: the ways to send (Send held), or what the microphone does (tapped).
  const [menuOf, setMenuOf] = useState<'send' | 'mic'>('send');
  const [choosing, setChoosing] = useState(false);
  // The field's height on the web, where it does not grow by itself.
  const [fieldHeight, setFieldHeight] = useState(44);
  // "+" (#150, his words 12-10): the bar turns over like a card with two faces, about the level line
  // through its middle, speeding up and fading, then slowing and coming back: "+" and the field on
  // one face; "✕" and, on an empty field, the panel's quickest tiles as round buttons on the other
  // (lib/composer-quick.ts), each saying what it is when held. It turns one way to open and back the
  // other way to close; the face changes while only its edge shows. Closed by the field taking the
  // finger, it does not turn.
  // With the motion effects off it is at once where it ends. What is typed always stays in view.
  const moving = useMotion();
  const quick = useRef<QuickPlaces>(NO_QUICK);
  const [quickKeys, setQuickKeys] = useState('');
  const [quickRest, setQuickRest] = useState(false);
  const tellQuick = useRef((tiles: ComposerTile[], ways: ComposerTile[]) => {
    quick.current = quickTiles(tiles, ways);
    const { top, bottom, overClose, overMic } = quick.current;
    const keys = [...top, ...bottom, overClose, overMic].map((tile) => tile?.key ?? '-');
    setQuickKeys(keys.join(' '));
    // Whether «⋯» has anything left to open (FABLE! ν1): no «⋯» for a panel the bar holds whole.
    setQuickRest([...tiles, ...ways].some((tile) => !keys.includes(tile.key)));
  }).current;
  const [face, setFace] = useState(panelOpen);
  const faceNow = useRef(panelOpen);
  const showFace = (open: boolean) => {
    faceNow.current = open;
    setFace(open);
  };
  const swapping = face && !value && quickKeys !== '';
  // «⋯» on the turned bar: the rest of the panel under it (#150 v9). Closed again with the panel.
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (!panelOpen) setMore(false);
  }, [panelOpen]);
  const onBar = swapping && !holding ? quickKeys.split(' ').filter((key) => key !== '-') : null;
  // The panel is out of view from the moment «+» is pressed on an empty field, not only once the bar
  // has turned, or it shows for the first half of the turn (#164, his word on APK 128); a panel whose
  // tiles have none for the bar shows as before.
  const hidePanel = !value && !holding && !more && (quickKeys === '' || quickKeys.split(' ').some((key) => key !== '-'));
  // Closed because the field took the finger: the field is there at once, under it (FABLE! ψ1).
  const closedByField = useRef(false);
  const flip = useRef(new Animated.Value(0)).current;
  const native = Platform.OS !== 'web';
  useEffect(() => {
    if (faceNow.current === panelOpen) return;
    const quiet = !panelOpen && closedByField.current;
    closedByField.current = false;
    if (!moving || quiet) {
      flip.setValue(0);
      showFace(panelOpen);
      return;
    }
    const way = panelOpen ? 1 : -1;
    let back: Animated.CompositeAnimation | null = null;
    const away = Animated.timing(flip, { toValue: way, duration: FLIP_AWAY_MS, easing: Easing.in(Easing.cubic), useNativeDriver: native });
    away.start(({ finished }) => {
      if (!finished) return;
      // The bar grows to its tiles, or back to the field, as it comes round, and the chat above it
      // makes room as smoothly, not in one jump (#175, his word on APK 132).
      glide();
      showFace(panelOpen);
      flip.setValue(-way);
      back = Animated.timing(flip, { toValue: 0, duration: FLIP_BACK_MS, easing: Easing.out(Easing.cubic), useNativeDriver: native });
      back.start();
    });
    return () => {
      away.stop();
      back?.stop();
      // Opened and closed again before it turned: it stays on the face it shows.
      flip.setValue(0);
    };
    // Only as it opens or closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelOpen]);
  // The next change of size eases in, over the time the bar takes to come round, and moves what
  // is around it with it (the chat's messages above the bar, #175); with the motion effects off,
  // or in a browser, it is simply there.
  const glide = () => {
    if (moving && native) LayoutAnimation.configureNext({ duration: GLIDE_MS, update: { type: LayoutAnimation.Types.easeInEaseOut } });
  };
  const turn = flip.interpolate({ inputRange: [-1, 1], outputRange: ['-90deg', '90deg'] });
  // Fading as it turns edge on, coming back as it turns to face again (his word 12-10).
  const fade = flip.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.15, 1, 0.15] });
  // One tile of the turned bar's grid (#169, his card 12-11: «Χρωματιστά πλακίδια»): a rounded square in
  // its own colour, so it is found by colour, with its name under it.
  // As the bar comes round, the tiles rise in one after another, left to right (his question 12-11);
  // with the motion effects off they are simply there.
  const quickTile = (tile: ComposerTile, index: number) => {
    const Icon = ICONS[tile.icon];
    const ground = tileColor(tile.key, tile.icon, colors.primary);
    return (
      <View key={tile.key} style={{ width: `${100 / TILE_COLUMNS}%` }}>
      <Rise index={index} on={moving}>
      <Pressable
        onPress={tile.onPress}
        accessibilityRole="button"
        accessibilityLabel={tile.title}
        style={{ alignItems: 'center', gap: 5, paddingVertical: 4 }}
      >
        {({ pressed }) => (
          <>
            <View
              style={{
                width: TILE_SIDE,
                height: TILE_SIDE,
                borderRadius: TILE_ROUND,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: ground,
                borderTopWidth: 1,
                borderColor: withAlpha('#ffffff', 0.45),
                boxShadow: `0px 5px 12px ${withAlpha(ground, 0.32)}`,
                opacity: pressed ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              }}
            >
              {/* Send later: an arrow, not the reminder's clock beside it. */}
              {tile.key === 'later' ? <SendIcon color="#ffffff" cut={ground} size={22} /> : <Icon color="#ffffff" size={22} />}
            </View>
            {/* Two lines, centred, so a long name («Εξαφανιζόμενο μήνυμα») is read whole; the same height
                for all, so the rows stay level (FABLE! ν1). */}
            <Text variant="caption" numberOfLines={2} style={{ color: colors.text, fontSize: 11.5, lineHeight: 14, height: 28, textAlign: 'center', maxWidth: '96%' }}>
              {tile.title}
            </Text>
          </>
        )}
      </Pressable>
      </Rise>
      </View>
    );
  };

  useEffect(() => {
    if (sent.current && !canSend) restUntil.current = Date.now() + MIC_REST_MS;
    sent.current = canSend;
    if (!value) setFieldHeight(44);
  }, [canSend, value]);

  // The recording's time, while it records.
  useEffect(() => {
    if (!holding) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [holding]);

  // Stopped by the chat (a minute is the most), while still held: the bar shows the field again.
  const wasRecording = useRef(false);
  useEffect(() => {
    if (wasRecording.current && !voice.recording && held.current.on) {
      held.current = { ...held.current, on: false, tapped: false, locked: false, stopPress: false };
      setHolding(false);
      setTapped(false);
      setLocked(false);
      setRise(0);
    }
    wasRecording.current = voice.recording;
    setPausedAt(0);
    if (voice.recording) setSince(Date.now());
  }, [voice.recording]);

  useEffect(() => {
    if (!vanish?.on) setChoosing(false);
  }, [vanish?.on]);

  // Android's back closes the panel first, as it closed the sheet that was there before it, but
  // only on the screen in view: a screen opened over this one (a group's details, the SMS
  // conversation) goes back as usual, and once this one shows again back closes its panel. The
  // latest `onPanel` is read when back is pressed, so a new one each render adds nothing again.
  const focused = useIsFocused();
  const closePanel = useRef(onPanel);
  closePanel.current = onPanel;
  useEffect(() => {
    if (!panelOpen || !focused) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      closePanel.current(false);
      return true;
    });
    return () => back.remove();
  }, [panelOpen, focused]);

  function openPanel(open: boolean) {
    if (open) {
      Keyboard.dismiss();
      input.current?.blur();
    }
    onPanel(open);
  }

  function buzz() {
    tap();
  }

  // Starts recording, held (`tapped` false) or for a screen reader, on until tapped again.
  function begin(tap: boolean) {
    if (Date.now() < restUntil.current) {
      held.current.ignored = true;
      return;
    }
    held.current = { ...held.current, on: true, tapped: tap, ignored: false, locked: false, stopPress: false };
    setHolding(true);
    setTapped(tap);
    setLocked(false);
    setSlide(0);
    setRise(0);
    setSince(Date.now());
    setNow(Date.now());
    buzz();
    voice.start();
  }

  // Lets go: sends what was recorded, or with `cancel` lets it go.
  function end(cancel: boolean) {
    if (held.current.ignored) {
      held.current.ignored = false;
      return;
    }
    if (!held.current.on) return;
    held.current = { ...held.current, on: false, tapped: false, locked: false, stopPress: false };
    setHolding(false);
    setTapped(false);
    setLocked(false);
    setSlide(0);
    setRise(0);
    if (cancel) buzz();
    voice.stop(cancel);
  }

  // Slid up while held: it records on with the finger lifted, as for a screen reader.
  function lock() {
    held.current = { ...held.current, tapped: true, locked: true };
    setTapped(true);
    setLocked(true);
    setSlide(0);
    setRise(0);
    buzz();
  }

  // Pauses a locked recording, or goes on with it: the clock stands meanwhile.
  function pause() {
    if (!held.current.on || !voice.pause?.(!pausedAt)) return;
    buzz();
    if (pausedAt) setSince((was) => was + Date.now() - pausedAt);
    setPausedAt(pausedAt ? 0 : Date.now());
    setNow(Date.now());
  }

  // Stops a locked recording, kept to listen to first.
  function keep() {
    if (!held.current.on || !voice.keep) return;
    held.current = { ...held.current, on: false, tapped: false, locked: false, stopPress: false };
    setHolding(false);
    setTapped(false);
    setLocked(false);
    voice.keep();
  }

  const mic = {
    onStartShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (event: GestureResponderEvent) => {
      held.current.x = event.nativeEvent.pageX;
      held.current.y = event.nativeEvent.pageY;
      // Locked: a tap on it (Send now) sends what was recorded, once let go.
      if (held.current.locked) held.current.stopPress = true;
      if (held.current.tapped) return;
      if (!micChooses) {
        begin(false);
        return;
      }
      // Just after a send (a double tap on Send), a tap opens no menu and a hold records nothing.
      if (Date.now() < restUntil.current) {
        held.current.ignored = true;
        return;
      }
      // Held a moment: it records, or listens to write; let go before, it was a tap (onResponderRelease).
      if (pressing.current) clearTimeout(pressing.current);
      pressing.current = setTimeout(() => {
        pressing.current = null;
        if (micWrites) {
          buzz();
          setDictating(true);
        } else begin(false);
      }, MIC_TAP_MS);
    },
    onResponderMove: (event: GestureResponderEvent) => {
      if (!held.current.on || held.current.tapped) return;
      const dx = Math.min(0, event.nativeEvent.pageX - held.current.x);
      const dy = Math.min(0, event.nativeEvent.pageY - held.current.y);
      // Mostly up locks it; mostly left lets it go.
      if (dy < dx) {
        setSlide(0);
        setRise(dy);
        if (dy < -LOCK_SLIDE) lock();
        return;
      }
      setRise(0);
      setSlide(dx);
      if (dx < -CANCEL_SLIDE) end(true);
    },
    onResponderRelease: () => {
      if (pressing.current) {
        clearTimeout(pressing.current);
        pressing.current = null;
        openMenu('mic');
        return;
      }
      if (held.current.stopPress) {
        held.current.stopPress = false;
        end(false);
        return;
      }
      if (held.current.tapped) return;
      end(false);
    },
    // Taken away by the system (a call, the notification shade): the recording goes. Before the
    // microphone was ready (its permission asked the first time), it was too short, and says to hold.
    onResponderTerminate: () => {
      if (pressing.current) {
        clearTimeout(pressing.current);
        pressing.current = null;
        return;
      }
      held.current.stopPress = false;
      if (!held.current.tapped) end(voice.recording);
    },
  };

  function onMicAction(event: AccessibilityActionEvent) {
    const name = event.nativeEvent.actionName;
    if (name === 'activate') {
      if (held.current.on) end(false);
      else if (micWrites) setDictating(true);
      else begin(true);
    } else if (name === 'cancel') end(true);
    else if (name === 'keep') keep();
    else if (name === 'choose') openMenu('mic');
  }

  // Chosen in the microphone's menu: kept for every bar; to write, it listens at once too.
  function chooseMic(mode: MicMode) {
    setMenuAt(null);
    setMicMode(mode);
    if (mode === 'write') setDictating(true);
  }

  // The menu opens over the bar where it sits once the keyboard has closed: measured while the
  // keyboard is still going down, it would float a keyboard's height above the arrow.
  function openMenu(of: 'send' | 'mic' = 'send') {
    if (of === 'send' && sendWays.length === 0) return;
    setMenuOf(of);
    press();
    const fallback = { bottom: 96, right: space.sm };
    void dismissKeyboard().then(() => {
      if (!bar.current) {
        setMenuAt(fallback);
        return;
      }
      bar.current.measureInWindow((x, y, width, height) => {
        if (!width && !height) setMenuAt(fallback);
        else setMenuAt({ bottom: Math.max(space.sm, window.height - y + 6), right: Math.max(space.sm, window.width - (x + width)) });
      });
    });
  }

  function onSendAction(event: AccessibilityActionEvent) {
    const name = event.nativeEvent.actionName;
    if (name === 'longpress') openMenu();
    else sendWays.find((way) => way.key === name)?.onPress();
  }

  // On a computer Enter sends and Shift+Enter starts a new line; on a phone the keyboard's own key sends.
  function onKeyPress(event: TextInputKeyPressEvent) {
    const key = event.nativeEvent as TextInputKeyPressEvent['nativeEvent'] & { shiftKey?: boolean; isComposing?: boolean };
    if (key.key === 'ArrowUp' && !value && !key.shiftKey && !key.isComposing) {
      if (onEditLast?.()) (event as unknown as { preventDefault: () => void }).preventDefault();
      return;
    }
    if (!enterSends || key.key !== 'Enter' || key.shiftKey || key.isComposing) return;
    (event as unknown as { preventDefault: () => void }).preventDefault();
    onSend();
  }

  const lift = look.look === 'glass' ? glassLift(glassSide(scheme)) : `0px 2px 12px ${withAlpha('#000000', scheme === 'dark' ? 0.4 : 0.12)}`;
  const barRadius = radius.pill > 100 ? BAR_ROUND : radius.pill;
  const strips: ReactNode[] = [];
  // Gently, in the warning's own soft ground: never red, as nothing is lost.
  const softWarn = withAlpha(colors.warning, scheme === 'dark' ? 0.2 : 0.16);
  if (problem) {
    strips.push(
      <Strip key="problem" first={strips.length === 0} ground={softWarn} icon={<WarnDot color={colors.warning} />} onClose={problem.onClose} closeLabel={t('Hide')}>
        <View accessibilityLiveRegion="polite" style={{ paddingVertical: 4, gap: 2 }}>
          <Text variant="label" numberOfLines={1} style={{ fontSize: 13 }}>
            {t('Not sent: the words are back in the field')}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={3}>
            {problem.line}
          </Text>
          <View style={{ flexDirection: 'row', gap: space.md, paddingTop: 2 }}>
            <StripAction label={t('Try again')} onPress={problem.onAgain} />
            <StripAction
              label={t('Change the words')}
              onPress={() => {
                problem.onClose();
                input.current?.focus();
              }}
            />
          </View>
        </View>
      </Strip>,
    );
  }
  if (waiting) {
    strips.push(
      <Strip key="waiting" first={strips.length === 0} ground={softWarn} icon={<WarnDot color={colors.warning} />} onClose={waiting.onClose} closeLabel={t('Hide')}>
        <Text variant="caption" numberOfLines={3} style={[stripText, { paddingVertical: 4 }]}>
          {waiting.line}
        </Text>
      </Strip>,
    );
  }
  // "/" and a word: the commands it can be, to tap (#145 Π).
  const typedCommand = commands.length > 0 && !editing ? slashTyped(value) : null;
  const commandsShown = typedCommand === null ? [] : slashMatches(typedCommand, commands, (key) => SLASH_ENGLISH[key] ?? key);
  if (commandsShown.length > 0) {
    strips.push(
      <Strip key="commands" first={strips.length === 0} onClose={() => onChangeText('')} closeLabel={t('Cancel')}>
        <View accessibilityRole="menu" accessibilityLabel={t('Quick commands')} style={{ paddingVertical: 2 }}>
          {commandsShown.map((command) => (
            <Pressable
              key={command.key}
              onPress={() => {
                onChangeText('');
                command.run();
              }}
              accessibilityRole="menuitem"
              accessibilityLabel={`${command.title}, /${command.word}`}
              accessibilityHint={t('Opens what it names; nothing is sent.')}
              style={({ pressed }) => ({ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: space.sm, opacity: pressed ? 0.6 : 1 })}
            >
              <Text variant="label" color={colors.accentText} style={fontStyle('700')}>
                {`/${command.word}`}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
                {command.title}
              </Text>
            </Pressable>
          ))}
        </View>
      </Strip>,
    );
  }
  if (heard && !holding) {
    strips.push(
      <Strip key="heard" first={strips.length === 0} icon={<MicIcon color={colors.accentText} size={18} />} onClose={heard.onDelete} closeLabel={t('Delete')}>
        <View style={{ paddingVertical: 4, gap: 2 }}>
          <Text variant="label" color={colors.accentText} numberOfLines={1} style={{ fontSize: 13 }}>
            {`${t('Voice message')} · ${clockOf(heard.ms)}`}
          </Text>
          <View style={{ flexDirection: 'row', gap: space.md, paddingTop: 2 }}>
            <StripAction label={heard.playing ? t('Stop') : t('Listen')} onPress={heard.onPlay} />
            <StripAction label={t('Send')} onPress={heard.onSend} />
          </View>
        </View>
      </Strip>,
    );
  }
  if (editing) {
    strips.push(
      <Strip key="edit" first={strips.length === 0} icon={<PencilIcon color={colors.accentText} size={18} />} onClose={editing.onClose} closeLabel={t('Cancel')}>
        <View style={{ paddingVertical: 4 }}>
          <Text variant="label" color={colors.accentText} numberOfLines={1} style={{ fontSize: 13 }}>
            {t('Edit message')}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {editing.line}
          </Text>
        </View>
      </Strip>,
    );
  }
  if (answering) {
    strips.push(
      <Strip key="answer" first={strips.length === 0} onClose={answering.onClose} closeLabel={t('Cancel')}>
        <Pressable
          onPress={answering.onPress}
          accessibilityRole="button"
          accessibilityHint={t('Goes to the message it answers')}
          style={{ borderLeftWidth: 3, borderLeftColor: colors.primary, paddingLeft: space.sm, paddingVertical: 4 }}
        >
          <Text variant="label" color={colors.accentText} numberOfLines={1} style={{ fontSize: 13 }}>
            {answering.name}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {answering.line || t('The message is not on this phone.')}
          </Text>
        </Pressable>
      </Strip>,
    );
  }
  if (later) {
    strips.push(
      <Strip key="later" first={strips.length === 0} icon={<LaterIcon color={colors.accentText} size={18} />} onClose={later.onCancel} closeLabel={t('Cancel')}>
        <Text variant="caption" color={colors.accentText} numberOfLines={2} style={stripText}>
          {later.line}
        </Text>
      </Strip>,
    );
  }
  if (talkie?.on) {
    strips.push(
      <Strip key="talkie" first={strips.length === 0} icon={<TalkieIcon color={colors.accentText} size={18} />} onClose={talkie.onOff} closeLabel={t('Turn Talkie off')}>
        <Text variant="caption" color={colors.accentText} numberOfLines={1} style={stripText}>
          {t('Talkie is on')}
        </Text>
      </Strip>,
    );
  }
  if (vanish?.on) {
    // The sentence around the time, in the language's own order: "Disappears [1 hour ▾] after it is read".
    const [before, after = ''] = t('Disappears {time} after it is read', { time: '\u0000' }).split('\u0000');
    strips.push(
      <Strip key="vanish" first={strips.length === 0} icon={<StopwatchIcon color={colors.accentText} size={18} />} onClose={vanish.onToggle} closeLabel={t('Turn off disappearing')}>
        {choosing ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center', paddingVertical: 4 }} keyboardShouldPersistTaps="handled">
            {vanish.choices.map((seconds) => (
              <Chip
                key={seconds}
                label={vanish.label(seconds)}
                selected={seconds === vanish.seconds}
                onPress={() => {
                  vanish.onChoose(seconds);
                  setChoosing(false);
                }}
              />
            ))}
          </ScrollView>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
            {before.trim() ? (
              <Text variant="caption" color={colors.accentText} style={stripText}>
                {before.trim()}
              </Text>
            ) : null}
            <Pressable
              onPress={() => setChoosing(true)}
              accessibilityRole="button"
              accessibilityLabel={t('Disappears {time} after it is read', { time: vanish.label(vanish.seconds) })}
              accessibilityHint={t('Changes how long')}
              hitSlop={{ top: 8, bottom: 8 }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 2,
                height: 28,
                marginHorizontal: 4,
                paddingLeft: 10,
                paddingRight: 6,
                borderRadius: radius.chip > 100 ? 14 : radius.chip,
                backgroundColor: pressed ? colors.surfacePressed : tint(colors, 0.3),
              })}
            >
              <Text variant="label" color={colors.accentText} style={{ fontSize: 13 }}>
                {vanish.label(vanish.seconds)}
              </Text>
              <ChevronIcon color={colors.accentText} size={14} down />
            </Pressable>
            {after.trim() ? (
              <Text variant="caption" color={colors.accentText} style={stripText}>
                {after.trim()}
              </Text>
            ) : null}
          </View>
        )}
      </Strip>,
    );
  }

  const talkieOn = !!talkie?.on;
  const elapsed = voice.recording ? Math.max(0, (pausedAt || now) - since) : 0;
  // Easy-read view (#201): the field has the screen's width on a line of its own, and the buttons,
  // each with its word, go on the line under it, so neither the field nor a word is squeezed.
  const clear = look.clear;
  const field = (
    <View style={clear ? { flexBasis: '100%', minWidth: 0 } : { flex: 1, minWidth: 0 }}>
      <View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={placeholder}
        maxLength={maxLength}
        multiline
        onFocus={() => {
          if (!panelOpen) return;
          closedByField.current = true;
          onPanel(false, true);
        }}
        submitBehavior={enterSends ? 'submit' : undefined}
        returnKeyType={enterSends ? 'send' : 'default'}
        onSubmitEditing={
          enterSends
            ? () => {
                press();
                onSend();
              }
            : undefined
        }
        onKeyPress={(enterSends || onEditLast) && Platform.OS === 'web' ? onKeyPress : undefined}
        onContentSizeChange={(event) => setFieldHeight(Math.min(140, Math.max(44, Math.ceil(event.nativeEvent.contentSize.height))))}
        style={[
          {
            minHeight: 44,
            maxHeight: 140,
            paddingTop: 11,
            paddingBottom: 11,
            paddingHorizontal: 4,
            color: colors.text,
            fontSize: 16,
            lineHeight: 22,
            textAlignVertical: 'center',
          },
          Platform.OS === 'web' ? ({ height: fieldHeight, outlineStyle: 'none', resize: 'none' } as unknown as TextStyle) : null,
          fontStyle('400'),
        ]}
      />
      {/* What the field is for, on one line and cut short where the name is long: a
          placeholder of the field's own would wrap, and make the empty bar two lines tall. */}
      {value ? null : (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', left: 4, right: 4, top: 0, height: 44, justifyContent: 'center' }}
        >
          <Text numberOfLines={1} color={colors.textFaint} style={{ fontSize: 16, lineHeight: 22, fontWeight: '400' }}>
            {talkieOn ? t('Hold to talk') : placeholder}
          </Text>
        </View>
      )}
      </View>
    </View>
  );
  return (
    <View>
      <Animated.View style={{ transform: [{ perspective: 900 }, { rotateX: turn }], opacity: fade, zIndex: 2 }}>
      <View
        ref={bar}
        style={[
          {
            marginHorizontal: space.sm,
            marginTop: space.xs,
            marginBottom: space.sm,
            padding: 4,
            gap: 4,
            borderRadius: barRadius,
            backgroundColor: colors.sheet,
            borderWidth: 1,
            borderColor: colors.border,
            boxShadow: lift,
          },
          blur,
          barGround,
        ]}
      >
        {/* The phone's own blur of the wallpaper under the bar (#165). */}
        <GlassUnder radius={barRadius} />
        {strips}
        {swapping && !holding ? (
          // The other face: the panel's quickest tiles as a grid of coloured tiles, four to a row (#169),
          // and «More» under them for the rest. A tap beside them is a tap on the field (FABLE! φ1).
          <Pressable onPress={() => input.current?.focus()} accessible={false} style={{ paddingTop: space.sm, paddingHorizontal: 2 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.sm }}>{quickOrder(quick.current).map(quickTile)}</View>
            {quickRest ? (
              <View style={{ alignItems: 'center', paddingTop: space.sm }}>
                <Pressable
                  onPress={() => {
                    // The panel under the bar opens and closes by itself, as smoothly both ways (#252).
                    setMore((was) => !was);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={more ? t('Fewer ways to send') : t('More ways to send')}
                  accessibilityState={{ expanded: more }}
                  hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingHorizontal: 14, borderRadius: 16, backgroundColor: pressed ? tint(colors, 0.3) : tint(colors, 0.16) })}
                >
                  <Text variant="label" color={colors.accentText}>
                    {more ? t('Fewer') : t('More')}
                  </Text>
                  <ChevronIcon color={colors.accentText} size={12} down={!more} />
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        ) : null}
        <View style={[{ flexDirection: 'row', alignItems: 'flex-end' }, clear && !holding ? { flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.xs } : null]}>
          {clear && !holding ? field : null}
          {holding ? (
            <View style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.md }} accessibilityLiveRegion="polite">
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: pausedAt ? colors.textMuted : colors.danger }} />
              {/* The last ten seconds before the minute: the limit shown coming (FABLE! θ2). */}
              <Text variant="bodyStrong" color={elapsed >= MAX_VOICE_MS - 10_000 ? colors.danger : undefined} style={{ minWidth: 44, fontVariant: ['tabular-nums'] }}>
                {elapsed >= MAX_VOICE_MS - 10_000 ? `${clockOf(elapsed)} / ${clockOf(MAX_VOICE_MS)}` : clockOf(elapsed)}
              </Text>
              {tapped ? (
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                  <Pressable onPress={() => end(true)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm }}>
                    <Text variant="label" color={colors.accentText}>
                      {t('Cancel')}
                    </Text>
                  </Pressable>
                  {locked && voice.pause ? (
                    <Pressable
                      onPress={pause}
                      accessibilityRole="button"
                      accessibilityHint={pausedAt ? undefined : t('Stops recording for a moment; go on when you are ready.')}
                      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm }}
                    >
                      <Text variant="label" color={colors.accentText}>
                        {pausedAt ? t('Go on') : t('Pause')}
                      </Text>
                    </Pressable>
                  ) : null}
                  {locked && voice.keep ? (
                    <Pressable
                      onPress={keep}
                      accessibilityRole="button"
                      accessibilityHint={t('Stops recording, to listen to it before it goes.')}
                      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm }}
                    >
                      <Text variant="label" color={colors.accentText}>
                        {t('Stop')}
                      </Text>
                    </Pressable>
                  ) : null}
                  {locked ? <LockIcon color={colors.textMuted} size={16} /> : null}
                </View>
              ) : (
                <Text
                  variant="caption"
                  tone="muted"
                  numberOfLines={1}
                  style={{ flex: 1, transform: [{ translateX: slide * 0.6 }], opacity: Math.max(0.25, 1 + slide / CANCEL_SLIDE) }}
                >
                  {rise < 0 ? `↑  ${t('Slide up to lock')}` : `‹  ${t('Slide left to cancel')}`}
                </Text>
              )}
            </View>
          ) : (
            <>
              <IconButton label={panelOpen ? t('Close') : t('Attach and more')} word={panelOpen ? t('Close') : t('Attach')} onPress={() => openPanel(!panelOpen)} state={{ expanded: panelOpen }}>
                {face ? <CloseIcon color={colors.text} size={20} /> : <PlusIcon color={colors.text} size={20} />}
              </IconButton>
              {clear ? null : field}
              {onSticker && !swapping ? (
                <IconButton
                  label={t('Send a sticker')}
                  word={t('Sticker')}
                  onPress={() => {
                    // The stickers open over the thread, with the panel closed, in a group as in a contact's chat.
                    if (panelOpen) onPanel(false, true);
                    onSticker();
                  }}
                >
                  <SmileIcon color={colors.textMuted} size={22} />
                </IconButton>
              ) : null}
              {vanish && !swapping ? (
                <IconButton label={t('Disappearing message')} word={t('Disappear')} onPress={vanish.onToggle} role="switch" state={{ checked: vanish.on }}>
                  {vanish.on ? (
                    <View style={{ width: 36, height: 36, borderRadius: radius.pill > 100 ? 18 : radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(colors, 0.34) }}>
                      <StopwatchIcon color={colors.accentText} size={22} />
                    </View>
                  ) : (
                    <StopwatchIcon color={colors.textMuted} size={22} />
                  )}
                </IconButton>
              ) : null}
            </>
          )}
          {canSend && !holding ? (
            <Pressable
              onPress={() => {
                // Felt at once, as the press is taken, before the message shows.
                buzz();
                onSend();
              }}
              onLongPress={sendWays.length > 0 ? () => openMenu() : undefined}
              delayLongPress={350}
              accessibilityRole="button"
              accessibilityLabel={to ? t('Send to {name}', { name: to }) : t('Send')}
              accessibilityHint={sendWays.length > 0 ? t('Hold for more ways to send') : undefined}
              accessibilityActions={sendWays.length > 0 ? [{ name: 'longpress', label: t('More ways to send') }, ...sendWays.map((way) => ({ name: way.key, label: way.title }))] : undefined}
              onAccessibilityAction={onSendAction}
              style={({ pressed }) => [
                disc(button.line),
                { backgroundColor: pressed ? button.pressed : button.bg },
                shape.glow ? { boxShadow: `0px 0px 14px ${withAlpha(colors.primary, 0.55)}` } : null,
              ]}
            >
              <SendIcon color={button.fg} cut={button.line ? 'transparent' : button.bg} size={22} />
            </Pressable>
          ) : (
            <View>
            <MicGlow color={colors.primary} shown={!holding} />
            {holding && !tapped ? (
              <View
                pointerEvents="none"
                importantForAccessibility="no-hide-descendants"
                style={{
                  position: 'absolute',
                  bottom: 56,
                  left: 4,
                  width: 36,
                  paddingVertical: 8,
                  borderRadius: 18,
                  alignItems: 'center',
                  gap: 2,
                  backgroundColor: colors.surface,
                  opacity: Math.min(1, 0.7 + -rise / LOCK_SLIDE),
                  transform: [{ translateY: Math.max(-LOCK_SLIDE / 2, rise / 2) }],
                  boxShadow: lift,
                }}
              >
                <LockIcon color={rise <= -LOCK_SLIDE / 2 ? colors.primary : colors.textMuted} size={16} />
                <View style={{ transform: [{ rotate: '-90deg' }] }}>
                  <ChevronIcon color={colors.textMuted} size={12} />
                </View>
              </View>
            ) : null}
            <View
              {...mic}
              accessible
              accessibilityRole="button"
              accessibilityLabel={locked ? t('Send now') : holding ? t('Stop and send') : talkieOn ? t('Talk with Talkie') : micWrites ? t('Speak to write') : to ? t('Record a voice message for {name}', { name: to }) : t('Record a voice message')}
              accessibilityHint={holding ? undefined : talkieOn ? t('Hold while you talk; it plays on their phone as it comes.') : micWrites ? t('Hold to speak, and the words go into the field. Tap to choose a voice message instead.') : micChooses ? t('Hold to record, and let go to send. Tap to choose speaking to write instead.') : t('Hold to record, and let go to send.')}
              accessibilityState={{ busy: holding }}
              accessibilityActions={[
                { name: 'activate', label: holding ? t('Stop and send') : micWrites ? t('Speak to write') : t('Start recording') },
                ...(holding ? [{ name: 'cancel', label: t('Cancel recording') }] : []),
                ...(holding && voice.keep ? [{ name: 'keep', label: t('Stop, to listen first') }] : []),
                ...(micChooses && !holding ? [{ name: 'choose', label: t('What the microphone does') }] : []),
              ]}
              onAccessibilityAction={onMicAction}
              style={[
                disc(button.line),
                { backgroundColor: holding ? colors.primaryPressed : button.bg, transform: [{ scale: holding ? 1.12 : 1 }] },
                shape.glow ? { boxShadow: `0px 0px 14px ${withAlpha(colors.primary, 0.55)}` } : null,
              ]}
            >
              {locked ? <SendIcon color={colors.onPrimary} cut="transparent" size={22} /> : talkieOn ? <TalkieIcon color={holding ? colors.onPrimary : button.fg} size={22} /> : micWrites ? <DictateIcon color={button.fg} size={22} /> : <MicIcon color={holding ? colors.onPrimary : button.fg} size={22} />}
            </View>
            </View>
          )}
        </View>
      </View>
      </Animated.View>
      {panelOpen && panel ? <QuickTiles.Provider value={{ tell: tellQuick, onBar, more, hide: hidePanel }}>{panel}</QuickTiles.Provider> : null}
      {/* Mounted only while open, so a bar holds no second recorder for it. */}
      {dictating ? <DictateSheet open onWords={dictated} onClose={() => setDictating(false)} /> : null}
      <ScreenModal visible={menuAt !== null} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setMenuAt(null)}>
        {/* A light dim under the menu, so it reads over the thread. */}
        <Pressable style={{ flex: 1, backgroundColor: withAlpha('#000000', scheme === 'dark' ? 0.32 : 0.16) }} onPress={() => setMenuAt(null)} accessibilityLabel={t('Close')} />
        {menuAt ? (
          <View
            accessibilityRole="menu"
            style={[
              {
                position: 'absolute',
                bottom: menuAt.bottom,
                right: menuAt.right,
                minWidth: 232,
                maxWidth: window.width - 2 * space.lg,
                borderRadius: Math.min(radius.lg, 18),
                overflow: 'hidden',
                // On the ground, so what is behind it does not show through the glass.
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                boxShadow: lift,
              },
              blur,
            ]}
          >
            <View style={{ paddingVertical: 6, backgroundColor: colors.popover }}>
              {menuOf === 'mic'
                ? MIC_MODES.map((mode) => {
                    const Icon = mode.icon;
                    const on = micMode === mode.mode;
                    return (
                      <Pressable
                        key={mode.mode}
                        onPress={() => chooseMic(mode.mode)}
                        accessibilityRole="menuitem"
                        accessibilityState={{ selected: on }}
                        style={({ pressed }) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: space.md,
                          minHeight: 56,
                          paddingVertical: space.sm,
                          paddingHorizontal: space.lg,
                          backgroundColor: pressed ? colors.surfacePressed : 'transparent',
                        })}
                      >
                        <Icon color={colors.accentText} size={22} />
                        <View style={{ flexShrink: 1, gap: 2 }}>
                          <Text variant="bodyStrong" style={{ fontSize: 15 }}>
                            {mode.title()}
                          </Text>
                          <Text variant="caption" tone="faint">
                            {mode.hint()}
                          </Text>
                        </View>
                        <View style={{ width: 20, marginLeft: 'auto' }}>{on ? <CheckIcon color={colors.accentText} size={20} /> : null}</View>
                      </Pressable>
                    );
                  })
                : null}
              {menuOf === 'send' && sendWays.map((way) => {
                const Icon = ICONS[way.icon];
                return (
                  <Pressable
                    key={way.key}
                    onPress={() => {
                      setMenuAt(null);
                      way.onPress();
                    }}
                    accessibilityRole="menuitem"
                    accessibilityHint={way.hint}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.md,
                      minHeight: 48,
                      paddingHorizontal: space.lg,
                      backgroundColor: pressed ? colors.surfacePressed : 'transparent',
                    })}
                  >
                    <Icon color={colors.accentText} size={22} />
                    <Text variant="bodyStrong" style={{ flexShrink: 1, fontSize: 15 }}>
                      {way.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScreenModal>
    </View>
  );
}

/**
 * What is typed in a message bar, kept by the bar itself (DraftComposer): typing then draws the
 * bar again, not the whole chat around it, which with a long thread is slow on an older phone.
 * The chat reads it and changes it through this; `useDraft` says when it empties or fills.
 */
export class DraftBox {
  private typed: string;
  /** The bar showing it, told of each change. */
  shown: ((text: string) => void) | null = null;
  /** Told when it empties or fills. */
  emptied: (empty: boolean) => void = () => undefined;

  constructor(typed: string) {
    this.typed = typed;
  }

  /** What is typed now. */
  text(): string {
    return this.typed;
  }

  /** Puts `next` in the bar, or what it makes of what is typed. */
  set(next: string | ((typed: string) => string)): void {
    const text = typeof next === 'function' ? next(this.typed) : next;
    if (text === this.typed) return;
    const was = !this.typed.trim();
    this.typed = text;
    this.shown?.(text);
    if (was !== !text.trim()) this.emptied(!text.trim());
  }
}

/** A message bar's DraftBox, starting with `initial`, and whether nothing is typed in it. */
export function useDraft(initial: () => string): { draft: DraftBox; empty: boolean } {
  const [draft] = useState(() => new DraftBox(initial()));
  const [empty, setEmpty] = useState(() => !draft.text().trim());
  draft.emptied = setEmpty;
  return { draft, empty };
}

/** The message bar (Composer), with what is typed kept in `draft`. */
export function DraftComposer({ draft, onChangeText, ...rest }: Omit<ComposerProps, 'value' | 'onChangeText'> & { draft: DraftBox; onChangeText?: (text: string) => void }) {
  const [value, setValue] = useState(() => draft.text());
  useEffect(() => {
    draft.shown = setValue;
    setValue(draft.text());
    return () => {
      if (draft.shown === setValue) draft.shown = null;
    };
  }, [draft]);
  return (
    <Composer
      {...rest}
      value={value}
      onChangeText={(text) => {
        draft.set(text);
        onChangeText?.(text);
      }}
    />
  );
}

const stripText: TextStyle = { fontSize: 13, lineHeight: 17, fontWeight: '500' };

/** The round button's shape: a disc, a square where the style is square, outlined where it draws lines. */
function disc(line?: string) {
  return {
    width: 44,
    height: 44,
    marginLeft: 2,
    borderRadius: radius.pill > 100 ? 22 : radius.pill,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: line ? 1 : 0,
    borderColor: line,
  };
}

/**
 * What "+" opens under the bar: the tiles of what to send, how photos go, then the ways the next
 * message can go, each a row with one line on what it does, and `foot` last. With `page`, that
 * instead (choosing when it goes, say), with a way back to the rest.
 */
export function ComposerPanel({ tiles, quality, ways = [], foot, page, encrypted = true }: {
  tiles: ComposerTile[];
  /** False where what is sent is not end-to-end encrypted (another network's chat): no «encrypted» mark. */
  encrypted?: boolean;
  quality?: { value: PhotoQuality; onChange: (quality: PhotoQuality) => void };
  ways?: ComposerWay[];
  foot?: string;
  page?: { title: string; onBack: () => void; children: ReactNode } | null;
}) {
  const { colors } = useTheme();
  const window = useWindowDimensions();
  const [qualities, setQualities] = useState(false);
  // The bar's round buttons in the empty field's place are these tiles' quickest (#150).
  const quickBar = useContext(QuickTiles);
  useEffect(() => {
    quickBar?.tell(tiles, ways.map(({ key, title, icon, onPress }) => ({ key, title, icon, onPress })));
  });
  // With the round buttons on the bar, the panel waits for «⋯» and then leaves out what the bar has;
  // a page opened from a button (a sticker, a reminder) always shows.
  const onBar = page ? null : (quickBar?.onBar ?? null);
  const hidden = !page && !!quickBar?.hide;
  // «More» on the turned bar (#252, his word on APK 154): the panel under it opened in one jump, the
  // chat above it and the bar thrown up at once, while it went away smoothly. Now it opens as it
  // closes: from nothing to its whole height, the bar and the chat above going up with it, its tiles
  // rising one after another as they do when it first shows; «Fewer» takes it back down the same
  // way. Out of view it is still drawn, at no height and unseen, so its height is known before it
  // opens; with the motion effects off it is simply there or gone. A panel that comes up with the
  // bar's turn does not open again: only a change while it is up moves it.
  const open = useSharedValue(hidden ? 0 : 1);
  const whole = useSharedValue(0);
  const [gone, setGone] = useState(hidden);
  const [round, setRound] = useState(0);
  const wasHidden = useRef(hidden);
  useEffect(() => {
    if (wasHidden.current === hidden) return;
    wasHidden.current = hidden;
    cancelAnimation(open);
    if (!moving) {
      open.value = hidden ? 0 : 1;
      setGone(hidden);
      return;
    }
    if (!hidden) {
      setGone(false);
      setRound((was) => was + 1);
      // From where it is: «More» pressed again while it closes goes on from there, not from nothing.
      open.value = withTiming(1, { duration: MORE_OPEN_MS, easing: Curve.out(Curve.cubic) });
      return;
    }
    open.value = withTiming(0, { duration: MORE_CLOSE_MS, easing: Curve.inOut(Curve.cubic) }, (finished) => {
      if (finished) scheduleOnRN(setGone, true);
    });
    // Only as it is shown or put away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden]);
  // At its whole height once open (and as that changes: a page, the photo qualities), else the part
  // of it opened so far; before its height is known, none while out of view.
  const opening = useAnimatedStyle(() => {
    if (open.value >= 1) return { maxHeight: 100000, opacity: 1 };
    return { maxHeight: whole.value > 0 ? open.value * whole.value : 0, opacity: 0.35 + 0.65 * open.value };
  });
  // In groups (#249): photos and the camera, then files and drawings, then the rest.
  const shownTiles = panelOrder(onBar ? tiles.filter((tile) => !onBar.includes(tile.key)) : tiles);
  const shownWays = onBar ? ways.filter((way) => !onBar.includes(way.key)) : ways;
  // #145 Θ3: a panel of glass (what lies behind blurred where the engine can, its edge lit), the
  // tiles' faces lit in the accent's gloss with a soft glow, rising one after another as it opens
  // with the motion effects on. Modernist's rules keep their flat faces.
  const blur = useGlassBlur();
  const lift = useGlassLift();
  const moving = useMotion();
  const lit = !shape.lines;
  // Each tile in its own colour (#249), as the bar's are: lit with its gloss and a glow of it, or, in
  // a style of lines, a wash of it with the sign in it.
  const faceOf = (ground: string) =>
    lit
      ? { backgroundColor: ground, ...glossOf(ground, '#FFFFFF'), boxShadow: `0px 6px 18px ${withAlpha(ground, 0.35)}, inset 0px 1px 0px ${withAlpha('#FFFFFF', 0.35)}` }
      : { backgroundColor: withAlpha(ground, 0.2), borderWidth: 1, borderColor: withAlpha(ground, 0.55) };
  const rows: ComposerTile[][] = [];
  for (let i = 0; i < shownTiles.length; i += 3) rows.push(shownTiles.slice(i, i + 3));
  const square = Math.min(16, radius.lg);
  const shown = QUALITIES.find((q) => q.value === quality?.value);
  return (
    <Reanimated.View
      // Kept drawn out of view, at no height, so the bar still hears its tiles and «More» knows how far to open.
      // Out of the screen reader from the moment it starts to close; in a browser, once closed, out of
      // the Tab order too (pointer-events alone does not take a key's Tab or Enter, FABLE! φ1), still measured.
      pointerEvents={hidden ? 'none' : 'auto'}
      aria-hidden={hidden}
      style={[
        {
          backgroundColor: colors.background,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          overflow: 'hidden',
        },
        gone && Platform.OS === 'web' ? ({ visibility: 'hidden' } as object) : null,
        opening,
      ]}
    >
      <View onLayout={(event) => (whole.value = event.nativeEvent.layout.height)}>
      <ScrollView
        nestedScrollEnabled
        style={[{ maxHeight: Math.max(280, Math.round(window.height * 0.52)), backgroundColor: colors.popover, borderTopWidth: 1, borderColor: colors.border, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }, blur, lift ? { boxShadow: lift.boxShadow, borderTopColor: lift.borderTopColor } : null]}
        contentContainerStyle={{ paddingTop: space.sm, paddingBottom: space.md }}
        keyboardShouldPersistTaps="handled"
      >
        {page ? (
          <View style={{ gap: space.sm, paddingHorizontal: space.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginLeft: -space.sm }}>
              <IconButton label={t('Back')} onPress={page.onBack}>
                <BackIcon color={colors.text} size={22} />
              </IconButton>
              <Text variant="heading" style={{ flex: 1 }}>
                {page.title}
              </Text>
            </View>
            {page.children}
          </View>
        ) : (
          <>
            <Kicker title={t('What to send')}>
              {encrypted ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <ShieldIcon color={colors.success} size={11} />
                  <Text variant="caption" tone="faint" style={{ fontSize: 12 }}>
                    {t('encrypted')}
                  </Text>
                </View>
              ) : null}
            </Kicker>
            {/* Drawn anew each time «More» opens it, so its tiles rise again (#252). */}
            <View key={round} style={{ paddingHorizontal: space.sm }}>
              {rows.map((row, r) => (
                <View key={r} style={{ flexDirection: 'row' }}>
                  {row.map((tile, c) => {
                    const Icon = ICONS[tile.icon];
                    const ground = tileColor(tile.key, tile.icon, colors.primary);
                    return (
                      <View key={tile.key} style={{ flex: 1 }}>
                      <Rise index={r * 3 + c} on={moving}>
                      <Pressable
                        onPress={tile.onPress}
                        accessibilityRole="button"
                        accessibilityLabel={tile.title}
                        style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, paddingVertical: space.sm, borderRadius: square, backgroundColor: pressed ? colors.surfacePressed : 'transparent' })}
                      >
                        <View style={[{ width: 52, height: 52, borderRadius: lit ? 18 : square, alignItems: 'center', justifyContent: 'center' }, faceOf(ground)]}>
                          <Icon color={lit ? '#FFFFFF' : colors.text} size={26} />
                        </View>
                        {/* Two lines, centred, so «Φωτογραφία μίας προβολής» is read whole. */}
                        <Text variant="caption" numberOfLines={2} style={{ fontSize: 13, lineHeight: 16, minHeight: 32, color: colors.text, textAlign: 'center', maxWidth: '96%' }}>
                          {tile.title}
                        </Text>
                      </Pressable>
                      </Rise>
                      </View>
                    );
                  })}
                  {/* A row short of three keeps the tiles where the others are. */}
                  {Array.from({ length: 3 - row.length }, (_, i) => (
                    <View key={`gap-${i}`} style={{ flex: 1 }} />
                  ))}
                </View>
              ))}
            </View>
            {quality ? (
              <View style={{ paddingHorizontal: space.lg, gap: space.xs }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Text variant="caption" tone="muted" style={{ flex: 1 }}>
                    {t('Photo quality')}
                  </Text>
                  <Pressable
                    onPress={() => setQualities((open) => !open)}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('Photo quality')}: ${shown ? t(shown.label) : ''}`}
                    accessibilityState={{ expanded: qualities }}
                    style={{ minHeight: 44, justifyContent: 'center' }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 2,
                        height: 32,
                        paddingLeft: 12,
                        paddingRight: 8,
                        borderRadius: radius.chip > 100 ? 16 : radius.chip,
                        borderWidth: 1,
                        borderColor: colors.border,
                        backgroundColor: colors.surfaceAlt,
                      }}
                    >
                      <Text variant="label" style={{ fontSize: 13 }}>
                        {shown ? t(shown.label) : ''}
                      </Text>
                      <ChevronIcon color={colors.textMuted} size={14} down={!qualities} />
                    </View>
                  </Pressable>
                </View>
                {qualities && quality ? (
                  <View style={{ gap: space.xs, paddingBottom: space.xs }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                      {QUALITIES.map(({ value, label }) => (
                        <Chip key={label} label={t(label)} selected={quality.value === value} onPress={() => quality.onChange(value)} />
                      ))}
                    </View>
                    <Text variant="caption" tone="muted">
                      {qualityNote(quality.value)}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
            {shownWays.length > 0 ? <Kicker title={t('How it goes')} /> : null}
            {shownWays.map((way) => {
              const Icon = ICONS[way.icon];
              const switched = way.on !== undefined;
              return (
                <Pressable
                  key={way.key}
                  onPress={way.onPress}
                  accessibilityRole={switched ? 'switch' : 'button'}
                  accessibilityState={switched ? { checked: way.on } : undefined}
                  accessibilityLabel={way.value ? `${way.title}: ${way.value}` : way.title}
                  accessibilityHint={way.description}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    minHeight: 56,
                    paddingVertical: 6,
                    paddingLeft: space.lg,
                    paddingRight: space.lg,
                    backgroundColor: pressed ? colors.surfacePressed : 'transparent',
                  })}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: Math.min(12, radius.lg),
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: way.plain ? colors.surfaceAlt : tint(colors, 0.22),
                    }}
                  >
                    <Icon color={way.plain ? colors.textMuted : colors.accentText} size={22} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                    <Text variant="bodyStrong" numberOfLines={1} style={{ fontSize: 15 }}>
                      {way.title}
                    </Text>
                    <Text variant="caption" tone="muted" numberOfLines={1}>
                      {way.description}
                    </Text>
                  </View>
                  {switched ? (
                    <Toggle on={!!way.on} />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 0, maxWidth: '40%' }}>
                      {way.value ? (
                        <Text variant="caption" tone="faint" numberOfLines={1} style={{ fontSize: 13 }}>
                          {way.value}
                        </Text>
                      ) : null}
                      <ChevronIcon color={colors.textFaint} size={18} />
                    </View>
                  )}
                </Pressable>
              );
            })}
            {foot ? (
              <Text variant="caption" tone="faint" style={{ marginTop: space.sm, marginHorizontal: space.lg, paddingTop: space.sm, borderTopWidth: 1, borderColor: colors.border }}>
                {foot}
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>
      </View>
    </Reanimated.View>
  );
}

/** The name of a group of the panel, with what goes at its right. */
function Kicker({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.sm, paddingBottom: space.xs, paddingHorizontal: space.lg }}>
      <Text variant="overline" tone="muted">
        {title}
      </Text>
      {children}
    </View>
  );
}
