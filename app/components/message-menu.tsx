// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Platform, Pressable, ScrollView, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MORE_REACTIONS, REACTIONS } from '../lib/chat-parts';
import { t } from '../lib/i18n';
import { glossOf, mineOf } from '../theme/bubbles';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors, useMotion } from '../theme/context';

import { useGlassLift } from './glass';
import { Sheet, Text } from './ui';
import { ScreenModal } from './behind-lock';

// A message's menu, opened by pressing and holding it, in a contact's chat (app/chat.tsx) and in a
// group (components/group-chat.tsx): the message in a line, the reactions at a tap with more behind the last,
// then what can be done with it. The menu closes before what was picked runs, so a question it asks
// shows (on the web, over the sheet, it would not). It closes too when the app goes to the
// background: Android can take an open menu's window away then, and one left open in the app's
// state, unseen, kept the next hold from showing another. Each opening is a menu of its own (the
// screens give it a new key), for the same reason.
//
// With the motion effects on (#145 Θ2), the message lifts: the chat behind dims and, where the
// engine can (browsers), blurs; the message rises a little, larger, as a bubble of its own (ours in
// its gloss, theirs on the surface) with a deep shadow, the reactions come in above it and what can
// be done with it below, on a card of glass. Off, it is the sheet from below as before.

export type MenuAction = { title: string; onPress: () => void; danger?: boolean };

