// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.net.Uri
import java.io.File
import kotlin.math.max
import kotlin.math.min

// A photo of a paper made into a page (lib/paper-scan.ts): its four corners found, then the paper
// between them drawn straight, and whitened if asked. All of it here on the phone, with Android's own
// drawing: no Google scanner, no library, no model.
internal object PaperPage {
  // What is looked at for the corners, and the most pixels of the photo a page is drawn from.
  private const val LOOK = 200 * 200L
  private const val MOST = 24_000_000L

  /**
   * The corners of the paper in the photo, as x and y from 0 to 1, from the top left on clockwise;
   * null when none is surely there. The paper is taken for the largest bright patch: found with a
   * threshold between the photo's light and dark (Otsu), its corners those of its points furthest
   * out each way. A white paper on a white table is not found: the owner moves the corners then.
   */
  fun corners(context: Context, uri: String): List<Double>? = try {
    PhotoMarks.upright(context, uri, LOOK)?.let { photo ->
      val (w, h) = photo.width to photo.height
      val points = IntArray(w * h)
      photo.getPixels(points, 0, w, 0, 0, w, h)
      photo.recycle()
      val light = IntArray(points.size) { grey(points[it]) }
      val from = threshold(light)
      patch(light, w, h, from)
    }
  } catch (_: Throwable) {
    null
  }

  private fun grey(c: Int) = (Color.red(c) * 77 + Color.green(c) * 151 + Color.blue(c) * 28) shr 8

  private fun threshold(light: IntArray): Int {
    val count = IntArray(256)
    for (v in light) count[v]++
    var all = 0.0
    for (v in 0..255) all += v.toDouble() * count[v]
    var under = 0
    var sum = 0.0
    var best = 0.0
    var at = 128
    for (v in 0..255) {
      under += count[v]
      if (under == 0) continue
      val over = light.size - under
      if (over == 0) break
      sum += v.toDouble() * count[v]
      val apart = sum / under - (all - sum) / over
      val spread = under.toDouble() * over * apart * apart
      if (spread > best) {
        best = spread
        at = v
      }
    }
    return at
  }

  private fun patch(light: IntArray, w: Int, h: Int, from: Int): List<Double>? {
    val seen = BooleanArray(light.size)
    val queue = IntArray(light.size)
    var most = 0
    var found: IntArray? = null
    for (start in light.indices) {
      if (seen[start] || light[start] <= from) continue
      var head = 0
      var tail = 0
      queue[tail++] = start
      seen[start] = true
      // Furthest out: top left, top right, bottom right, bottom left.
      val far = intArrayOf(start, start, start, start)
      while (head < tail) {
        val at = queue[head++]
        val (x, y) = at % w to at / w
        fun sum(i: Int) = i % w + i / w
        fun less(i: Int) = i % w - i / w
        if (x + y < sum(far[0])) far[0] = at
        if (x - y > less(far[1])) far[1] = at
        if (x + y > sum(far[2])) far[2] = at
        if (x - y < less(far[3])) far[3] = at
        for (next in intArrayOf(if (x > 0) at - 1 else -1, if (x < w - 1) at + 1 else -1, if (y > 0) at - w else -1, if (y < h - 1) at + w else -1)) {
          if (next < 0 || seen[next] || light[next] <= from) continue
          seen[next] = true
          queue[tail++] = next
        }
      }
      if (tail > most) {
        most = tail
        found = far
      }
    }
    // Less than a tenth of the photo is no paper; all of it is a photo with no edge to find.
    if (most < light.size / 10 || most > light.size * 97 / 100) return null
    return found!!.flatMap { listOf((it % w).toDouble() / (w - 1), (it / w).toDouble() / (h - 1)) }
  }

