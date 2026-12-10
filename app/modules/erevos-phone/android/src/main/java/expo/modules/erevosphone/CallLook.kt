// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosphone

import android.animation.Animator
import android.animation.ObjectAnimator
import android.animation.PropertyValuesHolder
import android.animation.ValueAnimator
import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.DecelerateInterpolator
import android.view.animation.LinearInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout

/**
 * How the phone's call screen looks (#152): the app's light or dark, its accent and whether its
 * motion effects are on, as the app last told the module (setCallLook), since the screen shows
 * while Erevos is locked and cannot ask it. Nothing but these three is kept, the same as the copy
 * of the look the password screen shows (theme/look.ts saveLockScreenLook).
 */
internal class CallLook(val dark: Boolean, val accent: Int, val motion: Boolean) {
  // The colours of the mock-up (erevos-ui-preview/call-152), dark and light.
  val ground = if (dark) 0xFF131118.toInt() else 0xFFF4F1F8.toInt()
  val ink = if (dark) 0xFFECE8F4.toInt() else 0xFF1D1A24.toInt()
  val muted = withAlpha(ink, 0.72f)
  val faint = withAlpha(ink, 0.62f)
  // Glass: a pale fill and a brighter edge over the silk.
  val glass = if (dark) 0x14FFFFFF else 0x8CFFFFFF.toInt()
  val edge = if (dark) 0x29FFFFFF else 0xE6FFFFFF.toInt()
  // A round button: a little more than the glass under it.
  val button = if (dark) 0x1AFFFFFF else 0xBFFFFFFF.toInt()
  val pressed = if (dark) 0x40FFFFFF else 0x401D1A24
  val light = mix(accent, Color.WHITE, 0.45f)
  val warnFill = if (dark) 0xFF3A2E12.toInt() else 0xFFFDF0C8.toInt()
  val warnInk = if (dark) 0xFFFBBF24.toInt() else 0xFF8A5A00.toInt()

  companion object {
    private const val PREFS = "erevos-look"
    // The accent of the mock-up, until the app has said its own.
    const val VIOLET = 0xFF8B7CF6.toInt()
    const val BLUE = 0xFF6E9EE6.toInt()
    const val ANSWER = 0xFF22A559.toInt()
    const val END = 0xFFE5484D.toInt()
    const val END_TOP = 0xFFF0646A.toInt()

    /** Keeps the app's look for the call screen: `scheme` "light", "dark" or "system" (the phone's), `accent` "#RRGGBB". */
    fun set(context: Context, scheme: String, accent: String, motion: Boolean) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        .putString("scheme", scheme)
        .putString("accent", accent)
        .putBoolean("motion", motion)
        .apply()
    }

    fun read(context: Context): CallLook {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val night = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
      val dark = when (prefs.getString("scheme", null)) {
        "light" -> false
        "dark" -> true
        else -> night
      }
      val accent = prefs.getString("accent", null)?.let { runCatching { Color.parseColor(it) }.getOrNull() } ?: VIOLET
      // Off too while the phone's own animations are off (Developer options, or Remove animations).
      val phoneMoves = Build.VERSION.SDK_INT < 26 || ValueAnimator.areAnimatorsEnabled()
      return CallLook(dark, accent or 0xFF000000.toInt(), prefs.getBoolean("motion", true) && phoneMoves)
    }

    fun withAlpha(color: Int, alpha: Float): Int = (color and 0xFFFFFF) or ((alpha * 255).toInt().coerceIn(0, 255) shl 24)

    fun mix(a: Int, b: Int, k: Float): Int {
      fun part(shift: Int) = ((((a shr shift) and 0xFF) * (1 - k)) + (((b shr shift) and 0xFF) * k)).toInt() and 0xFF
      return (0xFF shl 24) or (part(16) shl 16) or (part(8) shl 8) or part(0)
    }
  }
}

/**
 * The silk behind the call (#152): three soft clouds of the accent, a lighter accent and a blue
 * over the ground, as the app's Silk wallpaper. With motion they drift slowly, each on its own
 * time; each cloud is a picture drawn once and only moved (a hardware layer), so a long call costs
 * the phone next to nothing. Without motion they stay where they start.
 */
internal class CallSilk(context: Context, private val look: CallLook) : FrameLayout(context) {
  private val clouds = listOf(
    // Where each lies, as parts of the screen: left, top, width, height; its colour and strength; how it drifts.
    Cloud(0.05f, 0.08f, 0.7f, 0.45f, look.accent, 0.55f, 14000L, 1),
    Cloud(0.40f, 0.30f, 0.6f, 0.40f, look.light, 0.5f, 18000L, -1),
    Cloud(0.10f, 0.60f, 0.8f, 0.40f, CallLook.BLUE, 0.36f, 22000L, 1),
  )
  private val moving = ArrayList<Animator>()

  private class Cloud(val x: Float, val y: Float, val w: Float, val h: Float, val color: Int, val strength: Float, val ms: Long, val way: Int) {
    var view: View? = null
  }

