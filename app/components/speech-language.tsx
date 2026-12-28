// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { lang, t } from '../lib/i18n';
import { languagesWith, namedLanguages, setSpeechLanguage, useSpeechLanguage, type SpeechLanguage, type SpeechPlace, type SpeechUse } from '../lib/speech-language';
import { radius, space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { Input, Text } from './ui';

// The language spoken, in the sheets that write out speech (components/speech-sheet.tsx,
// components/dictate-sheet.tsx): the one the model hears by itself, or one chosen from the list a
// tap on the row opens. Kept for the next time (lib/speech-language.ts), by the space, or by the
// hidden place whose chats the sheet is in (app/chat.tsx says so around them).

const SpeechPlaceContext = createContext<SpeechPlace>(null);

/** Around a hidden place's chats: the languages chosen inside are that place's. */
export const SpeechPlaceProvider = SpeechPlaceContext.Provider;

/** Whose choice of language counts here: a hidden place's, or null for the open space's. */
export const useSpeechPlace = (): SpeechPlace => useContext(SpeechPlaceContext);

export function SpeechLanguageRow({ use, disabled, onChosen }: {
  use: SpeechUse;
  /** While words are written out: the choice shows, and waits. */
  disabled?: boolean;
  /** Told when another language than before was chosen. */
  onChosen?: (language: SpeechLanguage) => void;
}) {
  const colors = useColors();
  const place = useSpeechPlace();
  const chosen = useSpeechLanguage(use, place);
  const [picking, setPicking] = useState(false);
  const [words, setWords] = useState('');
  const list = useMemo(() => namedLanguages(lang()), []);
  const shown = languagesWith(list, words);
  useEffect(() => {
    if (disabled) setPicking(false);
  }, [disabled]);

  function choose(language: SpeechLanguage) {
    setPicking(false);
    if (language === chosen) return;
    void setSpeechLanguage(use, language, place);
    onChosen?.(language);
  }

  const row = (code: string, name: string, own?: string) => (
    <Pressable
      key={code}
      onPress={() => choose(code)}
      accessibilityRole="button"
      accessibilityState={{ selected: code === chosen }}
      style={({ pressed }) => [styles.language, code === chosen && { backgroundColor: withAlpha(colors.primary, 0.14) }, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.grow}>{name}</Text>
      {own && own !== name ? <Text variant="caption" tone="muted">{own}</Text> : null}
    </Pressable>
  );

  return (
    <View style={styles.all}>
      <Pressable
        onPress={() => {
          setWords('');
          setPicking((p) => !p);
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled, expanded: picking }}
        style={({ pressed }) => [styles.row, (pressed || disabled) && { opacity: 0.6 }]}
      >
        <Text variant="bodyStrong" style={styles.grow}>
          {t('Language spoken: {name}', { name: chosen === null ? '…' : (list.find((l) => l.code === chosen)?.name ?? t('Automatic')) })}
        </Text>
        <Text variant="label" color={colors.primary}>
          {picking ? t('Close') : t('Change')}
        </Text>
      </Pressable>
      {picking ? (
        <>
          <Text variant="caption" tone="muted">
            {t('Automatic finds the language by itself, and may take it for another, above all when little is said. Then choose it here. It needs no other download.')}
          </Text>
          <Input value={words} onChangeText={setWords} placeholder={t('Search')} accessibilityLabel={t('Search')} autoCorrect={false} />
          <ScrollView style={styles.list} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {words.trim() ? null : row('', t('Automatic'))}
            {shown.map((l) => row(l.code, l.name, l.own))}
            {shown.length === 0 ? <Text tone="muted">{t('No language by this name.')}</Text> : null}
          </ScrollView>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: space.sm },
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  list: { maxHeight: 260 },
  language: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48, paddingHorizontal: space.sm, borderRadius: radius.md },
});