  /**
   * The paper between `corners` drawn as a page `w` by `h`, a JPEG in the cache with nothing of the
   * photo's own words (place, time, phone). `look`: "white", grey with the paper made white and its
   * shadows gone; "colour", the same with its colours kept; else as the photo has it.
   */
  fun draw(context: Context, uri: String, corners: List<Double>, w: Int, h: Int, look: String): Map<String, Any>? = try {
    if (corners.size != 8 || w !in 1..4000 || h !in 1..4000) null
    else PhotoMarks.upright(context, uri, MOST)?.let { photo ->
      val from = FloatArray(8) { (corners[it].coerceIn(0.0, 1.0) * (if (it % 2 == 0) photo.width else photo.height)).toFloat() }
      val to = floatArrayOf(0f, 0f, w.toFloat(), 0f, w.toFloat(), h.toFloat(), 0f, h.toFloat())
      val straight = Matrix()
      if (!straight.setPolyToPoly(from, 0, to, 0, 4)) return@let null
      val page = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
      Canvas(page).apply {
        drawColor(Color.WHITE)
        drawBitmap(photo, straight, Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG))
      }
      photo.recycle()
      if (look == "white" || look == "colour") whiten(page, look == "white")
      val file = File(context.cacheDir, "erevos-marked-${PhotoMarks.name()}.jpg")
      val written = file.outputStream().use { page.compress(Bitmap.CompressFormat.JPEG, 82, it) }
      page.recycle()
      if (!written) {
        file.delete()
        null
      } else mapOf("uri" to Uri.fromFile(file).toString(), "w" to w, "h" to h)
    }
  } catch (_: Throwable) {
    null
  }

  // Each point against how light the paper is around it: the page in tiles, each as light as its
  // lightest points (nine tenths up), and between the tiles' middles in between. So a shadow over
  // half of the page goes, and what is written stays.
  private fun whiten(page: Bitmap, grey: Boolean) {
    val (w, h) = page.width to page.height
    val side = max(16, max(w, h) / 24)
    val across = max(1, (w + side - 1) / side)
    val down = max(1, (h + side - 1) / side)
    val paper = Array(down) { IntArray(across) }
    val row = IntArray(w)
    val counts = Array(across) { IntArray(256) }
    for (ty in 0 until down) {
      counts.forEach { it.fill(0) }
      for (y in ty * side until min(h, (ty + 1) * side) step 2) {
        page.getPixels(row, 0, w, 0, y, w, 1)
        for (x in 0 until w step 2) counts[x / side][grey(row[x])]++
      }
      for (tx in 0 until across) {
        val all = counts[tx].sum()
        var left = all / 10
        var v = 255
        while (v > 0 && left >= counts[tx][v]) left -= counts[tx][v--]
        // A tile all dark (a photo printed on the page) is not made white.
        paper[ty][tx] = max(v, 96)
      }
    }
    for (y in 0 until h) {
      page.getPixels(row, 0, w, 0, y, w, 1)
      val fy = ((y.toFloat() / side) - 0.5f).coerceIn(0f, (down - 1).toFloat())
      val y0 = fy.toInt()
      val y1 = min(down - 1, y0 + 1)
      for (x in 0 until w) {
        val fx = ((x.toFloat() / side) - 0.5f).coerceIn(0f, (across - 1).toFloat())
        val x0 = fx.toInt()
        val x1 = min(across - 1, x0 + 1)
        val top = paper[y0][x0] + (paper[y0][x1] - paper[y0][x0]) * (fx - x0)
        val foot = paper[y1][x0] + (paper[y1][x1] - paper[y1][x0]) * (fx - x0)
        val light = top + (foot - top) * (fy - y0)
        // Up to 45% of the paper's lightness goes black, from 92% on white.
        fun level(v: Int) = (((v / light) - 0.45f) / 0.47f * 255f).toInt().coerceIn(0, 255)
        val c = row[x]
        row[x] = if (grey) level(grey(c)).let { Color.rgb(it, it, it) } else {
          val was = max(1, grey(c))
          val k = level(was).toFloat() / was
          fun part(v: Int) = (v * k).toInt().coerceIn(0, 255)
          Color.rgb(part(Color.red(c)), part(Color.green(c)), part(Color.blue(c)))
        }
      }
      page.setPixels(row, 0, w, 0, y, w, 1)
    }
  }
}
