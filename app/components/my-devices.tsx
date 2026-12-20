// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { SHARE_NAMES, SHARE_SHORT, type DeviceMood, type ShareKind, type ShareState, type ShareTone } from '../lib/device-state';
import { t } from '../lib/i18n';
import { radius, space, withAlpha, type Colors } from '../theme/colors';
import { useColors } from '../theme/context';
import { ChatsIcon, ChevronIcon, DevicesIcon, GearIcon, GlobeIcon, PersonIcon, PhoneIcon, PhotoIcon, SmsIcon, StackIcon } from './icons';
import { Text, Toggle } from './ui';

// The pieces of My devices (app/devices.tsx; his card 12-13, erevos-ui-preview/my-devices): a
// device's card in the list, a line for each kind on its page, the code to compare in boxes, and the
// steps of linking. Colour is never the only sign: each tone has its mark, and the words are in the
// page's own inks; only the marks and dots take the tone's colour.

export function toneColor(colors: Colors, tone: ShareTone): string {
  return tone === 'ok' ? colors.success : tone === 'warn' ? colors.warning : tone === 'coming' ? colors.accentText : colors.textFaint;
}

const TONE_MARK: Record<ShareTone, string> = { ok: '✓', coming: '↻', waits: '…', warn: '!', off: '–', info: 'i' };

function KindIcon({ kind, color }: { kind: ShareKind; color: string }) {
  const size = 20;
  switch (kind) {
    case 'chats':
      return <ChatsIcon color={color} size={size} />;
    case 'contacts':
      return <PersonIcon color={color} size={size} />;
    case 'files':
      return <PhotoIcon color={color} size={size} />;
    case 'settings':
      return <GearIcon color={color} size={size} />;
    case 'accounts':
      return <GlobeIcon color={color} size={size} />;
    case 'sms':
      return <SmsIcon color={color} size={size} />;
    case 'collection':
      return <StackIcon color={color} size={size} />;
  }
}

/** A device's sign, with a dot for how it is now: open, closed, linking, or behind. */
export function DeviceFace({ phone, mood }: { phone?: boolean; mood: DeviceMood | 'holds' }) {
  const colors = useColors();
  const dot = mood === 'open' || mood === 'holds' ? colors.success : mood === 'problem' ? colors.warning : mood === 'linking' ? colors.accentText : colors.textFaint;
  return (
    <View style={{ width: 44, height: 44, borderRadius: radius.chip, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
      {phone ? <PhoneIcon color={colors.text} size={20} /> : <DevicesIcon color={colors.text} size={22} />}
      <View style={{ position: 'absolute', right: -2, bottom: -2, width: 12, height: 12, borderRadius: 6, backgroundColor: dot, borderWidth: 2, borderColor: colors.ground }} />
    </View>
  );
}

/** A small chip: its mark and words, tinted by its tone. */
export function ToneChip({ tone, words }: { tone: ShareTone; words: string }) {
  const colors = useColors();
  const color = toneColor(colors, tone);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.chip, backgroundColor: withAlpha(color, 0.14) }}>
      <Text variant="caption" color={color} style={{ fontWeight: '700' }}>
        {TONE_MARK[tone]}
      </Text>
      <Text variant="caption" style={{ fontWeight: '600' }}>
        {words}
      </Text>
    </View>
  );
}

/**
 * A linked device in the list: its face, name, a line, the chip of how it is as a whole, and a dot
 * for each kind under it. Narrower than 400, the chip goes on a line of its own.
 */
