// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import java.io.File
import java.io.IOException
import java.io.RandomAccessFile

/**
 * A RAW photo (DNG) the camera wrote into the app's cache (CameraPreview.kt, #230), cleaned where it
 * lies of what says which phone took it, when, and where: the maker, the phone's name and serial,
 * the software, every date and time, the maker's notes, the lens's names, and the whole GPS part.
 * Each is overwritten with zeros in place, its length kept, so the file stays as it was in every
 * other way and every program that opens a DNG still opens it; the DNG's own camera name, which a
 * DNG must have, becomes «Camera». What the picture needs to be drawn (the sensor's colours, its
 * black and white levels, the lens's corrections) stays: it is the picture's, not the phone's name,
 * though a careful reader could still guess a kind of sensor from it.
 *
 * A DNG is a TIFF: IFDs of 12-byte entries (tag, type, count, value or where the value is), in the
 * byte order its first two bytes say, chained by "next" offsets and by SubIFDs, the EXIF IFD and
 * the GPS IFD. Every offset is checked against the file's length and every IFD read once, so a
 * broken or crafted file cannot send this anywhere outside the file or round in circles.
 */
object DngClean {
  // Plain TIFF / EXIF / DNG tags that name the phone, a person, or a time.
  private val BLANKED = setOf(
    0x010E, // ImageDescription
    0x010F, // Make
    0x0110, // Model
    0x0131, // Software
    0x0132, // DateTime
    0x013B, // Artist
    0x013C, // HostComputer
    0x02BC, // XMP, in case a maker's camera writes it
    0x83BB, // IPTC
    0x8649, // Photoshop
    0x8298, // Copyright
    0x9003, // DateTimeOriginal
    0x9004, // DateTimeDigitized
    0x9010, // OffsetTime
    0x9011, // OffsetTimeOriginal
    0x9012, // OffsetTimeDigitized
    0x9290, // SubSecTime
    0x9291, // SubSecTimeOriginal
    0x9292, // SubSecTimeDigitized
    0x927C, // MakerNote
    0xA420, // ImageUniqueID
    0xA430, // CameraOwnerName
    0xA431, // BodySerialNumber
    0xA432, // LensSpecification
    0xA433, // LensMake
    0xA434, // LensModel
    0xA435, // LensSerialNumber
    0xC615, // LocalizedCameraModel
    0xC62F, // CameraSerialNumber
    0xC634, // DNGPrivateData
    0xC68B, // OriginalRawFileName
    0x9C9B, 0x9C9C, 0x9C9D, 0x9C9E, 0x9C9F, // Windows XP title, comment, author, keywords, subject
  )

  private const val UNIQUE_CAMERA_MODEL = 0xC614
  private const val SUB_IFDS = 0x014A
  private const val EXIF_IFD = 0x8769
  private const val GPS_IFD = 0x8825
  private const val INTEROP_IFD = 0xA005

  // The name a DNG gets for its camera: it must have one.
  private val CAMERA = "Camera".toByteArray(Charsets.US_ASCII)

  private const val MOST_IFDS = 64
  private const val MOST_ENTRIES = 4096

  // The size of one value of each TIFF type, by its number (1 BYTE … 13 IFD); 0 for one not known.
  private val SIZES = intArrayOf(0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4)

  /** Cleans the DNG at `file` in place; throws if it is not a TIFF this can read whole. */
  fun clean(file: File) {
    RandomAccessFile(file, "rw").use { clean(it) }
  }

