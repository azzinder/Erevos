// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { FileRef } from '../lock/attachment-files';
import { t } from './i18n';

// A photo to see once: sent from the panel under "+", in a contact's chat or a group, it goes as a
// photo hidden till tapped that says it is to see once (FileMeta `once`). It never shows in the
// chat, nor among the chat's photos, and cannot be forwarded, saved or put in the Collection. Their
// phone opens it once, on its own, with the screen kept from screenshots and recordings where the
// phone allows (lib/screen-privacy.ts), and lets go of it as it closes: its chunks are deleted and
// the message stays, saying it was seen (lock/history.ts seeOnce). The sender's phone lets go of
// its own copy once it reached them, as it is theirs to see. Nothing stops a camera pointed at the
// screen, and an Erevos from before shows it as a hidden photo, whole each time it is opened.
//
// A voice message to hear once goes the same way: as a sound file that says it is to hear once
// (FileMeta `once` on a file whose type is a sound), never as the parts of a voice message, which
// every phone keeps. It is not drawn as a voice message in the chat, has no wave and no length, and
// cannot be forwarded, saved, exported, nor found among the chat's voice messages. Their phone plays
// it once, as it is tapped, and lets go of it as it ends or stops, or the chat closes: the message
// stays, saying it was heard (`onceVoice`). Nothing stops another phone held to the speaker, and an
// Erevos from before shows it as a sound file, which plays each time it is opened.

/** Whether `file` is a photo to see once, or a voice message to hear once. */
export const isOnce = (file: Pick<FileRef, 'once'> | undefined | null): boolean => file?.once === true;

/** Whether a file's type is a sound's: one that can be a voice message to hear once. */
export const isSoundType = (mime: string): boolean => /^audio\/[a-z0-9.+-]+$/.test(mime);

/** Whether `file` is a voice message to hear once: a sound file marked to be heard once. */
export const isHearOnce = (file: Pick<FileRef, 'once' | 'kind' | 'mime'> | undefined | null): boolean => file?.once === true && file.kind === 'file' && isSoundType(file.mime);

/** What a voice message to hear once goes as: a sound file, named and typed by how it starts (Ogg, WebM or MP4). */
export function hearOnceFile(sound: 'ogg' | 'webm' | 'mp4' | ''): { name: string; mime: string } {
  if (sound === 'mp4') return { name: 'voice.m4a', mime: 'audio/mp4' };
  if (sound === 'webm') return { name: 'voice.webm', mime: 'audio/webm' };
  return { name: 'voice.ogg', mime: 'audio/ogg' };
}

/** What shows in the chat in place of a photo to see once: ours, theirs still to see, or theirs seen. `voice`: a voice message to hear once. */
export function onceLine(mine: boolean, seen: boolean, voice = false): string {
  if (voice) {
    if (mine) return t('Voice message to hear once');
    return seen ? t('Voice message heard once') : t('Voice message to hear once · tap to hear it');
  }
  if (mine) return t('Photo to see once');
  return seen ? t('Photo seen once') : t('Photo to see once · tap to see it');
}

/** Said when the sender taps their own photo to see once, or voice message to hear once. */
export const notYoursToSee = (voice = false) => (voice ? t('A voice message to hear once is for them to hear, not for you.') : t('A photo to see once is for them to see, not for you.'));
