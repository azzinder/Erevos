// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { FileMeta } from '../lock/attachment-files';
import type { GroupRules } from '../lock/group-data';

// A group's rules (#145 Λ), the admin's to say, as what the group is about (lib/groups.ts `desc`):
// in a kind of their own (`rules`) with when they were said, the latest counting, so every phone
// keeps the same whatever order they come in. For now one: who sends photos and videos. A phone
// from before leaves the kind alone, so it neither keeps the rule nor follows it: what such a
// phone sends anyway is not shown on the phones that keep it.

/** Of the rules kept and those said, the ones that count: the later, and of two said at once, the
 *  stricter. Null when what was said changes nothing. */
export function laterRules(kept: GroupRules | undefined, said: GroupRules): GroupRules | null {
  if (kept && (said.at < kept.at || (said.at === kept.at && (kept.photos === 'admin' || said.photos === kept.photos)))) return null;
  return { photos: said.photos, at: said.at };
}

// Endings that make a file a photo or a video whatever it is sent as (FABLE! λ1), as the chat's
// media lists read them (lib/chat-media.ts fileKind).
const PICTURE_ENDINGS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'avif', 'bmp'];
const VIDEO_ENDINGS = ['mp4', 'mov', 'm4v', 'webm', 'mkv', '3gp', 'avi'];

type RuledFile = Pick<FileMeta, 'kind' | 'mime'> & { sticker?: true; name?: string };

/** Whether a file is one the photo rule is about: a photo (not a sticker) or a video, sent as a photo or as a file, by its type or its ending. A voice message's sound never is. */
export function isPhotoOrVideo(meta: RuledFile, ms?: number): boolean {
  if (ms !== undefined || meta.sticker) return false;
  const mime = meta.mime.toLowerCase();
  const ending = (meta.name ?? '').toLowerCase().split('.').pop() ?? '';
  return meta.kind === 'photo' || mime.startsWith('image/') || mime.startsWith('video/') || PICTURE_ENDINGS.includes(ending) || VIDEO_ENDINGS.includes(ending);
}

/** Whether a member's file is kept out by the group's rules: a photo or video while only the admin sends them, from another. */
export const ruledOut = (rules: GroupRules | undefined, fromAdmin: boolean, meta: RuledFile, ms?: number): boolean =>
  rules?.photos === 'admin' && !fromAdmin && isPhotoOrVideo(meta, ms);
