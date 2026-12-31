// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.Manifest
import android.content.ContentUris
import android.content.Context
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.CalendarContract.Calendars
import android.provider.CalendarContract.Instances

// The phone's own calendars, Google's, Samsung's and any other an app keeps there, for the Agenda
// (lib/other-calendars.ts): read, never written, as Erevos asks Android only for READ_CALENDAR. Of
// an event come its title, place, time and repeat; its guests, notes and links are not asked for.
internal object PhoneCalendars {
  private var observer: ContentObserver? = null
  private var watched: Context? = null
  /** The most times of events given at once. */
  private const val MOST = 5000

  fun allowed(context: Context) = context.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED

  /** The calendars there are: each one's id, name, account and colour, and whether the phone's own calendar app shows it. */
  fun list(context: Context): List<Map<String, Any>> {
    val out = mutableListOf<Map<String, Any>>()
    val asked = arrayOf(Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.ACCOUNT_NAME, Calendars.CALENDAR_COLOR, Calendars.VISIBLE)
    val rows = context.contentResolver.query(Calendars.CONTENT_URI, asked, null, null, null) ?: throw IllegalStateException("no answer")
    rows.use {
      while (it.moveToNext()) {
        out.add(
          mapOf(
            "id" to it.getLong(0).toString(),
            "name" to (it.getString(1) ?: ""),
            "account" to (it.getString(2) ?: ""),
            "color" to String.format("#%06x", it.getInt(3) and 0xffffff),
            "shown" to (it.getInt(4) == 1),
          ),
        )
      }
    }
    return out
  }

  /**
   * The times of the events of the calendars `ids` from `from` until `to` (ms), repeats worked out by
   * Android. `series`: the event it is, or is a changed time of; `was`: the time that changed one had.
   * No answer from Android throws, so it is never taken for a calendar with nothing in it.
   */
  fun times(context: Context, ids: List<String>, from: Long, to: Long): List<Map<String, Any?>> {
    val known = ids.mapNotNull { it.toLongOrNull() }
    if (known.isEmpty()) return emptyList()
    val uri = Instances.CONTENT_URI.buildUpon().also {
      ContentUris.appendId(it, from)
      ContentUris.appendId(it, to)
    }.build()
    val asked = arrayOf(
      Instances.EVENT_ID, Instances.CALENDAR_ID, Instances.TITLE, Instances.EVENT_LOCATION, Instances.BEGIN, Instances.END,
      Instances.ALL_DAY, Instances.RRULE, Instances.ORIGINAL_ID, Instances.ORIGINAL_INSTANCE_TIME, Instances.STATUS,
    )
    val where = "${Instances.CALENDAR_ID} IN (${known.joinToString(",")})"
    val out = mutableListOf<Map<String, Any?>>()
    val rows = context.contentResolver.query(uri, asked, where, null, "${Instances.BEGIN} ASC") ?: throw IllegalStateException("no answer")
    rows.use {
      while (it.moveToNext() && out.size < MOST) {
        if (!it.isNull(10) && it.getInt(10) == Instances.STATUS_CANCELED) continue
        val changed = !it.isNull(8)
        out.add(
          mapOf(
            "series" to (if (changed) it.getLong(8) else it.getLong(0)).toString(),
            "calendar" to it.getLong(1).toString(),
            "title" to (it.getString(2) ?: ""),
            "place" to (it.getString(3) ?: ""),
            "begin" to it.getLong(4).toDouble(),
            "end" to it.getLong(5).toDouble(),
            "allDay" to (it.getInt(6) == 1),
            "rule" to it.getString(7),
            "was" to (if (changed && !it.isNull(9)) it.getLong(9).toDouble() else null),
          ),
        )
      }
    }
    return out
  }

  /** Tells `changed` when something of the phone's calendars changed, some while after the last change, until stopped. */
  fun watch(context: Context, changed: () -> Unit) {
    stop()
    val app = context.applicationContext
    val main = Handler(Looper.getMainLooper())
    val tell = Runnable { changed() }
    val seen = object : ContentObserver(main) {
      override fun onChange(self: Boolean) {
        main.removeCallbacks(tell)
        main.postDelayed(tell, 800)
      }
    }
    app.contentResolver.registerContentObserver(android.provider.CalendarContract.CONTENT_URI, true, seen)
    observer = seen
    watched = app
  }

  fun stop() {
    observer?.let { watched?.contentResolver?.unregisterContentObserver(it) }
    observer = null
    watched = null
  }
}
