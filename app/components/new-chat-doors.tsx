// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CheckIcon, ChevronIcon, GlobeIcon } from './icons';
import { Button, buttonColors, Field, Input, Row, Text } from './ui';
import { t } from '../lib/i18n';
import { MAX_NAME } from '../lock/e2e-data';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';

// Add a contact (app/chat.tsx, with no chat open) asks one thing, how to connect with someone, and
// each answer is a page of its own: beside me (components/near-me.tsx) and far from me (an invite to
// send, components/welcome-invite.tsx, or a code said on a call, components/shown-code.tsx); a code
// or link already given has a small line under them (components/their-code.tsx). All three end on
// the same page, You are connected. The rest of New chat, this phone's own link, who is blocked
// and what is for advanced users, waits behind three small buttons under them.
//
// The answers are what the page is: two large doors, the first
// lit in the look's own colour, as the way for the one beside you is the one most take.

/** The pages of New chat: its first one, the three doors, where they end, and the rest. */
export type Door = 'root' | 'touch' | 'near' | 'far' | 'code' | 'done' | 'link' | 'blocked' | 'advanced';

const WHITE = '#ffffff';

// Two phones side by side, for Near me.
function NearSign({ size = 26, color = WHITE }: { size?: number; color?: string }) {
  const k = size / 22;
  const phone = (x: number, y: number) => (
    <View style={{ position: 'absolute', left: x * k, top: y * k, width: 8.5 * k, height: 15 * k, borderWidth: 1.9 * k, borderColor: color, borderRadius: 2.4 * k }} />
  );
  return (
    <View style={{ width: size, height: size }}>
      {phone(1.5, 5.5)}
      {phone(12, 1.5)}
    </View>
  );
}

// Waves, as NFC is drawn, for Touch phones (#216).
function TouchSign({ size = 26, color = WHITE }: { size?: number; color?: string }) {
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      {[0.3, 0.55, 0.8].map((k) => (
        <View
          key={k}
          style={{ width: (size * k) / 2, height: size * k, marginLeft: -(size * k) / 5, borderWidth: 1.9, borderLeftWidth: 0, borderColor: color, borderTopRightRadius: size, borderBottomRightRadius: size }}
        />
      ))}
    </View>
  );
}