  init {
    setBackgroundColor(look.ground)
    val k = if (look.dark) 1f else 0.6f
    for (cloud in clouds) {
      val view = View(context).apply {
        background = GradientDrawable().apply {
          gradientType = GradientDrawable.RADIAL_GRADIENT
          colors = intArrayOf(CallLook.withAlpha(cloud.color, cloud.strength * k), CallLook.withAlpha(cloud.color, 0f))
        }
        setLayerType(View.LAYER_TYPE_HARDWARE, null)
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      }
      cloud.view = view
      addView(view, LayoutParams(0, 0))
    }
    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    // Placed after this layout, not during it. Each cloud is round, faded out before its edge, so
    // no edge of it shows; its height in the list says only how far down its middle lies.
    post {
      for (cloud in clouds) {
        val view = cloud.view ?: continue
        val size = (w * cloud.w).toInt()
        (view.background as GradientDrawable).gradientRadius = size / 2f
        view.layoutParams = LayoutParams(size, size).apply {
          leftMargin = (w * cloud.x).toInt()
          topMargin = (h * (cloud.y + cloud.h / 2)).toInt() - size / 2
        }
      }
    }
  }

  /** Drifts the clouds, or lets them rest where they are. */
  fun move(on: Boolean) {
    if (!on || !look.motion) {
      moving.forEach { it.pause() }
      return
    }
    if (moving.isNotEmpty()) {
      moving.forEach { it.resume() }
      return
    }
    for (cloud in clouds) {
      val view = cloud.view ?: continue
      val dx = resources.displayMetrics.widthPixels * 0.08f * cloud.way
      val dy = resources.displayMetrics.heightPixels * 0.06f
      moving.add(
        ObjectAnimator.ofPropertyValuesHolder(
          view,
          PropertyValuesHolder.ofFloat(View.TRANSLATION_X, 0f, dx),
          PropertyValuesHolder.ofFloat(View.TRANSLATION_Y, 0f, dy),
          PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.15f),
          PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 1.15f),
          PropertyValuesHolder.ofFloat(View.ROTATION, 0f, 8f * cloud.way),
        ).apply {
          duration = cloud.ms
          repeatCount = ValueAnimator.INFINITE
          repeatMode = ValueAnimator.REVERSE
          interpolator = AccelerateDecelerateInterpolator()
          start()
        },
      )
    }
  }

  fun stop() {
    moving.forEach { it.cancel() }
    moving.clear()
  }
}

/**
 * Rings that go out from the face while the call rings and while it is on (#152), one after
 * another, as waves; none without motion. It lies under the face, the face's size; the rings
 * reach past it, so what holds it must not clip them.
 */
internal class CallHalo(context: Context, private val look: CallLook, private val stroke: Int) : FrameLayout(context) {
  private val rings = ArrayList<View>()
  private val moving = ArrayList<Animator>()

  init {
    clipChildren = false
    for (i in 0 until 3) {
      val ring = View(context).apply {
        background = GradientDrawable().apply {
          shape = GradientDrawable.OVAL
          setStroke(stroke, look.accent)
        }
        alpha = 0f
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      }
      rings.add(ring)
      addView(ring, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    }
  }

  /** Sends the waves out, or stops them, gone. */
  fun move(on: Boolean) {
    if (!on || !look.motion) {
      moving.forEach { it.cancel() }
      moving.clear()
      rings.forEach { it.alpha = 0f }
      return
    }
    if (moving.isNotEmpty()) return
    rings.forEachIndexed { i, ring ->
      moving.add(
        ObjectAnimator.ofPropertyValuesHolder(
          ring,
          // From just outside the face to two thirds past it, as the mock-up's rings.
          PropertyValuesHolder.ofFloat(View.SCALE_X, 1.05f, 1.65f),
          PropertyValuesHolder.ofFloat(View.SCALE_Y, 1.05f, 1.65f),
          PropertyValuesHolder.ofFloat(View.ALPHA, 0.55f, 0f),
        ).apply {
          duration = 2400L
          startDelay = 800L * i
          repeatCount = ValueAnimator.INFINITE
          interpolator = DecelerateInterpolator()
          start()
        },
      )
    }
  }
}

/**
 * Seven small bars under the time while the call is on and the microphone is open (#152): they
 * rise and fall one after another; without motion they stand still at different heights. They
 * say that the call is live, not how loud anyone is.
 */
internal class CallWave(context: Context, look: CallLook, dp: (Int) -> Int) : LinearLayout(context) {
  private val bars = ArrayList<View>()
  private val moving = ArrayList<Animator>()
  private val delays = longArrayOf(0, 150, 300, 450, 600, 300, 100)
  private val still = floatArrayOf(0.35f, 0.6f, 0.85f, 1f, 0.75f, 0.5f, 0.3f)
  private val motion = look.motion

  init {
    orientation = HORIZONTAL
    gravity = android.view.Gravity.CENTER
    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    for (i in delays.indices) {
      val bar = View(context).apply {
        background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(look.light, look.accent)).apply {
          cornerRadius = dp(2).toFloat()
        }
        scaleY = if (motion) 0.2f else still[i]
      }
      bars.add(bar)
      addView(bar, LayoutParams(dp(4), dp(28)).apply {
        marginStart = dp(2)
        marginEnd = dp(2)
      })
    }
  }

  fun move(on: Boolean) {
    if (!on || !motion) {
      moving.forEach { it.cancel() }
      moving.clear()
      bars.forEachIndexed { i, bar -> bar.scaleY = if (motion) 0.2f else still[i] }
      return
    }
    if (moving.isNotEmpty()) return
    bars.forEachIndexed { i, bar ->
      moving.add(
        ObjectAnimator.ofFloat(bar, View.SCALE_Y, 0.2f, 1f).apply {
          duration = 550L
          startDelay = delays[i]
          repeatCount = ValueAnimator.INFINITE
          repeatMode = ValueAnimator.REVERSE
          interpolator = LinearInterpolator()
          start()
        },
      )
    }
  }
}
