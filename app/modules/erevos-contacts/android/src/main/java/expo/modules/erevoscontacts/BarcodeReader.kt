// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscontacts

import com.google.zxing.BarcodeFormat
import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.LuminanceSource
import com.google.zxing.MultiFormatReader
import com.google.zxing.RGBLuminanceSource
import com.google.zxing.ReaderException
import com.google.zxing.Result
import com.google.zxing.common.GlobalHistogramBinarizer
import com.google.zxing.common.HybridBinarizer

/**
 * The barcode in a photo of a card (a store's, a library's, lib/collection-card.ts), read here
 * with ZXing from the photo's pixels (QrReader.readAny): any kind a card prints, QR codes among
 * them. Tried as a QR code is, then with a plainer threshold, then light on dark; and, should none
 * read, with the photo turned a quarter, for bars that stand upright in it. Plain ZXing, nothing of
 * Android's.
 */
internal object BarcodeReader {
  private val FORMATS = listOf(
    BarcodeFormat.QR_CODE,
    BarcodeFormat.AZTEC,
    BarcodeFormat.PDF_417,
    BarcodeFormat.DATA_MATRIX,
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.CODE_93,
    BarcodeFormat.CODABAR,
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.ITF,
  )

  /** The kind, as Erevos names it (Barcodes.NAMES), and the text of the first barcode in `pixels` (ARGB, row by row), or null when none reads. */
  fun read(width: Int, height: Int, pixels: IntArray): List<String>? {
    val found = find(width, height, pixels) ?: return null
    val name = Barcodes.NAMES[found.barcodeFormat] ?: return null
    return if (found.text.isNullOrEmpty()) null else listOf(name, found.text)
  }

  private fun find(width: Int, height: Int, pixels: IntArray): Result? {
    // A code written in UTF-8 without saying so (as Erevos writes a vCard's) reads as UTF-8. A
    // Codabar keeps its start and end letters, so it is drawn again as the card prints it.
    val reader = MultiFormatReader()
    reader.setHints(
      mapOf(
        DecodeHintType.POSSIBLE_FORMATS to FORMATS,
        DecodeHintType.TRY_HARDER to true,
        DecodeHintType.CHARACTER_SET to "UTF-8",
        DecodeHintType.RETURN_CODABAR_START_END to true,
      ),
    )
    val upright: LuminanceSource = RGBLuminanceSource(width, height, pixels)
    val turned: LuminanceSource by lazy { RGBLuminanceSource(height, width, quarter(width, height, pixels)) }
    for (source in listOf({ upright }, { turned })) {
      val luminance = source()
      for (each in listOf(luminance, luminance.invert())) {
        for (binary in listOf(BinaryBitmap(HybridBinarizer(each)), BinaryBitmap(GlobalHistogramBinarizer(each)))) {
          try {
            return reader.decodeWithState(binary)
          } catch (_: ReaderException) {
            // Tried the next way.
          } finally {
            reader.reset()
          }
        }
      }
    }
    return null
  }

  // The pixels turned a quarter clockwise: `height` wide and `width` tall.
  private fun quarter(width: Int, height: Int, pixels: IntArray): IntArray {
    val out = IntArray(pixels.size)
    for (y in 0 until height) {
      val row = y * width
      for (x in 0 until width) out[x * height + (height - 1 - y)] = pixels[row + x]
    }
    return out
  }
}
