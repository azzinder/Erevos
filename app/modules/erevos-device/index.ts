// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

export type DeviceEvents = {
  /** Where the phone was found, once findPlace started: `acc` metres, -1 when not said, `age` seconds before; or `error`. */
  onPlace: (event: { lat?: number; lon?: number; acc?: number; age?: number; error?: 'timeout' }) => void;
  /** Where the phone is now, while live location follows it (startLivePlace): `acc` metres, -1 when not said, `alt` metres, under -99999 when not said, `at` ms; or that it `stopped` (Stop on its notice), or an `error`. */
  onLivePlace: (event: { lat?: number; lon?: number; acc?: number; alt?: number; at?: number; stopped?: boolean; error?: 'permission' | 'off' }) => void;
  /** Touch phones (nfcTouchStart): what the other phone holds, `got`, or that it took this one's, `gave`. Missing in a build before it. */
  onNfcTouch: (event: { got?: string; gave?: boolean }) => void;
  /** Whether the screen is being recorded now (screenRecordingWatch, Android 15 and later). Missing in a build before it. */
  onScreenRecording: (event: { recorded: boolean }) => void;
  /** How the message read aloud goes (readAloud). */
  onRead: (event: { what: 'reading' | 'done' | 'voice' | 'failed' }) => void;
  /** Something of the phone's calendars changed (calendarsWatch). */
  onCalendars: () => void;
  /** A screenshot was taken of Erevos's screen, between shotWatch and shotStop. */
  onShot: () => void;
  /** The screen shown in a call must stop: Stop on its notice (`outside`), or the phone's screen went off (`locked`). Missing in a build before it. */
  onScreenShare: (event: { why: 'outside' | 'locked' }) => void;
  /** How a help through Erevos Help goes (helpBegin): `state`, with `left` ms, whether they may not tap there (`blocked`), whether it waits for the owner's finger (`waits`); or that it `ended` (`why`), could not begin (`refused`), or Erevos Help is `gone`. Missing in a build before it. */
  onHelp: (event: { what: string; left?: number; blocked?: boolean; waits?: boolean; why?: string }) => void;
  /** An install Android asked about (installPackage) did not happen: `no` when the owner said no, else Android's reason. Missing in a build before it. */
  onInstall: (event: { why: string }) => void;
};

/**
 * The panic button's settings (Panic.kt): `trigger` and `pending` are packages, '' for none.
 * `triggerThere`: the trusted app is installed and signed as when trusted (or moved to a new key by
 * APK key rotation); `triggerInstalled`: installed at all. `refused`: when the trusted app last
 * asked to wipe and was refused (ms, 0 for never), and `refusedKey` whether for its signature;
 * missing in a build before them.
 */
/** An app that takes PanicKit's TRIGGER, as Fasouli: told as Erevos wipes when `told`. */
export type PanicResponder = { pkg: string; label: string; told: boolean };

export type PanicState = {
  on: boolean;
  backups: boolean;
  trigger: string;
  triggerLabel: string;
  triggerThere: boolean;
  triggerInstalled?: boolean;
  refused?: number;
  /** Whether that refusal was for the app's signature, not the switch. */
  refusedKey?: boolean;
  pending: string;
  pendingLabel: string;
};

/** A calendar on the phone, as PhoneCalendars.kt gives it: `shown`, whether the phone's own calendar app shows it. */
export type PhoneCalendar = { id: string; name: string; account: string; color: string; shown: boolean };

/** One time of an event there: `series`, the event it is or is a changed time of; `was`, the time a changed one had. A whole day's times are UTC midnights. */
export type PhoneTime = { series: string; calendar: string; title: string; place: string; begin: number; end: number; allDay: boolean; rule: string | null; was: number | null };

/** One kind of Erevos's own files: the start of their names (erevos-file-), or a folder (files/tor/), its bytes and how many files. */
export type AppSpaceRow = { kind: string; bytes: number; files: number };

/** A file of a folder picked with Android's folder picker (Folders.kt). */
export type FolderFile = { name: string; size: number; uri: string };

/** This Erevos given nearby (NearbyApk.kt): where, the package's SHA-256, size and version, and its certificates' SHA-256s, joined with commas. */
export type GivingApp = { addresses: string[]; port: number; token: string; sha256: string; size: number; version: string; cert: string; until: number };

