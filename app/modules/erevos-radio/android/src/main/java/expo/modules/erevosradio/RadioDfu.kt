// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosradio

import android.app.Activity
import android.content.Context
import android.net.Uri
import android.os.Build
import java.io.File
import no.nordicsemi.android.dfu.DfuBaseService
import no.nordicsemi.android.dfu.DfuProgressListenerAdapter
import no.nordicsemi.android.dfu.DfuServiceInitiator
import no.nordicsemi.android.dfu.DfuServiceListenerHelper

// A Meshtastic radio's firmware, made new over Bluetooth (lib/firmware.ts): only a Heltec T114
// (nRF52840), whose Meshtastic firmware has the Adafruit bootloader's DFU service, with a package
// Erevos checked against the SHA-256 its server lists. Nordic's DFU library sends it: the radio
// jumps to its bootloader, which comes up under the next Bluetooth address, and takes the package.
// What happens is said to the app (RadioDfu.listener): how far, done, or why it failed.

/** The service Nordic's library runs the update in, with its own notice while it goes. */
class ErevosDfuService : DfuBaseService() {
  @Suppress("UNCHECKED_CAST")
  override fun getNotificationTarget(): Class<out Activity>? {
    val name = packageManager.getLaunchIntentForPackage(packageName)?.component?.className ?: return null
    return runCatching { Class.forName(name) as Class<out Activity> }.getOrNull()
  }

  override fun isDebug(): Boolean = false
}

object RadioDfu {
  @Volatile var listener: ((Map<String, Any>) -> Unit)? = null
  private var registered: DfuProgressListenerAdapter? = null

  fun start(context: Context, address: String, zip: String, name: String): Boolean {
    val file = File(zip)
    if (!file.exists()) return false
    if (Build.VERSION.SDK_INT >= 26) DfuServiceInitiator.createDfuNotificationChannel(context)
    val adapter = object : DfuProgressListenerAdapter() {
      override fun onDeviceConnecting(deviceAddress: String) = said("state" to "connecting")
      override fun onDfuProcessStarting(deviceAddress: String) = said("state" to "starting")
      override fun onEnablingDfuMode(deviceAddress: String) = said("state" to "bootloader")
      override fun onProgressChanged(deviceAddress: String, percent: Int, speed: Float, avgSpeed: Float, currentPart: Int, partsTotal: Int) =
        said("state" to "sending", "percent" to percent)
      override fun onFirmwareValidating(deviceAddress: String) = said("state" to "checking")
      override fun onDfuCompleted(deviceAddress: String) {
        said("state" to "done")
        stop(context)
      }
      override fun onDfuAborted(deviceAddress: String) {
        said("state" to "failed", "error" to "aborted")
        stop(context)
      }
      override fun onError(deviceAddress: String, error: Int, errorType: Int, message: String?) {
        said("state" to "failed", "error" to (message ?: "error $error"))
        stop(context)
      }
    }
    stop(context)
    registered = adapter
    DfuServiceListenerHelper.registerProgressListener(context, adapter)
    DfuServiceInitiator(address)
      .setDeviceName(name)
      .setKeepBond(false)
      // The Adafruit bootloader comes up under the next address, in legacy DFU.
      .setForceScanningForNewAddressInLegacyDfu(true)
      .setDisableNotification(false)
      .setForeground(true)
      .setZip(Uri.fromFile(file))
      .start(context, ErevosDfuService::class.java)
    return true
  }

  private fun stop(context: Context) {
    registered?.let { DfuServiceListenerHelper.unregisterProgressListener(context, it) }
    registered = null
  }

  private fun said(vararg what: Pair<String, Any>) {
    listener?.invoke(mapOf(*what))
  }
}
