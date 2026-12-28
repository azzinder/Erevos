// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { AppState, Image, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { Call } from '../lib/call';
import { t } from '../lib/i18n';
import { chooseSource, screenSources, type ScreenSource, type ScreenSources } from '../lib/screen-sources';
import { CLOSER, partOf, pictureFrame, type Place, type Size } from '../lib/shared-view';
import { device } from '../modules/erevos-device';
import { useColors } from '../theme/context';
import { HelpBlocked, HelpGiven } from './call-help';
import { CallVideo } from './call-video';
import { Button, Sheet, Text } from './ui';

// A screen shown in a call (lib/call.ts shareScreen), on the call's screen: what is said and asked
// before it starts, what shows while this device's is shown, and theirs as it is seen here, with
// where to point and a closer look. On a computer, where a window cannot be kept out of the picture
// everywhere, the call's screen covers all of Erevos with no name on it meanwhile.

/** Whether what is on this device's screen may show in the picture, Erevos itself too: everywhere but on a phone. */
export const COVERS_ITSELF = Platform.OS === 'web';

/** What is asked before the screen is shown: what will be seen, what not, and that no bank asks for it. */
export function ShareSheet({ call, name, visible, onClose, onShare }: { call: Call; name: string; visible: boolean; onClose: () => void; onShare: () => void }) {
  const colors = useColors();
  const [arrow, setArrow] = useState(false);
  const [found, setFound] = useState<ScreenSources | 'failed' | null>(null);
  const [mayAsk, setMayAsk] = useState(false);
  const old = call.screenTooOld;

  // Whether they may ask to tap too (lib/call-help.ts): said before the screen is shown.
  useEffect(() => {
    if (!visible) return;
    let gone = false;
    void call.help.look().then(() => {
      if (!gone) setMayAsk(call.help.may);
    });
    return () => {
      gone = true;
    };
  }, [visible, call]);

  // Android's own setting for the arrow, read again as its owner comes back from it.
  useEffect(() => {
    if (!visible) return;
    const read = () => setArrow(device?.arrowAllowed?.() === true);
    read();
    const heard = AppState.addEventListener('change', read);
    return () => heard.remove();
  }, [visible]);

  async function go() {
    if (COVERS_ITSELF) {
      setFound(null);
      const sources = await screenSources().catch(() => 'failed' as const);
      if (sources !== 'system') {
        setFound(sources);
        return;
      }
    }
    onClose();
    onShare();
  }

  async function pick(source: ScreenSource) {
    try {
      await chooseSource(source.id);
    } catch {
      // Closed since: listed again.
      void go();
      return;
    }
    setFound(null);
    onClose();
    onShare();
  }

  const close = () => {
    setFound(null);
    onClose();
  };

  if (old) {
    return (
      <Sheet visible={visible} onClose={close} title={t('Show screen')}>
        <Text variant="body">{t('The Erevos of {name} is too old to show your screen there. Once it is updated, this works.', { name })}</Text>
        <Button title={t('OK')} onPress={close} />
      </Sheet>
    );
  }
  if (found) {
    return (
      <Sheet visible={visible} onClose={close} title={t('Choose what to show')}>
        {found === 'refused' ? (
          <Text variant="body">{t('This computer does not let Erevos see the screen. Allow it in System Settings, Privacy & Security, Screen Recording, and open Erevos again.')}</Text>
        ) : found === 'failed' || found === 'system' || found.sources.length === 0 ? (
          <Text variant="body">{t('No screen was found to show.')}</Text>
        ) : (
          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={styles.sources}>
            {found.sources.map((source) => (
              <Pressable key={source.id} onPress={() => void pick(source)} accessibilityRole="button" accessibilityLabel={source.name} style={({ pressed }) => [styles.source, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
                {source.picture ? <Image source={{ uri: source.picture }} style={styles.sourcePicture} resizeMode="contain" /> : <View style={styles.sourcePicture} />}
                <Text variant="caption" numberOfLines={2} style={{ textAlign: 'center' }}>
                  {source.screen ? `${t('Whole screen')} · ${source.name}` : source.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        <Button title={t('Not now')} kind="secondary" onPress={close} />
      </Sheet>
    );
  }
  return (
    <Sheet visible={visible} onClose={close} title={t('Show your screen?')}>
      <Text variant="body">
        {COVERS_ITSELF
          ? t('{name} will see live what is on the screen or the window you choose, and cannot click anything.', { name })
          : mayAsk
            ? t('{name} will see live what you do on the phone, outside Erevos too. To tap on it they must ask, and you say yes or no in the call.', { name })
            : t('{name} will see live what you do on the phone, outside Erevos too, and cannot tap anything.', { name })}
      </Text>
      <Text variant="body">{COVERS_ITSELF ? t('Not seen: your chats. Erevos covers them while you show it.') : t('Not seen: Erevos. In its place there is black.')}</Text>
      <Text variant="body">{t('Seen: photos, other apps, their notifications, and what you type.')}</Text>
      <View style={[styles.warning, { borderColor: colors.danger }]} accessibilityRole="alert">
        <Text variant="body">{t('No bank and no service asks to see your screen. If someone asked you to, end the call.')}</Text>
      </View>
      {device?.askArrow ? (
        arrow ? (
          <Text variant="caption">{t('The other side can point with an arrow on your screen.')}</Text>
        ) : (
          <View style={{ gap: 6 }}>
            <Text variant="caption">{t('For an arrow that shows you where to tap, Android wants one more permission: to show over other apps. Without it everything else works.')}</Text>
            <Button title={t('Allow the arrow')} kind="secondary" onPress={() => device?.askArrow?.()} />
          </View>
        )
      ) : null}
      <Button title={t('Go on')} onPress={() => void go()} />
      <Button title={t('Not now')} kind="secondary" onPress={close} />
    </Sheet>
  );
}

/** While this device's screen is shown, or about to be: that it is, and its stop, which comes before
 *  the rest so that it shows on a low screen too. */
export function SharingNow({ call, name }: { call: Call; name: string }) {
  const on = call.sharing === 'on';
  return (
    <View style={styles.now} accessibilityLiveRegion="polite">
      <Text variant="title" color="#FFFFFF" style={styles.middle}>
        {on ? t('You are showing your screen') : t('Starting…')}
      </Text>
      {on ? <HelpGiven call={call} name={name} /> : null}
      <Pressable onPress={() => call.stopScreen()} accessibilityRole="button" accessibilityLabel={t('Stop showing it')} style={({ pressed }) => [styles.stop, { opacity: pressed ? 0.8 : 1 }]}>
        <Text variant="label" color="#8C1D18" style={{ fontSize: 16 }}>
          {t('Stop showing it')}
        </Text>
      </Pressable>
      {on ? (
        <Text variant="body" color="rgba(255,255,255,0.9)" style={styles.middle}>
          {COVERS_ITSELF ? t('Your chats are covered: Erevos hides the list, messages and names until you stop.') : t('While you are in Erevos, the other side sees black.')}
        </Text>
      ) : null}
    </View>
  );
}

/** Why our screen is no longer shown, where it was not stopped here; '' for nothing to say. */
export function shareEndedSays(call: Call): string {
  if (call.sharing !== 'no' || call.state !== 'connected') return '';
  switch (call.shareEnded) {
    case 'locked':
      return t('The screen went off or locked, so it is no longer shown. The call goes on.');
    case 'outside':
      return t('Your screen is no longer shown. The call goes on.');
    case 'failed':
      return t('Your screen could not be shown. The call goes on.');
    case 'theirs':
      return t('The other side shows a screen now, so yours stopped.');
    default:
      return '';
  }
}

/** How long that is said, milliseconds. */
const SAID_MS = 10_000;

export function ShareEnded({ call }: { call: Call }) {
  const [shown, setShown] = useState(false);
  const says = shareEndedSays(call);
  useEffect(() => {
    if (!says) return setShown(false);
    setShown(true);
    const timer = setTimeout(() => setShown(false), SAID_MS);
    return () => clearTimeout(timer);
  }, [says]);
  if (!shown || !says) return null;
  return (
    <View style={styles.said} accessibilityLiveRegion="polite">
      <Text variant="body" color="#FFFFFF" style={styles.middle}>
        {says}
      </Text>
    </View>
  );
}

/** How long the ring stays where a finger pointed, until their arrow shows in the picture, milliseconds. */
const RING_MS = 1_200;
// A finger that moved less than this pointed; one that moved more took the picture along.
const STILL = 8;
// Held still this long, it is a long tap; milliseconds.
const HELD_MS = 500;

/**
 * Their screen: whole in the room there is, or closer, moved with a finger. With `pointing`, a tap
 * goes to them as the arrow; and while we help there (lib/call-help.ts), what the finger does is done
 * on their screen: a tap, a long tap, and, with the picture whole, a swipe. The picture is made anew as it gets closer, as Android's view of a
 * call's picture may draw at no size once resized (call-screen.tsx).
 */
export function SharedScreen({ call, pointing, closer }: { call: Call; pointing: boolean; closer: boolean }) {
  const [room, setRoom] = useState<Size>({ width: 0, height: 0 });
  const [picture, setPicture] = useState<Size>({ width: 9, height: 19.5 });
  const [by, setBy] = useState<Place>({ x: 0, y: 0 });
  const [ring, setRing] = useState<Place | null>(null);
  const zoom = closer ? CLOSER : 1;
  const frame = pictureFrame(room, picture, zoom, by);
  // What the finger's handler, made once, looks at.
  const now = useRef({ call, pointing, closer, room, picture, zoom, by, frame });
  now.current = { call, pointing, closer, room, picture, zoom, by, frame };
  const from = useRef<Place>({ x: 0, y: 0 });
  const helping = call.help.helping;

  useEffect(() => setBy({ x: 0, y: 0 }), [closer]);
  useEffect(() => {
    if (!ring) return;
    const timer = setTimeout(() => setRing(null), RING_MS);
    return () => clearTimeout(timer);
  }, [ring]);

  const down = useRef({ x: 0, y: 0, at: 0 });
  const finger = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const { frame, room } = now.current;
        // From where it lies, not from further than it could go.
        from.current = { x: frame.x - (room.width - frame.width) / 2, y: frame.y - (room.height - frame.height) / 2 };
        down.current = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY, at: Date.now() };
      },
      onPanResponderMove: (_, g) => {
        if (now.current.closer && Math.hypot(g.dx, g.dy) >= STILL) setBy({ x: from.current.x + g.dx, y: from.current.y + g.dy });
      },
      onPanResponderRelease: (e, g) => {
        const { call, pointing, closer, frame } = now.current;
        const still = Math.hypot(g.dx, g.dy) < STILL;
        if (call.help.helping) {
          const start = partOf(down.current, frame);
          const ms = Date.now() - down.current.at;
          if (!start) return;
          if (still) {
            if (call.help.act({ do: ms >= HELD_MS ? 'hold' : 'tap', x: start.x, y: start.y })) setRing(down.current);
            return;
          }
          if (closer) return;
          // One that left the picture ends at its edge.
          const inside = (n: number) => Math.min(1, Math.max(0, n));
          const end = { x: inside((down.current.x + g.dx - frame.x) / frame.width), y: inside((down.current.y + g.dy - frame.y) / frame.height) };
          call.help.act({ do: 'swipe', x: start.x, y: start.y, toX: end.x, toY: end.y, ms: Math.min(1_500, Math.max(100, Math.round(ms))) });
          return;
        }
        if (!pointing || !still) return;
        const at = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
        const part = partOf(at, frame);
        if (!part) return;
        call.pointAt(part.x, part.y);
        setRing(at);
      },
    }),
  ).current;

  return (
    <View style={styles.room} onLayout={(e) => setRoom({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {call.remote && frame.width > 0 && !call.theyCovered ? (
        <CallVideo
          key={Platform.OS === 'web' ? 'screen' : `screen-${Math.round(frame.width)}-${Math.round(frame.height)}`}
          stream={call.remote}
          cover={false}
          onSize={(width, height) => {
            if (width > 0 && height > 0 && (width !== picture.width || height !== picture.height)) setPicture({ width, height });
          }}
          style={{ position: 'absolute', left: frame.x, top: frame.y, width: frame.width, height: frame.height }}
        />
      ) : null}
      {call.theyCovered ? (
        <View style={styles.covered} accessibilityLiveRegion="polite">
          <Text variant="title" color="#FFFFFF" style={styles.middle}>
            {t('In Erevos now')}
          </Text>
          <Text variant="body" color="rgba(255,255,255,0.8)" style={styles.middle}>
            {t('Chats are never seen. The picture comes back once Erevos is left there.')}
          </Text>
        </View>
      ) : (
        // Over the picture, so where the finger is counts from the room's own corner.
        <View {...finger.panHandlers} style={[StyleSheet.absoluteFill, HELD]} accessible accessibilityLabel={helping ? t('Their screen: what you tap here is tapped there.') : pointing ? t('Tap where you want to point.') : t('Their screen')} />
      )}
      {helping?.blocked && !call.theyCovered ? <HelpBlocked /> : null}
      {ring ? <View pointerEvents="none" style={[styles.ring, { left: ring.x - 22, top: ring.y - 22 }]} /> : null}
    </View>
  );
}

// In a browser the finger moves the picture, not the page.
const HELD = Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none' } as object) : null;

const styles = StyleSheet.create({
  warning: { borderWidth: 1.5, borderRadius: 14, padding: 12 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  source: { width: 200, maxWidth: '100%', padding: 8, gap: 6, borderWidth: 1, borderRadius: 12, alignItems: 'center' },
  sourcePicture: { width: 180, height: 112, borderRadius: 6 },
  now: { alignSelf: 'center', width: '100%', maxWidth: 420, marginTop: 24, padding: 20, gap: 12, borderRadius: 24, backgroundColor: '#8C1D18', alignItems: 'center' },
  stop: { alignSelf: 'stretch', minHeight: 54, borderRadius: 27, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  middle: { textAlign: 'center' },
  said: { alignSelf: 'center', maxWidth: 420, marginTop: 14, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)' },
  room: { flex: 1, overflow: 'hidden' },
  covered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, borderRadius: 24, backgroundColor: '#000000' },
  ring: { position: 'absolute', width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: '#F97316' },
});
