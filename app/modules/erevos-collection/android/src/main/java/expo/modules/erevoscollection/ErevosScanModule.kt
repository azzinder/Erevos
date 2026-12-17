// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.wifi.WifiNetworkSuggestion
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Erevos's own QR scanner (ScanView.kt, components/qr-scan.tsx, #233): its view, with the light by
// the lens as a prop, and what it reads as events. In every edition, Erevos Lite too: a contact is
// paired by a QR code there as well.
//
// joinWifi (#239): a Wi-Fi read from a code (WIFI:…) handed to Android's own «Add networks» screen,
// which asks the owner and keeps it as any Wi-Fi they add; Erevos keeps nothing of it and needs no
// permission for it. From Android 11; before, and for WEP, which a suggestion cannot carry, the
// owner adds it in the phone's Wi-Fi settings.
class ErevosScanModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ErevosScan")

    // "asked": Android's screen is open; "old": before Android 11; "wep": not this way; "bad": the
    // name or password is not one Android takes; "none": no screen of Erevos to open it from;
    // "missing": the phone has no such screen of its own.
    AsyncFunction("joinWifi") { ssid: String, password: String, kind: String, hidden: Boolean ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return@AsyncFunction "old"
      if (kind == "WEP") return@AsyncFunction "wep"
      val activity = appContext.currentActivity ?: return@AsyncFunction "none"
      val network = try {
        val made = WifiNetworkSuggestion.Builder().setSsid(ssid)
        when (kind) {
          "SAE" -> made.setWpa3Passphrase(password)
          "WPA" -> made.setWpa2Passphrase(password)
        }
        if (hidden) made.setIsHiddenSsid(true)
        made.build()
      } catch (_: IllegalArgumentException) {
        return@AsyncFunction "bad"
      }
      val intent = Intent(Settings.ACTION_WIFI_ADD_NETWORKS)
        .putParcelableArrayListExtra(Settings.EXTRA_WIFI_NETWORK_LIST, arrayListOf(network))
      try {
        activity.startActivity(intent)
      } catch (_: ActivityNotFoundException) {
        return@AsyncFunction "missing"
      }
      "asked"
    }

    View(ScanView::class) {
      Events("onReady", "onFail", "onCode")

      Prop("torch") { view: ScanView, value: Boolean -> view.torch = value }

      OnViewDestroys { view: ScanView -> view.release() }
    }
  }
}
