// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.Point
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import com.oney.WebRTCModule.ErevosScreen

// The phone's screen shown in a call (lib/screen-share.ts), what Erevos adds around WebRTC's own
// capture of it: the notice Android wants while it is shown, in the app's words, with Stop and the
// way back to the call; an end to it as the screen goes off, on every Android (from 15 QPR1 Android
// does that itself); and the arrow the other side points with, over whatever app is in front.
//
// Erevos's own screens are not in it: every window of them is kept out meanwhile (SecureScreens.kt),
// so where Erevos is there is black. Its notices say who and what to no one while it goes on: each
// module that writes one looks at SHARING, a word of this process alone, gone with it.
internal object ScreenShare {
  /** Set while the screen is shown: read by erevos-sms and erevos-phone too, by this name. */
  const val SHARING = "erevos.sharing"
  private const val STOP = "expo.modules.erevosdevice.SCREEN_SHARE_STOP"
  // How long an arrow stays, ms.
  private const val ARROW_MS = 4_000L

  private val main = Handler(Looper.getMainLooper())
  private var receiver: BroadcastReceiver? = null
  private var arrow: ArrowView? = null
  private val gone = Runnable { dropArrow() }

  /** Told why it stops: `outside` (Stop on its notice) or `locked`; set by the module. */
  @Volatile var listener: ((String) -> Unit)? = null

  val on: Boolean
    get() = System.getProperty(SHARING) != null