type Device = {
  /** Whether Android shows the keyboard over the app now (its window's insets); null with no screen showing or before Android 11. Missing in a build before it. */
  keyboardShown?(): Promise<boolean | null>;
  /** The clock the owner cannot set: ms since the phone started, sleep included, and which start that is (lock/tries.ts). Missing in a build before it. */
  clock?(): { up: number; boot: string };
  /** Answers as an NFC tag with `uri` (an https address), until nfcStop or ten minutes (NfcShare.kt). False when it cannot. Missing in a build before it. */
  nfcShare?(uri: string): boolean;
  /** Stops answering as an NFC tag. Missing in a build before it. */
  nfcStop?(): void;
  /** Whether this phone can give a link by NFC: 'on', 'off' (NFC off in Android's settings) or 'none'. Missing in a build before it. */
  nfcState?(): 'on' | 'off' | 'none';
  /** Holds `text` for another phone that touches this one, and takes turns reading it and being read (NfcTouch.kt, #216), until nfcTouchStop or ten minutes; tells onNfcTouch. False when it cannot. Missing in a build before it. */
  nfcTouchStart?(text: string): boolean;
  /** Stops Touch phones. Missing in a build before it. */
  nfcTouchStop?(): void;
  /** Opens Android's NFC settings. Missing in a build before it. */
  nfcSettings?(): boolean;
  /** Puts the text on the phone's clipboard, marked sensitive. False when it could not. */
  copyText(text: string): boolean;
  /** Takes back what copyText put on the clipboard, if still there. Asked only with Erevos in front. */
  clearCopied?(): boolean;
  /** Starts looking for where the phone is, once: '' when it did, else why not. Missing in a build before places. */
  findPlace?(): '' | 'permission' | 'off' | 'approximate';
  /** Stops looking, with nothing said. Missing in a build before it. */
  stopPlace?(): void;
  /** Follows where the phone is every `every` ms, with a notice saying `title` and `text` and a button `stop` (LivePlace.kt). False when Erevos may not use the location. Missing in a build before it. */
  startLivePlace?(title: string, text: string, stop: string, every: number): boolean;
  /** Stops following where the phone is, and its notice. Missing in a build before it. */
  stopLivePlace?(): void;
  /** An outing's notice: `id` 0 to 255 (one notice each), `loud` as an alarm with sound, `hidden` all a locked screen shows (LivePlace.kt alarm). Missing in a build before it. */
  outingAlarm?(id: number, title: string, text: string, hidden: string, loud: boolean): void;
  /** Takes the outings' notices away. */
  outingAlarmsGone?(): void;
  /** Makes the alarms' channel ahead, named `name`, so the owner can let it through Do Not Disturb (LivePlace.kt). Missing in a build before it. */
  sosAlarmChannel?(name: string): void;
  /** Keeps the app's screens, every activity's, out of screenshots and the recent apps preview while on. False with no screen showing. Missing in a build before it. */
  setSecure?(on: boolean): boolean;
  /** Whether this phone tells of screenshots (Android 14 and later, Shots.kt), and telling of each as onShot from shotWatch until shotStop. Missing in a build before them. */
  shotCan?(): boolean;
  shotWatch?(): boolean;
  shotStop?(): void;
  /** Reads words aloud with a voice that is on the phone (ReadAloud.kt), told as onRead, and stops it. Missing in a build before them. */
  readAloud?(text: string, language: string): boolean;
  readStop?(): void;
  /** Opens the phone's screen where a voice is put in (ReadAloud.kt voices), false when none opened. Missing in a build before it. */
  readVoices?(): boolean;
  /** The phone's calendars, read only (PhoneCalendars.kt), once READ_CALENDAR is allowed: which there are, and their events' times. Missing in a build before them. */
  calendars?(): Promise<PhoneCalendar[]>;
  calendarTimes?(ids: string[], from: number, to: number): Promise<PhoneTime[]>;
  calendarsWatch?(): boolean;
  calendarsStop?(): void;
  /** Watches whether the screen is being recorded, told as onScreenRecording at once and as it changes, until screenRecordingStop. False where Android cannot tell (before 15). Missing in a build before it. */
  screenRecordingWatch?(): boolean;
  screenRecordingStop?(): void;
  /** Before Android asks whether the screen may be shown in a call (ScreenShare.kt): the channel of its notice, and what stops it, told as onScreenShare. Missing in a build before it, as the six below. */
  screenSharePrepare?(channel: string): boolean;
  /** The screen is shown: its notice in these words, with Stop and the way back to the call. */
  screenShareNotice?(title: string, text: string, stop: string, back: string): void;
  /** The screen is shown no more: its notice, the arrow and the service go. */
  screenShareStop?(): void;
  /** Whether the phone is locked, or its screen off, now. */
  screenLocked?(): boolean;
  /** Whether Erevos may show over other apps, for the arrow. */
  arrowAllowed?(): boolean;
  /** Opens Android's screen where the owner lets it. */
  askArrow?(): boolean;
  /** Shows the arrow there, 0 to 1 across and down the screen, for a moment, with `name` beside it. */
  arrowAt?(x: number, y: number, name: string): void;
  /** Erevos Help, the app that taps for one who helps (Help.kt, lib/help.ts): not installed (`none`), not signed as this app is (`strange`), without its permission (`off`), or `ready`. Missing in a build before it, as the six below. */
  helpState?(): 'none' | 'strange' | 'off' | 'ready';
  /** Opens it. */
  helpOpen?(): boolean;
  /** Whether the APK at `path` is the app `pkg`, signed as this one is: '' when it is, else `not-apk`, `other-app` or `other-signer` (NearbyApk.kt). */
  packageTrouble?(path: string, pkg: string): Promise<string>;
  /** Gives Android the APK at `path` to install, by a session of this app's own, which leaves "Full screen notifications" as it is (Installs.kt, #290): true once Android asks the owner; false, with nothing begun, before Android 14 or when it cannot. Missing in a build before it. */
  installPackage?(path: string): Promise<boolean>;
  /** Says over the app in front that `who` asks to help. */
  helpAsks?(who: string): void;
  helpAsksNoMore?(): void;
  /** `who` helps from now for `ms`: false when it cannot start; the rest is told as onHelp. */
  helpBegin?(who: string, ms: number): boolean;
  /** What they do: `tap`, `hold`, `swipe`, `back`, `home` or `type`, at places 0 to 1 across and down the screen. */
  helpAct?(kind: string, x: number, y: number, toX: number, toY: number, ms: number, text: string): void;
  helpEnd?(): void;
  /** The apps on this phone that may read the screen, by package (Readers.kt, lib/screen-readers.ts). Missing in a build before it, as the three below. */
  screenReaders?(): { id: string; name: string; reads: boolean; system: boolean; tool: boolean }[];
  /** Android's own list of them. */
  openReaders?(): boolean;
  /** Whether Erevos's windows can be kept from those that do not say they are a help (Android 14 and later). */
  shutReadersCan?(): boolean;
  shutReaders?(on: boolean): void;
  /** Screenshots set to Always, kept on the phone so screens that open before the app's code runs (a call's) are kept out too (SecureScreens.kt). Missing in a build before it. */
  setSecureAlways?(on: boolean): boolean;
  /** The curtain over a space with a password lock (Curtain.kt, lib/curtain.ts): from now on the phone covers the screens as they go out of sight, in the colour `ground` (Android's own number for it), and keeps them covered when they come back after more than `after` ms; under 0, no longer. Missing in a build before it, as the four below. */
  curtainArm?(after: number, ground: number): void;
  /** Covers the screens now, until curtainLift. */
  curtainLower?(): void;
  /** Takes the cover away: at once, or with `onScreen` once a screen marked CURTAIN_END is drawn under it. */
  curtainLift?(onScreen: boolean): void;
  /** What happened as the screens last came back, once: how long Erevos was away (ms, on the clock nobody can set) and whether the cover stayed. Null when they were not out of sight since. */
  curtainBack?(): { away: number; kept: boolean } | null;
  /** Whether the cover is there now. */
  curtainDown?(): boolean;
  /** While on, the screen turns with the phone even with its auto-rotate off; off, it follows the setting again. False with no screen showing. Missing in a build before it. */
  turnWithPhone?(on: boolean): boolean;
  /** Keeps a reminder of Chat with myself for `at` (ms), told with Erevos closed; one with this id is replaced. False when too many wait. Missing in a build before it. */
  remind?(id: string, at: number): boolean;
  /** Forgets a reminder that has not come. Missing in a build before reminders. */
  forgetReminder?(id: string): void;
  /** Reminders seen in their chat: the notice no longer tells of them, and goes once it tells of none. Missing in a build before it. */
  seenReminders?(ids: string[]): void;
  /** A notice says that Erevos `name` is out, and opens Updates (lib/release-notice.ts). Missing in a build before it. */
  tellUpdate?(name: string): void;
  /** A notice says that a backup made by hand is done: `title`, `text`, in a channel named `channel`, all in the app's words (app/backup.tsx). Missing in a build before it. */
  tellBackup?(title: string, text: string, channel: string): void;
  /** A quiet notice shows how far a backup being made is: `text` in the app's words, `percent` on its bar, -1 while not known; it goes by itself a few minutes after the last (Backups.kt). Missing in a build before it. */
  showBackupProgress?(title: string, text: string, percent: number, channel: string): void;
  /** The backup ended: its progress notice goes. Missing in a build before it. */
  endBackupProgress?(): void;
  /** This app's Android package (app.erevos, app.erevos.plus, app.erevos.lite). Missing in a build before moves. */
  packageName?(): string;
  /** The folder a move's files are written to, for another edition to take (Move.kt); null with no app context. */
  moveOutDir?(): string | null;
  /** Deletes the move's files. */
  moveClear?(): boolean;
  /** Whether the app `pkg` is installed, however signed. */
  appInstalled?(pkg: string): boolean;
  /** Opens the edition `pkg` (one of the three, installed): whether it opened. */
  openApp?(pkg: string): boolean;
  /** The other editions on the phone, signed as this one, whose move waits: each one's package and its move.json. */
  moveSources?(): Promise<{ pkg: string; move: string }[]>;
  /** Copies the file `name` of `pkg`'s move to `path`, a file of this app's own: its size. */
  moveCopy?(pkg: string, name: string, path: string): Promise<number>;
  /** Tells `pkg` that its move was taken, so its files go. */
  moveDone?(pkg: string): Promise<boolean>;
  /** The panic button's settings (Panic.kt). Null with no app context. Missing in a build before it. */
  panicState?(): PanicState | null;
  /** Whether the trusted panic app may wipe, and whether automatic backups in `folder` (a tree uri) go too. */
  setPanic?(on: boolean, backups: boolean, folder: string): void;
  /** Trusts the panic app that asked (`pkg`, as panicState's `pending` names it). False when it is no longer that one. */
  allowPanicApp?(pkg: string): boolean;
  /** Says no to the panic app that asked. */
  refusePanicApp?(): void;
  /** Trusts no panic app any more. */
  forgetPanicApp?(): void;
  /** Trusts the trusted panic app again as it is signed now. False when it is not installed. */
  renewPanicApp?(): boolean;
  /** The owner saw that a wipe was refused. */
  seenPanicRefused?(): void;
  /** Wipes everything Erevos keeps; Android then stops Erevos. */
  /** Deletes Erevos's keys in the phone's keystore, at once: the first step of a wipe. */
  panicKeys?(): boolean;
  wipeNow?(): boolean;
  /** The apps on the phone that take PanicKit's TRIGGER, and whether Erevos tells them as it wipes (Panic.kt). Missing in a build before it. */
  panicResponders?(): PanicResponder[];
  /** Tells `pkg` as Erevos wipes, or no longer; it is sent CONNECT or DISCONNECT. False when it is not installed. */
  tellPanicApp?(pkg: string, on: boolean): boolean;
  /** Starts giving this Erevos's APK to a phone nearby (NearbyApk.kt), its page in these words. Missing in a build before it. */
  giveAppStart?(words: Record<string, string>): Promise<GivingApp | { error: 'split' | 'network' | 'unsigned' }>;
  /** Stops giving it. */
  giveAppStop?(): void;
  /** Whether it is still given, and how many phones took it whole. */
  giveAppState?(): { on: boolean; given: number };
  /** Takes the APK a phone nearby gives into cache/updates/nearby.apk, and checks it; `fdroid` when it is F-Droid's build. */
  takeNearbyApp?(host: string, port: number, token: string, sha256: string): Promise<{ version: string; build: number; fdroid?: boolean } | { error: string }>;
  /** How much of it came, in bytes. */
  nearbyAppProgress?(): { received: number; total: number };
  /** Stops taking it. */
  cancelNearbyApp?(): void;
  /** The photo at `uri` cut, drawn on and covered as `marks` say (lib/photo-marks.ts, JSON), as a new JPEG in the cache; null when it cannot be read (PhotoMarks.kt). Missing in a build before it. */
  markPhoto?(uri: string, marks: string): Promise<{ uri: string; w: number; h: number } | null>;
  /** Makes the blur of what is around the owner ready (AroundBlur.kt): the name of the effect a camera's track takes. Missing in a build before it, as aroundBlur. */
  aroundReady?(): string;
  /** Whether it blurs, from the very next picture on. */
  aroundBlur?(on: boolean): void;
  /** The corners of the paper in the photo at `uri`, x and y from 0 to 1, from the top left on clockwise, or null (PaperPage.kt). Missing in a build before it, as paperPage. */
  paperCorners?(uri: string): Promise<number[] | null>;
  /** The paper between those corners drawn as a page `w` by `h`: a new JPEG in the cache, or null. */
  paperPage?(uri: string, corners: number[], w: number, h: number, look: string): Promise<{ uri: string; w: number; h: number } | null>;
  /** The faces that look at the camera in the photo at `uri`, found by Android on the phone: the middle of the eyes and how far apart they are, in points of a picture `w` by `h`. Missing in a build before it. */
  findFaces?(uri: string): Promise<{ w: number; h: number; faces: { x: number; y: number; eyes: number }[] } | null>;
  /** Starts recording a voice message as Ogg/Opus, smaller with `talk` (Voice.kt): its file's uri, or null before Android 10 or when it could not start. Missing in a build before it. */
  voiceStart?(talk: boolean): Promise<string | null>;
  /** How loud the recording was since last asked, dBFS (-160 for silence); null when none is recording. */
  voiceLevel?(): number | null;
  /** Stops the recording for a moment (true) or goes on (false), in the same file; false when it could not. Missing in a build before it. */
  voicePause?(paused: boolean): boolean;
  /** Stops the recording: its file's uri, to read and delete, or null when it failed. */
  voiceStop?(): Promise<string | null>;
  /** The sound of a recording Voice made (its uri): 4 bytes of samples a second, big-endian, then mono 16-bit little-endian samples; null when it cannot be read. Missing in a build before it. */
  voiceSamples?(uri: string): Promise<Uint8Array | null>;
  /** The names of these languages (ISO 639 codes) in the language `into`, as Android has them, in the same order: the code itself for one it does not know. Missing in a build before it. */
  languageNames?(codes: string[], into: string): string[];
  /** Mono 16-bit little-endian samples at `rate` as Ogg/Opus: the file's uri, to read and delete, or null before Android 10 or when it failed. Missing in a build before it. */
  voiceOpus?(pcm: Uint8Array, rate: number): Promise<string | null>;
  /** A folder picked with Android's folder picker (a tree uri): its files with their names, sizes (-1 where it does not say) and uris, in one look (Folders.kt). Null where it cannot be read. Missing in a build before it. */
  folderFiles?(folder: string): Promise<FolderFile[] | null>;
  /** Writes `bytes` as a new file in that folder: its name as the folder gave it, and its uri. Rejects, with none of it left, when it could not be written whole. */
  folderWrite?(folder: string, name: string, bytes: Uint8Array): Promise<{ name: string; uri: string }>;
  /** Deletes the files of these uris; how many went. */
  folderDelete?(uris: string[]): Promise<number>;
  /** Each file's size and SHA-256 (hex), read through, by its uri (Folders.kt): size -1 and sha '' for one that cannot be read. Missing in a build before it. */
  folderSha256?(uris: string[]): Promise<{ size: number; sha: string }[]>;
  /** How much room Erevos takes on the phone, by the kind its files' names say (AppSpace.kt), the largest first. Missing in a build before it. */
  appSpace?(): Promise<AppSpaceRow[] | null>;
  /** The chunks of photos and files, by the file they belong to: its id, their bytes and number, and when the newest was written (ms). Missing in a build before it. */
  chunkFiles?(): Promise<{ id: string; bytes: number; files: number; at: number }[] | null>;
  /** The names of the other files in the app's own folder, where sealed values may be. */
  storeNames?(): Promise<string[] | null>;
  /** Deletes every chunk of these files: the bytes that went. */
  deleteChunkFiles?(ids: string[]): Promise<number>;
  addListener<Name extends keyof DeviceEvents>(name: Name, listener: DeviceEvents[Name]): EventSubscription;
};

// What a chat asks of the phone itself on Android (lib/clipboard.ts, lib/place.ts). Null in a build
// made before this module was added, and on other platforms, which have their own ways or none.
export const device = requireOptionalNativeModule<Device>('ErevosDevice');
