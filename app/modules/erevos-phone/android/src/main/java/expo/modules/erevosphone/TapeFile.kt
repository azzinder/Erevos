// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosphone

import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.Closeable
import java.io.DataInputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.nio.ByteBuffer
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * A recorded call as it lies in Erevos's folder until a space opens (lock/phone-tapes.ts): an Ogg
 * Opus file, encrypted as it goes, so nothing of the call is ever on the phone unencrypted, and a
 * recording cut short is good up to its last second. Each has a key of its own, made at random and
 * kept nowhere but sealed, by the core's relaySeal, for the public key of a space: with Erevos
 * locked, nothing on the phone opens it.
 *
 *   "ERVT" 1 | length (4) | the sealed note | then parts: length (4) | encrypted (AES-256-GCM)
 *
 * A part's nonce is its number, and its first byte, inside the encryption, what it is: SOUND, one
 * Ogg page, or END, a few words of how the recording went. So parts cannot be changed, moved or
 * taken out, and one that lost its end shows it has none. Numbers are big-endian.
 */
internal object TapeFile {
  const val PREFIX = "erevos-tape-"
  /** A recording that goes on, or one cut short before it was finished. */
  const val PART = ".part"
  const val KEY = 32
  val NAME = Regex("^erevos-tape-[0-9a-f]{32}$")

  private val MAGIC = byteArrayOf('E'.code.toByte(), 'R'.code.toByte(), 'V'.code.toByte(), 'T'.code.toByte(), 1)
  const val SOUND = 0
  const val END = 1
  private const val TAG = 16
  private const val MOST_NOTE = 64 * 1024
  private const val MOST_PART = 256 * 1024

  private fun cipher(mode: Int, key: ByteArray, number: Long): Cipher =
    Cipher.getInstance("AES/GCM/NoPadding").apply {
      init(mode, SecretKeySpec(key, "AES"), GCMParameterSpec(TAG * 8, ByteBuffer.allocate(12).putInt(0).putLong(number).array()))
    }

  /** Writes one. `seal` seals the note for the space: it is given the key, and says what goes in the file. */
  class Writer(folder: File, seal: (ByteArray) -> ByteArray) : Closeable {
    private val key = ByteArray(KEY).also { SecureRandom().nextBytes(it) }
    private val name = PREFIX + ByteArray(16).also { SecureRandom().nextBytes(it) }.joinToString("") { "%02x".format(it) }
    private val part = File(folder, name + PART)
    private val whole = File(folder, name)
    private var number = 0L
    private val out: FileOutputStream

    init {
      // Sealed first: should that fail, there is no file.
      val note = seal(key)
      if (note.size > MOST_NOTE) throw IOException("The note is too long")
      out = FileOutputStream(part)
      try {
        out.write(MAGIC + ByteBuffer.allocate(4).putInt(note.size).array() + note)
      } catch (e: IOException) {
        drop()
        throw e
      }
    }

    fun sound(page: ByteArray) = write(SOUND, page)

    /** The recording is over: `words` say how it went, and the file takes its own name. */
    fun end(words: ByteArray) {
      try {
        write(END, words)
        runCatching { out.fd.sync() }
      } finally {
        close()
      }
      if (!part.renameTo(whole)) throw IOException("Not renamed")
    }

    /** Nothing was recorded: the file goes. */
    fun drop() {
      close()
      part.delete()
    }

    override fun close() {
      runCatching { out.close() }
      key.fill(0)
    }

    private fun write(kind: Int, bytes: ByteArray) {
      val cipher = cipher(Cipher.ENCRYPT_MODE, key, number++)
      val sealed = ByteBuffer.allocate(4 + 1 + bytes.size + TAG).putInt(1 + bytes.size + TAG)
      sealed.put(cipher.update(byteArrayOf(kind.toByte())) ?: ByteArray(0))
      sealed.put(cipher.doFinal(bytes))
      // At once, with nothing held back: should Erevos be closed, this much is kept.
      out.write(sealed.array())
    }
  }

  /** The finished recordings in `folder`, oldest first; those cut short count as finished once `live` is false. */
  fun names(folder: File, live: Boolean): List<String> {
    if (!live) {
      for (file in folder.listFiles().orEmpty()) {
        if (!file.name.startsWith(PREFIX) || !file.name.endsWith(PART)) continue
        val whole = File(folder, file.name.removeSuffix(PART))
        if (NAME.matches(whole.name) && !whole.exists()) file.renameTo(whole)
      }
    }
    return folder.listFiles().orEmpty().filter { NAME.matches(it.name) }.sortedBy { it.lastModified() }.map { it.name }
  }

  /** What was sealed for the space; null when the file does not read. */
  fun note(file: File): ByteArray? = try {
    DataInputStream(BufferedInputStream(FileInputStream(file))).use(::note)
  } catch (_: IOException) {
    null
  }

  private fun note(input: DataInputStream): ByteArray? {
    val magic = ByteArray(MAGIC.size)
    input.readFully(magic)
    if (!magic.contentEquals(MAGIC)) return null
    val length = input.readInt()
    if (length !in 1..MOST_NOTE) return null
    return ByteArray(length).also { input.readFully(it) }
  }

