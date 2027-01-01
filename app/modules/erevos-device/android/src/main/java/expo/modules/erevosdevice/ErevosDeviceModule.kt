// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.Manifest
import android.app.Application
import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PersistableBundle
import android.os.SystemClock
import android.view.WindowInsets
import android.view.WindowManager
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.Locale

// What a chat asks of the phone itself and React Native does not give: the clipboard, for Copy in
// a message's menu, where the phone is, once, to send as a place, keeping Erevos's screen out of
// screenshots and the recent apps preview (lib/screen-privacy.ts), turning a photo shown on its own
// with the phone, and the reminders of Chat with myself (Reminders.kt). What is copied is marked sensitive, so Android's notice of a copy
// (Android 13 and later) does not show the words. Where
// the phone is comes from its own location, on every way it has at once (satellites, network,
// and Android's own mix of them); only when asked, and never followed after. Plain Android, no
// other library.
class ErevosDeviceModule : Module() {
  private val main = Handler(Looper.getMainLooper())

  private val context: Context?
    get() = appContext.reactContext

  override fun definition() = ModuleDefinition {
    Name("ErevosDevice")

    // Where the phone was found, once findPlace started looking: lat, lon, how near, metres (-1
    // when the phone does not say) and how long ago, seconds; or `error` "timeout" when nothing
    // came in time.
    Events("onPlace", "onLivePlace", "onNfcTouch", "onScreenRecording", "onScreenShare", "onHelp", "onInstall", "onShot", "onRead", "onCalendars")

    // Puts the text on the clipboard, on the main thread, as Android's clipboard wants. False when
    // there is no app context to reach it from.
    Function("copyText") { text: String ->
      val app = context?.applicationContext ?: return@Function false
      main.post {
        runCatching {
          val clip = ClipData.newPlainText("Erevos", text)
          clip.description.extras = PersistableBundle().apply {
            if (Build.VERSION.SDK_INT >= 33) putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true)
            else putBoolean("android.content.extra.IS_SENSITIVE", true)
          }
          app.getSystemService(ClipboardManager::class.java)?.setPrimaryClip(clip)
        }
      }
      true
    }

    // Takes back what copyText put on the clipboard, if it is still what is there (the clip's label
    // says so; another app's copy is left alone). Android lets an app touch the clipboard only
    // while it is in front, and shows it an empty one otherwise: lib/clipboard.ts asks only then.
    Function("clearCopied") {
      val clipboard = context?.applicationContext?.getSystemService(ClipboardManager::class.java) ?: return@Function false
      try {
        val label = clipboard.primaryClipDescription?.label?.toString()
        if (!clipboard.hasPrimaryClip() || label != "Erevos") return@Function true
        main.post {
          runCatching {
            if (Build.VERSION.SDK_INT >= 28) clipboard.clearPrimaryClip()
            else clipboard.setPrimaryClip(ClipData.newPlainText("", ""))
          }
        }
        true
      } catch (_: Exception) {
        false
      }
    }

    // Keeps Erevos's windows out of screenshots, screen recordings and the recent apps preview
    // while `on` (FLAG_SECURE): the one showing now and every activity made or brought to the
    // front after it, a call's screen too (SecureScreens.kt). False when no activity is showing.
    Function("setSecure") { on: Boolean ->
      val activity = appContext.currentActivity ?: return@Function false
      SecureScreens.ask(on, activity)
    }

    // Whether the screen is being recorded, while a call goes on (ScreenRecording.kt, Android 15 and
    // later): told as onScreenRecording, at once and at each change, until screenRecordingStop. False
    // where Android cannot tell, or with no screen showing.
    Function("screenRecordingWatch") {
      ScreenRecording.watch(appContext.currentActivity)
    }

    Function("screenRecordingStop") {
      ScreenRecording.stop()
    }

    // Whether this phone tells of screenshots (Shots.kt, Android 14 and later), and told of each as
    // onShot from shotWatch until shotStop.
    Function("shotCan") { Shots.can }

    Function("shotWatch") { Shots.watch(appContext.currentActivity) }

    Function("shotStop") { Shots.stop() }

