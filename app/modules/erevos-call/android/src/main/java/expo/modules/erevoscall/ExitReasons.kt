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

  /** The latest closing that was not ordinary, of the last few Android kept; null for none, or before Android 11. */
  fun last(context: Context): Map<String, Any>? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return null
    val activity = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
    val exits = runCatching { activity.getHistoricalProcessExitReasons(context.packageName, 0, 16) }.getOrNull() ?: return null
    val exit = exits.firstOrNull { it.reason !in ordinary } ?: return null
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

  /** The reason in a few words, English or Greek as the notices are, for the notice; '' for none. */
  fun short(context: Context, since: Long): String {
    val exit = last(context) ?: return ""
    if ((exit["at"] as Double) < since) return ""
    return when (exit["reason"] as Int) {
      ApplicationExitInfo.REASON_LOW_MEMORY -> Notices.say(context, "The phone was short of memory.", "Το κινητό είχε λίγη μνήμη.")
      ApplicationExitInfo.REASON_CRASH, ApplicationExitInfo.REASON_CRASH_NATIVE -> Notices.say(context, "Erevos crashed.", "Το Erevos κόλλησε και έκλεισε.")
      ApplicationExitInfo.REASON_ANR -> Notices.say(context, "Erevos stopped answering.", "Το Erevos σταμάτησε να αποκρίνεται.")
      ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> Notices.say(context, "Android found it used too much.", "Το Android βρήκε ότι κατανάλωνε πολλά.")
      ApplicationExitInfo.REASON_FREEZER -> Notices.say(context, "Android froze it.", "Το Android το πάγωσε.")
      else -> ""
    }
  }
}