export function MessageMenu({ visible, onClose, line, way, mine, reaction, onReact, actions }: {
  visible: boolean;
  /** Whether the message is ours: the lifted bubble then stands on the right, in its gloss. */
  mine?: boolean;
  onClose: () => void;
  /** The message in one line (lib/message-line.ts). */
  line: string;
  /** How it came or went, when that is worth saying: through Nostr. */
  way?: string;
  /** Our reaction to it now, if any. */
  reaction?: string;
  /** Reacting is offered only when given: a message their phone has. */
  onReact?: (emoji: string) => void;
  actions: MenuAction[];
}) {
  const colors = useColors();
  const moving = useMotion();
  const lift = useGlassLift();
  const insets = useSafeAreaInsets();
  const up = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible || !moving) return;
    up.setValue(0);
    Animated.spring(up, { toValue: 1, useNativeDriver: Platform.OS !== 'web', bounciness: 7, speed: 13 }).start();
  }, [visible, moving, up]);
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (visible) setMore(false);
  }, [visible]);
  useEffect(() => {
    if (!visible) return;
    const away = AppState.addEventListener('change', (state) => {
      if (state === 'background') onClose();
    });
    return () => away.remove();
  }, [visible, onClose]);
  const after = (run: () => void) => {
    onClose();
    setTimeout(run, Platform.OS === 'web' ? 0 : 300);
  };
  const emoji = (sign: string) => (
    <Pressable
      key={sign}
      onPress={() => after(() => onReact?.(sign))}
      accessibilityRole="button"
      accessibilityState={{ selected: reaction === sign }}
      accessibilityLabel={reaction === sign ? t('Take back {emoji}', { emoji: sign }) : t('React with {emoji}', { emoji: sign })}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: reaction === sign ? withAlpha(colors.primary, 0.25) : pressed ? colors.surfacePressed : colors.surfaceAlt,
        borderWidth: reaction === sign ? 2 : 0,
        borderColor: colors.primary,
      })}
    >
      <Text style={{ fontSize: 22, lineHeight: 28 }}>{sign}</Text>
    </Pressable>
  );
  const reactionsRow = onReact ? (

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingVertical: 2 }}>
          {REACTIONS.map(emoji)}
          {more ? MORE_REACTIONS.map(emoji) : null}
          {more ? null : (
            <Pressable
              onPress={() => setMore(true)}
              accessibilityRole="button"
              accessibilityLabel={t('More reactions')}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? colors.surfacePressed : colors.surfaceAlt,
              })}
            >
              <Text style={{ fontSize: 22, lineHeight: 26, color: colors.textMuted }}>+</Text>
            </Pressable>
          )}
        </View>
  ) : null;
  const actionList = (
      <View>
        {actions.map((action) => (
          <Pressable
            key={action.title}
            onPress={() => after(action.onPress)}
            accessibilityRole="button"
            style={({ pressed }) => ({ paddingVertical: space.sm + 4, paddingHorizontal: space.sm, borderRadius: radius.md, backgroundColor: pressed ? colors.surfacePressed : 'transparent' })}
          >
            <Text variant="bodyStrong" color={action.danger ? colors.danger : colors.text}>
              {action.title}
            </Text>
          </Pressable>
        ))}
      </View>
  );
  if (moving) {
    const grow = up.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.04] });
    const rise = up.interpolate({ inputRange: [0, 1], outputRange: [14, -4] });
    const comeIn = up.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.2, 1] });
    // Ours in the colour chosen for it (#178), or the accent.
    const own = mineOf(colors);
    const bubble: ViewStyle = mine
      ? { backgroundColor: own.fill, ...glossOf(own.fill, own.ink), boxShadow: `0px 18px 40px ${withAlpha('#000000', 0.38)}, 0px 0px 0px 1px ${withAlpha(own.ink, 0.12)}` }
      : { backgroundColor: colors.surfaceAlt, boxShadow: `inset 0px 1px 0px ${withAlpha('#FFFFFF', 0.14)}, 0px 18px 40px ${withAlpha('#000000', 0.34)}` };
    const card: ViewStyle = { backgroundColor: colors.popover, borderRadius: 26, borderWidth: 1, borderColor: colors.border, boxShadow: `0px 14px 34px ${withAlpha('#000000', 0.3)}` };
    return (
      <ScreenModal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={[
            { flex: 1, backgroundColor: colors.overlay, paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.lg, paddingHorizontal: space.lg },
            Platform.OS === 'web' ? ({ backdropFilter: 'blur(14px) saturate(1.2)', WebkitBackdropFilter: 'blur(14px) saturate(1.2)' } as unknown as ViewStyle) : null,
          ]}
        >
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
            {/* A tap beside the message and its menu closes it, as on the sheet's dim. */}
            {/* Not itself a button for a screen reader, so the message, its reactions and actions stay
                each its own; Back, or the escape gesture, closes it there (#145 Θ2, ρ4). */}
            <Pressable style={{ flexGrow: 1, justifyContent: 'center' }} onPress={onClose} accessible={false} importantForAccessibility="no">
            <View onStartShouldSetResponder={() => true} style={{ width: '100%', maxWidth: 520, alignSelf: 'center', gap: space.md, alignItems: mine ? 'flex-end' : 'flex-start' }}>
              {reactionsRow ? (
                <Animated.View style={[card, lift, { padding: 6, borderRadius: 30, opacity: comeIn, transform: [{ scale: comeIn.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}>
                  {reactionsRow}
                </Animated.View>
              ) : null}
              {line || way ? (
                <Animated.View
                  style={[
                    { maxWidth: '86%', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 22, gap: 4 },
                    mine ? { borderBottomRightRadius: 8 } : { borderBottomLeftRadius: 8 },
                    bubble,
                    { transform: [{ translateY: rise }, { scale: grow }] },
                  ]}
                >
                  {line ? (
                    <Text numberOfLines={6} color={mine ? own.ink : colors.text}>
                      {line}
                    </Text>
                  ) : null}
                  {way ? (
                    <Text variant="caption" color={mine ? withAlpha(own.ink, 0.85) : colors.textMuted}>
                      {way}
                    </Text>
                  ) : null}
                </Animated.View>
              ) : null}
              <Animated.View style={[card, lift, { minWidth: 240, maxWidth: '100%', padding: 6, opacity: comeIn, transform: [{ translateY: comeIn.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
                {actionList}
              </Animated.View>
            </View>
            </Pressable>
          </ScrollView>
        </View>
      </ScreenModal>
    );
  }
  return (
    <Sheet visible={visible} onClose={onClose}>
      {line ? (
        <Text tone="muted" numberOfLines={2}>
          {line}
        </Text>
      ) : null}
      {way ? (
        <Text variant="caption" tone="muted">
          {way}
        </Text>
      ) : null}
      {reactionsRow}
      {actionList}
    </Sheet>
  );
}
