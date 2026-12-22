// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';

import { callChatNow, keptPanel, onCallChat, type CallChatLine, type Panel } from '../lib/call-chat';
import { t } from '../lib/i18n';
import { space } from '../theme/colors';
import { CloseIcon, SendIcon } from './icons';
import { Text } from './ui';
import { plainError } from '../lib/error-text';

// The chat over a video call with a contact (#145 Ξ, lib/call-chat.ts): see-through over their
// picture, dragged by its top, made bigger or smaller by its corner. Its latest words, and a line
// to send. While the chat screen is not there yet (the call came on the home screen), it says so.

export function CallChatPanel({ peer, top, bottom, onClose }: { peer: string; top: number; bottom: number; onClose: () => void }) {
  const window = useWindowDimensions();
  const [panel, setPanel] = useState<Panel>(() => keptPanel({ x: 16, y: top + 96, w: Math.min(360, window.width - 32), h: 300 }, window.width, window.height, top, bottom));
  const [lines, setLines] = useState<CallChatLine[] | null>(() => callChatNow(peer)?.lines(peer) ?? null);
  // A chat with a PIN, not open with it: nothing of it here (FABLE! ξ1).
  const [closed, setClosed] = useState(() => !!callChatNow(peer)?.closed(peer));
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const list = useRef<ScrollViewInstance>(null);
  const start = useRef(panel);
  const now = useRef(panel);
  now.current = panel;
  const fit = (next: Panel) => setPanel(keptPanel(next, window.width, window.height, top, bottom));

  useEffect(
    () =>
      onCallChat(() => {
        const chat = callChatNow(peer);
        setClosed(!!chat?.closed(peer));
        setLines(chat?.lines(peer) ?? null);
      }),
    [peer],
  );

  const move = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        start.current = now.current;
      },
      onPanResponderMove: (_event, g) => fit({ ...start.current, x: start.current.x + g.dx, y: start.current.y + g.dy }),
    }),
  ).current;
  const size = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        start.current = now.current;
      },
      onPanResponderMove: (_event, g) => fit({ ...start.current, w: start.current.w + g.dx, h: start.current.h + g.dy }),
    }),
  ).current;

  async function send() {
    const chat = callChatNow(peer);
    const words = text.trim();
    if (!chat || !words || chat.closed(peer)) return;
    setText('');
    setNote('');
    try {
      await chat.send(peer, words);
    } catch (error) {
      setText(words);
      setNote(plainError(error));
    }
  }

  return (
    <View
      style={{
        position: 'absolute',
        left: panel.x,
        top: panel.y,
        width: panel.w,
        height: panel.h,
        borderRadius: 18,
        backgroundColor: 'rgba(10,10,14,0.55)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
        overflow: 'hidden',
      }}
    >
      <View {...move.panHandlers} accessibilityRole="header" style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.md, minHeight: 40 }}>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.45)' }} />
        </View>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Close the chat')} style={{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center' }}>
          <CloseIcon color="#FFFFFF" size={16} />
        </Pressable>
      </View>
      <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={{ padding: space.sm, gap: 6 }} onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}>
        {closed ? (
          <Text variant="caption" color="rgba(255,255,255,0.8)">
            {t('This chat has a PIN. Open it with its PIN to write here.')}
          </Text>
        ) : lines === null ? (
          <Text variant="caption" color="rgba(255,255,255,0.8)">
            {t('Opening the chat…')}
          </Text>
        ) : lines.length === 0 ? (
          <Text variant="caption" color="rgba(255,255,255,0.8)">
            {t('Nothing written yet.')}
          </Text>
        ) : (
          lines.map((line) => (
            <View
              key={line.id}
              style={{
                alignSelf: line.mine ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 14,
                backgroundColor: line.mine ? 'rgba(120,140,255,0.55)' : 'rgba(255,255,255,0.18)',
              }}
            >
              <Text variant="body" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 19 }}>
                {line.text}
              </Text>
            </View>
          ))
        )}
        {note ? (
          <Text variant="caption" color="#FFD7D7">
            {note}
          </Text>
        ) : null}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6 }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('Message')}
          placeholderTextColor="rgba(255,255,255,0.6)"
          editable={!closed}
          onSubmitEditing={() => void send()}
          returnKeyType="send"
          maxLength={4000}
          style={{ flex: 1, minHeight: 40, paddingHorizontal: 12, borderRadius: 20, color: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.14)' }}
        />
        <Pressable
          onPress={() => void send()}
          disabled={!text.trim() || lines === null || closed}
          accessibilityRole="button"
          accessibilityLabel={t('Send')}
          style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(120,140,255,0.85)', opacity: pressed || !text.trim() ? 0.6 : 1 })}
        >
          <SendIcon color="#FFFFFF" cut="transparent" size={18} />
        </Pressable>
        <View
          {...size.panHandlers}
          accessible
          accessibilityLabel={t('Drag to make the chat bigger or smaller')}
          style={{ width: 24, height: 40, alignItems: 'flex-end', justifyContent: 'flex-end' }}
        >
          <View style={{ width: 14, height: 14, borderRightWidth: 2, borderBottomWidth: 2, borderColor: 'rgba(255,255,255,0.6)', borderBottomRightRadius: 4 }} />
        </View>
      </View>
    </View>
  );
}