    // A message read aloud with a voice that is on the phone (ReadAloud.kt): how it goes is told as onRead.
    Function("readAloud") { text: String, language: String ->
      val app = context ?: return@Function false
      ReadAloud.read(app, text, language) { what -> sendEvent("onRead", mapOf("what" to what)) }
      true
    }

    Function("readStop") { ReadAloud.stop() }

    // Where a voice is put on the phone, when none there speaks a message's language.
    Function("readVoices") { context?.let { ReadAloud.voices(it) } ?: false }

    // The phone's calendars, read only (PhoneCalendars.kt): which there are, their events' times, and
    // told as onCalendars when something of them changed, from calendarsWatch until calendarsStop.
    AsyncFunction("calendars") {
      PhoneCalendars.list(context ?: throw IllegalStateException("no context"))
    }

    AsyncFunction("calendarTimes") { ids: List<String>, from: Double, to: Double ->
      PhoneCalendars.times(context ?: throw IllegalStateException("no context"), ids, from.toLong(), to.toLong())
    }

    Function("calendarsWatch") {
      val app = context
      if (app == null || !PhoneCalendars.allowed(app)) false
      else {
        PhoneCalendars.watch(app) { sendEvent("onCalendars", emptyMap<String, Any>()) }
        true
      }
    }

    Function("calendarsStop") { PhoneCalendars.stop() }

    // The screen shown in a call (ScreenShare.kt, lib/screen-share.ts). Before Android asks the owner:
    // the channel of its notice, named `channel`, and what stops it, told as onScreenShare. False with no app context.
    Function("screenSharePrepare") { channel: String ->
      val app = context ?: return@Function false
      runCatching { ScreenShare.prepare(app, channel) }.isSuccess
    }

    // It is shown: its notice in the app's words, with Stop and the way back to the call.
    Function("screenShareNotice") { title: String, text: String, stop: String, back: String ->
      context?.let { ScreenShare.notice(it, title, text, stop, back) }
      Unit
    }

    // It is shown no more: the notice, the arrow and the service go.
    Function("screenShareStop") {
      context?.let { ScreenShare.stop(it) }
      Unit
    }

    // Whether the phone is locked, or its screen off.
    Function("screenLocked") {
      context?.let { ScreenShare.locked(it) } ?: false
    }

    // Whether Erevos may show over other apps, for the arrow; and Android's screen that lets it.
    Function("arrowAllowed") {
      context?.let { ScreenShare.arrowAllowed(it) } ?: false
    }

    Function("askArrow") {
      context?.let { ScreenShare.askArrow(it) } ?: false
    }

    // The arrow there on the screen, 0 to 1 across and down, for a moment, with `name` beside it ('' for none).
    Function("arrowAt") { x: Double, y: Double, name: String ->
      context?.let { ScreenShare.point(it, x, y, name) }
      Unit
    }

    // Erevos Help (Help.kt, lib/help.ts): whether it is there and may tap; its own screen; the question
    // of the one who helps over the app in front; and the help itself, told as onHelp.
    Function("helpState") {
      context?.let { Help.state(it) } ?: "none"
    }

    Function("helpOpen") {
      context?.let { Help.open(it) } ?: false
    }

    Function("helpAsks") { who: String ->
      context?.let { Help.asks(it, who) }
      Unit
    }

    Function("helpAsksNoMore") {
      Help.asksNoMore()
      Unit
    }

    Function("helpBegin") { who: String, ms: Double ->
      context?.let { Help.begin(it, who, ms) } ?: false
    }

    Function("helpAct") { kind: String, x: Double, y: Double, toX: Double, toY: Double, ms: Int, text: String ->
      Help.act(kind, x, y, toX, toY, ms, text)
      Unit
    }

    Function("helpEnd") {
      Help.end()
      Unit
    }

    // The apps that read the screen (Readers.kt, lib/screen-readers.ts), and Erevos kept from them.
    Function("screenReaders") { context?.let { Readers.list(it) } ?: emptyList<Map<String, Any>>() }
    Function("openReaders") { context?.let { Readers.open(it) } ?: false }
    Function("shutReadersCan") { android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.UPSIDE_DOWN_CAKE }
    Function("shutReaders") { on: Boolean -> SecureScreens.setShut(context, on) }

