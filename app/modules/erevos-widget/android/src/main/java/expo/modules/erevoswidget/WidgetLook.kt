// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoswidget

import android.content.Context
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader

/**
 * How the widget looks (#153, Appearance → Widget): an icon set (a shape and a palette, one colour
 * for each button), the widget's colour and its layout. The names and colours are lib/widget-look.ts's,
 * which checks/widget-look.check.ts holds to these. Each icon and the ground are drawn here as
 * pictures, as a widget's views cannot take gradients, glows or rings of their own.
 */
internal class WidgetLook(val shape: String, val palette: String, val colour: String, val layout: String) {
  companion object {
    private const val PREFS = "erevos-widget"
    private const val LOOK = "look"

    val SHAPES = listOf("filled", "erevos", "circle", "tile", "squircle", "blob", "ring", "glass", "neon", "duo", "line")
    val LAYOUTS = listOf("bar", "big", "grid", "icons", "float", "dock")
    /** Shapes drawn on a coloured ground of their own. */
    private val GROUNDED = setOf("erevos", "circle", "tile", "squircle", "blob", "glass")

    /** One colour for each button (Phone, SMS, Messages, Contacts, Camera), as two stops. */
    val PALETTES: Map<String, List<String>> = mapOf(
      "erevos" to listOf("#5EE08A", "#19A34F", "#6AA8FF", "#2463EB", "#FF9FC0", "#E5487A", "#C99BFF", "#8B3FE6", "#FFC061", "#F28A12"),
      "rainbow" to listOf("#3DDC84", "#1F9D6B", "#5AA9FF", "#2F6FE0", "#A28BFF", "#6D5BD0", "#FFB35A", "#F28C28", "#FF7AA8", "#E5487A"),
      "pastel" to listOf("#BDF2D5", "#8FE0B8", "#BFDDFF", "#94C2FF", "#DCD2FF", "#BBA9FF", "#FFE0B8", "#FFC98F", "#FFD1E3", "#FFAACB"),
      "neon" to listOf("#39FF88", "#39FF88", "#2DE2FF", "#2DE2FF", "#C04BFF", "#C04BFF", "#FFE53B", "#FFE53B", "#FF3BA7", "#FF3BA7"),
      "sunset" to listOf("#FFC24B", "#FF9A3C", "#FF8A4C", "#FF5E5E", "#FF5E8A", "#E5487A", "#C74BB5", "#8E3FB8", "#6A4BD8", "#4A3CB0"),
      "sea" to listOf("#7CF0E0", "#1FC9B5", "#5AD1FF", "#1FA3C9", "#4F9BFF", "#2F6FE0", "#6E8BFF", "#4256D0", "#9AB6FF", "#5C79E0"),
      "forest" to listOf("#B8E06A", "#6FB83F", "#5FCF8F", "#1F9D6B", "#3FB6A0", "#1F7F6E", "#D9C35A", "#A88B2E", "#9CCB7B", "#4E8A3E"),
      "autumn" to listOf("#F2B544", "#D98A1F", "#E5793A", "#B8501F", "#C9483F", "#8E2B22", "#B8864F", "#7A5530", "#E0A070", "#A86438"),
      "candy" to listOf("#FF9FD2", "#FF5FB1", "#9FE8FF", "#4FC6F2", "#FFF08A", "#FFD23B", "#B9FF9F", "#6EDC4F", "#D2A6FF", "#A05BFF"),
      "lavender" to listOf("#D9C9FF", "#A28BFF", "#C9B8FF", "#8E74F0", "#E8C9FF", "#B985F0", "#F0C9F0", "#C985D9", "#BFB0E8", "#7F6BC7"),
      "fire" to listOf("#FFD23B", "#FF9A3C", "#FF9A3C", "#FF5E3A", "#FF5E3A", "#E5302F", "#FF7A59", "#C9241F", "#FFB35A", "#E5484D"),
      "ice" to listOf("#E6F7FF", "#A9DDF7", "#DDEBFF", "#9DBDF2", "#E9E5FF", "#B3A9F2", "#DFFBF6", "#9EE3D6", "#F0F4F8", "#B8C6D6"),
      "retro" to listOf("#FF6EC7", "#D63AF9", "#00E5FF", "#2979FF", "#FFEA00", "#FF9100", "#76FF03", "#00C853", "#FF1744", "#C51162"),
    )

    /** The widget's ground (two stops, or none), its words' colour and its icons' own colour. */
    val COLOURS: Map<String, List<String>> = mapOf(
      "dark" to listOf("#EB141420", "#EB141420", "#E9EAF2", "#8FA8FF"),
      "light" to listOf("#F2FAF9FC", "#F2FAF9FC", "#1D1A24", "#5B4BD6"),
      "glass" to listOf("#29FFFFFF", "#29FFFFFF", "#FFFFFF", "#FFFFFF"),
      "orange" to listOf("#F28C28", "#F28C28", "#FFFFFF", "#FFFFFF"),
      "red" to listOf("#E5484D", "#E5484D", "#FFFFFF", "#FFFFFF"),
      "pink" to listOf("#E5487A", "#E5487A", "#FFFFFF", "#FFFFFF"),
      "violet" to listOf("#6D5BD0", "#6D5BD0", "#FFFFFF", "#FFFFFF"),
      "blue" to listOf("#2F6FE0", "#2F6FE0", "#FFFFFF", "#FFFFFF"),
      "cyan" to listOf("#1FA3C9", "#1FA3C9", "#FFFFFF", "#FFFFFF"),
      "green" to listOf("#1F9D6B", "#1F9D6B", "#FFFFFF", "#FFFFFF"),
      "yellow" to listOf("#D9A441", "#D9A441", "#FFFFFF", "#FFFFFF"),
      "grey" to listOf("#5B6270", "#5B6270", "#FFFFFF", "#FFFFFF"),
      "black" to listOf("#0B0B0D", "#0B0B0D", "#FFFFFF", "#FFFFFF"),
      "sunset" to listOf("#FF7A59", "#E5487A", "#FFFFFF", "#FFFFFF"),
      "sea" to listOf("#2F6FE0", "#1FC9B5", "#FFFFFF", "#FFFFFF"),
      "dusk" to listOf("#6D5BD0", "#E58BD3", "#FFFFFF", "#FFFFFF"),
      "forest" to listOf("#1F9D6B", "#B8D94A", "#FFFFFF", "#FFFFFF"),
    )
    /** Colours the widget works out itself: the app's own, and none at all. */
    private val OWN_COLOURS = setOf("app", "none")

    val FIRST = WidgetLook("filled", "mono", "dark", "bar")

    /** The owner's look; the first one for anything unknown (a name from a newer or older app). */
    fun read(context: Context): WidgetLook {
      val kept = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(LOOK, null)?.split(',') ?: return FIRST
      return fit(kept.getOrNull(0), kept.getOrNull(1), kept.getOrNull(2), kept.getOrNull(3))
    }

    fun fit(shape: String?, palette: String?, colour: String?, layout: String?) = WidgetLook(
      shape?.takeIf { it in SHAPES } ?: FIRST.shape,
      palette?.takeIf { it == "mono" || it in PALETTES } ?: FIRST.palette,
      colour?.takeIf { it in OWN_COLOURS || it in COLOURS } ?: FIRST.colour,
      layout?.takeIf { it in LAYOUTS } ?: FIRST.layout,
    )

    fun keep(context: Context, look: WidgetLook) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        .putString(LOOK, listOf(look.shape, look.palette, look.colour, look.layout).joinToString(","))
        .apply()
    }

