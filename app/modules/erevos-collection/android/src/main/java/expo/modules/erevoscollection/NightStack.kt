// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import kotlin.math.abs
import kotlin.math.pow

/**
 * Erevos's own night photo (#230), for phones whose maker gives no Night: the sums behind it, on
 * plain arrays of pixels (0xAARRGGBB) so that they run and are checked anywhere (NightMerge.kt
 * draws the photos into them on the phone).
 *
 * Several photos of the same moment are taken one after another. Each is moved onto the sharpest
 * one (the reference) by the shift that fits best, found first on small copies and then nearer the
 * full size; then each pixel is the mean of the photos where they agree with the reference, so the
 * noise of the dark falls by about the square root of their number, and where something moved (a
 * person walking, a branch) the photo that disagrees there counts less or not at all, and leaves no
 * ghost. Last the dark parts are lifted a little, more the darker the photo is.
 *
 * Nothing here is anyone else's code: a shift by the least absolute differences, a mean, a curve.
 */
object NightStack {
  /** How much a photo counts at a pixel at most (the reference always counts this much). */
  const val FULL = 16

  // Where a photo stops counting: below AGREE (in steps of brightness, 0 to 255) it counts fully, above
  // DISAGREE not at all, and in between less and less.
  const val AGREE = 20
  const val DISAGREE = 56

  /** The most one pixel's difference counts when finding a shift. */
  const val OUTLIER = 40

  /** A pixel's brightness, 0 to 255. */
  fun lumaOf(pixel: Int): Int {
    val r = (pixel shr 16) and 0xFF
    val g = (pixel shr 8) and 0xFF
    val b = pixel and 0xFF
    return (r * 54 + g * 183 + b * 19) shr 8
  }

  /** The brightness of every pixel of `pixels`. */
  fun lumaOf(pixels: IntArray): IntArray = IntArray(pixels.size) { lumaOf(pixels[it]) }

  /** How sharp a picture is (its brightness `w` wide): the sum of the differences between neighbours. */
  fun sharpness(luma: IntArray, w: Int, h: Int): Long {
    var sum = 0L
    for (y in 0 until h - 1) {
      val row = y * w
      for (x in 0 until w - 1) {
        val here = luma[row + x]
        sum += abs(here - luma[row + x + 1]) + abs(here - luma[row + w + x])
      }
    }
    return sum
  }

  /**
   * The shift (dx, dy) that lays picture `luma` best onto `ref` (both `w` × `h`): picture pixel
   * (x + dx, y + dy) shows what reference pixel (x, y) shows. Tried from (fromX, fromY) up to
   * `range` either way, by the mean absolute difference over the middle of the picture (a margin of
   * `range` kept clear, every `step`-th pixel, each difference counted at most OUTLIER); null where the picture is too small to tell.
   */
  fun shiftOf(ref: IntArray, luma: IntArray, w: Int, h: Int, range: Int, fromX: Int = 0, fromY: Int = 0, step: Int = 1): IntArray? {
    val margin = range + maxOf(abs(fromX), abs(fromY))
    if (w - 2 * margin < 8 || h - 2 * margin < 8) return null
    var bestX = fromX
    var bestY = fromY
    var best = Long.MAX_VALUE
    for (dy in fromY - range..fromY + range) {
      for (dx in fromX - range..fromX + range) {
        var sum = 0L
        var count = 0
        var y = margin
        while (y < h - margin) {
          val refRow = y * w
          val row = (y + dy) * w + dx
          var x = margin
          while (x < w - margin) {
            // Each difference counted at most OUTLIER, so that what moved does not pull the shift.
            sum += minOf(abs(ref[refRow + x] - luma[row + x]), OUTLIER)
            count++
            x += step
          }
          y += step
        }
        // Compared as means, so every shift is weighed over as many pixels; the nearer one wins a tie.
        val score = sum * 1024 / maxOf(1, count)
        if (score < best || (score == best && abs(dx) + abs(dy) < abs(bestX) + abs(bestY))) {
          best = score
          bestX = dx
          bestY = dy
        }
      }
    }
    return intArrayOf(bestX, bestY)
  }

  /** How much a photo counts at a pixel whose brightness differs from the reference's by `difference`. */
  fun weightOf(difference: Int): Int = when {
    difference <= AGREE -> FULL
    difference >= DISAGREE -> 0
    else -> FULL * (DISAGREE - difference) / (DISAGREE - AGREE)
  }

  /**
   * The curve that lifts the dark parts, by how bright the picture is on the whole (`mean`, 0 to
   * 255): a darker one is lifted more; one bright enough not at all. Black stays black and white
   * stays white.
   */
  fun liftOf(mean: Int): IntArray {
    val power = when {
      mean < 40 -> 0.7
      mean < 70 -> 0.8
      mean < 100 -> 0.9
      else -> 1.0
    }
    return IntArray(256) { (255.0 * (it / 255.0).pow(power) + 0.5).toInt().coerceIn(0, 255) }
  }

  /**
   * The photos summed, a row at a time, `width` pixels wide and `height` rows high: the reference
   * first (add with no shift), then each other photo with its shift; then `row` gives the mean.
   * Sums fit as they are for up to MOST_PHOTOS photos.
   */
  class Sum(val width: Int, val height: Int) {
    private val red = ShortArray(width * height)
    private val green = ShortArray(width * height)
    private val blue = ShortArray(width * height)
    private val weight = ByteArray(width * height)

    /**
     * Adds row `y` of a photo: `ref` is the reference's row y, `row` the photo's row y + dy (null
     * where that is outside the photo), shifted by `dx`; `reference` when it is the reference itself.
     */
    fun add(y: Int, ref: IntArray, row: IntArray?, dx: Int, reference: Boolean) {
      val at = y * width
      for (x in 0 until width) {
        val pixel: Int
        val counts: Int
        if (reference) {
          pixel = ref[x]
          counts = FULL
        } else {
          val from = x + dx
          if (row == null || from < 0 || from >= width) continue
          pixel = row[from]
          counts = weightOf(abs(lumaOf(pixel) - lumaOf(ref[x])))
          if (counts == 0) continue
        }
        val i = at + x
        red[i] = (red[i] + ((pixel shr 16) and 0xFF) * counts / 4).toShort()
        green[i] = (green[i] + ((pixel shr 8) and 0xFF) * counts / 4).toShort()
        blue[i] = (blue[i] + (pixel and 0xFF) * counts / 4).toShort()
        weight[i] = (weight[i] + counts).toByte()
      }
    }

    /** Row `y` of the mean, through `lift`, into `out`. */
    fun row(y: Int, lift: IntArray, out: IntArray) {
      val at = y * width
      for (x in 0 until width) {
        val i = at + x
        val w = (weight[i].toInt() and 0xFF).coerceAtLeast(1)
        // The sums hold a quarter of each part (so they fit a Short): back to whole, rounded.
        val r = ((red[i].toInt() and 0xFFFF) * 4 + w / 2) / w
        val g = ((green[i].toInt() and 0xFFFF) * 4 + w / 2) / w
        val b = ((blue[i].toInt() and 0xFFFF) * 4 + w / 2) / w
        out[x] = (0xFF shl 24) or (lift[r.coerceIn(0, 255)] shl 16) or (lift[g.coerceIn(0, 255)] shl 8) or lift[b.coerceIn(0, 255)]
      }
    }
  }

  /** The most photos summed: FULL × MOST_PHOTOS must fit a byte, and 255 × FULL / 4 × MOST_PHOTOS a Short read as unsigned. */
  const val MOST_PHOTOS = 8
}
