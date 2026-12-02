// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { cleanFileName } from '../lock/attachment-files';
import { shownLine } from './call-lines';
import { placeText, type Place, type Poll } from './chat-parts';
import { t } from './i18n';
import { messageLine, type LineOf } from './message-line';

// A chat written out, to read or keep outside Erevos: plain text, each day under its date and each
// message on a line with its time and who wrote it, saved where the owner picks (lib/save-file.ts).
// Once saved it is not sealed: anyone who has the file can read it. Photos, files and voice
// messages stay in Erevos and are only named. A message that disappears is left out, and so is a
// quote of one, as whoever sent it meant it to go.
//
// What was brought into a chat from another messenger (lock/archive.ts) is written out with it,
// each such message saying where it came from after who wrote it, and a chat brought in that goes
// on with no one is written out from its own screen. A hidden place's chat is written out too, once
// its owner was told that the file, outside Erevos, shows the chat is there (exportAsked).

/** A message to write out, as lock/history.ts keeps it, or a group's (lock/group-data.ts). */
export type Written = LineOf & {
  mine: boolean;
  at: number;
  tag?: string;
  re?: string;
  forwarded?: boolean;
  edited?: number;
  myReaction?: string;
  theirReaction?: string;
  place?: Place;
  poll?: Poll;
  myVote?: number[];
  theirVote?: number[];
  lasts?: number;
  until?: number;
  /** In a group, or brought in from another messenger: who wrote it, when not us; in a group, each member's reaction and vote, by name. */
  by?: string;
  /** Brought in from another messenger: its name (Telegram, WhatsApp, Viber), said after who wrote it. */
  via?: string;
  /** The export it was brought in from gave it no time: none is written, and it stays after the one before it. */
  timeless?: true;
  reactedBy?: { emoji: string; name: string }[];
  votedBy?: { chose: number[]; name: string }[];
};

const pad = (n: number) => String(n).padStart(2, '0');
const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeOf = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
// Under a message's first line, its next ones start past the time.
const UNDER = ' '.repeat(7);

// What a message says, a line at a time: its words, or what it is in brackets.
function linesOf(message: Written, them: string): string[] {
  if (message.file?.sticker) return [`[${messageLine(message)}]`];
  if (message.file?.kind === 'photo') return [`[${t('Photo: {name}', { name: message.file.name })}]`];
  if (message.voice || message.file || message.sticker) return [`[${messageLine(message)}]`];
  if (message.place) return [`[${t('Location')}: ${placeText(message.place)}]`];
  if (message.poll) {
    const voted = message.votedBy ?? [
      { chose: message.myVote ?? [], name: t('You') },
      { chose: message.theirVote ?? [], name: them },
    ];
    const chose = (option: number) =>
      voted
        .filter((v) => v.chose.includes(option))
        .map((v) => v.name)
        .join(', ');
    return [`[${messageLine(message)}]`, ...message.poll.o.map((option, i) => `  ${option}${chose(i) ? `: ${chose(i)}` : ''}`)];
  }
  return shownLine(message.text).split('\n');
}

