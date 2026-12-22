// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.net.Uri
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.util.UnstableApi
import androidx.media3.common.util.UriUtil
import androidx.media3.datasource.DataSpec
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.hls.playlist.HlsMediaPlaylist
import androidx.media3.exoplayer.hls.playlist.HlsMultivariantPlaylist
import androidx.media3.exoplayer.hls.playlist.HlsPlaylistParser
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.OutputStream
import javax.crypto.Cipher
import javax.crypto.spec.IvParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * A station or a TV channel for a TV of the same Wi-Fi (#260), passed on by this phone: the phone
 * fetches it from the internet, as it would to play it, and gives it to the TV over plain HTTP as
 * one long stream of a kind every TV that plays from the network takes. Most TVs cannot play an
 * HLS channel (.m3u8, a list of short pieces that keeps changing), many cannot fetch https, and
 * none is told what a station is when the link says nothing of it: told the link itself, the TV
 * stayed on one screen and played nothing (#260). So here:
 *
 * - an HLS channel or station: its list is read (Media3's own HLS reader), the variant with the
 *   sound in it and the best picture up to 1080p is chosen, and its pieces are sent one after the
 *   other as they come, from three pieces before the live end: MPEG-TS pieces as MPEG-TS
 *   (video/mpeg), fMP4 pieces with their first piece as one fragmented MP4, plain AAC or MP3 pieces
 *   without their ID3 tag. Pieces locked with AES-128 are opened here; with SAMPLE-AES, a DRM, or the
 *   sound in a list of its own, the TV is not given it (CastLive.Unplayable).
 * - any other station: passed on as it comes, with the kind its server says it is.
 *
 * As for playing it on the phone (Playing.kt): asked with a User-Agent that says only "Erevos", no
 * cookies, no ICY titles, and no redirect from https to plain http. It goes straight, not through
 * Tor or the VPN of Erevos, so the station sees this Wi-Fi's IP address, as the screen says first.
 */
@OptIn(UnstableApi::class)
internal class CastLive(private val link: String, private val hls: Boolean) {
  /** A station or channel the TV cannot be given (see above). */
  class Unplayable : IOException("Not for a TV")

  /** What the TV is told it is, once prepare() has looked. */
  var mime: String = ""
    private set

  // The HLS list of pieces to follow, once prepare() has chosen it; null for a plain station.
  private var pieces: Uri? = null
  // The kind of the HLS pieces: "ts", "mp4" (fMP4, with a first piece), or "packed" (AAC/MP3).
  private var kind = "ts"
  // The AES-128 keys of the pieces, by their link: a few at most (a TV may ask twice at once).
  private val keys = LinkedHashMap<String, ByteArray>()

  /** Looks at the link, over the network: what it is, and which of its pieces go. Throws when the TV cannot be given it. */
  fun prepare() {
    val uri = Uri.parse(link)
    if (!hls) {
      val source = http()
      try {
        source.open(DataSpec(uri))
        val type = source.responseHeaders.entries.firstOrNull { it.key.equals("content-type", ignoreCase = true) }?.value?.firstOrNull()
          ?.substringBefore(';')?.trim()?.lowercase().orEmpty()
        if (type.contains("mpegurl")) return prepareHls(uri)
        mime = when {
          type == "audio/aacp" || type == "audio/x-aac" -> "audio/aac"
          type == "audio/mp3" || type == "audio/x-mp3" -> "audio/mpeg"
          type.startsWith("audio/") || type.startsWith("video/") || type == "application/ogg" -> type
          // A server that says nothing of it: most stations are MP3.
          else -> "audio/mpeg"
        }
      } finally {
        runCatching { source.close() }
      }
      return
    }
    prepareHls(uri)
  }

  private fun prepareHls(uri: Uri) {
    var list = uri
    var playlist = parse(list)
    if (playlist is HlsMultivariantPlaylist) {
      val chosen = choose(playlist) ?: throw Unplayable()
      list = chosen
      playlist = parse(list)
    }
    val media = playlist as? HlsMediaPlaylist ?: throw Unplayable()
    if (media.protectionSchemes != null || media.segments.any { it.drmInitData != null }) throw Unplayable()
    val first = media.segments.firstOrNull() ?: throw Unplayable()
    val ending = Uri.parse(first.url).lastPathSegment.orEmpty().substringAfterLast('.', "").lowercase()
    kind = when {
      first.initializationSegment != null -> "mp4"
      ending == "aac" || ending == "adts" || ending == "mp3" -> "packed"
      ending == "mp4" || ending == "m4s" || ending == "m4a" || ending == "m4v" -> "mp4"
      else -> "ts"
    }
    mime = when {
      kind == "mp4" -> "video/mp4"
      kind == "packed" && ending == "mp3" -> "audio/mpeg"
      kind == "packed" -> "audio/aac"
      else -> "video/mpeg"
    }
    pieces = list
  }

  // The variant with its sound in it (no sound of its own list), the best picture up to 1080p and 8 Mb/s.
  private fun choose(list: HlsMultivariantPlaylist): Uri? {
    val separate = list.audios.filter { it.url != null }.map { it.groupId }.toSet()
    val whole = list.variants.filter { it.audioGroupId == null || it.audioGroupId !in separate }
    if (whole.isEmpty()) return null
    val fits = whole.filter { (it.format.height <= 0 || it.format.height <= 1080) && (it.format.bitrate <= 0 || it.format.bitrate <= 8_000_000) }
    val best = (fits.ifEmpty { whole }).let { pool ->
      if (fits.isEmpty()) pool.minByOrNull { if (it.format.bitrate > 0) it.format.bitrate else Int.MAX_VALUE }
      else pool.maxByOrNull { if (it.format.bitrate > 0) it.format.bitrate else 0 }
    }
    return best?.url
  }

  /** Sends the station or channel to `out` until it ends, the TV goes, or `running` says to stop. */
  fun send(out: OutputStream, running: () -> Boolean) {
    val list = pieces
    if (list == null) return pipe(out, running)
    var next = -1L
    var sentFirst: String? = null
    while (running()) {
      val media = parse(list) as? HlsMediaPlaylist ?: throw Unplayable()
      val first = media.mediaSequence
      val count = media.segments.size
      if (next < 0) next = if (media.hasEndTag) first else maxOf(first, first + count - 3)
      // Fallen behind the live end (the TV was slow): on from the oldest piece still there.
      if (next < first) next = first
      var sent = false
      while (running() && next < first + count) {
        val piece = media.segments[(next - first).toInt()]
        piece.initializationSegment?.let { init ->
          val name = "${init.url}#${init.byteRangeOffset}"
          if (name != sentFirst) {
            out.write(fetchPiece(media, init, next))
            sentFirst = name
          }
        }
        if (!piece.hasGapTag) {
          var bytes = fetchPiece(media, piece, next)
          if (kind == "packed") bytes = withoutId3(bytes)
          out.write(bytes)
          out.flush()
        }
        next++
        sent = true
      }
      if (media.hasEndTag) return
      if (!sent) Thread.sleep((media.targetDurationUs / 2000).coerceIn(1000, 6000))
    }
  }

  // A plain station, passed on as it comes.
  private fun pipe(out: OutputStream, running: () -> Boolean) {
    val source = http()
    try {
      source.open(DataSpec(Uri.parse(link)))
      val buffer = ByteArray(16 * 1024)
      while (running()) {
        val n = source.read(buffer, 0, buffer.size)
        if (n == C.RESULT_END_OF_INPUT) break
        if (n > 0) out.write(buffer, 0, n)
      }
      out.flush()
    } finally {
      runCatching { source.close() }
    }
  }

  // A piece of the list, opened when it is locked with AES-128 (its IV, or its number in the list).
  private fun fetchPiece(media: HlsMediaPlaylist, piece: HlsMediaPlaylist.Segment, number: Long): ByteArray {
    val uri = UriUtil.resolveToUri(media.baseUri, piece.url)
    val bytes = fetch(DataSpec.Builder().setUri(uri).setPosition(piece.byteRangeOffset).setLength(piece.byteRangeLength).build(), MOST_PIECE)
    val keyLink = piece.fullSegmentEncryptionKeyUri ?: return bytes
    val key = synchronized(keys) { keys[keyLink] } ?: fetch(DataSpec(UriUtil.resolveToUri(media.baseUri, keyLink)), 64).also {
      if (it.size != 16) throw Unplayable()
      synchronized(keys) {
        if (keys.size >= 8) keys.remove(keys.keys.first())
        keys[keyLink] = it
      }
    }
    val iv = piece.encryptionIV?.let { ivOf(it) } ?: ByteArray(16).also { b -> for (i in 0 until 8) b[15 - i] = (number shr (8 * i)).toByte() }
    return try {
      Cipher.getInstance("AES/CBC/PKCS5Padding").run {
        init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), IvParameterSpec(iv))
        doFinal(bytes)
      }
    } catch (_: Exception) {
      throw Unplayable()
    }
  }

  private fun parse(uri: Uri): Any {
    val bytes = fetch(DataSpec(uri), MOST_LIST)
    return HlsPlaylistParser().parse(uri, bytes.inputStream())
  }

  // All of what `spec` names, at most `most` bytes (more is an error, never cut short).
  private fun fetch(spec: DataSpec, most: Int): ByteArray {
    val source = http()
    try {
      source.open(spec)
      val out = ByteArrayOutputStream()
      val buffer = ByteArray(16 * 1024)
      while (true) {
        val n = source.read(buffer, 0, buffer.size)
        if (n == C.RESULT_END_OF_INPUT) break
        if (out.size() + n > most) throw IOException("Too large")
        out.write(buffer, 0, n)
      }
      return out.toByteArray()
    } finally {
      runCatching { source.close() }
    }
  }

  private fun http(): DefaultHttpDataSource = DefaultHttpDataSource.Factory()
    .setUserAgent("Erevos")
    .setAllowCrossProtocolRedirects(false)
    .setConnectTimeoutMs(15_000)
    .setReadTimeoutMs(20_000)
    .createDataSource()

  companion object {
    private const val MOST_LIST = 2 * 1024 * 1024
    // A piece is a few seconds: 16 MB is far more than any, and a TV opens at most four at once.
    private const val MOST_PIECE = 16 * 1024 * 1024

    /** The 16 bytes of an HLS IV, written 0x and 32 hex digits (fewer: zeros in front). */
    internal fun ivOf(text: String): ByteArray {
      val hex = text.trim().removePrefix("0x").removePrefix("0X")
      if (hex.isEmpty() || hex.length > 32 || !hex.all { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' }) throw Unplayable()
      val full = hex.padStart(32, '0')
      return ByteArray(16) { i -> full.substring(2 * i, 2 * i + 2).toInt(16).toByte() }
    }

    /** A plain AAC or MP3 piece without the ID3 tag HLS puts in front of it (its time). */
    internal fun withoutId3(bytes: ByteArray): ByteArray {
      var at = 0
      while (bytes.size - at >= 10 && bytes[at] == 'I'.code.toByte() && bytes[at + 1] == 'D'.code.toByte() && bytes[at + 2] == '3'.code.toByte()) {
        val size = ((bytes[at + 6].toInt() and 0x7f) shl 21) or ((bytes[at + 7].toInt() and 0x7f) shl 14) or
          ((bytes[at + 8].toInt() and 0x7f) shl 7) or (bytes[at + 9].toInt() and 0x7f)
        val footer = if (bytes[at + 5].toInt() and 0x10 != 0) 10 else 0
        at += 10 + size + footer
      }
      return if (at == 0) bytes else if (at >= bytes.size) ByteArray(0) else bytes.copyOfRange(at, bytes.size)
    }
  }
}