    // Screenshots set to Always (lib/screen-privacy.ts): kept on the phone, so a screen that opens
    // before the app's code runs, as the phone's call screen does, is kept out too.
    Function("setSecureAlways") { on: Boolean ->
      SecureScreens.setAlways(context, on)
      true
    }

    // The curtain over a space with a password lock (Curtain.kt, lib/curtain.ts): the phone covers
    // the space's screens as they go out of sight, and keeps them covered when they come back after
    // the lock's time, until the app's password screen is drawn; the lock button covers them at once.
    // `after` in ms, under 0 for no longer; `ground` the look's ground colour, as Android has colours.
    OnCreate {
      Curtain.register(context?.applicationContext as? Application)
      SecureScreens.register(context?.applicationContext as? Application)
      Installs.register(context?.applicationContext as? Application)
      LivePlace.listener = { what -> sendEvent("onLivePlace", what) }
      NfcTouch.listener = { what -> sendEvent("onNfcTouch", what) }
      ScreenShare.listener = { why -> sendEvent("onScreenShare", mapOf("why" to why)) }
      Help.listener = { how -> sendEvent("onHelp", how) }
      Installs.listener = { why -> sendEvent("onInstall", mapOf("why" to why)) }
      Shots.listener = { sendEvent("onShot", emptyMap<String, Any>()) }
      ScreenRecording.listener = { recorded -> sendEvent("onScreenRecording", mapOf("recorded" to recorded)) }
    }

    OnDestroy {
      LivePlace.listener = null
      NfcTouch.listener = null
      NfcTouch.stop()
      Shots.listener = null
      Shots.stop()
      ReadAloud.stop()
      PhoneCalendars.stop()
      ScreenRecording.listener = null
      ScreenRecording.stop()
      ScreenShare.listener = null
      Help.listener = null
      Installs.listener = null
      Help.end()
      context?.applicationContext?.let { ScreenShare.stop(it) }
      context?.applicationContext?.let { LivePlace.stop(it) }
    }

    // Live location (LivePlace.kt): follows where the phone is every `every` ms, with the notice
    // that says so (`title`, `text`, Stop as `stop`), until stopLivePlace or Stop. Each place comes
    // as onLivePlace. False when Erevos may not use the location.
    Function("startLivePlace") { title: String, text: String, stop: String, every: Double ->
      val app = context?.applicationContext ?: return@Function false
      val fine = app.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
      val coarse = app.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
      if (!fine && !coarse) return@Function false
      runCatching { LivePlace.start(app, title, text, stop, every.toLong()) }.isSuccess
    }

    Function("stopLivePlace") {
      context?.applicationContext?.let { LivePlace.stop(it) }
    }

    // An outing's notice (LivePlace.alarm): `id` 0 to 255, `loud` as an alarm, `hidden` all a locked screen shows.
    Function("outingAlarm") { id: Double, title: String, text: String, hidden: String, loud: Boolean ->
      context?.applicationContext?.let { LivePlace.alarm(it, id.toInt().coerceIn(0, 255), title, text, hidden, loud) }
    }

    // The alarms' channel made ahead (LivePlace.sosAlarmChannel), so it can be let through Do Not Disturb.
    Function("sosAlarmChannel") { name: String ->
      context?.applicationContext?.let { LivePlace.sosAlarmChannel(it, name) }
    }

    Function("outingAlarmsGone") {
      context?.applicationContext?.let { LivePlace.alarmsGone(it) }
    }

    Function("curtainArm") { after: Double, ground: Double ->
      Curtain.arm(appContext.currentActivity, after.toLong(), ground.toLong().toInt())
    }

    Function("curtainLower") {
      Curtain.lower(appContext.currentActivity)
    }

    // At once, or with `onScreen` once a screen that is not a space's is drawn under it.
    Function("curtainLift") { onScreen: Boolean ->
      Curtain.lift(onScreen)
    }

    // What happened as the screens last came back, once: how long Erevos was away, ms, on the clock
    // nobody can set, and whether the cover stayed. Null when they were not out of sight since.
    Function("curtainBack") {
      Curtain.takeBack()
    }

