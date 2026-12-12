// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.Activity
import android.app.Application
import android.content.Context
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.WindowManager
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener
import java.util.WeakHashMap

// The app's own activity as it is made, before the app's code runs and before anything is drawn
// (FABLE! ν3): with Screenshots set to Always, the password screen is kept out from its first
// moment at a cold start, not only once the app's code has read the setting.
class ErevosDevicePackage : Package {
  override fun createReactActivityLifecycleListeners(activityContext: Context?): List<ReactActivityLifecycleListener> {
    return listOf(FirstScreen)
  }
}

private object FirstScreen : ReactActivityLifecycleListener {
  override fun onCreate(activity: Activity?, savedInstanceState: Bundle?) {
    activity?.let { SecureScreens.made(it) }
  }
}

// Screens kept out of screenshots, screen recordings and the recent apps preview (FLAG_SECURE,
// lib/screen-privacy.ts), in every window of Erevos, not only the one the app's screens show in.
//
// The app says when its screens must be kept out (setSecure): a hidden chat, a locked space, or
// Always in Screenshots. Before this only the activity in front then took the flag, so a screen
// that opened later in an activity of its own (a call over Matrix, ElementCallActivity; the
// phone's own call screen, CallActivity; the panic screen) showed in screenshots and in the recent
// apps while the chat under it did not. Now every activity of Erevos takes the flag as it is made
// and as it comes to the front, while either asks for it:
//
// - `asked`, what the app asks now, gone with the app;
// - `always`, Screenshots set to Always, kept on the phone (PREFS, ALWAYS), so an activity that
//   starts before the app's code runs (the phone's call screen, for a call that rings with Erevos
//   closed) is kept out too. It says only that this phone keeps Erevos out of screenshots: the
//   setting is the phone's, the same in every space.
//
// Everything here runs on the main thread, but `asked` and `always`, which the app's thread sets.
internal object SecureScreens : Application.ActivityLifecycleCallbacks {
  /** Where `always` is kept; CallActivity reads it by these names too (it has no link to this module). */
  const val PREFS = "erevos-secure-screens"
  const val ALWAYS = "always"

  private val main = Handler(Looper.getMainLooper())
  private var registered = false
  private val live = WeakHashMap<Activity, Boolean>()

  @Volatile private var asked = false
  @Volatile private var always: Boolean? = null

  fun register(app: Application?) {
    if (app == null || registered) return
    registered = true
    always = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(ALWAYS, false)
    app.registerActivityLifecycleCallbacks(this)
  }

  /** The app's own activity was made: it is known from now on, with the others after it, and takes the flag if Always is kept. */
  fun made(activity: Activity) {
    register(activity.application)
    live[activity] = true
    apply(activity)
  }

  /** What the app asks now. False when there is nothing to keep it on yet (no activity was made). */
  fun ask(on: Boolean, current: Activity?): Boolean {
    asked = on
    main.post { applyAll(current) }
    return registered || current != null
  }

  /** Screenshots set to Always, or no longer: kept, and said to every activity now. */
  fun setAlways(context: Context?, on: Boolean) {
    always = on
    context?.applicationContext?.getSharedPreferences(PREFS, Context.MODE_PRIVATE)?.edit()?.putBoolean(ALWAYS, on)?.apply()
    main.post { applyAll(null) }
  }

  private fun wanted(): Boolean = asked || always == true

  private fun applyAll(current: Activity?) {
    current?.let { live[it] = true }
    for (activity in live.keys.toList()) apply(activity)
  }

  private fun apply(activity: Activity) {
    if (activity.isFinishing || activity.isDestroyed) return
    val window = activity.window ?: return
    if (wanted()) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
  }

  // Taken as it is made, before its first drawing, and again as it comes to the front, in case
  // what is asked changed while it was behind.
  override fun onActivityPreCreated(activity: Activity, savedInstanceState: Bundle?) {
    live[activity] = true
    apply(activity)
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
    live[activity] = true
    apply(activity)
  }

  override fun onActivityResumed(activity: Activity) = apply(activity)

  override fun onActivityDestroyed(activity: Activity) {
    live.remove(activity)
  }

  override fun onActivityStarted(activity: Activity) {}
  override fun onActivityPaused(activity: Activity) {}
  override fun onActivityStopped(activity: Activity) {}
  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
}
