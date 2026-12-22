// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.Activity
import android.content.Context
import android.os.Bundle
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

// In a file of its own, named as the class: Expo takes a Package only from a file whose name ends
// in Package.kt, and makes the class's name from the file's (FABLE! φ1).
//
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
    activity?.let {
      SecureScreens.made(it)
      // The keyboard is asked not to learn from Erevos, from its first text field on (PrivateKeyboard.kt).
      PrivateKeyboard.made(it)
    }
  }
}