    Function("curtainDown") {
      Curtain.isDown()
    }

    // Whether Android shows the keyboard over Erevos's window now, read from the window's own insets
    // on the main thread: what components/keyboard.tsx checks a keyboard height against, as the
    // keyboard library can keep one that went with no animation. Null when no activity is showing,
    // or on Android before 11, which cannot say.
    AsyncFunction("keyboardShown") {
      val activity = appContext.currentActivity ?: return@AsyncFunction null
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return@AsyncFunction null
      activity.window?.decorView?.rootWindowInsets?.isVisible(WindowInsets.Type.ime())
    }.runOnQueue(Queues.MAIN)

    // The folder automatic backups go to (Folders.kt), off the screen's thread: its files with
    // their names and sizes in one look (null where it cannot be read), a file written into it, and
    // files deleted.
    AsyncFunction("folderFiles") { folder: String ->
      val app = context?.applicationContext ?: return@AsyncFunction null
      Folders.files(app, folder)
    }

    AsyncFunction("folderWrite") { folder: String, name: String, bytes: ByteArray ->
      val app = context?.applicationContext ?: throw IllegalStateException("No app context.")
      Folders.write(app, folder, name, bytes)
    }

    AsyncFunction("folderDelete") { uris: List<String> ->
      val app = context?.applicationContext ?: return@AsyncFunction 0
      Folders.delete(app, uris)
    }

    // Each file's size and SHA-256, read through off the screen's thread: a backup's parts, checked (Folders.kt).
    AsyncFunction("folderSha256") { uris: List<String> ->
      val app = context?.applicationContext ?: throw IllegalStateException("No app context.")
      Folders.sha256(app, uris)
    }

    // How much room Erevos takes, by the kind of its files (AppSpace.kt).
    AsyncFunction("appSpace") {
      val app = context?.applicationContext ?: return@AsyncFunction null
      AppSpace.measure(app)
    }

    // The chunks of photos and files by file, the names of the files the sealed values may be in,
    // and deleting the files no place names (AppSpace.kt, lib/leftovers.ts).
    AsyncFunction("chunkFiles") {
      val app = context?.applicationContext ?: return@AsyncFunction null
      AppSpace.chunkFiles(app)
    }

    AsyncFunction("storeNames") {
      val app = context?.applicationContext ?: return@AsyncFunction null
      AppSpace.storeNames(app)
    }

    AsyncFunction("deleteChunkFiles") { ids: List<String> ->
      val app = context?.applicationContext ?: return@AsyncFunction 0.0
      AppSpace.deleteChunkFiles(app, ids)
    }

    // The phone's own clock that the owner cannot set (lock/tries.ts): how long since it started, in
    // ms, sleep included, and which start that is, so a wait for wrong passwords ends only when that
    // long has really passed, whatever the date and time are moved to. The start is Android's count
    // of starts; a phone that does not keep one gives the time it started, in ten-minute steps, so
    // moving the clock looks like a new start there, and the wait starts again from its beginning.
    // An invite or a contact link given by touching phones (NfcShare.kt): answered from now, until
    // nfcStop. False when it cannot be (too long, or no context).
    Function("nfcShare") { uri: String ->
      NfcShare.share(uri)
    }

    Function("nfcStop") {
      NfcShare.stop()
    }

    // Whether this phone can give a link by NFC: "on", "off" (NFC off in Android's settings) or "none".
    Function("nfcState") {
      val app = context ?: return@Function "none"
      NfcShare.state(app)
    }

    // Touch phones (#216, NfcTouch.kt): holds `text` for the other phone and takes turns as a card
    // and as a reader, telling onNfcTouch what came and that it gave its own. False when it cannot.
    Function("nfcTouchStart") { text: String ->
      val activity = appContext.currentActivity ?: return@Function false
      NfcTouch.start(activity, text)
    }

    Function("nfcTouchStop") {
      NfcTouch.stop()
    }

    // Opens Android's NFC settings, to turn it on.
    Function("nfcSettings") {
      val app = context ?: return@Function false
      NfcTouch.openSettings(app)
    }

