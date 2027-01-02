// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { toBase64, utf8Encode } from './crypto';
import { locale, plural, t } from './i18n';
import type { NoteOut } from './joplin';
import { splitLinks } from './links';
import { monthName } from './month-name';
import { noteTitle } from './note-title';
import { noteLines } from './note-text';
import { apartOf } from './timeline';
import { styleText } from './text-style';

// Chat with myself's notes as one web page (lib/notes-files.ts): in the order they were written, by
// year, month and day, as the Timeline shows them, each whole, with its photos and drawings inside
// the page. It opens in any browser, with no internet and no Erevos, and prints. Nothing in it runs
// and nothing is fetched: it has no script, and says so to the browser too (POLICY). It is not
// encrypted, and says that at its top. What a note holds is only ever words or a picture there,
// whatever its owner, or a file brought in, wrote in it.

const POLICY = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";

/** The pictures every browser shows. */
const SHOWN = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']);
export const isShownPicture = (mime: string): boolean => SHOWN.has(mime.toLowerCase());

/** Words as they are on a page: never a tag, nor the end of what they are in. */
export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const STYLE = `
:root{color-scheme:light dark;--ink:#1d1a24;--soft:#67626f;--line:#0d9488;--ground:#fbfafc;--edge:#dedae4}
@media (prefers-color-scheme:dark){:root{--ink:#eceaf2;--soft:#a5a0b0;--line:#5eead4;--ground:#16151c;--edge:#35323f}}
*{box-sizing:border-box}
body{margin:0 auto;max-width:46rem;padding:2rem 1.25rem 4rem;background:var(--ground);color:var(--ink);font:1rem/1.55 system-ui,sans-serif;overflow-wrap:anywhere}
h1{margin:0 0 .25rem;font-size:1.9rem;line-height:1.2}
h2{margin:2.5rem 0 0;font-size:1.6rem}
h3{margin:1.5rem 0 .5rem;font-size:1.1rem;color:var(--line)}
p{margin:.25rem 0}
.soft,time{color:var(--soft);font-size:.875rem}
.open{margin:1rem 0;padding:.6rem .9rem;border:1px solid var(--edge);border-radius:.6rem;font-size:.9rem}
nav a{display:inline-block;margin:0 .9rem .25rem 0}
a{color:inherit;text-decoration-color:var(--line)}
article{margin:0 0 0 .3rem;padding:.1rem 0 1rem 1.1rem;border-left:2px solid var(--line)}
article h4,article h5,article h6{margin:.3rem 0;font-size:1.1rem;line-height:1.3}
article h5,article h6{font-size:1rem}
.apart{margin:.75rem 0;padding:0;list-style:none}
.apart li::before{content:'★';display:inline-block;width:1.5rem;color:var(--line)}
.li{padding-left:1.5rem;text-indent:-1.5rem}
.li>span:first-child{display:inline-block;width:1.5rem;text-indent:0}
.done{opacity:.65}
img{display:block;max-width:100%;max-height:36rem;margin:.5rem 0;border-radius:.6rem}
img.drawn{background:#fff}
code{font-family:ui-monospace,Consolas,monospace;font-size:.92em}
@media print{:root{--ink:#000;--soft:#444;--line:#0d9488;--ground:#fff;--edge:#aaa}body{max-width:none;padding:0}nav{display:none}h2,h3{break-after:avoid}img{break-inside:avoid;max-height:18cm}}
`.trim();

