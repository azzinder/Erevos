// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';

import { castCancel, castLinkTo, castPlay, castProgress, castStop, castTo, findTvs, type Tv } from '../lib/collection-cast';
import type { Castable } from '../lib/collection-play';
import { t } from '../lib/i18n';
import { itemsWhole, type CollectionItem } from '../lock/collection-data';
import { useColors } from '../theme/context';
import { Button, Sheet, Text } from './ui';

// On a TV (#244, lib/collection-cast.ts): says first that the TV gets the file decrypted (or, for
// a station or channel, fetches it itself), and that it goes straight over the Wi-Fi, not through
// Tor or the VPN; then Look for TVs, the TVs that answer, and once one plays, Pause or Play and
// Stop. Closing the sheet stops it, as does the screen under it closing or Erevos locking. A
// video a TV may not play is made ready for it first (#260): how far, with Cancel.
// `onPlays`, when the TV plays: the player screens pause this phone's own.
export function CastSheet({ what, onClose, whenHere, onPlays }: { what: Castable | null; onClose: () => void; whenHere?: (item: CollectionItem) => Promise<boolean>; onPlays?: () => void }) {
  const colors = useColors();
  const [tvs, setTvs] = useState<Tv[] | null>(null);
  const [looking, setLooking] = useState(false);
  const [on, setOn] = useState<Tv | null>(null);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  // How far a video being made ready for the TV is (0-100), or null.
  const [ready, setReady] = useState<number | null>(null);
  const playing = useRef(false);

  // While a video is made ready for the TV: how far, every half second.
  useEffect(() => {
    if (!busy || what?.kind !== 'file') return;
    const timer = setInterval(() => {
      const done = castProgress();
      setReady(done >= 0 ? done : null);
    }, 500);
    return () => {
      clearInterval(timer);
      setReady(null);
    };
  }, [busy, what?.kind]);

  // Another file, or the sheet gone: the TV is told to stop.
  useEffect(() => {
    setTvs(null);
    setOn(null);
    setPaused(false);
    setNote('');
    return () => {
      castCancel();
      if (playing.current) {
        playing.current = false;
        void castStop();
      }
    };
  }, [what?.kind === 'file' ? what.item.id : what?.id]);

  async function look() {
    setLooking(true);
    setNote('');
    try {
      setTvs(await findTvs());
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    } finally {
      setLooking(false);
    }
  }

  async function give(tv: Tv) {
    if (!what || busy) return;
    setBusy(true);
    setNote('');
    try {
      if (what.kind === 'file' && whenHere && !(await whenHere(what.item))) return;
      // From a player screen, with no way to fetch it here: the TV would stop where the file ends.
      if (what.kind === 'file' && !whenHere && (await itemsWhole([what.item]).catch(() => [])).length === 0) {
        setNote(t('This file is not all on this phone yet. Open it in the Collection first, then try again.'));
        return;
      }
      const why = what.kind === 'file' ? await castTo(what.item, tv) : await castLinkTo(what.url, what.mime, what.video, tv);
      // '' when it was cancelled: nothing to say.
      if (why !== null) setNote(why);
      else {
        playing.current = true;
        setOn(tv);
        setPaused(false);
        onPlays?.();
      }
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function toggle() {
    const why = await castPlay(paused);
    if (why) setNote(why);
    else setPaused(!paused);
  }

  async function stop() {
    playing.current = false;
    setOn(null);
    await castStop();
  }

  function close() {
    castCancel();
    if (playing.current) void stop();
    onClose();
  }

  return (
    <Sheet visible={what !== null} onClose={close} title={t('On a TV')}>
      <Text tone="muted">
        {what?.kind === 'link'
          ? t('This phone fetches this station or channel straight from the internet and passes it on to the TV: the station sees the IP address of this Wi-Fi. The TV is never told its link.')
          : t('The TV gets this file decrypted, over this Wi-Fi: whoever uses the TV, or can see this network, may see it. Erevos gives it only to the TV you choose, and only until you stop.')}
      </Text>
      <Text tone="muted">{t('It goes straight over the Wi-Fi, not through Tor or the VPN of Erevos. It stops when Erevos locks, and Android may stop it while Erevos is in the background.')}</Text>
      {on ? (
        <>
          <Text variant="bodyStrong">{t('On {name}', { name: on.name })}</Text>
          <Button title={paused ? t('Play') : t('Pause')} kind="secondary" onPress={() => void toggle()} />
          <Button title={t('Stop')} onPress={() => void stop()} />
        </>
      ) : (
        <>
          <Button title={t('Look for TVs')} kind={tvs && tvs.length > 0 ? 'secondary' : 'primary'} loading={looking} disabled={busy} onPress={() => void look()} />
          {tvs && tvs.length === 0 ? <Text tone="muted">{t('No TV answered. A TV that plays from the network (DLNA) must be on, on the same Wi-Fi as this phone.')}</Text> : null}
          {(tvs ?? []).map((tv) => (
            <Button key={tv.id} title={tv.name} kind="secondary" loading={busy} onPress={() => void give(tv)} />
          ))}
          {ready !== null ? (
            <>
              <Text tone="muted">{t('Making this video ready for the TV: {n}%. It takes a while, and Erevos must stay open.', { n: ready })}</Text>
              <Button title={t('Cancel')} kind="secondary" onPress={() => castCancel()} />
            </>
          ) : null}
        </>
      )}
      {note ? <Text color={colors.danger}>{note}</Text> : null}
    </Sheet>
  );
}
