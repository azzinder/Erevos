// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosradio

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertisingSet
import android.bluetooth.le.AdvertisingSetCallback
import android.bluetooth.le.AdvertisingSetParameters
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.Build
import android.os.ParcelUuid
import java.nio.ByteBuffer

/**
 * Bluetooth's long range (LE Coded PHY), beside the ordinary beacon (BleBeacon) and never in its
 * place: the same service UUID and the same nonce, said slower and with each bit said several
 * times, so a phone farther off can still make it out. Both phones need the radio for it; one
 * without it hears nothing of this and is found as before. Off unless the person turned it on, and
 * only while Erevos is on the screen, as the radio works longer for each word.
 */
@SuppressLint("MissingPermission")
class BleFar(
  context: Context,
  private val onScan: (device: BluetoothDevice, nonce: Int) -> Unit,
  private val onLog: (text: String) -> Unit,
) {
  private val adapter: BluetoothAdapter? =
    (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter

  private val advertising = object : AdvertisingSetCallback() {
    override fun onAdvertisingSetStarted(set: AdvertisingSet?, txPower: Int, status: Int) =
      onLog(if (status == ADVERTISE_SUCCESS) "BLE long range advertising started" else "BLE long range advertising failed: $status")
  }

  private val scanning = object : ScanCallback() {
    override fun onScanResult(callbackType: Int, result: ScanResult) {
      val data = result.scanRecord?.getManufacturerSpecificData(BleBeacon.TEST_COMPANY) ?: return
      if (data.size == 4) onScan(result.device, ByteBuffer.wrap(data).int)
    }

    override fun onScanFailed(errorCode: Int) = onLog("BLE long range scan failed: $errorCode")
  }

  fun start(nonce: Int) = guarded {
    val bluetooth = adapter ?: return@guarded
    if (!bluetooth.isEnabled || !isAvailable(bluetooth)) return@guarded
    val service = ParcelUuid(BleBeacon.SERVICE_UUID)
    bluetooth.bluetoothLeAdvertiser?.startAdvertisingSet(
      AdvertisingSetParameters.Builder()
        .setLegacyMode(false)
        .setConnectable(true)
        .setScannable(false)
        .setAnonymous(false)
        .setIncludeTxPower(false)
        .setPrimaryPhy(BluetoothDevice.PHY_LE_CODED)
        .setSecondaryPhy(BluetoothDevice.PHY_LE_CODED)
        .setInterval(AdvertisingSetParameters.INTERVAL_MEDIUM)
        .setTxPowerLevel(AdvertisingSetParameters.TX_POWER_HIGH)
        .build(),
      AdvertiseData.Builder()
        .addServiceUuid(service)
        .addManufacturerData(BleBeacon.TEST_COMPANY, ByteBuffer.allocate(4).putInt(nonce).array())
        .setIncludeDeviceName(false)
        .build(),
      null,
      null,
      null,
      advertising,
    )
    bluetooth.bluetoothLeScanner?.startScan(
      listOf(ScanFilter.Builder().setServiceUuid(service).build()),
      // Said to be not legacy, or Android looks on the ordinary kind only.
      ScanSettings.Builder()
        .setLegacy(false)
        .setPhy(BluetoothDevice.PHY_LE_CODED)
        .setScanMode(ScanSettings.SCAN_MODE_BALANCED)
        .build(),
      scanning,
    )
  }

  fun stop() = guarded {
    adapter?.bluetoothLeAdvertiser?.stopAdvertisingSet(advertising)
    adapter?.bluetoothLeScanner?.stopScan(scanning)
  }

  // Phones say they have it and then refuse it, some with an error of their own kind: the ordinary
  // Bluetooth goes on whatever this does.
  private inline fun guarded(block: () -> Unit) {
    try {
      block()
    } catch (e: SecurityException) {
      onLog("BLE long range needs a Bluetooth permission: ${e.message}")
    } catch (e: IllegalArgumentException) {
      onLog("BLE long range refused: ${e.message}")
    } catch (e: IllegalStateException) {
      onLog("BLE long range refused: ${e.message}")
    }
  }

  companion object {
    private fun isAvailable(adapter: BluetoothAdapter): Boolean =
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && adapter.isLeCodedPhySupported && adapter.isLeExtendedAdvertisingSupported

    /** Whether this phone's radio has it, told also while Bluetooth is on only: off, it says no. */
    fun isAvailable(context: Context): Boolean {
      val adapter = (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter ?: return false
      return runCatching { isAvailable(adapter) }.getOrDefault(false)
    }
  }
}
