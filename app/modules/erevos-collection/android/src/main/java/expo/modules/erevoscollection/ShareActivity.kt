// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.drawable.GradientDrawable
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.view.Gravity
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FilterInputStream
import java.io.InputStream

// Another app shares words, a link, a photo or a file with Erevos, from its Share: Erevos opens on
// Send to (app/share.tsx), once a space is open, by a link (erevos://share). Android lets Erevos
// read a shared photo or file only while this screen is open, so it is read here at once, and
// encrypted as it is read into the Collection's chunks (Sealer.kt), with a key made at random and
// kept in memory only (SharedIn.kt): no plain copy is written anywhere. The link says only the
// file's id, its name and its type. Send to's Collection then takes the chunks as they are; a chat
// reads the file from them (lib/share-in.ts), and they go once it is sent, with the next share,
// or with the panic button. A photo's size and a small picture of it are made here too, in memory,
// for the Collection, as the photo cannot be read again later. Nothing is decrypted while no space
// is open: the file waits, encrypted, as the link waits for the password.
//
// It lives in the Collection's module, beside the Sealer, though Send to takes a file to a chat
// with the Collection off too.
open class ShareActivity : Activity() {
  // Cancel on the encrypting screen: the file is not taken, and nothing of it stays.
  @Volatile private var stopped = false
  private var bar: ProgressBar? = null
  private var count: TextView? = null
  private var doing: TextView? = null

