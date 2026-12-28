// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevosdevice

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.Message
import android.os.Messenger
import android.os.Process
import android.os.RemoteException
import android.provider.Settings

// Erevos Help (help/ in Erevos's code, lib/help.ts): an app of its own that taps where the one who
// helps in a call says, with Android's accessibility permission, which Erevos neither has nor asks
// for. Erevos is bound to it only from the question of the one who helps until the help ends, and as
// that goes, Erevos Help stops by itself. Each side looks at the other's signature
// (PackageManager.checkSignatures, as Move.kt): this one before it binds, and at each word that comes.
internal object Help {
  private const val APP = "app.erevos.help"
  // The words, as Link.java there has them.
  private const val HELLO = 1
  private const val ASKS = 2
  private const val BEGIN = 3
  private const val ACT = 4
  private const val END = 5
  private const val STATE = 12
  private const val ENDED = 13
  private const val REFUSED = 14
  // How long Android has to start it, ms.
  private const val STARTS_MS = 8_000L

  private val main = Handler(Looper.getMainLooper())
  private var context: Context? = null
  private var there: Messenger? = null
  private var bound: ServiceConnection? = null
  // Said once it is bound: a question, or the start of the help.
  private var waiting: Message? = null
  // The help was begun, or is about to be: its end is told once.
  private var begun = false
  private val slow = Runnable { if (there == null) lost("gone") }

  /** Told how it goes: `state`, `ended`, `refused` or `gone`; set by the module. */
  @Volatile var listener: ((Map<String, Any>) -> Unit)? = null

  private val here = Messenger(object : Handler(Looper.getMainLooper()) {
    override fun handleMessage(message: Message) {
      val app = context ?: return
      // The bundle is not opened for a stranger.
      if (app.packageManager.checkSignatures(message.sendingUid, Process.myUid()) != PackageManager.SIGNATURE_MATCH) return
      if (!begun) return
      val said = message.data
      when (message.what) {
        STATE -> listener?.invoke(mapOf("what" to "state", "left" to said.getLong("left").toDouble(), "blocked" to said.getBoolean("blocked"), "waits" to said.getBoolean("waits")))
        ENDED -> lost("ended", said.getString("why") ?: "")
        REFUSED -> lost("refused")
      }
    }
  })

  /** `none`, `strange` (not signed as this app is), `off` (without its permission) or `ready`. */
  fun state(context: Context): String {
    val pm = context.packageManager
    if (runCatching { pm.getApplicationInfo(APP, 0) }.isFailure) return "none"
    if (pm.checkSignatures(context.packageName, APP) != PackageManager.SIGNATURE_MATCH) return "strange"
    val on = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty()
    val given = on.split(':').any { ComponentName.unflattenFromString(it)?.packageName == APP }
    return if (given) "ready" else "off"
  }

  fun open(context: Context): Boolean {
    if (state(context).let { it == "none" || it == "strange" }) return false
    return runCatching {
      context.startActivity(Intent(Intent.ACTION_MAIN).setClassName(APP, "$APP.Main").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }.isSuccess
  }

  /** Over whatever app is in front: `who` asks, with a way back to the call. */
  fun asks(context: Context, who: String) = main.post {
    if (begun) return@post
    say(context, message(ASKS, Bundle().apply {
      putString("who", who)
      putString("app", context.packageName)
    }))
  }

  /** Nobody asks any more: the question over the other apps goes. */
  fun asksNoMore() = main.post { if (!begun) leave() }

  /** `who` helps from now for `ms`. False when Erevos Help is not there with its permission. */
  fun begin(context: Context, who: String, ms: Double): Boolean {
    if (state(context) != "ready") return false
    main.post {
      begun = true
      say(context, message(BEGIN, Bundle().apply {
        putString("who", who)
        putLong("ms", ms.toLong())
      }))
    }
    return true
  }

  fun act(kind: String, x: Double, y: Double, toX: Double, toY: Double, ms: Int, text: String) = main.post {
    if (!begun) return@post
    val act = message(ACT, Bundle().apply {
      putString("kind", kind)
      putDouble("x", x)
      putDouble("y", y)
      putDouble("toX", toX)
      putDouble("toY", toY)
      putInt("ms", ms)
      putString("text", text)
    })
    // Only once it began there: what comes sooner is let go.
    runCatching { there?.send(act) }
  }

  /** The help, or the question, is over, with nothing told. */
  fun end() = main.post {
    begun = false
    leave()
  }

  private fun message(what: Int, words: Bundle): Message = Message.obtain(null, what).apply {
    data = words
    replyTo = here
  }

  private fun say(context: Context, message: Message) {
    val to = there
    if (to != null) {
      send(to, message)
      return
    }
    waiting = message
    if (bound != null) return
    val app = context.applicationContext
    this.context = app
    if (state(app) != "ready") {
      lost("gone")
      return
    }
    val each = object : ServiceConnection {
      override fun onServiceConnected(name: ComponentName, binder: IBinder) {
        if (bound !== this) return
        main.removeCallbacks(slow)
        val at = Messenger(binder)
        there = at
        send(at, message(HELLO, Bundle()))
        waiting?.let { send(at, it) }
        waiting = null
      }

      override fun onServiceDisconnected(name: ComponentName) {
        if (bound === this) lost("gone")
      }

      override fun onBindingDied(name: ComponentName) {
        if (bound === this) lost("gone")
      }
    }
    bound = each
    val going = runCatching { app.bindService(Intent().setClassName(APP, "$APP.Link"), each, Context.BIND_AUTO_CREATE) }.getOrDefault(false)
    if (going) main.postDelayed(slow, STARTS_MS) else lost("gone")
  }

  private fun send(to: Messenger, message: Message) {
    try {
      to.send(message)
    } catch (e: RemoteException) {
      lost("gone")
    }
  }

  // It is over from the other side: told once, where a help was on its way or going on.
  private fun lost(what: String, why: String = "") {
    val was = begun
    begun = false
    leave()
    if (was) listener?.invoke(mapOf("what" to what, "why" to why))
  }

  private fun leave() {
    main.removeCallbacks(slow)
    waiting = null
    there?.let { runCatching { it.send(message(END, Bundle())) } }
    there = null
    val was = bound ?: return
    bound = null
    runCatching { context?.unbindService(was) }
  }
}
