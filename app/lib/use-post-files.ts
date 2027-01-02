// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import type { FileRef } from '../lock/attachment-files';
import { currentSpace } from '../lock/keys';
import type { Post } from '../lock/wall-data';
import { AUTO_TAKE, FileGoneError, takesItself } from './attachments';
import { isTaking, onTakes, startTake, takesNow, takesPlace } from './file-takes';
import { takePostFile, wallRelay } from './space-channels';
import { postKey } from './wall';

// The photos and files of a post, as it shows: those that came and are still on the relay are taken
// by themselves up to AUTO_TAKE, as a chat's are (lib/attachments.ts takesItself), larger ones with
// a tap. A take goes on when the wall is left, and stops as the space closes (lib/file-takes.ts).

const place = () => takesPlace({ holder: 'space', space: currentSpace().space });
const takeKey = (post: Pick<Post, 'from' | 'id'>, file: string) => `wall:${postKey(post)}|${file}`;
// Taken by themselves once: one that did not come waits for a tap.
const tried = new Set<string>();

function start(post: Pick<Post, 'from' | 'id'>, ref: FileRef, itself: boolean): void {
  const key = takeKey(post, ref.id);
  const at = place();
  if (!ref.from || isTaking(at, key)) return;
  tried.add(key);
  startTake(at, key, async (say, stop) => {
    try {
      const file = await takePostFile(post, ref, itself, stop, (done, count) => say(`${Math.floor((done / count) * 100)}%`));
      return file ? { file } : {};
    } catch (error) {
      return stop.aborted ? {} : { state: error instanceof FileGoneError ? 'gone' : 'failed' };
    }
  });
}

/** How far each file of a post is, by its id, and how to take one. */
export function usePostFiles(post: Pick<Post, 'from' | 'id' | 'files'>): { states: Record<string, string>; take: (file: FileRef) => void } {
  const [states, setStates] = useState<Record<string, string>>({});
  const waits = post.files.filter((f) => f.from).map((f) => f.id).join();

  useEffect(() => {
    if (!waits) return setStates({});
    const at = place();
    const mine = new Map(waits.split(',').map((id) => [takeKey(post, id), id]));
    const now = takesNow(at);
    setStates(Object.fromEntries([...mine].flatMap(([key, id]) => (now[key] ? [[id, now[key]]] : []))));
    let active = true;
    const stop = onTakes(at, (key, state) => {
      const id = mine.get(key);
      if (id) setStates((was) => (state === null ? Object.fromEntries(Object.entries(was).filter(([k]) => k !== id)) : { ...was, [id]: state }));
    });
    void wallRelay().then(
      (own) => {
        if (!active) return;
        for (const file of post.files) if (file.from && file.size <= AUTO_TAKE && !tried.has(takeKey(post, file.id)) && takesItself(own, file.from)) start(post, file, true);
      },
      () => undefined,
    );
    return () => {
      active = false;
      stop();
    };
    // `waits` says which are still to come.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waits, post.from, post.id]);

  return { states, take: (file) => start(post, file, false) };
}
