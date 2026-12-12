// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { Pressable, View } from 'react-native';

import { BAR_COLOURS, BAR_DESIGNS, BAR_ICONS, BAR_WORDS, FIRST_BAR, barStops, wordShown, type BarColours } from '../lib/bar-look';
import { BAR_LABELS, type BarTab } from '../lib/bottom-bar';
import { t } from '../lib/i18n';
import { radius, space } from '../theme/colors';
import { useTheme } from '../theme/context';
import { BarSign } from './bar-sign';
import { Chip, Row, SectionTitle, Text, TextButton } from './ui';

// Appearance → Bottom bar (#199): the icon set, the colours, the design and the words of the bar at
// the foot of the main screens, as the widget has its own (components/widget-order.tsx), with the
// bar's tabs drawn as they will look. The space's, like the rest of its look.

const SHOWN: BarTab[] = ['messages', 'calls', 'contacts', 'collection', 'devices'];

/** The Bottom bar section; `titled` false on a screen of its own. */
export function BarChoice({ titled = true }: { titled?: boolean }) {
  const { colors, look, setLook } = useTheme();
  const first = (Object.keys(FIRST_BAR) as (keyof typeof FIRST_BAR)[]).every((key) => look[key] === FIRST_BAR[key]);
  return (
    <>
      {titled ? <SectionTitle title={t('Bottom bar')} /> : null}
      <Text variant="caption" tone="muted">
        {look.clear ? t('Easy-read view keeps its own bar, with large buttons and their words. What you choose here shows once Easy-read view is off.') : t('This is how it will look:')}
      </Text>
      {/* The tabs as the bar will draw them, the first as the chosen one. Not the bar itself: nothing here is pressed. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', justifyContent: 'space-around', padding: space.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}
      >
        {SHOWN.map((tab, place) => (
          <View key={tab} style={{ alignItems: 'center', gap: 3, minWidth: 44 }}>
            <BarSign tab={tab} on={place === 0} icons={look.barIcons} colours={look.barColours} />
            {wordShown(look.barWords, place === 0) ? (
              <Text variant="caption" numberOfLines={1} color={place === 0 ? colors.text : colors.textMuted} style={{ fontSize: 11, fontWeight: place === 0 ? '700' : '500' }}>
                {t(BAR_LABELS[tab])}
              </Text>
            ) : null}
          </View>
        ))}
      </View>

      <Text variant="label">{t('Icon set')}</Text>
      <Row wrap>
        {BAR_ICONS.map((set) => (
          <Chip key={set.id} label={t(set.name)} selected={look.barIcons === set.id} onPress={() => setLook({ barIcons: set.id })} />
        ))}
      </Row>
      <Text variant="label">{t('Icon colours')}</Text>
      <Row wrap>
        {BAR_COLOURS.map((choice) => (
          <ColourChoice key={choice.id} id={choice.id} label={t(choice.name)} selected={look.barColours === choice.id} onPress={() => setLook({ barColours: choice.id })} />
        ))}
      </Row>
      <Text variant="label">{t('Design of the bar')}</Text>
      <Row wrap>
        {BAR_DESIGNS.map((design) => (
          <Chip key={design.id} label={t(design.name)} selected={look.barDesign === design.id} onPress={() => setLook({ barDesign: design.id })} />
        ))}
      </Row>
      <Text variant="label">{t('Words under the icons')}</Text>
      <Row wrap>
        {BAR_WORDS.map((words) => (
          <Chip key={words.id} label={t(words.name)} selected={look.barWords === words.id} onPress={() => setLook({ barWords: words.id })} />
        ))}
      </Row>
      <Text variant="caption" tone="faint">
        {t('The chosen tab always stands out by more than its colour, and a screen reader is told every tab by its name, with or without the words.')}
      </Text>
      {first ? null : <TextButton title={t('First look')} onPress={() => setLook({ ...FIRST_BAR })} />}
    </>
  );
}

/** A choice of colours with them as a small strip before its name. */
function ColourChoice({ id, label, selected, onPress }: { id: BarColours; label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const dots = id === 'accent' ? [colors.primary] : SHOWN.map((tab) => barStops(id, tab, colors.primary).bottom);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: 44,
        paddingHorizontal: 12,
        borderRadius: radius.chip,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.surfacePressed : pressed ? colors.surfaceAlt : colors.surface,
      })}
    >
      <View style={{ flexDirection: 'row' }}>
        {dots.map((hex, i) => (
          <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: hex, marginLeft: i ? -4 : 0, borderWidth: 1, borderColor: colors.surface }} />
        ))}
      </View>
      <Text variant="label">{label}</Text>
    </Pressable>
  );
}