    Function("clock") {
      val up = SystemClock.elapsedRealtime()
      val count = context?.applicationContext?.let {
        runCatching { android.provider.Settings.Global.getInt(it.contentResolver, android.provider.Settings.Global.BOOT_COUNT, -1) }.getOrDefault(-1)
      } ?: -1
      val boot = if (count >= 0) "count:$count" else "time:${(System.currentTimeMillis() - up) / 600_000}"
      mapOf("up" to up.toDouble(), "boot" to boot)
    }

    // While `on`, the screen turns with the phone even with its auto-rotate off, as a photo shown on
    // its own does (components/attachment.tsx); off, it follows the phone's setting again. False when
    // no activity is showing.
    Function("turnWithPhone") { on: Boolean ->
      val activity = appContext.currentActivity ?: return@Function false
      activity.runOnUiThread {
        activity.requestedOrientation =
          if (on) ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR else ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
      }
      true
    }

    // A reminder of Chat with myself for `at` (milliseconds), told by Android with Erevos closed
    // (Reminders.kt), in place of one with this id. False when too many wait or there is no app.
    Function("remind") { id: String, at: Double ->
      val app = context?.applicationContext ?: return@Function false
      Reminders.remind(app, id, at.toLong())
    }

    // Forgets a reminder that has not come.
    Function("forgetReminder") { id: String ->
      val app = context?.applicationContext ?: return@Function Unit
      Reminders.forget(app, id)
    }

    // Reminders seen in their chat: the notice no longer tells of them, and goes once it tells of none.
    Function("seenReminders") { ids: List<String> ->
      val app = context?.applicationContext ?: return@Function Unit
      Reminders.seen(app, ids)
    }

    // A new Erevos, named `name`, is out (Updates.kt): a notice says so.
    Function("tellUpdate") { name: String ->
      val app = context?.applicationContext ?: return@Function Unit
      Updates.tell(app, name)
    }

    // Moving to another edition (Move.kt): this app's package, where its move's files go, and
    // the move of another edition on the phone, signed as this one, read and taken.
    Function("packageName") {
      context?.applicationContext?.packageName ?: ""
    }

    Function("moveOutDir") {
      val app = context?.applicationContext ?: return@Function null
      Move.outDir(app).also { it.mkdirs() }.absolutePath
    }

    Function("moveClear") {
      val app = context?.applicationContext ?: return@Function false
      Move.clear(app)
    }

    Function("appInstalled") { pkg: String ->
      val app = context?.applicationContext ?: return@Function false
      Move.installed(app, pkg)
    }

    // Opens another edition (the one moved to), never any other app.
    Function("openApp") { pkg: String ->
      val app = context?.applicationContext ?: return@Function false
      Move.open(app, pkg)
    }

    AsyncFunction("moveSources") {
      val app = context?.applicationContext ?: return@AsyncFunction emptyList<Map<String, String>>()
      Move.sources(app)
    }

    AsyncFunction("moveCopy") { pkg: String, name: String, path: String ->
      val app = context?.applicationContext ?: throw IllegalStateException("No app")
      Move.copy(app, pkg, name, path).toDouble()
    }

    AsyncFunction("moveDone") { pkg: String ->
      val app = context?.applicationContext ?: return@AsyncFunction false
      Move.done(app, pkg)
    }

    // A backup made by hand is done (Backups.kt): a notice says so, in the app's words.
    Function("tellBackup") { title: String, text: String, channel: String ->
      val app = context?.applicationContext ?: return@Function Unit
      Backups.tell(app, title, text, channel)
    }

    // A backup is being made (Backups.kt): a quiet notice with a bar shows how far it is, until it ends.
    Function("showBackupProgress") { title: String, text: String, percent: Int, channel: String ->
      val app = context?.applicationContext ?: return@Function Unit
      Backups.progress(app, title, text, percent, channel)
    }

    Function("endBackupProgress") {
      val app = context?.applicationContext ?: return@Function Unit
      Backups.progressEnded(app)
    }

    // The panic button (Panic.kt): its settings, the panic app that asked to be the one, and the
    // wipe itself, after which Android stops Erevos.
    Function("panicState") {
      val app = context?.applicationContext ?: return@Function null
      Panic.state(app)
    }

