// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How a chat, or a group, tells of what comes in it (Chat details → Notifications), apart from
// the app's own settings: muted for a while or for good, its messages with a sound of their own or
// none, and its voice calls and its video calls each with a ringtone of their own or none. Kept with the contact, or the group,
// in the space's encrypted data, on this phone only: a linked device keeps its own. A muted chat's
// messages make no sound and no notice, and the icon's number leaves them out; its calls still
// ring. In hidden chats a sound of its own tells whoever hears it which chat it is, so it counts there
// only once the owner chose it in the hidden chat itself, warned of that (`hidden`): never one the
// chat brought with it as it was moved there.

/** A chat's own notifications, as kept: muted `until` then (ms; ALWAYS for good), and its messages'
 *  `sound` and calls' `ring`: a sound's address on the phone, or '' for none. `video`: its video
 *  calls' ringtone, when not that of its voice calls. `hidden`: its sounds were chosen while it was
 *  a hidden chat, after the warning (components/chat-notify-sheet.tsx). `named` false: a
 *  muted group tells nothing even of a message that names this phone with @ (#145 Λ). `level`
 *  (#145 Ο): urgent and important come down over the screen, urgent asks to pass Do Not Disturb
 *  too, and both sound in the quiet hours; quiet shows without sound. `sign`: its messages have a
 *  notice of their own too, with this sign the owner chose and Reply (lib/notice-reply.ts); never
 *  in hidden chats. What is missing is as the app has it. */
export type ChatNotify = { until?: number; sound?: string; ring?: string; video?: string; hidden?: true; named?: false; level?: 'urgent' | 'important' | 'quiet'; sign?: string };

/** Whether a message tells through the chat's mute: never while muted, but one that names this phone, unless `named` is off too. */
export const tellsThrough = (notify: ChatNotify | null | undefined, named: boolean, now = Date.now()): boolean => !mutedNow(notify, now) || (named && notify?.named !== false);

/** `until` for a chat muted for good: the last time a Date can hold. */
export const ALWAYS = 8_640_000_000_000_000;

const notifyListeners = new Set<() => void>();

/** A chat's notifications changed (lib/e2e.ts setNotify): those listening hear it. */
export function chatNotifyChanged(): void {
  notifyListeners.forEach((listener) => listener());
}

/** Calls `listener` each time a chat's notifications change (the Android watcher leaves a muted chat out). Returns how to stop. */
export function onChatNotifyChanged(listener: () => void): () => void {
  notifyListeners.add(listener);
  return () => {
    notifyListeners.delete(listener);
  };
}

/** Whether the chat is muted at `now`. */
export const mutedNow = (notify: ChatNotify | null | undefined, now = Date.now()): boolean => !!notify?.until && notify.until > now;

// What Android's sound picker gives: content://media/…, android.resource://…, file://….
const isSound = (v: unknown): v is string => typeof v === 'string' && (v === '' || (v.length <= 1024 && /^[a-z][a-z0-9+.-]*:\/\/\S+$/.test(v)));

/** A chat's notifications as kept, or null for none of its own (or the wrong shape). */
export function checkedChatNotify(value: unknown): ChatNotify | null {
  const v = (value ?? {}) as Partial<Record<keyof ChatNotify, unknown>>;
  const notify: ChatNotify = {
    ...(typeof v.until === 'number' && Number.isSafeInteger(v.until) && v.until > 0 && v.until <= ALWAYS ? { until: v.until } : {}),
    ...(isSound(v.sound) ? { sound: v.sound } : {}),
    ...(isSound(v.ring) ? { ring: v.ring } : {}),
    ...(isSound(v.video) ? { video: v.video } : {}),
    ...(v.hidden === true && (isSound(v.sound) || isSound(v.ring) || isSound(v.video)) ? { hidden: true as const } : {}),
    ...(v.named === false ? { named: false as const } : {}),
    ...(v.level === 'urgent' || v.level === 'important' || v.level === 'quiet' ? { level: v.level } : {}),
  };
  if (typeof v.sign === 'string' && checkedSign(v.sign)) notify.sign = checkedSign(v.sign);
  return Object.keys(notify).length ? notify : null;
}

/** The longest sign a chat's own notice shows. */
export const MAX_SIGN = 16;

/** A sign as it is kept: one line, short; empty for none. */
export const checkedSign = (text: string): string => Array.from(text.replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, ' ').trim()).slice(0, MAX_SIGN).join('').trim();

/** The notifications with its sign changed; empty takes the notice with Reply off. Null when nothing of its own is left. */
export function withSign(notify: ChatNotify | null | undefined, text: string): ChatNotify | null {
  const { sign: _sign, ...rest } = notify ?? {};
  const sign = checkedSign(text);
  const next: ChatNotify = { ...rest, ...(sign ? { sign } : {}) };
  return Object.keys(next).length ? next : null;
}

