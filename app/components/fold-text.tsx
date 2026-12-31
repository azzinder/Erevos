// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, type StyleProp, type TextStyle } from 'react-native';

import { t } from '../lib/i18n';
import { FOLD_LINES, foldsWords } from '../lib/long-words';

import { Text } from './ui';

/**
 * A message's words in a chat. Long ones (lib/long-words.ts) show their first lines, with «Show
 * more» under them, and «Show less» once open. `open`, a message the chat went to (a search, a
 * quote), shows them whole. What is hidden or linked in them (LinkedText, the children) stays as it is.
 */
export function FoldText({ text, style, open = false, selectable, children }: { text: string; style?: StyleProp<TextStyle>; open?: boolean; selectable?: boolean; children: ReactNode }) {
  const long = foldsWords(text);
  const [whole, setWhole] = useState(open);
  useEffect(() => {
    if (open) setWhole(true);
  }, [open]);
  if (!long)
    return (
      <Text style={style} selectable={selectable}>
        {children}
      </Text>
    );
  return (
    <>
      <Text style={style} selectable={selectable} numberOfLines={whole ? undefined : FOLD_LINES}>
        {children}
      </Text>
      <Pressable
        onPress={() => setWhole(!whole)}
        accessibilityRole="button"
        accessibilityState={{ expanded: whole }}
        hitSlop={8}
        style={({ pressed }) => ({ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
      >
        <Text style={[style, { fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' }]}>{whole ? t('Show less') : t('Show more')}</Text>
      </Pressable>
    </>
  );
}
