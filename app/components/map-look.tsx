// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useOpenHiddenPlace } from '../lib/hidden-contacts';
import { t } from '../lib/i18n';
import { keptMaps, mapLook, onMapsChange, setMapLook } from '../lib/maps';
import { MAP_LOOKS, type MapLook } from '../lib/vector-draw';
import { space } from '../theme/colors';
import { Chip } from './ui';

// How the maps look (#259): as they are, for walking (paths and peaks stand out), or plain grey.
// One choice for every map and every space, kept with the maps; a hidden place keeps none, so
// there it is not offered.

const NAMES: Record<MapLook, () => string> = {
  standard: () => t('Usual'),
  hiking: () => t('For walking'),
  grey: () => t('Plain grey'),
};

export function MapLookChips() {
  const hidden = useOpenHiddenPlace() !== null;
  const [look, setLook] = useState<MapLook>(() => mapLook());
  useEffect(() => onMapsChange(() => setLook(mapLook())), []);
  if (hidden || keptMaps().length === 0) return null;
  return (
    <View accessibilityLabel={t('How the map looks')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
      {MAP_LOOKS.map((one) => (
        <Chip
          key={one}
          label={NAMES[one]()}
          selected={look === one}
          onPress={() => {
            setLook(one);
            setMapLook(one);
          }}
        />
      ))}
    </View>
  );
}
