// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscontacts

import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.MultiFormatWriter
import com.google.zxing.datamatrix.encoder.SymbolShapeHint

/**
 * A barcode drawn here with ZXing: a pass's (a boarding pass, a ticket or a store card in the
 * Collection, lib/pkpass.ts) as Apple Wallet draws it, Aztec, PDF417 or Code 128, and a card's the
 * owner made (lib/collection-card.ts), of any kind a store or an office prints: Data Matrix,
 * Code 39, Code 93, Codabar, EAN-13, EAN-8, UPC-A, UPC-E or ITF besides (a QR code Erevos draws
 * itself, lib/qr.ts).
 * Its modules row by row, "1" for a dark one, with no margin around: one row for the kinds of
 * bars. The screen makes the picture (components/collection-pass.tsx). Nothing leaves the phone.
 */
internal object Barcodes {
  private const val MOST = 4000

  // The kinds drawn here, by the names Erevos gives them.
  private val KINDS = mapOf(
    "aztec" to BarcodeFormat.AZTEC,
    "pdf417" to BarcodeFormat.PDF_417,
    "code128" to BarcodeFormat.CODE_128,
    "datamatrix" to BarcodeFormat.DATA_MATRIX,
    "code39" to BarcodeFormat.CODE_39,
    "code93" to BarcodeFormat.CODE_93,
    "codabar" to BarcodeFormat.CODABAR,
    "ean13" to BarcodeFormat.EAN_13,
    "ean8" to BarcodeFormat.EAN_8,
    "upca" to BarcodeFormat.UPC_A,
    "upce" to BarcodeFormat.UPC_E,
    "itf" to BarcodeFormat.ITF,
  )

  /** The name Erevos gives each kind a photo may hold (BarcodeReader): those drawn here, and QR codes. */
  val NAMES: Map<BarcodeFormat, String> = KINDS.entries.associate { (name, kind) -> kind to name } + (BarcodeFormat.QR_CODE to "qr")

  fun rows(format: String, text: String, charset: String): List<String> {
    val kind = KINDS[format] ?: throw IllegalArgumentException("Not a barcode drawn here")
    if (text.isEmpty() || text.length > MOST) throw IllegalArgumentException("Not a barcode drawn here")
    val hints = mutableMapOf<EncodeHintType, Any>(
      EncodeHintType.CHARACTER_SET to (if (charset == "utf8") "UTF-8" else "ISO-8859-1"),
      EncodeHintType.MARGIN to 0,
    )
    // A Data Matrix square, as cards print it, not a long strip.
    if (kind == BarcodeFormat.DATA_MATRIX) hints[EncodeHintType.DATA_MATRIX_SHAPE] = SymbolShapeHint.FORCE_SQUARE
    val matrix = MultiFormatWriter().encode(text, kind, 0, 0, hints)
    return List(matrix.height) { y ->
      buildString(matrix.width) { for (x in 0 until matrix.width) append(if (matrix.get(x, y)) '1' else '0') }
    }
  }
}
