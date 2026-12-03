// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Meshtastic's LoRa regions (config.proto, RegionCode) by their code, named as its app names
// them, and the one a radio most likely needs in the phone's country, which the LoRa screen
// (app/lora.tsx) offers first. The country is read from the phone's language settings only, never
// from its network, so nothing is asked of the phone for it.

/** The regions by their code: 0 is none set yet. */
export const REGIONS = [
  '',
  'US', 'EU_433', 'EU_868', 'CN', 'JP', 'ANZ', 'KR', 'TW', 'RU', 'IN', 'NZ_865', 'TH', 'LORA_24', 'UA_433',
  'UA_868', 'MY_433', 'MY_919', 'SG_923', 'PH_433', 'PH_868', 'PH_915', 'ANZ_433', 'KZ_433', 'KZ_863',
  'NP_865', 'BR_902', 'ITU1_2M', 'ITU2_2M', 'EU_866', 'EU_874', 'EU_917', 'EU_N_868', 'ITU3_2M', 'ITU1_70CM',
  'ITU2_70CM', 'ITU3_70CM', 'ITU2_125CM',
];

/** The regions most radios are sold for, offered before the rest. */
export const COMMON_REGIONS = [3, 1, 6, 9, 10, 5, 7, 4, 8, 15, 26];

const EU_868 = 3;

// Europe's 868 MHz band: the EU, the EEA, the UK, Switzerland, the Balkans and Turkey.
const EUROPE = new Set(
  (
    'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE ' +
    'GB IS LI NO CH AD MC SM VA AL BA ME MK RS XK MD TR GI FO GL'
  ).split(' '),
);

const OTHERS: Record<string, number> = {
  US: 1, CA: 1, MX: 1,
  AU: 6, NZ: 6,
  BR: 26, CN: 4, IN: 10, JP: 5, KZ: 24, KR: 7, MY: 17, NP: 25, PH: 21,
  RU: 9, BY: 9, SG: 18, TW: 8, TH: 12, UA: 15,
};

/** The region most likely right in a country (ISO 3166 code, as 'GR'), or 0 when Erevos cannot tell. */
export function regionFor(country: string): number {
  const code = country.toUpperCase();
  if (EUROPE.has(code)) return EU_868;
  return OTHERS[code] ?? 0;
}

/** The phone's country, from its language settings ('el-GR' → 'GR'), or '' when they do not say one. */
export function phoneCountry(locale: string | null = phoneLocale()): string {
  if (!locale) return '';
  const part = locale
    .split(/[-_]/)
    .slice(1)
    .find((p) => /^[A-Za-z]{2}$/.test(p));
  return part ? part.toUpperCase() : '';
}

function phoneLocale(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return null;
  }
}

/** The region to offer first on this phone, or 0. */
export const suggestedRegion = (): number => regionFor(phoneCountry());
