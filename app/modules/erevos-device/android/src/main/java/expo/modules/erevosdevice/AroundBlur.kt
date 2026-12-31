// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.graphics.Bitmap
import android.graphics.PointF
import android.media.FaceDetector
import android.os.SystemClock
import com.oney.WebRTCModule.videoEffects.ProcessorProvider
import com.oney.WebRTCModule.videoEffects.VideoFrameProcessor
import java.nio.ByteBuffer
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.max
import kotlin.math.min
import org.webrtc.JavaI420Buffer
import org.webrtc.SurfaceTextureHelper
import org.webrtc.VideoFrame

// What is around the owner blurred in their picture of a video call (lib/around-blur.ts), before it
// is encrypted and sent. No model and no Google services tell the person from the room: Android's own
// FaceDetector finds the face, and an oval around it and the shoulders under it stay clear, with soft
// edges; all else is blurred. With no face to be found, or anything failing, the whole picture is
// blurred: it never shows the room because something went wrong.
internal class AroundBlur : VideoFrameProcessor {
  // Where the owner is, in the picture as it is seen, each from 0 to 1 of its width and height.
  private class Seen(val x: Float, val y: Float, val eyes: Float)

  @Volatile private var target: Seen? = null
  @Volatile private var seenAt = 0L
  private var shown: Seen? = null
  private val looking = AtomicBoolean(false)
  private var lookedAt = 0L
  private val finder = Executors.newSingleThreadExecutor { Thread(it, "around-blur").apply { isDaemon = true } }

  override fun process(frame: VideoFrame, helper: SurfaceTextureHelper?): VideoFrame {
    if (!on) {
      frame.retain()
      return frame
    }
    return try {
      blurred(frame)
    } catch (_: Throwable) {
      black(frame)
    }
  }

  private fun black(frame: VideoFrame): VideoFrame {
    val (w, h) = frame.buffer.width to frame.buffer.height
    val out = JavaI420Buffer.allocate(w, h)
    fill(out.dataY, 16)
    fill(out.dataU, 128.toByte())
    fill(out.dataV, 128.toByte())
    return VideoFrame(out, frame.rotation, frame.timestampNs)
  }

  private fun fill(plane: ByteBuffer, value: Byte) {
    val row = ByteArray(4096) { value }
    val at = plane.duplicate()
    while (at.hasRemaining()) at.put(row, 0, min(row.size, at.remaining()))
  }

  private fun blurred(frame: VideoFrame): VideoFrame {
    val source = frame.buffer.toI420() ?: return black(frame)
    try {
      val (w, h) = source.width to source.height
      // The picture and the oval in cells this many points wide: coarse enough that nothing of a
      // screen or a paper behind can be read back out of it.
      val cell = max(8, max(w, h) / 48)
      val across = (w + cell - 1) / cell
      val down = (h + cell - 1) / cell
      val luma = cells(source.dataY, source.strideY, w, h, cell, across, down)
      look(luma, across, down, frame.rotation, source.dataY, source.strideY, w, h)
      follow()
      val clear = mask(across, down, frame.rotation, w.toFloat() / h)
      val out = JavaI420Buffer.allocate(w, h)
      try {
        blend(source.dataY, source.strideY, out.dataY, out.strideY, w, h, cell, soften(luma, across, down), clear, across, down)
        val (cw, ch) = (w + 1) / 2 to (h + 1) / 2
        val half = max(4, cell / 2)
        // The colours in cells of the same places: half as wide, in planes half as wide.
        val (ca, cd) = (cw + half - 1) / half to (ch + half - 1) / half
        val clearHalf = if (ca == across && cd == down && half * 2 == cell) clear else mask(ca, cd, frame.rotation, w.toFloat() / h)
        blend(source.dataU, source.strideU, out.dataU, out.strideU, cw, ch, half, soften(cells(source.dataU, source.strideU, cw, ch, half, ca, cd), ca, cd), clearHalf, ca, cd)
        blend(source.dataV, source.strideV, out.dataV, out.strideV, cw, ch, half, soften(cells(source.dataV, source.strideV, cw, ch, half, ca, cd), ca, cd), clearHalf, ca, cd)
      } catch (error: Throwable) {
        out.release()
        throw error
      }
      return VideoFrame(out, frame.rotation, frame.timestampNs)
    } finally {
      source.release()
    }
  }

