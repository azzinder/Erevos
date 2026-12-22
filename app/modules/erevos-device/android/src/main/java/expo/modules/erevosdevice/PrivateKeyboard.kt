// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.Activity
import android.app.Application
import android.content.Context
import android.os.Bundle
import android.view.ViewTreeObserver
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import java.util.WeakHashMap

// The phone's keyboard is asked not to learn from what is typed in Erevos
// (IME_FLAG_NO_PERSONALIZED_LEARNING), in every text field of every screen of Erevos: names and
// words of a chat, of a hidden chat, of a note or of a search (which is also how hidden chats open)
// otherwise went into the keyboard's own dictionary, often kept in its maker's cloud, and came up
// as suggestions in another app (12-21 AI-assisted security review). It is a request: Gboard and
// most keyboards keep to it, but nothing makes a keyboard do so. The keyboard still suggests words
// it knows already.
//
// The app's text fields are made by its own code, one by one, with no place to set this for all.
// So each activity's window tells here when the focus moves: a text field that takes the focus gets
// the flag then, before the keyboard reads the field's options, and the keyboard is told to read
// them again should it have read them first. The flag is set again at every focus, since a field
// whose Return key changes has its options written anew.
//
// Everything here runs on the main thread.
internal object PrivateKeyboard : Application.ActivityLifecycleCallbacks {
  private var registered = false
  private val watched = WeakHashMap<Activity, ViewTreeObserver.OnGlobalFocusChangeListener>()

  /** The app's own activity was made: it is watched from now on, and every activity after it. */
  fun made(activity: Activity) {
    if (!registered) {
      registered = true
      activity.application?.registerActivityLifecycleCallbacks(this)
    }
    watch(activity)
  }

  private fun watch(activity: Activity) {
    if (watched.containsKey(activity)) return
    val decor = activity.window?.decorView ?: return
    val listener = ViewTreeObserver.OnGlobalFocusChangeListener { _, focused ->
      val field = focused as? EditText ?: return@OnGlobalFocusChangeListener
      val options = field.imeOptions
      if (options and EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING != 0) return@OnGlobalFocusChangeListener
      field.imeOptions = options or EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING
      // Read again by the keyboard, should it have taken the field's options before this.
      (field.context.getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager)?.restartInput(field)
    }
    decor.viewTreeObserver.addOnGlobalFocusChangeListener(listener)
    watched[activity] = listener
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = watch(activity)

  // Its window is surely there by now, should it not have been as the activity was made.
  override fun onActivityResumed(activity: Activity) = watch(activity)

  override fun onActivityDestroyed(activity: Activity) {
    val listener = watched.remove(activity) ?: return
    val observer = activity.window?.decorView?.viewTreeObserver ?: return
    if (observer.isAlive) observer.removeOnGlobalFocusChangeListener(listener)
  }

  override fun onActivityStarted(activity: Activity) {}
  override fun onActivityPaused(activity: Activity) {}
  override fun onActivityStopped(activity: Activity) {}
  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
}