  // Whether what was handed in is encrypted as soon as this opens: ReviewActivity.kt asks first.
  protected open val takesAtOnce = true

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (takesAtOnce) take(intent, null)
  }

  // Encrypts what `shared` hands in and opens Send to with it. `review`: the photo or video another
  // camera just took, as ReviewActivity.kt hands it on, which Send to offers to put in the
  // Collection, its original then deleted from the gallery as the owner allows. It is cleaned as it
  // is read, as Erevos's own camera cleans its own (no place, no phone): a photo drawn anew
  // (CleanPhoto.kt, its Ultra HDR kept on Android 14 and later), a video's tracks copied into a new MP4 (VideoClean.kt).
  // Its link in the gallery stays here (SharedIn.kt), never in the app link, which says only
  // review=1.
  protected fun take(shared: Intent, review: Uri?) {
    // A big file takes a while to encrypt: not on the screen's own thread.
    Thread {
      // Throwable: a photo too large to draw runs out of memory (an Error), which would stop Erevos.
      val link = try {
        linkOf(shared, review)
      } catch (_: Throwable) {
        null
      }
      runOnUiThread {
        // What another camera took and could not be kept: said in a word, and Erevos stays closed.
        if (!stopped) {
          if (link == null && review != null) failed() else open(link)
        }
        finish()
      }
    }.start()
  }

  private fun failed() {
    val text = getSharedPreferences(TEXTS, MODE_PRIVATE).getString("reviewFailed", null)
      ?: "Erevos could not keep this photo or video. It is still in the gallery."
    runCatching { Toast.makeText(applicationContext, text, Toast.LENGTH_LONG).show() }
  }

  private fun open(link: Uri?) {
    try {
      if (link == null) throw IllegalStateException()
      startActivity(Intent(Intent.ACTION_VIEW, link).setPackage(packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (_: Exception) {
      packageManager.getLaunchIntentForPackage(packageName)?.let(::startActivity)
    }
  }

  // Several photos or files shared at once (Android's SEND_MULTIPLE), up to SharedIn.MOST_FILES:
  // each encrypted as one alone is, one after the other, and waiting under its own id. The link
  // names the first as for one alone (`sealed`) and the others by their ids alone (`more`): their
  // names and types wait beside their keys, as a link of twenty names would be too long. `left`:
  // how many did not come, too large, unreadable or past the most. The encrypting screen counts
  // them all as one, and its Cancel takes none.
  private fun linkOfMany(intent: Intent): Uri? {
    val streams = streamsOf(intent)
    val link = Uri.Builder().scheme("erevos").authority("share")
    link.appendQueryParameter("text", (intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString() ?: "").take(MOST_TEXT))
    if (streams.isEmpty()) return link.build()
    clearOld()
    val panics = SharedIn.panics
    val stop = { stopped || SharedIn.panics != panics }
    val taken = streams.take(SharedIn.MOST_FILES)
    val waiting = ArrayList<SharedIn.Waiting>()
    if (taken.size > 1) runOnUiThread { showProgress("encrypting") }
    for ((n, stream) in taken.withIndex()) {
      if (stop()) break
      // One that cannot be read or is too large is left out; the others come.
      runCatching { sealOne(stream, n, taken.size, stop) }.getOrNull()?.let(waiting::add)
      runOnUiThread { tell((n + 1) * 1000, taken.size * 1000) }
    }
    synchronized(SharedIn) {
      if (stop()) {
        // Cancel or the panic button while they were encrypted: nothing stays.
        for (file in waiting) {
          file.key.fill(0)
          file.thumb?.fill(0)
          for (n in 0 until file.count) File(filesDir, SealedFile.chunkName(file.id, n)).delete()
        }
        return null
      }
      for (file in waiting) SharedIn.add(applicationContext, file)
    }
    val left = streams.size - waiting.size
    if (left > 0) link.appendQueryParameter("left", left.toString())
    val first = waiting.firstOrNull() ?: return link.build()
    link.appendQueryParameter("sealed", first.id).appendQueryParameter("name", first.name).appendQueryParameter("mime", first.mime)
    if (waiting.size > 1) link.appendQueryParameter("more", waiting.drop(1).joinToString(",") { it.id })
    return link.build()
  }

  private fun sealOne(stream: Uri, at: Int, of: Int, stop: () -> Boolean): SharedIn.Waiting? {
    var name = ""
    var size = -1L
    contentResolver.query(stream, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { row ->
      if (row.moveToFirst()) {
        name = row.getString(0) ?: ""
        if (!row.isNull(1)) size = row.getLong(1)
      }
    }
    if (size > MOST_FILE) return null
    val mime = contentResolver.getType(stream) ?: ""
    val input = contentResolver.openInputStream(stream) ?: return null
    val sealed = input.use {
      Sealer(filesDir).seal(
        Most(it),
        size.coerceAtLeast(0),
        progress = { done, total -> if (total > 0) runOnUiThread { tell(at * 1000 + (done * 1000L / total).toInt().coerceIn(0, 1000), of * 1000) } },
        cancelled = stop,
      )
    }
    val photo = if (mime in PHOTOS) runCatching { photoOf(stream) }.getOrNull() else null
    return SharedIn.Waiting(sealed.id, sealed.key, sealed.chunk, sealed.count, sealed.size, photo?.w ?: 0, photo?.h ?: 0, photo?.thumb, null, name.ifBlank { stream.lastPathSegment ?: "" }.take(200), mime.take(100))
  }

  private fun linkOf(intent: Intent, review: Uri? = null): Uri? {
    if (review == null && intent.action == Intent.ACTION_SEND_MULTIPLE) return linkOfMany(intent)
    if (intent.action != Intent.ACTION_SEND) return null
    val link = Uri.Builder().scheme("erevos").authority("share")
    val text = (intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString() ?: "").take(MOST_TEXT)
    val subject = intent.getStringExtra(Intent.EXTRA_SUBJECT) ?: ""
    // A page from the browser: its address, and its title if the address alone was shared.
    link.appendQueryParameter("text", if (text.isBlank()) subject.take(MOST_TEXT) else text)
    val stream = streamOf(intent) ?: return link.build()
    // Only what a content provider gives: a file:// path could name Erevos's own private files, which
    // another app may not read, but would have Erevos read for it into the Collection.
    if (stream.scheme != "content") return link.build()
    clearOld()
    var name = ""
    var size = -1L
    contentResolver.query(stream, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { row ->
      if (row.moveToFirst()) {
        name = row.getString(0) ?: ""
        if (!row.isNull(1)) size = row.getLong(1)
      }
    }
    if (size > MOST_FILE) return link.appendQueryParameter("large", "1").build()
    var mime = intent.type?.takeIf { !it.contains('*') } ?: contentResolver.getType(stream) ?: ""
    val panics = SharedIn.panics
    // From another camera: cleaned first, in memory for a photo, in the cache for a video's moment.
    var cleaned: CleanPhoto.Clean? = null
    var cleanVideo: File? = null
    if (review != null) {
      // Only a JPEG photo or a video: drawn anew, a RAW (DNG) or HEIC photo would become a JPEG
      // while its original is offered for deleting; anything else would go in uncleaned.
      if (mime == "image/jpeg") {
        val bytes = try {
          contentResolver.openInputStream(stream)?.use { readAtMost(it, MOST_REVIEW_PHOTO) } ?: return null
        } catch (_: Sealer.TooLarge) {
          return link.appendQueryParameter("large", "1").build()
        }
        cleaned = try {
          CleanPhoto.of(bytes, 0)
        } finally {
          bytes.fill(0)
        }
        mime = "image/jpeg"
        name = jpegName(name)
      } else if (mime.startsWith("video/")) {
        // A long video takes a while to copy too: the same screen, with how far, and Cancel (#230 n4).
        if (size < 0 || size > SHOWN_FROM) runOnUiThread { showProgress("cleaning") }
        cleanVideo = try {
          VideoClean.of(
            this,
            stream,
            told = { far -> runOnUiThread { tell(far, VideoClean.WHOLE) } },
            cancelled = { stopped || SharedIn.panics != panics },
          )
        } catch (_: VideoClean.Cancelled) {
          // Cancel (or the panic button): the copy is already deleted, the original stays.
          return null
        } ?: return null
        mime = "video/mp4"
        name = mp4Name(name)
      } else {
        return null
      }
    }
    val clean = cleaned
    val input = when {
      clean != null -> ByteArrayInputStream(clean.bytes)
      cleanVideo != null -> cleanVideo.inputStream()
      else -> contentResolver.openInputStream(stream)
    } ?: return link.build()
    if (clean != null) size = clean.bytes.size.toLong() else if (cleanVideo != null) size = cleanVideo.length()
    val sealed = try {
      // A file that takes a while: a screen with how far it is, and Cancel.
      // After a video's copy its screen stays, saying it is encrypted now, however small the copy.
      val big = size < 0 || size > SHOWN_FROM
      runOnUiThread { if (big || bar != null) showProgress("encrypting") }
      input.use {
        Sealer(filesDir).seal(
          Most(it),
          size.coerceAtLeast(0),
          progress = { done, total -> runOnUiThread { tell(done, total) } },
          cancelled = { stopped || SharedIn.panics != panics },
        )
      }
    } catch (_: Sealer.TooLarge) {
      return link.appendQueryParameter("large", "1").build()
    } catch (_: Sealer.Cancelled) {
      // Cancel (or the panic button): the Sealer already deleted what it wrote.
      return null
    } finally {
      clean?.bytes?.fill(0)
      cleanVideo?.delete()
    }
    // A photo: its size as it shows, and its small picture, while it can still be read.
    val photo =
      if (clean != null) Photo(clean.width, clean.height, clean.thumb)
      else if (mime in PHOTOS) runCatching { photoOf(stream) }.getOrNull()
      else null
    val waiting = SharedIn.Waiting(sealed.id, sealed.key, sealed.chunk, sealed.count, sealed.size, photo?.w ?: 0, photo?.h ?: 0, photo?.thumb, review)
    synchronized(SharedIn) {
      if (SharedIn.panics != panics) {
        // The panic button while it was encrypted: nothing stays.
        sealed.key.fill(0)
        for (n in 0 until sealed.count) File(filesDir, SealedFile.chunkName(sealed.id, n)).delete()
        return null
      }
      SharedIn.put(applicationContext, waiting)
    }
    if (review != null) link.appendQueryParameter("review", "1")
    return link
      .appendQueryParameter("sealed", sealed.id)
      .appendQueryParameter("name", name.ifBlank { stream.lastPathSegment ?: "" }.take(200))
      .appendQueryParameter("mime", mime.take(100))
      .build()
  }

  // Over the app shared from, dimmed: what is being done, a bar of how far, and Cancel. `what`:
  // "cleaning" while a video from another camera is copied, then "encrypting", the same screen
  // with its words changed and its bar from the start again.
  private fun showProgress(what: String) {
    if (stopped || isFinishing) return
    val texts = getSharedPreferences(TEXTS, MODE_PRIVATE)
    val words = texts.getString(what, null) ?: if (what == "cleaning") "Removing the place and the phone from the video…" else "Encrypting it for Erevos…"
    val shown = bar
    if (shown != null) {
      doing?.text = words
      shown.isIndeterminate = true
      shown.progress = 0
      count?.text = ""
      return
    }
    val dp = resources.displayMetrics.density
    val card = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding((24 * dp).toInt(), (20 * dp).toInt(), (24 * dp).toInt(), (12 * dp).toInt())
      background = GradientDrawable().apply {
        setColor(Color.rgb(0x1e, 0x1f, 0x24))
        cornerRadius = 16 * dp
      }
    }
    val title = TextView(this).apply {
      text = words
      setTextColor(Color.WHITE)
      textSize = 17f
    }
    card.addView(title)
    val made = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
      isIndeterminate = true
      max = 1000
    }
    card.addView(made, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = (16 * dp).toInt() })
    val done = TextView(this).apply {
      setTextColor(Color.rgb(0xb0, 0xb3, 0xbb))
      textSize = 13f
    }
    card.addView(done)
    card.addView(Button(this, null, android.R.attr.borderlessButtonStyle).apply {
      text = texts.getString("cancel", null) ?: "Cancel"
      setTextColor(Color.rgb(0x8a, 0xb4, 0xf8))
      setOnClickListener {
        stopped = true
        isEnabled = false
      }
    }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { gravity = Gravity.END })
    val screen = FrameLayout(this).apply {
      setBackgroundColor(Color.argb(0x99, 0, 0, 0))
      addView(card, FrameLayout.LayoutParams((300 * dp).toInt(), FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER))
    }
    setContentView(screen)
    bar = made
    count = done
    doing = title
  }

  // How many of the file's pieces are encrypted, of how many it will be (0: not known); or how far
  // a video's copy is, in thousandths.
  private fun tell(done: Int, total: Int) {
    val shown = bar ?: return
    if (total > 0) {
      shown.isIndeterminate = false
      shown.progress = (done * 1000L / total).toInt().coerceIn(0, 1000)
      count?.text = "${(done * 100L / total).coerceIn(0, 100)} %"
    }
  }

  // Back is Cancel too while it is encrypted.
  @Deprecated("Deprecated in Java")
  override fun onBackPressed() {
    stopped = true
  }

  private class Photo(val w: Int, val h: Int, val thumb: ByteArray?)

  // The photo's size as it shows (turned as its EXIF says, as lib/photo.ts photoSize tells it), and
  // a JPEG of it whose shorter side is THUMB_SIDE pixels, drawn anew (as lib/collection-import.ts
  // draws one), all in memory.
  private fun photoOf(stream: Uri): Photo? {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    contentResolver.openInputStream(stream)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    val (w, h) = bounds.outWidth to bounds.outHeight
    if (w <= 0 || h <= 0) return null
    val orientation = runCatching {
      contentResolver.openInputStream(stream)?.use { ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL) }
    }.getOrNull() ?: ExifInterface.ORIENTATION_NORMAL
    val turned = orientation >= 5
    val thumb = runCatching { thumbOf(stream, w, h, orientation) }.getOrNull()
    return if (turned) Photo(h, w, thumb) else Photo(w, h, thumb)
  }

  private fun thumbOf(stream: Uri, w: Int, h: Int, orientation: Int): ByteArray? {
    var sample = 1
    while (minOf(w, h) / (sample * 2) >= THUMB_SIDE) sample *= 2
    val options = BitmapFactory.Options().apply { inSampleSize = sample }
    val decoded = contentResolver.openInputStream(stream)?.use { BitmapFactory.decodeStream(it, null, options) } ?: return null
    val scale = THUMB_SIDE.toFloat() / minOf(decoded.width, decoded.height)
    val matrix = Matrix()
    if (scale < 1f) matrix.postScale(scale, scale)
    when (orientation) {
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> { matrix.postRotate(90f); matrix.postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_TRANSVERSE -> { matrix.postRotate(-90f); matrix.postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(-90f)
    }
    val drawn = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
    try {
      val out = ByteArrayOutputStream()
      drawn.compress(Bitmap.CompressFormat.JPEG, 70, out)
      return out.toByteArray()
    } finally {
      if (drawn !== decoded) drawn.recycle()
      decoded.recycle()
    }
  }

  // Only another app's content: never a file or one of Erevos's own providers, which another app
  // could name to have Erevos read its own files into Send to.
  @Suppress("DEPRECATION")
  private fun streamOf(intent: Intent): Uri? {
    val stream =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
      else intent.getParcelableExtra(Intent.EXTRA_STREAM) as? Uri
    return stream?.takeIf(::othersContent)
  }

  // The same for several, each once.
  @Suppress("DEPRECATION")
  private fun streamsOf(intent: Intent): List<Uri> {
    val streams: List<Uri?>? =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
      else intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)
    return streams.orEmpty().filterNotNull().filter(::othersContent).distinct()
  }

  private fun othersContent(stream: Uri): Boolean {
    if (stream.scheme != "content") return false
    val authority = stream.authority ?: return false
    return authority != packageName && !authority.startsWith("$packageName.")
  }

  // What an Erevos before this left: a plain copy from a share that was never sent. And the file
  // of a share before this one, still waiting, encrypted: one share waits at a time.
  private fun clearOld() {
    cacheDir.listFiles { file -> file.name.startsWith(OLD_COPY) }?.forEach { it.delete() }
    SharedIn.dropAll(applicationContext)
  }

  // A photo from another camera, read into memory: larger than `most`, Sealer.TooLarge.
  private fun readAtMost(input: InputStream, most: Int): ByteArray {
    val out = ByteArrayOutputStream()
    val buffer = ByteArray(1 shl 16)
    while (true) {
      val got = input.read(buffer)
      if (got < 0) break
      if (out.size() + got > most) throw Sealer.TooLarge()
      out.write(buffer, 0, got)
    }
    return out.toByteArray()
  }

  // The name a cleaned photo or video goes by: its own with the extension of what it is now.
  private fun jpegName(name: String) = name.substringBeforeLast('.', name).ifBlank { "photo" } + ".jpg"
  private fun mp4Name(name: String) = name.substringBeforeLast('.', name).ifBlank { "video" } + ".mp4"

  // The file, read up to MOST_FILE bytes: longer, Sealer.TooLarge, and what was encrypted goes.
  private class Most(input: InputStream) : FilterInputStream(input) {
    private var total = 0L

    override fun read(): Int {
      val byte = super.read()
      if (byte >= 0) count(1)
      return byte
    }

    override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
      val got = super.read(buffer, offset, length)
      if (got > 0) count(got)
      return got
    }

    private fun count(read: Int) {
      total += read
      if (total > MOST_FILE) throw Sealer.TooLarge()
    }
  }

  companion object {
    // Where Erevos keeps the words of the encrypting screen (keepTexts), and of ReviewActivity.kt's.
    const val TEXTS = "erevos-share-texts"
    // Files up to this size are encrypted too quickly to show a screen for.
    private const val SHOWN_FROM = 16L * 1000 * 1000

    fun keepTexts(context: Context, texts: Map<String, String>) {
      val keep = context.getSharedPreferences(TEXTS, Context.MODE_PRIVATE).edit()
      for (name in listOf("encrypting", "cleaning", "cancel", "reviewKeep", "reviewClose", "reviewFailed")) texts[name]?.take(200)?.let { keep.putString(name, it) }
      keep.apply()
    }

    // As an Erevos before this named its plain copies, and lib/collection-out.ts names a photo's.
    private const val OLD_COPY = "erevos-shared-"
    // As the Collection keeps at most (MOST_CHUNKS chunks of 1 MiB, lib/collection-data.ts
    // MAX_COLLECTION_FILE), and the words a message holds. A chat sends at most 200 MB
    // (lib/attachments.ts MAX_FILE): Send to offers a larger file only to the Collection.
    private val MOST_FILE = SealedFile.MOST_CHUNKS.toLong() * SealedFile.room(1 shl 20)
    private const val MOST_TEXT = 64 * 1024
    // As lib/collection-import.ts THUMB_SIDE and isPhotoType.
    private const val THUMB_SIDE = 256
    private val PHOTOS = setOf("image/jpeg", "image/png", "image/gif", "image/webp")
    // A photo from another camera is read whole into memory to be cleaned: at most this much.
    private const val MOST_REVIEW_PHOTO = 128 * 1024 * 1024
  }
}