  /**
   * The recording with its key: how the words of its end are long (4 bytes), those words, none when
   * it was cut short, and the sound. Up to the first part that is not whole. Null when it does not
   * read at all.
   */
  fun open(file: File, key: ByteArray): ByteArray? {
    if (key.size != KEY) return null
    val sound = ByteArrayOutputStream(file.length().coerceIn(0, 64L * 1024 * 1024).toInt())
    var words = ByteArray(0)
    try {
      DataInputStream(BufferedInputStream(FileInputStream(file), 64 * 1024)).use { input ->
        note(input) ?: return null
        var number = 0L
        while (true) {
          val length = input.readInt()
          if (length <= TAG || length > MOST_PART) break
          val sealed = ByteArray(length)
          input.readFully(sealed)
          val plain = cipher(Cipher.DECRYPT_MODE, key, number++).doFinal(sealed)
          if (plain[0].toInt() == END) {
            words = plain.copyOfRange(1, plain.size)
            break
          }
          sound.write(plain, 1, plain.size - 1)
        }
      }
    } catch (_: IOException) {
      // Cut short: what came before is good.
    } catch (_: java.security.GeneralSecurityException) {
      // Not whole from here on, or not its key.
    }
    return ByteBuffer.allocate(4 + words.size + sound.size()).putInt(words.size).put(words).put(sound.toByteArray()).array()
  }
}

/**
 * An Ogg Opus file made page by page (RFC 3533, RFC 7845), as lib/ogg-opus.ts OggMaker makes one:
 * here `page` is given each as it is full, about a second of sound. Two channels at 48 kHz.
 */
internal class TapeOgg(private val serial: Int, private val skip: Int, private val page: (ByteArray) -> Unit) {
  private val group = ArrayList<ByteArray>()
  private var segments = 0
  private var sequence = 0
  private var samples = 0L
  private var pageStart = 0L

  init {
    val head = ByteBuffer.allocate(19).order(java.nio.ByteOrder.LITTLE_ENDIAN)
    head.put("OpusHead".toByteArray()).put(1).put(2).putShort(skip.toShort()).putInt(48_000).putShort(0).put(0)
    give(listOf(head.array()), BEGINS)
    // No vendor and no comments: nothing in the file tells what made it.
    give(listOf("OpusTags".toByteArray() + ByteArray(8)), 0)
  }

  /** How long the sound is, milliseconds. */
  val ms: Long get() = (samples - skip).coerceAtLeast(0) / 48

  fun add(packet: ByteArray) {
    val lacing = packet.size / 255 + 1
    val long = samples(packet)
    if (long == 0 || lacing > 255) return
    if (group.isNotEmpty() && (segments + lacing > 255 || samples - pageStart >= 48_000)) flush(0)
    group.add(packet)
    segments += lacing
    samples += long
  }

  fun end() {
    if (group.isNotEmpty()) flush(ENDS)
  }

  private fun flush(flags: Int) {
    give(group, flags)
    group.clear()
    segments = 0
    pageStart = samples
  }

  private fun give(packets: List<ByteArray>, flags: Int) {
    val lacing = ByteArrayOutputStream()
    for (packet in packets) {
      repeat(packet.size / 255) { lacing.write(255) }
      lacing.write(packet.size % 255)
    }
    val out = ByteBuffer.allocate(27 + lacing.size() + packets.sumOf { it.size }).order(java.nio.ByteOrder.LITTLE_ENDIAN)
    out.put("OggS".toByteArray()).put(0).put(flags.toByte()).putLong(samples).putInt(serial).putInt(sequence++).putInt(0)
    out.put(lacing.size().toByte()).put(lacing.toByteArray())
    for (packet in packets) out.put(packet)
    out.putInt(22, crc(out.array()))
    page(out.array())
  }

  companion object {
    private const val BEGINS = 2
    private const val ENDS = 4

    private val TABLE = IntArray(256) { i ->
      var r = i shl 24
      repeat(8) { r = if (r < 0) (r shl 1) xor 0x04c11db7 else r shl 1 }
      r
    }

    private fun crc(bytes: ByteArray): Int {
      var crc = 0
      for (b in bytes) crc = (crc shl 8) xor TABLE[(crc ushr 24) xor (b.toInt() and 0xff)]
      return crc
    }

    /** The samples of an Opus packet at 48 kHz (RFC 6716, section 3.1), 0 when it is not one. */
    fun samples(packet: ByteArray): Int {
      if (packet.isEmpty()) return 0
      val first = packet[0].toInt() and 0xff
      val config = first shr 3
      val frame = when {
        config < 12 -> intArrayOf(480, 960, 1920, 2880)[config and 3]
        config < 16 -> intArrayOf(480, 960)[config and 1]
        else -> intArrayOf(120, 240, 480, 960)[config and 3]
      }
      val frames = when (first and 3) {
        0 -> 1
        1, 2 -> 2
        else -> if (packet.size > 1) packet[1].toInt() and 0x3f else 0
      }
      return (frames * frame).takeIf { it <= 5760 } ?: 0
    }
  }
}
