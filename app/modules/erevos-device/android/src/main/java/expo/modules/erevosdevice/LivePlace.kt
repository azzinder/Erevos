// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.Looper

// Live location (lib/live-place.ts): while the owner shares where the phone is with someone, this
// follows the phone's location, on every way it has at once, every `every` ms, and hands each place
// to the app (LivePlace.listener). Android lets an app that may use the location only while it is in
// use follow it in the background only from a service it started in the foreground, with a notice
// that says so: this one, which says only "You are sharing your location", never with whom, with
// Stop on it. Nothing is kept here: it ends with the share, with Stop, or when Erevos closes.
class LivePlaceService : Service() {
  private val listeners = mutableListOf<LocationListener>()

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent == null || intent.action == STOP) {
      if (intent?.action == STOP) LivePlace.said(mapOf("stopped" to true))
      stopSelf()
      return START_NOT_STICKY
    }
    val notice = notice(intent.getStringExtra(TITLE) ?: "", intent.getStringExtra(TEXT) ?: "", intent.getStringExtra(STOP_LABEL) ?: "")
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) startForeground(ID, notice, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
      else startForeground(ID, notice)
    } catch (e: RuntimeException) {
      // Not allowed now (no location permission, or started from the background).
      LivePlace.said(mapOf("error" to "permission"))
      stopSelf()
      return START_NOT_STICKY
    }
    follow(intent.getLongExtra(EVERY, 60_000L).coerceIn(5_000L, 600_000L))
    return START_NOT_STICKY
  }

  private fun follow(every: Long) {
    stopFollowing()
    val manager = getSystemService(LocationManager::class.java) ?: return
    val fine = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
    val on = { provider: String -> runCatching { manager.isProviderEnabled(provider) }.getOrDefault(false) }
    val providers = buildList {
      if (fine && on(LocationManager.GPS_PROVIDER)) add(LocationManager.GPS_PROVIDER)
      if (on(LocationManager.NETWORK_PROVIDER)) add(LocationManager.NETWORK_PROVIDER)
      if (Build.VERSION.SDK_INT >= 31 && manager.hasProvider(LocationManager.FUSED_PROVIDER) && on(LocationManager.FUSED_PROVIDER)) add(LocationManager.FUSED_PROVIDER)
    }
    if (providers.isEmpty()) {
      LivePlace.said(mapOf("error" to "off"))
      return
    }
    for (provider in providers) {
      val listener = object : LocationListener {
        override fun onLocationChanged(location: Location) = LivePlace.found(location)
        @Deprecated("Called on Android before 10 only.")
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
        override fun onProviderEnabled(provider: String) {}
        override fun onProviderDisabled(provider: String) {}
      }
      try {
        manager.requestLocationUpdates(provider, every, 0f, listener, Looper.getMainLooper())
        listeners += listener
      } catch (e: SecurityException) {
        // Taken away meanwhile: the other ways may still find it.
      } catch (e: IllegalArgumentException) {
        // Gone meanwhile.
      }
    }
    if (listeners.isEmpty()) LivePlace.said(mapOf("error" to "permission"))
  }

  private fun stopFollowing() {
    val manager = getSystemService(LocationManager::class.java)
    listeners.forEach { runCatching { manager?.removeUpdates(it) } }
    listeners.clear()
  }

  private fun notice(title: String, text: String, stopLabel: String): Notification {
    val notifications = getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= 26) {
      notifications?.createNotificationChannel(NotificationChannel(CHANNEL, title, NotificationManager.IMPORTANCE_LOW))
    }
    val launch = Intent(Intent.ACTION_MAIN).setClassName(packageName, "$packageName.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val tap = PendingIntent.getActivity(this, ID, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val stop = PendingIntent.getService(this, ID + 1, Intent(this, LivePlaceService::class.java).setAction(STOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL) else @Suppress("DEPRECATION") Notification.Builder(this)
    builder
      .setSmallIcon(android.R.drawable.ic_menu_mylocation)
      .setContentTitle(title)
      .setContentText(text)
      .setOngoing(true)
      .setCategory(Notification.CATEGORY_SERVICE)
      // Seen locked too: it says nothing of whom.
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .addAction(Notification.Action.Builder(null, stopLabel, stop).build())
    builder.setContentIntent(tap)
    return builder.build()
  }

  override fun onDestroy() {
    stopFollowing()
    super.onDestroy()
  }

  companion object {
    const val ID = 7307
    const val CHANNEL = "erevos-live-place"
    const val STOP = "expo.modules.erevosdevice.LIVE_PLACE_STOP"
    const val TITLE = "title"
    const val TEXT = "text"
    const val STOP_LABEL = "stop"
    const val EVERY = "every"
  }
}

/** Between the service and the module: what it found, said to the app while it listens. */
object LivePlace {
  @Volatile var listener: ((Map<String, Any>) -> Unit)? = null

  fun found(location: Location) {
    said(
      mapOf(
        "lat" to location.latitude,
        "lon" to location.longitude,
        "acc" to if (location.hasAccuracy()) location.accuracy.toDouble() else -1.0,
        "alt" to if (location.hasAltitude()) location.altitude else -100000.0,
        "at" to location.time.toDouble(),
      ),
    )
  }