function words(text: string): string {
  return styleText(text)
    .map(({ text: run, look }) => {
      let out = splitLinks(run)
        .map((part) => (part.url && /^https?:\/\//i.test(part.url) ? `<a href="${escapeHtml(part.url)}" rel="noopener noreferrer">${escapeHtml(part.text)}</a>` : escapeHtml(part.text)))
        .join('')
        .replace(/\n/g, '<br>');
      if (look.code) out = `<code>${out}</code>`;
      if (look.strike) out = `<s>${out}</s>`;
      if (look.italic) out = `<em>${out}</em>`;
      if (look.bold) out = `<strong>${out}</strong>`;
      return out;
    })
    .join('');
}

function body(text: string): string {
  return noteLines(text)
    .map((part) => {
      if (part.kind === 'heading') return `<h${part.level + 3}>${words(part.text)}</h${part.level + 3}>`;
      if (part.kind === 'check') return `<p class="li${part.done ? ' done' : ''}"><span>${part.done ? '☑' : '☐'}</span>${words(part.text)}</p>`;
      if (part.kind === 'item') return `<p class="li"><span>•</span>${words(part.text)}</p>`;
      return `<p>${words(part.text)}</p>`;
    })
    .join('\n');
}

function said(at: number, options: Intl.DateTimeFormatOptions): string {
  const lang = locale() ?? 'en-GB';
  try {
    const text = new Date(at).toLocaleString(lang, options);
    return text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
  } catch {
    return new Date(at).toISOString().slice(0, 10);
  }
}

/** How much of a picture is written at once: a whole number of threes, so its parts join as one. */
const PART = 3 * 64 * 1024;

/** The page of `notes`, called `title`, as UTF-8. */
/** What a note is called among those set apart; a photo by what it is, not by its file's name. */
function titleOf({ text, file }: NoteOut): string {
  const shown = file && isShownPicture(file.mime);
  return noteTitle({ text, ...(shown && file.mime === 'image/svg+xml' ? { d: 'svg' } : {}), ...(file ? { file: { name: file.name, ...(shown ? { kind: 'photo' } : {}) } } : {}) });
}

export function notesPageOf(notes: readonly NoteOut[], title: string, now = Date.now()): Uint8Array {
  const parts: Uint8Array[] = [];
  const put = (text: string) => void parts.push(utf8Encode(text));
  const sorted = [...notes].sort((a, b) => a.at - b.at);
  const years = [...new Set(sorted.map((note) => new Date(note.at).getFullYear()))];
  const lang = (locale() ?? 'en').split('-')[0];
  put(`<!DOCTYPE html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${POLICY}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<h1>${escapeHtml(title)}</h1>
<p class="soft">${escapeHtml(`${plural(sorted.length, '{n} note', '{n} notes')} · ${said(now, { day: 'numeric', month: 'long', year: 'numeric' })}`)}</p>
<p class="open">${escapeHtml(t('This page is not encrypted: anyone who has it reads it.'))}</p>
`);
  if (years.length > 1) put(`<nav>${years.map((year) => `<a href="#y${year}">${year}</a>`).join('')}</nav>\n`);
  let year = NaN;
  let month = NaN;
  for (const [n, note] of sorted.entries()) {
    const d = new Date(note.at);
    if (d.getFullYear() !== year) {
      year = d.getFullYear();
      month = NaN;
      put(`<h2 id="y${year}">${year}</h2>\n`);
      // Those set apart at its top, each a link to where it is.
      const apart = apartOf(sorted, year, null);
      if (apart.length > 0) put(`<ul class="apart">${apart.map((one) => `<li><a href="#n${sorted.indexOf(one)}">${escapeHtml(titleOf(one))}</a></li>`).join('')}</ul>\n`);
    }
    if (d.getMonth() !== month) {
      month = d.getMonth();
      put(`<h3>${escapeHtml(monthName(month))}</h3>\n`);
    }
    const when = said(note.at, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false });
    put(`<article id="n${n}">\n<time datetime="${new Date(note.at).toISOString()}">${escapeHtml([note.hl ? '★' : '', when, note.folder ?? ''].filter(Boolean).join(' · '))}</time>\n`);
    if (note.file && isShownPicture(note.file.mime)) {
      const { bytes, mime } = note.file;
      const drawn = mime === 'image/svg+xml';
      put(`<img${drawn ? ' class="drawn"' : ''} alt="${escapeHtml(drawn ? t('Drawing') : t('Photo'))}" src="data:${mime.toLowerCase()};base64,`);
      for (let at = 0; at < bytes.length; at += PART) put(toBase64(bytes.subarray(at, at + PART)));
      put('">\n');
    }
    if (note.text) put(`${body(note.text)}\n`);
    put('</article>\n');
  }
  put('</body>\n</html>\n');
  const whole = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}
