// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.annotation.RequiresApi
import java.io.IOException

/**
 * A photo or video of the Collection written into the phone's gallery too (lib/collection-gallery.ts,
 * the owner's choice for what Erevos's camera takes): read from its chunks and decrypted a piece at
 * a time straight into the gallery's own file, with no plain copy anywhere else. Android 10 and
 * later, where an app adds its own photos and videos to the gallery with no permission: a photo
 * into Pictures/Erevos, a video into Movies/Erevos. Until it is whole it is pending, which no other
 * app sees; should writing it fail, what was written goes. Out there it is not encrypted: any app
 * that may see the gallery sees it, and so does whatever the gallery copies to.
 */
internal object Gallery {
  private const val FOLDER = "Erevos"
  private const val BLOCK = 256 * 1024

  /** Whether the gallery takes a file from Erevos here: Android 10 and later. */
  val available: Boolean get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q

  /** Writes `file` (its key zeroed after) into the gallery as `name`, of type `mime`, taken at `taken` (ms, 0 if not known): its link there. */
  fun save(context: Context, file: SealedFile, name: String, mime: String, taken: Long): Uri {
    try {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw IOException("Android 10 or later is needed")
      return write(context, file, name, mime, taken)
    } finally {
      file.close()
    }
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun write(context: Context, file: SealedFile, name: String, mime: String, taken: Long): Uri {
    val video = mime.startsWith("video/")
    if (!video && !mime.startsWith("image/")) throw IllegalArgumentException("Only a photo or a video goes to the gallery")
    if (name.isEmpty() || name.length > 255 || name.any { it == '/' || it < ' ' }) throw IllegalArgumentException("Not a file name")
    val resolver = context.contentResolver
    val where = if (video) MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) else MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
    val values = ContentValues().apply {
      put(MediaStore.MediaColumns.DISPLAY_NAME, name)
      put(MediaStore.MediaColumns.MIME_TYPE, mime)
      put(MediaStore.MediaColumns.RELATIVE_PATH, (if (video) Environment.DIRECTORY_MOVIES else Environment.DIRECTORY_PICTURES) + "/" + FOLDER)
      if (taken > 0) put(MediaStore.MediaColumns.DATE_TAKEN, taken)
      put(MediaStore.MediaColumns.IS_PENDING, 1)
    }
    val uri = resolver.insert(where, values) ?: throw IOException("The gallery did not take it")
    try {
      val reader = file.reader(context.filesDir)
      try {
        val out = resolver.openOutputStream(uri, "w") ?: throw IOException("The gallery did not take it")
        // What passes through here plain is zeroed once written, as the reader's chunk is as it closes.
        val buffer = ByteArray(BLOCK)
        try {
          out.use {
            var at = 0L
            while (at < reader.size) {
              val got = reader.read(at, buffer, 0, minOf(BLOCK.toLong(), reader.size - at).toInt())
              if (got <= 0) throw IOException("The file ended early")
              it.write(buffer, 0, got)
              at += got
            }
          }
        } finally {
          buffer.fill(0)
        }
      } finally {
        reader.close()
      }
      resolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
      return uri
    } catch (e: Exception) {
      runCatching { resolver.delete(uri, null, null) }
      throw e
    }
  }
}
