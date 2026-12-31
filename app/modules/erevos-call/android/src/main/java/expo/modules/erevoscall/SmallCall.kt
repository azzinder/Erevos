// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.app.Activity
import android.app.PictureInPictureParams
import android.content.pm.PackageManager
import android.os.Build
import android.util.Rational
import androidx.activity.ComponentActivity
import androidx.annotation.RequiresApi
import androidx.core.app.PictureInPictureModeChangedInfo
import androidx.core.util.Consumer

/**
 * A video call in a small window over other apps (Android's picture in picture, 8 and later): as
 * the owner leaves Erevos during one, the picture goes on in a corner (components/call-screen.tsx),
 * where the owner has it on (Settings, Calls). Only while asked for (`want`), so nothing else of
 * Erevos ever shows so: not a chat, and not a hidden chat's call.
 */
object SmallCall {
  /** Told as the small window opens and closes. */
  @Volatile var tell: ((Boolean) -> Unit)? = null

  private var wanted = false
  private var shape = Rational(9, 16)
  private var heard: Activity? = null
  private var small: Consumer<PictureInPictureModeChangedInfo>? = null

  fun can(activity: Activity?): Boolean =
    activity is ComponentActivity && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && activity.packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE)

  /** Whether leaving Erevos now makes it small, and the picture's own width and height. */
  fun want(activity: Activity?, on: Boolean, width: Int, height: Int) {
    if (activity !is ComponentActivity || !can(activity) || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    wanted = on
    // Android takes shapes from 1:2.39 to 2.39:1.
    if (width > 0 && height > 0) {
      val far = (width * 100 / height).coerceIn(45, 220)
      shape = Rational(far, 100)
    }
    if (on && heard !== activity) hear(activity)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) runCatching { activity.setPictureInPictureParams(params(on)) }
  }

  @RequiresApi(Build.VERSION_CODES.O)
  private fun params(auto: Boolean): PictureInPictureParams {
    val made = PictureInPictureParams.Builder().setAspectRatio(shape)
    // Android 12 and later: by itself, as the owner goes home with a swipe.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) made.setAutoEnterEnabled(auto).setSeamlessResizeEnabled(true)
    return made.build()
  }

  private fun hear(activity: ComponentActivity) {
    (heard as? ComponentActivity)?.let { old ->
      small?.let(old::removeOnPictureInPictureModeChangedListener)
    }
    val told = Consumer<PictureInPictureModeChangedInfo> { tell?.invoke(it.isInPictureInPictureMode) }
    activity.addOnPictureInPictureModeChangedListener(told)
    small = told
    heard = activity
  }

  // Before Android 12, as the owner leaves for another app.
  fun left(activity: Activity?): Boolean {
    if (!wanted || activity == null || Build.VERSION.SDK_INT >= Build.VERSION_CODES.S || Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !can(activity)) return false
    return runCatching { activity.enterPictureInPictureMode(params(true)) }.getOrDefault(false)
  }
}
