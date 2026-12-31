// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { plural, t } from '../lib/i18n';
import { confirm } from '../lib/alert';
import { whilePicking } from '../lib/picking';
import { ALWAYS, CHAT_LEVELS, chatLevel, checkedSign, MAX_SIGN, mutedNow, soundsOf, withChatLevel, withSign, withSounds, type ChatLevel, type ChatNotify } from '../lock/chat-notify';
import { callAudio } from '../modules/erevos-call';
import { canSign } from '../lib/notice-reply';
import { Button, Chip, Input, Row, Sheet, Text, TextButton } from './ui';
import { plainError } from '../lib/error-text';

// A chat's or a group's own notifications (lock/chat-notify.ts), from its details: muted for 8
// hours, a week or for good, and the sound of its messages, of its voice calls and of its video
// calls, the app's, none, or one chosen in Android's own picker. In hidden chats the levels stay
// out, and the first sound asks first: whoever hears it can tell which chat it is. Only on Android, the one that tells of messages and rings in the background.

/** Whether chats can have notifications of their own on this phone. */
export const canNotifyChats = Platform.OS === 'android' && !!callAudio?.tellMessages;

// And sounds of their own: a build with the sound picker.
const canPick = canNotifyChats && !!callAudio?.pickSound;

const HOUR = 3600_000;
const MUTES = [8 * HOUR, 7 * 24 * HOUR];

// The phone's own ringtone, chosen for video calls where voice calls have another: what Android's
// picker calls Default (Settings.System.DEFAULT_RINGTONE_URI).
const PHONE_RINGTONE = 'content://settings/system/ringtone';

type Sounds = Pick<ChatNotify, 'sound' | 'ring' | 'video'>;

const pad = (n: number) => String(n).padStart(2, '0');