    private fun parse(hex: String) = Color.parseColor(hex)

    fun mix(a: Int, b: Int, k: Float): Int {
      fun part(shift: Int) = ((((a shr shift) and 0xFF) * (1 - k)) + (((b shr shift) and 0xFF) * k)).toInt() and 0xFF
      return Color.argb(255, part(16), part(8), part(0))
    }

    fun withAlpha(color: Int, alpha: Float): Int = (color and 0xFFFFFF) or ((alpha * 255).toInt().coerceIn(0, 255) shl 24)

    private fun pale(color: Int): Boolean =
      (0.2126f * Color.red(color) + 0.7152f * Color.green(color) + 0.0722f * Color.blue(color)) / 255f > 0.7f
  }

  /** The ground as two stops (null for none), the words' colour, the icons' own colour. */
  class Ground(val stops: Pair<Int, Int>?, val ink: Int, val icon: Int, val edge: Boolean)

  fun ground(context: Context): Ground {
    if (colour == "none") return Ground(null, Color.WHITE, Color.WHITE, false)
    if (colour == "app") {
      // The app's light or dark and its accent, as it keeps them for the call screen (erevos-phone CallLook.kt).
      val prefs = context.getSharedPreferences("erevos-look", Context.MODE_PRIVATE)
      val night = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
      val dark = when (prefs.getString("scheme", null)) {
        "light" -> false
        "dark" -> true
        else -> night
      }
      val accent = (prefs.getString("accent", null)?.let { runCatching { parse(it) }.getOrNull() } ?: 0xFF8B7CF6.toInt()) or 0xFF000000.toInt()
      val night0 = 0xFF141420.toInt()
      val day0 = 0xFFFAF9FC.toInt()
      return if (dark) {
        Ground(withAlpha(mix(night0, accent, 0.45f), 0.92f) to withAlpha(mix(night0, accent, 0.12f), 0.92f), Color.WHITE, mix(accent, Color.WHITE, 0.45f), true)
      } else {
        Ground(withAlpha(mix(day0, accent, 0.18f), 0.95f) to withAlpha(day0, 0.95f), 0xFF1D1A24.toInt(), accent, false)
      }
    }
    val c = COLOURS[colour] ?: COLOURS.getValue("dark")
    return Ground(parse(c[0]) to parse(c[1]), parse(c[2]), parse(c[3]), colour == "glass")
  }

  /** `place`'s colour (Phone 0 … Camera 4) as two stops; the widget's icon colour for "mono". */
  private fun stops(place: Int, icon: Int): Pair<Int, Int> {
    val p = PALETTES[palette] ?: return icon to icon
    return parse(p[place * 2]) to parse(p[place * 2 + 1])
  }

  /** The widget's ground as a picture of `w`×`h` pixels with round corners (a capsule for "dock"); null for none. */
  fun groundPicture(context: Context, w: Int, h: Int, density: Float): Bitmap? {
    if (layout == "float") return null
    val g = ground(context)
    val stops = g.stops ?: return null
    val bitmap = Bitmap.createBitmap(w.coerceAtLeast(1), h.coerceAtLeast(1), Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val r = if (layout == "dock") h / 2f else (if (layout == "big") 28f else 24f) * density
    val box = RectF(0f, 0f, w.toFloat(), h.toFloat())
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    paint.shader = LinearGradient(0f, 0f, w.toFloat(), h.toFloat(), stops.first, stops.second, Shader.TileMode.CLAMP)
    canvas.drawRoundRect(box, r, r, paint)
    if (g.edge) {
      val line = Paint(Paint.ANTI_ALIAS_FLAG)
      line.style = Paint.Style.STROKE
      line.strokeWidth = density
      line.color = if (colour == "glass") 0x66FFFFFF else 0x38FFFFFF
      box.inset(density / 2, density / 2)
      canvas.drawRoundRect(box, r, r, line)
    }
    return bitmap
  }

  /** `button`'s icon as a picture `size` pixels square: its glyph (`glyph`, `outline`) on its shape. */
  fun iconPicture(context: Context, place: Int, glyph: Int, outline: Int, size: Int, density: Float, icon: Int): Bitmap {
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val (a, z) = stops(place, icon)
    val s = size.toFloat()
    val c = s / 2
    val dp = density
    val mono = palette == "mono"
    // In "mono" on a white-ish icon colour (glass, a coloured ground…), the shapes are a veil of white.
    val veil = mono && pale(icon)
    fun fill(box: RectF): Paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      if (veil) color = 0x38FFFFFF else shader = LinearGradient(box.left + box.width() * 0.33f, box.top, box.left + box.width() * 0.67f, box.bottom, a, z, Shader.TileMode.CLAMP)
    }
    fun drawGlyph(res: Int, color: Int, side: Float, glow: Boolean = false) {
      val d = context.getDrawable(res)?.mutate() ?: return
      val half = side / 2
      val l = (c - half).toInt()
      val t = (c - half).toInt()
      d.setBounds(l, t, l + side.toInt(), t + side.toInt())
      d.setTint(color)
      if (glow) {
        // A soft light under the glyph: the glyph drawn blurred first.
        val glowLayer = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        d.draw(Canvas(glowLayer))
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { maskFilter = BlurMaskFilter(4 * dp, BlurMaskFilter.Blur.NORMAL) }
        val shade = glowLayer.extractAlpha()
        canvas.drawBitmap(shade, 0f, 0f, p.apply { this.color = color })
        shade.recycle()
        glowLayer.recycle()
      }
      d.draw(canvas)
    }
    // On an Erevos tile the sign is always white, as the Lock on home is (#199); on another palette dark where the colour is pale.
    val onGround = if (veil || palette == "erevos") Color.WHITE else if (pale(a)) 0xFF2A2533.toInt() else Color.WHITE
    when (shape) {
      "line" -> drawGlyph(outline, a, 30 * dp)
      "duo" -> {
        canvas.drawCircle(c, c, 18 * dp, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = withAlpha(a, 0.22f) })
        drawGlyph(glyph, a, 24 * dp)
      }
      "ring" -> {
        canvas.drawCircle(c, c, 19 * dp, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0x10FFFFFF })
        canvas.drawCircle(c, c, 19.5f * dp, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2.5f * dp; color = a })
        drawGlyph(glyph, a, 20 * dp)
      }
      "neon" -> {
        val box = RectF(c - 19 * dp, c - 19 * dp, c + 19 * dp, c + 19 * dp)
        val r = 12 * dp
        canvas.drawRoundRect(box, r, r, Paint(Paint.ANTI_ALIAS_FLAG).apply {
          style = Paint.Style.STROKE; strokeWidth = 4 * dp; color = withAlpha(a, 0.55f); maskFilter = BlurMaskFilter(5 * dp, BlurMaskFilter.Blur.NORMAL)
        })
        canvas.drawRoundRect(box, r, r, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2 * dp; color = a })
        drawGlyph(glyph, a, 22 * dp, glow = true)
      }
      in GROUNDED -> {
        val half = (if (shape == "squircle" || shape == "blob") 22f else 21f) * dp
        val box = RectF(c - half, c - half, c + half, c + half)
        val paint = fill(box)
        // A light shadow under the shape, as on the mock-up.
        if (shape != "glass") {
          val under = RectF(box).apply { offset(0f, 2 * dp) }
          // «Erevos tiles» (#199): the shadow in the tile's own deep shade, as the tiles on home cast it.
          val under0 = if (shape == "erevos" && !veil) withAlpha(mix(z, Color.BLACK, 0.5f), 0.45f) else 0x33000000
          val shade = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = under0; maskFilter = BlurMaskFilter(3 * dp, BlurMaskFilter.Blur.NORMAL) }
          canvas.drawPath(outlineOf(under, dp), shade)
        }
        if (shape == "glass") paint.alpha = 0xB0
        canvas.drawPath(outlineOf(box, dp), paint)
        if (shape == "glass" || shape == "tile" || shape == "erevos") {
          val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = dp; color = if (shape == "glass") 0x73FFFFFF else if (shape == "erevos") 0x38FFFFFF else 0x30FFFFFF }
          canvas.drawPath(outlineOf(RectF(box).apply { inset(dp / 2, dp / 2) }, dp), line)
        }
        drawGlyph(glyph, if (shape == "glass") Color.WHITE else onGround, 22 * dp)
      }
      else -> drawGlyph(glyph, if (mono) icon else a, 28 * dp)
    }
    return bitmap
  }

  /** The outline of the grounded shapes: a circle, a tile, a rounded square, a bubble or glass. */
  private fun outlineOf(box: RectF, dp: Float): Path = Path().apply {
    val w = box.width()
    when (shape) {
      "circle" -> addOval(box, Path.Direction.CW)
      "tile" -> addRoundRect(box, 12 * dp, 12 * dp, Path.Direction.CW)
      // A third of its side, as the tiles on home are rounded (components/shortcut-tile.tsx).
      "erevos" -> addRoundRect(box, w * 0.32f, w * 0.32f, Path.Direction.CW)
      "glass" -> addRoundRect(box, 14 * dp, 14 * dp, Path.Direction.CW)
      "squircle" -> addRoundRect(box, w * 0.38f, w * 0.42f, Path.Direction.CW)
      // A bubble: each corner rounded its own way.
      else -> addRoundRect(box, floatArrayOf(w * 0.58f, w * 0.5f, w * 0.42f, w * 0.6f, w * 0.45f, w * 0.4f, w * 0.55f, w * 0.5f), Path.Direction.CW)
    }
  }
}