  /** Before Android asks the owner: its notice's channel in the app's words, and what stops it. */
  fun prepare(context: Context, channel: String) {
    val app = context.applicationContext
    ErevosScreen.enable()
    if (Build.VERSION.SDK_INT >= 26) {
      val made = NotificationChannel(ErevosScreen.channel(), channel, NotificationManager.IMPORTANCE_LOW)
      made.setShowBadge(false)
      app.getSystemService(NotificationManager::class.java)?.createNotificationChannel(made)
    }
    System.setProperty(SHARING, "1")
    if (receiver != null) return
    val each = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) {
        // Both reach the app, which stops it and says so to them; and the capture stops here all the
        // same, should the app be slow to.
        listener?.invoke(if (intent.action == STOP) "outside" else "locked")
        dropArrow()
        if (Build.VERSION.SDK_INT >= 29) runCatching { ErevosScreen.stop(app) }
      }
    }
    val wanted = IntentFilter(Intent.ACTION_SCREEN_OFF).apply { addAction(STOP) }
    if (Build.VERSION.SDK_INT >= 33) app.registerReceiver(each, wanted, Context.RECEIVER_NOT_EXPORTED)
    else app.registerReceiver(each, wanted)
    receiver = each
  }

  /** It is shown: the library's notice, there since its service started, takes Erevos's words and buttons. */
  fun notice(context: Context, title: String, text: String, stopLabel: String, backLabel: String) {
    val app = context.applicationContext
    val id = ErevosScreen.noticeId()
    val immutable = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    val stop = PendingIntent.getBroadcast(app, id, Intent(STOP).setPackage(app.packageName), immutable)
    val open = Intent(Intent.ACTION_MAIN).setClassName(app.packageName, "${app.packageName}.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val back = PendingIntent.getActivity(app, id, open, immutable)
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(app, ErevosScreen.channel()) else @Suppress("DEPRECATION") Notification.Builder(app)
    builder
      .setSmallIcon(R.drawable.ic_notification)
      .setContentTitle(title)
      .setContentText(text)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(Notification.CATEGORY_SERVICE)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .addAction(Notification.Action.Builder(null, stopLabel, stop).build())
    if (Build.VERSION.SDK_INT >= 31) builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
    builder.setContentIntent(back).addAction(Notification.Action.Builder(null, backLabel, back).build())
    runCatching { app.getSystemService(NotificationManager::class.java)?.notify(id, builder.build()) }
  }

  /** It is shown no more: all of it goes. */
  fun stop(context: Context) {
    val app = context.applicationContext
    System.clearProperty(SHARING)
    receiver?.let { runCatching { app.unregisterReceiver(it) } }
    receiver = null
    main.post { dropArrow() }
    runCatching { ErevosScreen.stop(app) }
  }

  /** Whether the phone is locked, or its screen off, now: why Android itself stopped it. */
  fun locked(context: Context): Boolean {
    val power = context.getSystemService(PowerManager::class.java)
    val guard = context.getSystemService(KeyguardManager::class.java)
    return power?.isInteractive == false || guard?.isKeyguardLocked == true
  }

  fun arrowAllowed(context: Context): Boolean = Settings.canDrawOverlays(context)

  /** Android's own screen where the owner lets Erevos show over other apps. */
  fun askArrow(context: Context): Boolean = runCatching {
    val open = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(open)
  }.isSuccess

  /**
   * The arrow at `x` across and `y` down the screen, 0 to 1, for a moment. It takes no touch: Android 12
   * and later let a touch through to the app under it only where what is over is at most 0.8 opaque.
   */
  fun point(context: Context, x: Double, y: Double, name: String) {
    val app = context.applicationContext
    if (!on || !arrowAllowed(app) || !(x in 0.0..1.0) || !(y in 0.0..1.0)) return
    main.post {
      if (!on) return@post
      runCatching {
        val windows = app.getSystemService(WindowManager::class.java) ?: return@post
        val size = screen(windows)
        val fresh = arrow == null
        val view = arrow ?: ArrowView(app)
        val leftwards = x > 0.6
        val upwards = y > 0.85
        view.show(name, leftwards, upwards)
        val params = WindowManager.LayoutParams(
          view.wide,
          view.high,
          @Suppress("DEPRECATION")
          if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else WindowManager.LayoutParams.TYPE_SYSTEM_OVERLAY,
          WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
          PixelFormat.TRANSLUCENT,
        )
        params.gravity = Gravity.TOP or Gravity.LEFT
        params.x = (x * size.x).toInt() - if (leftwards) view.wide else 0
        params.y = (y * size.y).toInt() - if (upwards) view.high else 0
        params.alpha = 0.8f
        if (Build.VERSION.SDK_INT >= 30) {
          params.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
          params.setFitInsetsTypes(0)
        } else if (Build.VERSION.SDK_INT >= 28) {
          params.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
        if (fresh) windows.addView(view, params) else windows.updateViewLayout(view, params)
        arrow = view
      }
      main.removeCallbacks(gone)
      main.postDelayed(gone, ARROW_MS)
    }
  }

  // The whole screen, its bars too, as it is turned now: what the picture they see is of.
  private fun screen(windows: WindowManager): Point {
    if (Build.VERSION.SDK_INT >= 30) return windows.maximumWindowMetrics.bounds.let { Point(it.width(), it.height()) }
    val size = Point()
    @Suppress("DEPRECATION")
    windows.defaultDisplay.getRealSize(size)
    return size
  }

  private fun dropArrow() {
    main.removeCallbacks(gone)
    val view = arrow ?: return
    arrow = null
    runCatching { view.context.getSystemService(WindowManager::class.java)?.removeView(view) }
  }
}

/** The arrow, its tip in the corner that points, and who points beside it, when there is a name to say. */
private class ArrowView(context: Context) : View(context) {
  private val dp = resources.displayMetrics.density
  private var name = ""
  private var leftwards = false
  private var upwards = false
  private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(0xF9, 0x73, 0x16) }
  private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.WHITE
    style = Paint.Style.STROKE
    strokeWidth = 3 * dp
    strokeJoin = Paint.Join.ROUND
  }
  private val words = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.WHITE
    textSize = 14 * dp
    isFakeBoldText = true
  }

  var wide = 0
    private set
  var high = 0
    private set

  init {
    // Read aloud, it would speak over what the owner does.
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  fun show(name: String, leftwards: Boolean, upwards: Boolean) {
    this.name = if (name.length > 16) "${name.take(15)}…" else name
    this.leftwards = leftwards
    this.upwards = upwards
    wide = (ARROW * dp + if (this.name.isEmpty()) 0f else words.measureText(this.name) + 26 * dp).toInt()
    high = ((if (this.name.isEmpty()) ARROW else ARROW + 14) * dp).toInt()
    invalidate()
  }

  override fun onDraw(canvas: Canvas) {
    canvas.save()
    if (leftwards) canvas.scale(-1f, 1f, width / 2f, 0f)
    if (upwards) canvas.scale(1f, -1f, 0f, height / 2f)
    val shape = Path().apply {
      moveTo(2 * dp, 2 * dp)
      lineTo(38 * dp, 18 * dp)
      lineTo(22 * dp, 23 * dp)
      lineTo(16 * dp, 39 * dp)
      close()
    }
    canvas.drawPath(shape, edge)
    canvas.drawPath(shape, fill)
    canvas.restore()
    if (name.isEmpty()) return
    val long = words.measureText(name) + 20 * dp
    val left = if (leftwards) 0f else width - long
    val top = if (upwards) 0f else height - 26 * dp
    canvas.drawRoundRect(left, top, left + long, top + 26 * dp, 13 * dp, 13 * dp, fill)
    canvas.drawText(name, left + 10 * dp, top + 18 * dp, words)
  }

  private companion object {
    const val ARROW = 42f
  }
}
