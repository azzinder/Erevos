// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.Activity
import android.os.Build
import android.os.Handler
import android.os.Looper

// Whether a screenshot of Erevos's screen was taken just now (lib/shot-told.ts): Android 14 and later
// tell an app that says it wants to know (DETECT_SCREEN_CAPTURE, given as installed, asked of no
// one), of screenshots its owner takes with the phone's buttons. Not of a recording, not of one taken
// by a computer on a cable or another app, and never what is in it.
//
// Watched on the activity showing, while a chat that tells of screenshots is on the screen.
internal object Shots {
  private val main = Handler(Looper.getMainLooper())
  private var watched: Activity? = null
  private var callback: Activity.ScreenCaptureCallback? = null

  /** Told as a screenshot is taken; set by the module. */
  @Volatile var listener: (() -> Unit)? = null

  val can: Boolean
    get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE

  fun watch(activity: Activity?): Boolean {
    if (!can || activity == null) return false
    main.post {
      stopNow()
      runCatching {
        val each = Activity.ScreenCaptureCallback { listener?.invoke() }
        activity.registerScreenCaptureCallback(activity.mainExecutor, each)
        watched = activity
        callback = each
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
    if (activity != null && each != null && can) runCatching { activity.unregisterScreenCaptureCallback(each) }
  }
}
