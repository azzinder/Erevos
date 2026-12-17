// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';

import { castPlay, castStop, castTo, findTvs, type Tv } from '../lib/collection-cast';
import { t } from '../lib/i18n';
import type { CollectionItem } from '../lock/collection-data';
import { useColors } from '../theme/context';
import { Button, Sheet, Text } from './ui';

// On a TV (#244, lib/collection-cast.ts): says first that the TV gets the file decrypted; then
// Look for TVs, the TVs that answer, and once one plays, Pause or Play and Stop. Closing the sheet
// stops it, as does the viewer closing or Erevos locking (this sheet goes with it).
export function CastSheet({ item, onClose, whenHere }: { item: CollectionItem | null; onClose: () => void; whenHere: (item: CollectionItem) => Promise<boolean> }) {
  const colors = useColors();
  const [tvs, setTvs] = useState<Tv[] | null>(null);
  const [looking, setLooking] = useState(false);
  const [on, setOn] = useState<Tv | null>(null);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const playing = useRef(false);

  // Another file, or the sheet gone: the TV is told to stop.
  useEffect(() => {
    setTvs(null);
    setOn(null);
    setPaused(false);
    setNote('');
    return () => {
      if (playing.current) {
        playing.current = false;
        void castStop();
      }
    };
  }, [item?.id]);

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
    if (!item || busy) return;
    setBusy(true);
    setNote('');
    try {
      if (!(await whenHere(item))) return;
      const why = await castTo(item, tv);
      if (why) setNote(why);
      else {
        playing.current = true;
        setOn(tv);
        setPaused(false);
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
    if (playing.current) void stop();
    onClose();
  }

  return (
    <Sheet visible={item !== null} onClose={close} title={t('On a TV')}>
      <Text tone="muted">
        {t('The TV gets this file decrypted, over this Wi-Fi: whoever uses the TV, or can see this network, may see it. Erevos gives it only to the TV you choose, and only until you stop.')}
      </Text>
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
        </>
      )}
      {note ? <Text color={colors.danger}>{note}</Text> : null}
    </Sheet>
  );
}
