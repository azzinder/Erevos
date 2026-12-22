// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { faceCorners, type FaceShape } from '../lib/face-shape';
import { faceKey, faceName } from '../lib/net-face';
import type { Look } from '../theme/look';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { press } from '../lib/haptics';
import { plural, t } from '../lib/i18n';
import { rowTime, shownName, type InboxRow } from '../lib/inbox';
import { laterLabel } from '../lib/later';
import { notesSummary, type Note } from '../lib/myself';
import { inkOn, radius, space, takesGlass, withAlpha, type Colors } from '../theme/colors';
import { CLEAR_NEW_BAR, CLEAR_NEW_LINES } from '../theme/clear';
import { useStyles, useTheme } from '../theme/context';

import { BellIcon, LockIcon, PinIcon, QuietIcon, TimerIcon } from './icons';
import { KeyFace } from './key-face';
import { MyselfFace } from './myself-face';
import { SignedFace } from './net-face';
import { NetworkPicture } from './network-picture';
import { font, heaviestFont, Text } from './ui';
import { useGlassPane } from './glass-blur';

const MARKS = ['✓', '✓✓', '✓✓✓'];

/** A chat's row in a list of chats, as home has it (app/index.tsx) and hidden chats too
 *  (app/chat.tsx): tapped, it opens its chat, or does `onOpen` where one is given. In hidden chats
 *  (`hidden`), the chat of a network opens for the hidden place's own account (lib/network-place.ts). */
/** Where a row opens: its chat, on its network's screen; `hidden`, the hidden place's own. */
export function rowHref(row: InboxRow, hidden = false): string {
  // What makes a network's screen the hidden place's own: after its other parameters, or alone.
  const place = hidden ? '&hidden=1' : '';
  const placeOnly = hidden ? '?hidden=1' : '';
  // One person's chats as one row (#245) open as one view; never a hidden place's, which joins none.
  if (row.person && !hidden) return `/person-chat?key=${encodeURIComponent(row.person.keys[0])}&name=${encodeURIComponent(row.name)}`;
  return row.sms
    ? `/sms?to=${encodeURIComponent(row.sms)}`
    : row.network === 'matrix'
      ? row.invited
        ? `/matrix${placeOnly}`
        : `/matrix-chat?room=${encodeURIComponent(row.identity.slice('matrix:'.length))}${place}`
      : row.network === 'xmpp'
        ? row.invited
          ? `/xmpp${placeOnly}`
          : `/xmpp-chat?jid=${encodeURIComponent(row.identity.slice('xmpp:'.length))}${place}`
        : row.network === 'nostr'
          ? `/nostr-chat?key=${row.identity.slice('nostr:'.length)}${place}`
          : row.identity.startsWith('group:')
            ? `/group?id=${row.identity.slice(6)}`
            : `/chat?contact=${row.identity}`;
}

/** The shape a row's picture is drawn in (#182, #200): a group's or a person's, on every network. */
export function rowShape(row: InboxRow, look: Pick<Look, 'personShape' | 'groupShape'>): FaceShape {
  return row.identity.startsWith('group:') ? look.groupShape : look.personShape;
}

/** The small sign at the corner of a row's picture (#200): the network of a chat that is not Erevos's own, or of one person's last message. */
export function rowSign(row: Pick<InboxRow, 'sms' | 'network' | 'person'>): string | null {
  if (row.sms) return 'SMS';
  // One person's row whose last message is Erevos's own says so, beside the others of its networks (#245).
  if (row.person && !row.network) return 'Erevos';
  return row.network === 'matrix' ? '[m]' : row.network === 'xmpp' ? 'xmpp' : row.network === 'nostr' ? 'nostr' : null;
}

/**
 * A row's picture: the phone's contact photo of an SMS number, a Matrix or XMPP one, or the face
 * drawn from what names the chat. A chat on another network has the same face as an Erevos one, in
 * the look's shape, with the network's sign at its corner (#200).
 */