  internal fun clean(f: RandomAccessFile) {
    val length = f.length()
    if (length < 8) throw IOException("Not a DNG")
    val order = ByteArray(2).also { f.seek(0); f.readFully(it) }
    val little = when {
      order[0] == 'I'.code.toByte() && order[1] == 'I'.code.toByte() -> true
      order[0] == 'M'.code.toByte() && order[1] == 'M'.code.toByte() -> false
      else -> throw IOException("Not a DNG")
    }
    val io = Io(f, little, length)
    if (io.u16(2) != 42) throw IOException("Not a DNG")

    val seen = HashSet<Long>()
    // IFDs still to read: their offset, and whether they are the GPS IFD (all of whose values go).
    val waiting = ArrayDeque<Pair<Long, Boolean>>()
    waiting.add(io.u32(4) to false)
    while (waiting.isNotEmpty()) {
      val (at, gps) = waiting.removeFirst()
      if (at == 0L || !seen.add(at)) continue
      if (seen.size > MOST_IFDS) throw IOException("Too many IFDs")
      if (at < 8 || at + 2 > length) throw IOException("An IFD outside the file")
      val count = io.u16(at)
      if (count > MOST_ENTRIES || at + 2 + count * 12L + 4 > length) throw IOException("An IFD outside the file")
      for (i in 0 until count) {
        val entry = at + 2 + i * 12L
        val tag = io.u16(entry)
        val type = io.u16(entry + 2)
        val n = io.u32(entry + 4)
        val size = if (type in SIZES.indices) SIZES[type] else 0
        val bytes = size.toLong() * n
        // Where the value is: in the entry itself when 4 bytes or fewer, else at its offset.
        val valueAt = if (bytes <= 4) entry + 8 else io.u32(entry + 8)
        if (size == 0 || valueAt + bytes > length) {
          // A type this does not know, or a value outside the file: a tag of ours there is blanked
          // in the entry itself (its value or offset), so nothing of it is read.
          if (gps || tag in BLANKED || tag == UNIQUE_CAMERA_MODEL) io.zero(entry + 8, 4)
          continue
        }
        when {
          gps -> io.zero(valueAt, bytes)
          tag == UNIQUE_CAMERA_MODEL -> {
            io.zero(valueAt, bytes)
            // As much of «Camera» as fits, its last byte left 0 to end the text.
            io.write(valueAt, CAMERA, minOf(CAMERA.size.toLong(), bytes - 1).toInt())
          }
          tag in BLANKED -> io.zero(valueAt, bytes)
          tag == SUB_IFDS && (type == 4 || type == 13) -> for (k in 0 until n) waiting.add(io.u32(valueAt + k * 4) to false)
          (tag == EXIF_IFD || tag == INTEROP_IFD) && n == 1L && (type == 4 || type == 13) -> waiting.add(io.u32(valueAt) to false)
          tag == GPS_IFD && n == 1L && (type == 4 || type == 13) -> waiting.add(io.u32(valueAt) to true)
        }
      }
      waiting.add(io.u32(at + 2 + count * 12L) to gps)
    }
  }

  private class Io(val f: RandomAccessFile, val little: Boolean, val length: Long) {
    private val buf = ByteArray(4)

    fun u16(at: Long): Int {
      if (at < 0 || at + 2 > length) throw IOException("Outside the file")
      f.seek(at)
      f.readFully(buf, 0, 2)
      val a = buf[0].toInt() and 0xFF
      val b = buf[1].toInt() and 0xFF
      return if (little) a or (b shl 8) else (a shl 8) or b
    }

    fun u32(at: Long): Long {
      if (at < 0 || at + 4 > length) throw IOException("Outside the file")
      f.seek(at)
      f.readFully(buf, 0, 4)
      var v = 0L
      for (i in 0 until 4) {
        val byte = (buf[if (little) 3 - i else i].toInt() and 0xFF).toLong()
        v = (v shl 8) or byte
      }
      return v
    }

    fun zero(at: Long, count: Long) {
      if (count <= 0) return
      if (at < 0 || at + count > length) throw IOException("Outside the file")
      f.seek(at)
      val zeros = ByteArray(minOf(count, 65536L).toInt())
      var left = count
      while (left > 0) {
        val n = minOf(left, zeros.size.toLong()).toInt()
        f.write(zeros, 0, n)
        left -= n
      }
    }

    fun write(at: Long, bytes: ByteArray, count: Int) {
      if (count <= 0) return
      if (at < 0 || at + count > length) throw IOException("Outside the file")
      f.seek(at)
      f.write(bytes, 0, count)
    }
  }
}
