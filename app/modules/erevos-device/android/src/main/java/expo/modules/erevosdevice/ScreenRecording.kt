// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.Activity
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.WindowManager
import java.util.function.Consumer

// Whether Erevos's screen is being recorded now, while a call goes on (lib/screen-recording.ts):
// Android 15 and later tell an app, which says it wants to know (DETECT_SCREEN_RECORDING, given as
// installed, asked of no one), when its windows show in a recording of the screen, and when they no
// longer do. The call tells the other side, whose screen says so.
//
// Watched on the activity showing as the call asks, until it no longer does: one at a time. Older
// Android tells nothing, and then nothing is said.
internal object ScreenRecording {
  private val main = Handler(Looper.getMainLooper())
  private var watched: Activity? = null
  private var callback: Consumer<Int>? = null

  /** Told true or false as the screen's recording starts or ends; set by the module. */
  @Volatile var listener: ((Boolean) -> Unit)? = null

  /** Whether this Android can tell. */
  val can: Boolean
    get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM

  /** Starts watching `activity`, and says at once whether it is recorded now. False when it cannot. */
  fun watch(activity: Activity?): Boolean {
    if (!can || activity == null) return false
    main.post {
      stopNow()
      runCatching {
        val each = Consumer<Int> { state -> listener?.invoke(state == WindowManager.SCREEN_RECORDING_STATE_VISIBLE) }
        val now = activity.windowManager.addScreenRecordingCallback(activity.mainExecutor, each)
        watched = activity
        callback = each
        listener?.invoke(now == WindowManager.SCREEN_RECORDING_STATE_VISIBLE)
      }
    }
    return true
  }

  fun stop() {
    main.post { stopNow() }
  }

  private fun stopNow() {
    val activity = watched
    val each = callback
    watched = null
    callback = null
    if (activity != null && each != null && can) runCatching { activity.windowManager.removeScreenRecordingCallback(each) }
  }
}