export function RowFace({ row, size, online = false, hidden = false }: { row: InboxRow; size: number; online?: boolean; hidden?: boolean }) {
  const { colors, look } = useTheme();
  const [photoFailed, setPhotoFailed] = useState(false);
  const corner = faceCorners(size, rowShape(row, look));
  const dot = Math.round(size * 0.27);
  const sign = rowSign(row);
  if (sign) {
    // Drawn from the whole of what names the chat (lib/net-face.ts faceKey): these are no hex keys.
    const drawn = <KeyFace identity={faceKey(row.identity)} name={faceName(row.name)} size={size} />;
    return (
      <SignedFace sign={sign} size={size}>
        {row.sms && row.photo && !photoFailed ? (
          // The picture the phone's contacts have for the number, read from them as it shows.
          <Image source={{ uri: row.photo }} style={{ width: size, height: size, ...corner }} onError={() => setPhotoFailed(true)} accessibilityIgnoresInvertColors />
        ) : row.network === 'matrix' || row.network === 'xmpp' ? (
          <NetworkPicture
            network={row.network}
            of={row.network === 'matrix' ? row.picture : row.identity.slice('xmpp:'.length)}
            size={size}
            fallback={sign}
            where={hidden ? 'place' : 'space'}
            corner={corner}
            empty={drawn}
          />
        ) : (
          drawn
        )}
      </SignedFace>
    );
  }
  return (
    <View>
      {/* Groups and people each in the shape chosen for them (#182). */}
      <KeyFace identity={row.identity.startsWith('group:') ? row.identity.slice(6) : row.identity} name={row.name} size={size} avatar={row.avatar} group={row.identity.startsWith('group:')} />
      {online ? <View style={{ position: 'absolute', right: 0, bottom: 0, width: dot, height: dot, borderRadius: dot / 2, borderWidth: 2, backgroundColor: colors.success, borderColor: colors.background }} /> : null}
    </View>
  );
}

