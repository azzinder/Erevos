// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { InThread } from './chat-thread-lines';
import { threadOn } from './thread-row';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, View, type LayoutChangeEvent } from 'react-native';

import { fileSize } from '../lib/attachments';
import { shownLine } from '../lib/call-lines';
import { toBase64 } from '../lib/crypto';
import { plural, t } from '../lib/i18n';
import type { MatrixFile, MatrixMessage } from '../lib/matrix';
import { pollOver, pollShown } from '../lib/matrix-parts';
import { isCardFile } from '../lib/message-carry';
import { matrixFile, matrixFileGoing, matrixFileKept } from '../lib/matrix-store';
import { CAN_OPEN_FILE, openFileWith } from '../lib/open-with';
import { saveBytes } from '../lib/save-file';
import { radius, space, withAlpha } from '../theme/colors';
import { NO_GLOSS, softBubble, textSized } from '../theme/bubbles';
import { BubbleInks, useColors, useMotion, useTheme } from '../theme/context';
import { litGlow, personDrawn, pickedEdge } from '../lib/person-colour';

import { OpenPhoto } from './attachment';
import { LinkedText } from './linked-text';
import { FoldText } from './fold-text';
import { useDoubleTap } from './double-tap';
import { VoiceClip } from './matrix-voice';
import { PlaceCard, PreviewCard, Quote } from './message-parts';
import { ContactFile } from './network-carry';
import { PollCard } from './poll';
import { THREAD_SIDE } from './network-list';
import { ChosenMark, chosenStyle } from './select-bar';
import { STICKER_SIZE } from './stickers';
import { Button, Row, Text } from './ui';
import { plainError } from '../lib/error-text';

// A message in a Matrix chat (app/matrix-chat.tsx): its bubble with what it answers, its words, photo,
// file or voice message, when it was written and changed, whether its key's sender is not known for
// sure (Not verified, lib/matrix.ts openMegolm), and the reactions to it under it. A photo
// or file is fetched only when asked for, so the homeserver does not learn which were looked at
// merely by scrolling; a voice message is fetched when played. A sticker (m.sticker) is fetched
// so too, and shows as a picture of its own, without a frame. While messages are chosen
// (components/select-bar.tsx), a tap chooses one or takes it out, and one chosen is washed over.
// Words show as they look (bold, italic… as their HTML says, lib/matrix-html.ts, or as their marks
// do), their web addresses tappable; a contact card (a .vcf) shows as one once asked for; one of
// ours sent on from another chat is marked as forwarded, on this phone.

/** A message in one line, for its menu, the strip over the field and the quote of an answer. */
export function lineOf(message: MatrixMessage): string {
  if (message.deleted) return t('Message deleted');
  if (message.locked) return t('Locked message');
  if (message.sticker) return message.file && message.file.name !== 'Sticker' ? t('Sticker: {name}', { name: message.file.name }) : t('Sticker');
  if (message.file) return message.file.voice ? t('Voice message') : message.file.name;
  if (message.poll) return `📊 ${message.poll.q}`;
  if (message.place) return `📍 ${t('Location')}`;
  return shownLine(message.text).trim().split('\n')[0] || t('Message');
}

/** The message an answer is to, as the answer quotes it. */
export type Answered = { name: string; line: string; onPress: () => void };

