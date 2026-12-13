// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.Activity
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.cardemulation.CardEmulation
import android.nfc.cardemulation.HostApduService
import android.nfc.tech.IsoDep
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import java.lang.ref.WeakReference
import kotlin.random.Random

// Two Android phones that touch, each giving the other what it holds (#216, lib/nfc-touch.ts): a
// contact link to add one another, already checked in person; the code to check a contact by; or
// a device's link code. Both show the same screen, so neither knows which of the two reads: each
// takes turns, a while as a card (this service, answering) and a while reading (reader mode, which
// turns this phone's card off), for a random while each time, so two phones side by side meet in a
// second or two. One meeting goes both ways: the reader puts what it holds into the card, then
// takes what the card holds. Each phone says it got the other's, and, apart, that the other got
// its own. Only while Erevos is in front with that screen, the phone unlocked
// (res/xml/erevos_nfc_touch.xml), and for ten minutes at most. Nothing is kept here: it goes to
// Erevos's screen, which checks it.
//
// The card's application, F0 'EREVOST':
//   SELECT                   → 01, its length (2 bytes), 9000; 6A82 when it holds nothing
//   80 10 off off Lc data    a piece of the reader's, at that offset → 9000
//   80 11 off off Lc data    its last piece → 9000, and the card has it whole
//   80 20 off off Le         a piece of the card's, from that offset → bytes, 9000
class NfcTouch : HostApduService() {
  override fun processCommandApdu(apdu: ByteArray?, extras: Bundle?): ByteArray {
    val command = apdu ?: return UNKNOWN
    val mine = current() ?: return NOT_FOUND
    if (startsWith(command, SELECT)) {
      incoming = ByteArray(0)
      return byteArrayOf(1, (mine.size shr 8).toByte(), mine.size.toByte()) + OK
    }
    if (command.size < 5 || command[0] != 0x80.toByte()) return UNKNOWN
    val offset = ((command[2].toInt() and 0xFF) shl 8) or (command[3].toInt() and 0xFF)
    return when (command[1]) {
      PUT, PUT_LAST -> {
        val length = command[4].toInt() and 0xFF
        if (command.size < 5 + length || offset != incoming.size || offset + length > MAX) return WRONG
        incoming += command.copyOfRange(5, 5 + length)
        if (command[1] == PUT_LAST) {
          val whole = incoming
          incoming = ByteArray(0)
          say(mapOf("got" to String(whole, Charsets.UTF_8)))
        }
        OK
      }
      GET -> {
        var length = command[4].toInt() and 0xFF
        if (length == 0) length = 256
        if (offset > mine.size) return WRONG
        val end = minOf(mine.size, offset + length)
        if (end == mine.size) say(mapOf("gave" to true))
        mine.copyOfRange(offset, end) + OK
      }
      else -> UNKNOWN
    }
  }

  override fun onDeactivated(reason: Int) {
    incoming = ByteArray(0)
  }

