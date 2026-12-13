// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscore

import android.app.Application
import android.content.Context
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package

// In a file of its own, named as the class: Expo takes a Package only from a file whose name ends
// in Package.kt.
//
// As the app itself is made, before any of its code connects anywhere: where its traffic goes is
// decided here (ErevosVpn), so that with "Never without the VPN" nothing leaves the direct way
// even before the app is unlocked.
class ErevosCorePackage : Package {
  override fun createApplicationLifecycleListeners(context: Context?): List<ApplicationLifecycleListener> {
    return listOf(AtStart)
  }
}

private object AtStart : ApplicationLifecycleListener {
  override fun onCreate(application: Application?) {
    application?.let { runCatching { ErevosVpn.install(it) } }
  }
}