/** A chat's sounds as they count where it is: in hidden chats (`hidden`), only those chosen there after the warning. */
export function soundsOf(notify: ChatNotify | null | undefined, hidden: boolean): Pick<ChatNotify, 'sound' | 'ring' | 'video'> {
  if (!notify || (hidden && !notify.hidden)) return {};
  const { sound, ring, video } = notify;
  return { ...(sound !== undefined ? { sound } : {}), ...(ring !== undefined ? { ring } : {}), ...(video !== undefined ? { video } : {}) };
}

/** What a call of the chat rings with: a sound's address, '' for none, or undefined for the phone's ringtone. A video call with no ringtone of its own rings as a voice call. */
export function ringtoneOf(notify: ChatNotify | null | undefined, video: boolean, hidden: boolean): string | undefined {
  const own = soundsOf(notify, hidden);
  return video ? (own.video ?? own.ring) : own.ring;
}

/**
 * The notifications with some sounds changed (undefined: as the app has it again), chosen in a
 * hidden chat (`hidden`) or not. In a hidden chat what it had from before it was one goes, as it
 * did not count there; elsewhere the sounds are no longer ones chosen in a hidden chat, so moved
 * there they wait for the warning. Null when nothing of its own is left.
 */
export function withSounds(notify: ChatNotify | null | undefined, patch: Pick<ChatNotify, 'sound' | 'ring' | 'video'>, hidden: boolean): ChatNotify | null {
  const { sound: _sound, ring: _ring, video: _video, hidden: _hidden, ...rest } = notify ?? {};
  const own = Object.fromEntries(Object.entries({ ...soundsOf(notify, hidden), ...patch }).filter(([, sound]) => sound !== undefined));
  const next: ChatNotify = { ...rest, ...own, ...(hidden && Object.keys(own).length ? { hidden: true as const } : {}) };
  return Object.keys(next).length ? next : null;
}

/** The notifications as they leave a place with their chat (lib/e2e.ts putIn): the same, without the mark that its sounds were chosen in hidden chats. */
export function withoutHidden(notify: ChatNotify | null | undefined): ChatNotify | null {
  const { hidden: _hidden, ...rest } = notify ?? {};
  return Object.keys(rest).length ? rest : null;
}

/** A group's notifications in three (#145 Λ): everything, only messages that name this phone with @, or nothing. */
export type NotifyLevel = 'all' | 'named' | 'none';

export function notifyLevel(notify: ChatNotify | null | undefined, now = Date.now()): NotifyLevel {
  if (!mutedNow(notify, now)) return 'all';
  return notify?.named === false ? 'none' : 'named';
}

/** The notifications with `level` chosen: its own sounds stay; the two that mute it mute it for good. Null when nothing of its own is left. */
export function withNotifyLevel(notify: ChatNotify | null | undefined, level: NotifyLevel): ChatNotify | null {
  const { until: _until, named: _named, ...sounds } = notify ?? {};
  const next: ChatNotify = level === 'all' ? sounds : { ...sounds, until: ALWAYS, ...(level === 'none' ? { named: false as const } : {}) };
  return Object.keys(next).length ? next : null;
}

/** A chat's notifications in five (#145 Ο): urgent, important, normal (as the app has it), quiet, or only in the list (muted for good). */
export type ChatLevel = 'urgent' | 'important' | 'normal' | 'quiet' | 'list';

export const CHAT_LEVELS: readonly ChatLevel[] = ['urgent', 'important', 'normal', 'quiet', 'list'];

export function chatLevel(notify: ChatNotify | null | undefined): ChatLevel {
  if ((notify?.until ?? 0) >= ALWAYS) return 'list';
  return notify?.level ?? 'normal';
}

/** The notifications with `level` chosen: its own sounds and a mute for a while stay; only in the list mutes it for good, the others take that off. Null when nothing of its own is left. */
export function withChatLevel(notify: ChatNotify | null | undefined, level: ChatLevel): ChatNotify | null {
  const { level: _level, ...rest } = notify ?? {};
  const kept: ChatNotify = { ...rest };
  if (level === 'list') kept.until = ALWAYS;
  else if ((kept.until ?? 0) >= ALWAYS) delete kept.until;
  if (!kept.until) delete kept.named;
  if (level === 'urgent' || level === 'important' || level === 'quiet') kept.level = level;
  return Object.keys(kept).length ? kept : null;
}

/** Whether a message makes a sound in the quiet hours (lib/quiet-hours.ts): only in an urgent or important chat. */
export const soundsInQuiet = (notify: ChatNotify | null | undefined): boolean => notify?.level === 'urgent' || notify?.level === 'important';