// Until when a chat is muted: the time today, or the date too.
function untilLabel(until: number): string {
  const d = new Date(until);
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.toDateString() === new Date().toDateString() ? time : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${time}`;
}

// The five levels (#145 Ο), and what each does.
const LEVEL_TITLES: Record<ChatLevel, () => string> = {
  urgent: () => t('Urgent'),
  important: () => t('Important'),
  normal: () => t('Normal'),
  quiet: () => t('Quiet'),
  list: () => t('Only in the list'),
};
const LEVEL_SAYS: Record<ChatLevel, () => string> = {
  urgent: () => t('Comes down over the screen, sounds in the quiet hours too, and asks to pass Do Not Disturb, where the phone lets it (Android settings → Notifications → Do Not Disturb → Apps).'),
  important: () => t('Comes down over the screen and sounds in the quiet hours too.'),
  normal: () => t('As the app’s settings say.'),
  quiet: () => t('The notice shows, without sound.'),
  list: () => t('No notice and no sound: its messages show in the list only. Calls still ring.'),
};

const muteLabel = (ms: number) => (ms % (24 * HOUR) === 0 ? plural(ms / (7 * 24 * HOUR), '{n} week', '{n} weeks') : plural(ms / HOUR, '{n} hour', '{n} hours'));

/** What the Notifications row in a chat's details says: muted, and until when, or that it has sounds of its own; empty for neither. */
export function notifyValue(notify: ChatNotify | null | undefined, hidden: boolean, now = Date.now()): string {
  if (mutedNow(notify, now)) return notify!.until! >= ALWAYS ? t('Muted') : t('Muted until {when}', { when: untilLabel(notify!.until!) });
  if (canPick && Object.keys(soundsOf(notify, hidden)).length) return t('Sounds of its own');
  return '';
}

export function ChatNotifySheet({ visible, onClose, title, notify, hidden, calls = true, answers = false, onChange }: {
  visible: boolean;
  onClose: () => void;
  title: string;
  notify: ChatNotify | null;
  /** In hidden chats: muting, and sounds after a warning. */
  hidden: boolean;
  /** Whether the chat can ring, for a ringtone of its own: not on Nostr. */
  calls?: boolean;
  /** Whether it can have a notice with Reply (lib/notice-reply.ts): an Erevos chat or group, not locked with a PIN. */
  answers?: boolean;
  /** Keeps what was chosen; null for the app's own settings again. */
  onChange: (next: ChatNotify | null) => Promise<void>;
}) {
  const [names, setNames] = useState({ sound: '', ring: '', video: '' });
  const [note, setNote] = useState('');
  const [sign, setSign] = useState('');
  // The chat's notifications as they show, and the ones chosen last while they are being kept: the
  // chips show those at once, and a tap made meanwhile, or a sound picked after, builds on them,
  // not on what showed when it was tapped.
  const shown = useRef(notify);
  shown.current = notify;
  const latest = useRef<ChatNotify | null>(null);
  const saving = useRef(0);
  const [chosen, setChosen] = useState<{ notify: ChatNotify | null } | null>(null);
  const current = chosen ? chosen.notify : notify;
  const sounds = canPick;
  const { sound, ring, video } = soundsOf(current, hidden);

  useEffect(() => {
    if (!visible || !sounds) return;
    let live = true;
    const nameOf = (uri: string | undefined) => (uri ? (callAudio?.soundName?.(uri) ?? Promise.resolve('')).catch(() => '') : Promise.resolve(''));
    void Promise.all([nameOf(sound), nameOf(ring), nameOf(video)]).then(([s, r, v]) => live && setNames({ sound: s, ring: r, video: v }));
    return () => {
      live = false;
    };
  }, [visible, sounds, sound, ring, video]);

  useEffect(() => {
    if (visible) setNote('');
    if (visible) setSign(shown.current?.sign ?? '');
  }, [visible]);

  // Keeps `value` as the chat's notifications: the chips show it at once.
  const keep = (value: ChatNotify | null) => {
    latest.current = value;
    saving.current += 1;
    setChosen({ notify: value });
    onChange(value)
      .catch((error) => setNote(plainError(error)))
      .finally(() => {
        saving.current -= 1;
        if (!saving.current) setChosen(null);
      });
  };

  const chooseLevel = (level: ChatLevel) => keep(withChatLevel(saving.current ? latest.current : shown.current, level));

  // Muted until then, or no longer.
  const mute = (until: number | undefined) => {
    const { until: _until, named, ...rest } = (saving.current ? latest.current : shown.current) ?? {};
    // Muted for names with @ too (a group's «Mute», #145 Λ): only while it is muted.
    const kept: ChatNotify = { ...rest, ...(until ? { until, ...(named === false ? { named } : {}) } : {}) };
    keep(Object.keys(kept).length ? kept : null);
  };

  // `patch`: the sounds that change; one given as undefined is as the app has it again.
  const change = (patch: Sounds) => keep(withSounds(saving.current ? latest.current : shown.current, patch, hidden));

  const keepSign = (text: string) => {
    setSign(checkedSign(text));
    keep(withSign(saving.current ? latest.current : shown.current, text));
  };

  // In a hidden chat with no sound of its own yet: whether the owner goes on, warned of what one tells.
  const warned = async (): Promise<boolean> =>
    !hidden ||
    Object.keys(soundsOf(saving.current ? latest.current : shown.current, true)).length > 0 ||
    confirm(
      t('A sound of its own for a hidden chat?'),
      t('Whoever is near and hears it can tell that this chat is not like the others, and with time which person it is, even with the phone locked. The phone’s settings and its list of notices do not say that it is a hidden chat. The choice is kept encrypted, inside these hidden chats.'),
      t('Use its own sound'),
    );

  const choose = async (patch: Sounds) => {
    if (await warned()) change(patch);
  };

  const pick = async (kind: 'sound' | 'ring' | 'video') => {
    if (!(await warned())) return;
    const now = { sound, ring, video }[kind];
    try {
      // Android's picker is over Erevos meanwhile: hidden chats stay open for it.
      const picked = await whilePicking(() => callAudio!.pickSound!(kind === 'sound' ? 'message' : 'ring', now ?? null));
      // Gone back: nothing changes.
      if (picked === null) return;
      // The picker's Default is the app's, or the phone's own ringtone where voice calls have another.
      change({ [kind]: picked !== '' ? picked : kind === 'video' && ring !== undefined ? PHONE_RINGTONE : undefined });
    } catch {
      setNote(t("This phone's sound picker did not open."));
    }
  };

  const now = Date.now();
  const until = mutedNow(current, now) ? current!.until! : 0;
  const level = chatLevel(current);
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {hidden ? null : (
        <>
          <Text variant="overline" tone="muted">
            {t('How it tells you')}
          </Text>
          <Row wrap>
            {CHAT_LEVELS.map((each) => (
              <Chip key={each} label={LEVEL_TITLES[each]()} selected={level === each} onPress={() => chooseLevel(each)} />
            ))}
          </Row>
          <Text variant="caption" tone="muted">
            {LEVEL_SAYS[level]()}
          </Text>
          <View style={{ height: 4 }} />
        </>
      )}
      <Text variant="overline" tone="muted">
        {t('Muted')}
      </Text>
      <Text variant="caption" tone="muted">
        {t('Its messages make no sound and show no notice; the list still shows them. Calls still ring.')}
      </Text>
      <Row wrap>
        <Chip label={t('Off')} selected={!until} onPress={() => mute(undefined)} />
        {MUTES.map((ms) => (
          <Chip key={ms} label={muteLabel(ms)} selected={false} onPress={() => mute(Date.now() + ms)} />
        ))}
        <Chip label={t('Always')} selected={until >= ALWAYS} onPress={() => mute(ALWAYS)} />
      </Row>
      {until && until < ALWAYS ? (
        <Text variant="caption" tone="muted">
          {t('Muted until {when}', { when: untilLabel(until) })}
        </Text>
      ) : null}
      {sounds ? (
        <>
          <View style={{ height: 4 }} />
          <Text variant="overline" tone="muted">
            {t('Message sound')}
          </Text>
          <Row wrap>
            <Chip label={t('Same as the app')} selected={sound === undefined} onPress={() => change({ sound: undefined })} />
            <Chip label={t('Without sound')} selected={sound === ''} onPress={() => void choose({ sound: '' })} />
            <Chip label={sound ? names.sound || t('Chosen sound') : t('Choose…')} selected={!!sound} onPress={() => void pick('sound')} />
          </Row>
          {calls ? (
            <>
              <View style={{ height: 4 }} />
              <Text variant="overline" tone="muted">
                {t('Ringtone for voice calls')}
              </Text>
              <Row wrap>
                <Chip label={t("The phone's own")} selected={ring === undefined} onPress={() => change({ ring: undefined })} />
                <Chip label={t('Without sound')} selected={ring === ''} onPress={() => void choose({ ring: '' })} />
                <Chip label={ring ? names.ring || t('Chosen sound') : t('Choose…')} selected={!!ring} onPress={() => void pick('ring')} />
              </Row>
              <View style={{ height: 4 }} />
              <Text variant="overline" tone="muted">
                {t('Ringtone for video calls')}
              </Text>
              <Row wrap>
                <Chip label={t('Same as voice calls')} selected={video === undefined} onPress={() => change({ video: undefined })} />
                {ring !== undefined || video === PHONE_RINGTONE ? (
                  <Chip label={t("The phone's own")} selected={video === PHONE_RINGTONE} onPress={() => void choose({ video: PHONE_RINGTONE })} />
                ) : null}
                <Chip label={t('Without sound')} selected={video === ''} onPress={() => void choose({ video: '' })} />
                <Chip
                  label={video && video !== PHONE_RINGTONE ? names.video || t('Chosen sound') : t('Choose…')}
                  selected={!!video && video !== PHONE_RINGTONE}
                  onPress={() => void pick('video')}
                />
              </Row>
            </>
          ) : null}
          <Text variant="caption" tone="muted">
            {t('Kept on this phone only. On silent the phone plays none of them.')}
          </Text>
          {hidden ? (
            <Text variant="caption" tone="muted">
              {t('While these hidden chats are closed, its sounds play only with “Receive while closed” on. Without it Erevos does not know which chat it is, and sounds as for the others.')}
            </Text>
          ) : null}
        </>
      ) : null}
      {answers && !hidden && canSign() ? (
        <>
          <View style={{ height: 4 }} />
          <Text variant="overline" tone="muted">
            {t('Reply from the notice')}
          </Text>
          <Text variant="caption" tone="muted">
            {t('Erevos’s notice never says who wrote. Give this chat a sign that only you know, a flower or a word, and it gets a second notice with that sign and Reply. Whoever sees your screen sees the sign, never the name or the message.')}
          </Text>
          <Row>
            <Input value={sign} onChangeText={setSign} placeholder={t('Its sign, such as 🌻')} maxLength={MAX_SIGN} autoCorrect={false} style={{ flex: 1 }} />
            {checkedSign(sign) !== (current?.sign ?? '') ? <Button title={t('Save')} compact onPress={() => keepSign(sign)} /> : null}
          </Row>
          {current?.sign ? <TextButton title={t('Turn it off')} onPress={() => keepSign('')} /> : null}
        </>
      ) : null}
      {note ? <Text tone="muted">{note}</Text> : null}
    </Sheet>
  );
}
