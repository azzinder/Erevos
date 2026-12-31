// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.util.Base64
import androidx.annotation.OptIn
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.util.UnstableApi
import androidx.media3.effect.Presentation
import androidx.media3.transformer.Composition
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.Transformer
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * A video cut to a part of it, or made smaller, before it is sent (lib/video-cut.ts), on the phone
 * alone. Only of the copy the app made in its own cache to send: any other place is refused. What
 * comes out is another file there, which says nothing of where, when or with what it was filmed
 * (VideoClean.kt); the caller deletes both.
 */
@OptIn(UnstableApi::class)
internal object VideoCut {
  @Volatile private var done = -1
  @Volatile private var stop = false

  fun progress(): Int = done

  fun cancel() {
    stop = true
  }

  // The copy `link` names, in Erevos's own cache, and nothing else.
  private fun own(context: Context, link: String): File {
    val file = File(Uri.parse(link).takeIf { it.scheme == "file" }?.path ?: throw IOException("Not a copy of Erevos's")).canonicalFile
    if (!file.path.startsWith(context.cacheDir.canonicalPath + File.separator) || !file.isFile) throw IOException("Not a copy of Erevos's")
    return file
  }

  /** How long it is, its picture's size as it shows, and `count` small pictures along it (JPEG in base64). */
  fun look(context: Context, link: String, count: Int): Map<String, Any> {
    val file = own(context, link)
    val from = MediaMetadataRetriever()
    try {
      from.setDataSource(file.path)
      val number = { key: Int -> from.extractMetadata(key)?.toLongOrNull() ?: 0L }
      val ms = number(MediaMetadataRetriever.METADATA_KEY_DURATION)
      val w = number(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)
      val h = number(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)
      val turned = number(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION) % 180 != 0L
      if (ms <= 0 || w <= 0 || h <= 0) throw IOException("Not a video")
      val shots = (0 until count.coerceIn(1, 12)).map { n ->
        val at = ms * 1000 * (2 * n + 1) / (2 * count)
        val side = 160
        val shot = runCatching {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) from.getScaledFrameAtTime(at, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, side, side)
          else from.getFrameAtTime(at, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)?.let { whole ->
            val scale = side.toFloat() / maxOf(whole.width, whole.height)
            Bitmap.createScaledBitmap(whole, (whole.width * scale).toInt().coerceAtLeast(1), (whole.height * scale).toInt().coerceAtLeast(1), true)
          }
        }.getOrNull()
        shot?.let {
          val out = ByteArrayOutputStream()
          it.compress(Bitmap.CompressFormat.JPEG, 60, out)
          it.recycle()
          Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        } ?: ""
      }
      return mapOf("ms" to ms.toDouble(), "w" to (if (turned) h else w).toInt(), "h" to (if (turned) w else h).toInt(), "size" to file.length().toDouble(), "shots" to shots)
    } finally {
      runCatching { from.release() }
    }
  }

  /**
   * The part from `from` to `to`, ms, its picture's shorter side at most `side` (0: as it is): the
   * link of a new file, or null when cancelled. Throws when the phone cannot. One at a time.
   */
  @Synchronized
  fun make(context: Context, link: String, from: Long, to: Long, side: Int): String? {
    val file = own(context, link)
    stop = false
    done = 0
    val out = File(context.cacheDir, "erevos-cut-${java.util.UUID.randomUUID()}.mp4")
    val thread = HandlerThread("erevos-video-cut").apply { start() }
    val here = Handler(thread.looper)
    var working: Transformer? = null
    try {
      val ended = CountDownLatch(1)
      var failed: Exception? = null
      here.post {
        try {
          val made = Transformer.Builder(context)
            .setLooper(thread.looper)
            // Only a smaller picture is made anew: a cut alone keeps the picture as it was filmed.
            .apply { if (side > 0) setVideoMimeType(MimeTypes.VIDEO_H264).setAudioMimeType(MimeTypes.AUDIO_AAC) }
            .experimentalSetTrimOptimizationEnabled(side == 0)
            .addListener(object : Transformer.Listener {
              override fun onCompleted(composition: Composition, exportResult: ExportResult) = ended.countDown()

              override fun onError(composition: Composition, exportResult: ExportResult, exportException: ExportException) {
                failed = exportException
                ended.countDown()
              }
            })
            .build()
          working = made
          val part = MediaItem.ClippingConfiguration.Builder().setStartPositionMs(from.coerceAtLeast(0))
          if (to > from) part.setEndPositionMs(to)
          val item = EditedMediaItem.Builder(MediaItem.Builder().setUri(Uri.fromFile(file)).setClippingConfiguration(part.build()).build())
            .setEffects(if (side > 0) Effects(emptyList(), listOf(Presentation.createForShortSide(side))) else Effects.EMPTY)
            .build()
          val whole = Composition.Builder(EditedMediaItemSequence.Builder(item).build())
          if (side > 0) whole.setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL)
          made.start(whole.build(), out.absolutePath)
          val holder = ProgressHolder()
          here.postDelayed(object : Runnable {
            override fun run() {
              if (ended.count == 0L) return
              if (made.getProgress(holder) == Transformer.PROGRESS_STATE_AVAILABLE) done = (holder.progress * 9 / 10).coerceIn(0, 90)
              here.postDelayed(this, 400)
            }
          }, 400)
        } catch (e: Exception) {
          failed = e
          ended.countDown()
        }
      }
      while (!ended.await(300, TimeUnit.MILLISECONDS)) if (stop) break
      if (stop) return null
      failed?.let { throw IOException("The phone could not make it", it) }
      if (!out.isFile || out.length() == 0L) throw IOException("Nothing was made")
      val clean = VideoClean.of(context, Uri.fromFile(out), told = { far -> done = 90 + far * 10 / VideoClean.WHOLE }, cancelled = { stop }) ?: throw IOException("The phone could not make it")
      return Uri.fromFile(clean).toString()
    } catch (_: VideoClean.Cancelled) {
      return null
    } finally {
      val last = working
      if (stop && last != null) here.post { runCatching { last.cancel() } }
      thread.quitSafely()
      out.delete()
      done = -1
    }
  }
}
