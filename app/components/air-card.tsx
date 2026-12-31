// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState, useSyncExternalStore, type ReactElement } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { airId, airPlays, airShown, hostOf } from '../lib/air';
import { airStarting, onAirStarting, playAir, type SentAir as Sent } from '../lib/air-play';
import type { Air } from '../lib/chat-parts';
import { collectionPlaceNow } from '../lib/collection-place';
import { CAN_PLAY, liveId, pausePlaying, playChannel, playStation, resumePlaying, stopPlaying, useLive, usePlayer } from '../lib/collection-play';
import { EDITION } from '../lib/edition';
import { plainError } from '../lib/error-text';
import { onHiddenPlaceChange, openHiddenPlace } from '../lib/hidden-contacts';
import { t } from '../lib/i18n';
import { loadCollection } from '../lock/collection-data';
import { space } from '../theme/colors';

import { NowPlayingScreen } from './collection-now-playing';
import { VideoScreen } from './collection-player';
import { liveTor, turnOnPlayTor } from './collection-radio';
import { SignalIcon, TvIcon } from './icons';
import { Text } from './ui';

// A radio station or TV channel sent in a contact's chat (app/chat.tsx) or a group (components/
// group-messages.tsx), as a card in its bubble (#296, lib/air.ts): its name and its server, and one
// tap plays it, a station there with Pause and Stop on the card, a channel over the whole screen.
// It plays with the Collection's own player and the choices of the Collection of this chat's place
// (its title in the notice, its stop as the space locks, Play through Tor), whether or not it is
// kept there. It never plays by itself, and nothing of it is fetched before the tap: its server
// sees this device's IP address as it plays, and the first of a chat that someone else sent says so,
// as whoever sent it chose that server. In a chat set to go only through Tor it plays only through Tor.
// One of the hidden chats stops as they close: nothing of theirs goes on once they are.

/** Whether a message shows as a card to play: not in Erevos Lite, nor where nothing plays, which show its words, the link among them. */
export const airHere = (message: { text: string; air?: Air }): boolean => airPlays(EDITION, CAN_PLAY) && airShown(message.text, message.air) !== null;

/** What stops a hidden place's station or channel as that place closes, while one plays. */
let watchingPlace: (() => void) | null = null;
function stopAsHiddenClose(id: string): void {
  watchingPlace?.();
  const stop = onHiddenPlaceChange(() => {
    if (openHiddenPlace()) return;
    watchingPlace?.();
    if (liveId() === id) void stopPlaying();
  });
  watchingPlace = () => {
    stop();
    watchingPlace = null;
  };
}

/** How one is played: `sentIn`, the chat or group someone else's came in (lib/air.ts airSentIn); `tor`, that chat goes only through Tor. */
type How = { sentIn: string; tor?: boolean };

/**
 * Plays the stations and channels of a chat, of the hidden chats' (`hidden`) or the space's: `play`
 * one, `open` the player's screen on the one playing, and the `screens` those need, which the chat
 * shows once. What goes wrong is said by `say`.
 */
export function useAir(hidden: boolean, say: (text: string) => void): { play: (message: Sent, how: How) => Promise<void>; open: () => void; screens: ReactElement } {
  const [watching, setWatching] = useState(false);
  const [listening, setListening] = useState(false);
  const here = useRef(true);
  const seen = useRef(false);
  seen.current = watching;
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
      // A channel has no screen left to stop it from.
      if (seen.current) void stopPlaying();
    };
  }, []);

  function play(message: Sent, { sentIn, tor = false }: How): Promise<void> {
    // The Collection of this chat's place, or null once that place closed.
    const place = () => {
      try {
        return collectionPlaceNow(hidden);
      } catch {
        return null;
      }
    };
    return playAir(message, tor, {
      here: () => here.current,
      open: () => place() !== null,
      hidden,
      choices: async () => {
        const kept = await loadCollection(place()!);
        return { showTitle: kept.showTitle === true, stopOnLock: kept.stopOnLock === true, playTor: kept.playTor === true };
      },
      ask: (air, through) => liveTor(air.kind === 'tv' ? 'channel' : 'station', hidden, through, turnOnPlayTor(place(), say, () => undefined), sentIn),
      start: async (air, id, options) => {
        say('');
        const live = { id, name: air.name, url: air.url, mime: air.mime, at: 0 };
        if (air.kind === 'tv') await playChannel({ ...live, group: '', logo: '' }, options);
        else await playStation(live, options);
        if (hidden) stopAsHiddenClose(id);
      },
      playing: liveId,
      stop: stopPlaying,
      watch: () => setWatching(true),
      fail: (error) => say(plainError(error)),
    });
  }

  return {
    play,
    open: () => setListening(true),
    screens: (
      <>
        <VideoScreen visible={watching} onClose={() => setWatching(false)} />
        <NowPlayingScreen visible={listening} onClose={() => setListening(false)} />
      </>
    ),
  };
}