  companion object {
    private const val LASTS_MS = 10 * 60_000L
    private const val MAX = 4096
    private const val PIECE = 200
    private const val PUT = 0x10.toByte()
    private const val PUT_LAST = 0x11.toByte()
    private const val GET = 0x20.toByte()

    private val AID = byteArrayOf(0xF0.toByte(), 0x45, 0x52, 0x45, 0x56, 0x4F, 0x53, 0x54)
    private val SELECT = byteArrayOf(0x00, 0xA4.toByte(), 0x04, 0x00, AID.size.toByte()) + AID
    private val OK = byteArrayOf(0x90.toByte(), 0x00)
    private val NOT_FOUND = byteArrayOf(0x6A, 0x82.toByte())
    private val WRONG = byteArrayOf(0x67, 0x00)
    private val UNKNOWN = byteArrayOf(0x6D, 0x00)

    @Volatile private var held: ByteArray? = null
    @Volatile private var until = 0L
    @Volatile private var incoming = ByteArray(0)
    @Volatile private var reading = false
    @Volatile private var busy = false
    @Volatile private var turn = 0
    private var activity: WeakReference<Activity>? = null
    private val main = Handler(Looper.getMainLooper())

    /** What the screen is told: {got: what the other phone holds} or {gave: true}. */
    @Volatile var listener: ((Map<String, Any>) -> Unit)? = null

    private fun say(what: Map<String, Any>) {
      listener?.invoke(what)
    }

    private fun startsWith(bytes: ByteArray, start: ByteArray): Boolean =
      bytes.size >= start.size && start.indices.all { bytes[it] == start[it] }

    private fun current(): ByteArray? {
      val bytes = held ?: return null
      if (SystemClock.elapsedRealtime() > until) {
        held = null
        return null
      }
      return bytes
    }

    /** Holds `text` for the other phone and starts taking turns, from `from`. False when too long, or no NFC here. */
    fun start(from: Activity, text: String): Boolean {
      val bytes = text.toByteArray(Charsets.UTF_8)
      if (bytes.isEmpty() || bytes.size > MAX) return false
      NfcAdapter.getDefaultAdapter(from) ?: return false
      held = bytes
      until = SystemClock.elapsedRealtime() + LASTS_MS
      activity = WeakReference(from)
      turn += 1
      val mine = turn
      main.post {
        prefer(from)
        asCard(mine)
      }
      return true
    }

    fun stop() {
      held = null
      turn += 1
      main.post {
        readerOff()
        unprefer()
      }
    }

    // Erevos, Erevos Lite and Erevos+ can sit side by side, each with this same application: while
    // one shows Touch phones, Android sends the touch to it and not to the others, instead of asking
    // which (CardEmulation.setPreferredService: only for the activity in front, until it is unset or
    // the activity pauses).
    private var preferredBy: WeakReference<Activity>? = null

    private fun prefer(from: Activity) {
      runCatching {
        val adapter = NfcAdapter.getDefaultAdapter(from) ?: return
        CardEmulation.getInstance(adapter).setPreferredService(from, ComponentName(from, NfcTouch::class.java))
        preferredBy = WeakReference(from)
      }
    }

    private fun unprefer() {
      val from = preferredBy?.get() ?: return
      preferredBy = null
      runCatching { NfcAdapter.getDefaultAdapter(from)?.let { CardEmulation.getInstance(it).unsetPreferredService(from) } }
    }

    // A while as a card, then a while reading, as long as this turn lasts.
    private fun asCard(mine: Int) {
      readerOff()
      if (mine != turn || current() == null) return
      main.postDelayed({ asReader(mine) }, Random.nextLong(450, 1100))
    }

    private fun asReader(mine: Int) {
      if (mine != turn || current() == null) return readerOff()
      val from = activity?.get() ?: return
      val adapter = NfcAdapter.getDefaultAdapter(from) ?: return
      runCatching {
        adapter.enableReaderMode(
          from,
          { tag -> meet(tag) },
          NfcAdapter.FLAG_READER_NFC_A or NfcAdapter.FLAG_READER_NFC_B or NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK or NfcAdapter.FLAG_READER_NO_PLATFORM_SOUNDS,
          Bundle().apply { putInt(NfcAdapter.EXTRA_READER_PRESENCE_CHECK_DELAY, 250) },
        )
        reading = true
      }
      main.postDelayed({ afterReading(mine) }, Random.nextLong(450, 900))
    }

    // Not while a meeting is under way: it ends first.
    private fun afterReading(mine: Int) {
      if (busy) {
        main.postDelayed({ afterReading(mine) }, 200)
        return
      }
      asCard(mine)
    }

    private fun readerOff() {
      if (!reading) return
      val from = activity?.get()
      if (from != null) runCatching { NfcAdapter.getDefaultAdapter(from)?.disableReaderMode(from) }
      reading = false
    }

    // Reading: puts what this phone holds into the other's card, then takes what it holds.
    private fun meet(tag: Tag) {
      val mine = current() ?: return
      val card = IsoDep.get(tag) ?: return
      busy = true
      try {
        card.connect()
        card.timeout = 2000
        val hello = card.transceive(SELECT)
        if (!ends(hello) || hello.size != 5 || hello[0] != 1.toByte()) return
        val theirsSize = ((hello[1].toInt() and 0xFF) shl 8) or (hello[2].toInt() and 0xFF)
        if (theirsSize == 0 || theirsSize > MAX) return
        var at = 0
        while (at < mine.size) {
          val end = minOf(mine.size, at + PIECE)
          val ins = if (end == mine.size) PUT_LAST else PUT
          val head = byteArrayOf(0x80.toByte(), ins, (at shr 8).toByte(), at.toByte(), (end - at).toByte())
          if (!ends(card.transceive(head + mine.copyOfRange(at, end)))) return
          at = end
        }
        say(mapOf("gave" to true))
        var theirs = ByteArray(0)
        while (theirs.size < theirsSize) {
          val off = theirs.size
          val answer = card.transceive(byteArrayOf(0x80.toByte(), GET, (off shr 8).toByte(), off.toByte(), PIECE.toByte()))
          if (!ends(answer) || answer.size <= 2) return
          theirs += answer.copyOfRange(0, answer.size - 2)
        }
        if (theirs.size == theirsSize) say(mapOf("got" to String(theirs, Charsets.UTF_8)))
      } catch (_: Exception) {
        // Moved apart too soon: the next turn tries again.
      } finally {
        runCatching { card.close() }
        busy = false
      }
    }

    private fun ends(answer: ByteArray): Boolean =
      answer.size >= 2 && answer[answer.size - 2] == 0x90.toByte() && answer[answer.size - 1] == 0x00.toByte()

    /** Opens Android's NFC settings. False when it could not. */
    fun openSettings(context: Context): Boolean = runCatching {
      context.startActivity(Intent(Settings.ACTION_NFC_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      true
    }.getOrDefault(false)
  }
}
