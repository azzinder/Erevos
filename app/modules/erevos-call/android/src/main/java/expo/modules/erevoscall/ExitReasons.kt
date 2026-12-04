// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build

// Why Android last closed Erevos when it was not asked to (#108), as Android 11 and later keep it
// (ActivityManager.getHistoricalProcessExitReasons): shown under the background settings, and in
// short in the notice that says it was closed. Nothing of it leaves the phone.
object ExitReasons {
  // Closings that are not a fault: Erevos stopped itself, the owner did, or it was updated.
  private val ordinary = setOf(
    ApplicationExitInfo.REASON_EXIT_SELF,
    ApplicationExitInfo.REASON_USER_REQUESTED,
    ApplicationExitInfo.REASON_USER_STOPPED,
    ApplicationExitInfo.REASON_PACKAGE_UPDATED,
    ApplicationExitInfo.REASON_PACKAGE_STATE_CHANGE,
    ApplicationExitInfo.REASON_PERMISSION_CHANGE,
  )

  // When this Erevos's data began (#108): Android keeps the closings through a clear of the data,
  // so one from before it, a panic's say, would tell that Erevos ran before. Written the first time
  // it is asked for, as the receiving starts and as the settings read it.
  private const val PREFS = "erevos-exits"

  fun since(context: Context): Long {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    prefs.getLong("since", 0L).let { if (it > 0L) return it }
    val now = System.currentTimeMillis()
    prefs.edit().putLong("since", now).apply()
    return now
  }

  // The closings Android kept since this data began, newest first; none before Android 11.
  private fun kept(context: Context): List<ApplicationExitInfo> {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return emptyList()
    val start = since(context)
    val activity = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
    val exits = runCatching { activity.getHistoricalProcessExitReasons(context.packageName, 0, 16) }.getOrNull() ?: return emptyList()
    return exits.filter { it.timestamp >= start }
  }

  /** The latest closing that was not ordinary, of the last few Android kept since this data began; null for none, or before Android 11. */
  fun last(context: Context): Map<String, Any>? {
    val exit = kept(context).firstOrNull { it.reason !in ordinary } ?: return null
    return mapOf(
      "reason" to exit.reason,
      "status" to exit.status,
      "importance" to exit.importance,
      "description" to (exit.description ?: ""),
      "at" to exit.timestamp.toDouble(),
      "pss" to exit.pss.toDouble(),
      "rss" to exit.rss.toDouble(),
    )
  }

  /** The reason for the closing just now, in a few words, English or Greek as the notices are: of
   *  the newest closing only, none when that one was ordinary or older than `since`; '' for none. */
  fun short(context: Context, since: Long): String {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return ""
    val exit = kept(context).firstOrNull() ?: return ""
    if (exit.timestamp < since || exit.reason in ordinary) return ""
    return when (exit.reason) {
      ApplicationExitInfo.REASON_LOW_MEMORY -> Notices.say(context, "The phone was short of memory.", "Το κινητό είχε λίγη μνήμη.")
      ApplicationExitInfo.REASON_CRASH, ApplicationExitInfo.REASON_CRASH_NATIVE -> Notices.say(context, "Erevos crashed.", "Το Erevos κόλλησε και έκλεισε.")
      ApplicationExitInfo.REASON_ANR -> Notices.say(context, "Erevos stopped answering.", "Το Erevos σταμάτησε να αποκρίνεται.")
      ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> Notices.say(context, "Android found it used too much.", "Το Android βρήκε ότι κατανάλωνε πολλά.")
      ApplicationExitInfo.REASON_FREEZER -> Notices.say(context, "Android froze it.", "Το Android το πάγωσε.")
      else -> ""
    }
  }
}
