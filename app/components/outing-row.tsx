// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { locale, plural, t } from '../lib/i18n';
import { outings, type Outing } from '../lib/outing';
import { spaceChatsNow } from '../lib/space-chats';
import { radius, space, withAlpha, type Colors } from '../theme/colors';
import { useStyles, useTheme } from '../theme/context';

import { PinIcon, PlaceIcon } from './icons';
import { font, Text } from './ui';

// The outings at the top of the chats (#125): each one going on, and each invite, pinned above the
// list while it lasts, with how it stands (an SOS heard or going, or until when), so it is always in
// sight; tapped, it opens in Outings (app/outing.tsx), where SOS is held down. Gone from here once it
// ended, unless this phone's own SOS still goes (Outings.listed). The space's own, as Outings is.

const timeText = (at: number) => new Date(at).toLocaleString(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' });

/** The outings going on and the invites, as they change, for the top of the chats. */
export function useOutingsShown(): { going: Outing[]; invites: Outing[]; now: number } {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const stop = outings.onChange(() => setNow(Date.now()));
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      stop();
      clearInterval(tick);
    };
  }, []);
  return { going: outings.listed(now), invites: outings.invites(), now };
}

/** At most this many rows at the top of the chats; the rest in one line that opens Outings. */
export const OUTING_ROWS_MOST = 2;

type Row = { outing: Outing; line: string; alarm: boolean; until: number };

/**
 * The rows of the outings going on and the invites, pinned at the top of the chats: at most
 * OUTING_ROWS_MOST, an SOS first, then the nearest end, then the invites; the rest said in one line,
 * so the chats always show beneath, on a small phone too.
 */
export function OutingRows({ going, invites, now }: { going: Outing[]; invites: Outing[]; now: number }) {
  const styles = useStyles(makeStyles);
  if (going.length === 0 && invites.length === 0) return null;
  // Any contact names a leader, one not accepted yet too: an invite comes only from a contact.
  const contacts = spaceChatsNow()?.e2e.contacts() ?? [];
  const nameOfContact = (i: string) => contacts.find((c) => c.identity === i && !c.request)?.name ?? '';
  const rows: Row[] = going.map((o) => {
    const mine = outings.mySosOf(o.id);
    const sos = outings.sosHeard(o.id);
    const line = mine
      ? mine.seen
        ? t('Your SOS was seen.')
        : t('Your SOS goes every half a minute until someone sees it.')
      : sos.length > 0
        ? sos.map((s) => t('SOS from {name}', { name: outings.nameOf(o, s.from, nameOfContact) })).join(' · ')
        : o.until > now
          ? t('Until {time}', { time: timeText(o.until) })
          : t('Ended at {time}. Your SOS still goes: open it to stop it.', { time: timeText(o.until) });
    return { outing: o, line, alarm: !!mine || sos.length > 0, until: o.until };
  });
  rows.sort((a, b) => Number(b.alarm) - Number(a.alarm) || a.until - b.until);
  for (const o of invites) {
    const leader = contacts.find((c) => c.identity === o.leader)?.name;
    rows.push({ outing: o, line: leader ? t('{name} invites you to {outing}', { name: leader, outing: o.name }) : t('Someone invites you to {outing}', { outing: o.name }), alarm: false, until: o.until });
  }
  const more = rows.length - OUTING_ROWS_MOST;
  return (
    <View>
      {rows.slice(0, OUTING_ROWS_MOST).map((r) => (
        <OutingRow key={r.outing.id} outing={r.outing} line={r.line} alarm={r.alarm} />
      ))}
      {more > 0 ? (
        <Pressable onPress={() => router.push('/outing')} accessibilityRole="button" style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
          <Text variant="caption" tone="muted">
            {plural(more, 'and {n} more outing', 'and {n} more outings')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function OutingRow({ outing, line, alarm }: { outing: Outing; line: string; alarm: boolean }) {
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  const tint = alarm ? colors.danger : colors.primary;
  return (
    <Pressable
      onPress={() => router.push(`/outing?id=${outing.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${t('Outings')}: ${outing.name}. ${line}`}
      style={({ pressed }) => [styles.row, alarm && { backgroundColor: withAlpha(colors.danger, 0.1) }, pressed && styles.pressed]}
    >
      <View style={[styles.face, { backgroundColor: withAlpha(tint, 0.15), borderColor: tint }]}>
        <PlaceIcon color={tint} size={26} />
      </View>
      <View style={styles.body}>
        <View style={styles.line}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.name}>
            {outing.name}
          </Text>
          <PinIcon color={colors.textFaint} size={13} />
        </View>
        <Text variant="caption" numberOfLines={2} color={alarm ? colors.danger : undefined} tone={alarm ? undefined : 'muted'} style={alarm ? styles.alarm : undefined}>
          {line}
        </Text>
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.sm,
      paddingHorizontal: space.sm,
      borderRadius: radius.lg,
    },
    pressed: {
      backgroundColor: colors.surfacePressed,
    },
    more: {
      paddingVertical: space.xs,
      paddingHorizontal: space.sm,
      borderRadius: radius.lg,
    },
    face: {
      width: 52,
      height: 52,
      borderRadius: 26,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: {
      flex: 1,
      gap: 3,
    },
    line: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    name: {
      flex: 1,
    },
    alarm: {
      ...font('700'),
    },
  });