// A door: its sign in a tile, what it is, and one line of what it does. `lit`: the first of them,
// drawn as the look draws its main button (filled, or in Nocturne outlined), the others as cards.
function DoorCard({ lit = false, sign, title, line, onPress }: {
  lit?: boolean;
  sign: (color: string) => ReactNode;
  title: string;
  line: string;
  onPress: () => void;
}) {
  const colors = useColors();
  const main = buttonColors('primary', colors);
  const ink = lit ? main.fg : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${line}`}
      style={({ pressed }) => [
        styles.door,
        {
          borderRadius: radius.lg,
          backgroundColor: lit ? (pressed ? main.pressed : main.bg) : colors.surface,
          borderColor: lit ? (main.line ?? 'transparent') : withAlpha(colors.border, 0.6),
        },
        pressed && !lit && styles.pressed,
      ]}
    >
      <View style={[styles.doorSign, { borderRadius: radius.md, backgroundColor: lit ? withAlpha(ink, 0.16) : colors.surfaceAlt }]}>{sign(lit ? ink : colors.accentText)}</View>
      <View style={styles.grow}>
        <Text variant="heading" color={ink}>
          {title}
        </Text>
        <Text variant="caption" color={lit ? withAlpha(ink, 0.82) : colors.textMuted}>
          {line}
        </Text>
      </View>
      <ChevronIcon color={lit ? withAlpha(ink, 0.7) : colors.textFaint} />
    </Pressable>
  );
}

/**
 * How to connect with someone (#134): two doors, beside me and far from me, a line that the way is
 * chosen by itself, and a small one for a code or link already given. `invites`: whether far sends
 * an invite, or only this phone's contact link; `code`: whether it has a code to say on a call too.
 */
export function Doors({ invites, code = false, touch = false, onOpen }: { invites: boolean; code?: boolean; touch?: boolean; onOpen: (door: 'touch' | 'near' | 'far' | 'code') => void }) {
  const colors = useColors();
  return (
    <View style={styles.doors}>
      <Text variant="heading" accessibilityRole="header" style={styles.question}>
        {t('How do you want to connect with someone?')}
      </Text>
      {touch ? (
        <Text variant="body" tone="muted">
          {t('If you are together, touching is the quickest and safest way.')}
        </Text>
      ) : null}
      {/* #216: on an Android phone with NFC, touching comes first: the quickest, and checked in person. */}
      {touch ? (
        <DoorCard
          lit
          sign={(color) => <TouchSign color={color} />}
          title={t('Touch phones')}
          line={t('Added already verified. Both phones need NFC, on Android or Sailfish OS.')}
          onPress={() => onOpen('touch')}
        />
      ) : null}
      <DoorCard
        lit={!touch}
        sign={(color) => <NearSign color={color} />}
        title={t('They are beside me')}
        line={t('Scan their QR code, or find them automatically.')}
        onPress={() => onOpen('near')}
      />
      <DoorCard
        sign={(color) => <GlobeIcon color={color} size={26} />}
        title={t('They are far away')}
        line={
          code
            ? invites
              ? t('Send an invite with any app, or tell them a code on a call.')
              : t('Send your contact link with any app, or tell them a code on a call.')
            : invites
              ? t('Send an invite with any app.')
              : t('Send your contact link with any app: they add you with it.')
        }
        onPress={() => onOpen('far')}
      />
      <Text variant="caption" tone="muted" style={styles.question}>
        {t('The way to connect, the encryption and the routes are chosen automatically.')}
      </Text>
      <Pressable onPress={() => onOpen('code')} accessibilityRole="button" style={styles.given}>
        <Text variant="caption" tone="muted">
          {t('Were you given a code or a link?')}{' '}
          <Text variant="caption" color={colors.accentText} style={styles.givenLink}>
            {t('Paste it')}
          </Text>
        </Text>
      </Pressable>
    </View>
  );
}

/** The rest of New chat, under the doors: small buttons side by side, each opening its page. */
export function Rest({ rows }: { rows: { title: string; onPress: () => void }[] }) {
  const colors = useColors();
  return (
    <View style={styles.rest}>
      {rows.map((row) => (
        <Pressable
          key={row.title}
          onPress={row.onPress}
          accessibilityRole="button"
          style={({ pressed }) => [styles.restChip, { borderRadius: radius.chip, backgroundColor: pressed ? colors.surfacePressed : colors.surfaceAlt }]}
        >
          <Text variant="label" numberOfLines={1}>
            {row.title}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/**
 * You are connected, where every door ends: the contact's face, the name they take in the chats
 * here, which the other phone may have said and the owner may change, then writing to them or
 * adding someone else.
 */
export function Joined({ face, name, verified = false, by, oneWay = false, onTouchAgain, onShowQr, onName, onWrite, onAnother, children }: {
  face: ReactNode;
  /** Their name here now: what the field starts with. */
  name: string;
  /** Whether they are checked in person already: added beside this phone by the same pictures (#134). */
  verified?: boolean;
  /** How: 'touch', the phones touched (#216), said as such and not as «surely them». */
  by?: 'touch' | 'call';
  /** By touch, theirs came but theirs never said it took this one's: said, with touching again or the QR code. */
  oneWay?: boolean;
  onTouchAgain?: () => void;
  onShowQr?: () => void;
  /** The name as typed, kept as the field is left. */
  onName: (name: string) => void;
  onWrite: () => void;
  onAnother: () => void;
  children?: ReactNode;
}) {
  const colors = useColors();
  const [typed, setTyped] = useState(name);
  // The name may come a moment after the page: taken while nothing was typed over it.
  useEffect(() => setTyped(name), [name]);
  const keep = () => {
    if (typed.trim() !== name.trim()) onName(typed.trim());
  };
  return (
    <View style={styles.joined}>
      <View style={styles.faceBox}>
        {face}
        <View style={[styles.check, { backgroundColor: colors.success, borderColor: colors.background }]}>
          <CheckIcon color={WHITE} size={14} />
        </View>
      </View>
      <Text variant="title" style={styles.center} accessibilityRole="header">
        {t('You are connected')}
      </Text>
      <View style={[styles.state, { borderRadius: radius.chip, backgroundColor: verified ? withAlpha(colors.success, 0.16) : colors.surfaceAlt }]}>
        <Text variant="label" color={verified ? colors.success : colors.textMuted}>
          {verified ? `✓ ${by === 'touch' ? t('Verified by touch') : by === 'call' ? t('Verified on a call') : t('Verified')}` : t('Added')}
        </Text>
      </View>
      {oneWay ? (
        <View style={[styles.oneWay, { borderRadius: radius.lg, borderColor: colors.warning, backgroundColor: withAlpha(colors.warning, 0.1) }]}>
          <Text>{t('Added on this phone, but the other phone may not have taken yours. Touch the phones again, or let it scan your QR code.')}</Text>
          <Row wrap style={styles.buttons}>
            {onTouchAgain ? <Button title={t('Touch again')} onPress={onTouchAgain} /> : null}
            {onShowQr ? <Button title={t('Show my QR code')} kind="secondary" onPress={onShowQr} /> : null}
          </Row>
        </View>
      ) : null}
      <Text tone="muted" style={styles.center}>
        {verified && by === 'touch'
          ? t('Its link came from the phone you touched. What you write to each other is end-to-end encrypted.')
          : verified && by === 'call'
          ? t('Verified on a call, by the same six pictures on both phones. What you write to each other is end-to-end encrypted.')
          : verified
          ? t('Verified in person, so it is surely them. What you write to each other is end-to-end encrypted.')
          : t('What you write to each other is end-to-end encrypted. To be sure it is them, verify when you meet: in the chat, tap their name, then Safety number.')}
      </Text>
      <View style={styles.stretch}>
        <Field label={t('Their name in your chats')}>
          <Input value={typed} onChangeText={setTyped} onEndEditing={keep} onSubmitEditing={keep} placeholder={t('Name')} maxLength={MAX_NAME} autoCorrect={false} />
        </Field>
      </View>
      {children}
      <Row wrap style={styles.buttons}>
        <Button
          title={t('Write a message')}
          onPress={() => {
            keep();
            onWrite();
          }}
        />
        <Button
          title={t('Add someone else')}
          kind="secondary"
          onPress={() => {
            keep();
            onAnother();
          }}
        />
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  oneWay: {
    alignSelf: 'stretch',
    borderWidth: 1,
    padding: space.md,
    gap: space.sm,
  },
  state: {
    alignSelf: 'center',
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
  },
  given: {
    alignItems: 'center',
    paddingVertical: space.sm,
  },
  givenLink: {
    fontWeight: '700',
  },
  doors: {
    gap: space.md,
  },
  question: {
    paddingHorizontal: space.xs,
  },
  door: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 92,
    padding: space.lg,
    borderWidth: 1,
  },
  doorSign: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rest: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.sm,
    paddingTop: space.xs,
  },
  restChip: {
    minHeight: 44,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  grow: {
    flex: 1,
    gap: 2,
  },
  pressed: {
    opacity: 0.7,
  },
  joined: {
    alignItems: 'center',
    gap: space.sm,
    paddingTop: space.lg,
  },
  faceBox: {
    padding: 4,
  },
  check: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  stretch: {
    alignSelf: 'stretch',
  },
  buttons: {
    justifyContent: 'center',
  },
});