    Function("setPanic") { on: Boolean, backups: Boolean, folder: String ->
      val app = context?.applicationContext ?: return@Function Unit
      Panic.set(app, on, backups, folder)
    }

    Function("allowPanicApp") { pkg: String ->
      val app = context?.applicationContext ?: return@Function false
      Panic.allow(app, pkg)
    }

    Function("refusePanicApp") {
      val app = context?.applicationContext ?: return@Function Unit
      Panic.refuse(app)
    }

    Function("forgetPanicApp") {
      val app = context?.applicationContext ?: return@Function Unit
      Panic.forget(app)
    }

    Function("renewPanicApp") {
      val app = context?.applicationContext ?: return@Function false
      Panic.renew(app)
    }

    // The keys in the phone's keystore go now, and a waiting move's password, ahead of a wipe that follows (Panic.keysGone).
    Function("panicKeys") {
      val app = context?.applicationContext ?: return@Function false
      Panic.keysGone(app)
    }

    Function("seenPanicRefused") {
      val app = context?.applicationContext ?: return@Function Unit
      Panic.seenRefused(app)
    }

    Function("wipeNow") {
      val app = context?.applicationContext ?: return@Function false
      Panic.wipe(app, appContext.currentActivity)
      true
    }

    // The apps Erevos tells as it wipes (Panic.kt), as Fasouli: those on the phone, and choosing one.
    Function("panicResponders") {
      val app = context?.applicationContext ?: return@Function emptyList<Map<String, Any>>()
      Panic.responders(app)
    }

    Function("tellPanicApp") { pkg: String, on: Boolean ->
      val activity = appContext.currentActivity ?: return@Function false
      Panic.tell(activity, pkg, on)
    }

    // Erevos to a phone nearby with no internet (NearbyApk.kt): giving this one over the Wi-Fi or
    // hotspot, and, in Updates, taking one. Each runs on a thread of its own, as reading the
    // package and the download take long and would hold every other module's calls.
    AsyncFunction("giveAppStart") { words: Map<String, String>, promise: Promise ->
      val app = context?.applicationContext ?: return@AsyncFunction promise.resolve(mapOf("error" to "network"))
      Thread {
        try {
          promise.resolve(NearbyApk.start(app, words))
        } catch (e: Exception) {
          promise.reject("ERR_GIVE_APP", e.message ?: "", e)
        }
      }.start()
    }

    Function("giveAppStop") {
      NearbyApk.stop()
    }

    Function("giveAppState") {
      NearbyApk.state()
    }

    AsyncFunction("takeNearbyApp") { host: String, port: Int, token: String, sha256: String, promise: Promise ->
      val app = context?.applicationContext ?: return@AsyncFunction promise.resolve(mapOf("error" to "network"))
      Thread {
        try {
          promise.resolve(NearbyApk.receive(app, host, port, token, sha256))
        } catch (e: Exception) {
          promise.reject("ERR_TAKE_APP", e.message ?: "", e)
        }
      }.start()
    }

    // Whether a package Erevos downloaded is `pkg` signed as this Erevos is: null, or why not (lib/help-apk.ts).
    AsyncFunction("packageTrouble") { path: String, pkg: String ->
      context?.let { NearbyApk.signedAsThis(it, path, pkg) ?: "" } ?: "not-apk"
    }

    // Gives Android a package to install by a session of Erevos's own (Installs.kt, #290): true once
    // Android asks the owner, false when it does not, and its installer's screen opens instead
    // (lib/android-installer.ts). On a thread of its own, as it reads the whole package.
    AsyncFunction("installPackage") { path: String, promise: Promise ->
      val app = context?.applicationContext ?: return@AsyncFunction promise.resolve(false)
      Thread { Installs.begin(app, File(path)) { asked -> promise.resolve(asked) } }.start()
    }

    Function("nearbyAppProgress") {
      NearbyApk.progress()
    }

    Function("cancelNearbyApp") {
      NearbyApk.cancelReceiving()
    }

    // A photo cut, drawn on and covered before it goes, and the faces in it (PhotoMarks.kt).
    AsyncFunction("markPhoto") { uri: String, marks: String ->
      context?.applicationContext?.let { PhotoMarks.draw(it, uri, marks) }
    }