  private var row = ByteArray(0)

  // Each cell's middling value, from every second point of it.
  private fun cells(plane: ByteBuffer, stride: Int, w: Int, h: Int, cell: Int, across: Int, down: Int): FloatArray {
    if (row.size < w) row = ByteArray(w)
    val sums = IntArray(across * down)
    val counts = IntArray(across * down)
    val at = plane.duplicate()
    for (y in 0 until h step 2) {
      at.position(y * stride)
      at.get(row, 0, w)
      val line = y / cell * across
      for (x in 0 until w step 2) {
        val i = line + x / cell
        sums[i] += row[x].toInt() and 0xff
        counts[i]++
      }
    }
    return FloatArray(sums.size) { if (counts[it] == 0) 128f else sums[it].toFloat() / counts[it] }
  }

  // Each cell with its neighbours, twice.
  private fun soften(cells: FloatArray, across: Int, down: Int): FloatArray {
    var from = cells
    repeat(2) {
      val to = FloatArray(from.size)
      for (y in 0 until down) for (x in 0 until across) {
        var sum = 0f
        var n = 0
        for (yy in max(0, y - 1)..min(down - 1, y + 1)) for (xx in max(0, x - 1)..min(across - 1, x + 1)) {
          sum += from[yy * across + xx]
          n++
        }
        to[y * across + x] = sum / n
      }
      from = to
    }
    return from
  }

  // How clear each cell is, 0 to 1: an oval around the face, and shoulders that widen under it.
  private fun mask(across: Int, down: Int, rotation: Int, wide: Float): FloatArray {
    val clear = FloatArray(across * down)
    val seen = shown ?: return clear
    // How wide the picture is for its height as it is seen: ovals are round to the eye.
    val shape = if (rotation % 180 == 0) wide else 1 / wide
    val face = max(0.02f, seen.eyes)
    for (cy in 0 until down) for (cx in 0 until across) {
      val bx = (cx + 0.5f) / across
      val by = (cy + 0.5f) / down
      val ux = when (rotation) { 90 -> 1 - by; 180 -> 1 - bx; 270 -> by; else -> bx }
      val uy = when (rotation) { 90 -> bx; 180 -> 1 - by; 270 -> 1 - bx; else -> by }
      // In widths of the space between the eyes.
      val dx = (ux - seen.x) / face
      val dy = (uy - seen.y) / face / shape
      val head = 1 - (kotlin.math.sqrt(dx * dx / (2.1f * 2.1f) + (dy - 0.35f) * (dy - 0.35f) / (2.9f * 2.9f)) - 0.85f) / 0.3f
      val side = 1.2f + min(3.2f, max(0f, dy - 1.8f) * 2.2f)
      val body = if (dy > 1.4f) 1 - (kotlin.math.abs(dx) / side - 0.85f) / 0.3f else 0f
      clear[cy * across + cx] = max(head, body).coerceIn(0f, 1f)
    }
    return clear
  }

