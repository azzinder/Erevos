// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosphone

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Outline
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.telecom.Call
import android.telecom.DisconnectCause
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.telecom.VideoProfile
import android.text.InputType
import android.text.TextUtils
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * The call screen of the phone's calls, built in code: who it is, with their photo, whether the
 * call goes over Wi-Fi or in HD, on which SIM; Answer, Decline and Message (decline with an SMS)
 * while it rings, and Hold and answer while another call is on; then Mute, the keypad, where the sound goes (the earpiece, the
 * loudspeaker, a Bluetooth device, a headset), Hold, Add call, Merge or Swap, Record where the owner turned it on (Tape.kt), and End; a
 * conference lists its people, each with Separate and End where the network allows. It shows
 * over the phone's lock screen and turns the screen on, and needs no unlocking of Erevos: its own
 * task, apart from the app, which stays locked behind its password. While the phone is at the ear
 * the screen goes off.
 */
class CallActivity : Activity() {
  private val main = Handler(Looper.getMainLooper())
  private lateinit var look: CallLook
  private lateinit var silk: CallSilk
  private lateinit var halo: CallHalo
  private lateinit var faceBox: FrameLayout
  private lateinit var face: FrameLayout
  private lateinit var photo: ImageView
  private lateinit var initial: TextView
  private lateinit var title: TextView
  private lateinit var status: TextView
  // At the top, in a small pill: what kind of call, Wi-Fi, HD, which SIM; its dot green once it is on.
  private lateinit var badge: TextView
  // Under the time: the number, what the number says of itself, how many in a conference.
  private lateinit var marks: TextView
  private lateinit var wave: CallWave
  // While the call is recorded, a red line with how long; and for a moment what there is to say of it (Tape.kt).
  private lateinit var tape: TextView
  // The spam list's warning, for a number on it.
  private lateinit var warning: TextView
  private lateinit var other: TextView
  private lateinit var tones: TextView
  private lateinit var people: LinearLayout
  private lateinit var buttons: LinearLayout
  // The picture of a video call (ViLTE), under the words and buttons.
  private lateinit var video: CallVideo
  // What waits for the camera's permission: answering with video, or turning it on.
  private var afterCamera: ((Boolean) -> Unit)? = null
  private var stop: (() -> Unit)? = null
  private var keypad = false
  // Whether the screen is in front: nothing moves while it is not.
  private var resumed = false
  // The size the face was last given: large, or small over the keypad.
  private var faceSmall: Boolean? = null
  // Whether the column above the pane has too little room for the large face (a second call, a
  // short phone, a large font): the face is then small, as over the keypad, and the rest scrolls.
  private var cramped = false
  private lateinit var column: ScrollView
  private lateinit var top: LinearLayout
  private var closing = false
  private var proximity: PowerManager.WakeLock? = null
  // What the buttons were built for: they are built again only when that changes.
  private var built = ""
  // What the list of a conference's people was built for.
  private var peopleBuilt = ""
  // The call whose SIM was asked for, so it is asked once.
  private var askedSim: Call? = null
  // The ways the phone can call, read when the screen shows.
  private var accounts: List<Account> = emptyList()
  private val tick = object : Runnable {
    override fun run() {
      render()
      main.postDelayed(this, 1000)
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    overLock()
    // Screenshots set to Always keeps this screen out of them and of the recent apps too, even for
    // a call that rings with Erevos closed, before the app's code runs (erevos-device SecureScreens.kt,
    // whose names these are; with the app running, it says so to this screen itself).
    if (getSharedPreferences("erevos-secure-screens", Context.MODE_PRIVATE).getBoolean("always", false)) {
      window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
    look = CallLook.read(this)
    video = CallVideo(this, main, ::dp) { call, profile -> askedVideo(call, profile) }
    setContentView(build())
    // After the window has its decor: its insets controller does not exist before (FABLE! ω1).
    bars()
    stop = Calls.listen { render() }
    act(intent)
    render()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    closing = false
    act(intent)
    render()
  }

  override fun onResume() {
    super.onResume()
    accounts = Sims.accounts(this)
    resumed = true
    silk.move(true)
    main.removeCallbacks(tick)
    main.post(tick)
  }

  override fun onPause() {
    main.removeCallbacks(tick)
    resumed = false
    silk.move(false)
    halo.move(false)
    wave.move(false)
    super.onPause()
  }

  override fun onDestroy() {
    stop?.invoke()
    stop = null
    video.stop()
    silk.stop()
    halo.move(false)
    wave.move(false)
    main.removeCallbacksAndMessages(null)
    atEar(false)
    super.onDestroy()
  }

  // The volume keys quiet a call that rings, as on every phone.
  override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
    val volume = keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || keyCode == KeyEvent.KEYCODE_VOLUME_MUTE
    if (volume && Calls.ringing() != null) {
      runCatching { getSystemService(TelecomManager::class.java)?.silenceRinger() }
      return true
    }
    return super.onKeyDown(keyCode, event)
  }

  // Answer, from the notice of a call that rings.
  private fun act(intent: Intent?) {
    if (intent?.action != ANSWER) return
    Calls.find(intent.getIntExtra(CALL, -1))?.let { if (Calls.isRinging(it)) Calls.answer(it) }
  }

  @Suppress("DEPRECATION")
  private fun overLock() {
    if (Build.VERSION.SDK_INT >= 27) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
  }

  private fun say(en: String, el: String, vararg args: String) = Words.say(this, en, el, *args)

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private fun text(size: Float, color: Int = look.ink, bold: Boolean = false): TextView =
    TextView(this).apply {
      textSize = size
      setTextColor(color)
      gravity = Gravity.CENTER
      if (bold) typeface = Typeface.DEFAULT_BOLD
    }

  /** A rounded pane of glass: a pale fill and a brighter edge over the silk. */
  private fun glassPane(radius: Int, fill: Int = look.glass): GradientDrawable =
    GradientDrawable().apply {
      cornerRadius = dp(radius).toFloat()
      setColor(fill)
      setStroke(dp(1).coerceAtLeast(1), look.edge)
    }

  /** A small round dot, `size` across, of `color`: the badge's light. */
  private fun dot(color: Int, size: Int): GradientDrawable =
    GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(color)
      setSize(dp(size), dp(size))
    }

