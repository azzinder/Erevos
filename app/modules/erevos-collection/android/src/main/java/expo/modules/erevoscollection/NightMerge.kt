// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.io.ByteArrayOutputStream
import java.io.IOException

/**
 * Erevos's own night photo (#230) on the phone: the photos the camera took one after another
 * (CameraPreview.kt takeStacked), as JPEG bytes in memory, drawn into one by NightStack.kt and
 * written as a JPEG with nothing but its picture, still unturned and uncut (CleanPhoto.kt turns and
 * cuts it, as it does every photo). All in memory: nothing is written anywhere.
 *
 * A photo larger than MOST_PIXELS is drawn at half its width and height, so that the sums fit the
 * memory Erevos has; likewise where what they need (NEED a pixel) and RESERVE are more than the memory
 * left. How large the photos were and the one made are told back, for the debug log.
 */
object NightMerge {
  private const val MOST_PIXELS = 16_000_000
  private const val SMALL = 8
  private const val HALF = 2

  // Erevos's own memory a pixel takes while merging: the sums (7 bytes), the reference's brightness at
  // half size and one other's (1 byte each), and some to spare; and what is kept free beside them.
  private const val NEED = 10L
  private const val RESERVE = 32L * 1024 * 1024

  /** The merged photo (a JPEG), how large the photos taken were, and how large it is. */
  class Made(val bytes: ByteArray, val takenWidth: Int, val takenHeight: Int, val width: Int, val height: Int)

  /** The photos `jpegs` (at least two) merged, as a JPEG of `quality`; `progress` hears 0 to 100. */
  fun of(jpegs: List<ByteArray>, quality: Int = 95, progress: (Int) -> Unit = {}): Made {
    require(jpegs.size >= 2) { "Fewer than two photos" }
    val photos = jpegs.take(NightStack.MOST_PHOTOS)
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(photos[0], 0, photos[0].size, bounds)
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw IOException("The photo could not be read")
    var sample = 1
    val free = Runtime.getRuntime().let { it.maxMemory() - (it.totalMemory() - it.freeMemory()) }
    while ((bounds.outWidth / sample).toLong() * (bounds.outHeight / sample) > MOST_PIXELS ||
      (bounds.outWidth / sample).toLong() * (bounds.outHeight / sample) * NEED > free - RESERVE
    ) {
      sample *= 2
      if (sample > 8) throw IOException("Not enough memory for a night photo")
    }
    fun draw(jpeg: ByteArray, by: Int): Bitmap =
      BitmapFactory.decodeByteArray(jpeg, 0, jpeg.size, BitmapFactory.Options().apply {
        inSampleSize = by
        inPreferredConfig = Bitmap.Config.ARGB_8888
      }) ?: throw IOException("A photo could not be read")

    // Small copies (an eighth) of each, to find the sharpest and each one's rough shift. Then only
    // the reference and one other are drawn whole at a time.
    val small = photos.map { jpeg ->
      val bitmap = draw(jpeg, sample * SMALL)
      try {
        lumaAt(bitmap, 1)
      } finally {
        bitmap.recycle()
      }
    }
    if (small.any { it.second != small[0].second || it.third != small[0].third }) throw IOException("The photos differ in size")
    val sharpness = small.map { (luma, w, h) -> NightStack.sharpness(luma, w, h) }
    val reference = sharpness.indices.maxByOrNull { sharpness[it] } ?: 0
    progress(10)

    val ref = draw(photos[reference], sample)
    try {
      val width = ref.width
      val height = ref.height
      val refHalf = lumaAt(ref, HALF)
      val sum = NightStack.Sum(width, height)
      val refRow = IntArray(width)
      val row = IntArray(width)
      for (y in 0 until height) {
        ref.getPixels(refRow, 0, width, 0, y, width, 1)
        sum.add(y, refRow, null, 0, reference = true)
      }
      var done = 0
      for (i in photos.indices) {
        if (i == reference) continue
        val photo = draw(photos[i], sample)
        try {
          if (photo.width != width || photo.height != height) throw IOException("The photos differ in size")
          val (refSmall, w, h) = small[reference]
          val rough = NightStack.shiftOf(refSmall, small[i].first, w, h, range = 6) ?: intArrayOf(0, 0)
          // Nearer: at half size, around the rough shift.
          val half = lumaAt(photo, HALF)
          val scale = SMALL / HALF
          val fine = NightStack.shiftOf(refHalf.first, half.first, refHalf.second, refHalf.third, range = 3, fromX = rough[0] * scale, fromY = rough[1] * scale, step = 2)
            ?: intArrayOf(rough[0] * scale, rough[1] * scale)
          val dx = fine[0] * HALF
          val dy = fine[1] * HALF
          for (y in 0 until height) {
            val from = y + dy
            if (from < 0 || from >= height) continue
            ref.getPixels(refRow, 0, width, 0, y, width, 1)
            photo.getPixels(row, 0, width, 0, from, width, 1)
            sum.add(y, refRow, row, dx, reference = false)
          }
        } finally {
          photo.recycle()
        }
        done++
        progress(10 + 75 * done / (photos.size - 1))
      }

      // Lifted by how bright the reference is on the whole.
      val refLuma = small[reference].first
      val lift = NightStack.liftOf(if (refLuma.isEmpty()) 128 else (refLuma.sum() / refLuma.size))
      val out = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      try {
        val line = IntArray(width)
        for (y in 0 until height) {
          sum.row(y, lift, line)
          out.setPixels(line, 0, width, 0, y, width, 1)
        }
        progress(90)
        val bytes = ByteArrayOutputStream(photos[0].size)
        if (!out.compress(Bitmap.CompressFormat.JPEG, quality, bytes)) throw IOException("The photo could not be drawn")
        return Made(bytes.toByteArray(), bounds.outWidth, bounds.outHeight, width, height)
      } finally {
        out.recycle()
      }
    } finally {
      ref.recycle()
    }
  }

  // The brightness of `bitmap` drawn `by` times smaller, with its width and height.
  private fun lumaAt(bitmap: Bitmap, by: Int): Triple<IntArray, Int, Int> {
    val w = maxOf(1, bitmap.width / by)
    val h = maxOf(1, bitmap.height / by)
    val scaled = Bitmap.createScaledBitmap(bitmap, w, h, true)
    try {
      val pixels = IntArray(w * h)
      scaled.getPixels(pixels, 0, w, 0, 0, w, h)
      return Triple(NightStack.lumaOf(pixels), w, h)
    } finally {
      if (scaled !== bitmap) scaled.recycle()
    }
  }
}
