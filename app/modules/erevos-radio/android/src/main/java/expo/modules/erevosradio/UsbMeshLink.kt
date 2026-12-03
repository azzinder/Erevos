// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosradio

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.usb.UsbConstants
import android.hardware.usb.UsbDevice
import android.hardware.usb.UsbDeviceConnection
import android.hardware.usb.UsbEndpoint
import android.hardware.usb.UsbInterface
import android.hardware.usb.UsbManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import java.util.concurrent.Executors

/**
 * A Meshtastic LoRa radio on a USB cable, as Meshtastic's serial API has it: each ToRadio goes
 * after 0x94 0xC3 and its length in two bytes, and each FromRadio comes the same way; anything
 * between is the radio's own log, passed by. The bytes are the same as over Bluetooth
 * (MeshtasticLink), so lib/lora.ts does not tell the two apart. The phone powers the radio too, and
 * nothing is paired or said over the air to link.
 *
 * Only radios whose USB is their own serial port (USB CDC ACM, as the nRF52 ones such as the
 * Heltec T114 and RAK4631, and the ESP32-S3 ones have it) link this way; those with a separate
 * USB chip (CP210x, CH340) link by Bluetooth. A radio is known by `usb:` and its maker's and
 * product's numbers, as it comes back as a new device each time it restarts. Android asks once
 * whether Erevos may use it, or each time it is plugged in unless "always" was ticked
 * (UsbAttachActivity). States told as MeshtasticLink tells them. Not run on a phone yet.
 */