  // The new look of the call screen (#152, mock-up erevos-ui-preview/call-152): the silk behind,
  // the face with waves going out from it, the name large, the time, and every button on a pane
  // of glass at the bottom, with End wide under them. Light or dark and the accent as the app's.
  private fun build(): View {
    val stage = FrameLayout(this)
    silk = CallSilk(this, look)
    stage.addView(silk, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    // The video, when there is one, over the silk and under the rest.
    stage.addView(video.layer, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      clipChildren = false
      clipToPadding = false
    }
    // Drawn under the phone's bars, kept clear of them.
    root.setOnApplyWindowInsetsListener { view, insets ->
      if (Build.VERSION.SDK_INT >= 30) {
        val bars = insets.getInsets(WindowInsets.Type.systemBars())
        view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      } else {
        @Suppress("DEPRECATION")
        view.setPadding(insets.systemWindowInsetLeft, insets.systemWindowInsetTop, insets.systemWindowInsetRight, insets.systemWindowInsetBottom)
      }
      insets
    }
    badge = text(12.5f, look.muted).apply {
      maxLines = 1
      ellipsize = TextUtils.TruncateAt.END
      background = glassPane(999)
      setPadding(dp(12), dp(7), dp(12), dp(7))
      compoundDrawablePadding = dp(7)
    }
    root.addView(badge, wrap(12))
    top = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      clipChildren = false
      clipToPadding = false
      setPadding(dp(24), dp(36), dp(24), 0)
    }
    // The face, in the middle of its waves. They reach past it, so nothing around clips them.
    faceBox = FrameLayout(this).apply { clipChildren = false }
    halo = CallHalo(this, look, dp(2))
    faceBox.addView(halo, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    face = FrameLayout(this).apply {
      background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        gradientType = GradientDrawable.SWEEP_GRADIENT
        colors = intArrayOf(look.accent, look.light, CallLook.BLUE, look.accent)
      }
      outlineProvider = object : ViewOutlineProvider() {
        override fun getOutline(view: View, outline: Outline) = outline.setOval(0, 0, view.width, view.height)
      }
      clipToOutline = true
      elevation = dp(10).toFloat()
    }
    // A soft light on the face's upper left, as on glass.
    val shine = View(this).apply {
      background = GradientDrawable().apply {
        gradientType = GradientDrawable.RADIAL_GRADIENT
        setGradientCenter(0.35f, 0.25f)
        colors = intArrayOf(0x59FFFFFF, 0x00FFFFFF)
      }
    }
    initial = text(56f, Color.WHITE, true)
    photo = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP }
    face.addView(shine, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    face.addView(initial, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    face.addView(photo, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    faceBox.addView(face, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    top.addView(faceBox, LinearLayout.LayoutParams(dp(FACE_LARGE), dp(FACE_LARGE)).apply { bottomMargin = dp(26) })
    title = text(32f, look.ink, true).apply {
      maxLines = 2
      ellipsize = TextUtils.TruncateAt.END
      letterSpacing = -0.02f
    }
    status = text(17f, look.muted).apply { fontFeatureSettings = "tnum" }
    marks = text(12.5f, look.faint).apply {
      background = glassPane(999)
      setPadding(dp(10), dp(4), dp(10), dp(4))
    }
    other = text(14f, look.ink).apply {
      background = glassPane(20)
      setPadding(dp(16), dp(10), dp(16), dp(10))
    }
    top.addView(title, wrap())
    top.addView(status, wrap(8))
    top.addView(marks, wrap(10))
    tape = text(14f, Color.WHITE, true).apply {
      fontFeatureSettings = "tnum"
      compoundDrawablePadding = dp(8)
      setPadding(dp(14), dp(8), dp(14), dp(8))
      visibility = View.GONE
    }
    top.addView(tape, wrap(12))
    warning = text(14f, look.warnInk, true).apply {
      background = GradientDrawable().apply {
        cornerRadius = dp(12).toFloat()
        setColor(look.warnFill)
      }
      setPadding(dp(14), dp(8), dp(14), dp(8))
      visibility = View.GONE
    }
    top.addView(warning, wrap(12))
    top.addView(other, wrap(16))
    wave = CallWave(this, look, ::dp)
    top.addView(wave, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(34)).apply {
      gravity = Gravity.CENTER_HORIZONTAL
      topMargin = dp(20)
    })
    people = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      background = glassPane(16)
      setPadding(dp(12), dp(4), dp(12), dp(4))
      visibility = View.GONE
    }
    top.addView(people, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(16) })
    // In a column that scrolls when even the small face leaves too little room, never drawn over the pane.
    column = ScrollView(this).apply {
      isFillViewport = true
      isVerticalScrollBarEnabled = false
      overScrollMode = View.OVER_SCROLL_NEVER
      clipChildren = false
      clipToPadding = false
    }
    column.addView(top, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
    column.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> main.post { fit() } }
    root.addView(column, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
    // The pane of glass at the bottom: a small grip, the keys typed (with the keypad), the buttons.
    val tray = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      background = glassPane(34)
      setPadding(dp(14), dp(12), dp(14), dp(18))
    }
    tray.addView(
      View(this).apply { background = GradientDrawable().apply { cornerRadius = dp(3).toFloat(); setColor(look.edge) } },
      LinearLayout.LayoutParams(dp(40), dp(5)).apply {
        gravity = Gravity.CENTER_HORIZONTAL
        bottomMargin = dp(6)
      },
    )
    tones = text(26f, look.ink).apply {
      maxLines = 1
      ellipsize = TextUtils.TruncateAt.START
      letterSpacing = 0.12f
      fontFeatureSettings = "tnum"
    }
    tray.addView(tones, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(8) })
    buttons = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
    }
    tray.addView(buttons, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
    root.addView(tray, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
      marginStart = dp(14)
      marginEnd = dp(14)
      topMargin = dp(12)
      bottomMargin = dp(16)
    })
    stage.addView(root, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    return stage
  }

  private fun wrap(above: Int = 0) =
    LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
      gravity = Gravity.CENTER_HORIZONTAL
      topMargin = dp(above)
    }

  /**
   * After each layout: the face goes small when the column holds more than its room (FABLE! σ1),
   * and large again once the large one fits, so nothing above the pane draws over it.
   */
  private fun fit() {
    // Once small, it stays small until what the screen shows changes (render resets it): going
    // large also makes the name larger, so a step back on room alone could swing for ever (FABLE! ψ1).
    if (isFinishing || keypad || cramped) return
    val room = column.height
    if (room <= 0) return
    // What the column's own lines take: the column itself is stretched to at least the room.
    var wanted = top.paddingTop + top.paddingBottom
    for (i in 0 until top.childCount) {
      val child = top.getChildAt(i)
      if (child.visibility == View.GONE) continue
      val place = child.layoutParams as LinearLayout.LayoutParams
      wanted += child.height + place.topMargin + place.bottomMargin
    }
    if (wanted > room) {
      cramped = true
      faceSize(true)
    }
  }

  // The phone's bars over the call screen's own ground: their icons dark on the light look,
  // light on the dark one (FABLE! φ1), and drawn over the silk rather than on a black strip.
  @Suppress("DEPRECATION")
  private fun bars() {
    window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
    window.statusBarColor = Color.TRANSPARENT
    window.navigationBarColor = Color.TRANSPARENT
    if (Build.VERSION.SDK_INT >= 30) {
      window.setDecorFitsSystemWindows(false)
      val both = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
      window.insetsController?.setSystemBarsAppearance(if (look.dark) 0 else both, both)
    } else {
      var flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
      if (!look.dark && Build.VERSION.SDK_INT >= 23) flags = flags or View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
      if (!look.dark && Build.VERSION.SDK_INT >= 26) flags = flags or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
      window.decorView.systemUiVisibility = flags
    }
  }

  /** The face large, or small over the keypad or where room is short, with the name to match. */
  private fun faceSize(small: Boolean) {
    if (faceSmall == small) return
    faceSmall = small
    val size = dp(if (small) FACE_SMALL else FACE_LARGE)
    faceBox.layoutParams = (faceBox.layoutParams as LinearLayout.LayoutParams).apply {
      width = size
      height = size
      bottomMargin = dp(if (small) 14 else 26)
    }
    initial.textSize = if (small) 32f else 56f
    title.textSize = if (small) 24f else 32f
  }

  /**
   * A round button with its picture and, below it, what it does. `on`: a setting that is on, the
   * button then filled with the ink and ringed with the accent. `fill`: a button of its own colour
   * (Answer, Decline), its picture white.
   */
  private fun round(label: String, glyph: String?, onClick: () -> Unit, fill: Int? = null, on: Boolean = false, turn: Float = 0f, size: Int = 62): View {
    val cell = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setPadding(0, dp(10), 0, 0)
    }
    val circle = FrameLayout(this).apply {
      background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        when {
          on -> {
            setColor(look.ink)
            setStroke(dp(4), CallLook.withAlpha(look.accent, 0.4f))
          }
          fill != null -> setColor(fill)
          else -> {
            setColor(look.button)
            setStroke(dp(1).coerceAtLeast(1), look.edge)
          }
        }
      }
      foreground = RippleDrawable(ColorStateList.valueOf(look.pressed), null, GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(Color.WHITE)
      })
      if (fill != null) elevation = dp(6).toFloat()
      contentDescription = label
      isClickable = true
      setOnClickListener { onClick() }
    }
    val ink = when {
      on -> look.ground
      fill != null -> Color.WHITE
      else -> look.ink
    }
    if (glyph != null) {
      circle.addView(ImageView(this).apply { setImageDrawable(Glyph(glyph, ink, turn)) }, FrameLayout.LayoutParams(dp(26), dp(26), Gravity.CENTER))
    }
    cell.addView(circle, LinearLayout.LayoutParams(dp(size), dp(size)))
    if (label.isNotEmpty()) {
      cell.addView(
        text(12.5f, look.muted).apply {
          this.text = label
          maxLines = 2
        },
        LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(7) },
      )
    }
    return cell
  }

  /** A line of buttons, each a third of the pane, together in the middle. */
  private fun row(vararg cells: View?) {
    val line = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_HORIZONTAL
      weightSum = 3f
    }
    for (cell in cells) if (cell != null) line.addView(cell, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    if (line.childCount > 0) buttons.addView(line, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(4) })
  }

  /** The buttons three to a line, as in a grid. */
  private fun grid(cells: List<View?>) {
    cells.filterNotNull().chunked(3).forEach { row(*it.toTypedArray()) }
  }

  /** The wide red End under the buttons, and `beside` it on its left, when given (the keypad's Hide). */
  private fun endLine(beside: View? = null) {
    val line = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
    }
    if (beside != null) line.addView(beside, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(16) })
    val label = say("End", "Τέλος")
    val end = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(CallLook.END_TOP, CallLook.END)).apply { cornerRadius = dp(31).toFloat() }
      foreground = RippleDrawable(ColorStateList.valueOf(0x40FFFFFF), null, GradientDrawable().apply {
        cornerRadius = dp(31).toFloat()
        setColor(Color.WHITE)
      })
      elevation = dp(8).toFloat()
      contentDescription = label
      isClickable = true
      setOnClickListener { (Calls.front() ?: Calls.ringing())?.disconnect() }
    }
    end.addView(ImageView(this).apply { setImageDrawable(Glyph(Glyph.CALL, Color.WHITE, 135f)) }, LinearLayout.LayoutParams(dp(24), dp(24)).apply { marginEnd = dp(10) })
    end.addView(text(16f, Color.WHITE, true).apply {
      this.text = label
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
    })
    line.addView(end, LinearLayout.LayoutParams(dp(if (beside != null) 168 else 200), dp(62)))
    buttons.addView(line, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(18) })
  }

  private fun render() {
    // A call that rings while "Call ended" still shows (1.5 s) shows at once, not that dark screen.
    if (closing && Calls.ringing() == null) return
    closing = false
    val ringing = Calls.ringing()
    val front = Calls.front()
    val shown = ringing ?: front
    if (shown == null) {
      ended()
      return
    }
    val state = Calls.state(shown)
    val caller = Callers.of(this, shown)
    val conference = shown.details.hasProperty(Call.Details.PROPERTY_CONFERENCE)
    val name = when {
      conference -> say("Conference call", "Κλήση συνδιάσκεψης")
      caller.name != null -> caller.name
      caller.number.isNotEmpty() -> Callers.shown(this, caller.number)
      else -> Callers.hidden(this, shown) ?: say("Unknown number", "Άγνωστος αριθμός")
    }
    title.text = name
    initial.text = name.firstOrNull { it.isLetterOrDigit() }?.uppercase() ?: ""
    photo.setImageBitmap(caller.photo)
    photo.visibility = if (caller.photo != null) View.VISIBLE else View.GONE
    // A conference lists its people instead of the face, with End or Separate for each.
    val members = if (conference && !keypad && ringing == null) shown.children.filter { Calls.state(it) != Call.STATE_DISCONNECTED } else emptyList()
    // A video call shows the other side's picture instead of the face.
    val videoNow = ringing == null && !keypad && state == Call.STATE_ACTIVE && video.isVideo(shown)
    video.follow(if (ringing == null) shown else null, videoNow)
    // Over the keypad the face stays, small (#152).
    faceBox.visibility = if (members.isNotEmpty() || videoNow) View.GONE else View.VISIBLE
    faceSize(keypad || cramped)
    // Their picture covers the silk: it rests under it.
    silk.visibility = if (videoNow) View.INVISIBLE else View.VISIBLE
    showPeople(members)
    status.text = statusOf(shown, state)
    // Under the time: the number, for a contact, and what the number says of itself, for one that is none of them.
    val parts = ArrayList<String>()
    if (caller.name != null && caller.number.isNotEmpty() && !conference) parts.add(Callers.shown(this, caller.number))
    if (!conference) caller.info?.let { parts.add(it) }
    val spam = if (conference) null else caller.spam
    warning.text = if (spam.isNullOrBlank()) say("Possible spam: on your spam list", "Πιθανό spam: στη λίστα spam") else say("Possible spam: {0}", "Πιθανό spam: {0}", spam)
    warning.visibility = if (spam != null && !keypad) View.VISIBLE else View.GONE
    showTape(shown)
    if (conference) shown.children.size.takeIf { it > 0 }?.let { parts.add(say("{0} people", "{0} άτομα", "$it")) }
    marks.text = parts.joinToString(" · ")
    marks.visibility = if (parts.isEmpty() || keypad) View.GONE else View.VISIBLE
    // At the top: what kind of call, and how it goes.
    val kind = ArrayList<String>()
    kind.add(
      when {
        conference -> say("Conference call", "Κλήση συνδιάσκεψης")
        video.isVideo(shown) -> say("Video call", "Βιντεοκλήση")
        else -> say("Phone call", "Τηλεφωνική κλήση")
      },
    )
    if (shown.details.hasProperty(Call.Details.PROPERTY_WIFI)) kind.add("Wi-Fi")
    if (shown.details.hasProperty(Call.Details.PROPERTY_HIGH_DEF_AUDIO)) kind.add("HD")
    simLabel(shown)?.let { kind.add(it) }
    badge.text = kind.joinToString(" · ")
    // Its light: green once the call is on, amber while it rings or calls, none on hold.
    val light = when (state) {
      Call.STATE_ACTIVE -> 0xFF3DD68C.toInt()
      Call.STATE_HOLDING -> null
      else -> 0xFFF5B83D.toInt()
    }
    badge.setCompoundDrawablesRelativeWithIntrinsicBounds(light?.let { dot(it, 7) }, null, null, null)
    badge.contentDescription = listOfNotNull(
      say("Phone call", "Τηλεφωνική κλήση").takeIf { !conference && !video.isVideo(shown) },
      say("Video call", "Βιντεοκλήση").takeIf { video.isVideo(shown) && !conference },
      say("Conference call", "Κλήση συνδιάσκεψης").takeIf { conference },
      say("Wi-Fi calling", "Κλήση μέσω Wi-Fi").takeIf { shown.details.hasProperty(Call.Details.PROPERTY_WIFI) },
      say("HD voice", "Φωνή HD").takeIf { shown.details.hasProperty(Call.Details.PROPERTY_HIGH_DEF_AUDIO) },
      simLabel(shown),
    ).joinToString(", ")

    // The other call: the one on while this rings, or the one on hold, which a tap brings back.
    val second = if (ringing != null) front else Calls.other(shown)
    if (second != null && !keypad) {
      val who = nameOf(second)
      other.visibility = View.VISIBLE
      if (ringing != null) {
        other.text = say("In a call with {0}", "Σε κλήση με: {0}", who)
        other.setOnClickListener(null)
      } else {
        other.text = say("On hold: {0}. Tap to talk.", "Σε αναμονή: {0}. Πάτα για να μιλήσεις.", who)
        other.setOnClickListener { Calls.front()?.let { Calls.swap(it) } }
      }
    } else {
      other.visibility = View.GONE
    }
    tones.visibility = if (keypad) View.VISIBLE else View.GONE
    // The waves go out from the face while it rings or calls and while the call is on, the bars
    // move while the microphone is open; only with the screen in front, and with motion.
    val faceShown = faceBox.visibility == View.VISIBLE
    halo.move(resumed && faceShown && !keypad && state != Call.STATE_HOLDING && state != Call.STATE_DISCONNECTING)
    val live = ringing == null && state == Call.STATE_ACTIVE && !keypad && members.isEmpty() && !videoNow
    wave.visibility = if (live && !Calls.muted) View.VISIBLE else View.GONE
    wave.move(resumed && live && !Calls.muted)

    val route = Calls.route
    val layout = when {
      ringing != null && front != null -> "waiting"
      ringing != null -> "ringing"
      state == Call.STATE_SELECT_PHONE_ACCOUNT -> "sim"
      keypad -> "keypad"
      else -> "call"
    }
    val key = listOf(
      layout, Calls.id(shown), state, Calls.muted, route?.kind, route?.name, Calls.routes.size, Calls.canAdd,
      Calls.canHold(shown), Calls.canMerge(shown), second?.let { Calls.state(it) }, Words.lang(this),
      shown.details.can(Call.Details.CAPABILITY_RESPOND_VIA_TEXT), video.isVideo(shown), video.canVideo(shown),
      Tape.offers(this, shown), Tape.call === shown,
    ).joinToString("|")
    if (key != built) {
      built = key
      // What shows changed: the large face is tried again, and fit() makes it small if it does not fit.
      if (cramped) {
        cramped = false
        faceSize(keypad)
      }
      buttons.removeAllViews()
      when (layout) {
        "ringing" -> {
          if (video.isVideo(shown)) {
            row(declineButton(), answerButton(say("Audio only", "Μόνο ήχος")), round(say("Answer with video", "Απάντηση με βίντεο"), Glyph.VIDEO, { answerWithVideo() }, fill = CallLook.ANSWER, size = 72))
          } else {
            row(declineButton(), answerButton(say("Answer", "Απάντηση")))
          }
          row(messageButton(shown))
        }
        "waiting" -> {
          row(declineButton(), answerButton(say("Hold and answer", "Αναμονή και απάντηση")))
          row(messageButton(shown), round(say("End and answer", "Τέλος και απάντηση"), Glyph.CALL, { Calls.ringing()?.let { Calls.endAndAnswer(it) } }))
        }
        "sim" -> endLine()
        "keypad" -> keys()
        else -> controls(shown, second)
      }
    }
    if (state == Call.STATE_SELECT_PHONE_ACCOUNT && askedSim !== shown) {
      askedSim = shown
      askSim(shown)
    }
    // At the ear the screen goes off; with the keypad, the loudspeaker or a headset it stays on.
    val talking = ringing == null && (state == Call.STATE_ACTIVE || state == Call.STATE_DIALING || state == Call.STATE_CONNECTING)
    atEar(talking && !keypad && !videoNow && (route == null || route.kind == Calls.EARPIECE))
    if (ringing != null) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
  }

  /** The people of a conference, each with Separate (talk with them alone, the others held) and
   *  End, where the network allows them. Built again only when who or what changes. */
  private fun showPeople(members: List<Call>) {
    val key = members.joinToString(";") {
      listOf(Calls.id(it), nameOf(it), it.details.can(Call.Details.CAPABILITY_SEPARATE_FROM_CONFERENCE), it.details.can(Call.Details.CAPABILITY_DISCONNECT_FROM_CONFERENCE), Words.lang(this)).joinToString("|")
    }
    if (key == peopleBuilt) return
    peopleBuilt = key
    people.removeAllViews()
    people.visibility = if (members.isEmpty()) View.GONE else View.VISIBLE
    for (member in members) {
      val line = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        setPadding(0, dp(8), 0, dp(8))
      }
      val name = text(16f, look.ink).apply {
        this.text = nameOf(member)
        gravity = Gravity.START or Gravity.CENTER_VERTICAL
        maxLines = 1
        ellipsize = TextUtils.TruncateAt.END
      }
      line.addView(name, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
      if (member.details.can(Call.Details.CAPABILITY_SEPARATE_FROM_CONFERENCE)) {
        line.addView(pill(say("Separate", "Χωριστά"), look.button, look.ink) { member.splitFromConference() }, pillPlace())
      }
      if (member.details.can(Call.Details.CAPABILITY_DISCONNECT_FROM_CONFERENCE)) {
        line.addView(pill(say("End", "Τέλος"), CallLook.END, Color.WHITE) { member.disconnect() }, pillPlace())
      }
      people.addView(line, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
    }
  }

  private fun pillPlace() =
    LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(8) }

  /** A small rounded button with words, for a line of the conference's people. */
  private fun pill(label: String, fill: Int, ink: Int, onClick: () -> Unit): View =
    text(14f, ink, true).apply {
      this.text = label
      background = GradientDrawable().apply {
        cornerRadius = dp(14).toFloat()
        setColor(fill)
      }
      foreground = RippleDrawable(ColorStateList.valueOf(look.pressed), null, null)
      setPadding(dp(12), dp(6), dp(12), dp(6))
      contentDescription = label
      isClickable = true
      setOnClickListener { onClick() }
    }

  private fun nameOf(call: Call): String {
    if (call.details.hasProperty(Call.Details.PROPERTY_CONFERENCE)) return say("Conference call", "Κλήση συνδιάσκεψης")
    val caller = Callers.of(this, call)
    return caller.name ?: caller.number.takeIf { it.isNotEmpty() }?.let { Callers.shown(this, it) }
      ?: Callers.hidden(this, call) ?: say("Unknown number", "Άγνωστος αριθμός")
  }

  private fun statusOf(call: Call, state: Int): String =
    when (state) {
      Call.STATE_RINGING, Call.STATE_SIMULATED_RINGING ->
        if (video.isVideo(call)) say("Incoming video call", "Εισερχόμενη βιντεοκλήση") else say("Incoming call", "Εισερχόμενη κλήση")
      Call.STATE_SELECT_PHONE_ACCOUNT -> say("Choose the SIM", "Διάλεξε SIM")
      Call.STATE_HOLDING -> say("On hold", "Σε αναμονή")
      Call.STATE_DISCONNECTING -> say("Hanging up…", "Κλείσιμο…")
      Call.STATE_DISCONNECTED -> say("Call ended", "Η κλήση τελείωσε")
      Call.STATE_ACTIVE -> {
        val since = call.details.connectTimeMillis
        if (since > 0) duration((System.currentTimeMillis() - since) / 1000) else ""
      }
      else -> say("Calling…", "Κλήση…")
    }

  /** The SIM a call is on, when the phone has more than one way to call. */
  private fun simLabel(call: Call): String? {
    val handle = call.details.accountHandle ?: return null
    if (accounts.size < 2) return null
    return accounts.firstOrNull { it.handle == handle }?.let(Sims::label)
  }

  // Answers the call that rings with video, once the camera may be used; without it, with sound only.
  private fun answerWithVideo() {
    withCamera { yes -> Calls.ringing()?.let { if (yes) Calls.answerVideo(it) else Calls.answer(it) } }
  }

  // The other side asks to turn video on during the call.
  private fun askedVideo(call: Call, profile: VideoProfile) {
    if (isFinishing || !VideoProfile.isVideo(profile.videoState)) return
    AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
      .setTitle(say("{0} wants to turn video on", "{0} θέλει να ανοίξει βίντεο", nameOf(call)))
      .setPositiveButton(say("Turn video on", "Άνοιγμα βίντεο")) { _, _ -> withCamera { yes -> video.answer(call, profile, yes) } }
      .setNegativeButton(say("Keep to sound", "Μόνο ήχος")) { _, _ -> video.answer(call, profile, false) }
      .setOnCancelListener { video.answer(call, profile, false) }
      .show()
  }

  // Runs `then` once Android says whether the camera may be used, asking it first when needed.
  private fun withCamera(then: (Boolean) -> Unit) {
    if (video.mayUseCamera()) {
      then(true)
      return
    }
    afterCamera = then
    requestPermissions(arrayOf(Manifest.permission.CAMERA), CAMERA_ASK)
  }

  override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults)
    if (requestCode != CAMERA_ASK) return
    val then = afterCamera
    afterCamera = null
    then?.invoke(grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED)
    built = ""
    render()
  }

  private fun answerButton(label: String) =
    round(label, Glyph.CALL, { Calls.ringing()?.let { Calls.answer(it) } }, fill = CallLook.ANSWER, size = 72)

  private fun declineButton() =
    round(say("Decline", "Απόρριψη"), Glyph.CALL, { Calls.ringing()?.reject(false, null) }, fill = CallLook.END, turn = 135f, size = 72)

  // Declines with an SMS to the caller, when Telecom can send one: it sends it itself, from the
  // phone's SMS, so it shows among the SMS too.
  private fun messageButton(call: Call): View? {
    if (!call.details.can(Call.Details.CAPABILITY_RESPOND_VIA_TEXT) || Callers.number(call).isEmpty()) return null
    return round(say("Message", "Μήνυμα"), Glyph.MESSAGE, { declineWithMessage(call) })
  }

  private fun declineWithMessage(call: Call) {
    val replies = Replies.list(this)
    val choices = replies + say("Write your own…", "Γράψε δικό σου…")
    AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
      .setTitle(say("Decline with a message", "Απόρριψη με μήνυμα"))
      .setItems(choices.toTypedArray()) { _, which ->
        if (which < replies.size) call.reject(true, replies[which]) else writeMessage(call)
      }
      .show()
  }

  private fun writeMessage(call: Call) {
    val field = EditText(this).apply {
      inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES or InputType.TYPE_TEXT_FLAG_MULTI_LINE
      hint = say("Message", "Μήνυμα")
    }
    val frame = FrameLayout(this).apply {
      setPadding(dp(20), dp(8), dp(20), 0)
      addView(field)
    }
    val dialog = AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
      .setTitle(say("Decline with a message", "Απόρριψη με μήνυμα"))
      .setView(frame)
      .setPositiveButton(say("Send", "Αποστολή")) { _, _ ->
        field.text.toString().trim().takeIf { it.isNotEmpty() }?.let { call.reject(true, it) }
      }
      .setNegativeButton(say("Cancel", "Άκυρο"), null)
      .create()
    dialog.window?.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE)
    dialog.show()
    field.requestFocus()
  }

  private fun controls(call: Call, second: Call?) {
    val held = Calls.state(call) == Call.STATE_HOLDING
    val route = Calls.route
    val soundGlyph = if (route?.kind == Calls.BLUETOOTH) Glyph.BLUETOOTH else Glyph.SPEAKER
    val soundOn = route != null && route.kind != Calls.EARPIECE
    val many = Calls.routes.any { it.kind == Calls.BLUETOOTH || it.kind == Calls.WIRED || it.kind == Calls.STREAMING }
    val soundLabel = if (many && route != null) routeName(route) else say("Speaker", "Ηχείο")
    val merge = Calls.canMerge(call)
    val swap = second != null && Calls.state(second) == Call.STATE_HOLDING
    // Three to a line on the pane (#152): Mute, the keypad, the sound; video; Hold, another call, Merge or Swap.
    grid(
      listOf(
        round(if (Calls.muted) say("Unmute", "Ήχος") else say("Mute", "Σίγαση"), Glyph.MIC, { Calls.mute(!Calls.muted) }, on = Calls.muted),
        round(say("Keypad", "Πληκτρολόγιο"), Glyph.KEYPAD, {
          keypad = true
          built = ""
          render()
        }),
        round(soundLabel, soundGlyph, { sound() }, on = soundOn),
        if (video.isVideo(call)) round(say("Camera off", "Κλείσιμο κάμερας"), Glyph.VIDEO, { video.ask(call, false) }, on = true) else null,
        if (video.isVideo(call)) round(say("Switch camera", "Αλλαγή κάμερας"), Glyph.FLIP, { video.switchCamera() }) else null,
        if (!video.isVideo(call) && video.canVideo(call) && Calls.state(call) == Call.STATE_ACTIVE) {
          round(say("Video", "Βίντεο"), Glyph.VIDEO, { withCamera { yes -> if (yes) video.ask(call, true) } })
        } else {
          null
        },
        if (Calls.canHold(call) || held) round(if (held) say("Resume", "Συνέχεια") else say("Hold", "Αναμονή"), Glyph.PAUSE, { if (held) call.unhold() else call.hold() }, on = held) else null,
        recordButton(call),
        if (Calls.canAdd) round(say("Add call", "Νέα κλήση"), Glyph.ADD, { addCall() }) else null,
        when {
          merge -> round(say("Merge", "Συγχώνευση"), Glyph.MERGE, { Calls.merge(call) })
          swap -> round(say("Swap", "Εναλλαγή"), Glyph.SWAP, { Calls.swap(call) })
          else -> null
        },
      ),
    )
    endLine()
  }

  /** The red line of a recording, over the keypad too, so it is never out of sight. */
  private fun showTape(call: Call) {
    val on = Tape.call === call
    val says = Tape.says()
    val lines = ArrayList<String>()
    if (on) {
      val since = Tape.since
      lines.add(if (since > 0) say("Recording", "Ηχογράφηση") + "  " + duration((SystemClock.elapsedRealtime() - since) / 1000) else say("The recording is starting…", "Ξεκινά η ηχογράφηση…"))
    }
    if (says.isNotEmpty()) lines.add(says)
    tape.visibility = if (lines.isEmpty()) View.GONE else View.VISIBLE
    val words = lines.joinToString("\n")
    if (tape.text.toString() == words) return
    tape.text = words
    tape.setTextColor(if (on) Color.WHITE else look.ink)
    tape.background = if (on) GradientDrawable().apply { cornerRadius = dp(18).toFloat(); setColor(CallLook.END) } else glassPane(18)
    tape.setCompoundDrawablesRelativeWithIntrinsicBounds(if (on) dot(Color.WHITE, 9) else null, null, null, null)
  }

  // Record, for a call the owner may record; Stop while it goes on.
  private fun recordButton(call: Call): View? {
    if (Tape.call === call) return round(say("Stop recording", "Τέλος ηχογράφησης"), Glyph.RECORD, { Tape.stop() }, fill = CallLook.END)
    if (!Tape.offers(this, call)) return null
    return round(say("Record", "Ηχογράφηση"), Glyph.RECORD, { askRecord(call) })
  }

  // The other side agrees first; and Shizuku, which a restart of the phone stops, has to run.
  private fun askRecord(call: Call) {
    val dialog = AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
    when (Tape.shizuku(this)) {
      "ready" -> dialog
        .setTitle(say("Do they agree to be recorded?", "Συμφωνεί να ηχογραφηθεί;"))
        .setMessage(say("Ask them now. In Greece and many other countries the law wants the other side to agree. A voice will also say on the line that the call is recorded.", "Ρώτησε τώρα. Στην Ελλάδα και σε πολλές χώρες ο νόμος θέλει να συμφωνεί και η άλλη πλευρά. Μια φωνή θα πει και στη γραμμή ότι η κλήση ηχογραφείται."))
        .setPositiveButton(say("They agreed: record", "Συμφώνησε: ηχογράφηση")) { _, _ -> Tape.start(this, call) }
      "stopped" -> dialog
        .setTitle(say("Shizuku is not running", "Το Shizuku δεν τρέχει"))
        .setMessage(say("Recording needs it, and it stops each time the phone restarts. Open it, tap Start, and come back to the call.", "Η ηχογράφηση το χρειάζεται, και σταματά κάθε φορά που ξανανοίγει το κινητό. Άνοιξέ το, πάτα Έναρξη και γύρνα στην κλήση."))
        .setPositiveButton(say("Open Shizuku", "Άνοιγμα Shizuku")) { _, _ -> unlocked { Tape.openShizuku(this) } }
      else -> dialog
        .setTitle(say("Recording is not ready", "Η ηχογράφηση δεν είναι έτοιμη"))
        .setMessage(say("Finish setting it up in Erevos: Phone, Settings, Recording calls.", "Τελείωσε τη ρύθμιση στο Erevos: Τηλέφωνο, Ρυθμίσεις, Ηχογράφηση κλήσεων."))
    }
    dialog.setNegativeButton(say("Cancel", "Άκυρο"), null).show()
  }

  // The keypad, for the tones a menu on the line asks for: each key sounds while it is held.
  // Keys with rounded corners, the letters under each digit, as in the mock-up (#152).
  @SuppressLint("ClickableViewAccessibility")
  private fun keys() {
    val letters = mapOf('2' to "ABC", '3' to "DEF", '4' to "GHI", '5' to "JKL", '6' to "MNO", '7' to "PQRS", '8' to "TUV", '9' to "WXYZ", '0' to "+")
    val rows = listOf("123", "456", "789", "*0#")
    for (keys in rows) {
      val line = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
      for (key in keys) {
        val cell = LinearLayout(this).apply {
          orientation = LinearLayout.VERTICAL
          gravity = Gravity.CENTER
          background = glassPane(20, look.button)
          foreground = RippleDrawable(ColorStateList.valueOf(look.pressed), null, GradientDrawable().apply {
            cornerRadius = dp(20).toFloat()
            setColor(Color.WHITE)
          })
          contentDescription = key.toString()
          isClickable = true
        }
        cell.addView(text(26f, look.ink).apply { text = key.toString(); includeFontPadding = false })
        cell.addView(text(9.5f, look.faint).apply {
          text = letters[key] ?: " "
          letterSpacing = 0.15f
          includeFontPadding = false
        })
        cell.setOnTouchListener { view, event ->
          val call = Calls.front()
          when (event.action) {
            MotionEvent.ACTION_DOWN -> {
              call?.playDtmfTone(key)
              tones.append(key.toString())
              view.isPressed = true
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
              call?.stopDtmfTone()
              view.isPressed = false
            }
          }
          true
        }
        line.addView(cell, LinearLayout.LayoutParams(0, dp(58), 1f).apply {
          marginStart = dp(6)
          marginEnd = dp(6)
        })
      }
      buttons.addView(line, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(12) })
    }
    val hide = round(say("Hide", "Απόκρυψη"), Glyph.KEYPAD, {
      keypad = false
      built = ""
      render()
    }, size = 52)
    endLine(hide)
  }

  private fun routeName(route: Route): String =
    when (route.kind) {
      Calls.EARPIECE -> say("Phone", "Τηλέφωνο")
      Calls.SPEAKER -> say("Speaker", "Ηχείο")
      Calls.WIRED -> say("Headset", "Ακουστικά")
      Calls.BLUETOOTH -> route.name?.takeIf { it.isNotBlank() } ?: "Bluetooth"
      else -> route.name?.takeIf { it.isNotBlank() } ?: say("Elsewhere", "Αλλού")
    }

  // With only the earpiece and the loudspeaker, one tap moves the sound; with a Bluetooth device
  // or a headset, the places to choose from.
  private fun sound() {
    val routes = Calls.routes
    val current = Calls.route
    if (routes.none { it.kind == Calls.BLUETOOTH || it.kind == Calls.WIRED || it.kind == Calls.STREAMING }) {
      val next = if (current?.kind == Calls.SPEAKER) routes.firstOrNull { it.kind != Calls.SPEAKER } else routes.firstOrNull { it.kind == Calls.SPEAKER }
      next?.let { Calls.moveSound(it) }
      return
    }
    val names = routes.map(::routeName).toTypedArray()
    AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
      .setTitle(say("Sound", "Ήχος"))
      .setSingleChoiceItems(names, routes.indexOfFirst { it === current }) { dialog, which ->
        Calls.moveSound(routes[which])
        dialog.dismiss()
      }
      .show()
  }

  // Another call: Erevos's own keypad, which opens once Erevos is unlocked, after the phone.
  private fun addCall() {
    val open = {
      val link = Intent(Intent.ACTION_VIEW, Uri.parse("erevos://phone")).setPackage(packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      runCatching { startActivity(link) }
      Unit
    }
    unlocked(open)
  }

  // Runs `open` once the phone is unlocked, which is asked for when it is not.
  private fun unlocked(open: () -> Unit) {
    val keyguard = getSystemService(KeyguardManager::class.java)
    if (Build.VERSION.SDK_INT >= 26 && keyguard?.isKeyguardLocked == true) {
      keyguard.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
        override fun onDismissSucceeded() = open()
      })
    } else {
      open()
    }
  }

  // A call made without a SIM chosen, on a phone that asks each time: Telecom waits for one.
  @Suppress("DEPRECATION")
  private fun askSim(call: Call) {
    val offered = call.details.intentExtras?.getParcelableArrayList<PhoneAccountHandle>(Call.AVAILABLE_PHONE_ACCOUNTS)
      ?: call.details.extras?.getParcelableArrayList<PhoneAccountHandle>(Call.AVAILABLE_PHONE_ACCOUNTS)
    val accounts = Sims.accounts(this).filter { offered == null || offered.contains(it.handle) }
    val handles = if (accounts.isNotEmpty()) accounts.map { it.handle } else offered ?: emptyList()
    if (handles.isEmpty()) return
    val names = if (accounts.isNotEmpty()) accounts.map { listOf(Sims.label(it), it.label).filter { l -> l.isNotEmpty() }.distinct().joinToString(" · ") } else handles.map { it.id }
    AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
      .setTitle(say("Call on", "Κλήση από"))
      .setItems(names.toTypedArray()) { _, which -> call.phoneAccountSelected(handles[which], false) }
      .setOnCancelListener { call.disconnect() }
      .show()
  }

  // No call is on any more: why it ended, a moment, then the screen goes.
  private fun ended() {
    val last = Calls.all.lastOrNull { it.parent == null } ?: Calls.ended
    // Telecom's reason, when it says more than that the call ended: busy, no service, and so on.
    val cause = last?.details?.disconnectCause
    val plain = setOf(DisconnectCause.LOCAL, DisconnectCause.REMOTE, DisconnectCause.REJECTED, DisconnectCause.MISSED, DisconnectCause.CANCELED, DisconnectCause.ANSWERED_ELSEWHERE)
    val why = if (cause != null && cause.code !in plain) cause.label?.toString()?.takeIf { it.isNotBlank() } else null
    status.text = listOfNotNull(say("Call ended", "Η κλήση τελείωσε"), why).joinToString(" · ")
    other.visibility = View.GONE
    tones.visibility = View.GONE
    people.visibility = View.GONE
    halo.move(false)
    wave.move(false)
    wave.visibility = View.GONE
    badge.setCompoundDrawablesRelativeWithIntrinsicBounds(null, null, null, null)
    peopleBuilt = ""
    video.follow(null, false)
    buttons.removeAllViews()
    built = ""
    keypad = false
    atEar(false)
    closing = true
    main.postDelayed({
      if (Calls.live().isEmpty()) {
        finishAndRemoveTask()
      } else {
        closing = false
        render()
      }
    }, 1500)
  }

  private fun atEar(on: Boolean) {
    if (on) {
      if (proximity?.isHeld == true) return
      val power = getSystemService(PowerManager::class.java) ?: return
      if (!power.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) return
      proximity = power.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "erevos:phone").also {
        it.setReferenceCounted(false)
        it.acquire(4 * 60 * 60 * 1000L)
      }
    } else {
      proximity?.let { if (it.isHeld) it.release() }
      proximity = null
    }
  }

  companion object {
    const val ANSWER = "expo.modules.erevosphone.ANSWER"
    const val CALL = "call"
    private const val CAMERA_ASK = 4245
    // How large the face is, dp: as the call goes, and small over the keypad. Its colours are the look's (CallLook.kt).
    private const val FACE_LARGE = 148
    private const val FACE_SMALL = 84

    fun intent(context: Context): Intent =
      Intent(context, CallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)

    /** Brings the call screen up, from the service or from Erevos. */
    fun show(context: Context) {
      runCatching { context.startActivity(intent(context)) }
    }

    /** "1:05", "12:40", "1:02:03". */
    fun duration(seconds: Long): String {
      val h = seconds / 3600
      val m = (seconds % 3600) / 60
      val s = seconds % 60
      return if (h > 0) "%d:%02d:%02d".format(h, m, s) else "%d:%02d".format(m, s)
    }
  }
}
