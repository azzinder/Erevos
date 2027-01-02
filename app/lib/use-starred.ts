// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { canGroup, hasCore } from './core';
import { t } from './i18n';
import { shownName } from './inbox';
import { onMatrixChange, runMatrix } from './matrix-store';
import { foundAt, foundName, groupFindables, starredOf } from './message-search';
import { useModules } from './modules';
import { onNostrDmChange, runNostrDm } from './nostr-dm-store';
import { spaceChats } from './space-chats';
import { spaceGroups } from './space-groups';
import { loadSpaceStars, starChatNow, type SpaceStars } from './starred-networks';
import { latestFirst, starredNow, type StarredRow } from './stars';
import { onXmppChange, runXmpp } from './xmpp-store';
import { forgetStars, onStarsChange, spaceStarPlace } from '../lock/stars-data';

// Read for the screen of the starred messages (app/starred.tsx, which says which these are) and for
// their card on the home screen (components/home-stack.tsx).

const CONTACT_PREFIX = 'contact:';

/** The open space's starred messages, the latest first; null until read. */
export function useStarred(): StarredRow[] | null {
  const modules = useModules();
  const erevosOn = modules.has('erevos');
  const [found, setFound] = useState<StarredRow[] | null>(null);
  const [kept, setKept] = useState<SpaceStars | null>(null);
  // Counts the changes of the chats on other networks, so their names and messages follow.
  const [, setChanged] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!hasCore() || !erevosOn) {
        setFound([]);
        return;
      }
      void Promise.all([spaceChats(), canGroup() ? spaceGroups().catch(() => null) : null])
        .then(([{ e2e, history }, groups]) => {
          if (!active) return;
          const listed = groups?.list() ?? [];
          const names = new Map([
            ...e2e.contacts().map((c): [string, string] => [`${CONTACT_PREFIX}${c.identity}`, shownName(c)]),
            ...listed.map((g): [string, string] => [`group:${g.id}`, g.name]),
          ]);
          const nameOf = (peer: string) => names.get(peer) ?? shownName({ identity: peer.slice(CONTACT_PREFIX.length), name: '' });
          const said = listed.filter((g) => !g.locked).flatMap((g) => groupFindables(g.id, groups!.messages(g.id)));
          // None from a chat locked with its PIN: it shows them once opened with it.
          const locked = new Set(e2e.contacts().filter((c) => c.locked).map((c) => `${CONTACT_PREFIX}${c.identity}`));
          setFound(
            starredOf([...history.messages().filter((m) => !locked.has(m.peer)), ...said]).map((m) => ({
              key: `${m.peer}|${m.tag}`,
              name: foundName(m, nameOf(m.peer)),
              line: m.line,
              at: m.at,
              href: foundAt(m),
            })),
          );
        })
        .catch(() => active && setFound([]));
      return () => {
        active = false;
      };
    }, [erevosOn]),
  );

  // The stars of the chats on other networks and of the SMS, read again as they change.
  useFocusEffect(
    useCallback(() => {
      const place = spaceStarPlace();
      if (!place) {
        setKept({ stars: [], sms: new Map() });
        return;
      }
      let active = true;
      const read = () =>
        void loadSpaceStars(place, modules).then(
          (got) => active && setKept(got),
          () => active && setKept({ stars: [], sms: new Map() }),
        );
      read();
      const off = onStarsChange(read);
      return () => {
        active = false;
        off();
      };
    }, [modules]),
  );

  // Their accounts run, so their chats are here to name the stars by.
  useEffect(() => {
    const changed = () => setChanged((n) => n + 1);
    const offs: (() => void)[] = [];
    if (modules.has('matrix')) {
      runMatrix();
      offs.push(onMatrixChange(changed));
    }
    if (modules.has('xmpp')) {
      runXmpp();
      offs.push(onXmppChange(changed));
    }
    if (modules.has('nostr')) {
      runNostrDm();
      offs.push(onNostrDmChange(changed));
    }
    return () => offs.forEach((off) => off());
  }, [modules]);

  const others = kept ? starredNow(kept.stars, (star) => starChatNow(star, modules, kept.sms)) : null;
  // Those whose message or chat is gone lose their star.
  const goneKey = others?.gone.map((s) => `${s.service}|${s.chat}|${s.id}`).join('\n') ?? '';
  useEffect(() => {
    const place = spaceStarPlace();
    if (!goneKey || !place || !others) return;
    void forgetStars(place, others.gone).catch(() => undefined);
  }, [goneKey]);

  return found && others ? latestFirst([...found, ...others.rows]) : null;
}