/** The chat with `them` as text, oldest first, written out at `now`. */
export function chatText(messages: Written[], them: string, now: number): string {
  const at = new Date(now);
  const lines = [
    t('Chat with {name}, written out of Erevos', { name: them }),
    t('Written out {when}. This file is not encrypted: anyone who has it can read it.', { when: `${dayOf(at)} ${timeOf(at)}` }),
  ];
  const kept = messages.filter((m) => !m.lasts && !m.until).sort((a, b) => a.at - b.at);
  let day = '';
  for (const message of kept) {
    const [first, ...more] = linesOf(message, them);
    if (!first && more.length === 0) continue;
    const d = new Date(message.at);
    // One with no time at all, before any that has one, comes under no day.
    if (message.at > 0 && dayOf(d) !== day) {
      day = dayOf(d);
      lines.push('', day);
    } else if (message.at <= 0 && day === '' && lines.length === 2) lines.push('');
    const quoted = message.re ? kept.find((m) => m.tag === message.re) : undefined;
    const about = [message.via ?? '', message.forwarded ? t('forwarded') : '', message.edited ? t('edited') : '', quoted ? t('answering “{line}”', { line: messageLine(quoted) }) : ''].filter(Boolean).join(', ');
    const time = message.timeless ? ' '.repeat(5) : timeOf(d);
    lines.push(`${time}  ${message.mine ? t('You') : (message.by ?? them)}${about ? ` (${about})` : ''}: ${first}`, ...more.map((line) => UNDER + line));
    const reacted = message.reactedBy ?? [
      { emoji: message.theirReaction ?? '', name: them },
      { emoji: message.myReaction ?? '', name: t('You') },
    ];
    const reactions = reacted.filter((r) => r.emoji).map((r) => `${r.emoji} ${r.name}`);
    if (reactions.length > 0) lines.push(UNDER + reactions.join('  '));
  }
  return `${lines.join('\n')}\n`;
}

/** A message of a chat brought in from another messenger, as lock/archive.ts keeps it. */
export type Imported = { at: number; sender: string; text: string; media: string; files?: { kind: string; name: string }[]; mine: boolean; via?: string };

/**
 * The messages of a chat brought in from another messenger, oldest first as they are kept, as they
 * are written out: each file kept here on a line of its own, by its name, then the files that stayed
 * behind there, named by `left` (lib/imports.ts mediaText), then its words. One that says which
 * messenger it came from (`via`), as in a chat that goes on in Erevos, has it written after who
 * wrote it. One the export gave no time is written with none, after the one before it.
 */
export function importedWritten(messages: Imported[], left: (kinds: string) => string): Written[] {
  const written: Written[] = [];
  let after = 0;
  for (const m of messages) {
    after = m.at > 0 ? m.at : after;
    const lines: Pick<Written, 'text' | 'file'>[] = [];
    for (const file of m.files ?? []) lines.push(file.kind === 'photo' ? { text: '', file: { kind: 'photo', name: file.name } } : { text: `[${t('File: {name}', { name: file.name })}]` });
    const behind = left(m.media);
    if (behind) lines.push({ text: `[${t('{files}, not imported', { files: behind })}]` });
    if (m.text) lines.push({ text: m.text });
    for (const line of lines) {
      written.push({ ...line, mine: m.mine, at: after, ...(m.at > 0 ? {} : { timeless: true as const }), ...(!m.mine && m.sender ? { by: m.sender } : {}), ...(m.via ? { via: m.via } : {}) });
    }
  }
  return written;
}

/**
 * What the owner is asked before a chat is written out. `hidden`: a hidden place's chat, whose file
 * outside Erevos shows that it is there: said first, in a paragraph of its own, so that it is not
 * read past. `imported`: what was brought into it goes with it.
 */
export function exportAsked({ hidden = false, imported = false }: { hidden?: boolean; imported?: boolean } = {}): string {
  const how = [
    t('Its messages are written to a text file, with their times and who wrote them, saved where you choose. The file is not encrypted: anyone who has it, or any app that reads where it is, can read the chat. Photos, files and voice messages are only named, and messages that disappear are left out.'),
    imported ? t('What was imported into this chat from another messenger is written out with it.') : '',
  ]
    .filter(Boolean)
    .join(' ');
  if (!hidden) return how;
  return `${t('This chat is among hidden chats: the file, outside Erevos, shows that the chat exists, and Erevos cannot hide or delete it there.')}\n\n${how}`;
}

/** The written-out chat's file name, with the day it was written out. */
export function exportName(them: string, now: number): string {
  return cleanFileName(`Erevos - ${them.replace(/[\\/]/g, '-')} - ${dayOf(new Date(now))}.txt`);
}
