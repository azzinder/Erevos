// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock

// The nets that start the watcher (WatchService) again, as ntfy keeps its own going: an alarm about
// every 15 minutes while it has something to wait on, and one a few seconds after Erevos was swiped
// away from the recent apps or the watcher was closed, as some phones then close all of Erevos.
// Each finds the watcher running, or nothing to wait on, and does nothing; else starts it. In the
// watcher's own process (AndroidManifest.xml), so a watcher found running there is the one: while
// the app holds it, that process runs too.
class WatchAlarm : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (WatchService.running || !Watch.has(context)) return
    val start = Intent(context, WatchService::class.java).setAction(WatchService.RESTART)
    runCatching {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(start) else context.startService(start)
    }
  }

  companion object {
    private const val EVERY_MS = 15 * 60_000L
    private const val SOON_MS = 5_000L

    private fun pending(context: Context, code: Int): PendingIntent =
      PendingIntent.getBroadcast(
        context.applicationContext,
        code,
        Intent(context.applicationContext, WatchAlarm::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
      )

    private fun alarms(context: Context) = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    /** About every 15 minutes, while the watcher has something to wait on. */
    fun every(context: Context) {
      runCatching {
        alarms(context).setInexactRepeating(
          AlarmManager.ELAPSED_REALTIME_WAKEUP,
          SystemClock.elapsedRealtime() + EVERY_MS,
          EVERY_MS,
          pending(context, 1),
        )
      }
    }

    /** Once, in a few seconds: Erevos was swiped away, or the watcher closed while it waited. */
    fun soon(context: Context) {
      runCatching {
        alarms(context).setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + SOON_MS, pending(context, 2))
      }
    }

    /** Nothing to wait on any more. */
    fun cancel(context: Context) {
      runCatching {
        alarms(context).cancel(pending(context, 1))
        alarms(context).cancel(pending(context, 2))
      }
    }
  }
}
