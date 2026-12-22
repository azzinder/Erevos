// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.content.Context
import android.media.MediaCodecInfo
import android.media.MediaDataSource
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import android.os.Handler
import android.os.HandlerThread
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.util.Clock
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.BaseDataSource
import androidx.media3.datasource.DataSource
import androidx.media3.datasource.DataSourceBitmapLoader
import androidx.media3.datasource.DataSpec
import androidx.media3.effect.Presentation
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.transformer.Composition
import androidx.media3.transformer.DefaultAssetLoaderFactory
import androidx.media3.transformer.DefaultDecoderFactory
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.Transformer
import java.io.File
import java.io.FileInputStream
import java.io.FileNotFoundException
import java.io.IOException
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * A video of the Collection made into one every TV that plays from the network takes (#260): an
 * MP4 of H.264 (8-bit, not HDR) with AAC sound, at most 1080p on its short side. A phone's own
 * camera films HEVC, often 10-bit HDR (HLG), which many TVs refuse ("codec not supported"), as
 * they refuse WebM, MKV and the sound of some videos. What is already such an MP4 goes as it is;
 * anything else is made anew by AndroidX Media3's Transformer, with the phone's own encoder (an
 * HDR video toned down to ordinary colours), which takes a while: how far it is is progress().
 *
 * The video is read decrypted from its chunks, as it is played. The new copy is written, as the
 * encoder must, into the app's own cache (folder "Cast", which no other app can read), and as soon
 * as it is whole it is encrypted into chunks of its own with a new key that is only in memory
 * (Sealer.kt), and the plain copy deleted; the chunks are deleted when the TV stops (Cast.kt) and
 * whatever is left of either goes as Erevos starts (lib/camera-cache.ts) and before each new one.
 * So while it is made (minutes, for a long video) the whole video is in that folder unencrypted,
 * and stays there, should Android close Erevos meanwhile, until Erevos starts again: the guide
 * says so.
 */
@OptIn(UnstableApi::class)
internal object CastConvert {
  /** The cache folder of the copies being made, and of their chunks. */
  const val FOLDER = "Cast"

  // Where the copy being made is, in hundredths; -1 when none is being made.
  @Volatile private var done = -1
  // How many cancels there have been (a lock, the panic button, the sheet closed): a give that
  // began before one is not done, however far it got, so no cancel is lost between its steps.
  private val cancels = java.util.concurrent.atomic.AtomicInteger(0)
  @Volatile private var working: Transformer? = null
  @Volatile private var handler: Handler? = null

  /** How far the video being made over is, 0 to 100; -1 when none is. */
  fun progress(): Int = done

  /** What a give to a TV takes as it begins, for stillWanted(). */
  fun ticket(): Int = cancels.get()

  /** Whether no cancel came since `ticket` was taken. */
  fun stillWanted(ticket: Int): Boolean = cancels.get() == ticket

  /** Stops making it over, and any give to a TV that began before: convert() then gives null. */
  fun cancel() {
    cancels.incrementAndGet()
    val transformer = working
    handler?.post { runCatching { transformer?.cancel() } }
  }

  /** What a video is, for a TV: whether it must be made over, and whether it is larger than 1080p. */
  class Look(val convert: Boolean, val large: Boolean)

  /**
   * Whether `file` (of kind `mime`) must be made over for a TV: anything but an MP4 whose picture
   * is H.264, 8-bit and not HDR, and whose sound (if any) is AAC or MP3. A video that cannot be read
   * here is given as it is: the TV says what it says.
   */
  fun look(folder: File, file: SealedFile, mime: String): Look {
    val extractor = MediaExtractor()
    val source = SealedMediaSource(file, folder)
    try {
      extractor.setDataSource(source)
      var convert = mime != "video/mp4"
      var large = false
      for (i in 0 until extractor.trackCount) {
        val format = extractor.getTrackFormat(i)
        val kind = format.getString(MediaFormat.KEY_MIME).orEmpty()
        if (kind.startsWith("video/")) {
          if (kind != MimeTypes.VIDEO_H264) convert = true
          val profile = if (format.containsKey(MediaFormat.KEY_PROFILE)) format.getInteger(MediaFormat.KEY_PROFILE) else 0
          if (profile >= MediaCodecInfo.CodecProfileLevel.AVCProfileHigh10 && kind == MimeTypes.VIDEO_H264) convert = true
          val transfer = if (format.containsKey(MediaFormat.KEY_COLOR_TRANSFER)) format.getInteger(MediaFormat.KEY_COLOR_TRANSFER) else 0
          if (transfer == MediaFormat.COLOR_TRANSFER_HLG || transfer == MediaFormat.COLOR_TRANSFER_ST2084) convert = true
          val width = if (format.containsKey(MediaFormat.KEY_WIDTH)) format.getInteger(MediaFormat.KEY_WIDTH) else 0
          val height = if (format.containsKey(MediaFormat.KEY_HEIGHT)) format.getInteger(MediaFormat.KEY_HEIGHT) else 0
          if (minOf(width, height) > 1080) large = true
        } else if (kind.startsWith("audio/")) {
          if (kind != MimeTypes.AUDIO_AAC && kind != MimeTypes.AUDIO_MPEG) convert = true
        }
      }
      // A large picture is made smaller only when it is made anew anyway: most TVs play 4K H.264.
      return Look(convert, large)
    } catch (_: Exception) {
      return Look(false, false)
    } finally {
      runCatching { extractor.release() }
      source.close()
    }
  }

  /**
   * `file` made over for a TV, encrypted into chunks of its own in `chunks()`: null when
   * cancelled. Throws when it could not be. Only one at a time.
   */
  @Synchronized
  fun convert(context: Context, folder: File, file: SealedFile, look: Look, ticket: Int): SealedFile? {
    val cancelled = { !stillWanted(ticket) }
    if (cancelled()) return null
    done = 0
    clean(context)
    val dir = File(context.cacheDir, FOLDER).apply { mkdirs() }
    val plain = File(dir, "tv-${Cast.hex(ByteArray(8).also { java.security.SecureRandom().nextBytes(it) })}.mp4")
    val thread = HandlerThread("erevos-cast-convert").apply { start() }
    val here = Handler(thread.looper)
    handler = here
    try {
      val ended = CountDownLatch(1)
      var failed: Exception? = null
      here.post {
        try {
          val read = DataSource.Factory { SealedSource(file, folder) }
          val transformer = Transformer.Builder(context)
            .setLooper(thread.looper)
            .setVideoMimeType(MimeTypes.VIDEO_H264)
            .setAudioMimeType(MimeTypes.AUDIO_AAC)
            .setAssetLoaderFactory(
              DefaultAssetLoaderFactory(
                context,
                DefaultDecoderFactory.Builder(context).setEnableDecoderFallback(true).build(),
                Clock.DEFAULT,
                DefaultMediaSourceFactory(read),
                DataSourceBitmapLoader(context),
              ),
            )
            .addListener(object : Transformer.Listener {
              override fun onCompleted(composition: Composition, exportResult: ExportResult) {
                ended.countDown()
              }

              override fun onError(composition: Composition, exportResult: ExportResult, exportException: ExportException) {
                failed = exportException
                ended.countDown()
              }
            })
            .build()
          working = transformer
          val effects = if (look.large) Effects(emptyList(), listOf(Presentation.createForShortSide(1080))) else Effects.EMPTY
          val item = EditedMediaItem.Builder(MediaItem.fromUri(Uri.parse("erevos-cast://video"))).setEffects(effects).build()
          val composition = Composition.Builder(EditedMediaItemSequence.Builder(item).build())
            .setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL)
            .build()
          transformer.start(composition, plain.absolutePath)
          val holder = ProgressHolder()
          val tick = object : Runnable {
            override fun run() {
              if (ended.count == 0L) return
              if (transformer.getProgress(holder) == Transformer.PROGRESS_STATE_AVAILABLE) done = holder.progress.coerceIn(0, 99)
              here.postDelayed(this, 500)
            }
          }
          here.postDelayed(tick, 500)
        } catch (e: Exception) {
          failed = e
          ended.countDown()
        }
      }
      // A cancel stops the Transformer, which then tells neither: so the wait looks at it too.
      while (!ended.await(500, TimeUnit.MILLISECONDS)) {
        if (cancelled()) break
      }
      if (cancelled()) return null
      failed?.let { throw IOException("Could not be made for the TV", it) }
      if (!plain.isFile || plain.length() == 0L) throw IOException("Nothing was made")
      val sealed = FileInputStream(plain).use { input ->
        Sealer(chunks(context)).seal(input, plain.length(), cancelled = cancelled)
      }
      try {
        return SealedFile(sealed.id, sealed.key, sealed.chunk, sealed.count, sealed.size)
      } finally {
        sealed.key.fill(0)
      }
    } catch (_: Sealer.Cancelled) {
      return null
    } finally {
      plain.delete()
      working = null
      handler = null
      thread.quitSafely()
      done = -1
    }
  }

  /** The folder of the made-over copies' chunks. */
  fun chunks(context: Context): File = File(File(context.cacheDir, FOLDER), "chunks").apply { mkdirs() }

  /** Deletes every copy made over, plain or encrypted. Never throws. */
  fun clean(context: Context) {
    runCatching { File(context.cacheDir, FOLDER).deleteRecursively() }
  }

  // The video, decrypted from its chunks as the extractor asks, at any place.
  private class SealedMediaSource(private val file: SealedFile, folder: File) : MediaDataSource() {
    private val reader = file.reader(folder)

    @Synchronized
    override fun readAt(position: Long, buffer: ByteArray, offset: Int, size: Int): Int {
      if (position >= file.size) return -1
      if (size == 0) return 0
      return reader.read(position, buffer, offset, minOf(size.toLong(), file.size - position).toInt())
    }

    override fun getSize(): Long = file.size

    @Synchronized
    override fun close() {
      reader.close()
    }
  }

  // The video for the Transformer, as Playing.kt's SealedDataSource gives it to the player.
  private class SealedSource(private val file: SealedFile, private val folder: File) : BaseDataSource(false) {
    private var uri: Uri? = null
    private var reader: SealedFile.Reader? = null
    private var position = 0L
    private var left = 0L
    private var opened = false

    override fun open(dataSpec: DataSpec): Long {
      if (dataSpec.uri.scheme != "erevos-cast") throw FileNotFoundException("Not the video")
      uri = dataSpec.uri
      transferInitializing(dataSpec)
      if (dataSpec.position > file.size) throw IOException("Past the end")
      reader = file.reader(folder)
      position = dataSpec.position
      val rest = file.size - position
      left = if (dataSpec.length == C.LENGTH_UNSET.toLong()) rest else minOf(dataSpec.length, rest)
      opened = true
      transferStarted(dataSpec)
      return left
    }

    override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
      if (length == 0) return 0
      if (left == 0L) return C.RESULT_END_OF_INPUT
      val r = reader ?: throw FileNotFoundException("Closed")
      val got = r.read(position, buffer, offset, minOf(length.toLong(), left).toInt())
      if (got < 0) return C.RESULT_END_OF_INPUT
      position += got
      left -= got
      bytesTransferred(got)
      return got
    }

    override fun getUri(): Uri? = uri

    override fun close() {
      uri = null
      reader?.close()
      reader = null
      if (opened) {
        opened = false
        transferEnded()
      }
    }
  }
}