/** The station or channel a message is, in its bubble: a tap plays it (`onPlay`), and, while a station plays, opens the player's screen (`onOpen`). */
export function AirCard({ message, ink, onPlay, onOpen, onLongPress }: { message: Sent; ink?: StyleProp<TextStyle>; onPlay: () => void; onOpen: () => void; onLongPress: () => void }) {
  const live = useLive(airId(message.tag));
  const state = usePlayer(live);
  const starts = useSyncExternalStore(
    onAirStarting,
    () => airStarting() === airId(message.tag),
    () => false,
  );
  const air = airShown(message.text, message.air);
  if (!air) return null;
  const color = String(StyleSheet.flatten(ink)?.color ?? '#808080');
  // A channel plays over the whole screen, and stops as that closes: only a station goes on here.
  const on = live && state?.active === true && air.kind === 'radio';
  const kind = air.kind === 'tv' ? t('TV') : t('Radio');
  const now = starts ? t('Loading…') : !on ? `${kind} · ${hostOf(air.url)}` : state.error ? t('It does not play now.') : state.buffering ? t('Loading…') : state.playing ? state.title || t('Playing') : t('Paused');
  const Icon = air.kind === 'tv' ? TvIcon : SignalIcon;
  const again = !on || !!state.error;
  return (
    <View style={styles.card}>
      <Pressable
        onPress={again ? onPlay : onOpen}
        onLongPress={onLongPress}
        accessibilityRole="button"
        accessibilityLabel={again ? t('Play {name}', { name: air.name }) : `${air.name}, ${now}`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={[styles.sign, { borderColor: color }]}>{again ? <View style={[styles.play, { borderLeftColor: color }]} /> : <Icon color={color} size={22} />}</View>
        <View style={styles.words}>
          <Text style={[ink, styles.name]} numberOfLines={2}>
            {air.name}
          </Text>
          <Text style={[ink, styles.now]} numberOfLines={1}>
            {now}
          </Text>
        </View>
      </Pressable>
      {on ? (
        <View style={styles.acts}>
          {state.error ? null : <Act ink={ink} title={state.playing || state.buffering ? t('Pause') : t('Play')} onPress={() => void (state.playing || state.buffering ? pausePlaying() : resumePlaying())} />}
          <Act ink={ink} title={t('Stop')} onPress={() => void stopPlaying()} />
        </View>
      ) : null}
    </View>
  );
}

function Act({ title, ink, onPress }: { title: string; ink?: StyleProp<TextStyle>; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={({ pressed }) => [styles.act, pressed && styles.pressed]}>
      <Text style={[ink, styles.actText]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minWidth: 220, gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  pressed: { opacity: 0.6 },
  sign: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  // A play sign drawn, as its letter is another picture on each device.
  play: { marginLeft: 4, width: 0, height: 0, borderTopWidth: 9, borderBottomWidth: 9, borderLeftWidth: 14, borderTopColor: 'transparent', borderBottomColor: 'transparent' },
  words: { flex: 1, gap: 2 },
  name: { fontWeight: '700' },
  now: { fontSize: 13, opacity: 0.85 },
  acts: { flexDirection: 'row', gap: space.lg, paddingLeft: 44 + space.md },
  act: { minHeight: 32, justifyContent: 'center' },
  actText: { fontWeight: '700', textDecorationLine: 'underline' },
});
