// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PointF
import android.media.ExifInterface
import android.media.FaceDetector
import android.net.Uri
import java.io.File
import java.io.InputStream
import java.security.SecureRandom
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import org.json.JSONObject

// A photo cut, drawn on and covered before it is sent (lib/photo-marks.ts says how: numbers from 0
// to 1 of the upright photo). It is drawn anew into one JPEG in the cache, so nothing of what is
// under a cover, or cut away, goes with it: not in the picture, nor in the small one a camera puts
// inside its file. The faces are found by Android's own FaceDetector, on the phone: no Google
// services, no model to download. It finds those that look at the camera, not all.
internal object PhotoMarks {
  // The most pixels a photo is drawn at: more than most cameras', and what a phone's memory takes.
  private const val MOST = 48_000_000L
  private const val FACE_SIDE = 1024
  private const val MOST_FACES = 40

  fun draw(context: Context, uri: String, marks: String): Map<String, Any>? {
    val said = runCatching { JSONObject(marks) }.getOrNull() ?: return null
    // Throwable: a photo too large runs out of memory (an Error), which would stop Erevos.
    return try {
      val photo = upright(context, uri, MOST) ?: return null
      val (w, h) = photo.width to photo.height
      val cut = boxOf(said.getJSONObject("cut"), w, h)
      val out = Bitmap.createBitmap(cut[2], cut[3], Bitmap.Config.ARGB_8888)
      val canvas = Canvas(out)
      // A picture with clear parts goes on white, as a JPEG has none.
      canvas.drawColor(Color.WHITE)
      canvas.translate(-cut[0].toFloat(), -cut[1].toFloat())
      canvas.drawBitmap(photo, 0f, 0f, null)
      photo.recycle()
      val lines = said.getJSONArray("lines")
      val pen = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
      }
      for (i in 0 until lines.length()) {
        val line = lines.getJSONObject(i)
        val points = line.getJSONArray("points")
        if (points.length() < 2) continue
        pen.color = Color.parseColor(line.getString("ink"))
        pen.strokeWidth = max(1f, (line.getDouble("width") * max(w, h)).toFloat())
        val path = Path()
        for (n in 0 until points.length() - 1 step 2) {
          val x = (points.getDouble(n) * w).toFloat()
          val y = (points.getDouble(n + 1) * h).toFloat()
          if (n == 0) path.moveTo(x, y) else path.lineTo(x, y)
          if (points.length() == 2) path.lineTo(x + 0.1f, y)
        }
        canvas.drawPath(path, pen)
      }
      // The covers last, solid: nothing drawn, and nothing of the photo, shows through.
      val solid = Paint().apply { color = Color.BLACK }
      val covers = said.getJSONArray("covers")
      for (i in 0 until covers.length()) {
        val box = boxOf(covers.getJSONObject(i), w, h)
        canvas.drawRect(box[0].toFloat(), box[1].toFloat(), (box[0] + box[2]).toFloat(), (box[1] + box[3]).toFloat(), solid)
      }
      val file = File(context.cacheDir, "erevos-marked-${name()}.jpg")
      val written = file.outputStream().use { out.compress(Bitmap.CompressFormat.JPEG, 95, it) }
      out.recycle()
      if (!written) {
        file.delete()
        return null
      }
      mapOf("uri" to Uri.fromFile(file).toString(), "w" to cut[2], "h" to cut[3])
    } catch (_: Throwable) {
      null
    }
  }

  fun faces(context: Context, uri: String): Map<String, Any>? = try {
    upright(context, uri, FACE_SIDE.toLong() * FACE_SIDE)?.let { photo ->
      // The detector reads only this kind of picture, of an even width.
      val w = photo.width and 1.inv()
      val h = photo.height
      val flat = Bitmap.createBitmap(max(2, w), h, Bitmap.Config.RGB_565)
      Canvas(flat).drawBitmap(photo, 0f, 0f, null)
      photo.recycle()
      val found = arrayOfNulls<FaceDetector.Face>(MOST_FACES)
      val count = FaceDetector(flat.width, h, MOST_FACES).findFaces(flat, found)
      flat.recycle()
      val middle = PointF()
      mapOf(
        "w" to flat.width,
        "h" to h,
        "faces" to found.take(count).filterNotNull().map {
          it.getMidPoint(middle)
          mapOf("x" to middle.x.toDouble(), "y" to middle.y.toDouble(), "eyes" to it.eyesDistance().toDouble())
        },
      )
    }
  } catch (_: Throwable) {
    null
  }

  // Whole pixels, reaching out to them: never short of what was covered.
  private fun boxOf(box: JSONObject, w: Int, h: Int): IntArray {
    val (x, y) = box.getDouble("x") to box.getDouble("y")
    val left = floor(x * w).toInt().coerceIn(0, w - 1)
    val top = floor(y * h).toInt().coerceIn(0, h - 1)
    val right = ceil((x + box.getDouble("w")) * w).toInt().coerceIn(left + 1, w)
    val foot = ceil((y + box.getDouble("h")) * h).toInt().coerceIn(top + 1, h)
    return intArrayOf(left, top, right - left, foot - top)
  }

  // The photo turned as it shows, of at most `most` pixels.
  internal fun upright(context: Context, uri: String, most: Long): Bitmap? {
    val at = Uri.parse(uri)
    val open = { context.contentResolver.openInputStream(at) as InputStream }
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    open().use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
    var sample = 1
    while (bounds.outWidth.toLong() * bounds.outHeight / (sample.toLong() * sample) > most) sample *= 2
    val decoded = open().use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) } ?: return null
    val turned = runCatching { open().use { ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL) } }.getOrDefault(ExifInterface.ORIENTATION_NORMAL)
    val matrix = Matrix()
    when (turned) {
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> { matrix.postRotate(90f); matrix.postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_TRANSVERSE -> { matrix.postRotate(-90f); matrix.postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(-90f)
      else -> return decoded
    }
    val drawn = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
    if (drawn !== decoded) decoded.recycle()
    return drawn
  }

  internal fun name(): String {
    val bytes = ByteArray(8)
    SecureRandom().nextBytes(bytes)
    return bytes.joinToString("") { "%02x".format(it) }
  }
}
