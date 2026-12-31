// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.Activity
import android.app.Application
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import java.io.File
import java.util.Collections
import java.util.WeakHashMap

/**
 * A package Erevos downloaded and checked, given to Android to install by a session of Erevos's own
 * (lib/android-installer.ts, #290). Handed to Android's installer screen instead, as any file is,
 * that screen turns "Full screen notifications" off for it each time, and from Android 15 also when
 * the owner had turned it on: after every update a call no longer showed over the lock screen. A
 * session leaves that switch as it is. Android asks the owner before it installs, all the same.
 *
 * Only from Android 14, which has that switch: before it, and wherever this cannot start, the
 * installer's screen opens as it did. That screen ended with Open; a session ends with nothing, so
 * the new version says with a notice that it is in.
 *
 * Android lets an app open nothing while it is out of sight, and says nothing of it: so when the
 * owner left Erevos while the package was still on its way to Android, the question waits here and
 * shows as they come back (#293).
 */
internal object Installs : Application.ActivityLifecycleCallbacks {
  private const val TAG = "ErevosDevice"
  private const val CHANNEL = "erevos-updates"
  // The same as "Erevos is out" (Updates.kt), whose place it takes.
  private const val NOTICE = 7302
  // How long Android has to ask, once it has the package. Android 17 may first check who made it.
  private const val ASK_WITHIN = 60_000L
  // How long after it was begun an update is still told as in.
  private const val TOLD_WITHIN = 60 * 60_000L
  const val ACTION = "app.erevos.device.INSTALL"

  /** Told why an install the owner was asked about did not happen: "no" when they said no. */
  @Volatile var listener: ((String) -> Unit)? = null

  private class Waiting(val session: Int, val asked: (Boolean) -> Unit) {
    var told = false
    /** Android's question, come while Erevos was out of sight. */
    var question: Intent? = null
    /** Its time to ask ran out while Erevos was out of sight: it has it again once Erevos is back. */
    var late = false
  }

  private val main = Handler(Looper.getMainLooper())
  private var waiting: Waiting? = null

  // Erevos's screens in sight, and whether all of them went out of it. All on the main thread.
  private val inSight: MutableSet<Activity> = Collections.newSetFromMap(WeakHashMap())
  private var away = false
  private var registered = false

  /** From now on follows whether Erevos is in sight. An install begins with a tap, so it is until seen to go. */
  fun register(app: Application?) {
    if (app == null || registered) return
    registered = true
    app.registerActivityLifecycleCallbacks(this)
  }

  override fun onActivityResumed(activity: Activity) {
    inSight.add(activity)
    away = false
    val now = waiting ?: return
    val question = now.question
    if (question != null) {
      now.question = null
      show(activity.applicationContext, now, question)
    } else if (now.late) {
      now.late = false
      watch(activity.applicationContext, now)
    }
  }

  override fun onActivityStopped(activity: Activity) {
    inSight.remove(activity)
    away = inSight.isEmpty()
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}
  override fun onActivityStarted(activity: Activity) {}
  override fun onActivityPaused(activity: Activity) {}
  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
  override fun onActivityDestroyed(activity: Activity) {}

  private fun prefs(context: Context): SharedPreferences = context.applicationContext.getSharedPreferences("erevos-installs", Context.MODE_PRIVATE)

