// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { bytesSource } from './attachments';
import type { PostFile } from './channels';
import { readyChosen, type ChosenPhoto } from './pick-photo';
import { loadPhotoQuality } from './photo-quality';
import { dropFiles, putFile } from './space-channels';

// A post's photos made ready and put on the relay, one after another, before the post itself goes
// (lib/channels.ts, lib/people-posts.ts). If one does not go, none stays: the post is as it was,
// to try again.

/** `write` is given the files once they are there; should it fail, they are let go of. `said`: how far of all, 0 to 1. `from`: when their time on the relay starts. */
export async function withPhotos<T>(photos: ChosenPhoto[], write: (files: PostFile[]) => Promise<T>, said: (part: number) => void = () => undefined, from?: number): Promise<T> {
  const files: PostFile[] = [];
  try {
    const quality = photos.length > 0 ? await loadPhotoQuality() : undefined;
    for (const [i, photo] of photos.entries()) {
      const made = await readyChosen(photo, quality!);
      const size = made.w && made.h ? { w: made.w, h: made.h } : {};
      files.push(await putFile(bytesSource(made.bytes), { name: made.name, mime: made.mime, kind: 'photo', ...size }, (done, count) => said((i + done / count) / photos.length), from));
    }
    return await write(files);
  } catch (error) {
    await dropFiles(files);
    throw error;
  }
}
