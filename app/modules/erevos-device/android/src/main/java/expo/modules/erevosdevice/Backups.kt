// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log

/**
 * A backup made by hand is done (app/backup.tsx): a notice says so, in words the app gives in its
 * language, as the backup can take minutes and the owner may have left the screen. On a locked
 * phone it says only that Erevos has a notice; tapped, it opens Erevos.
 *
 * While a backup is being made, another notice, a quiet one with a bar, shows how far it is
 * (lib/backup-notice.ts), and goes when it ends. Should Erevos stop meanwhile, it goes by itself a
 * few minutes later (PROGRESS_LASTS), as the app shows it again at least every minute while it goes.
 */
internal object Backups {
  private const val TAG = "ErevosDevice"
  private const val CHANNEL = "erevos-backups"
  private const val NOTICE = 7303
  private const val PROGRESS_CHANNEL = "erevos-backup-progress"
  private const val PROGRESS = 7304
  private const val PROGRESS_LASTS = 3 * 60_000L

  fun tell(context: Context, title: String, text: String, channel: String) {
    val notifications = context.getSystemService(NotificationManager::class.java) ?: return
    if (Build.VERSION.SDK_INT >= 26) {
      notifications.createNotificationChannel(NotificationChannel(CHANNEL, channel, NotificationManager.IMPORTANCE_DEFAULT))
    }
    val launch = Intent(Intent.ACTION_MAIN).setClassName(context.packageName, "${context.packageName}.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val tap = PendingIntent.getActivity(context, NOTICE, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context, CHANNEL) else @Suppress("DEPRECATION") Notification.Builder(context)
    val notice = builder
      .setSmallIcon(R.drawable.erevos_device_notice)
      .setContentTitle(title.take(200))
      .setContentText(text.take(500))
      .setStyle(Notification.BigTextStyle().bigText(text.take(500)))
      .setCategory(Notification.CATEGORY_STATUS)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setContentIntent(tap)
      .setAutoCancel(true)
      .build()
    try {
      notifications.notify(NOTICE, notice)
    } catch (_: SecurityException) {
      // Notifications are not allowed: the backup screen says it too.
      Log.i(TAG, "A backup notice was not allowed")
    }
  }

  /** How far the backup being made is: `text` in the app's words, `percent` on the bar, below 0 while not known. */
  fun progress(context: Context, title: String, text: String, percent: Int, channel: String) {
    val notifications = context.getSystemService(NotificationManager::class.java) ?: return
    if (Build.VERSION.SDK_INT >= 26) {
      notifications.createNotificationChannel(NotificationChannel(PROGRESS_CHANNEL, channel, NotificationManager.IMPORTANCE_LOW))
    }
    val launch = Intent(Intent.ACTION_MAIN).setClassName(context.packageName, "${context.packageName}.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val tap = PendingIntent.getActivity(context, PROGRESS, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context, PROGRESS_CHANNEL).setTimeoutAfter(PROGRESS_LASTS) else @Suppress("DEPRECATION") Notification.Builder(context)
    val notice = builder
      .setSmallIcon(R.drawable.erevos_device_notice)
      .setContentTitle(title.take(200))
      .setContentText(text.take(500))
      .setProgress(100, percent.coerceIn(0, 100), percent < 0)
      .setCategory(Notification.CATEGORY_PROGRESS)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(false)
      .setContentIntent(tap)
      .build()
    try {
      notifications.notify(PROGRESS, notice)
    } catch (_: SecurityException) {
      // Notifications are not allowed: the backup screen shows it too.
      Log.i(TAG, "A backup progress notice was not allowed")
    }
  }

  /** The backup ended: its progress notice goes. */
  fun progressEnded(context: Context) {
    context.getSystemService(NotificationManager::class.java)?.cancel(PROGRESS)
  }
}
