// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

import { pageRing } from './page-ring';

/** What Android lets Erevos do for ringing in the background. What came later is missing in a build made before it. */
/** Why Android last closed Erevos when not asked to (#108): ApplicationExitInfo's reason, status,
 *  importance and description, when (ms) and the memory it held then (kB). */
export type LastExit = { reason: number; status: number; importance: number; description: string; at: number; pss: number; rss: number };

export type BackgroundState = {
  notices: boolean;
  fullScreen: boolean;
  battery: boolean;
  /** The call notice's channel is not turned off. */
  calls?: boolean;
  /** Mobile data in the background is not cut by Data Saver. */
  data?: boolean;
  alarms?: boolean;
  /** Who made the phone, in lowercase ("huawei", "google"). */
  maker?: string;
  /** The "Calls" and "Messages" notices as the owner left them (Android 8 and later). */
  callChannel?: NoticeChannel;
  messageChannel?: NoticeChannel;
  /** The message notice's channels without sound and with a chat's own sound, which keep the number on the icon too. */
  quietChannel?: NoticeChannel;
  ownChannel?: NoticeChannel;
  /** The "Reminders" notices, once the first reminder made their channel. */
  reminderChannel?: NoticeChannel;
  /** Whether the phone shows notices on its lock screen at all; missing where Android does not let an app read it. */
  lockScreen?: boolean;
  /** Do Not Disturb is on now (Android 6 and later). */
  dnd?: boolean;
  /** Erevos's battery use is set to Restricted (Android 9 and later). */
  restricted?: boolean;
  /** Erevos is left out of "Pause app activity if unused" (Android 11 and later). */
  unusedExempt?: boolean;
  /** Battery saver is on now. */
  saver?: boolean;
  /** The ringer: 2 rings, 1 vibrates, 0 is silent; and the ring volume. */
  ringer?: number;
  ringVolume?: number;
};

/** A notice channel's settings: importance (0 off, 2 silent, 3 sounds, 4 also pops up), whether it
 *  has a sound, its lock screen visibility (-1 hidden there), and whether it breaks through Do Not Disturb. */
export type NoticeChannel = { importance: number; sound: boolean; lockScreen: number; bypassDnd: boolean };

/** The settings screens openSettings opens; "app" is Erevos's own page in Android's settings, which
 *  a build from before a screen opens for it. */
export type SettingsScreen = 'notices' | 'calls' | 'messages' | 'quiet' | 'own' | 'reminders' | 'data' | 'alarms' | 'unused' | 'saver' | 'sound' | 'app';

/** Where a call's sound can go (modules/erevos-call, CallOutputs.kt): `name` is a Bluetooth headset's own, '' for the others. */
/** A push address the UnifiedPush app gave, with this phone's keys for it, base64url (PushApp.kt). */
export type PushAddress = { endpoint: string; p256dh: string; auth: string };

export type CallOutput = { id: string; kind: 'earpiece' | 'speaker' | 'wired' | 'bluetooth'; name: string };

