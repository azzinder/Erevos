// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Web addresses in a message's words (components/linked-text.tsx shows them tappable): ones that
// start with http://, https:// or www., up to the next space; and, as Telegram, Signal and the
// others show them, a bare name that ends in a known ending (t.me/name, example.org/page), opened
// with https://. Not one in an e-mail address, nor a file's name (photo.jpg): its ending is no
// web ending here. Marks that end a sentence are not part of one, nor a closing bracket that has
// no opening one in it.

const ENDINGS = [
  'com', 'org', 'net', 'edu', 'gov', 'info', 'io', 'me', 'app', 'dev', 'eu', 'gr', 'cy', 'de', 'at', 'ch', 'fr', 'it', 'es', 'pt', 'nl', 'be',
  'uk', 'us', 'ca', 'au', 'ru', 'ua', 'pl', 'cz', 'se', 'no', 'dk', 'fi', 'rs', 'hr', 'ba', 'si', 'bg', 'ro', 'tr', 'al', 'mk', 'tv', 'gg', 'ly',
  'co', 'xyz', 'online', 'site', 'news', 'social', 'chat', 'link', 'page', 'blog', 'shop', 'store', 'onion', 'im', 'to', 'cc', 'sh', 'ai',
];
const LINK = new RegExp(`(?:\\b(?:https?:\\/\\/|www\\.)[^\\s<>"]+)|(?<![@\\w.\\/-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\\.)+(?:${ENDINGS.join('|')})(?![\\w-])(?:[/?#][^\\s<>"]*)?`, 'gi');
// Marks that end a sentence, not a link: one at the end of a link is no part of it.
const TRAILING = new Set([...".,;:!?'’”»"]);

export type TextPart = { text: string; url?: string };

/**
 * The words, in order, each web address apart with where it opens. A link holds no space, so each
 * run of the words with none is looked at alone (`linksInRun`), which finds the same links as the
 * whole text would. Nor is a link written without a dot or a colon, so a text, or a run, with
 * neither is not looked at at all: most words hold none, and a long chat's media (lib/chat-media.ts)
 * go over every word of it.
 */
export function splitLinks(text: string): TextPart[] {
  if (!mayLink(text)) return text ? [{ text }] : [];
  const parts: TextPart[] = [];
  let last = 0;
  for (const run of text.matchAll(/\S+/g)) {
    if (!mayLink(run[0])) continue;
    const start = run.index ?? 0;
    for (const { link, at } of linksInRun(run[0])) {
      const from = start + at;
      if (from > last) parts.push({ text: text.slice(last, from) });
      parts.push({ text: link, url: /^https?:\/\//i.test(link) ? link : `https://${link}` });
      last = from + link.length;
    }
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

// Whether `text` holds what every link has: `://` and `www.` a colon or a dot, a bare name the dot
// before its ending.
function mayLink(text: string): boolean {
  return text.includes('.') || text.includes(':');
}

/**
 * The links in one run of words with no space in it, each with where it starts there. None in a
 * run LINK cannot go through: Android's JavaScript (Hermes) stops a regex that has to keep too many
 * places to go back to ("Maximum regex stack depth reached"), and a chat holding such a message
 * then closed Erevos each time it opened; the run stays words.
 */
function linksInRun(run: string): { link: string; at: number }[] {
  const found: { link: string; at: number }[] = [];
  try {
    for (const match of run.matchAll(LINK)) {
      const link = trimEnd(match[0]);
      if (link.length > 4) found.push({ link, at: match.index ?? 0 });
    }
  } catch {
    return [];
  }
  return found;
}

/**
 * `link` without the marks that end a sentence after it, nor a closing bracket that has no opening
 * one in it, again and again as each goes. Once over the link and once back from its end, however
 * many there are, so a long run of them in a message takes no longer than its length.
 */
function trimEnd(link: string): string {
  const brackets = { '(': 0, ')': 0, '[': 0, ']': 0 };
  for (const mark of link) if (mark === '(' || mark === ')' || mark === '[' || mark === ']') brackets[mark] += 1;
  let end = link.length;
  for (;;) {
    while (end > 0 && TRAILING.has(link[end - 1])) end -= 1;
    const last = link[end - 1];
    if ((last === ')' && brackets['('] < brackets[')']) || (last === ']' && brackets['['] < brackets[']'])) {
      brackets[last] -= 1;
      end -= 1;
      continue;
    }
    return link.slice(0, end);
  }
}
