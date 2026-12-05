// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Meshtastic's LoRa regions (config.proto, RegionCode) by their code, named as its app names
// them, and the one a radio most likely needs in the phone's country, which the LoRa screen
// (app/lora.tsx) offers first. The country is read from the phone's time zone (Europe/Athens),
// never from its network, so nothing is asked of the phone for it; not from its language, as a
// phone set to English (United States) in Greece would have a radio sent on frequencies that in
// Europe are the mobile phones'. Where the time zone and the language say two regions, none is
// offered first: the owner is asked which country they are in.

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

function phoneZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    return null;
  }
}

// Time zones by the country they are in, for those not said by their first part alone.
const ZONES: Record<string, string> = {
  'Europe/Moscow': 'RU', 'Europe/Kaliningrad': 'RU', 'Europe/Samara': 'RU', 'Europe/Volgograd': 'RU', 'Europe/Saratov': 'RU',
  'Europe/Ulyanovsk': 'RU', 'Europe/Astrakhan': 'RU', 'Europe/Kirov': 'RU', 'Europe/Simferopol': 'RU',
  'Europe/Kiev': 'UA', 'Europe/Kyiv': 'UA', 'Europe/Uzhgorod': 'UA', 'Europe/Zaporozhye': 'UA', 'Europe/Minsk': 'BY',
  'Atlantic/Reykjavik': 'IS', 'Atlantic/Canary': 'ES', 'Atlantic/Madeira': 'PT', 'Atlantic/Azores': 'PT', 'Atlantic/Faroe': 'FO',
  'Asia/Nicosia': 'CY', 'Asia/Famagusta': 'CY', 'Asia/Istanbul': 'TR',
  'Pacific/Honolulu': 'US', 'Pacific/Auckland': 'NZ', 'Pacific/Chatham': 'NZ',
  'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Taipei': 'TW', 'Asia/Shanghai': 'CN', 'Asia/Urumqi': 'CN',
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Bangkok': 'TH', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Kuching': 'MY',
  'Asia/Singapore': 'SG', 'Asia/Manila': 'PH', 'Asia/Kathmandu': 'NP', 'Asia/Katmandu': 'NP',
  'Asia/Almaty': 'KZ', 'Asia/Qostanay': 'KZ', 'Asia/Aqtobe': 'KZ', 'Asia/Aqtau': 'KZ', 'Asia/Atyrau': 'KZ', 'Asia/Oral': 'KZ', 'Asia/Qyzylorda': 'KZ',
};
const US_ZONES = /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)$/;
const CA_ZONES = /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Glace_Bay|Goose_Bay|Whitehorse|Dawson|Dawson_Creek|Fort_Nelson|Creston|Swift_Current|Iqaluit|Rankin_Inlet|Resolute|Cambridge_Bay|Inuvik|Yellowknife|Atikokan|Thunder_Bay|Nipigon|Rainy_River)$/;
const MX_ZONES = /^America\/(Mexico_City|Cancun|Tijuana|Monterrey|Merida|Chihuahua|Ciudad_Juarez|Hermosillo|Mazatlan|Matamoros|Ojinaga|Bahia_Banderas)$/;
const BR_ZONES = /^America\/(Sao_Paulo|Manaus|Fortaleza|Recife|Bahia|Belem|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Araguaina|Maceio|Santarem|Noronha|Eirunepe)$/;

/** The country of a time zone ('Europe/Athens' → 'EU', for one of Europe's 868 MHz band), or '' when Erevos cannot tell. */
export function zoneCountry(zone: string | null = phoneZone()): string {
  if (!zone) return '';
  if (ZONES[zone]) return ZONES[zone];
  if (US_ZONES.test(zone)) return 'US';
  if (CA_ZONES.test(zone)) return 'CA';
  if (MX_ZONES.test(zone)) return 'MX';
  if (BR_ZONES.test(zone)) return 'BR';
  if (zone.startsWith('Australia/')) return 'AU';
  if (/^Asia\/(Yekaterinburg|Omsk|Novosibirsk|Barnaul|Tomsk|Novokuznetsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Khandyga|Vladivostok|Ust-Nera|Magadan|Sakhalin|Srednekolymsk|Kamchatka|Anadyr)$/.test(zone)) return 'RU';
  // The rest of Europe's zones are in the EU, the EEA, the UK, Switzerland or the Balkans.
  if (zone.startsWith('Europe/')) return 'EU';
  return '';
}

/**
 * The region to offer first, as the phone's time zone and its language say it: `region` is 0 when
 * neither tells, or when the two say different ones (then `zone` and `language` are those two).
 */
export function suggestion(zone: string | null = phoneZone(), locale: string | null = phoneLocale()): { region: number; zone: number; language: number } {
  const fromZone = zoneCountry(zone);
  const byZone = fromZone === 'EU' ? EU_868 : regionFor(fromZone);
  const byLanguage = regionFor(phoneCountry(locale));
  const region = byZone && (!byLanguage || byLanguage === byZone) ? byZone : 0;
  return { region, zone: byZone, language: byLanguage };
}

/** The region to offer first on this phone, or 0. */
export const suggestedRegion = (): number => suggestion().region;
