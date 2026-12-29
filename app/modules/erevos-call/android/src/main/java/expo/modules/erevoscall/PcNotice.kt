// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

// «Close it» on the notice that chats show on a computer (Notices.computer, lib/pc-session.ts):
// also from the lock screen. The app closes it, which takes the notice away; with no app left to
// ask, as after Android closed Erevos, nothing shows on the computer any more and only the notice
// goes.
class PcNotice : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val close = tell
    if (close != null) close() else Notices.clearComputer(context)
  }

  companion object {
    // How the app is told, while its call module lives (ErevosCallModule).
    @Volatile var tell: (() -> Unit)? = null

    fun pending(context: Context): PendingIntent =
      PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, PcNotice::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
      )
  }
}