    // What is around the owner blurred in a video call (AroundBlur.kt): the effect's name, for the
    // camera's track to take, and whether it blurs now.
    Function("aroundReady") {
      AroundBlur.ready()
      AroundBlur.NAME
    }

    Function("aroundBlur") { on: Boolean -> AroundBlur.on = on }

    // A paper in a photo (PaperPage.kt): its corners, and the page between them drawn straight.
    AsyncFunction("paperCorners") { uri: String ->
      context?.applicationContext?.let { PaperPage.corners(it, uri) }
    }

    AsyncFunction("paperPage") { uri: String, corners: List<Double>, w: Int, h: Int, look: String ->
      context?.applicationContext?.let { PaperPage.draw(it, uri, corners, w, h, look) }
    }

    AsyncFunction("findFaces") { uri: String ->
      context?.applicationContext?.let { PhotoMarks.faces(it, uri) }
    }

    // A voice message as Ogg/Opus (Voice.kt), on Android 10 and later: starting it (the file's uri,
    // or null where it cannot, and lib/audio.ts records AAC with expo-audio instead), how loud it
    // is as it goes, and stopping it (the finished file's uri, or null).
    AsyncFunction("voiceStart") { talk: Boolean ->
      val app = context?.applicationContext ?: return@AsyncFunction null
      Voice.start(app, talk)
    }

    Function("voiceLevel") {
      Voice.level()
    }

    // Stopped for a moment, or on again, in the same recording.
    Function("voicePause") { paused: Boolean ->
      Voice.pause(paused)
    }

    AsyncFunction("voiceStop") {
      Voice.stop()
    }

    // A voice message's voice changed (lib/voice-change.ts): the sound of a recording as samples,
    // and samples made a recording again.
    AsyncFunction("voiceSamples") { uri: String -> Voice.samples(uri) }

    AsyncFunction("voiceOpus") { pcm: ByteArray, rate: Int ->
      val app = context?.applicationContext ?: return@AsyncFunction null
      Voice.opus(app, pcm, rate)
    }

    // The names of languages in the app's language, to choose the one spoken (lib/speech-language.ts).
    // Serbo-Croatian's names, in Latin letters, are Croatian's in Java's tables.
    Function("languageNames") { codes: List<String>, into: String ->
      val locale = Locale.forLanguageTag(if (into == "sh") "hr" else into)
      codes.map { Locale.forLanguageTag(it).getDisplayLanguage(locale) }
    }

    // Starts looking for where the phone is, once: what it finds comes as onPlace. Says "" when it
    // started, "permission" when Erevos may not use the location, "off" when the phone's location
    // is off, "approximate" when Erevos may use only the approximate location and the phone has no
    // way on to find that (on many phones without Google, only the satellites find it).
    Function("findPlace") {
      val app = context?.applicationContext ?: return@Function "off"
      val manager = app.getSystemService(LocationManager::class.java) ?: return@Function "off"
      val fine = app.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
      val coarse = app.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
      if (!fine && !coarse) return@Function "permission"
      val on = { provider: String -> runCatching { manager.isProviderEnabled(provider) }.getOrDefault(false) }
      // Every way the phone has, at once: the satellites alone find nothing indoors, and the
      // network alone is off on many phones without Google.
      val providers = buildList {
        if (fine && on(LocationManager.GPS_PROVIDER)) add(LocationManager.GPS_PROVIDER)
        if (on(LocationManager.NETWORK_PROVIDER)) add(LocationManager.NETWORK_PROVIDER)
        if (Build.VERSION.SDK_INT >= 31 && manager.hasProvider(LocationManager.FUSED_PROVIDER) && on(LocationManager.FUSED_PROVIDER)) {
          add(LocationManager.FUSED_PROVIDER)
        }
      }
      if (providers.isEmpty()) {
        val locationOn = if (Build.VERSION.SDK_INT >= 28) manager.isLocationEnabled else on(LocationManager.GPS_PROVIDER)
        return@Function if (!fine && locationOn) "approximate" else "off"
      }
      val look = Look(manager)
      main.post {
        looking?.end(null, quiet = true)
        looking = look
        look.start(providers)
      }
      ""
    }