class UsbMeshLink(
  private val context: Context,
  private val onFound: (address: String, name: String) -> Unit,
  private val onState: (state: String, detail: String) -> Unit,
  private val onData: (bytes: ByteArray) -> Unit,
  private val onLog: (text: String) -> Unit,
) {
  private val main = Handler(Looper.getMainLooper())
  private val usb = context.getSystemService(Context.USB_SERVICE) as? UsbManager

  @Volatile private var up = false

  // Main looper only, but `port`, which the reading thread reads.
  @Volatile private var port: Port? = null
  private var asking: BroadcastReceiver? = null
  private var detached: BroadcastReceiver? = null
  @Volatile private var writer = Executors.newSingleThreadExecutor()

  private class Port(
    val device: UsbDevice,
    val connection: UsbDeviceConnection,
    val claimed: List<UsbInterface>,
    val read: UsbEndpoint,
    val write: UsbEndpoint,
    val reader: Thread,
  )

  /** Tells each radio on a cable now (onFound). */
  fun scan() {
    main.post {
      for (device in usb?.deviceList?.values.orEmpty()) {
        if (serialOf(device) == null) continue
        val name = runCatching { device.productName }.getOrNull() ?: ""
        onFound(addressOf(device), name)
      }
    }
  }

  /** Links to the radio on the cable with this address, after Android asks whether Erevos may. */
  fun connect(address: String) {
    main.post { connectOnMain(address) }
  }

  /** Unlinks, telling nothing: it was asked. */
  fun disconnect() {
    main.post { close() }
  }

  /** Writes a ToRadio. False when the radio is not linked, or it is too large. */
  fun send(bytes: ByteArray): Boolean {
    if (!up || bytes.isEmpty() || bytes.size > MeshtasticLink.MAX_TO_RADIO) return false
    val framed = SerialFrames.frame(bytes)
    return try {
      writer.execute { if (!writeAll(framed)) main.post { lost("The radio stopped answering on the cable.") } }
      true
    } catch (e: java.util.concurrent.RejectedExecutionException) {
      // Closed at that moment: not linked.
      false
    }
  }

  private fun connectOnMain(address: String) {
    close()
    val manager = usb
    val device = manager?.deviceList?.values?.firstOrNull { addressOf(it) == address && serialOf(it) != null }
    if (manager == null || device == null) {
      onState("down", "The radio is not on the cable, or it is restarting.")
      return
    }
    onState("connecting", "")
    if (manager.hasPermission(device)) open(manager, device) else ask(manager, device)
  }

  // Android's own question, whether Erevos may use the radio.
  private fun ask(manager: UsbManager, device: UsbDevice) {
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ASK_ACTION) return
        main.post {
          stopAsking()
          if (manager.hasPermission(device)) open(manager, device)
          else onState("refused", "Android was not allowed to give Erevos the radio on the cable. Plug it in again, and allow it.")
        }
      }
    }
    asking = receiver
    val filter = IntentFilter(ASK_ACTION)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      context.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      context.registerReceiver(receiver, filter)
    }
    // Android writes its answer into the intent, so it must be mutable; it goes to this app only.
    val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    val intent = PendingIntent.getBroadcast(context, 0, Intent(ASK_ACTION).setPackage(context.packageName), flags)
    manager.requestPermission(device, intent)
  }

  private fun stopAsking() {
    asking?.let { runCatching { context.unregisterReceiver(it) } }
    asking = null
  }

  private fun open(manager: UsbManager, device: UsbDevice) {
    val serial = serialOf(device)
    val connection = runCatching { manager.openDevice(device) }.getOrNull()
    if (serial == null || connection == null) {
      onState("down", "Could not open the radio on the cable.")
      return
    }
    val (control, data, endpoints) = serial
    val claimed = listOfNotNull(control, data).filter { connection.claimInterface(it, true) }
    if (data !in claimed) {
      connection.close()
      onState("down", "Another app has the radio on the cable: close it, and try again.")
      return
    }
    // 115200 8N1, and DTR and RTS on: an nRF52 radio talks to the phone only once it sees them,
    // and an ESP32 one would restart if they changed.
    val index = (control ?: data).id
    connection.controlTransfer(CLASS_OUT, SET_LINE_CODING, 0, index, SerialFrames.lineCoding(115_200), 7, TIMEOUT_MS)
    connection.controlTransfer(CLASS_OUT, SET_CONTROL_LINE_STATE, DTR or RTS, index, null, 0, TIMEOUT_MS)
    val reader = Thread({ readLoop() }, "erevos-usb-radio")
    port = Port(device, connection, claimed, endpoints.first, endpoints.second, reader)
    watchDetached()
    reader.start()
    onLog("Linked to the radio on the cable")
    writer.execute {
      // Wakes its serial API, which may still be writing its log.
      val woke = writeAll(SerialFrames.wake())
      main.post {
        if (!woke) {
          lost("The radio did not answer on the cable.")
        } else if (port != null) {
          up = true
          onState("up", "")
        }
      }
    }
  }

  private fun readLoop() {
    try {
      readFrames()
    } catch (e: InterruptedException) {
      // Closed while it rested.
    }
  }

  private fun readFrames() {
    val frames = SerialFrames.Reader()
    val buffer = ByteArray(BUFFER)
    // Reads that failed at once, not after waiting: the radio is gone, though Android may not say so.
    var failedAtOnce = 0
    while (true) {
      val p = port ?: return
      if (Thread.currentThread() !== p.reader) return
      val started = android.os.SystemClock.elapsedRealtime()
      val n = p.connection.bulkTransfer(p.read, buffer, buffer.size, READ_WAIT_MS)
      if (n > 0) {
        failedAtOnce = 0
        for (frame in frames.add(buffer, n)) onData(frame)
        continue
      }
      if (n < 0 && android.os.SystemClock.elapsedRealtime() - started < READ_WAIT_MS / 2) {
        if (++failedAtOnce >= MAX_FAILED_AT_ONCE) {
          main.post { if (port === p) lost("The radio stopped answering on the cable.") }
          return
        }
        Thread.sleep(READ_WAIT_MS.toLong() / 5)
      } else {
        failedAtOnce = 0
      }
    }
  }

  private fun writeAll(bytes: ByteArray): Boolean {
    val p = port ?: return false
    var at = 0
    while (at < bytes.size) {
      val n = p.connection.bulkTransfer(p.write, bytes, at, bytes.size - at, TIMEOUT_MS)
      if (n <= 0) return false
      at += n
    }
    return true
  }

  // Unplugged, or the radio restarts: Android takes the device away, and JS links again later.
  private fun watchDetached() {
    if (detached != null) return
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) {
        @Suppress("DEPRECATION")
        val gone = intent.getParcelableExtra<UsbDevice>(UsbManager.EXTRA_DEVICE)
        main.post {
          if (gone != null && gone.deviceName == port?.device?.deviceName) {
            lost(if (up) "The radio was unplugged, or it is restarting." else "The radio left the cable.")
          }
        }
      }
    }
    detached = receiver
    val filter = IntentFilter(UsbManager.ACTION_USB_DEVICE_DETACHED)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      context.registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED)
    } else {
      context.registerReceiver(receiver, filter)
    }
  }

  private fun close() {
    up = false
    stopAsking()
    detached?.let { runCatching { context.unregisterReceiver(it) } }
    detached = null
    val p = port ?: return
    port = null
    p.reader.interrupt()
    for (i in p.claimed) runCatching { p.connection.releaseInterface(i) }
    runCatching { p.connection.close() }
    // Writes still waiting are for the link that went.
    writer.shutdownNow()
    writer = Executors.newSingleThreadExecutor()
  }

  private fun lost(detail: String, again: Boolean = true) {
    if (port == null && asking == null) return
    close()
    onState(if (again) "down" else "refused", detail)
  }

  companion object {
    const val PREFIX = "usb:"
    private const val ASK_ACTION = "expo.modules.erevosradio.USB_RADIO_PERMISSION"
    private const val CLASS_OUT = 0x21
    private const val SET_LINE_CODING = 0x20
    private const val SET_CONTROL_LINE_STATE = 0x22
    private const val DTR = 0x01
    private const val RTS = 0x02
    private const val TIMEOUT_MS = 1000
    private const val READ_WAIT_MS = 250
    private const val BUFFER = 4096
    private const val MAX_FAILED_AT_ONCE = 20

    /** `usb:` and the maker's and product's numbers, in hex: the same after the radio restarts. */
    fun addressOf(device: UsbDevice): String = "$PREFIX%04x:%04x".format(device.vendorId, device.productId)

    /**
     * The radio's serial port, if it has one Erevos can talk to: its control interface (CDC, may be
     * missing), its data interface (CDC data), and the data's endpoints in and out.
     */
    fun serialOf(device: UsbDevice): Triple<UsbInterface?, UsbInterface, Pair<UsbEndpoint, UsbEndpoint>>? {
      var control: UsbInterface? = null
      for (i in 0 until device.interfaceCount) {
        val face = device.getInterface(i)
        if (face.interfaceClass == UsbConstants.USB_CLASS_COMM) control = control ?: face
      }
      for (i in 0 until device.interfaceCount) {
        val face = device.getInterface(i)
        if (face.interfaceClass != UsbConstants.USB_CLASS_CDC_DATA) continue
        var input: UsbEndpoint? = null
        var output: UsbEndpoint? = null
        for (e in 0 until face.endpointCount) {
          val end = face.getEndpoint(e)
          if (end.type != UsbConstants.USB_ENDPOINT_XFER_BULK) continue
          if (end.direction == UsbConstants.USB_DIR_IN) input = input ?: end else output = output ?: end
        }
        if (input != null && output != null) return Triple(control, face, input to output)
      }
      return null
    }
  }
}

