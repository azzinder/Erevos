// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';

import type { Avatar } from '../lock/e2e-data';
import { memberName } from './groups';
import { plainError } from './error-text';
import { wallShown } from './space-channels-run';
import { canWall, postsTo, spaceWall, type SpaceWall } from './space-channels';
import { spaceChats } from './space-chats';

// The open space's wall as a screen shows it: drawn again as anything of it changes, with its
// contacts' names and faces. While the screen is there its queues are looked at more often.

export type Person = { identity: string; name: string; avatar: Avatar | null };
export type WallView = {
  /** Null while it is being read. */
  it: SpaceWall | null;
  error: string;
  /** Changes with each change of it: what is made from it is made again. */
  turn: number;
  /** The contacts a post may go to, by name. */
  people: Person[];
  person: (identity: string) => Person;
};

export function useWall(shown = true): WallView {
  const [it, setIt] = useState<SpaceWall | null>(null);
  const [error, setError] = useState('');
  const [turn, setTurn] = useState(0);
  const [contacts, setContacts] = useState<(Person & { posts: boolean })[]>([]);
  const waits = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!canWall()) return;
    let active = true;
    const stops: (() => void)[] = [];
    // Many packets come at once: one drawing for all of them.
    const soon = () => {
      if (waits.current || !active) return;
      waits.current = setTimeout(() => {
        waits.current = null;
        if (active) setTurn((n) => n + 1);
      }, 30);
    };
    Promise.all([spaceWall(), spaceChats()]).then(
      ([space, { e2e }]) => {
        if (!active) return;
        const all = e2e.contacts();
        const may = new Set(postsTo(all));
        setContacts(
          all
            .map((c) => ({ identity: c.identity, name: memberName(c.identity, [c]), avatar: c.avatar, posts: may.has(c.identity) }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
        stops.push(space.wall.onChange(soon), space.channels.onChange(soon), space.open.onChange(soon));
        setIt(space);
      },
      (reason) => active && setError(plainError(reason)),
    );
    return () => {
      active = false;
      if (waits.current) clearTimeout(waits.current);
      waits.current = null;
      stops.forEach((stop) => stop());
    };
  }, []);

  useEffect(() => (shown && canWall() ? wallShown() : undefined), [shown]);

  const person = (identity: string): Person => contacts.find((c) => c.identity === identity) ?? { identity, name: memberName(identity, []), avatar: null };
  return { it, error, turn, people: contacts.filter((c) => c.posts), person };
}