    // Stops looking for where the phone is, with nothing said: the owner closed the sheet.
    Function("stopPlace") {
      main.post { looking?.end(null, quiet = true) }
    }
  }

  // The look going on, if any; touched on the main thread only.
  private var looking: Look? = null

  // One look, on every way at once, on the main thread: a place found a moment ago, or the first
  // found near enough, or the nearest found in the few seconds after the first, or, with none in
  // time, the last the phone found in the minutes before, said with its age.
  private inner class Look(private val manager: LocationManager) {
    private var done = false
    private var best: Location? = null
    private val listeners = mutableListOf<LocationListener>()
    private val giveUp = Runnable { end(best ?: lastFound(STALE_NANOS)) }
    private val enough = Runnable { end(best) }

    fun start(providers: List<String>) {
      val recent = lastFound(FRESH_NANOS)
      if (recent != null && near(recent)) {
        end(recent)
        return
      }
      for (provider in providers) {
        val listener = object : LocationListener {
          override fun onLocationChanged(location: Location) = found(location)
          @Deprecated("Called on Android before 10 only.")
          override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
          override fun onProviderEnabled(provider: String) {}
          override fun onProviderDisabled(provider: String) {}
        }
        try {
          manager.requestLocationUpdates(provider, 0L, 0f, listener, Looper.getMainLooper())
          listeners += listener
        } catch (e: SecurityException) {
          // Taken away since findPlace looked: the other ways may still find it.
        } catch (e: IllegalArgumentException) {
          // Gone since findPlace looked.
        }
      }
      if (listeners.isEmpty()) {
        end(recent ?: lastFound(STALE_NANOS))
        return
      }
      main.postDelayed(giveUp, WAIT_MS)
      if (recent != null) found(recent)
    }

    // A place found: one near enough ends the look; the first rough one waits a little for a nearer.
    private fun found(location: Location) {
      if (done) return
      val first = best == null
      if (first || metres(location) < metres(best!!)) best = location
      if (near(location)) end(location)
      else if (first) main.postDelayed(enough, BETTER_MS)
    }

    // Ends the look: lets go of every way, and says what it found, unless stopped.
    fun end(location: Location?, quiet: Boolean = false) {
      if (done) return
      done = true
      main.removeCallbacks(giveUp)
      main.removeCallbacks(enough)
      listeners.forEach { runCatching { manager.removeUpdates(it) } }
      listeners.clear()
      if (looking === this) looking = null
      if (quiet) return
      val age = if (location == null) 0L else (SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos) / 1_000_000_000L
      sendEvent(
        "onPlace",
        if (location == null) mapOf("error" to "timeout")
        else mapOf(
          "lat" to location.latitude,
          "lon" to location.longitude,
          "acc" to if (location.hasAccuracy()) location.accuracy.toDouble() else -1.0,
          "age" to age.coerceAtLeast(0L).toDouble(),
        ),
      )
    }

    // The nearest place any way found in the last `within` nanoseconds, or none.
    private fun lastFound(within: Long): Location? {
      val now = SystemClock.elapsedRealtimeNanos()
      return manager.allProviders
        .mapNotNull { runCatching { manager.getLastKnownLocation(it) }.getOrNull() }
        .filter { now - it.elapsedRealtimeNanos in 0 until within }
        .minByOrNull { metres(it) }
    }
  }

  private fun metres(location: Location): Float = if (location.hasAccuracy()) location.accuracy else Float.MAX_VALUE

  private fun near(location: Location): Boolean = location.hasAccuracy() && location.accuracy <= NEAR_METRES

  companion object {
    // How long one look waits for a place; how long, after a rough one, for a nearer; how old a
    // place the phone found may be to be taken at once, and, when nothing came, at all.
    private const val WAIT_MS = 60_000L
    private const val BETTER_MS = 10_000L
    private const val FRESH_NANOS = 120_000_000_000L
    private const val STALE_NANOS = 600_000_000_000L
    // A place this near (metres) ends the look.
    private const val NEAR_METRES = 50f
  }
}