export function ChatRow({
  row,
  now,
  online = false,
  hidden = false,
  onLong,
  onOpen,
}: {
  row: InboxRow;
  now: number;
  online?: boolean;
  hidden?: boolean;
  onLong?: () => void;
  onOpen?: () => void;
}) {
  const styles = useStyles(makeStyles);
  const { colors, look } = useTheme();
  // Under the glass in panes, each row is a pane of its own over the wallpaper (#139).
  const pane = look.look === 'glass' && look.glassKind === 'cards' && takesGlass(look.style);
  // And on the phone, real glass, as the tiles above them (#173).
  const glass = useGlassPane();
  const name = shownName(row);
  // A chat with something new glows softly, so it stands out before its number is read (#145 Θ1).
  // A muted one stays plain, as its number does.
  const lit = (row.unread > 0 || !!row.marked) && !row.muted;
  const preview = row.locked ? t('Locked with a PIN') : row.draft || row.last || (row.imported ? t('Imported chat, goes on here') : t('No messages yet'));
  if (look.clear) return <ClearChatRow row={row} now={now} name={name} preview={preview} lit={lit} online={online} hidden={hidden} onLong={onLong} onOpen={onOpen} />;
  return (
    <Pressable
      onLongPress={
        onLong
          ? () => {
              press();
              onLong();
            }
          : undefined
      }
      onPress={onOpen ?? (() => router.push(rowHref(row, hidden) as Href))}
      accessibilityRole="button"
      accessibilityLabel={`${name}${online ? t(', online') : ''}${row.unread ? t(', {n} not read', { n: row.unread }) : row.marked ? t(', marked as not read') : ''}`}
      style={({ pressed }) => [styles.row, lit && styles.lit, pane && styles.pane, pane && glass, pane && lit && styles.paneLit, pressed && styles.pressed]}
    >
      {/* A thin straight bar of the accent at the left of an unread chat (#182): drawn over the row,
          so it neither bends with its corners nor moves what is in it (FABLE! ν1). */}
      {lit ? <View pointerEvents="none" style={[styles.litBar, { backgroundColor: colors.primary, ...barEnds(pane ? PANE_RADIUS : radius.lg) }]} /> : null}
      <RowFace row={row} size={52} online={online} hidden={hidden} />
      <View style={styles.rowBody}>
        <View style={styles.rowLine}>
          <Text variant="bodyStrong" numberOfLines={1} style={[styles.rowName, !row.name && styles.mono]}>
            {name}
          </Text>
          {row.pinned ? <PinIcon color={colors.textFaint} size={13} /> : null}
          <Text variant="mono" color={row.unread ? colors.accentText : colors.textFaint} style={styles.time}>
            {rowTime(row.at, now)}
          </Text>
        </View>
        <View style={styles.rowLine}>
          <View style={styles.previewLine}>
            {row.locked ? <LockIcon color={colors.textMuted} size={13} /> : null}
            {row.muted ? <QuietIcon color={colors.textMuted} size={13} /> : null}
            {row.timer ? <TimerIcon color={colors.textMuted} size={13} /> : null}
            {row.draft && !row.locked ? (
              <Text variant="caption" color={colors.danger}>
                {t('Draft')}
              </Text>
            ) : row.lastSms ? (
              <Text variant="caption" color={colors.warning}>
                SMS
              </Text>
            ) : row.network === 'matrix' ? (
              <Text variant="caption" color={colors.success}>
                Matrix
              </Text>
            ) : row.network === 'xmpp' ? (
              <Text variant="caption" color={colors.success}>
                XMPP
              </Text>
            ) : row.network === 'nostr' ? (
              <Text variant="caption" color={colors.success}>
                Nostr
              </Text>
            ) : null}
            {row.last && row.mine && !row.lastSms && !row.draft ? (
              <Text variant="caption" color={row.mark === 2 ? colors.accentText : colors.textMuted}>
                {row.mark < 0 ? t('Waiting') : MARKS[row.mark]}
              </Text>
            ) : null}
            <Text
              numberOfLines={1}
              variant="caption"
              tone={row.unread ? undefined : 'muted'}
              style={[styles.preview, !row.last && styles.italic, row.unread ? styles.previewUnread : null]}
            >
              {preview}
            </Text>
          </View>
          {row.unread ? (
            <View style={styles.badge}>
              <Text variant="caption" color={colors.onPrimary} style={styles.badgeText}>
                {row.unread > 99 ? '99+' : row.unread}
              </Text>
            </View>
          ) : row.marked ? (
            // Marked not read by hand: a dot, as there is no number to give.
            <View style={styles.markedDot} />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/**
 * A chat's row in Clear view (Κ3): one with something new in a frame with a thick bar at its left,
 * «N new messages» in words and the whole last message, never cut; one read plainly, with no frame.
 */
function ClearChatRow({ row, now, name, preview, lit, online, hidden, onLong, onOpen }: {
  row: InboxRow;
  now: number;
  name: string;
  preview: string;
  lit: boolean;
  online: boolean;
  hidden: boolean;
  onLong?: () => void;
  onOpen?: () => void;
}) {
  const { colors } = useTheme();
  // In words what the plain row says by signs (FABLE! ν1, ν3): new messages also when muted, muted, marked.
  const said = [
    row.unread ? plural(row.unread, '{n} new message', '{n} new messages') : row.marked ? t('Marked as not read') : '',
    row.muted ? t('Muted') : '',
    row.pinned ? t('Pinned') : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      onLongPress={
        onLong
          ? () => {
              press();
              onLong();
            }
          : undefined
      }
      onPress={onOpen ?? (() => router.push(rowHref(row, hidden) as Href))}
      accessibilityRole="button"
      accessibilityLabel={`${name}${online ? t(', online') : ''}${said ? `, ${said}` : ''}, ${rowTime(row.at, now)}, ${preview}`}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.md, minHeight: 72, borderRadius: radius.md },
        lit ? { borderWidth: 2, borderColor: colors.border, borderLeftWidth: CLEAR_NEW_BAR, borderLeftColor: colors.primary, backgroundColor: colors.surface, marginVertical: space.xs } : null,
        pressed && { backgroundColor: colors.surfacePressed },
      ]}
    >
      <RowFace row={row} size={52} online={online} hidden={hidden} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
          <Text variant="heading" style={{ flex: 1 }}>
            {name}
          </Text>
          <Text variant="caption">{rowTime(row.at, now)}</Text>
        </View>
        {said ? <Text variant="bodyStrong">{said}</Text> : null}
        {row.draft && !row.locked ? <Text variant="caption" color={colors.danger}>{t('Draft')}</Text> : null}
        {/* What came when it is new, up to CLEAR_NEW_LINES lines (the chat shows the rest); two of an old one. */}
        <Text numberOfLines={lit ? CLEAR_NEW_LINES : 2} tone={lit ? undefined : 'muted'}>
          {preview}
        </Text>
      </View>
    </Pressable>
  );
}

// Chat with myself's row, at the top of the chats: its last note, or the reminders that came and
// were not read yet, in amber with their number, as a chat's unread messages are counted. It draws
// again when the next reminder's time comes. Tapped, it opens the space's, or does `onOpen`.
export function MyselfRow({ notes, onOpen }: { notes: Note[]; onOpen?: () => void }) {
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  const [now, setNow] = useState(Date.now());
  const { last, due, next } = notesSummary(notes, now);
  useEffect(() => {
    if (next === null) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(next - Date.now() + 500, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [next]);
  const line = (note: Note) => (note.pin ? `🔒 ${t('Locked note')}` : note.text.split('\n')[0] || (note.voice ? t('Voice message') : note.d ? t('Drawing') : (note.file?.name ?? '')));
  const shown = due.length > 0 ? due[due.length - 1] : last;
  const preview = shown ? line(shown) : t('Notes, links and reminders only you see');
  return (
    <Pressable
      onPress={onOpen ?? (() => router.push('/myself'))}
      accessibilityRole="button"
      accessibilityLabel={`${t('Chat with myself')}${due.length ? `, ${t('Reminders')}: ${due.length}` : ''}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <MyselfFace size={52} />
      <View style={styles.rowBody}>
        <View style={styles.rowLine}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.rowName}>
            {t('Chat with myself')}
          </Text>
          <PinIcon color={colors.textFaint} size={13} />
          {last ? (
            <Text variant="caption" color={due.length ? colors.warning : colors.textFaint}>
              {rowTime(due.length ? due[due.length - 1].due! : last.at, now)}
            </Text>
          ) : null}
        </View>
        <View style={styles.rowLine}>
          <View style={styles.previewLine}>
            {due.length || (shown?.due !== undefined && shown.due > now) ? <BellIcon color={due.length ? colors.warning : colors.textMuted} size={13} /> : null}
            <Text
              numberOfLines={1}
              variant="caption"
              tone={due.length ? undefined : 'muted'}
              color={due.length ? colors.warning : undefined}
              style={[styles.preview, !shown && styles.italic, due.length ? styles.previewUnread : null]}
            >
              {shown?.due !== undefined && shown.due > now ? `${laterLabel(shown.due)} · ${preview}` : preview}
            </Text>
          </View>
          {due.length ? (
            <View style={[styles.badge, { backgroundColor: colors.warning }]}>
              <Text variant="caption" color={inkOn(colors.warning)} style={styles.badgeText}>
                {due.length > 99 ? '99+' : due.length}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

// How thick the accent's bar at an unread chat's left is (#182).
export const UNREAD_BAR = 3;
// The corners of a chat on its own pane of glass.
export const PANE_RADIUS = 24;
/** Where the unread bar starts and ends: where the row's side is straight, below and above its
 *  corners of `corner` dp, and 10 dp in at least (FABLE! φ2). */
export const barEnds = (corner: number) => ({ top: Math.max(10, corner), bottom: Math.max(10, corner) });

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.sm + 2,
      paddingHorizontal: space.sm,
      marginHorizontal: -space.sm,
      borderRadius: radius.lg,
    },
    pressed: {
      backgroundColor: colors.surfacePressed,
    },
    lit: {
      backgroundColor: withAlpha(colors.primary, 0.07),
      boxShadow: `0px 0px 18px ${withAlpha(colors.primary, 0.22)}`,
    },
    paneLit: {
      borderColor: withAlpha(colors.primary, 0.45),
    },
    pane: {
      marginHorizontal: 0,
      marginVertical: 3,
      paddingHorizontal: space.md,
      borderRadius: PANE_RADIUS,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    rowBody: {
      flex: 1,
      gap: 3,
    },
    rowLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    rowName: {
      flex: 1,
    },
    mono: {
      fontFamily: 'monospace',
      fontSize: 14,
    },
    previewLine: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    preview: {
      flex: 1,
      fontSize: 14,
    },
    // Not read: its text in the style's heaviest letters (#181); in Nocturne, whose «bold» is
    // medium, that stays its semibold (FABLE! φ1).
    // The row's time in typewriter letters, spaced (#182).
    time: {
      fontSize: 12,
      letterSpacing: 0.4,
    },
    // A chat with something unread: a thin bar of the accent at its left (#182).
    litBar: {
      position: 'absolute',
      left: 0,
      width: UNREAD_BAR,
      borderRadius: UNREAD_BAR / 2,
    },
    previewUnread: {
      ...heaviestFont(),
    },
    italic: {
      fontStyle: 'italic',
    },
    badge: {
      minWidth: 22,
      height: 22,
      paddingHorizontal: 6,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
    markedDot: {
      width: 12,
      height: 12,
      marginRight: 5,
      borderRadius: 6,
      backgroundColor: colors.primary,
    },
    badgeText: {
      fontSize: 12,
      ...font('700'),
    },
  });
