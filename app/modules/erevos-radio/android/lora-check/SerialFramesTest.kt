// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosradio

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

// SerialFrames (UsbMeshLink.kt), Meshtastic's frames on a USB cable: what the phone writes, and
// what it takes out of what the radio sends, its log between frames included. Run with run.sh.

class SerialFramesTest {
  private fun bytes(vararg b: Int) = ByteArray(b.size) { b[it].toByte() }

  @Test
  fun framesHaveTheStartAndTheLength() {
    assertArrayEquals(bytes(0x94, 0xC3, 0x00, 0x03, 1, 2, 3), SerialFrames.frame(bytes(1, 2, 3)))
    val long = ByteArray(300) { 7 }
    val framed = SerialFrames.frame(long)
    assertEquals(0x01, framed[2].toInt())
    assertEquals(0x2C, framed[3].toInt())
    assertEquals(304, framed.size)
  }

  @Test
  fun readsFramesBetweenTheLogAndAcrossPieces() {
    val reader = SerialFrames.Reader()
    val log = "INFO | ??:??:?? 2 Booting\r\n".toByteArray()
    val one = SerialFrames.frame(bytes(10, 20, 30))
    val two = SerialFrames.frame(bytes(0x94, 0xC3, 5))
    val all = log + one + log + two
    val got = mutableListOf<ByteArray>()
    // In pieces of 5 bytes, as a cable gives them.
    var at = 0
    while (at < all.size) {
      val piece = all.copyOfRange(at, minOf(all.size, at + 5))
      got.addAll(reader.add(piece))
      at += 5
    }
    assertEquals(2, got.size)
    assertArrayEquals(bytes(10, 20, 30), got[0])
    assertArrayEquals(bytes(0x94, 0xC3, 5), got[1])
  }

  @Test
  fun aLengthNoFrameHasStartsOver() {
    val reader = SerialFrames.Reader()
    // 0x94 0xC3 with length 0, then 0x94 0x94 0xC3 (the second 0x94 starts it), then a good one.
    val got = reader.add(bytes(0x94, 0xC3, 0x00, 0x00, 0x94, 0x94, 0xC3, 0x00, 0x01, 9) + bytes(0x94, 0xC3, 0x08, 0x00, 1))
    assertEquals(1, got.size)
    assertArrayEquals(bytes(9), got[0])
  }

  @Test
  fun lineCodingIs115200EightNoneOne() {
    assertArrayEquals(bytes(0x00, 0xC2, 0x01, 0x00, 0, 0, 8), SerialFrames.lineCoding(115_200))
    assertEquals(32, SerialFrames.wake().size)
  }
}