  fun said(what: Map<String, Any>) {
    listener?.invoke(what)
  }

  fun start(context: Context, title: String, text: String, stopLabel: String, every: Long) {
    val intent = Intent(context, LivePlaceService::class.java)
      .putExtra(LivePlaceService.TITLE, title)
      .putExtra(LivePlaceService.TEXT, text)
      .putExtra(LivePlaceService.STOP_LABEL, stopLabel)
      .putExtra(LivePlaceService.EVERY, every)
    if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(intent) else context.startService(intent)
  }

  fun stop(context: Context) {
    context.stopService(Intent(context, LivePlaceService::class.java))
  }

  /**
   * An outing's notice (lib/live-run.ts): an SOS, someone lost or far, the end near, or an invite;
   * or an SOS that came in a contact's chat (lib/sos-alarm.ts).
   * `loud`: on a channel of its own that sounds as an alarm and vibrates, seen over other apps, so
   * it is heard with the phone in a pocket; otherwise as a message's. Locked, it shows only
   * `hidden`, never who or where. Each `id` is one notice, made new when said again.
   */
  fun alarm(context: Context, id: Int, title: String, text: String, hidden: String, loud: Boolean) {
    if (id !in 0 until ALARM_IDS) return
    val notifications = context.getSystemService(NotificationManager::class.java) ?: return
    if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
    val channel = if (loud) ALARM_CHANNEL else OUTING_CHANNEL
    // The alarms' channel keeps the name it was made with (sosAlarmChannel, as Erevos starts), the
    // one the SOS screen and the guide name: an outing's alarm does not rename it.
    if (!loud || Build.VERSION.SDK_INT < 26 || notifications.getNotificationChannel(channel) == null) makeChannel(notifications, channel, hidden, loud)
    val launch = Intent(Intent.ACTION_MAIN).setClassName(context.packageName, "${context.packageName}.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val tap = PendingIntent.getActivity(context, ALARM_ID + id, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    // While the screen is shown in a call (ScreenShare.kt): as on a locked phone, neither who nor where.
    val shown = ScreenShare.on
    fun builder() = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context, channel) else @Suppress("DEPRECATION") Notification.Builder(context)
    val public = builder().setSmallIcon(android.R.drawable.ic_dialog_alert).setContentTitle(hidden).build()
    val notice = builder()
      .setSmallIcon(android.R.drawable.ic_dialog_alert)
      .setContentTitle(if (shown) hidden else title)
      .setContentText(if (shown) null else text)
      .setStyle(if (shown) null else Notification.BigTextStyle().bigText(text))
      .setAutoCancel(true)
      .setCategory(if (loud) Notification.CATEGORY_ALARM else Notification.CATEGORY_MESSAGE)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setPublicVersion(public)
    if (Build.VERSION.SDK_INT < 26 && loud) {
      @Suppress("DEPRECATION")
      notice.setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL)
    }
    notice.setContentIntent(tap)
    runCatching { notifications.notify(ALARM_ID + id, notice.build()) }
  }

  // The notices' channel, made as it is first needed, or ahead (sosAlarmChannel). `loud`: the alarms'.
  private fun makeChannel(notifications: NotificationManager, channel: String, hidden: String, loud: Boolean) {
    if (Build.VERSION.SDK_INT < 26) return
    val made = NotificationChannel(channel, hidden, if (loud) NotificationManager.IMPORTANCE_HIGH else NotificationManager.IMPORTANCE_DEFAULT)
    if (loud) {
      val sound = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM)
        ?: android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_NOTIFICATION)
      made.setSound(sound, android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_ALARM).build())
      made.enableVibration(true)
      made.vibrationPattern = longArrayOf(0, 800, 300, 800, 300, 800)
      // Through Do Not Disturb, where the owner lets this channel through in Android's settings.
      made.setBypassDnd(true)
      // The channel from before, which did not go through it: Android keeps a channel's sound as first made.
      notifications.deleteNotificationChannel(OLD_ALARM_CHANNEL)
    }
    made.lockscreenVisibility = Notification.VISIBILITY_PRIVATE
    notifications.createNotificationChannel(made)
  }

  /** Makes the alarms' channel ahead, so the owner can let it through Do Not Disturb before any alarm comes. */
  fun sosAlarmChannel(context: Context, name: String) {
    val notifications = context.getSystemService(NotificationManager::class.java) ?: return
    makeChannel(notifications, ALARM_CHANNEL, name, true)
  }

  /** Takes away the outings' notices, as the space closes or the panic button wipes. */
  fun alarmsGone(context: Context) {
    val notifications = context.getSystemService(NotificationManager::class.java) ?: return
    for (id in 0 until ALARM_IDS) runCatching { notifications.cancel(ALARM_ID + id) }
  }

  // 7600 to 7855: clear of the birthday notice (7401) and the others.
  private const val ALARM_ID = 7600
  private const val ALARM_IDS = 256
  private const val ALARM_CHANNEL = "erevos-sos-alarm"
  private const val OLD_ALARM_CHANNEL = "erevos-outing-alarm"
  private const val OUTING_CHANNEL = "erevos-outing"
}