  private fun blend(from: ByteBuffer, stride: Int, to: ByteBuffer, toStride: Int, w: Int, h: Int, cell: Int, soft: FloatArray, clear: FloatArray, across: Int, down: Int) {
    if (row.size < w) row = ByteArray(w)
    val line = row
    val source = from.duplicate()
    val out = to.duplicate()
    val softLine = FloatArray(across)
    val clearLine = FloatArray(across)
    for (y in 0 until h) {
      source.position(y * stride)
      source.get(line, 0, w)
      val fy = ((y + 0.5f) / cell - 0.5f).coerceIn(0f, (down - 1).toFloat())
      val y0 = fy.toInt()
      val y1 = min(down - 1, y0 + 1)
      val ky = fy - y0
      for (x in 0 until across) {
        softLine[x] = soft[y0 * across + x] * (1 - ky) + soft[y1 * across + x] * ky
        clearLine[x] = clear[y0 * across + x] * (1 - ky) + clear[y1 * across + x] * ky
      }
      for (x in 0 until w) {
        val fx = ((x + 0.5f) / cell - 0.5f).coerceIn(0f, (across - 1).toFloat())
        val x0 = fx.toInt()
        val x1 = min(across - 1, x0 + 1)
        val kx = fx - x0
        val keep = clearLine[x0] * (1 - kx) + clearLine[x1] * kx
        if (keep >= 0.999f) continue
        val blur = softLine[x0] * (1 - kx) + softLine[x1] * kx
        line[x] = ((line[x].toInt() and 0xff) * keep + blur * (1 - keep)).toInt().toByte()
      }
      out.position(y * toStride)
      out.put(line, 0, w)
    }
  }

  // The oval goes after the face, not at once: it does not shake with it. Not seen for a while: none.
  private fun follow() {
    val to = target
    if (to == null || SystemClock.elapsedRealtime() - seenAt > GONE_MS) {
      shown = null
      return
    }
    val was = shown
    shown = if (was == null) to else Seen(was.x + (to.x - was.x) * 0.25f, was.y + (to.y - was.y) * 0.25f, was.eyes + (to.eyes - was.eyes) * 0.15f)
  }

  // Looks for the face a few times a second, beside the picture, never holding it.
  private fun look(luma: FloatArray, across: Int, down: Int, rotation: Int, plane: ByteBuffer, stride: Int, w: Int, h: Int) {
    val now = SystemClock.elapsedRealtime()
    if (now - lookedAt < LOOK_MS || !looking.compareAndSet(false, true)) return
    lookedAt = now
    val step = max(1, max(w, h) / 320)
    val (sw, sh) = w / step to h / step
    val turned = rotation % 180 != 0
    // The detector takes only pictures of an even width.
    val uw = (if (turned) sh else sw) and 1.inv()
    val uh = if (turned) sw else sh
    val points = IntArray(uw * uh)
    val at = plane.duplicate()
    for (uy in 0 until uh) for (ux in 0 until uw) {
      val x = when (rotation) { 90 -> uy; 180 -> sw - 1 - ux; 270 -> sw - 1 - uy; else -> ux }
      val y = when (rotation) { 90 -> sh - 1 - ux; 180 -> sh - 1 - uy; 270 -> ux; else -> uy }
      val v = at.get(y * step * stride + x * step).toInt() and 0xff
      points[uy * uw + ux] = (0xff shl 24) or (v shl 16) or (v shl 8) or v
    }
    finder.execute {
      try {
        val picture = Bitmap.createBitmap(points, uw, uh, Bitmap.Config.RGB_565)
        val found = arrayOfNulls<FaceDetector.Face>(1)
        val count = FaceDetector(uw, uh, 1).findFaces(picture, found)
        picture.recycle()
        val face = found[0]
        if (count > 0 && face != null) {
          val middle = PointF()
          face.getMidPoint(middle)
          target = Seen(middle.x / uw, middle.y / uh, face.eyesDistance() / uw)
          seenAt = SystemClock.elapsedRealtime()
        }
      } catch (_: Throwable) {
        // Not found this time.
      } finally {
        looking.set(false)
      }
    }
  }

  companion object {
    const val NAME = "erevos-around"
    private const val LOOK_MS = 200L
    private const val GONE_MS = 1_500L

    /** Read at every picture: on, the very next one is blurred. */
    @Volatile var on = false

    fun ready() = ProcessorProvider.addProcessor(NAME) { AroundBlur() }
  }
}