  /**
   * Gives Android the package at `apk`. `asked` is told once, on the main thread: true when Android
   * shows its question, false when it does not and nothing is left of it, so another way may be
   * taken. Neither while Erevos is out of sight, where neither could show. Reads and writes the
   * whole package: not on the main thread.
   */
  fun begin(context: Context, apk: File, asked: (Boolean) -> Unit) {
    val app = context.applicationContext
    val say = { shown: Boolean -> main.post { asked(shown) }; Unit }
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE || !apk.isFile) return say(false)
    val installer = app.packageManager.packageInstaller
    var id = -1
    try {
      // One left from before, by a second tap or by Erevos stopped on the way, holds a whole copy.
      installer.mySessions.forEach { left -> runCatching { installer.abandonSession(left.sessionId) } }
      val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
      params.setInstallReason(PackageManager.INSTALL_REASON_USER)
      params.setSize(apk.length())
      id = installer.createSession(params)
      val now = Waiting(id, asked)
      installer.openSession(id).use { session ->
        session.openWrite("erevos.apk", 0, apk.length()).use { out ->
          apk.inputStream().use { it.copyTo(out, 1 shl 20) }
          session.fsync(out)
        }
        main.post { waiting = now }
        prefs(app).edit().putLong("began", System.currentTimeMillis()).putLong("from", build(app)).commit()
        // Android fills in how it goes, so it must be changeable: it names the receiver itself.
        val answer = Intent(ACTION).setComponent(ComponentName(app, InstallReceiver::class.java))
        session.commit(PendingIntent.getBroadcast(app, id, answer, PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT).intentSender)
      }
      watch(app, now)
    } catch (e: Exception) {
      Log.w(TAG, "An install could not begin", e)
      if (id >= 0) runCatching { installer.abandonSession(id) }
      main.post { if (waiting?.session == id) waiting = null }
      prefs(app).edit().clear().commit()
      say(false)
    }
  }

  // Android has ASK_WITHIN to ask, and then it is taken as silent: only while Erevos is in sight.
  private fun watch(context: Context, now: Waiting) {
    main.postDelayed({
      if (waiting !== now || now.told || now.question != null) return@postDelayed
      if (away) {
        now.late = true
        return@postDelayed
      }
      Log.w(TAG, "Android did not ask about an install")
      forget(context)
      runCatching { context.packageManager.packageInstaller.abandonSession(now.session) }
      now.told = true
      now.asked(false)
    }, ASK_WITHIN)
  }

  // Shows Android's question. On the main thread, with Erevos in sight.
  private fun show(context: Context, now: Waiting, question: Intent?) {
    val shown = question != null && runCatching {
      // In a task of its own, not in Erevos's, which the update closes (#221).
      context.startActivity(question.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }.isSuccess
    if (now.told) return
    now.told = true
    if (shown) {
      // However long the question waited, the new version still says that it is in (updated).
      prefs(context).edit().putLong("began", System.currentTimeMillis()).apply()
    } else {
      forget(context)
      runCatching { context.packageManager.packageInstaller.abandonSession(now.session) }
    }
    now.asked(shown)
  }

  private fun forget(context: Context) {
    waiting = null
    prefs(context).edit().clear().apply()
  }

  /** How the install goes, from Android (InstallReceiver), on the main thread. */
  @Suppress("DEPRECATION")
  fun answered(context: Context, intent: Intent) {
    val now = waiting ?: return
    if (intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1) != now.session) return
    val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
    if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
      val question = intent.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)
      if (away && question != null) now.question = question else show(context, now, question)
      return
    }
    forget(context)
    // Another app, as another edition of Erevos: this one goes on. An update of this one ends it here.
    if (status == PackageInstaller.STATUS_SUCCESS) {
      if (!now.told) now.asked(true)
      now.told = true
      return
    }
    Log.w(TAG, "An install did not happen: $status")
    if (!now.told) {
      now.told = true
      now.asked(false)
    } else {
      listener?.invoke(if (status == PackageInstaller.STATUS_FAILURE_ABORTED) "no" else reason(status))
    }
  }

  // Short words of Android's own for a log or a person who helps, not a sentence.
  private fun reason(status: Int): String = when (status) {
    PackageInstaller.STATUS_FAILURE_STORAGE -> "storage"
    PackageInstaller.STATUS_FAILURE_BLOCKED -> "blocked"
    PackageInstaller.STATUS_FAILURE_CONFLICT -> "conflict"
    PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> "incompatible"
    PackageInstaller.STATUS_FAILURE_INVALID -> "invalid"
    else -> "$status"
  }

  private fun build(context: Context): Long = context.packageManager.getPackageInfo(context.packageName, 0).let {
    if (Build.VERSION.SDK_INT >= 28) it.longVersionCode else @Suppress("DEPRECATION") it.versionCode.toLong()
  }

  /** In the new version, as it took the old one's place: a notice that opens it, once, if the update began here. */
  fun updated(context: Context) {
    val kept = prefs(context)
    val began = kept.getLong("began", 0)
    val from = kept.getLong("from", 0)
    if (began == 0L) return
    kept.edit().clear().commit()
    if (System.currentTimeMillis() - began !in 0..TOLD_WITHIN || build(context) <= from) return
    // With the calculator in place of Erevos's icon, nothing on the phone says Erevos by itself.
    val front = ComponentName(context.packageName, "${context.packageName}.ErevosFront")
    if (runCatching { context.packageManager.getComponentEnabledSetting(front) }.getOrNull() == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) return
    val notifications = context.getSystemService(NotificationManager::class.java) ?: return
    if (Build.VERSION.SDK_INT < 26) return
    notifications.createNotificationChannel(NotificationChannel(CHANNEL, Words.say(context, "New versions", "Νέες εκδόσεις"), NotificationManager.IMPORTANCE_DEFAULT))
    val name = context.applicationInfo.loadLabel(context.packageManager).toString()
    val version = context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: ""
    val open = Intent(Intent.ACTION_MAIN).setClassName(context.packageName, "${context.packageName}.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val notice = Notification.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.erevos_device_notice)
      .setContentTitle(Words.say(context, "{0} was updated to {1}", "Το {0} ενημερώθηκε στην {1}", name, version))
      .setContentText(Words.say(context, "Tap to open it", "Πάτα για να το ανοίξεις"))
      .setCategory(Notification.CATEGORY_STATUS)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setContentIntent(PendingIntent.getActivity(context, NOTICE + 1, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
      .setAutoCancel(true)
      .build()
    try {
      notifications.notify(NOTICE, notice)
    } catch (_: SecurityException) {
      Log.i(TAG, "The notice of an update was not allowed")
    }
  }
}

/**
 * Android's word on an install Erevos began, and that this Erevos took an older one's place. Not
 * exported: Android sends the first as Erevos itself. What it carries is started as an activity, so
 * no other app may reach it.
 */
class InstallReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Installs.ACTION -> Installs.answered(context.applicationContext, intent)
      Intent.ACTION_MY_PACKAGE_REPLACED -> runCatching { Installs.updated(context.applicationContext) }
    }
  }
}
