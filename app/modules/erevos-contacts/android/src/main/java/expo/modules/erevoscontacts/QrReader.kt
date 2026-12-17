// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscontacts

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Rect
import android.net.Uri
import android.util.Base64
import com.google.zxing.BarcodeFormat
import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.LuminanceSource
import com.google.zxing.RGBLuminanceSource
import com.google.zxing.ReaderException
import com.google.zxing.Result
import com.google.zxing.ResultMetadataType
import com.google.zxing.common.GlobalHistogramBinarizer
import com.google.zxing.common.HybridBinarizer
import com.google.zxing.qrcode.QRCodeReader
import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.nio.charset.CodingErrorAction
import zxingcpp.BarcodeReader as CppReader

/**
 * The text of a QR code in a photo (a contact's vCard, taken or picked by the owner), read here
 * with zxing-cpp (#234), and where it finds none with ZXing's Java reader as before: nothing leaves
 * the phone. The photo is read at most 1600 points wide; a code that does not read at first is tried
 * with a plainer threshold, then light on dark. A card's barcode,
 * of any kind (lib/collection-card.ts), is read the same way, by BarcodeReader: from a photo
 * picked, or from one Erevos's own camera took into memory, read there and written nowhere.
 */
internal object QrReader {
  private const val MOST = 1600

  fun read(context: Context, address: String): String? {
    val (width, height, pixels) = pixelsOf(context, address)
    cppRead(width, height, pixels)?.let { return wordsOf(it.first, it.second) }
    return decode(width, height, pixels)?.text
  }

  /**
   * The bytes of a QR code in a photo, as written, base64 (a Matrix check's code is bytes, not
   * words): its byte segments, or null when it has none or no code.
   */
  fun readBytes(context: Context, address: String): String? {
    val (width, height, pixels) = pixelsOf(context, address)
    cppRead(width, height, pixels)?.let { return Base64.encodeToString(it.first, Base64.NO_WRAP) }
    return readBytesIn(width, height, pixels)
  }

  // ZXing's Java reader's bytes for a code, base64: its byte segments, or null.
  private fun readBytesIn(width: Int, height: Int, pixels: IntArray): String? {
    @Suppress("UNCHECKED_CAST")
    val segments = decode(width, height, pixels)?.resultMetadata?.get(ResultMetadataType.BYTE_SEGMENTS) as? List<ByteArray> ?: return null
    val out = java.io.ByteArrayOutputStream()
    segments.forEach { out.write(it) }
    return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }

  /**
   * The bytes of every QR code in a photo, base64, each once (a paper message in 2-4 codes on one
   * sheet, lib/paper.ts): zxing-cpp's, or ZXing's one where zxing-cpp finds none; empty when it has none.
   */
  fun readAllBytes(context: Context, address: String): List<String> {
    val (width, height, pixels) = pixelsOf(context, address)
    val found = cppReadAll(width, height, pixels, false)
    if (found.isNotEmpty()) return found.map { Base64.encodeToString(it.first, Base64.NO_WRAP) }
    return listOfNotNull(readBytesIn(width, height, pixels))
  }

  /** The kind and the text of the barcode in a photo of a card, any kind (BarcodeReader), or null when it has none. */
  fun readAny(context: Context, address: String): List<String>? {
    val (width, height, pixels) = pixelsOf(context, address)
    return BarcodeReader.read(width, height, pixels)
  }

  /**
   * The same for a photo held in memory, as JPEG bytes: one Erevos's own camera took of a card
   * (components/card-maker.tsx). It is never written anywhere, not even for a moment in the cache.
   */
  fun readAnyIn(photo: ByteArray): List<String>? {
    val (width, height, pixels) = pixelsIn(photo)
    return BarcodeReader.read(width, height, pixels)
  }

  /**
   * The bytes of the QR code in these pixels as written, and zxing-cpp's words for them, or null
   * when it finds none: each of its two thresholds is tried, light on dark too, smaller too.
   */
  private fun cppRead(width: Int, height: Int, pixels: IntArray): Pair<ByteArray, String?>? = cppReadAll(width, height, pixels, true).firstOrNull()

