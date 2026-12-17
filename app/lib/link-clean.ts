// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { splitLinks } from './links';
import { secureGet, secureSet } from './secure';

// Tracking left out of web addresses (#236): the parts of a link's query that only say where it was
// clicked or shared and by whom (utm_…, fbclid, gclid and the like), taken away before a link opens
// (components/linked-text.tsx openLink, app/scan.tsx) and before typed words go: a message, an edit,
// one for later, a safety message, an SMS, a group's, a note in Chat with myself (app/chat.tsx,
// components/group-chat.tsx, components/myself-chat.tsx), so neither the site nor whoever gets the link learns them. The page is the
// same without them. Everything else of the link stays as it was written, its order and its #part
// too. For the whole phone, on unless turned off (Settings → Privacy and security → Tracking in links).

const KEY = 'erevos.link-clean';

// Names that only track, everywhere.
const TRACKING = new Set([
  'fbclid', 'gclid', 'dclid', 'gbraid', 'wbraid', 'gclsrc', 'msclkid', 'yclid', 'twclid', 'ttclid', 'li_fat_id', 'igshid', 'igsh',
  'mc_cid', 'mc_eid', '_hsenc', '_hsmi', '__hssc', '__hstc', '__hsfp', 'hsctatracking', 'mkt_tok', 'oly_anon_id', 'oly_enc_id',
  'vero_id', 'vero_conv', 'rb_clickid', 's_cid', '_openstat', 'wickedid', 'srsltid', 'ref_src',
]);
// Names that track only on these sites, and mean something elsewhere.
const ON_SITES: { hosts: RegExp; names: Set<string> }[] = [
  { hosts: /(^|\.)(youtube\.com|youtu\.be|spotify\.com)$/, names: new Set(['si', 'feature', 'pp']) },
  { hosts: /(^|\.)(instagram\.com|threads\.net)$/, names: new Set(['utm_source', 'igsh']) },
  { hosts: /(^|\.)(x\.com|twitter\.com)$/, names: new Set(['s', 't']) },
  { hosts: /(^|\.)(amazon\.[a-z.]+)$/, names: new Set(['tag', 'ref', 'ref_', 'pd_rd_r', 'pd_rd_w', 'pd_rd_wg', 'pf_rd_p', 'pf_rd_r', 'linkcode', 'linkid']) },
];

let on = true;

/** Whether tracking is left out of links, as last loaded or set: on before the first load. */
export const cleansLinks = (): boolean => on;

/** Reads the setting, which `cleansLinks` answers from then on. */
export async function loadCleansLinks(): Promise<boolean> {
  on = (await secureGet(KEY).catch(() => null)) !== 'off';
  return on;
}

/** Keeps the setting. Throws when the phone could not keep it. */
export async function saveCleansLinks(value: boolean): Promise<void> {
  await secureSet(KEY, value ? 'on' : 'off');
  on = value;
}

// The host of a link as written, in small letters: after its scheme, before its path, port or user.
function hostOf(link: string): string {
  const rest = link.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const host = rest.split(/[/?#]/, 1)[0];
  return host.slice(host.lastIndexOf('@') + 1).replace(/:\d*$/, '').toLowerCase();
}

function tracks(name: string, host: string): boolean {
  let key = name.toLowerCase();
  try {
    key = decodeURIComponent(key);
  } catch {
    // A name with a broken %… is looked at as written.
  }
  if (key.startsWith('utm_') || TRACKING.has(key)) return true;
  return ON_SITES.some((site) => site.hosts.test(host) && site.names.has(key));
}

/** A web address without its tracking (whatever the setting says). Anything else of it stays as written. */
export function withoutTracking(link: string): string {
  const hash = link.indexOf('#');
  const before = hash < 0 ? link : link.slice(0, hash);
  const after = hash < 0 ? '' : link.slice(hash);
  const ask = before.indexOf('?');
  if (ask < 0) return link;
  const host = hostOf(before);
  const pairs = before.slice(ask + 1).split('&');
  // Nothing that tracks: the link as written, to the letter.
  if (!pairs.some((pair) => pair !== '' && tracks(pair.split('=', 1)[0], host))) return link;
  const kept = pairs.filter((pair) => pair !== '' && !tracks(pair.split('=', 1)[0], host));
  return `${before.slice(0, ask)}${kept.length ? `?${kept.join('&')}` : ''}${after}`;
}

/** A link to open: without its tracking while the setting is on. */
export function linkToOpen(link: string): string {
  return on ? withoutTracking(link) : link;
}

/** Words to send: each web address in them without its tracking while the setting is on; nothing else changes. */
export function wordsToSend(text: string): string {
  if (!on || !text.includes('?')) return text;
  return splitLinks(text)
    .map((part) => (part.url ? withoutTracking(part.text) : part.text))
    .join('');
}