/**
 * Meshtastic's serial frames (firmware src/mesh/StreamAPI): 0x94 0xC3, the length in two bytes,
 * then the protobuf. Apart, for the checks (lora-check).
 */
object SerialFrames {
  const val START1 = 0x94
  const val START2 = 0xC3
  const val MAX = 512

  fun frame(bytes: ByteArray): ByteArray {
    val out = ByteArray(4 + bytes.size)
    out[0] = START1.toByte()
    out[1] = START2.toByte()
    out[2] = (bytes.size shr 8).toByte()
    out[3] = (bytes.size and 0xff).toByte()
    bytes.copyInto(out, 4)
    return out
  }

  /** What wakes the serial API of a radio that sleeps, or is still writing its log: 32 × 0xC3. */
  fun wake(): ByteArray = ByteArray(32) { START2.toByte() }

  /** SET_LINE_CODING's 7 bytes: the speed, one stop bit, no parity, 8 bits. */
  fun lineCoding(baud: Int): ByteArray =
    byteArrayOf((baud and 0xff).toByte(), (baud shr 8 and 0xff).toByte(), (baud shr 16 and 0xff).toByte(), (baud shr 24 and 0xff).toByte(), 0, 0, 8)

  /** Takes bytes as they come, and gives each whole frame's protobuf; the log between is passed by. */
  class Reader {
    private var state = 0
    private var length = 0
    private var body = ByteArray(0)
    private var at = 0

    fun add(bytes: ByteArray, count: Int = bytes.size): List<ByteArray> {
      val out = ArrayList<ByteArray>()
      for (i in 0 until count) {
        val b = bytes[i].toInt() and 0xff
        when (state) {
          0 -> if (b == START1) state = 1
          1 -> state = if (b == START2) 2 else if (b == START1) 1 else 0
          2 -> {
            length = b shl 8
            state = 3
          }
          3 -> {
            length = length or b
            // Lost: a length no frame has. It looks for the next start.
            if (length == 0 || length > MAX) {
              state = 0
            } else {
              body = ByteArray(length)
              at = 0
              state = 4
            }
          }
          else -> {
            body[at++] = b.toByte()
            if (at == length) {
              out.add(body)
              state = 0
            }
          }
        }
      }
      return out
    }
  }
}

/**
 * Opened by Android when a radio is plugged in (the device filter in res/xml): its question
 * "Open Erevos?" with "always" ticked lets Erevos use that radio from then on without asking, even
 * after it restarts. It opens Erevos on its LoRa screen and closes. The filter is by maker, so
 * Android may offer Erevos for other boards of the same makers too; Cancel is enough there.
 */
class UsbAttachActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    // Erevos opens on its LoRa screen (erevos://lora, this app only), once a space is open.
    runCatching {
      startActivity(
        Intent(Intent.ACTION_VIEW, android.net.Uri.parse("erevos://lora"))
          .setPackage(packageName)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }
    finish()
  }
}