  // Every QR code zxing-cpp finds in the pixels, each once (a paper message in parts, printed on
  // one sheet): with one way of threshold, then the other for what the first missed; with `first`,
  // as soon as one is found.
  private fun cppReadAll(width: Int, height: Int, pixels: IntArray, first: Boolean): List<Pair<ByteArray, String?>> = runCatching {
    val bitmap = Bitmap.createBitmap(pixels, width, height, Bitmap.Config.ARGB_8888)
    try {
      val reader = CppReader(
        CppReader.Options().apply {
          formats = setOf(CppReader.Format.QR_CODE)
          tryHarder = true
          tryRotate = true
          tryInvert = true
          tryDownscale = true
        },
      )
      val out = mutableListOf<Pair<ByteArray, String?>>()
      for (way in listOf(CppReader.Binarizer.LOCAL_AVERAGE, CppReader.Binarizer.GLOBAL_HISTOGRAM)) {
        reader.options.binarizer = way
        for (found in reader.read(bitmap, Rect(0, 0, width, height), 0)) {
          val bytes = found.bytes
          if (found.error != null || bytes == null || bytes.isEmpty()) continue
          if (out.none { it.first.contentEquals(bytes) }) out.add(Pair(bytes, found.text))
          if (first) return@runCatching out
        }
      }
      out
    } finally {
      bitmap.recycle()
    }
  }.getOrDefault(emptyList())

  // A code's words: its bytes as UTF-8, as Erevos writes its own, else zxing-cpp's words for them.
  private fun wordsOf(bytes: ByteArray, made: String?): String = try {
    Charsets.UTF_8.newDecoder()
      .onMalformedInput(CodingErrorAction.REPORT)
      .onUnmappableCharacter(CodingErrorAction.REPORT)
      .decode(ByteBuffer.wrap(bytes))
      .toString()
  } catch (_: CharacterCodingException) {
    made ?: ""
  }

  private fun decode(width: Int, height: Int, pixels: IntArray): Result? {
    val source: LuminanceSource = RGBLuminanceSource(width, height, pixels)
    // A code written in UTF-8 without saying so (as Erevos writes a vCard's) reads as UTF-8.
    val hints = mapOf(
      DecodeHintType.POSSIBLE_FORMATS to listOf(BarcodeFormat.QR_CODE),
      DecodeHintType.TRY_HARDER to true,
      DecodeHintType.CHARACTER_SET to "UTF-8",
    )
    for (luminance in listOf(source, source.invert())) {
      for (binary in listOf(BinaryBitmap(HybridBinarizer(luminance)), BinaryBitmap(GlobalHistogramBinarizer(luminance)))) {
        try {
          return QRCodeReader().decode(binary, hints)
        } catch (_: ReaderException) {
          // Tried the next way.
        }
      }
    }
    return null
  }

  // The photo's pixels, ARGB row by row, at most MOST points wide or tall.
  private fun pixelsOf(context: Context, address: String): Triple<Int, Int, IntArray> {
    val uri = Uri.parse(address)
    val resolver = context.contentResolver
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    // Read for its size only, the decoder gives no picture: the size is in bounds.
    (resolver.openInputStream(uri) ?: throw IllegalStateException("The photo could not be opened")).use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw IllegalStateException("The photo is of a kind not read here")
    var sample = 1
    while (bounds.outWidth / sample > MOST || bounds.outHeight / sample > MOST) sample *= 2
    val options = BitmapFactory.Options().apply { inSampleSize = sample }
    val bitmap = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) } ?: throw IllegalStateException("The photo could not be read")
    return pixelsOf(bitmap)
  }

  // The pixels of a photo held in memory, at most MOST points on its longer side: halved while it
  // stays as large as that, then drawn to it, as a camera's photo is several times larger and
  // halving alone could leave a small barcode too few points to read.
  private fun pixelsIn(photo: ByteArray): Triple<Int, Int, IntArray> {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(photo, 0, photo.size, bounds)
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw IllegalStateException("The photo is of a kind not read here")
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= MOST) sample *= 2
    val options = BitmapFactory.Options().apply { inSampleSize = sample }
    val decoded = BitmapFactory.decodeByteArray(photo, 0, photo.size, options) ?: throw IllegalStateException("The photo could not be read")
    val scale = MOST.toFloat() / maxOf(decoded.width, decoded.height)
    if (scale >= 1f) return pixelsOf(decoded)
    val drawn = Bitmap.createScaledBitmap(decoded, (decoded.width * scale).toInt().coerceAtLeast(1), (decoded.height * scale).toInt().coerceAtLeast(1), true)
    if (drawn !== decoded) decoded.recycle()
    return pixelsOf(drawn)
  }

  // A picture's pixels, ARGB row by row; the picture is let go.
  private fun pixelsOf(bitmap: Bitmap): Triple<Int, Int, IntArray> {
    val width = bitmap.width
    val height = bitmap.height
    val pixels = IntArray(width * height)
    bitmap.getPixels(pixels, 0, width, 0, 0, width, height)
    bitmap.recycle()
    return Triple(width, height, pixels)
  }
}
