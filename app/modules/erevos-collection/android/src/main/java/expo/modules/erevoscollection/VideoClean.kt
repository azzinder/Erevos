// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import java.io.File
import java.nio.ByteBuffer
import java.util.UUID

/**
 * A video another camera took (ReviewActivity.kt), copied into a new MP4 that holds its picture and
 * its sound and nothing else: no place it was filmed, no phone, no maker's notes. Its tracks are
 * copied as they are, sample by sample, not encoded again, so nothing of its quality is lost; only
 * which way up it shows goes with them. The copy is in the camera's cache folder (an MP4 needs a
 * file to be written, as Erevos's own camera's videos do: CameraPreview.kt), for the caller to
 * encrypt and delete at once; whatever is left there goes as Erevos starts (lib/camera-cache.ts).
 * Android's muxer writes the moment of the copy as the video's time, never the moment it was filmed.
 * A long video takes a while: how far the copy is goes to `told` (thousandths of its length, as the
 * samples' times reach it), and `cancelled` stops it between two samples, the copy deleted.
 */
internal object VideoClean {
  // As CameraPreview.kt CAMERA_FOLDER.
  private const val FOLDER = "Camera"
  // The largest sample at first; larger where a track says its own are.
  private const val BUFFER = 4 * 1024 * 1024
  // How far, in thousandths.
  const val WHOLE = 1000

  /** Cancel (or the panic button) while the video was copied: nothing of the copy stays. */
  class Cancelled : Exception()

  /**
   * The cleaned copy of the video `uri` names, or null when it cannot be read as one. Throws
   * Cancelled once `cancelled` says so.
   */
  fun of(
    context: Context,
    uri: Uri,
    told: (Int) -> Unit = {},
    cancelled: () -> Boolean = { false },
  ): File? {
    val folder = File(context.cacheDir, FOLDER).apply { mkdirs() }
    val out = File(folder, "erevos-camera-${UUID.randomUUID()}.mp4")
    val extractor = MediaExtractor()
    var muxer: MediaMuxer? = null
    var whole = false
    try {
      extractor.setDataSource(context, uri, null)
      val made = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      muxer = made
      val tracks = HashMap<Int, Int>()
      var rotation = 0
      var most = BUFFER
      // The video's length: its longest track's (0: not said, and how far is not told).
      var length = 0L
      for (i in 0 until extractor.trackCount) {
        val format = extractor.getTrackFormat(i)
        val mime = format.getString(MediaFormat.KEY_MIME) ?: continue
        if (!mime.startsWith("video/") && !mime.startsWith("audio/")) continue
        if (mime.startsWith("video/") && format.containsKey(MediaFormat.KEY_ROTATION)) rotation = format.getInteger(MediaFormat.KEY_ROTATION)
        if (format.containsKey(MediaFormat.KEY_MAX_INPUT_SIZE)) most = maxOf(most, format.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE))
        if (format.containsKey(MediaFormat.KEY_DURATION)) length = maxOf(length, format.getLong(MediaFormat.KEY_DURATION))
        tracks[i] = made.addTrack(format)
        extractor.selectTrack(i)
      }
      if (tracks.isEmpty()) return null
      made.setOrientationHint(((rotation % 360) + 360) % 360)
      made.start()
      val buffer = ByteBuffer.allocate(most)
      val info = MediaCodec.BufferInfo()
      var shown = -1
      while (true) {
        if (cancelled()) throw Cancelled()
        val track = extractor.sampleTrackIndex
        if (track < 0) break
        val to = tracks[track]
        info.size = extractor.readSampleData(buffer, 0)
        if (info.size < 0) break
        if (to != null) {
          info.offset = 0
          info.presentationTimeUs = extractor.sampleTime
          info.flags = if (extractor.sampleFlags and MediaExtractor.SAMPLE_FLAG_SYNC != 0) MediaCodec.BUFFER_FLAG_KEY_FRAME else 0
          made.writeSampleData(to, buffer, info)
          if (length > 0) {
            val far = (info.presentationTimeUs.coerceIn(0, length) * WHOLE / length).toInt()
            if (far > shown) {
              shown = far
              told(far)
            }
          }
        }
        buffer.clear()
        extractor.advance()
      }
      made.stop()
      whole = out.length() > 0
      return if (whole) out else null
    } catch (stop: Cancelled) {
      throw stop
    } catch (_: Exception) {
      return null
    } finally {
      runCatching { muxer?.release() }
      extractor.release()
      if (!whole) out.delete()
    }
  }
}
