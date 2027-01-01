// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { View } from 'react-native';

import { t } from '../lib/i18n';
import { PERSON_EDGE, personDrawn, pickedColour, type PersonColours } from '../lib/person-colour';
import { bubbleStyles } from '../theme/bubbles';
import { space } from '../theme/colors';
import { useTheme } from '../theme/context';

import { ColourDots } from './colour-dots';
import { Chip, Row, Sheet, Text } from './ui';

// The colour of one person's bubbles in a group (lib/person-colour.ts), in any network's: Automatic, as
// the look makes them, or one of the swatches, seen at once on a bubble of theirs. The screen keeps what
// is chosen (`choose`, '' for Automatic), with the group and on this device only.

export function PersonColourSheet({ who, nameOf, colours, choose, onClose }: {
  /** Whose: their key, Matrix ID or name in an XMPP group; null while the sheet is closed. */
  who: string | null;
  nameOf: (who: string) => string;
  /** The colours chosen in this group so far. */
  colours: PersonColours | undefined;
  choose: (who: string, hex: string) => void;
  onClose: () => void;
}) {
  const { colors, look } = useTheme();
  const picked = who === null ? '' : pickedColour(colours, who);
  const drawn = personDrawn(colors, look, who ?? '', picked);
  const b = bubbleStyles(look.bubbles, drawn.colors, look.textSize, look.chatView);
  const name = who === null ? '' : nameOf(who);
  // A colour someone else here has already carries their first letter, so two are not given the same by mistake.
  const signs: Record<string, string> = {};
  for (const [one, hex] of Object.entries(colours ?? {})) if (one !== who) signs[hex] = ([...nameOf(one).replace(/^@/, '')][0] ?? '').toLocaleUpperCase();
  return (
    <Sheet visible={who !== null} onClose={onClose} title={t('Colour for {name}', { name })}>
      <View style={[{ maxWidth: '82%', paddingVertical: space.sm, paddingHorizontal: space.md, gap: 2 }, b.theirs, !drawn.filled && look.chatView !== 'thread' && !look.clear && { borderLeftWidth: PERSON_EDGE, borderLeftColor: drawn.ink }]}>
        <Text variant="label" color={drawn.ink} numberOfLines={1}>
          {name}
        </Text>
        <Text style={b.theirsText}>{t('Yes, see you at eight.')}</Text>
      </View>
      <Row wrap>
        <Chip label={t('Automatic')} selected={!picked} onPress={() => who !== null && choose(who, '')} />
      </Row>
      <ColourDots chosen={picked} choose={(hex) => who !== null && choose(who, hex)} signs={signs} />
      <Text variant="caption" tone="muted">
        {t('For this group, on this device. Nobody else sees it.')}
      </Text>
    </Sheet>
  );
}