export function DeviceCard({ name, line, mood, overall, shares, narrow, onPress, phone, badge }: {
  name: string;
  line: string;
  mood: DeviceMood | 'holds';
  overall?: { tone: ShareTone; words: string };
  shares?: ShareState[];
  narrow: boolean;
  onPress?: () => void;
  phone?: boolean;
  badge?: string;
}) {
  const colors = useColors();
  const chip = overall ? <ToneChip tone={overall.tone} words={overall.words} /> : badge ? <ToneChip tone="ok" words={badge} /> : null;
  const body = (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <DeviceFace phone={phone} mood={mood} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {name}
          </Text>
          <Text variant="caption" tone="muted">
            {line}
          </Text>
        </View>
        {!narrow ? chip : null}
        {onPress ? <ChevronIcon color={colors.textFaint} size={14} /> : null}
      </View>
      {narrow && chip ? <View style={{ paddingLeft: 44 + space.md }}>{chip}</View> : null}
      {shares && shares.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, paddingLeft: 44 + space.md }}>
          {shares.map((s) => (
            <View key={s.kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: toneColor(colors, s.tone) }} />
              <Text variant="caption" tone="muted">
                {t(SHARE_SHORT[s.kind])}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
  const label = [name, line, overall?.words ?? badge ?? '', ...(shares ?? []).map((s) => `${t(SHARE_SHORT[s.kind])}: ${s.words}`)].filter(Boolean).join(', ');
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={label}>
      {body}
    </View>
  );
}

/** One kind on a device's page: its sign, name, how it is, and what may follow (a button, a switch). */
export function ShareRow({ share, note, toggle, children }: { share: ShareState; note?: string; toggle?: { on: boolean; onPress: () => void }; children?: ReactNode }) {
  const colors = useColors();
  const color = toneColor(colors, share.tone);
  const words = (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text variant="bodyStrong">{t(SHARE_NAMES[share.kind])}</Text>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <Text variant="caption" color={color} style={{ fontWeight: '700' }}>
          {TONE_MARK[share.tone]}
        </Text>
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {share.words}
        </Text>
      </View>
      {note ? (
        <Text variant="caption" tone="faint">
          {note}
        </Text>
      ) : null}
      {children}
    </View>
  );
  const row = (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: space.sm }}>
      <View style={{ paddingTop: 2 }}>
        <KindIcon kind={share.kind} color={colors.textMuted} />
      </View>
      {words}
      {toggle ? <Toggle on={toggle.on} /> : null}
    </View>
  );
  return toggle ? (
    <Pressable onPress={toggle.onPress} accessibilityRole="switch" accessibilityState={{ checked: toggle.on }} aria-checked={toggle.on} accessibilityLabel={`${t(SHARE_NAMES[share.kind])}, ${share.words}`}>
      {row}
    </Pressable>
  ) : (
    row
  );
}

/** A line that opens more, with its arrow; `danger` in the danger ink. */
export function MoreRow({ title, onPress, danger, sign }: { title: string; onPress: () => void; danger?: boolean; sign?: ReactNode }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm + 2, opacity: pressed ? 0.7 : 1 })}>
      {sign}
      <Text variant="bodyStrong" color={danger ? colors.danger : undefined} style={{ flex: 1 }}>
        {title}
      </Text>
      {danger ? null : <ChevronIcon color={colors.textFaint} size={14} />}
    </Pressable>
  );
}

/** The code to compare, each digit in a box of its own, large, read out whole to a screen reader. */
export function CodeBoxes({ code }: { code: string }) {
  const colors = useColors();
  const digits = code.replace(/\s+/g, '').split('');
  return (
    <View accessible accessibilityLabel={code} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' }}>
      {digits.map((d, i) => (
        <View key={`${i}-${d}`} style={{ minWidth: 44, paddingVertical: space.sm, paddingHorizontal: space.sm, borderRadius: radius.chip, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }}>
          <Text variant="title" style={{ fontVariant: ['tabular-nums'] }}>
            {d}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** A numbered step of linking, with ✓ once done. */
export function LinkStep({ n, done, now, children }: { n: number; done: boolean; now: boolean; children: ReactNode }) {
  const colors = useColors();
  const ring = done ? colors.success : now ? colors.primary : colors.border;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? withAlpha(colors.success, 0.18) : now ? colors.primary : 'transparent', borderWidth: done || now ? 0 : 1, borderColor: ring }}>
        <Text variant="caption" color={done ? colors.text : now ? colors.onPrimary : colors.textMuted} style={{ fontWeight: '700' }}>
          {done ? '✓' : String(n)}
        </Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: space.sm }}>{children}</View>
    </View>
  );
}
