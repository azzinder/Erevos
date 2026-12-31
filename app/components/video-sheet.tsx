// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, PanResponder, View } from 'react-native';

import { ask } from '../lib/alert';
import { plainError } from '../lib/error-text';
import { t } from '../lib/i18n';
import { formatSize } from '../lib/updates';
import { clock, cutCancel, cutProgress, cuts, cutVideo, guessSize, lookAtVideo, moveEnd, setVideoHost, sidesFor, type VideoCutTo, type VideoLook } from '../lib/video-cut';
import { radius, space } from '../theme/colors';
import { useColors } from '../theme/context';
import { Button, Chip, Row, Sheet, Text } from './ui';

type Asked = { uri: string; size: number; most: number; look: VideoLook; done: (uri: string | null) => void };

/**
 * A video picked, before it goes (lib/video-cut.ts): as filmed with one tap on Send, or only the
 * part between the two ends, or with a smaller picture. One too large for the chat says so, and
 * goes once it is small enough. One for all the chats of a space, beside the call screen.
 */
export function VideoSheetHost() {
  const [asked, setAsked] = useState<Asked | null>(null);
  const open = useRef<Asked | null>(null);
  open.current = asked;
  useEffect(() => {
    setVideoHost(async (uri, size, most) => {
      let look: VideoLook;
      try {
        look = await lookAtVideo(uri);
      } catch {
        // Not a video this phone reads: it goes as it is, as before.
        return uri;
      }
      if (open.current) return uri;
      return new Promise((done) => setAsked({ uri, size, most, look, done }));
    });
    return () => {
      setVideoHost(null);
      cutCancel();
      open.current?.done(null);
    };
  }, []);
  if (!asked) return null;
  const end = (uri: string | null) => {
    open.current = null;
    setAsked(null);
    asked.done(uri);
  };
  return <VideoSheet key={asked.uri} asked={asked} onEnd={end} />;
}

const HIGH = 56;
const GRIP = 18;

function VideoSheet({ asked, onEnd }: { asked: Asked; onEnd: (uri: string | null) => void }) {
  const colors = useColors();
  const { look, most } = asked;
  const [cut, setCut] = useState<VideoCutTo>({ from: 0, to: look.ms, side: 0 });
  const [wide, setWide] = useState(0);
  const [far, setFar] = useState(-1);
  const [said, setSaid] = useState('');
  const now = useRef({ cut, wide });
  now.current = { cut, wide };
  const size = guessSize(look, cut);
  const fits = cut.side || cuts(cut, look.ms) ? size <= most : asked.size <= most;

  // Each end has its own grip, taken from where it stood.
  const grips = useMemo(() => {
    const grip = (end: 'from' | 'to') => {
      let was = 0;
      return PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          was = now.current.cut[end];
        },
        onPanResponderMove: (_, g) => {
          if (now.current.wide <= 0) return;
          const at = was + (g.dx / now.current.wide) * look.ms;
          setCut((c) => ({ ...c, ...moveEnd(c, end, at, look.ms) }));
        },
      });
    };
    return { from: grip('from'), to: grip('to') };
  }, [look.ms]);

  // For one who does not drag: a second at a time.
  const step = (end: 'from' | 'to', by: number) => setCut((c) => ({ ...c, ...moveEnd(c, end, c[end] + by, look.ms) }));

  async function send() {
    if (!cuts(cut, look.ms)) return onEnd(asked.uri);
    setSaid('');
    setFar(0);
    const timer = setInterval(() => setFar(Math.max(0, cutProgress())), 500);
    try {
      const made = await cutVideo(asked.uri, cut);
      if (made) onEnd(made);
    } catch (error) {
      setSaid(t('This phone could not change the video. {error}', { error: plainError(error) }));
    } finally {
      clearInterval(timer);
      setFar(-1);
    }
  }

  function close() {
    if (far >= 0) {
      cutCancel();
      return;
    }
    if (!cuts(cut, look.ms)) return onEnd(null);
    ask(t('Video'), t('Leave without sending it?'), [
      { text: t('Stay'), style: 'cancel' },
      { text: t('Leave'), style: 'destructive', onPress: () => onEnd(null) },
    ]);
  }

  const x = (ms: number) => (look.ms > 0 ? (ms / look.ms) * wide : 0);
  const handle = (end: 'from' | 'to') => (
    <View
      {...grips[end].panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={end === 'from' ? t('Where it starts') : t('Where it ends')}
      accessibilityValue={{ text: clock(cut[end]) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(end, e.nativeEvent.actionName === 'increment' ? 1000 : -1000)}
      hitSlop={14}
      style={{ position: 'absolute', top: 0, bottom: 0, left: end === 'from' ? x(cut.from) - GRIP / 2 : x(cut.to) - GRIP / 2, width: GRIP, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={{ width: 3, height: 20, borderRadius: 2, backgroundColor: colors.onPrimary }} />
    </View>
  );
  return (
    <Sheet visible onClose={close} title={t('Video')}>
      <View style={{ gap: space.md }}>
        <View style={{ height: HIGH, marginHorizontal: GRIP / 2 }} onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
          <View style={{ flexDirection: 'row', height: HIGH, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceAlt }}>
            {look.shots.map((shot, i) => (shot ? <Image key={i} source={{ uri: `data:image/jpeg;base64,${shot}` }} style={{ flex: 1, height: HIGH }} resizeMode="cover" accessible={false} /> : <View key={i} style={{ flex: 1 }} />))}
          </View>
          {/* What does not go is dimmed; what goes has a frame. */}
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: x(cut.from), backgroundColor: 'rgba(0,0,0,0.62)', borderTopLeftRadius: radius.md, borderBottomLeftRadius: radius.md }} />
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: x(cut.to), right: 0, backgroundColor: 'rgba(0,0,0,0.62)', borderTopRightRadius: radius.md, borderBottomRightRadius: radius.md }} />
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: x(cut.from), width: Math.max(0, x(cut.to) - x(cut.from)), borderTopWidth: 3, borderBottomWidth: 3, borderColor: colors.primary }} />
          {far < 0 ? handle('from') : null}
          {far < 0 ? handle('to') : null}
        </View>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
            {`${clock(cut.from)} – ${clock(cut.to)}`}
          </Text>
          <Text variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
            {cuts(cut, look.ms) ? t('About {size}', { size: formatSize(size) }) : formatSize(asked.size)}
          </Text>
        </Row>
        <Row wrap>
          <Chip label={t('As filmed')} selected={cut.side === 0} onPress={() => setCut({ ...cut, side: 0 })} />
          {sidesFor(look.w, look.h).map((side) => (
            <Chip key={side} label={`${side}p`} selected={cut.side === side} onPress={() => setCut({ ...cut, side })} />
          ))}
        </Row>
        {!fits ? <Text color={colors.warning}>{t('This chat takes up to {size}. Keep a shorter part, or a smaller picture.', { size: formatSize(most) })}</Text> : null}
        {said ? <Text color={colors.warning}>{said}</Text> : null}
        <Button title={far >= 0 ? t('Making it… {n}%', { n: far }) : t('Send')} disabled={far >= 0 || !fits} onPress={() => void send()} />
        {far >= 0 ? <Button title={t('Cancel')} kind="secondary" onPress={() => cutCancel()} /> : null}
      </View>
    </Sheet>
  );
}