// What came after the first calls is missing in a build made before it, so it is optional.
type CallAudio = {
  /** Sets the sound up for a call: through a headset when one is connected, else the loudspeaker or the earpiece. */
  start(speaker: boolean): void;
  /** The loudspeaker, or not: then a headset when one is connected, else the earpiece. */
  setSpeaker(speaker: boolean): void;
  /** Where the call's sound can go now. Missing in a build before it, as are output and setOutput. */
  outputs?(): CallOutput[];
  /** The one it goes to now, by id; null when not known. */
  output?(): string | null;
  setOutput?(id: string): void;
  /** Puts the sound and the screen back as they were before the call. */
  stop(): void;
  /** React Native's WebSocket and fetch keep no cookies from now on, so they load no WebView: how many of the two took it. */
  noCookies?(): number;
  /** Keeps Erevos running while it is in the background, with a quiet notice that says no more than its name.
   *  If Android closes Erevos meanwhile, a quiet notice says so, until it receives again. */
  startReceiving?(): void;
  stopReceiving?(): void;
  /** Whether Erevos starts by itself as the phone turns on, where it receives in the background
   *  (BootStart.kt): what the setting shows, on until the owner turns it off. Missing in a build before it. */
  bootStart?(): boolean;
  /** The owner's own choice of it on this phone, null while they made none. */
  bootChosen?(): boolean | null;
  setBootStart?(on: boolean): void;
  /** Whether Erevos receives in the background at all: without that it does not start by itself. */
  wantBootStart?(wanted: boolean): void;
  /** While `on`, the service holds no wake lock: an alarm wakes the phone about once a minute to look (battery mode Sleep). */
  setSleepy?(on: boolean): void;
  /** The look the alarm of the battery mode Sleep woke the phone for found nothing: the phone may sleep again at once. Missing in a build before it. */
  lookDone?(): void;
  /** Holds the phone awake as the alarm's look does, until lookDone or the hold's own time: an answer from the relay woke it (battery mode Light sleep). Missing in a build before it. */
  holdAwake?(): void;
  /** How often the alarm of the battery modes that let the phone sleep goes, seconds (60 to 900). Missing in a build before it. */
  setLookEvery?(seconds: number): void;
  /** While `on`, a quiet notice says Erevos is locked and receives nothing until it is open again. */
  setLocked?(on: boolean): void;
  /** The notice that chats show on a computer, with «Close it» ("onPcClose"), gone by itself after `forMs`; 0 takes it away (lib/pc-session.ts). Missing in a build before it. */
  pcNotice?(forMs: number): void;
  /** What the watcher (WatchService.kt) waits on once Android closed Erevos: the open space's queues
   *  (lib/shell-watch.ts androidWatchListOf), or nothing (null). Missing in a build before it. */
  watchGive?(list: string | null): void;
  /** Plays the phone's ringtone, or `tone` (a sound's address; '' for none); with `notice`, also
   *  shows the call notice, over the lock screen. */
  ring?(video: boolean, notice: boolean, tone?: string | null): void;
  stopRinging?(): void;
  /** A notice that `count` messages came, no more; hidden on a locked phone. Each one sounds;
   *  `quiet`: the last one came without sound, so it makes none (a build before it sounds as before);
   *  `sound`: it came in a chat with a sound of its own, this one (its address). */
  tellMessages?(count: number, quiet?: boolean, sound?: string | null): void;
  /** As tellMessages, on the channel of the chat's level (#145 Ο): 'urgent', 'important' or '' for the usual; 'hidden' for a hidden chat's own `sound`, whose notice is one without sound to Android. Missing in builds before it. */
  tellMessagesAs?(count: number, quiet: boolean, sound: string | null, level: string): void;
  /** A silent notice for one chat (lib/notice-reply.ts): the owner's own `sign` for it, how many came, and Reply ("onSigned"); `id` stands for the chat. Missing in builds before it. */
  tellSigned?(id: string, sign: string, count: number): void;
  /** It goes (`ok`), or says that the answer was not sent. */
  signedDone?(id: string, ok: boolean): void;
  /** All of them go, also those that say an answer was not sent, or left from an Erevos that Android closed. */
  clearSigned?(): void;
  /** Some were read in Erevos: the notice, if it shows, says `count` without sound. */
  recountMessages?(count: number): void;
  clearMessages?(): void;
  /** A message came where Erevos shows it on the screen: only the messages notice's sound plays,
   *  or `sound` (a chat's own, its address). */
  chime?(sound?: string | null): void;
  /** Android's own sound picker, for a chat's messages or its calls, with `current` chosen: the
   *  sound's address, '' for the picker's Default, or null if the owner went back. */
  pickSound?(kind: 'message' | 'ring', current?: string | null): Promise<string | null>;
  /** The name a sound has on this phone; '' if none. */
  soundName?(uri: string): Promise<string>;
  /** The app's language ('en' or 'el'), for the notices shown while the app is closed. */
  setLanguage?(lang: string): void;
  /** Lets Erevos show over the lock screen and wake the screen, while a call shows. */
  showOverLock?(on: boolean): void;
  backgroundState?(): BackgroundState;
  lastExit?(): LastExit | null;
  /** The kind of network the phone is on now, for Tor's Automatic bridges (lib/tor.ts). */
  networkKind?(): 'wifi' | 'cellular' | 'ethernet' | 'other';
  /** Whether Android counts the network the phone is on now as metered (mobile data, a hotspot), for Immich's Over mobile data too (lib/collection-immich.ts). */
  networkMetered?(): boolean;
  /** Whether Android says the phone has internet now: a network it checked. Missing in a build before it. */
  hasInternet?(): boolean;
  /** Android's own question to leave Erevos out of battery saving. */
  askBattery?(): void;
  /** Android's setting to let Erevos show a call over the lock screen. */
  askFullScreen?(): void;
  /** Opens Android's screen for that setting, or Erevos's page in the settings; false if neither opened. */
  openSettings?(which: SettingsScreen): boolean;
  /** Opens the phone maker's own screen for apps that may run in the background; false if it has none known. */
  openMaker?(): boolean;
  /** The UnifiedPush apps on this phone (distributors, such as ntfy), by package and name (PushApp.kt). Missing in a build before it, as are the push calls below. */
  pushApps?(): { id: string; name: string }[];
  /** The app to bring notifications: the one chosen while it is on the phone, else the only one, else the one the owner picks from a list; null with none on the phone, '' when the owner went back. */
  pushPick?(): Promise<string | null>;
  /** The UnifiedPush app in use, by package, while it is on the phone; null when none is chosen. */
  pushChosen?(): string | null;
  /** Another UnifiedPush app, picked from the list: the registrations with the old one go. Its package; '' when the owner went back or kept the same; null with none on the phone. */
  pushChange?(): Promise<string | null>;
  /** The push address of the space `instance` (its number) for a relay whose key is `vapid` (base64url), with this phone's keys for it (base64url); every other slot up to `slots` is registered too. `fresh`: a new one. */
  pushAddress?(slots: number, instance: number, vapid: string, fresh: boolean): Promise<PushAddress>;
  /** The push address the space `instance` has now, without asking; null when it has none. */
  pushKept?(instance: number): PushAddress | null;
  /** The panic button: every registration with the UnifiedPush app goes. */
  pushForgetAll?(): void;
  /** "onNetwork": the phone's network changed (lib/network-change.ts). */
  addListener?(name: 'onNetwork', listener: () => void): EventSubscription;
  /** "onSleepLook": the alarm of the battery mode Sleep woke the phone, and holds it awake for a look (lib/sleep-look.ts). */
  addListener?(name: 'onSleepLook', listener: () => void): EventSubscription;
  /** "onOutputs": during a call, a headset came or went, or the sound moved (components/call-sound.tsx). */
  addListener?(name: 'onOutputs', listener: () => void): EventSubscription;
  /** "onPcClose": «Close it» was tapped on the notice that chats show on a computer. */
  addListener?(name: 'onSigned', listener: (event: { id: string; text: string }) => void): EventSubscription;
  addListener?(name: 'onPcClose', listener: () => void): EventSubscription;
  /** "onSystemCall": a headset, a watch, a car or Android answered, ended, silenced or muted the call it was told of (lib/system-call.ts). */
  addListener?(name: 'onSystemCall', listener: (event: { what: 'answer' | 'decline' | 'end' | 'silence' | 'mute' | 'unmute' }) => void): EventSubscription;
  /** "onSmallCall": the call's small window opened or closed (lib/small-call.ts). */
  addListener?(name: 'onSmallCall', listener: (event: { on: boolean }) => void): EventSubscription;
  /** Whether Android can be told of Erevos's calls (SystemCall.kt). Missing in a build before it, as are those after it. */
  systemCallCan?(): boolean;
  /** A call begins, ours or theirs: whether Android was asked to take it. */
  systemCallBegin?(outgoing: boolean, video: boolean): boolean;
  systemCallActive?(): void;
  systemCallEnd?(): void;
  /** The switch turned off: Android forgets that Erevos makes calls. */
  systemCallForget?(): void;
  /** Whether a call can go on in a small window (SmallCall.kt). Missing in a build before it. */
  smallCallCan?(): boolean;
  /** Whether leaving Erevos now makes the call small, in the shape of its picture. */
  smallCallWant?(on: boolean, width: number, height: number): Promise<void>;
};

// The phone's side of a call on Android (sound route, screen, ringing in the background). In a page
// (the web app, the computer's and Sailfish OS's app), only the ring, the page's own
// (page-ring.web.ts). Null in a build made before this module was added: calls still work, with
// the sound where the phone puts it, and ring only while Erevos shows.
export const callAudio = requireOptionalNativeModule<CallAudio>('ErevosCall') ?? pageRing;
