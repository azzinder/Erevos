// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

// What a push through the UnifiedPush app (PushApp) says, shown while no space is open in Erevos:
// it was closed by Android, or its space locked, or it was never started. As the web app's notices
// (pwa/sw.js), never which space, chat or sender: "New message", "3 new messages", a call that
// rings now ("Incoming call", "Open Erevos to answer"), or one that rang ("Missed call"). While a
// space is open, Erevos waits at its relay itself, and the push only wakes it to look, in the
// battery mode Sleep; the other spaces then say what came to them as they asked (lib/closed-
// notices.ts), or nothing.
//
// A push says its queue's stream, its round (which starts again each time the queue is emptied)
// and the round's totals so far: messages, sends that did not say what they carry, and calls that
// rang, and when it was sent (crates/erevos-relay/src/push.rs `payload`). Each stream's last round
// is kept (SEEN), so a push that comes late or twice adds only what it had not said; all of it goes
// when a space opens. A push of a round not seen yet that was sent before Erevos last opened was
// held back by the push service, and what it says was read then: it counts nothing.
object PushNotices {
  private const val SEEN = "erevos-unifiedpush-seen"
  private const val STREAMS = 64
  // A call rang this long before the push is still ringing, as far as can be told.
  private const val RINGS_FOR_S = 45L
  // How far the relay's clock may be from the phone's.
  private const val CLOCKS_S = 30L

  // The space open in Erevos locked, with the password asked (ErevosCallModule setLocked).
  @Volatile var locked = false

  // Erevos shows on the screen (ErevosCallModule's activity callbacks).
  @Volatile var inFront = false

  // Whether Erevos shows, or a space is open and Erevos waits at its relay itself: the service runs
  // for it, and it is not locked, nor only waiting since the phone turned on.
  private fun spaceOpen(): Boolean = inFront || (ReceiveService.forSpace() && !locked)

  /** A space opened: what the pushes said is read there, or will be. */
  fun opened(context: Context) {
    context.getSharedPreferences(SEEN, Context.MODE_PRIVATE).edit()
      .clear()
      .putLong("opened", System.currentTimeMillis() / 1000)
      .apply()
    Notices.clearPushed(context)
  }

  fun came(context: Context, said: ByteArray) {
    if (spaceOpen()) {
      // It waits at the relay itself; in the battery mode Sleep, it looks now.
      if (ReceiveService.looks()) runCatching { SleepWake.tell?.invoke() }
      return
    }
    // Version 1: flags, stream, round, three totals, and with the flag, when it was sent.
    if (said.size < 26 || said[0] != 1.toByte()) return
    val stream = said.copyOfRange(2, 10).joinToString("") { "%02x".format(it) }
    fun word(at: Int): Long = ((said[at].toLong() and 0xff) shl 24) or ((said[at + 1].toLong() and 0xff) shl 16) or
      ((said[at + 2].toLong() and 0xff) shl 8) or (said[at + 3].toLong() and 0xff)
    val round = word(10)
    val totals = longArrayOf(word(14), word(18), word(22))
    val sent = if (said.size >= 30 && (said[1].toInt() and 1) == 1) word(26) else null
    val now = System.currentTimeMillis() / 1000

    val prefs = context.getSharedPreferences(SEEN, Context.MODE_PRIVATE)
    val streams = runCatching { JSONObject(prefs.getString("streams", "{}")!!) }.getOrDefault(JSONObject())
    val kept = streams.optJSONArray(stream)
    val keptRound = kept?.optLong(0, -1) ?: -1
    val opened = prefs.getLong("opened", 0)
    val added = LongArray(3)
    if (keptRound == round && kept != null) {
      for (i in 0..2) added[i] = (totals[i] - kept.optLong(i + 1, 0)).coerceAtLeast(0)
    } else if (sent == null || sent + CLOCKS_S >= opened) {
      for (i in 0..2) added[i] = totals[i]
    }
    val next = JSONArray().put(round)
    for (i in 0..2) next.put(if (keptRound == round && kept != null) maxOf(totals[i], kept.optLong(i + 1, 0)) else totals[i])
    streams.remove(stream)
    streams.put(stream, next)
    // The oldest go first.
    while (streams.length() > STREAMS) streams.remove(streams.keys().next())
    val messages = prefs.getLong("messages", 0) + added[0] + added[1]
    val calls = prefs.getLong("calls", 0) + added[2]
    prefs.edit().putString("streams", streams.toString()).putLong("messages", messages).putLong("calls", calls).apply()

    if (added[2] > 0 && sent != null && now - sent <= RINGS_FOR_S) {
      Notices.pushedCall(context, ringing = true)
    } else if (added[0] + added[1] > 0) {
      Notices.pushedMessages(context, messages)
    } else if (added[2] > 0) {
      Notices.pushedCall(context, ringing = false)
    }
  }
}