export function MatrixBubble({ message, me, sender, colour = '', answered, names, onVote, onThread, lit, onReact, onMenu, onLayout, mark, starred, chosen, onChoose, onAskKey }: {
  message: MatrixMessage;
  /** Our Matrix ID, to see which reactions are ours. */
  me: string;
  /** Who wrote it, for a message that is not ours. */
  sender: string;
  /** The colour chosen for their bubbles here (lib/person-colour.ts), or ''. */
  colour?: string;
  /** The message it answers, or null when that is older than what is here. */
  answered?: Answered | null;
  /** A member's name by their Matrix ID, for who voted. */
  names?: (who: string) => string;
  /** An option of its poll was tapped: chooses it, or takes the choice back. Not given once the poll is over. */
  onVote?: (option: number) => void;
  /** Its thread's first message: opens the thread. */
  onThread?: () => void;
  /** Lit a moment, as the pinned bar and an answer's quote go to it. */
  lit?: boolean;
  /** A reaction under it was tapped: reacts the same, or takes ours back. */
  onReact: (emoji: string) => void;
  /** Held down: its menu. Not given for a message that is gone or a call's line. */
  onMenu?: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  /** Of ours, how far it went: ✓ taken by the homeserver, ✓✓✓ read by every other member. */
  mark?: string;
  /** Starred on this device (components/keep-actions.tsx): a ★ beside when it was written. */
  starred?: boolean;
  /** It is among the messages chosen. */
  chosen?: boolean;
  /** While messages are chosen: tapped or held, chooses it or takes it out. */
  onChoose?: () => void;
  /** A locked one: asks for its key again (#186); false when asked a moment ago. */
  onAskKey?: () => Promise<boolean>;
}) {
  const { colors, look } = useTheme();
  const moving = useMotion();
  const mine = message.sender === me;
  // In their colour (#184), or all of it in the one chosen for them, as in Erevos's groups.
  const their = personDrawn(colors, look, message.sender, mine ? '' : colour);
  // The words in the chat's text size (theme/look.ts).
  const words = textSized(look.textSize, 16);
  const when = new Date(message.ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  // A Thread (12-12): the time in the column at the left, not under the words.
  const thread = threadOn(look);
  const status = message.state === 'sending' ? t('Sending…') : message.state === 'failed' ? t('Not sent.') : [thread ? '' : when, message.edited ? t('Edited') : '', message.unverified ? t('Not verified') : '', message.plain ? t('Not encrypted') : '', mark ?? '', starred ? '★' : ''].filter(Boolean).join('  ·  ');
  const side = mine ? 'flex-end' : 'flex-start';
  const shownPoll = message.poll && !message.deleted ? pollShown(message.poll) : null;
  const ended = message.poll ? pollOver(message.poll) : false;
  // While messages are chosen, holding it chooses it too.
  const hold = onChoose ?? onMenu;
  const twice = useDoubleTap(onMenu && !message.file && !message.deleted && !message.state ? onReact : undefined);
  return (
    // Across the thread, to wash it over when chosen.
    <View onLayout={onLayout} style={chosen ? chosenStyle(colors, space.md, THREAD_SIDE) : undefined}>
      {onChoose ? <ChosenMark on={!!chosen} mine={mine} side={chosen ? THREAD_SIDE : 0} /> : null}
      <InThread on={thread} at={message.ts} mine={mine} who={mine ? t('You') : sender} whoColor={!mine && colour && !look.clear ? their.ink : undefined} onLongPress={hold}>
      <View style={thread ? { gap: 4 } : { alignSelf: side, maxWidth: '85%', gap: 4 }}>
        <Pressable
          onPress={onChoose ?? twice}
          onLongPress={hold}
          disabled={!hold}
          // One with buttons in it (Play, Save) stays apart from them for a screen reader.
          accessible={!message.file}
          accessibilityHint={onMenu && !onChoose ? t('Hold for more') : undefined}
          accessibilityState={onChoose ? { selected: !!chosen } : undefined}
          style={[{ alignSelf: side, padding: space.sm + 2, gap: 2 }, message.sticker && !message.deleted ? null : softBubble(look.bubbles, their.colors, mine, look.chatView), message.sticker ? null : pickedEdge(colors, look, their, mine ? '' : colour), message.locked && !message.deleted ? lockedFrame(colors) : null, lit && (mine ? litGlow(colors.primary, moving) : litGlow(their.ink, moving, their.glow))]}
        >
          <BubbleInks mine={mine} colour={their.filled ? colour : ''}>
            {!mine && !thread ? (
              <Text variant="caption" color={message.sticker && their.filled ? colors.text : their.ink} numberOfLines={1} style={{ fontWeight: '700' }}>
                {sender}
              </Text>
            ) : null}
            {message.forwarded && !message.deleted ? (
              <Text variant="caption" tone="muted" style={{ fontStyle: 'italic' }}>
                {t('Forwarded')}
              </Text>
            ) : null}
            {message.replyTo ? answered ? <Quote name={answered.name} line={answered.line} onPress={answered.onPress} /> : <Missing /> : null}
            {message.deleted ? (
              <Text tone="muted" style={{ fontStyle: 'italic' }}>
                {t('Message deleted')}
              </Text>
            ) : message.locked ? (
              <LockedPart onAsk={onAskKey} />
            ) : message.file ? (
              message.sticker ? (
                <StickerPart file={message.file} />
              ) : message.file.voice ? (
                <VoicePart file={message.file} />
              ) : isCardFile(message.file.name, message.file.mime) ? (
                <ContactFile name={message.file.name} fetch={() => matrixFile(message.file!)} />
              ) : (
                <FilePart file={message.file} onMenu={hold} />
              )
            ) : message.call ? (
              <Text>{shownLine(message.text)}</Text>
            ) : shownPoll ? (
              <View style={{ gap: space.xs }}>
                <PollCard
                  poll={shownPoll.poll}
                  voters={shownPoll.votes.map((vote) => ({ name: names ? names(vote.who) : vote.who, chose: vote.chose }))}
                  mine={shownPoll.votes.find((vote) => vote.who === me)?.chose ?? []}
                  onChoose={ended || message.state ? undefined : onVote}
                />
                {ended ? (
                  <Text variant="caption" tone="muted">
                    {t('Poll ended')}
                  </Text>
                ) : null}
              </View>
            ) : message.place ? (
              <PlaceCard place={message.place} />
            ) : (
              // Not selectable: holding the words opens the menu, which can copy them.
              <>
                <FoldText text={message.text} style={words} open={lit}>
                  <LinkedText text={message.text} parts={message.styled} />
                </FoldText>
                {message.preview ? <PreviewCard preview={message.preview} /> : null}
              </>
            )}
            {onThread && message.threadCount ? (
              <Pressable onPress={onThread} accessibilityRole="button" hitSlop={6}>
                <InsideAccent>{plural(message.threadCount, '{n} answer in the thread', '{n} answers in the thread')}</InsideAccent>
              </Pressable>
            ) : null}
            <Text variant="caption" tone="faint">
              {status}
            </Text>
          </BubbleInks>
        </Pressable>
        {message.reactions ? <ReactionChips reactions={message.reactions} me={me} mine={mine && !thread} onReact={onReact} /> : null}
      </View>
      </InThread>
    </View>
  );
}

/** What an answer shows when the message it answers is not on this phone (in a Matrix chat, older than the ones fetched so far). */
export function Missing() {
  const colors = useColors();
  return (
    <View style={{ borderLeftWidth: 3, borderLeftColor: colors.primary, borderRadius: radius.sm, paddingVertical: 4, paddingHorizontal: space.sm, backgroundColor: withAlpha(colors.text, 0.07) }}>
      <Text variant="caption" tone="muted" style={{ fontStyle: 'italic' }}>
        {t('A message from before')}
      </Text>
    </View>
  );
}

// The reactions to a message, each emoji once with how many chose it; ours stands out, and
// tapping one reacts the same, or takes ours back.
export function ReactionChips({ reactions, me, mine, onReact }: { reactions: Record<string, string[]>; me: string; mine: boolean; onReact: (emoji: string) => void }) {
  const colors = useColors();
  const chosen = Object.entries(reactions).filter(([, who]) => who.length > 0);
  if (chosen.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: mine ? 'flex-end' : 'flex-start' }}>
      {chosen.map(([emoji, who]) => {
        const ours = who.includes(me);
        return (
          <Pressable
            key={emoji}
            onPress={() => onReact(emoji)}
            hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
            accessibilityRole="button"
            accessibilityLabel={`${emoji} ${who.length}`}
            accessibilityHint={ours ? t('Take back {emoji}', { emoji }) : t('React with {emoji}', { emoji })}
            accessibilityState={{ selected: ours }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: radius.pill,
              backgroundColor: ours ? withAlpha(colors.primary, 0.22) : colors.surface,
              borderWidth: 1,
              borderColor: ours ? colors.primary : withAlpha(colors.border, 0.8),
            }}
          >
            <Text style={{ fontSize: 15, lineHeight: 20 }}>{emoji}</Text>
            <Text variant="caption" tone="muted">
              {who.length}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// A photo or file in a message: fetched only when asked for, a photo then shown (a tap opens it on the
// whole screen), any file saved.
function FilePart({ file, onMenu }: { file: MatrixFile; onMenu?: () => void }) {
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const fetchable = !!(file.encrypted || file.url);
  // Asked for before the chat was left, and still on its way (#307).
  useEffect(() => {
    if (matrixFileGoing(file)) void get();
  }, []);

  async function get(): Promise<Uint8Array | null> {
    if (bytes) return bytes;
    setBusy(true);
    setNote('');
    try {
      const got = await matrixFile(file);
      setBytes(got);
      return got;
    } catch (error) {
      setNote(error instanceof Error ? error.message : t('The file could not be fetched.'));
      return null;
    } finally {
      setBusy(false);
    }
  }

  // True once it is done, saved or not; false if the owner went back (a photo shown on the whole screen then stays).
  async function save(choose = false): Promise<boolean> {
    const got = await get();
    if (!got) return false;
    try {
      if (!(await saveBytes(file.name, file.mime, got, choose))) return false;
      setNote(t('Saved.'));
    } catch (error) {
      setNote(plainError(error));
    }
    return true;
  }

  // Handed to the app the phone opens its kind with (a PDF reader), from memory (lib/open-with.ts).
  async function open() {
    const got = await get();
    if (!got) return;
    try {
      await openFileWith(file.name, file.mime, got);
    } catch (error) {
      setNote(plainError(error));
    }
  }

  const uri = useMemo(() => (file.kind === 'image' && bytes ? `data:${file.mime.startsWith('image/') ? file.mime : 'image/jpeg'};base64,${toBase64(bytes)}` : null), [file.kind, file.mime, bytes]);
  const ratio = file.w && file.h ? file.w / file.h : 4 / 3;
  return (
    <View style={{ gap: space.xs }}>
      {uri && bytes ? (
        <OpenPhoto uri={uri} name={file.name} size={bytes.length} w={file.w} h={file.h} style={{ width: 240, height: 240 / ratio, borderRadius: radius.sm }} onSave={save} onMenu={onMenu} />
      ) : (
        <Text numberOfLines={2}>
          {file.name}
          {file.size ? ` · ${fileSize(file.size)}` : ''}
        </Text>
      )}
      {fetchable ? (
        <Row>
          {file.kind === 'image' && !bytes ? <Button title={t('Show photo')} compact disabled={busy} onPress={() => void get()} /> : null}
          {file.kind === 'file' && CAN_OPEN_FILE ? <Button title={t('Open')} compact disabled={busy} onPress={() => void open()} /> : null}
          <Button title={t('Save')} kind="secondary" compact disabled={busy} onPress={() => void save()} />
        </Row>
      ) : null}
      {busy ? <Text variant="caption" tone="muted">{t('Fetching…')}</Text> : null}
      {note ? <Text variant="caption" tone="muted">{note}</Text> : null}
    </View>
  );
}

// A sticker: its picture fetched when asked for, as a photo's, or at once when it was before (one
// we sent, or looked at); then shown at a sticker's size, as wide and high as it says.
function StickerPart({ file }: { file: MatrixFile }) {
  const [bytes, setBytes] = useState<Uint8Array | null>(() => matrixFileKept(file));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const uri = useMemo(() => (bytes ? `data:${file.mime.startsWith('image/') ? file.mime : 'image/png'};base64,${toBase64(bytes)}` : null), [file.mime, bytes]);

  async function show() {
    setBusy(true);
    setNote('');
    try {
      setBytes(await matrixFile(file));
    } catch (error) {
      setNote(error instanceof Error ? error.message : t('The file could not be fetched.'));
    } finally {
      setBusy(false);
    }
  }

  const ratio = file.w && file.h ? file.w / file.h : 1;
  const named = file.name !== 'Sticker' ? file.name : '';
  if (uri) {
    return (
      <Image
        source={{ uri }}
        resizeMode="contain"
        style={{ width: ratio >= 1 ? STICKER_SIZE : STICKER_SIZE * ratio, height: ratio >= 1 ? STICKER_SIZE / ratio : STICKER_SIZE }}
        accessibilityLabel={named || t('Sticker')}
      />
    );
  }
  return (
    <View style={{ gap: space.xs }}>
      <Text numberOfLines={2}>{named ? t('Sticker: {name}', { name: named }) : t('Sticker')}</Text>
      {file.encrypted || file.url ? (
        <Row>
          <Button title={t('Show sticker')} compact disabled={busy} onPress={() => void show()} />
        </Row>
      ) : null}
      {busy ? <Text variant="caption" tone="muted">{t('Fetching…')}</Text> : null}
      {note ? <Text variant="caption" tone="muted">{note}</Text> : null}
    </View>
  );
}

// A voice message: played by components/matrix-voice.tsx, its sound fetched when played.
function VoicePart({ file }: { file: MatrixFile }) {
  return <VoiceClip type={file.mime} duration={file.duration} waveform={file.waveform} fetch={() => matrixFile(file)} />;
}

// A message whose key has not come to this device (#186): calm, with a dashed edge, not an
// error. It says what happened and that it opens by itself once the key comes; «Why?» tells more.
function lockedFrame(colors: ReturnType<typeof useColors>) {
  return { borderWidth: 1.5, borderStyle: 'dashed' as const, borderColor: colors.textFaint };
}

function LockedPart({ onAsk }: { onAsk?: () => Promise<boolean> }) {
  const colors = useColors();
  const [why, setWhy] = useState(false);
  // Asked: «Asked. It opens by itself if a device answers.»; or why it could not be.
  const [asked, setAsked] = useState<'' | 'asking' | 'asked' | 'failed'>('');
  const ask = () => {
    if (!onAsk || asked === 'asking') return;
    setAsked('asking');
    const before = asked;
    // False: nothing went (asked a moment ago, or the message names no key): «Asked» only if it was (FABLE! ν4).
    onAsk().then((went) => setAsked(went || before === 'asked' ? 'asked' : 'failed'), () => setAsked('failed'));
  };
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: '600' }}>{'🔒 ' + t('This message did not open here')}</Text>
      <Text variant="caption" tone="muted">
        {t('It came encrypted with a key this device does not have yet. If the key comes, it opens by itself.')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {onAsk ? (
          <Pressable onPress={ask} disabled={asked === 'asking'} accessibilityRole="button" hitSlop={8}>
            <Text variant="caption" color={colors.accentText} style={{ fontWeight: '600' }}>
              {t('Ask for it again')}
            </Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => setWhy((was) => !was)} accessibilityRole="button" accessibilityState={{ expanded: why }} hitSlop={8}>
          <Text variant="caption" color={colors.accentText} style={{ fontWeight: '600' }}>
            {why ? t('Hide') : t('Why?')}
          </Text>
        </Pressable>
      </View>
      {asked === 'asked' ? (
        <Text variant="caption" tone="muted">
          {t('Asked your other devices and the sender\'s. It opens by itself if one of them answers.')}
        </Text>
      ) : asked === 'failed' ? (
        <Text variant="caption" tone="muted">
          {t('Could not ask now. Try again when you are online.')}
        </Text>
      ) : null}
      {why ? (
        <Text variant="caption" tone="muted">
          {t('Each device gets the key from the sender\'s devices. This happens when this device was added after the message, or the sender\'s device was offline. Nothing is wrong with the chat, and nobody else can read it.')}
        </Text>
      ) : null}
    </View>
  );
}

/** A caption in the accent's ink as the bubble it is in reads it (BubbleInks): the words' in ours, stepped on theirs (#178). */
function InsideAccent({ children }: { children: string }) {
  const colors = useColors();
  return (
    <Text variant="caption" color={colors.accentText}>
      {children}
    </Text>
  );
}
