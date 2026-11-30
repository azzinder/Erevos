// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscontacts

import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.MultiFormatWriter

/**
 * A pass's barcode (a boarding pass, a ticket or a store card in the Collection, lib/pkpass.ts),
 * drawn here with ZXing as Apple Wallet draws it: Aztec, PDF417 or Code 128 (a QR code Erevos
 * draws itself, lib/qr.ts). Its modules row by row, "1" for a dark one, with no margin around;
 * the screen makes the picture (components/collection-pass.tsx). Nothing leaves the phone.
 */
internal object Barcodes {
  private const val MOST = 4000

  fun rows(format: String, text: String, charset: String): List<String> {
    val kind = when (format) {
      "aztec" -> BarcodeFormat.AZTEC
      "pdf417" -> BarcodeFormat.PDF_417
      "code128" -> BarcodeFormat.CODE_128
      else -> throw IllegalArgumentException("Not a barcode of a pass")
    }
    if (text.isEmpty() || text.length > MOST) throw IllegalArgumentException("Not a barcode of a pass")
    val hints: Map<EncodeHintType, Any> = mapOf(
      EncodeHintType.CHARACTER_SET to (if (charset == "utf8") "UTF-8" else "ISO-8859-1"),
      EncodeHintType.MARGIN to 0,
    )
    val matrix = MultiFormatWriter().encode(text, kind, 0, 0, hints)
    return List(matrix.height) { y ->
      buildString(matrix.width) { for (x in 0 until matrix.width) append(if (matrix.get(x, y)) '1' else '0') }
    }
  }
}
